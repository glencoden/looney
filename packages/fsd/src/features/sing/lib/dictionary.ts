import type { RefusalCode } from '@looney/domain/refusal'

/** The refusals a guest can meet. */
type GuestRefusalCode = Extract<
    RefusalCode,
    | 'NOT_FOUND'
    | 'RATE_LIMITED'
    | 'TEXT_REQUIRED'
    | 'TEXT_TOO_LONG'
    | 'SESSION_NOT_STARTED'
    | 'SESSION_ENDED'
    | 'SESSION_FULL'
    | 'QUEUE_CHANGED'
    | 'LIP_LIMIT_REACHED'
    | 'SONG_ALREADY_CHOSEN'
>

const en = {
    locale: 'en',
    nav: { songs: 'Songs', mine: 'My songs', feedback: 'Feedback' },
    search: 'Song or artist',
    clearSearch: 'Clear search',
    noMatch: (search: string) => `Nothing matches “${search}”`,
    noSongs: 'No songs yet',
    otherSongs: 'More songs',
    genres: 'Genres',
    favorite: 'The band recommends it',
    yours: 'On your list',
    demo: 'Demo',
    close: 'Close',
    share: {
        open: 'Show the QR code',
        title: 'Bring your friends',
        send: 'Share link',
        copy: 'Copy link',
        copied: 'Copied',
        qr: (title: string) => `Join link of ${title}`,
    },
    signUp: {
        whoSings: 'Who is singing?',
        name: 'Your name',
        nameMissing: 'Your name first',
        go: 'Let’s go!',
        opensIn: 'Sign-up opens in',
        limit: 'Three songs at a time. Sing one first, or withdraw one.',
        sung: 'Already sung tonight. The band rarely plays a song twice.',
        queued: (count: number) =>
            count === 1
                ? 'Already in the queue once.'
                : `Already in the queue ${count} times.`,
        offline: 'No connection. It is sent as soon as you are back.',
        done: 'You’re in!',
        another: 'Another song',
        failed: (title: string) => `“${title}” was not signed up.`,
    },
    status: {
        sending: 'Sending…',
        next: 'You’re next',
        ahead: (count: number) => `${count} ahead of you`,
        upNext: 'Up soon',
        live: 'Live now',
        sung: 'Sung',
        'no-show': 'Missed',
        withdrawn: 'Withdrawn',
    },
    call: {
        upNext: 'Almost time!',
        upNextDetail: 'Stay close to the stage',
        live: 'You’re on!',
        liveDetail: 'Off to the stage',
        ok: 'Got it',
    },
    mine: {
        empty: 'No song yet',
        pick: 'Pick a song',
        earlier: 'Earlier',
        withdraw: (title: string) => `Withdraw “${title}”`,
        withdrawQuestion: (title: string) => `Withdraw “${title}”?`,
        withdrawConfirm: 'Withdraw',
        keep: 'Keep it',
        withdrawFailed: (title: string) => `“${title}” was not withdrawn.`,
    },
    feedback: {
        title: 'How was it?',
        placeholder: 'Tell the band…',
        send: 'Send',
        update: 'Update',
        thanks: 'Thanks!',
    },
    notStarted: 'Starts in',
    ended: {
        title: 'Thank you!',
        sung: 'You sang',
        website: 'More of the band',
    },
    offline: 'No connection. Trying again…',
    join: {
        choose: 'Where are you tonight?',
        none: 'No session is running right now',
        unknown: 'This link leads nowhere',
        demo: 'Try the demo',
    },
    dismiss: 'Dismiss',
    reload: 'Load again',
    failed: 'That did not work. Try again.',
    refusal: {
        NOT_FOUND: 'This is no longer on the list.',
        RATE_LIMITED: 'Too fast. Try again in a moment.',
        TEXT_REQUIRED: 'This cannot be empty.',
        TEXT_TOO_LONG: 'This is too long.',
        SESSION_NOT_STARTED: 'Sign-up has not opened yet.',
        SESSION_ENDED: 'The session has ended.',
        SESSION_FULL: 'The session is full. Ask the band.',
        QUEUE_CHANGED: 'Too late: the band has moved it already.',
        LIP_LIMIT_REACHED: 'You already have three songs in the queue.',
        SONG_ALREADY_CHOSEN: 'You already have this song in the queue.',
    } satisfies Record<GuestRefusalCode, string> as Partial<
        Record<RefusalCode, string>
    >,
}

export type Dictionary = typeof en

