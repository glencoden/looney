export const MEMBERSHIP_ROLES = ['admin', 'member'] as const

export type MembershipRole = (typeof MEMBERSHIP_ROLES)[number]

/** An organization is never left without an admin, be it by removal, leaving or demotion. */
export function isLastAdmin<Member extends { role: MembershipRole }>(
    members: Member[],
    member: Member
): boolean {
    return (
        member.role === 'admin' &&
        members.filter(({ role }) => role === 'admin').length === 1
    )
}
