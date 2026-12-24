import { expect, test } from 'vitest'
import { membershipIn, type Me } from './current-membership'

const organization = (slug: string) =>
    ({
        _id: slug,
        name: slug,
        slug,
    }) as Me['memberships'][number]['organization']

const me = {
    user: { _id: 'ada', name: 'Ada', email: 'ada@band.test' },
    memberships: [
        { role: 'admin', organization: organization('band') },
        { role: 'member', organization: organization('other') },
    ],
} as unknown as Me

test('carries the role held in that organization and names the others', () => {
    expect(membershipIn(me, 'other')).toMatchObject({
        role: 'member',
        user: { name: 'Ada' },
        organization: { slug: 'other' },
        otherOrganizations: [{ slug: 'band' }],
    })
})

test('is null for an organization the user is not in', () => {
    expect(membershipIn(me, 'elsewhere')).toBeNull()
})