const de: Dictionary = {
    locale: 'de',
    nav: { songs: 'Songs', mine: 'Meine Songs', feedback: 'Feedback' },
    search: 'Song oder Artist',
    clearSearch: 'Suche leeren',
    noMatch: (search) => `Nichts gefunden für „${search}“`,
    noSongs: 'Noch keine Songs',
    otherSongs: 'Weitere Songs',
    genres: 'Genres',
    favorite: 'Tipp der Band',
    yours: 'Auf deiner Liste',
    demo: 'Demo',
    close: 'Schließen',
    share: {
        open: 'QR-Code zeigen',
        title: 'Hol deine Leute dazu',
        send: 'Link teilen',
        copy: 'Link kopieren',
        copied: 'Kopiert',
        qr: (title) => `Link zu ${title}`,
    },
    signUp: {
        whoSings: 'Wer singt?',
        name: 'Dein Name',
        nameMissing: 'Erst dein Name',
        go: 'Los geht’s!',
        opensIn: 'Anmeldung startet in',
        limit: 'Drei Songs auf einmal. Sing erst einen, oder zieh einen zurück.',
        sung: 'Heute schon gesungen. Zweimal spielt die Band einen Song selten.',
        queued: (count) =>
            count === 1
                ? 'Steht schon einmal in der Schlange.'
                : `Steht schon ${count}-mal in der Schlange.`,
        offline: 'Kein Netz. Wir senden es, sobald du wieder Empfang hast.',
        done: 'Du bist dabei!',
        another: 'Noch ein Song',
        failed: (title) => `„${title}“ wurde nicht angemeldet.`,
    },
    status: {
        sending: 'Wird gesendet …',
        next: 'Du bist als Nächstes dran',
        ahead: (count) => `Noch ${count} vor dir`,
        upNext: 'Gleich dran',
        live: 'Jetzt live',
        sung: 'Gesungen',
        'no-show': 'Verpasst',
        withdrawn: 'Zurückgezogen',
    },
    call: {
        upNext: 'Gleich geht’s los!',
        upNextDetail: 'Bleib in der Nähe der Bühne',
        live: 'Du bist dran!',
        liveDetail: 'Ab auf die Bühne',
        ok: 'Alles klar',
    },
    mine: {
        empty: 'Noch kein Song',
        pick: 'Song aussuchen',
        earlier: 'Vorher',
        withdraw: (title) => `„${title}“ zurückziehen`,
        withdrawQuestion: (title) => `„${title}“ zurückziehen?`,
        withdrawConfirm: 'Zurückziehen',
        keep: 'Behalten',
        withdrawFailed: (title) => `„${title}“ wurde nicht zurückgezogen.`,
    },
    feedback: {
        title: 'Wie war’s?',
        placeholder: 'Sag’s der Band …',
        send: 'Senden',
        update: 'Aktualisieren',
        thanks: 'Danke!',
    },
    notStarted: 'Los geht’s in',
    ended: {
        title: 'Danke!',
        sung: 'Du hast gesungen',
        website: 'Mehr von der Band',
    },
    offline: 'Kein Netz. Wir versuchen es weiter …',
    join: {
        choose: 'Wo bist du heute?',
        none: 'Gerade läuft keine Session',
        unknown: 'Dieser Link führt nirgendwohin',
        demo: 'Demo ausprobieren',
    },
    dismiss: 'Ausblenden',
    reload: 'Neu laden',
    failed: 'Das hat nicht geklappt. Versuch’s nochmal.',
    refusal: {
        NOT_FOUND: 'Das steht nicht mehr auf der Liste.',
        RATE_LIMITED: 'Zu schnell. Versuch’s gleich nochmal.',
        TEXT_REQUIRED: 'Das darf nicht leer sein.',
        TEXT_TOO_LONG: 'Das ist zu lang.',
        SESSION_NOT_STARTED: 'Die Anmeldung ist noch nicht offen.',
        SESSION_ENDED: 'Die Session ist vorbei.',
        SESSION_FULL: 'Die Session ist voll. Frag die Band.',
        QUEUE_CHANGED: 'Zu spät: Die Band hat ihn schon verschoben.',
        LIP_LIMIT_REACHED: 'Du hast schon drei Songs in der Schlange.',
        SONG_ALREADY_CHOSEN: 'Diesen Song hast du schon in der Schlange.',
    },
}

/** German for a phone that prefers it over English, else English. */
export function dictionaryFor(languages: readonly string[]): Dictionary {
    const preferred = languages
        .map((language) => language.toLowerCase().split('-')[0])
        .find((language) => language === 'de' || language === 'en')

    return preferred === 'de' ? de : en
}

export const DICTIONARIES = { en, de }
