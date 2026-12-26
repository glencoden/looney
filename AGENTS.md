# Looney

Tooling for a live karaoke band: planning events, running karaoke sessions on stage, and the band's public face. Read `GLOSSARY.md` whole before working on the product and use its terms in code, copy and prompts.

## Docs

- `AGENTS.md`: where code goes and the rules it follows.
- `GLOSSARY.md`: the domain language.
- `ENVIRONMENTS.md`: how local differs from deployed, and the variables behind that.
- `services/signal-watcher/README.md`: the runbook of the Signal watcher.

After a change, first delete what it made untrue. A reason lives in a name where a name can carry it, else in a comment at the declaration, and in a doc only when it has no single home in code. State the mechanism, never the evidence. The default is to write nothing. Scratch (plans, specs, screenshots) goes in `.scratch/`, which is ignored.

## Shape

A pnpm and turbo monorepo. Convex is the only backend: database, functions, scheduling, file storage, realtime. Clients read through live Convex queries; nothing polls.

| App       | Runtime                       | Audience                        | Identified by                         |
| --------- | ----------------------------- | ------------------------------- | ------------------------------------- |
| `cloud`   | Next.js, port 3000            | Members of an organization      | Better Auth: Google or email code     |
| `sing`    | Vite single-page app, 3001    | Guests at a session, on a phone | A guest token minted by the join link |
| `website` | Next.js, port 3002            | The public                      | Nothing                               |
| `tool`    | Electron with a Vite renderer | The stage screen                | A stage key of the organization       |

| Package                              | Holds                                                                               | May import            |
| ------------------------------------ | ----------------------------------------------------------------------------------- | --------------------- |
| `domain`                             | Plain TypeScript: value types, rules, bounds, state machines, refusal codes         | Nothing               |
| `api`                                | The Convex deployment, one folder per bounded context                               | `domain`, `ai`        |
| `ai`                                 | Every model call, through the Vercel AI Gateway, behind ports for the data it needs | `domain`              |
| `ui`                                 | Design tokens, brand scales, shadcn components                                      | Nothing               |
| `fsd`                                | The `widgets`, `features`, `entities` and `shared` layers of the React apps         | `api`, `domain`, `ui` |
| `eslint-config`, `typescript-config` | Tool configuration                                                                  |                       |

- `services/signal-watcher` runs outside of all this, in a container beside a Signal client. It imports `domain` alone, is built into one file, and knows the deployment only as the address it posts to.
- `sing` never waits for a server: the session's songs and the guest's lips are subscribed once, a screen change is local state, a write is an optimistic mutation. Opened without a join link it runs as a demo on local state.
- `tool` receives the stage's note signal over UDP. Its main process decides what the stage screen shows and records why; its renderer only draws. See Tool.
- `website` renders without auth or Convex providers, and a visitor's browser talks to it alone: it reads Convex on the server, hands the contact form's message on through its one route handler, and passes reference logos through its image optimizer. See Website. It also serves the public setlist pages, which read Convex on every request, so that a change or a withdrawal shows at once.

## Backend

### Bounded contexts

A context is a folder in `packages/api/convex` and a folder of the same name in `packages/domain/src`.

| Context        | Owns                                                      |
| -------------- | --------------------------------------------------------- |
| `identity`     | Users and signing in                                      |
| `organization` | Organizations, memberships, invitations, slot definitions |
| `catalog`      | Songs and setlists                                        |
| `event`        | Events, their schedule and lineup, and the log of both    |
| `karaoke`      | Sessions, guests, lips                                    |
| `stage`        | Stage keys and tool diagnostics                           |
| `chat`         | Chat messages, who sent them, and the bot that reads them |
| `generation`   | What each request to a model cost and how it ended        |
| `site`         | References and contact messages                           |
| `analytics`    | Read models over the other contexts                       |
| `mail`         | Sending mail. No tables, no public functions              |

A context touches another context's tables only through that context's model functions.

### Layers in a context

1. **Rules** in `packages/domain/src/<context>`: pure, no Convex import, unit-tested. A bound on a typed string is declared once here; the mutation refuses beyond it and the field carries it as `maxLength`.
2. **Tables** in `convex/<context>/tables.ts`, composed in `convex/schema.ts`. Validators derive unions from the domain's constant arrays.
3. **Model** functions, in `convex/<context>/<aggregate>Model.ts`, take `ctx` and hold the reads and writes of one aggregate, including invariants that span rows.
4. **Functions** are thin: validate, authorize, call the model. Every public function declares `args` and authorizes itself. A route or proxy is never a permission surface.

