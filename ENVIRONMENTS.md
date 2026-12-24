# Environments

## Local development

`pnpm dev` at the root starts every app and `convex dev`, which pushes `packages/api/convex` to your personal dev deployment of the Convex project `looney` (team `glencoden`) and regenerates the client API.

| App     | Address               |
| ------- | --------------------- |
| cloud   | http://localhost:3000 |
| sing    | http://localhost:3001 |
| website | http://localhost:3002 |

A fresh clone needs two env files, neither committed:

- `packages/api/.env.local` is written by `convex dev` on first run and names the deployment.
- `apps/<app>/.env.local` holds `NEXT_PUBLIC_CONVEX_URL` and `NEXT_PUBLIC_CONVEX_SITE_URL`, copied from the values `convex dev` printed. For `cloud` and `website` it also holds `NEXT_PUBLIC_WEBSITE_URL`, the origin of the website, `http://localhost:3002` locally. `cloud` builds join links from `NEXT_PUBLIC_SING_URL`, the origin of the sing app, which defaults to `http://localhost:3001` in development only.
- `apps/sing/.env.local` holds `VITE_CONVEX_URL`, the same address under Vite's name, without which it does not build, and optionally `VITE_WEBSITE_URL`, the band's website, linked once a session has ended.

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

An admin invites members in the app. An organization and its first admin come from the CLI, before or after that person's first sign-in:

```sh
pnpm --filter @looney/api exec convex run organization/membership:seed \
  '{"organizationName":"Looneytunez","organizationSlug":"looneytunez","email":"<address>","name":"<name>","role":"admin"}'
```

An organization's slot definitions, where it has none yet:

```sh
pnpm --filter @looney/api exec convex run organization/slotDefinition:seed \
  '{"organizationSlug":"looneytunez","names":["Drums","Guitar","Bass","Host"],"today":"'$(date +%F)'"}'
```

## Data of the old product

`scripts/migrate-from-postgres.mjs` copies it into an organization, from the Postgres named by `DATABASE_URL`, which it only reads. The production address is a variable of the Vercel project `looney-cloud`, so run it from a folder outside the repo:

```sh
vercel env run -e production -p looney-cloud --scope glencoden-bbd81bf7 -- \
  node <repo>/scripts/migrate-from-postgres.mjs looneytunez
```

Every session arrives ended. Running it again overwrites changes made here to the rows it copied. `--prod` targets the production deployment.

## Test identities

An address `looney.<stamp>+e2e@example.com` is a test identity. Where `E2E_SECRET` is set, its sign-in code and every other mail to it are stored instead of sent. The scripts read the same secret from `.scratch/remake/e2e.env` (`E2E_SECRET=…`).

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

The latest mail to it, an invitation for example:

```sh
pnpm --filter @looney/api exec convex run identity/testIdentity:latestMail '{"email":"looney.<stamp>+e2e@example.com"}'
```

A role in an organization (`organizationSlug` defaults to `looneytunez`), and removing the person afterwards:

```sh
pnpm --filter @looney/api exec convex run identity/testIdentity:grantRole '{"email":"looney.<stamp>+e2e@example.com","role":"admin"}'
pnpm --filter @looney/api exec convex run identity/testIdentity:purge '{"email":"looney.<stamp>+e2e@example.com"}'
```

## Production

There is no production deployment yet. The apps the remake replaces keep serving the live domains until cutover.
