import { linkParts } from './link-parts'

/** Text whose web addresses, email addresses and phone numbers can be tapped. */
export function LinkedText({ text }: { text: string }) {
    return linkParts(text).map((part, index) =>
        part.href ? (
            <TextLink key={index} href={part.href}>
                {part.text}
            </TextLink>
        ) : (
            part.text
        )
    )
}

/** Its tap target reaches beyond the line without moving the lines apart. */
export function TextLink({
    href,
    children,
}: {
    href: string
    children: string
}) {
    const isWebAddress = href.startsWith('http')

    return (
        <a
            href={href}
            {...(isWebAddress && { target: '_blank', rel: 'noreferrer' })}
            className="touch-manipulation py-3 font-semibold break-words underline decoration-2 underline-offset-4 outline-none hover:decoration-4 focus-visible:ring-2 focus-visible:ring-ring active:bg-yellow-300 active:text-black"
        >
            {children}
        </a>
    )
}
