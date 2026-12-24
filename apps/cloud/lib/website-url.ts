const url = process.env.NEXT_PUBLIC_WEBSITE_URL

if (!url) {
    throw new Error('NEXT_PUBLIC_WEBSITE_URL is not set')
}

/** Origin of the website, which serves the public setlist pages. */
export const WEBSITE_URL: string = url
