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
- `apps/tool/.env.local` holds `MAIN_VITE_CONVEX_URL`, the same address under another name, and `MAIN_VITE_SING_URL`, the origin of the sing app, where the join code on stage leads. Both are built into the app, and it does not build without them. `pnpm --filter @looney/tool exec install-electron` fetches Electron itself, which `pnpm install` leaves out.
- The website shows the organization `looneytunez` (`ORGANIZATION_SLUG` in `apps/website/lib/site.ts`): its public events, its website setlist and its references. Its build succeeds without Convex, with empty lists.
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
| `CONTACT_INBOX`                             | The address contact messages from the website are mailed to. Without it they are stored and marked failed.                                               |
| `E2E_SECRET`                                | Opens the test identity routes. Set on dev deployments only, never on production.                                                                        |

## Auth requests

The browser only ever talks to the cloud app's own origin. `/api/auth/*` is forwarded by the app to the Better Auth routes inside the Convex deployment, so the session cookie belongs to the app's domain.

## Stage app

```sh
pnpm --filter @looney/tool run package
```

builds the app for Apple silicon into `apps/tool/release`, as `.dmg` and `.zip`, with the addresses from `apps/tool/.env.local`. An admin creates a stage key under Settings, and it is pasted into the app once. Settings links the app where `cloud` has `NEXT_PUBLIC_STAGE_APP_URL`, the address of the published `.dmg`.

Without credentials the app is signed ad hoc. macOS then blocks its first start until it is allowed under System Settings, Privacy & Security, and asks after each new version whether it may read its stage key from the keychain ("Always Allow"). With these variables in the environment of the build it is signed and notarised instead:

| Name                                                         | Purpose                                                                            |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| `CSC_LINK` / `CSC_KEY_PASSWORD`                              | The Developer ID Application certificate as `.p12`, by path or base64.             |
| `CSC_NAME`                                                   | Instead of the two above, the name of a certificate in the keychain.               |
| `APPLE_API_KEY` / `APPLE_API_KEY_ID` / `APPLE_API_ISSUER`    | An App Store Connect key for notarisation, the first one as the path of its `.p8`. |
| `APPLE_ID` / `APPLE_APP_SPECIFIC_PASSWORD` / `APPLE_TEAM_ID` | Instead of the three above, an Apple account.                                      |

The app keeps its data in `~/Library/Application Support/Looney Stage`: `logs` holds the last 40 log files of 5 MB, whether uploaded or not, which Developer → Replay plays back. Run from the repository it uses `Looney Stage Dev` beside it. `--user-data-dir=<path>` names another folder. The note signal arrives on UDP port 5555 unless the menu behind the `.` key says otherwise; the old relay must not run at the same time, since only one of them can have the port.

## Membership

An admin invites members in the app. An organization and its first admin come from the CLI, before or after that person's first sign-in:

```sh
pnpm --filter @looney/api exec convex run organization/membership:seed \
  '{"organizationName":"Looneytunez","organizationSlug":"looneytunez","email":"<address>","name":"<name>","role":"admin"}'
```

Its references, from the logo files the old website kept in `apps/website/public/images`:

