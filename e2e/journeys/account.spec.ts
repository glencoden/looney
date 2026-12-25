import {
    expect,
    inBand,
    readCode,
    readMail,
    signIn,
    test,
} from '../support/run'

test('a member signs in with an emailed code, lands in the band and signs out', async ({
    page,
    run,
}) => {
    const email = await run.bandMember('member')

    await page.goto('/sign-in')
    await page.getByLabel('Email').fill(email)
    await page.getByRole('button', { name: 'Email me a code' }).click()
    await page
        .getByRole('textbox', { name: 'Code' })
        .fill(await readCode(email))

    await expect(page).toHaveURL(inBand('events'))
    await expect(page.getByRole('heading', { name: 'Events' })).toBeVisible()

    await page.getByRole('button', { name: /^Account of/ }).click()
    await page.getByRole('menuitem', { name: 'Sign out' }).click()
    await expect(page).toHaveURL('/sign-in')

    await page.goto(inBand('events'))
    await expect(page).toHaveURL('/sign-in')
})

test('someone invited opens the link, signs in there and is a member', async ({
    page,
    browser,
    run,
}) => {
    const invited = run.person('invited')

    await signIn(page, await run.bandMember('admin'))
    await page.goto(inBand('members'))
    await page.getByRole('button', { name: 'Invite', exact: true }).click()
    await page.getByRole('dialog').getByLabel('Email').fill(invited)
    await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Send invitation' })
        .click()
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(page.getByText(invited)).toBeVisible()

    const link = /https?:\/\/\S+\/invitation\/\S+/.exec(await readMail(invited))
    const theirs = await (await browser.newContext()).newPage()

    await theirs.goto(link![0])
    await theirs.getByRole('button', { name: 'Email me a code' }).click()
    await theirs
        .getByRole('textbox', { name: 'Code' })
        .fill(await readCode(invited))
    await expect(theirs).toHaveURL(inBand('events'))

    await theirs.goto(inBand('members'))
    await expect(theirs.getByText(invited).first()).toBeVisible()
    // A member does not invite.
    await expect(
        theirs.getByRole('button', { name: 'Invite', exact: true })
    ).toBeHidden()
})