`auth.ts`, `auth.config.ts`, `http.ts`, `convex.config.ts` and `schema.ts` stay at the root of `convex/`. Module files are camelCase, since Convex allows no hyphens.

### Rules

- **Organization scope.** Every domain row carries `organizationId`. Functions are built with the builders in `convex/lib/functions.ts`, which resolve the caller before the handler runs: a member or admin of the organization, a guest by token, a stage by key, or explicitly public. A non-member is answered as if the row did not exist.
- **Roles.** `admin` and `member`, on the membership. Better Auth holds identity only.
- **Refusals.** A failure a person can act on is a `ConvexError` carrying a refusal code from `domain`. Anything else is a plain `Error`. The frontend maps every code to copy in one exhaustive record.
- **Time.** An instant is epoch milliseconds. A calendar day is an ISO string `YYYY-MM-DD`. Neither is derived from the other on the server: a function that needs the current day takes it from its caller as `today`. Schedule times are free text.
- **Events are logged.** `event/eventLedger.ts` alone writes events, their schedule and lineup, and appends each change to `event_change` in the same mutation: who, when, what was there and what is there now. Model functions take `MutationCtx` from `lib/context`, whose type leaves those tables out. A write to an event takes an `EventActor`. A new kind of change is added to `EventChange` in `domain` with what it does when replayed; `event/eventLog:check` replays the logs and compares. A deleted event keeps its rows.
- **The bot** has no way of its own into an event: a tool call becomes a `BotAct`, performed by the same model functions as a member's act, nested so that a refusal or a dry run takes back what it wrote. It must name a new message as its grounds. The model knows rows by references that stand for one turn, never by id. One turn at a time runs per group, claimed after a pause in the conversation, ended by its action or by a watchdog.
- **Public ids.** A row in a public URL has a random `publicId` that grants reading that page and nothing else; a session's is its `joinCode`, which also lets anyone become a guest. A secret that grants acting (guest token, stage key, ingest secret) is a separate, longer value.
- **Two at once.** A command names one row and the neighbour it goes in front of, never the whole list as its sender saw it. Where an act would undo what someone else has just done, it also names what it replaces and is refused if that has changed.
- **What many guests read** takes the join code as its only argument, so that one cached result answers them all. Only their own lips are read by guest token.
- **Side effects.** A mutation schedules mail and model calls with `ctx.scheduler.runAfter(0, …)`, so a provider outage never rolls back the row.
- **Model calls** run in Convex actions through `packages/ai`: a mutation claims the work, the action calls the model, one mutation lands the result or the failure. A harness holds what is fixed about a call; `generate` is the only place that sends one, and records each request through the caller's `GenerationStore`. Tests mock `@looney/ai` itself. What a harness makes of real input is judged by its evals in `packages/ai/evals`, run by hand after a change to its instructions, since they cost money.
- **Mail** goes through `sendMail` in `mail/send.ts`, which never sends to a test identity.
- **Files.** An upload is judged in an action by its content, never by the type its sender named, and stored again under the type found (`site/logo.ts`). An admin's action is built with `adminAction`.
- **Open to anyone.** A public mutation that stores what a stranger sends bounds it, limits it per sender and in total, and stores before it schedules the side effect, which records its own outcome on the row (`site/contactMessage.ts`). What a guest adds is limited per guest and per session, and a session holds no more guests and lips than `SESSION_GUEST_LIMIT` and `SESSION_LIP_LIMIT`, so that its reads stay bounded.
- **Reads.** `.collect()` only where the organization's own acts bound the rows: songs, setlists, members, upcoming events. What grows with use (past events, sessions, lips, guests, diagnostics) is paginated or read by a bounded index range. A list never returns lyrics.
- **Analytics** counts a session once it has ended: its end schedules a `session_digest`, what the session adds to every sum, and a period reads one digest per session. Whatever changes the lips of an ended session writes its digest again.
- **Tests.** Rules are tested in `domain`. Every refusal and every invariant of a model has a `convex-test` test beside it, built on `convex/lib/test.setup.ts`. A function open to more people than admins is named in `convex/lib/access.test.ts`. `e2e` walks the few journeys whose failure would spoil a gig night or lose a booking; it finds things by role and name, so one it cannot find lacks an accessible name.

## Frontend

Each app's root is the FSD `app` layer and its routes are the `pages` layer. A route file unwraps params and renders one widget or feature.

