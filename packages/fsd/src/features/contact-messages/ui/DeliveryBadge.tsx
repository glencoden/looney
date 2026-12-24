import type { ContactDeliveryStatus } from '@looney/domain/site'
import { Badge } from '@looney/ui/components/badge'
import { cn } from '@looney/ui/lib/utils'

const LABEL: Record<ContactDeliveryStatus, string> = {
    pending: 'Sending mail',
    sent: 'Mail sent',
    failed: 'Mail failed',
}

const LOOK: Record<ContactDeliveryStatus, string> = {
    pending: 'animate-pulse bg-white text-black',
    sent: 'bg-blue-100 text-black',
    failed: 'bg-destructive text-white',
}

export function DeliveryBadge({
    status,
    className,
}: {
    status: ContactDeliveryStatus
    className?: string
}) {
    return (
        <Badge className={cn(LOOK[status], className)}>{LABEL[status]}</Badge>
    )
}
