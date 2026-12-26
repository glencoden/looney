import { CONVEX_SITE_URL } from '../support/environment'
import { expect, inBand, signIn, test } from '../support/run'

// The bot itself is covered by `convex/chat/botTurn.test.ts`: a journey would
// have to ask the model.
test('an admin connects a chat: secret, group and sender', async ({
    page,
    run,
}) => {
    const group = `Band ${run.name}`
    const sender = `Ada ${run.name}`

    await signIn(page, await run.bandMember('admin'))
    await page.goto(inBand('settings'))
    await page
        .getByLabel('Name of a new ingest secret')
        .fill(`Server ${run.name}`)
    await page.getByRole('button', { name: 'Create secret' }).click()

    const dialog = page.getByRole('dialog')
    const secret = await dialog.locator('code').innerText()

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()

    async function deliver(text: string) {
        const response = await fetch(`${CONVEX_SITE_URL}/chat/ingest`, {
            method: 'POST',
            headers: { authorization: `Bearer ${secret}` },
            body: JSON.stringify({
                source: 'signal',
                messages: [
                    {
                        groupId: run.name,
                        groupName: group,
                        senderId: run.name,
                        senderName: sender,
                        sentAt: Date.now(),
                        text,
                        quote: null,
                        correctsSentAt: null,
                        attachments: [],
                    },
                ],
            }),
        })

        return response.json() as Promise<object>
    }

    expect(await deliver('Hello')).toMatchObject({ stored: 0, ignored: 1 })
    await page.getByRole('button', { name: `Link ${group}` }).click()
    await expect(
        page.getByRole('button', { name: `Unlink ${group}` })
    ).toBeVisible()
    await expect
        .poll(() => deliver('Hello again'))
        .toMatchObject({ stored: 1, ignored: 0 })

    await page.goto(inBand('members'))

    const member = page.getByRole('combobox', {
        name: `Member who is ${sender}`,
    })

    await expect(member).toContainText('No member')
    await member.click()
    await page.getByRole('option').nth(1).click()
    await expect(member).not.toContainText('No member')
    await page.reload()
    await expect(member).not.toContainText('No member')
})
