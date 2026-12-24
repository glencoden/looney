import { describe, expect, test } from 'vitest'
import {
    NOTE_SIGNAL_START,
    readDatagram,
    type DatagramReading,
} from './note-signal'

function readAll(datagrams: string[]): DatagramReading[] {
    let signal = NOTE_SIGNAL_START

    return datagrams.map((hex) => {
        const read = readDatagram(signal, hex)

        signal = read.signal

        return read.reading
    })
}

const stepsAt = (datagrams: string[]) =>
    readAll(datagrams).flatMap(({ isStep }, index) => (isStep ? [index] : []))

test('three datagrams begin a note and move on once, three end it and do nothing', () => {
    const readings = readAll(['01', '3c', '64', '01', '3c', '40', '01'])

    expect(
        readings.map(({ phase, part, isStep }) => [phase, part, isStep])
    ).toEqual([
        ['begin', 1, false],
        ['begin', 2, false],
        ['begin', 3, true],
        ['end', 1, false],
        ['end', 2, false],
        ['end', 3, false],
        ['begin', 1, false],
    ])
})

test('only the count matters, whatever the datagrams hold', () => {
    expect(stepsAt(Array(18).fill(''))).toEqual([2, 8, 14])
    expect(stepsAt([...'abcdefghijkl'])).toEqual([2, 8])
})

test('starting over is the only way back into step', () => {
    const { signal } = readDatagram(NOTE_SIGNAL_START, '01')

    expect(readDatagram(signal, '3c').reading.part).toBe(2)
    expect(readDatagram(NOTE_SIGNAL_START, '3c').reading.part).toBe(1)
})

describe('a mismatch', () => {
    const isMismatch = (begin: string, end: string) =>
        readAll(['01', begin, '64', '01', end, '40']).at(-1)!.isMismatch

    test('is a second datagram of the begin that sorts above that of the end', () => {
        expect(isMismatch('3c', '3c')).toBe(false)
        expect(isMismatch('3d', '3c')).toBe(true)
        expect(isMismatch('3c00', '3c')).toBe(true)
    })

    test('goes unnoticed the other way round, as in the old relay', () => {
        expect(isMismatch('3c', '3d')).toBe(false)
    })

    test('changes nothing about the count', () => {
        expect(
            stepsAt(['01', '3d', '64', '01', '3c', '40', '01', '3c', '64'])
        ).toEqual([2, 8])
    })
})
