/**
 * Joins class names, leaving out what is not one. Nothing is merged, so two
 * parts must not set the same property: a merging helper would cost a phone
 * more to download than this whole slice's styling logic.
 */
export const classes = (...parts: (string | false | null | undefined)[]) =>
    parts.filter(Boolean).join(' ')
