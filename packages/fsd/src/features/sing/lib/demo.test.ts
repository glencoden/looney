import { expect, test } from 'vitest'
import {
    demoReducer,
    queueOf,
    startDemo,
    type DemoAct,
    type DemoState,
} from './demo'
import { DEMO_SONGS } from './demo-songs'

const after = (state: DemoState, ...acts: DemoAct[]) =>
    acts.reduce(demoReducer, state)

const signUp = (index: number, singerName = 'Me'): DemoAct => ({
    kind: 'sign-up',
    songId: DEMO_SONGS[index]!._id,
    singerName,
})

const mine = (state: DemoState) => state.lips.filter(({ isMine }) => isMine)

const steps = (count: number): DemoAct[] =>
    Array.from({ length: count }, () => ({ kind: 'step' }))

test('the songs have ids of their own', () => {
    expect(new Set(DEMO_SONGS.map(({ _id }) => _id)).size).toBe(
        DEMO_SONGS.length
    )
})

test('starts with somebody on stage and a queue', () => {
    const { lips } = startDemo()

    expect(lips.map(({ status }) => status)).toEqual([
        'live',
        'up-next',
        'waiting',
        'waiting',
    ])
})

test('a sign-up joins the end of the queue and remembers the name', () => {
    const state = after(startDemo(), signUp(0, '  Ada  '))

    expect(queueOf(state.lips).at(-1)).toMatchObject({
        isMine: true,
        singerName: 'Ada',
        songId: DEMO_SONGS[0]!._id,
    })
    expect(state.singerName).toBe('Ada')
})

test('holds to the rules of a session', () => {
    const full = after(startDemo(), signUp(0), signUp(0), signUp(1), signUp(2))

    expect(mine(full)).toHaveLength(3)
    expect(mine(after(full, signUp(3)))).toHaveLength(3)
    expect(mine(after(startDemo(), signUp(0, ' ')))).toHaveLength(0)
})

test('a guest withdraws only their own waiting lip', () => {
    const state = after(startDemo(), signUp(0))
    const [own] = mine(state)
    const other = state.lips.find(({ status }) => status === 'waiting')!

    expect(
        mine(after(state, { kind: 'withdraw', lipId: own!._id }))[0]!.status
    ).toBe('withdrawn')
    expect(after(state, { kind: 'withdraw', lipId: other._id })).toEqual(state)
})

test('the band calls the guest up, lets them sing, and moves on', () => {
    let state = after(startDemo(), signUp(0))
    const seen: string[] = []

    for (let count = 0; count < 12; count += 1) {
        const status = mine(state)[0]!.status

        if (seen.at(-1) !== status) {
            seen.push(status)
        }

        state = after(state, { kind: 'step' })
    }

    expect(seen).toEqual(['waiting', 'up-next', 'live', 'sung'])
})

test('the queue never runs dry, and one lip at most is live', () => {
    let state = startDemo()

    for (const act of steps(40)) {
        state = after(state, act)

        expect(
            state.lips.filter(({ status }) => status === 'live')
        ).toHaveLength(1)
        expect(queueOf(state.lips).length).toBeGreaterThanOrEqual(2)
    }
})
