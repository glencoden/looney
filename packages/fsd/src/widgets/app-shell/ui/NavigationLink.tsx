import { cn } from '@looney/ui/lib/utils'
import type { AppLink } from '../../../shared/navigation'
import { isWithin, type NavigationItem } from '../model/navigation'

export function NavigationLink({
    item: { label, icon: IconComponent },
    href,
    pathname,
    Link,
}: {
    item: NavigationItem
    href: string
    pathname: string
    Link: AppLink
}) {
    const isActive = isWithin(pathname, href)

    return (
        <Link
            href={href}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
                'flex touch-manipulation items-center justify-center border-black outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                'max-lg:flex-col max-lg:gap-1 max-lg:border-l-2 max-lg:first:border-l-0',
                'lg:h-11 lg:justify-start lg:gap-3 lg:border-2 lg:px-3',
                isActive
                    ? 'bg-accent text-accent-foreground active:bg-yellow-300 lg:shadow-brutal-sm'
                    : 'hover:bg-white/10 active:bg-white/25 lg:border-transparent'
            )}
        >
            <IconComponent
                aria-hidden
                weight={isActive ? 'fill' : 'bold'}
                className="size-6 group-data-pending/link:animate-pulse lg:size-5"
            />
            <span className="text-[11px] leading-none font-semibold group-data-pending/link:animate-pulse lg:text-sm">
                {label}
            </span>
        </Link>
    )
}
