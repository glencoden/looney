import { expect, inBand, signIn, test } from '../support/run'

test('a member plans an event: schedule, their own slot and a duty', async ({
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
    await duty.click()

    async function expectPlan() {
        await expect(
            page.getByRole('button', { name: '17:00, edit time of Load in' })
        ).toBeEnabled()
        await expect(slot).not.toHaveText('Open')
        await expect(duty).toBeChecked()
    }

    await expectPlan()
    await page.reload()
    await expectPlan()
})
