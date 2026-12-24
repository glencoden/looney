import { expect, test } from 'vitest'
import { isSameSlotName } from './slot-definition'

test('tells names apart regardless of case and outer space', () => {
    expect(isSameSlotName('Drums', ' drums ')).toBe(true)
    expect(isSameSlotName('Drums', 'Drum')).toBe(false)
})
