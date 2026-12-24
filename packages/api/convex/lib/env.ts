export function requireEnv(name: string): string {
    const value = process.env[name]

    if (!value) {
        throw new Error(`${name} is not set on this deployment`)
    }

    return value
}
