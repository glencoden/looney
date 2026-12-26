# Signal watcher

Hands what is written in the band's Signal group to the Convex deployment, where the bot reads it. Two containers:

- `signal-api`: [signal-cli-rest-api](https://github.com/bbernhard/signal-cli-rest-api), a Signal client with a phone number of its own, the bot's. It is an ordinary member of the group and never writes.
- `watcher`: the program in this folder. It takes the text messages of groups from `signal-api`, keeps them in an outbox on disk until the deployment has them, and posts them to `/chat/ingest`.

Neither publishes a port. The deployment stores messages only of a group an admin has linked. Together the containers may use 384 MB of memory; the image of `signal-api` takes 1.4 GB of disk.

## Set it up

You need a phone number that can receive one SMS or call and is not in use with Signal: registering it here ends Signal on any other phone that has it. A prepaid SIM works, and so does a landline, by call.

### 1. Copy it to the server

On your machine, from the repository root, with `SERVER` as in `ssh $SERVER`:

```sh
pnpm install
pnpm --filter @looney/signal-watcher build
ssh $SERVER mkdir -p signal-watcher
rsync -a services/signal-watcher/{dist,Dockerfile,docker-compose.yml,env.example} $SERVER:signal-watcher/
```

The rest happens on the server, in `~/signal-watcher`. Begin with the settings, of which the secret comes later:

```sh
cp -n env.example .env && chmod 600 .env
nano .env        # SIGNAL_NUMBER, for example +4915112345678
```

### 2. Register the number

Start the Signal client alone, and define a shorthand, since it can be reached only from inside:

```sh
docker compose up -d --wait signal-api
NUMBER=+4915112345678
api() { docker compose exec -T signal-api curl -sS -H 'Content-Type: application/json' "$@"; echo; }
```

Signal asks for a captcha:

1. Open https://signalcaptchas.org/registration/generate.html in a browser and solve it.
2. Right-click "Open Signal" and copy the link. It begins with `signalcaptcha://`. Leave that part out below. It is valid for a few minutes.

```sh
CAPTCHA='signal-hcaptcha.…'
api -X POST localhost:8080/v1/register/$NUMBER -d '{"captcha":"'"$CAPTCHA"'"}'
```

No output means that the SMS is on its way. For a landline let that attempt pass, wait a minute, solve another captcha and ask for a call:

```sh
api -X POST localhost:8080/v1/register/$NUMBER -d '{"captcha":"'"$CAPTCHA"'","use_voice":true}'
```

Then, with the code of the SMS or the call:

```sh
api -X POST localhost:8080/v1/register/$NUMBER/verify/123456
```

Give it a name, which the group sees, and a PIN, without which nobody who gets hold of the number can register it again. Keep the PIN in the password manager.

```sh
api -X PUT localhost:8080/v1/profiles/$NUMBER -d '{"name":"Looney Bot"}'
api -X POST localhost:8080/v1/accounts/$NUMBER/pin -d '{"pin":"<PIN>"}'
api localhost:8080/v1/accounts        # lists the number
```

### 3. Create the ingest secret

In cloud, as an admin: Settings → Chat → name it "Server" → Create secret. It is shown once. Put it into `.env` as `INGEST_SECRET`, check `INGEST_URL`, and start everything:

```sh
docker compose up -d --build
docker compose logs -f watcher
```

`"event":"connected"` says that it listens.

### 4. Add the bot to the group

A member of the band adds the number to the group in Signal, as they would add a person. Signal may only invite it at first. List the groups a minute later:

```sh
api localhost:8080/v1/groups/$NUMBER
```

If the number stands under `pending_invites` of the group, accept with the group's `id` from that list, which begins with `group.`:

```sh
api -X POST localhost:8080/v1/groups/$NUMBER/<id>/join
```

### 5. Link the group

Somebody writes a message in the group. In cloud under Settings → Chat the group appears by its name as "Not linked": link it. That first message itself is not kept; nothing is before a group is linked. No id has to be typed. It is `internal_id` in the list above, should you want to compare.

### 6. Try it

1. In cloud set the bot to "Dry run".
2. Write in the group, for example: "Soundcheck am <date of an event> erst um 18 Uhr".
3. After a pause of a minute Settings → Chat → Chat activity shows what the bot read and what it would have changed.
4. Under Members, say which member each Signal sender is. The bot then knows whom "ich" means.
5. After a week of dry runs that look right, set it to "On".

## Look after it

`docker compose logs --since 1h watcher` has a `health` line every five minutes:

| Field           | Means                                                             |
| --------------- | ----------------------------------------------------------------- |
| `isConnected`   | It listens to `signal-api`                                        |
| `waiting`       | Messages the deployment does not have yet. They go out in order.  |
| `rejected`      | Messages it turned down as malformed, kept in the outbox database |
| `lastMessageAt` | When the last one came in since the start                         |

- `delivery failed` with status 401: the ingest secret was revoked. Create a new one, put it into `.env`, and run `docker compose up -d`. What came in meanwhile is delivered then.
- `disconnected … is not registered`: `signal-api` has lost the account, or `SIGNAL_NUMBER` is not the one registered.
- While `watcher` is down, Signal keeps the messages and hands them over at the next connection. Signal deletes them after some weeks, and unregisters an account that has not connected for some months.

### Back up

The volume `signal-watcher_signal-data` is the bot's identity. Without it the number has to be registered again, with the PIN, and added to the group again. Whoever has a copy can read and write as the bot, so keep it encrypted. After registering, and after every update:

```sh
docker compose stop signal-api
docker run --rm -v signal-watcher_signal-data:/data:ro -v "$PWD":/backup alpine \
  tar czf /backup/signal-data.tgz -C /data .
docker compose start signal-api
```

Fetch the file with `scp` and delete it on the server. To restore, on a machine where the containers are stopped:

```sh
docker run --rm -v signal-watcher_signal-data:/data -v "$PWD":/backup alpine \
  tar xzf /backup/signal-data.tgz -C /data
```

Never run two copies of one account at the same time: they spoil each other's keys.

### Updates

Signal changes its protocol, and a signal-cli of some months ago stops receiving. It shows as errors in `docker compose logs signal-api`, or as a health line whose `lastMessageAt` stands still although people write. Look every two or three months anyway:

1. Take the latest version from https://github.com/bbernhard/signal-cli-rest-api/releases and read its notes.
2. Back up as above.
3. Set the version in `docker-compose.yml`, here in the repository and on the server.
4. `docker compose pull signal-api && docker compose up -d`, then write in the group and see `received` go up.

Going back to an older version needs the backup, since a newer one may have changed the data.

A new version of the watcher itself: build and `rsync` as in step 1, then `docker compose up -d --build`.

## Work on it

`pnpm --filter @looney/signal-watcher test` runs it against a Signal API and an ingest endpoint of its own. To see a message go all the way without a phone number, play the Signal API:

```sh
cd services/signal-watcher
node test/replay.ts 8099 "Replay group" "Jonas: Soundcheck am Samstag erst 18 Uhr"
```

and in another terminal, with an ingest secret of the dev deployment:

```sh
SIGNAL_API_URL=http://127.0.0.1:8099 SIGNAL_NUMBER=+4915550000000 STORE_PATH=/tmp/outbox.db \
INGEST_URL=https://<dev deployment>.convex.site/chat/ingest INGEST_SECRET=<secret> node dist/main.js
```
