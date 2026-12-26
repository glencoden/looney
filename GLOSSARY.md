# Glossary

Each entry says what a thing is and is not. Code, copy and prompts use these words. Where an older name is still in circulation it is listed under _Avoid_.

## People

**User**: A person who has signed in, or has been named ahead of their first sign-in. A user can do nothing without a membership.

**Organization**: A band or company that plans events and runs sessions. Everything else belongs to exactly one organization.

**Membership**: A user's belonging to an organization, with a role.

**Invitation**: An admin's offer to one email address to become a member. Only a sign-in with that address accepts it.

**Role**: `admin` or `member`. An admin manages the organization itself: its members, its slot definitions, its catalogue, and whether an event is cancelled or deleted. A member plans events and runs sessions.
_Avoid_: host, permission role.

**Guest**: A person in the audience who joined a session from their phone. A guest is not a user and never signs in.

## Catalogue

**Song**: A piece the band can play, with artist, title, genre and lyrics.

**Lyrics**: A song's text, split into lines, words and syllables. The syllable is the unit the stage screen highlights.

**Syllable break**: The mark between two syllables of a word in lyrics. It is not a hyphen, which is part of the text and shown.

**Pause**: A step during which nothing new is highlighted, marked `○` in stored lyrics and in the editor. It is part of the lyrics' timing, never of the text a singer or guest reads.

**Syllable check**: Asking a model for the breaks of the words that have none. A person accepts what it proposes. It never touches a pause.

**Favourite**: A mark the organization puts on a song to recommend it to guests. It is not a guest's personal choice.

**Setlist**: An ordered selection of songs offered at an occasion.

**Public setlist page**: A setlist's page for people outside the organization, reachable by link and printable.

**Website setlist**: The one setlist whose songs the website lists. An organization has one or none.

## Events

**Event**: An engagement the organization plays: a date, a place, the customer's contact person, a link to the venue or agency, optionally the fee, and everything else the band needs to know to turn up.

**Schedule**: An event's ordered list of schedule items.

**Schedule item**: One line of an event's day, such as arrival, setup, dinner or play time. Both its time and its label are free text.

**Lineup**: The lineup slots of one event, taken together.

**Slot definition**: A position an organization fills at every event, such as drums, guitar, bass or host. Defined once per organization. Archived, it is gone from the events from that day on and stays at the earlier ones.

**Lineup slot**: One slot definition at one event. It names the member filling it, a free note, and three duties: carry there, setup, carry back.
_Avoid_: slot, on its own.

**Duty**: One of the three things a lineup slot's member may take on for an event besides playing: carrying gear there, setting it up, carrying it back.

**History**: The changes of an event since it was created, each with who made it, what was there before and what came of it. In code it is the event's _log_. Nothing in it is changed or deleted.

## Chat

**Chat message**: A text somebody wrote in a linked group. It is kept as it was written, and never changed. One that corrects another is a message of its own.
_Avoid_: message, on its own, where a contact message could be meant.

**Linked group**: A Signal group whose messages an admin has allowed in. Of any other group only the name is known.

**Sender**: Whoever writes in a linked group, by the name they use there. An admin says which member a sender is.

**Bot**: What reads the linked groups and enters into the events what the band has settled there, without asking. It never writes in the chat, and it is not a member. In a _dry run_ it only records what it would have changed.

**Bot turn**: One reading of the messages that have come in since the last one, with what the bot changed on their account. Most turns change nothing.

**Watcher**: The program that hands the messages of a Signal group on to an organization. An _ingest secret_ lets it.

## Karaoke

**Session**: One run of karaoke, during which guests sign up and sing. An organization may run several at once. A session may be attached to an event, and stays when that event is deleted. It is _open_ until it has ended: _not started_ before its start, _running_ after it.
_Avoid_: run, gig. The record of being signed in is a _sign-in session_, never a session.

**Lip**: One guest's sign-up to sing one song in a session, under a singer name. Named after the paper slips it replaces.

**Queue**: A session's lips in the order the band intends to call them.

**Lip status**: Where a lip is on its way to the stage: _waiting_, _up next_, _live_, _sung_, _no-show_ or _withdrawn_. A lip is _open_ in the first three.

**Sign-up**: In analytics, a lip that was not withdrawn.

**Called**: Of a lip, that it was live: it was sung or a no-show.

**Wait**: The time from a lip's sign-up to its call.

**Demo lip**: A lip a member adds, to fill the queue or open the evening. It does not count in analytics.
_Avoid_: internal lip.

**Board**: The full-screen view in which a member runs a session's queue.

**Stage screen**: The display the singer reads lyrics from, driven by the stage app.

**Stage app**: The app on the computer at the stage. In code it is the `tool`.

**Note signal**: The datagrams the band's plugin sends as notes are played. Each note is a begin and an end, its two _phases_, of three datagrams each.

**Step**: The lyrics moving by one syllable or pause, caused by a note or a key. A _reset_ takes them back to the start.

**Torn phase**: A phase whose three datagrams did not arrive together, the trace of a lost or doubled one.

**Join link**: The address, usually scanned as a QR code, that turns a phone into a guest of one session. It ends with the session's join code.

**Old join link**: A join link printed for the old product. It ends with the organization's legacy join secret and leads to whatever sessions are open.

**Stage key**: The secret that lets a stage app show an organization's sessions.

**Diagnostics**: What a stage app recorded about the note signal it received during a session, kept so that its behaviour can be understood away from the stage.

**Demo**: The sing app opened without a join link, working on the phone alone with nothing stored.

## Outside

**Reference**: A customer or venue the band has played for, shown on the website by its logo.

**Contact message**: What a visitor sends through the website's form. It is stored first and then mailed to the band's inbox; its _delivery_ says whether that mail has left.

**Lettering**: The Japanese line ライブ❤カラオケ!, "live ❤ karaoke!", which the website shows large and spells out among the reference logos.