- A slice has segments (`ui`, `model`, `lib`) and a named-export `index.ts`. An app imports a slice as `@looney/fsd/<layer>/<slice>`; inside the package every import is relative, and one that leaves its slice names the other slice's folder, never a file in it. A layer imports only from layers below.
- `packages/fsd` imports nothing from Next.js or Electron. Navigation enters a slice as a prop: a link as `AppLink` from `shared/navigation`, which `cloud` implements in `lib/AppLink.tsx`.
- A slice in an organization reads it, the user and their role from `useMembership()` in `entities/membership`.
- `shared/ui` holds the parts screens are made of (`PageHeader`, `EmptyState`, `TextField`, `EditableText`, `ConfirmDialog`, `DragHandle`, `ShowMore`, …). An act's wait and refusal come from `useAct()` in `shared/convex`, shown with `busy()` on its button and `Refusal` beside it. A screen that is one form is a `FormScreen`. A detail screen whose thing can be deleted or archived there uses `useRemoval()`. An act that removes its own row runs in the part that stays, so its refusal has a place. An optimistic update changes a query's result with `changeQuery`.
- An `entities` slice exists only where more than one feature reshapes the same Convex type.
- `packages/ui/src/components` holds shadcn components restyled to the design system, ours to edit. Add one with `pnpm dlx shadcn@latest add <name>` in `packages/ui`, then restyle it like its neighbours. Product components go in `fsd`.
- Folders and non-component files are kebab-case, component files PascalCase. Name a file by what it does; no `use` prefix.
- No `useCallback` or `useMemo`: the React compiler does that.
- A list with a detail beside it is a `ListDetail`, rendered by the route's layout, so that the list keeps its search and place.
- State that must survive a reload lives in Convex or the URL.

### Cloud routes

`/start` receives every new sign-in session and sends it on to its organization. `proxy.ts` looks only at the session cookie. `/invitation/[secret]` is open to anyone, and signing in there accepts the invitation.

Signed-in routes live under `/[organizationSlug]`. The `(shell)` group renders the navigation, a left rail from `lg` up and a bottom bar below, with Events, Setlists, Songs and Analytics. Sessions belong to Events and live at `/events/sessions`. A past session's insights are at `/events/sessions/[sessionId]/insights`. A screen that fills the display, such as a session's board at `/events/sessions/[sessionId]/board`, is a sibling of the group. Website, for admins, is reached from the organization menu: `/website/references` and `/website/messages`. What the bot read and did is at `/chat`, for admins, reached from Settings and from an event's history at `/events/[eventId]/history`.

### Sing

`apps/sing` mounts `features/sing` and holds nothing but the page, its fonts and its icons. The path names what is open: `/j/<joinCode>` a session, `/start/<legacy join secret>` an old join link, `/` the demo. The query names the screen and the sheet on it, and the history is kept such that the back button closes the sheet, then leaves the screen, and only then the app.

- `GuestSession` is what the screens are built on. The server's session and the demo both provide it, and an act shows in it before the server has answered; what the server turns down lands in its `failure`.
- The phone keeps three things in its storage: the guest token per join code, the name last sung under, and each session's songs, so that scanning again shows the list at once. `index.html` asks for the session while the app is still loading.
- Every text comes from the slice's dictionary, in German or English by the phone's language.
- What a phone downloads is kept small: the app imports `theme.css` and names its own Tailwind sources, draws its icons from `ui/icons.tsx`, and joins class names with `classes` without merging them. A part it starts to share with `cloud` must not bring a merging helper or an icon package along.

### Website

`apps/website` mounts `widgets/landing-page`: one page of scroll sections, German at `/` and English at `/en`, each language under its own root layout. Imprint and privacy are pages beside it.

- Every word is in `content/de.ts` and `content/en.ts`. A text the band still has to write is marked `placeholder`. The page, its structured data, `llms.txt` and `llms-full.txt` are all made from these files and the same Convex reads, so they cannot disagree.
- The home pages are static and made anew at most once a minute (`revalidate`), without a webhook: what they show changes in several contexts and also with the calendar day. The first visit after a change still gets the page from before. A regeneration that cannot reach Convex fails and leaves that page in place; only a build goes on with empty lists.
- `pageMetadata` in `lib/seo/metadata.ts` gives every page its title, description, canonical address, the other languages and its share picture. `IS_LEGAL_TEXT_PENDING` in `lib/site.ts` keeps imprint and privacy out of search engines and the sitemap while they hold placeholders.
- The origin comes from `NEXT_PUBLIC_WEBSITE_URL` alone. No file names a domain.
- Scripts are for the navigation, the video and the form. Everything else is server-rendered: an image is a plain element made by `getImageProps`, a link to the form is styled by `CALL_TO_ACTION`, and the Japanese lettering is outlines in `model/lettering.ts`, since `next/image`, the button component and a font would each send code or bytes the page does not need. The teaser asks for nothing until the page has loaded.
- Motion is CSS tied to scrolling (`fly`), absent where the browser cannot do that or the visitor wants less of it. The stylesheet is `app/site.css`, which names the slices it draws; what only the landing page draws is in the slice's `landing-page.css`.

