// Usage: node scripts/seed-references.mjs <organization slug> <folder of the old site's public/images> [--prod]
// Uploads the logos the old website showed as the organization's references,
// in the old order. A reference whose name is already there is left alone.
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'

const run = promisify(execFile)
const api = join(import.meta.dirname, '..', 'packages', 'api')

const args = process.argv.slice(2)
const deployment = args.includes('--prod') ? ['--prod'] : []
const [organizationSlug, folder] = args.filter((arg) => !arg.startsWith('--'))

if (!organizationSlug || !folder) {
    console.error('Needs the slug of an organization and a folder of logos')
    process.exit(1)
}

const REFERENCES = [
    ['vice.png', 'VICE'],
    ['levis.png', 'Levi’s'],
    ['mc-fit.png', 'McFIT'],
    ['hilti.png', 'Hilti'],
    ['boston-consulting.png', 'Boston Consulting Group'],
    ['soho.png', 'Soho House Berlin'],
    ['benz.png', 'Mercedes-Benz Arena'],
    ['normec.png', 'Normec'],
    ['spreespeicher.png', 'Spreespeicher'],
    ['bikini.png', '25hours Hotel Bikini Berlin'],
    ['berlin.png', 'be Berlin'],
    ['nhow.png', 'nhow Berlin'],
    ['byron.png', 'Byron Proper Hamburgers'],
    ['digital-turbine.png', 'Digital Turbine'],
    ['edelweiss.png', 'Das Edelweiss'],
    ['katapult.png', 'Katapult'],
    ['icke.jpg', 'icke'],
    ['oooh.png', 'Oooh Berlin!'],
    ['ronsons.png', 'Monster Ronson’s Ichiban Karaoke'],
    ['CT.png', 'Conference & Touring'],
    ['valora.png', 'Valora'],
    ['VO.png', 'VO Event'],
    ['welldo.png', 'welldoo'],
]

async function callConvex(name, payload) {
    const { stdout } = await run(
        'pnpm',
        ['exec', 'convex', 'run', ...deployment, name, JSON.stringify(payload)],
        { cwd: api }
    )

    return JSON.parse(stdout.trim())
}

for (const [file, name] of REFERENCES) {
    const uploadUrl = await callConvex(
        'site/reference:generateSeedUploadUrl',
        {}
    )
    const response = await fetch(uploadUrl, {
        method: 'POST',
        body: await readFile(join(folder, file)),
    })
    const { storageId } = await response.json()
    const isAdded = await callConvex('site/reference:seed', {
        organizationSlug,
        name,
        url: '',
        uploadId: storageId,
    })

    console.log(isAdded ? 'added' : 'there ', name)
}
