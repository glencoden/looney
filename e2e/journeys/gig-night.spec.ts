import {
    devices,
    type Browser,
    type Locator,
    type Page,
} from '@playwright/test'
import { bandOf } from '../support/band'
import { SING_URL } from '../support/environment'
import { openStage } from '../support/stage'
import { expect, inBand, signIn, test } from '../support/run'

const { defaultBrowserType: _, ...phone } = devices['Pixel 7']

async function openGuest(browser: Browser, joinCode: string): Promise<Page> {
    const context = await browser.newContext({ ...phone, locale: 'en-GB' })
    const guest = await context.newPage()

    await guest.goto(`${SING_URL}/j/${joinCode}`)

    return guest
}

/** By its grip, up to where another card lies. */
async function drag(page: Page, card: Locator, onto: Locator) {
    // Waits until the card lies still with nothing over it.
    await card.hover({ position: { x: 20, y: 40 } })
    await page.mouse.down()

    const { x, y } = (await onto.boundingBox())!

    await page.mouse.move(x + 20, y + 60, { steps: 5 })
    await page.mouse.move(x + 20, y + 40, { steps: 5 })
    await page.mouse.up()
}

async function signUp(guest: Page, song: string, singer: string) {
    await guest.getByRole('button', { name: song }).tap()

    const sheet = guest.getByRole('dialog')

    await sheet.getByRole('textbox').fill(singer)
    await sheet.getByRole('button', { name: 'Let’s go!' }).tap()
    await expect(sheet.getByText('You’re in!')).toBeVisible()
}

test('a gig night, from the event to the insights', async ({
    page,
    browser,
    run,
}) => {
    await signIn(page, await run.bandMember('admin'))

    const band = await bandOf(page, run.name)
    const eventTitle = `Harbour party ${run.name}`

    await band.createSetlist([{ title: 'Neon Rain' }, { title: 'Blue Hour' }])

    const eventId = await band.createEvent(eventTitle)

    await page.goto(inBand(`events/${eventId}`))
    await page.getByRole('link', { name: 'New session' }).click()
    await expect(page.getByLabel('Title')).toHaveValue(eventTitle)
    await page.getByRole('combobox', { name: 'Setlist' }).click()
    await page.getByRole('option', { name: `Setlist ${run.name}` }).click()
    await page.getByRole('button', { name: 'Create' }).click()
    await expect(page.getByText('Running')).toBeVisible()

    const sessionUrl = page.url()

    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.getByRole('button', { name: 'Copy link' }).click()
    await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()

    const joinLink = await page.evaluate(() => navigator.clipboard.readText())
    const guest = await openGuest(browser, joinLink.split('/j/')[1]!)

    await page.getByRole('link', { name: 'Open board' }).click()

    const waiting = page.getByRole('list', { name: 'Waiting' })

    await expect(waiting).toBeVisible()
    await signUp(guest, 'Neon Rain', 'Ada')
    await expect(guest.getByText('You’re next').first()).toBeVisible()
    await expect(waiting.getByRole('listitem')).toContainText(['Ada'])

    // The band puts one of its own in front.
    await page.getByRole('button', { name: 'Add demo lip' }).click()
    await page.getByRole('dialog').getByLabel('Singer').fill('Bo')
    await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Blue Hour' })
        .click()
    await expect(waiting.getByRole('listitem')).toContainText(['Ada', 'Bo'])
    // A card has its grip and its menu once the server knows of it.
    await expect(
        page.getByRole('button', { name: `Bo, Blue Hour ${run.name}` })
    ).toBeVisible()
    await drag(
        page,
        waiting.getByRole('listitem').filter({ hasText: 'Bo' }),
        waiting.getByRole('listitem').filter({ hasText: 'Ada' })
    )
    await expect(waiting.getByRole('listitem')).toContainText(['Bo', 'Ada'])
    await expect(guest.getByText('1 ahead of you').first()).toBeVisible()

    await page
        .getByRole('button', { name: `Ada, Neon Rain ${run.name}` })
        .click()
    await page.getByRole('menuitem', { name: 'Call live' }).click()
    await expect(page.getByRole('region', { name: 'Live' })).toContainText(
        'Ada'
    )

    const call = guest.getByRole('alertdialog', { name: 'You’re on!' })

    await expect(call).toBeVisible()
    await call.getByRole('button', { name: 'Got it' }).tap()
    await expect(guest.getByText('Live now').first()).toBeVisible()

    await page.getByRole('button', { name: 'End session' }).click()
    await page
        .getByRole('alertdialog')
        .getByRole('button', { name: 'End session' })
        .click()
    await expect(
        guest.getByRole('heading', { name: 'Thank you!' })
    ).toBeVisible()

    await page.goto(sessionUrl)
    await page.getByRole('link', { name: 'Insights' }).click()

    const figure = (label: string) =>
        page
            .getByRole('term')
            .filter({ hasText: new RegExp(`^${label}$`) })
            .locator('..')
            .getByRole('definition')

    await expect(figure('Sung')).toHaveText('1')
    await expect(figure('No-show')).toHaveText('0')
})

