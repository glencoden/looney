// Every text of the English website. A text marked `placeholder` stands in for
// what the band will write; the rest names things and is meant to stay.
import { placeholder, type SiteContent } from './site-content'

export const en: SiteContent = {
    landing: {
        locale: 'en',
        band: { name: 'Looneytunez', email: 'mail@looneytunez.de' },
        navigation: {
            label: 'Sections of the page',
            skip: 'Skip to content',
            top: 'Back to top',
            events: 'Events',
            songs: 'Songs',
            references: 'Clients',
            contact: 'Contact',
        },
        otherLanguage: { locale: 'de', label: 'Deutsch', href: '/' },
        hero: {
            title: 'Live Rock Karaoke',
            tagline: placeholder`You sing. We play.`,
            cta: 'Book the band',
            tape: [
                placeholder`Mic on`,
                placeholder`You sing`,
                placeholder`We play`,
            ],
            video: {
                label: 'Teaser: guests singing with the band',
                play: 'Play video',
                pause: 'Pause video',
                soundOn: 'Sound on',
                soundOff: 'Sound off',
            },
        },
        events: {
            heading: 'Events',
            empty: placeholder`No public date right now.`,
            emptyAction: placeholder`So we play at yours`,
            past: placeholder`The other night`,
            defaultNote: placeholder`Looneytunez live!`,
        },
        songs: {
            heading: 'Songs',
            count: '{count} songs',
            unknownGenre: 'And also',
            empty: placeholder`The list is being tuned.`,
        },
        references: {
            heading: 'Clients',
            empty: placeholder`Logos will hang here soon.`,
        },
        faq: {
            heading: 'Questions',
            items: [
                {
                    question: 'What is live karaoke?',
                    answer: placeholder`Karaoke with a real band instead of a backing track. Your guests pick a song, come on stage and sing. We play it live, and the lyrics run on the screen.`,
                },
                {
                    question: 'How many songs are there to choose from?',
                    answer: placeholder`{songCount} right now: rock, pop and classics everybody can sing along to. The whole list is further up under Songs.`,
                },
                {
                    question: 'How long do you play?',
                    answer: placeholder`Usually two or three sets over the evening, two to three hours altogether. Shorter or longer by arrangement.`,
                },
                {
                    question: 'What do you need on site?',
                    answer: placeholder`A stage or free floor of about 4 × 3 metres, power, and Wi-Fi or mobile reception for the guests to sign up. We bring sound, lights and the lyrics screen if you want us to.`,
                },
                {
                    question: 'How do guests sign up?',
                    answer: placeholder`On their own phone: scan the QR code, pick a song, type a name. No app and no account.`,
                },
                {
                    question: 'How do we book you?',
                    answer: placeholder`Send us the date, the place and the occasion through the form below, be it a company party, a wedding or a club night. We get back to you with an offer. We are based in Berlin and play all over Germany.`,
                },
            ],
        },
        contact: {
            heading: 'Contact',
            direct: 'Or directly:',
            occasions: ['Company party', 'Wedding', 'Club night'],
            form: {
                name: 'Name',
                email: 'Email',
                eventDate: 'Date',
                eventPlace: 'Place',
                message: 'Message',
                optional: 'optional',
                honeypot: 'Website (please leave empty)',
                submit: 'Send',
                errors: {
                    required: 'This is still missing.',
                    email: 'This is not an email address.',
                    date: 'This is not a date.',
                    tooLong: 'This is too long.',
                    tooFast: 'That was fast. Send it once more.',
                    rateLimited: 'That was a lot of messages. Try again later.',
                    failed: 'That did not work. Write to us directly:',
                },
                success: {
                    title: 'Thanks, {name}!',
                    text: placeholder`Your message is here. We will be in touch.`,
                    again: 'Another message',
                },
            },
        },
        footer: {
            imprint: { label: 'Imprint', href: '/en/imprint' },
            privacy: { label: 'Privacy', href: '/en/privacy' },
            rights: 'Legal',
        },
    },

    meta: {
        title: 'Looneytunez: live rock karaoke with a band',
        description: placeholder`Live rock karaoke band from Berlin for company parties, weddings and club nights in Germany. Your guests sing, the band plays live. Song list, dates and booking.`,
        about: placeholder`Looneytunez is a live karaoke band from Berlin. Guests pick a song on their own phone, come on stage and sing while the band plays it live and the lyrics run on a screen. The band plays company parties, weddings and club nights all over Germany.`,
        genres: ['Rock', 'Pop', 'Karaoke'],
        ogAlt: 'Looneytunez: live rock karaoke with a band',
        ogTagline: placeholder`You sing. We play.`,
    },

    sameAs: [
        // placeholder: the band's profiles, for example
        // 'https://www.instagram.com/…', 'https://www.youtube.com/@…'
    ],

    imprint: {
        title: 'Imprint',
        description: 'Imprint of Looneytunez.',
        placeholderNotice:
            'This page contains placeholders. The marked sections must be filled in before it is published.',
        placeholderMark: 'Placeholder',
        sections: [
            {
                heading: 'Information according to § 5 DDG',
                isPlaceholder: true,
                paragraphs: [
                    placeholder`[First and last name, or company]\n[Street and number]\n[Postcode and town]`,
                ],
            },
            {
                heading: 'Contact',
                isPlaceholder: true,
                paragraphs: [
                    placeholder`Phone: [phone number]\nEmail: mail@looneytunez.de`,
                ],
            },
            {
                heading: 'VAT',
                isPlaceholder: true,
                paragraphs: [
                    placeholder`[VAT identification number according to § 27 a UStG, or a note on the small business rule]`,
                ],
            },
            {
                heading:
                    'Responsible for the content according to § 18 (2) MStV',
                isPlaceholder: true,
                paragraphs: [placeholder`[Name and address]`],
            },
        ],
    },

    privacy: {
        title: 'Privacy',
        description: 'Privacy notice of Looneytunez.',
        placeholderNotice:
            'This page describes what the website technically does. The marked sections are placeholders, and the whole text needs a legal review before it is published.',
        placeholderMark: 'Placeholder',
        sections: [
            {
                heading: 'Controller',
                isPlaceholder: true,
                paragraphs: [
                    placeholder`[Name and address of the controller, as in the imprint]\nEmail: mail@looneytunez.de`,
                ],
            },
            {
                heading: 'No cookies, no tracking',
                paragraphs: [
                    'This website sets no cookies and stores nothing in your browser. It uses no analytics or advertising services and embeds nothing from third parties: fonts, images and the video come from this website itself.',
                ],
            },
            {
                heading: 'Hosting: Vercel',
                paragraphs: [
                    'The website is served by Vercel Inc. (USA). When you open it, Vercel processes the connection data this technically requires, such as IP address, time, requested address and browser identification, to deliver the page and to fend off attacks.',
                ],
            },
            {
                heading: 'Content and messages: Convex',
                paragraphs: [
                    'Dates, the song list, logos and the messages from the contact form are kept in a database of Convex, Inc. (USA). Your browser only ever talks to this website, which passes the data on.',
                ],
            },
            {
                heading: 'Contact form: Resend',
                paragraphs: [
                    'When you send the form we store your name, email address, message and, if given, the date and place of the event. The message is sent to us as an email through the service Resend (Resend, Inc., USA), so that we can answer. A field nobody sees and a limit on the number of messages keep automated submissions away; for that, an irreversible hash of your email address is counted for a short time.',
                ],
            },
            {
                heading: 'Legal bases and retention',
                isPlaceholder: true,
                paragraphs: [
                    placeholder`[Legal bases under Art. 6 GDPR for delivery and for enquiries, transfers to the USA and the contracts with the services named, retention periods for enquiries]`,
                ],
            },
            {
                heading: 'Your rights',
                isPlaceholder: true,
                paragraphs: [
                    placeholder`[Access, rectification, erasure, restriction, objection, data portability, complaint to the supervisory authority with its name and address]`,
                ],
            },
        ],
    },

    notFound: {
        title: 'This page does not exist',
        home: 'To the home page',
    },
}
