import { WEBSITE_URL } from '../support/environment'
import { expect, inBand, signIn, test } from '../support/run'

test('an admin writes a song, puts it on a setlist and makes that public', async ({
    page,
    run,
}) => {
    const song = `Neon Rain ${run.name}`
    const setlist = `Wedding ${run.name}`

    await signIn(page, await run.bandMember('admin'))

    await page.goto(inBand('songs/new'))
    await page.getByLabel('Title', { exact: true }).fill(song)
    await page.getByLabel('Artist', { exact: true }).fill('The Testers')
    await page.getByLabel('Genre').fill('Rock')
    // Past the suggestions, which cover the page while they are open.
    await page.keyboard.press('Tab')
    await page.getByRole('textbox', { name: 'Lyrics' }).fill('Neon rain\nLa la')
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByRole('heading', { name: song })).toBeVisible()
    await expect(page.getByText('Neon rain La la')).toBeVisible()

    await page.goto(inBand('setlists/new'))
    await page.getByLabel('Title', { exact: true }).fill(setlist)
    await page.getByRole('button', { name: 'Create' }).click()
    await expect(page.getByRole('heading', { name: setlist })).toBeVisible()
    await page.getByRole('link', { name: 'Choose songs' }).click()
    await page.getByLabel('Artist or title').fill(run.name)
    await page.getByRole('checkbox', { name: song }).click()
    await expect(page.getByRole('checkbox', { name: song })).toBeChecked()
    await page.getByRole('link', { name: 'Done' }).click()

    await page.getByRole('switch', { name: 'Public page' }).click()

    const href = await page
        .getByRole('link', { name: 'Open' })
        .getAttribute('href')

    // Its origin is that of whoever built cloud; the page is this one's.
    const address = WEBSITE_URL + new URL(href!).pathname

    await page.goto(address)
    await expect(page.getByRole('heading', { name: setlist })).toBeVisible()
    await expect(page.getByText(song)).toBeVisible()

    const pdf = await page.request.get(`${address}/pdf`)

    expect(pdf.headers()['content-type']).toContain('application/pdf')
    expect((await pdf.body()).subarray(0, 5).toString()).toBe('%PDF-')
})
