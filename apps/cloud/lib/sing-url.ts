const url =
    process.env.NEXT_PUBLIC_SING_URL ||
    (process.env.NODE_ENV === 'development' ? 'http://localhost:3001' : null)

if (!url) {
    throw new Error('NEXT_PUBLIC_SING_URL is not set')
}

/** Origin of the sing app, where join links lead. */
export const SING_URL: string = url
