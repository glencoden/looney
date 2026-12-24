// Every text of the German website. A text marked `placeholder` stands in for
// what the band will write; the rest names things and is meant to stay.
import { placeholder, type SiteContent } from './site-content'

export const de: SiteContent = {
    landing: {
        locale: 'de',
        band: { name: 'Looneytunez', email: 'mail@looneytunez.de' },
        navigation: {
            label: 'Bereiche der Seite',
            skip: 'Zum Inhalt',
            top: 'Nach oben',
            events: 'Events',
            songs: 'Songs',
            references: 'Referenzen',
            contact: 'Kontakt',
        },
        otherLanguage: { locale: 'en', label: 'English', href: '/en' },
        hero: {
            title: 'Live Rock Karaoke',
            tagline: placeholder`Du singst. Wir spielen.`,
            cta: 'Band buchen',
            tape: [
                placeholder`Mikro an`,
                placeholder`Du singst`,
                placeholder`Wir spielen`,
            ],
            video: {
                label: 'Teaser: Gäste singen mit der Band',
                play: 'Video abspielen',
                pause: 'Video anhalten',
                soundOn: 'Ton an',
                soundOff: 'Ton aus',
            },
        },
        events: {
            heading: 'Events',
            empty: placeholder`Gerade kein öffentlicher Termin.`,
            emptyAction: placeholder`Dann spielen wir bei dir`,
            past: placeholder`Neulich`,
            defaultNote: placeholder`Looneytunez live!`,
        },
        songs: {
            heading: 'Songs',
            count: '{count} Songs',
            unknownGenre: 'Und außerdem',
            empty: placeholder`Die Liste wird gerade gestimmt.`,
        },
        references: {
            heading: 'Referenzen',
            empty: placeholder`Hier hängen bald Logos.`,
        },
        faq: {
            heading: 'Fragen',
            items: [
                {
                    question: 'Was ist Live-Karaoke?',
                    answer: placeholder`Karaoke mit echter Band statt Playback. Eure Gäste suchen sich einen Song aus, kommen auf die Bühne und singen. Wir spielen live dazu, der Text läuft auf dem Bildschirm mit.`,
                },
                {
                    question: 'Wie viele Songs stehen zur Wahl?',
                    answer: placeholder`Aktuell {songCount}: Rock, Pop und Klassiker, die jeder mitsingen kann. Die ganze Liste steht oben unter Songs.`,
                },
                {
                    question: 'Wie lange spielt ihr?',
                    answer: placeholder`Üblich sind zwei bis drei Sets über den Abend, zusammen rund zwei bis drei Stunden. Kürzer oder länger geht nach Absprache.`,
                },
                {
                    question: 'Was braucht ihr vor Ort?',
                    answer: placeholder`Eine Bühne oder freie Fläche von etwa 4 × 3 Metern, Strom und WLAN oder Mobilfunk für die Anmeldung der Gäste. Ton, Licht und den Bildschirm für die Texte bringen wir auf Wunsch mit.`,
                },
                {
                    question: 'Wie melden sich die Gäste an?',
                    answer: placeholder`Mit dem eigenen Handy: QR-Code scannen, Song aussuchen, Namen eintragen. Ohne App und ohne Konto.`,
                },
                {
                    question: 'Wie bucht man euch?',
                    answer: placeholder`Schreibt uns über das Formular unten Datum, Ort und Anlass, ob Firmenfeier, Hochzeit oder Clubnacht. Wir melden uns mit einem Angebot.`,
                },
            ],
        },
        contact: {
            heading: 'Kontakt',
            direct: 'Oder direkt:',
            occasions: ['Firmenfeier', 'Hochzeit', 'Clubnacht'],
            form: {
                name: 'Name',
                email: 'E-Mail',
                eventDate: 'Datum',
                eventPlace: 'Ort',
                message: 'Nachricht',
                optional: 'optional',
                honeypot: 'Website (bitte leer lassen)',
                submit: 'Abschicken',
                errors: {
                    required: 'Das fehlt noch.',
                    email: 'Das ist keine E-Mail-Adresse.',
                    date: 'Das ist kein Datum.',
                    tooLong: 'Das ist zu lang.',
                    tooFast: 'Das ging schnell. Schick es noch einmal ab.',
                    rateLimited:
                        'Das waren viele Nachrichten. Versuch es später noch einmal.',
                    failed: 'Das hat nicht geklappt. Schreib uns direkt:',
                },
                success: {
                    title: 'Danke, {name}!',
                    text: placeholder`Deine Nachricht ist da. Wir melden uns.`,
                    again: 'Noch eine Nachricht',
                },
            },
        },
        footer: {
            imprint: { label: 'Impressum', href: '/impressum' },
            privacy: { label: 'Datenschutz', href: '/datenschutz' },
            rights: 'Rechtliches',
        },
    },

    meta: {
        title: 'Looneytunez: Live Rock Karaoke mit Band',
        description: placeholder`Live-Rock-Karaoke-Band aus Berlin für Firmenfeier, Hochzeit und Clubnacht. Eure Gäste singen, die Band spielt live. Songliste, Termine und Buchungsanfrage.`,
        about: placeholder`Looneytunez ist eine Live-Karaoke-Band aus Berlin. Gäste wählen am eigenen Handy einen Song, kommen auf die Bühne und singen, die Band begleitet sie live, der Text läuft auf dem Bildschirm mit. Die Band spielt deutschlandweit auf Firmenfeiern, Hochzeiten und Clubnächten.`,
        genres: ['Rock', 'Pop', 'Karaoke'],
        ogAlt: 'Looneytunez: Live Rock Karaoke mit Band',
        ogTagline: placeholder`Du singst. Wir spielen.`,
    },

    sameAs: [
        // placeholder: the band's profiles, for example
        // 'https://www.instagram.com/…', 'https://www.youtube.com/@…'
    ],

    imprint: {
        title: 'Impressum',
        description: 'Impressum von Looneytunez.',
        placeholderNotice:
            'Diese Seite enthält Platzhalter. Markierte Abschnitte müssen vor der Veröffentlichung ausgefüllt werden.',
        placeholderMark: 'Platzhalter',
        sections: [
            {
                heading: 'Angaben gemäß § 5 DDG',
                isPlaceholder: true,
                paragraphs: [
                    placeholder`[Vor- und Nachname oder Firma]\n[Straße und Hausnummer]\n[PLZ und Ort]`,
                ],
            },
            {
                heading: 'Kontakt',
                isPlaceholder: true,
                paragraphs: [
                    placeholder`Telefon: [Telefonnummer]\nE-Mail: mail@looneytunez.de`,
                ],
            },
            {
                heading: 'Umsatzsteuer',
                isPlaceholder: true,
                paragraphs: [
                    placeholder`[Umsatzsteuer-Identifikationsnummer gemäß § 27 a UStG oder Hinweis auf die Kleinunternehmerregelung]`,
                ],
            },
            {
                heading: 'Verantwortlich für den Inhalt gemäß § 18 Abs. 2 MStV',
                isPlaceholder: true,
                paragraphs: [placeholder`[Name und Anschrift]`],
            },
        ],
    },

    privacy: {
        title: 'Datenschutz',
        description: 'Datenschutzerklärung von Looneytunez.',
        placeholderNotice:
            'Diese Seite beschreibt, was die Website technisch tut. Markierte Abschnitte sind Platzhalter, und der gesamte Text ist vor der Veröffentlichung rechtlich zu prüfen.',
        placeholderMark: 'Platzhalter',
        sections: [
            {
                heading: 'Verantwortlich',
                isPlaceholder: true,
                paragraphs: [
                    placeholder`[Name und Anschrift des Verantwortlichen, wie im Impressum]\nE-Mail: mail@looneytunez.de`,
                ],
            },
            {
                heading: 'Keine Cookies, kein Tracking',
                paragraphs: [
                    'Diese Website setzt keine Cookies und speichert nichts in deinem Browser. Sie nutzt keine Analyse- oder Werbedienste und bindet keine Inhalte von Dritten ein: Schriften, Bilder und das Video kommen von dieser Website selbst.',
                ],
            },
            {
                heading: 'Hosting: Vercel',
                paragraphs: [
                    'Die Website wird von Vercel Inc. (USA) ausgeliefert. Beim Aufruf verarbeitet Vercel technisch notwendige Verbindungsdaten wie IP-Adresse, Zeitpunkt, aufgerufene Adresse und Browserkennung, um die Seite auszuliefern und Angriffe abzuwehren.',
                ],
            },
            {
                heading: 'Inhalte und Nachrichten: Convex',
                paragraphs: [
                    'Termine, Songliste, Logos und die Nachrichten aus dem Kontaktformular liegen in einer Datenbank von Convex, Inc. (USA). Dein Browser spricht dabei nur mit dieser Website; sie gibt die Daten weiter.',
                ],
            },
            {
                heading: 'Kontaktformular: Resend',
                paragraphs: [
                    'Wenn du das Formular abschickst, speichern wir Name, E-Mail-Adresse, Nachricht und, falls angegeben, Datum und Ort der Veranstaltung. Die Nachricht wird über den Dienst Resend (Resend, Inc., USA) als E-Mail an uns geschickt, damit wir antworten können. Ein unsichtbares Feld und eine Mengenbegrenzung halten automatische Einsendungen ab; dafür wird ein nicht umkehrbarer Hashwert deiner E-Mail-Adresse für kurze Zeit gezählt.',
                ],
            },
            {
                heading: 'Rechtsgrundlagen und Speicherdauer',
                isPlaceholder: true,
                paragraphs: [
                    placeholder`[Rechtsgrundlagen nach Art. 6 DSGVO für Auslieferung und Kontaktanfragen, Angaben zur Übermittlung in die USA und zu den Verträgen mit den genannten Dienstleistern, Löschfristen für Anfragen]`,
                ],
            },
            {
                heading: 'Deine Rechte',
                isPlaceholder: true,
                paragraphs: [
                    placeholder`[Auskunft, Berichtigung, Löschung, Einschränkung, Widerspruch, Datenübertragbarkeit, Beschwerde bei der zuständigen Aufsichtsbehörde mit Name und Anschrift]`,
                ],
            },
        ],
    },

    notFound: {
        title: 'Diese Seite gibt es nicht',
        home: 'Zur Startseite',
    },
}
