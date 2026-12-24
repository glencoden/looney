import { REFERENCE_NAME } from '@looney/domain/site'
import { expect, test } from 'vitest'
import { nameFromFile } from './name-from-file'

test.each([
    ['boston-consulting.png', 'Boston consulting'],
    ['mc_fit.final.svg', 'Mc fit.final'],
    ['VO.png', 'VO'],
    ['.png', ''],
])('%s gives the name %s', (fileName, name) => {
    expect(nameFromFile(fileName)).toBe(name)
})

test('keeps within what a name can have', () => {
    expect(nameFromFile(`${'a'.repeat(200)}.png`)).toHaveLength(
        REFERENCE_NAME.maxLength
    )
})
