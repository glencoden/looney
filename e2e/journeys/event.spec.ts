import { expect, inBand, signIn, test } from '../support/run'

test('a member plans an event: schedule, their own slot and a duty, and the history tells it', async ({
    page,
    run,
}) => {
    const title = `Summer party ${run.name}`
    const email = await run.bandMember('member')

    await signIn(page, email)
    await page.goto(inBand('events/new'))
    await page.getByLabel('Title').fill(title)
    await page.getByLabel('Date').fill('2035-07-14')
    await page.getByLabel('Location').fill('Harbour')
    await page.getByRole('button', { name: 'Create' }).click()
    await expect(page.getByRole('heading', { name: title })).toBeVisible()

    await page.getByLabel('Time', { exact: true }).fill('17:00')
    await page.getByLabel('What happens').fill('Load in')
    await page.getByRole('button', { name: 'Add to schedule' }).click()

    const slot = page.getByRole('combobox', { name: 'Drums' })
    const duty = page
        .getByRole('group', { name: 'Duties of Drums' })
        .getByRole('checkbox')
        .first()

    await slot.click()
    // The name `grantRole` gives stands in for one nobody has typed yet.
    await page.getByRole('option').nth(1).click()
    // While it closes, the list takes the clicks meant for what is behind it.
    await expect(page.getByRole('listbox')).toBeHidden()
    await duty.click()

    async function expectPlan() {
        await expect(
            page.getByRole('button', { name: '17:00, edit time of Load in' })
        ).toBeEnabled()
        await expect(slot).not.toContainText('Open')
        await expect(duty).toBeChecked()
    }

    await expectPlan()
    await page.reload()
    await expectPlan()

    await page.getByRole('button', { name: 'Location Harbour' }).click()
    await page.getByRole('textbox', { name: 'Location' }).fill('Town hall')
    await page.keyboard.press('Enter')
    await page.getByRole('link', { name: 'History' }).click()
    await expect(page.getByRole('heading', { name: 'History' })).toBeVisible()
    await expect(page.getByRole('deletion')).toHaveText(['Harbour', 'Open'])
    await expect(page.getByRole('insertion').first()).toHaveText('Town hall')
    await expect(page.getByText('Event created')).toBeVisible()
})
