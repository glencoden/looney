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

    console.log(
        'on the deployment:',
        await callConvex('catalog/legacyImport:count', { organizationSlug })
    )
} finally {
    await sql.end()
}