### Tool

`apps/tool` mounts `features/stage-screen`, which speaks to the main process through one typed port, `StageTool`, provided by the preload script. Opened in a browser during development, the page runs on `mock-tool.ts`: `?view=lyrics`, and so on for every `StageView`.

- `StageController` in the main process holds everything the screen shows: session, song, place in the lyrics, timers. It knows nothing of Electron, sockets or files, and is where behaviour is tested. The stage key, the Convex connection and the cache stay in the main process too; the page has no network access.
- The note signal is read by `readDatagram` in `domain/stage`, which only counts. How it goes wrong after a lost datagram is known and tested; it stays that way.
- Everything that reaches the tool or moves the screen is a `ToolLogEntry`. Entries go to a file first, and the upload reads the files, so the stage never waits for either. A replay feeds a log into a second `Performance` beside the stage's and writes apart from it.
- The screen is sized in `--u`, a hundredth of its width or what fits its height, never in fixed pixels. Only the menu and the pairing form, used from close up, look like the rest of the product.

### Interface rules

- **No lead text.** A heading is not followed by a sentence explaining the screen, and a card has no description restating its title. Copy says only what the surface cannot show.
- **Instant feedback.** Every pressable shows a pressed state on touch-down. A write is optimistic where its result is predictable; otherwise the control that started it shows the wait and keeps its label.
- **Pending is designed.** A loading view has the geometry of the loaded one.
- **Success is the changed thing itself**, not a toast. A refusal appears next to the control that caused it.
- **Destructive acts** ask once, in a dialog that names the thing. Taking one line out of a list that is retyped in a moment (a schedule item, a song of a setlist) asks nothing.
- Every screen works at 360 px wide and on a desktop.

## Design system

Neo-brutalist: square corners, black borders, hard offset shadows, three brand colours.

- **Scales.** `packages/ui/src/styles/scales.css` redeclares blue, pink and yellow, and holds `lemon`, the yellow of the old website. A brand colour changes there and nowhere else.
- **Two surfaces.** The stage is the blue page with light text; paper is a white sheet on it with dark text. `globals.css` declares the semantic tokens per surface; cards, dialogs, sheets and menus switch to paper by themselves, and `surface-paper` does it for a custom box. Style with semantic tokens so a component reads on both; the text of a failure is `text-refusal`.
- **Shadows** are `shadow-brutal-sm`, `shadow-brutal`, `shadow-brutal-lg`. A pressable moves into its shadow while pressed. On a phone `:active` comes late, so `sing` marks what a finger touches itself; the `pressed:` variant styles both.
- **Lists.** A list or box of paper that is no card is a `paper-sheet`. Its rows are divided by `divide-y divide-black/15`, a 2 px black line separates its sections, and a row or cell that can be pressed is a `pressable-row`. A switch or checkbox stands before its label.
- **Charts** lie on paper, in plain HTML and SVG, and live in `features/analytics`. A colour keeps its meaning in all of them: called or sung `blue-700`, not called `blue-400`, no-show `pink-500`, withdrawn `neutral-400`. Every value can be read without pointing at the chart.
- **Type.** `Text` carries the roles. Poppins for text; Pacifico (`font-display`) for display lines, which may flicker with `animate-flicker-primary`, `-secondary` or `-accent`.
- `/design` in `cloud` shows every token and component on both surfaces. Extend it when adding one.
- `globals.css` is `theme.css` plus the sources of every app and slice. `sing` imports `theme.css` and turns the stage pink.

## Working

- Done means: scoped `prettier --write` on touched files, then `pnpm typecheck`, `pnpm lint` and `pnpm test` from the root, all green. UI is looked at in a browser at phone and desktop width. Paths that cross sign-in are walked, and `pnpm test:e2e` is run where a change touches a journey.
- Look for the precedent in this repo before inventing a pattern.
- A commit is a subject, a blank line and an optional body. Conventional subject (`feat(cloud): …`). No attribution or trailers of any kind.
- Never write to a production deployment or a live domain without the developer's word.
