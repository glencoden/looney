// Usage: DATABASE_URL=… node scripts/migrate-from-postgres.mjs <organization slug> [--prod]
// Copies the old product's rows into the Convex deployment. The old database
// is only read. Running it again updates what it copied before.
import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { promisify } from 'node:util'
import postgres from 'postgres'

const run = promisify(execFile)
const api = join(import.meta.dirname, '..', 'packages', 'api')

const args = process.argv.slice(2)
const deployment = args.includes('--prod') ? ['--prod'] : []
const organizationSlug = args.find((arg) => !arg.startsWith('--'))
const { DATABASE_URL } = process.env

if (!DATABASE_URL || !organizationSlug) {
    console.error('Needs DATABASE_URL and the slug of an organization')
    process.exit(1)
}

const sql = postgres(DATABASE_URL, { max: 1, prepare: false })

async function callConvex(name, payload) {
    const { stdout } = await run(
        'pnpm',
        ['exec', 'convex', 'run', ...deployment, name, JSON.stringify(payload)],
        { cwd: api, maxBuffer: 2 ** 24 }
    )

    return stdout.trim()
}

function epochMs(tx, column, table) {
    const name = table ? `${table}.${column}` : column

    return tx`round(extract(epoch from ${tx(name)}) * 1000)::float8`
}

// In the order they depend on each other. `read` selects the old rows, and
// `into` is the internal mutation that takes them in batches.
const STEPS = [
    {
        name: 'songs',
        into: 'catalog/legacyImport:importSongs',
        batchSize: 20,
        // A genre written in several cases takes its most common spelling.
        read: (tx) => tx`
            select id as "legacyId", artist, title, lyrics,
                is_favorite as "isFavorite",
                (
                    select same.genre from song as same
                    where lower(trim(same.genre)) = lower(trim(song.genre))
                    group by same.genre
                    order by count(*) desc, same.genre
                    limit 1
                ) as genre
            from song
            order by created_at, id`,
    },
    {
        name: 'setlists',
        into: 'catalog/legacyImport:importSetlists',
        batchSize: 5,
        read: (tx) => tx`
            select setlist.id as "legacyId", setlist.title,
                coalesce(
                    array_agg(song.id::text
                        order by lower(song.artist), lower(song.title))
                        filter (where song.id is not null),
                    '{}'
                ) as "songLegacyIds"
            from setlist
            left join setlist_to_song on setlist_to_song.setlist_id = setlist.id
            left join song on song.id = setlist_to_song.song_id
            group by setlist.id
            order by setlist.created_at, setlist.id`,
    },
    {
        name: 'sessions',
        into: 'karaoke/legacyImport:importSessions',
        batchSize: 50,
        read: (tx) => tx`
            select session.id as "legacyId", session.title,
                setlist.id as "setlistLegacyId",
                ${epochMs(tx, 'starts_at')} as "startsAt",
                ${epochMs(tx, 'ends_at')} as "endsAt",
                coalesce(session.hide_favorites, false) as "hideFavorites"
            from session
            left join setlist on setlist.id = session.setlist_id
            order by session.starts_at, session.id`,
    },
    {
        name: 'lips',
        into: 'karaoke/legacyImport:importLips',
        batchSize: 200,
        // The old product also stamped a no-show on a lip it only sent back.
        read: (tx) => tx`
            select lip.id as "legacyId", lip.session_id as "sessionLegacyId",
                lip.song_id as "songLegacyId", lip.singer_name as "singerName",
                lip.status, coalesce(lip.sort_number, 0) as position,
                guest.internal_id is not null as "isDemo",
                ${epochMs(tx, 'created_at', 'lip')} as "createdAt",
                ${epochMs(tx, 'selected_at')} as "upNextAt",
                ${epochMs(tx, 'live_at')} as "liveAt",
                ${epochMs(tx, 'done_at')} as "sungAt",
                case when lip.status = 'no-show'
                    then ${epochMs(tx, 'no_show_at')} end as "noShowAt",
                ${epochMs(tx, 'deleted_at')} as "withdrawnAt"
            from lip
            join guest on guest.id = lip.guest_id
            order by lip.created_at, lip.id`,
    },
]

try {
    // One snapshot, so that no step sees rows an earlier one did not. The
    // database itself refuses a write inside it.
    const tables = await sql.begin(
        'isolation level repeatable read read only',
        async (tx) => {
            const read = []

            for (const step of STEPS) {
                read.push({ ...step, rows: [...(await step.read(tx))] })
            }

            return read
        }
    )

    for (const { name, into, batchSize, rows } of tables) {
        for (let from = 0; from < rows.length; from += batchSize) {
            await callConvex(into, {
                organizationSlug,
                rows: rows.slice(from, from + batchSize),
            })
        }

        console.log(`${name}: ${rows.length} read`)
    }

    for (const context of ['catalog', 'karaoke']) {
        console.log(
            'on the deployment:',
            await callConvex(`${context}/legacyImport:count`, {
                organizationSlug,
            })
        )
    }
} finally {
    await sql.end()
}
