# Environments

## Local development

`pnpm dev` at the root starts every app and `convex dev`, which pushes `packages/api/convex` to your personal dev deployment of the Convex project `looney` (team `glencoden`) and regenerates the client API.

| App     | Address                                         |
| ------- | ----------------------------------------------- |
| cloud   | http://localhost:3000                           |
| sing    | http://localhost:3001 (reserved, not built yet) |
| website | http://localhost:3002                           |

A fresh clone needs two env files, neither committed:

- `packages/api/.env.local` is written by `convex dev` on first run and names the deployment.
- `apps/<app>/.env.local` holds `NEXT_PUBLIC_CONVEX_URL` and `NEXT_PUBLIC_CONVEX_SITE_URL`, copied from the values `convex dev` printed.

## Convex deployment variables

Set with `pnpm --filter @looney/api exec convex env set <NAME> <value>`. They live on the deployment, never in a file.

| Name                                        | Purpose                                                                                                                                                  |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SITE_URL`                                  | Origin of the cloud app. Better Auth builds its redirect URLs from it and trusts no other origin.                                                        |
| `BETTER_AUTH_SECRET`                        | Signs sessions.                                                                                                                                          |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google sign-in. With either one missing the provider is not offered. The OAuth client must list `<SITE_URL>/api/auth/callback/google` as a redirect URI. |
| `RESEND_API_KEY`                            | Sends mail.                                                                                                                                              |
| `RESEND_FROM`                               | Sender, on a domain verified in Resend, for example `Looney <noreply@example.com>`.                                                                      |
| `AI_GATEWAY_API_KEY`                        | Authenticates model calls to the Vercel AI Gateway. The key belongs to the `glencoden` Vercel team and carries its own monthly budget.                   |
| `E2E_SECRET`                                | Opens the test identity routes. Set on dev deployments only, never on production.                                                                        |

## Auth requests

The browser only ever talks to the cloud app's own origin. `/api/auth/*` is forwarded by the app to the Better Auth routes inside the Convex deployment, so the session cookie belongs to the app's domain.

## Membership

Nobody can found an organization or join one from the UI. A person is given a role from the CLI, before or after their first sign-in:

```sh
pnpm --filter @looney/api exec convex run organization/membership:seed \
  '{"organizationName":"Looneytunez","organizationSlug":"looneytunez","email":"<address>","name":"<name>","role":"admin"}'
```

## Test identities

An address `looney.<stamp>+e2e@example.com` is a test identity. Where `E2E_SECRET` is set, its sign-in code is stored instead of mailed. The scripts read the same secret from `.scratch/remake/e2e.env` (`E2E_SECRET=…`).

To sign in through the form, request the code there and read it:

```sh
node scripts/e2e-sign-in.mjs <stamp> --read
```

To skip the form, leave out `--read`, which requests a code too, and run this on any page of the cloud app:

```js
await fetch("/api/auth/sign-in/email-otp", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ email, otp }),
});
location.assign("/start");
```

A role in an organization (`organizationSlug` defaults to `looneytunez`), and removing the person afterwards:

```sh
pnpm --filter @looney/api exec convex run identity/testIdentity:grantRole '{"email":"looney.<stamp>+e2e@example.com","role":"admin"}'
pnpm --filter @looney/api exec convex run identity/testIdentity:purge '{"email":"looney.<stamp>+e2e@example.com"}'
```

## Production

There is no production deployment yet. The apps the remake replaces keep serving the live domains until cutover.
