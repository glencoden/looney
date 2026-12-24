const url = process.env.NEXT_PUBLIC_WEBSITE_URL

if (!url) {
    throw new Error('NEXT_PUBLIC_WEBSITE_URL is not set')
}

/** Origin of this app, printed on what customers take with them. */
export const WEBSITE_URL: string = url
