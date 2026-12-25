import { WEBSITE_URL } from '../support/environment'
import { expect, inBand, signIn, test } from '../support/run'

test('a visitor reads the website in both languages and writes to the band', async ({
    page,
    run,
}) => {
    const email = run.person('visitor')
    const message = `Hochzeit im Juni, 80 Leute, ${run.name}`

    await page.goto(WEBSITE_URL)
    await expect(
        page.getByRole('heading', { level: 1, name: 'Live Rock Karaoke' })
    ).toBeVisible()

    for (const section of [
        'Events',
        'Songs',
        'Referenzen',
        'Fragen',
        'Kontakt',
    ]) {
        await expect(page.getByRole('region', { name: section })).toBeVisible()
    }

    await page
        .getByRole('navigation', { name: 'Bereiche der Seite' })
        .getByRole('link', { name: 'English' })
        .click()
    await expect(page).toHaveURL(`${WEBSITE_URL}/en`)
    await expect(page.getByRole('region', { name: 'Questions' })).toBeVisible()

    await page.goBack()

    const contact = page.getByRole('region', { name: 'Kontakt' })

    await contact.getByLabel('Name').fill('Ada')
    await contact.getByLabel('E-Mail').fill(email)
    // At a person's pace: what is sent within seconds is taken for a machine's.
    await contact
        .getByLabel('Nachricht')
        .pressSequentially(message, { delay: 100 })
    await contact.getByRole('button', { name: 'Abschicken' }).click()

    await expect(
        contact.getByRole('heading', { name: 'Danke, Ada!' })
    ).toBeVisible()

    await signIn(page, await run.bandMember('admin'))
    await page.goto(inBand('website/messages'))

    const received = page.getByRole('listitem').filter({ hasText: email })

    await expect(received).toContainText(message)
    await expect(received).toContainText('Mail sent')
})