test('the stage shows the singer on call, and a note moves the lyrics by one syllable', async ({
    page,
    browser,
    run,
}) => {
    await signIn(page, await run.bandMember('admin'))

    const band = await bandOf(page, run.name)
    const { sessionId } = await band.createSession(
        await band.createSetlist([
            { title: 'Neon Rain', lyrics: 'Ne‧on rain\nLa la' },
        ])
    )

    await page.goto(inBand('settings'))
    await page.getByLabel('Name of a new stage key').fill(`Mac ${run.name}`)
    await page.getByRole('button', { name: 'Create key' }).click()

    const stageKey = await page
        .getByRole('dialog')
        .getByRole('code')
        .textContent()
    const screen = await (await browser.newContext()).newPage()
    const stage = await openStage(screen)

    try {
        await screen.getByLabel('Stage key').fill(stageKey!)
        await screen.getByRole('button', { name: 'Connect' }).click()

        // Whoever else works in the test organization may have one open too.
        const choice = screen.getByRole('button', { name: `Gig ${run.name}` })
        const home = screen.getByRole('heading', { name: `Gig ${run.name}` })

        await expect(choice.or(home)).toBeVisible()

        if (await choice.isVisible()) {
            await choice.click()
        }

        await expect(home).toBeVisible()

        await page.goto(inBand(`events/sessions/${sessionId}/board`))
        await page.getByRole('button', { name: 'Add demo lip' }).click()
        await page.getByRole('dialog').getByLabel('Singer').fill('Ada')
        await page
            .getByRole('dialog')
            .getByRole('button', { name: 'Neon Rain' })
            .click()
        await page.getByRole('button', { name: /^Ada, Neon Rain/ }).click()
        await page.getByRole('menuitem', { name: 'Call live' }).click()
        await expect(screen.getByRole('heading', { name: 'Ada' })).toBeVisible()

        const sung = screen.locator('mark')

        // The first syllable is lit before the first note.
        await stage.playNote()
        await expect(screen.getByText('Neon rain')).toBeVisible()
        await expect(sung).toHaveText('Neon')
        await stage.playNote()
        await expect(sung).toHaveText('Neon rain')
    } finally {
        stage.close()
    }
})

test('a guest who comes back is the same guest, and has three songs at a time', async ({
    page,
    browser,
    run,
}) => {
    await signIn(page, await run.bandMember('admin'))

    const band = await bandOf(page, run.name)
    const songs = ['Alpha', 'Bravo', 'Charlie', 'Delta']
    const { joinCode } = await band.createSession(
        await band.createSetlist(songs.map((title) => ({ title })))
    )
    const guest = await openGuest(browser, joinCode)

    for (const song of songs.slice(0, 3)) {
        await signUp(guest, song, 'Ada')
        await guest.getByRole('button', { name: 'Another song' }).tap()
        await expect(guest.getByRole('dialog')).toBeHidden()
    }

    await guest.reload()
    await guest.getByRole('button', { name: 'My songs' }).tap()

    for (const song of songs.slice(0, 3)) {
        await expect(
            guest.getByRole('button', {
                name: `Withdraw “${song} ${run.name}”`,
            })
        ).toBeVisible()
    }

    await guest.getByRole('button', { name: 'Songs', exact: true }).tap()
    await guest.getByRole('button', { name: 'Delta' }).tap()
    await expect(
        guest.getByText(
            'Three songs at a time. Sing one first, or withdraw one.'
        )
    ).toBeVisible()
    await expect(guest.getByRole('button', { name: 'Let’s go!' })).toBeHidden()
})
