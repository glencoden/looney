import type { ComponentProps, ComponentType } from 'react'

/**
 * An app's router link, handed to a slice as a prop. While its navigation is
 * pending it sets `data-pending` on a `group/link` around its children, which
 * they show with `group-data-pending/link:animate-pulse`.
 */
export type AppLink = ComponentType<ComponentProps<'a'> & { href: string }>
