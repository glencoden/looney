import type { StageTool } from '../model/stage-tool'

type KeyPress = Pick<
    KeyboardEvent,
    'key' | 'shiftKey' | 'metaKey' | 'ctrlKey' | 'altKey'
>

/** What a key does on the stage screen. Null for one that does nothing. */
export function keyAct(
    { key, shiftKey, metaKey, ctrlKey, altKey }: KeyPress,
    tool: StageTool,
    openMenu: () => void
): (() => void) | null {
    if (metaKey || ctrlKey || altKey) {
        return null
    }

    if (shiftKey && key.toLowerCase() === 'f') {
        return tool.toggleFullScreen
    }

    switch (key) {
        case 'ArrowLeft':
            return () => tool.step('previous')
        case 'ArrowRight':
            return () => tool.step('next')
        case 'PageUp':
            return () => tool.pickSongBeside('previous')
        case 'PageDown':
            return () => tool.pickSongBeside('next')
        case '.':
            return openMenu
        default:
            return /^[\p{L}\p{N}]$/u.test(key)
                ? () => tool.pickSongByLetter(key)
                : null
    }
}