```sh
node scripts/seed-references.mjs looneytunez <folder of the logos>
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

Every session arrives ended. Running it again overwrites changes made here to the rows it copied; with `--relyric` it overwrites only the lyrics of songs. It writes the analytics digests of the past sessions and ends by comparing every song's steps with the old tool's. It fails if the digests or the steps differ from the old data. `--prod` targets the production deployment.

## History of events

```sh
pnpm --filter @looney/api exec convex run event/eventLog:check '{"organizationSlug":"looneytunez"}'
```

replays the log of every event and compares it with the event; `wrong` names those where they differ. `"eventId":"…"` checks one. After 100 events it answers with a `next`, to be passed as `cursor`. `event/eventLog:read '{"eventId":"…"}'` prints the whole log of an event, also of a deleted one, whose id is in `convex data event`. `event/eventLog:backfill '{"organizationSlug":"…"}'` begins the log of events that have none.

## Chat bot

The bot reads what a watcher posts to `<deployment>.convex.site/chat/ingest` with an ingest secret from Settings. It is off until an admin switches it on there. `services/signal-watcher/README.md` says how to run the watcher, and how to play Signal without a phone number.

The evals ask the real model, about 1 USD a run:

```sh
AI_GATEWAY_API_KEY="$(pnpm --silent --filter @looney/api exec convex env get AI_GATEWAY_API_KEY)" pnpm --filter @looney/ai eval
```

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

## End-to-end tests

```sh
pnpm --filter @looney/e2e exec playwright install chromium
pnpm test:e2e
```

walks the journeys in `e2e/journeys` in a browser, against the dev deployment, as test identities in the organization `test-band`. Playwright starts the apps itself and uses a cloud, sing or stage page that already runs. The website on 3002 has to be stopped first, since the suite starts it with `WEBSITE_ORGANIZATION_SLUG=test-band`. Where another project holds port 3000, `E2E_CLOUD_PORT=3100` puts cloud elsewhere. Traces and screenshots of a failure are in `e2e/test-results`.

It tests the functions that are on the deployment, so push yours first: `pnpm --filter @looney/api exec convex dev --once`. This holds for CI too, which pushes none.

Everything a test creates carries the name of its run in its title, `run-` and eight characters, and the purge of the run's addresses, `looney.run-<…>.<who>+e2e@example.com`, deletes it. After a run that was killed, purge one of them by hand as above.

`.github/workflows/e2e.yml` runs it on `remake`, `main` and pull requests, with these repository secrets, all of the dev deployment:

| Name                  | Value                                         |
| --------------------- | --------------------------------------------- |
| `DEV_CONVEX_URL`      | `NEXT_PUBLIC_CONVEX_URL` of `apps/cloud`      |
| `DEV_CONVEX_SITE_URL` | `NEXT_PUBLIC_CONVEX_SITE_URL` of `apps/cloud` |
| `DEV_E2E_SECRET`      | `E2E_SECRET`, as set on the deployment        |

## Production

The Convex production deployment is `clean-whale-926`. `convex run`, `convex env` and `convex data` reach it with `--prod`. It has every variable above but `E2E_SECRET`, so the test identity routes answer 404 there.

| App     | Vercel project          | Address                                  |
| ------- | ----------------------- | ---------------------------------------- |
| cloud   | `looney-remake-cloud`   | https://looney-remake-cloud.vercel.app   |
| sing    | `looney-remake-sing`    | https://looney-remake-sing.vercel.app    |
| website | `looney-remake-website` | https://looney-remake-website.vercel.app |

The projects belong to the Vercel team `glencoden` (`glencoden-bbd81bf7`), each with `apps/<app>` as its root directory, and hold the same variables as the `.env.local` files above, for the production environment only. They are built into the apps, so a change takes a new deployment. The addresses of the apps name each other: when one moves, change it in the variables of the other projects, in `SITE_URL` on Convex for cloud, and in the stage app for sing.

These are staging until cutover: the Vercel projects without `remake` in their name keep serving the live domains.

A push to `main` runs `.github/workflows/deploy.yml`, which deploys Convex and then the three apps. The repository secrets `CONVEX_DEPLOY_KEY` and `VERCEL_TOKEN` let it. By hand, from a clean clone, since the CLI uploads the folder as it is:

```sh
pnpm --filter @looney/api exec convex deploy
vercel deploy --prod --project looney-remake-<app> --scope glencoden-bbd81bf7
```

The stage app is packaged for production with its two variables in front of the command, which win over `apps/tool/.env.local`:

```sh
MAIN_VITE_CONVEX_URL=https://clean-whale-926.convex.cloud \
MAIN_VITE_SING_URL=https://looney-remake-sing.vercel.app \
  pnpm --filter @looney/tool run package
```
