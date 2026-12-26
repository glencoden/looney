/** `dry-run`: the bot reads and decides, and what it would change is only recorded. */
export const BOT_MODES = ['off', 'dry-run', 'on'] as const

export type BotMode = (typeof BOT_MODES)[number]
