import { REFERENCE_NAME } from '@looney/domain/site'

/** `boston-consulting.png` as `Boston consulting`. */
export function nameFromFile(fileName: string): string {
    const name = fileName
        .replace(/\.[^.]+$/, '')
        .replace(/[\s_-]+/g, ' ')
        .trim()
        .slice(0, REFERENCE_NAME.maxLength)

    return name.charAt(0).toUpperCase() + name.slice(1)
}
