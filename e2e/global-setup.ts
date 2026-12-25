import { testIdentityEmail } from '@looney/domain/identity'
import { askDeployment } from './support/deployment'
import { CLOUD_PORT } from './support/environment'

/** Names what would otherwise fail as a code that never arrives. */
export default async function globalSetup() {
    await askDeployment('otp', testIdentityEmail('probe'))

    const signIn = `http://localhost:${CLOUD_PORT}/sign-in`
    const page = await (await fetch(signIn)).text()

    if (!page.includes('Looney')) {
        throw new Error(
            `${signIn} is another app: stop it, or set E2E_CLOUD_PORT to a free port`
        )
    }
}
