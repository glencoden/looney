// A phone may refuse storage altogether; the app then works without memory.

const PREFIX = 'looney.sing.'

export function readStored(key: string): string | null {
    try {
        return localStorage.getItem(PREFIX + key)
    } catch {
        return null
    }
}

/** Null removes it. */
export function writeStored(key: string, value: string | null) {
    try {
        if (value === null) {
            localStorage.removeItem(PREFIX + key)
        } else {
            localStorage.setItem(PREFIX + key, value)
        }
    } catch {
        // Nothing to do about it.
    }
}

export function readStoredJson<Value>(key: string): Value | null {
    try {
        return JSON.parse(readStored(key) ?? 'null') as Value | null
    } catch {
        return null
    }
}
