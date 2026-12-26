import { Button } from '@looney/ui/components/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuLabel,
    DropdownMenuLinkItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@looney/ui/components/dropdown-menu'
import {
    CaretDownIcon,
    CaretUpIcon,
    GearSixIcon,
    GlobeSimpleIcon,
    UsersIcon,
} from '@phosphor-icons/react'
import type { Membership } from '../../../entities/membership'
import type { AppLink } from '../../../shared/navigation'

export function OrganizationMenu({
    membership: { organization, role, otherOrganizations },
    Link,
    opens = 'down',
}: {
    membership: Membership
    Link: AppLink
    opens?: 'down' | 'up'
}) {
    const Caret = opens === 'up' ? CaretUpIcon : CaretDownIcon

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={
                    <Button
                        variant="ghost"
                        className={
                            opens === 'up'
                                ? 'w-full min-w-0 justify-between px-3'
                                : 'max-w-full min-w-0 shrink px-3'
                        }
                    />
                }
            >
                <span className="truncate text-base font-bold">
                    {organization.name}
                </span>
                <Caret weight="bold" />
            </DropdownMenuTrigger>
            <DropdownMenuContent
                className="w-64"
                side={opens === 'up' ? 'top' : 'bottom'}
            >
                <DropdownMenuLinkItem
                    render={<Link href={`/${organization.slug}/members`} />}
                >
                    <UsersIcon weight="bold" />
                    Members
                </DropdownMenuLinkItem>
                {role === 'admin' && (
                    <>
                        <DropdownMenuLinkItem
                            render={
                                <Link href={`/${organization.slug}/website`} />
                            }
                        >
                            <GlobeSimpleIcon weight="bold" />
                            Website
                        </DropdownMenuLinkItem>
                        <DropdownMenuLinkItem
                            render={
                                <Link href={`/${organization.slug}/settings`} />
                            }
                        >
                            <GearSixIcon weight="bold" />
                            Settings
                        </DropdownMenuLinkItem>
                    </>
                )}
                {otherOrganizations.length > 0 && (
                    <>
                        <DropdownMenuSeparator />
                        <DropdownMenuGroup>
                            <DropdownMenuLabel>Switch to</DropdownMenuLabel>
                            {otherOrganizations.map(({ _id, name, slug }) => (
                                <DropdownMenuLinkItem
                                    key={_id}
                                    render={<Link href={`/${slug}/events`} />}
                                >
                                    <span className="min-w-0 break-words">
                                        {name}
                                    </span>
                                </DropdownMenuLinkItem>
                            ))}
                        </DropdownMenuGroup>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
