import { invitationDaysLeft } from '@looney/domain/organization'

export function expiryLabel(expiresAt: number, now: number): string {
    const days = invitationDaysLeft(expiresAt, now)

    if (days === 0) {
        return 'Expired'
    }

    return days === 1 ? 'Expires within a day' : `Expires in ${days} days`
}
