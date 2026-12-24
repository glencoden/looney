import { expect, test, vi } from 'vitest'
import type { StageTool } from '../model/stage-tool'
import { keyAct } from './key-act'

function press(key: string, held: { shiftKey?: true; metaKey?: true } = {}) {
    const calls: unknown[][] = []
    const spy = (name: string) =>
        vi.fn((...args: unknown[]) => void calls.push([name, ...args]))
    const tool = {
        toggleFullScreen: spy('fullScreen'),
        step: spy('step'),
        pickSongBeside: spy('beside'),
        pickSongByLetter: spy('letter'),
    } as unknown as StageTool

    keyAct(
        {
            key,
            shiftKey: false,
            metaKey: false,
            ctrlKey: false,
            altKey: false,
            ...held,
        },
        tool,
        spy('menu')
    )?.()

    return calls[0] ?? null
}

test('keeps the keys of the old tool', () => {
    expect(press('ArrowRight')).toEqual(['step', 'next'])
    expect(press('ArrowLeft')).toEqual(['step', 'previous'])
    expect(press('PageDown')).toEqual(['beside', 'next'])
    expect(press('PageUp')).toEqual(['beside', 'previous'])
    expect(press('F', { shiftKey: true })).toEqual(['fullScreen'])
    expect(press('f')).toEqual(['letter', 'f'])
    expect(press('ä')).toEqual(['letter', 'ä'])
    expect(press('.')).toEqual(['menu'])
})

test('leaves the rest alone', () => {
    expect(press('Shift')).toBeNull()
    expect(press('Tab')).toBeNull()
    expect(press('q', { metaKey: true })).toBeNull()
})
