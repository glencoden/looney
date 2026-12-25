import { test as base, expect, type Page } from '@playwright/test'
import { testIdentityEmail } from '@looney/domain/identity'
import { randomUUID } from 'node:crypto'
import { askDeployment } from './deployment'
import { CLOUD_URL, ORGANIZATION_SLUG } from './environment'

/**
 * One test's share of the deployment. Whatever it creates carries `name`, and
 * goes with the purge of the people it made up.
 */
export class Run {
    readonly name = `run-${randomUUID().slice(0, 8)}`
    private readonly emails: string[] = []

    /** Somebody new. No account exists before they sign in. */
    person(as: string): string {
        const email = testIdentityEmail(`${this.name}.${as}`)

        this.emails.push(email)

        return email
    }

    /** Somebody who belongs to the test organization. */
    async bandMember(role: 'admin' | 'member'): Promise<string> {
        const email = this.person(role)

        await askDeployment('role', email, { role })

        return email
    }

    async purge() {
        for (const email of this.emails) {
            await askDeployment('purge', email)
        }
    }
}

export const test = base.extend<{ run: Run }>({
    // Playwright reads the dependencies from this pattern.
    // eslint-disable-next-line no-empty-pattern
    run: async ({}, provide) => {
        const run = new Run()

        await provide(run)
        await run.purge()
    },
    // Set up after the run, so closed before its purge: a failure's screenshot
    // would otherwise show a person whose account is gone.
    context: async ({ run: _run, context }, provide) => {
        await provide(context)
    },
})

export { expect }

export const inBand = (path: string) =>
    `${CLOUD_URL}/${ORGANIZATION_SLUG}/${path}`

/** The code the deployment kept instead of mailing it. */
export async function readCode(email: string): Promise<string> {
    let code: string | null = null

    await expect
        .poll(async () => {
            const answer = (await askDeployment('otp', email)) as {
                code: string | null
            }

            code = answer.code

            return code
        })
        .not.toBeNull()

    return code!
}

export async function readMail(email: string): Promise<string> {
    let text = ''

    await expect
        .poll(async () => {
            const { mail } = (await askDeployment('mail', email)) as {
                mail: { text: string } | null
            }

            text = mail?.text ?? ''

            return text
        })
        .not.toBe('')

    return text
}

/** Past the form, for a journey that is about something else. */
export async function signIn(page: Page, email: string) {
    const post = (path: string, body: object) =>
        page.evaluate(
            async ([path, body]) => {
                const response = await fetch(`/api/auth/${path}`, {
                    method: 'POST',
                    headers: { 'content-type': 'application/json' },
                    body: JSON.stringify(body),
                })

                return response.status
            },
            [path, body] as const
        )

    await page.goto(`${CLOUD_URL}/sign-in`)
    expect(
        await post('email-otp/send-verification-otp', {
            email,
            type: 'sign-in',
        })
    ).toBe(200)
    expect(
        await post('sign-in/email-otp', { email, otp: await readCode(email) })
    ).toBe(200)
}
