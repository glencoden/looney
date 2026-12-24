'use client'

import {
    ConfirmDialog,
    EditableText,
    EmptyState,
    Highlight,
    matchesSearch,
    PageHeader,
    Refusal,
    SearchField,
    TextField,
    UserAvatar,
} from '@looney/fsd/shared/ui'
import logo from '@looney/ui/assets/logo-white.png'
import {
    Autocomplete,
    AutocompleteContent,
    AutocompleteInput,
    AutocompleteItem,
} from '@looney/ui/components/autocomplete'
import { Badge } from '@looney/ui/components/badge'
import { Button, buttonVariants } from '@looney/ui/components/button'
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@looney/ui/components/card'
import { Checkbox } from '@looney/ui/components/checkbox'
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@looney/ui/components/command'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@looney/ui/components/dialog'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@looney/ui/components/dropdown-menu'
import { Field, FieldLabel } from '@looney/ui/components/field'
import { Input } from '@looney/ui/components/input'
import {
    InputOTP,
    InputOTPGroup,
    InputOTPSlot,
} from '@looney/ui/components/input-otp'
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@looney/ui/components/popover'
import { RadioGroup, RadioGroupItem } from '@looney/ui/components/radio-group'
import { ScrollArea } from '@looney/ui/components/scroll-area'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@looney/ui/components/select'
import { Skeleton } from '@looney/ui/components/skeleton'
import { toastFailure } from '@looney/ui/components/sonner'
import { Spinner } from '@looney/ui/components/spinner'
import { Switch } from '@looney/ui/components/switch'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@looney/ui/components/table'
import { Tabs, TabsList, TabsTrigger } from '@looney/ui/components/tabs'
import { Text } from '@looney/ui/components/text'
import { Textarea } from '@looney/ui/components/textarea'
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@looney/ui/components/tooltip'
import { busy } from '@looney/ui/lib/busy'
import {
    MicrophoneStageIcon,
    MusicNotesIcon,
    PlusIcon,
    StarIcon,
} from '@phosphor-icons/react'
import Image from 'next/image'
import Link from 'next/link'
import { useState, type ReactNode } from 'react'

const SCALES = ['blue', 'pink', 'yellow'] as const
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const

const SONGS = [
    'Bohemian Rhapsody',
    'Mr. Brightside',
    'Déjà Vu',
    'Schrei nach Liebe',
    'What’s Up?',
    'Zombie',
]

const PEOPLE = [
    { name: 'Ada Lovelace', email: 'ada@band.test' },
    { name: '', email: 'glen@band.test' },
]

const TITLE_BOUND = { field: 'title', maxLength: 80, required: true }

const SLOTS = ['Drums', 'Guitar', 'Bass', 'Host']

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="flex flex-col gap-4">
            <Text variant="heading">{title}</Text>
            {children}
        </section>
    )
}

function SongPicker() {
    const [isOpen, setIsOpen] = useState(false)
    const [song, setSong] = useState<string | null>(null)

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger
                render={
                    <Button variant="outline">{song ?? 'Pick a song'}</Button>
                }
            />
            <PopoverContent align="start" className="p-0">
                <Command>
                    <CommandInput placeholder="Search songs" />
                    <CommandList>
                        <CommandEmpty>No song found</CommandEmpty>
                        <CommandGroup heading="Rock">
                            {SONGS.map((title) => (
                                <CommandItem
                                    key={title}
                                    data-checked={title === song}
                                    onSelect={() => {
                                        setSong(title)
                                        setIsOpen(false)
                                    }}
                                >
                                    {title}
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    )
}

function DeleteSetlist() {
    const [isOpen, setIsOpen] = useState(false)

    return (
        <>
            <Button variant="outline" onClick={() => setIsOpen(true)}>
                Confirm
            </Button>
            <ConfirmDialog
                open={isOpen}
                onOpenChange={setIsOpen}
                title="Delete “Summer 2026”?"
                consequence="Its public page stops working."
                confirmLabel="Delete"
                onConfirm={async () => {
                    await new Promise((resolve) => setTimeout(resolve, 1500))
                    throw new Error('Refused, to show what that looks like')
                }}
            />
        </>
    )
}

function SongSearch() {
    const [search, setSearch] = useState('')

    return (
        <div className="flex flex-col gap-4">
            <SearchField
                label="Search songs"
                value={search}
                onValueChange={setSearch}
            />
            <Card size="sm" className="py-0">
                <ScrollArea className="h-44">
                    <ul className="divide-y-2 divide-black">
                        {SONGS.filter((title) =>
                            matchesSearch(title, search)
                        ).map((title) => (
                            <li key={title} className="px-3 py-3 font-medium">
                                <Highlight text={title} search={search} />
                            </li>
                        ))}
                    </ul>
                </ScrollArea>
            </Card>
        </div>
    )
}

function Controls() {
    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-4">
                <Button>Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="accent">Accent</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="destructive">Delete</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="link">Link</Button>
                <Button disabled>Disabled</Button>
                <Button {...busy(true)}>Saving</Button>
            </div>
            <div className="flex flex-wrap items-center gap-4">
                <Button size="lg" variant="secondary">
                    <MicrophoneStageIcon weight="bold" />
                    Sing a song
                </Button>
                <Button size="sm">Small</Button>
                <Button size="xs" variant="outline">
                    Tiny
                </Button>
                <Button size="icon" variant="accent" aria-label="Add">
                    <PlusIcon weight="bold" />
                </Button>
                <Tooltip>
                    <TooltipTrigger
                        render={<Button variant="outline">Hover me</Button>}
                    />
                    <TooltipContent>A tooltip</TooltipContent>
                </Tooltip>
            </div>
            <div className="flex flex-wrap items-center gap-3">
                <Badge>Planned</Badge>
                <Badge variant="secondary">Live</Badge>
                <Badge variant="outline">Draft</Badge>
                <Badge variant="destructive">Cancelled</Badge>
            </div>
            <div className="grid max-w-xl gap-4 sm:grid-cols-2">
                <TextField
                    label="Title"
                    bound={TITLE_BOUND}
                    placeholder="Kiezkaraoke"
                />
                <Field>
                    <FieldLabel>Member</FieldLabel>
                    <Select
                        defaultValue="simon"
                        items={[
                            { value: 'simon', label: 'Simon' },
                            { value: 'glen', label: 'Glen' },
                        ]}
                    >
                        <SelectTrigger className="w-full">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="simon">Simon</SelectItem>
                            <SelectItem value="glen">Glen</SelectItem>
                        </SelectContent>
                    </Select>
                </Field>
                <Field>
                    <FieldLabel>Genre</FieldLabel>
                    <Autocomplete
                        items={['Indie', 'Pop', 'Rock']}
                        openOnInputClick
                    >
                        <AutocompleteInput aria-label="Genre" />
                        <AutocompleteContent>
                            {(genre: string) => (
                                <AutocompleteItem key={genre} value={genre}>
                                    {genre}
                                </AutocompleteItem>
                            )}
                        </AutocompleteContent>
                    </Autocomplete>
                </Field>
                <TextField
                    label="Title"
                    bound={TITLE_BOUND}
                    defaultValue="Bohemian Rhapsody"
                />
                <Field className="max-sm:order-last sm:col-span-2">
                    <FieldLabel htmlFor="design-note">Note</FieldLabel>
                    <Textarea id="design-note" placeholder="Free text" />
                </Field>
            </div>
            <div className="flex flex-wrap items-center gap-6">
                {['Carry there', 'Setup', 'Carry back'].map((label, index) => (
                    <label
                        key={label}
                        className="flex items-center gap-2 text-sm font-medium"
                    >
                        <Checkbox defaultChecked={index === 0} />
                        {label}
                    </label>
                ))}
            </div>
            <div className="flex flex-wrap items-center gap-6">
                <label className="flex items-center gap-3 text-sm font-medium">
                    <Switch defaultChecked />
                    Public
                </label>
                <RadioGroup
                    defaultValue="member"
                    aria-label="Role"
                    className="flex w-auto gap-6"
                >
                    {['admin', 'member'].map((role) => (
                        <label
                            key={role}
                            className="flex items-center gap-2 text-sm font-medium capitalize"
                        >
                            <RadioGroupItem value={role} />
                            {role}
                        </label>
                    ))}
                </RadioGroup>
                <div className="flex items-center gap-2">
                    {PEOPLE.map((person) => (
                        <UserAvatar key={person.email} user={person} />
                    ))}
                </div>
                <Spinner />
            </div>
            <InputOTP maxLength={6} value="123" onChange={() => {}}>
                <InputOTPGroup>
                    {[0, 1, 2, 3, 4, 5].map((slot) => (
                        <InputOTPSlot key={slot} index={slot} />
                    ))}
                </InputOTPGroup>
            </InputOTP>
            <div className="flex flex-wrap items-center gap-4">
                <Dialog>
                    <DialogTrigger
                        render={<Button variant="outline">Open dialog</Button>}
                    />
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Delete setlist?</DialogTitle>
                            <DialogDescription>
                                Its public page stops working.
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <Button variant="destructive">Delete</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
                <DropdownMenu>
                    <DropdownMenuTrigger
                        render={<Button variant="outline">Open menu</Button>}
                    />
                    <DropdownMenuContent>
                        <DropdownMenuItem>Edit</DropdownMenuItem>
                        <DropdownMenuItem>Duplicate</DropdownMenuItem>
                        <DropdownMenuItem variant="destructive">
                            Delete
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
                <SongPicker />
                <DeleteSetlist />
                <Button
                    variant="outline"
                    onClick={() => toastFailure('The song was not saved.')}
                >
                    Fail
                </Button>
                <Tabs defaultValue="events">
                    <TabsList>
                        <TabsTrigger value="events">Events</TabsTrigger>
                        <TabsTrigger value="setlists">Setlists</TabsTrigger>
                        <TabsTrigger value="songs">Songs</TabsTrigger>
                    </TabsList>
                </Tabs>
            </div>
        </div>
    )
}

export default function DesignPage() {
    return (
        <main className="mx-auto flex max-w-6xl flex-col gap-12 py-main px-main">
            <header className="flex flex-wrap items-center gap-8">
                <Image src={logo} alt="Looneytunez" className="w-40" priority />
                <h1 className="animate-flicker-secondary font-display text-5xl">
                    Design system
                </h1>
            </header>

            <Section title="Scales">
                <div className="flex flex-col gap-2">
                    {SCALES.map((scale) => (
                        <div key={scale} className="flex border-2 border-black">
                            {STEPS.map((step) => (
                                <div
                                    key={step}
                                    className="flex h-12 flex-1 items-end p-1 text-[10px] font-semibold text-black mix-blend-normal"
                                    style={{
                                        background: `var(--color-${scale}-${step})`,
                                        color: step >= 500 ? '#fff' : '#000',
                                    }}
                                >
                                    {step}
                                </div>
                            ))}
                        </div>
                    ))}
                    <div className="flex h-12 items-end border-2 border-black bg-lemon p-1 text-[10px] font-semibold text-black">
                        lemon, the old website’s ground
                    </div>
                </div>
            </Section>

            <Section title="Type">
                <div className="flex flex-col gap-3">
                    <Text variant="display" className="animate-flicker-primary">
                        Looneytunez
                    </Text>
                    <Text variant="title" as="p">
                        Title
                    </Text>
                    <Text variant="heading" as="p">
                        Heading
                    </Text>
                    <Text className="max-w-prose">
                        Body. Pick a song, put your name on the list and the
                        band plays it live with you.
                    </Text>
                    <Text variant="support">Support</Text>
                    <Text variant="support" strong>
                        Support, strong
                    </Text>
                    <Text variant="support" muted>
                        Support, muted
                    </Text>
                    <Text variant="meta" muted numeric>
                        Meta, 12:30
                    </Text>
                </div>
            </Section>

            <Section title="On the stage">
                <Controls />
            </Section>

            <Section title="On paper">
                <Card>
                    <CardHeader>
                        <CardTitle>Controls inside a card</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Controls />
                    </CardContent>
                </Card>
            </Section>

            <Section title="Composed">
                <div className="grid gap-6 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Kiezkaraoke</CardTitle>
                            <CardDescription>
                                Sat 16 Jan · Monarch, Berlin
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Lineup slot</TableHead>
                                        <TableHead>Member</TableHead>
                                        <TableHead>There</TableHead>
                                        <TableHead>Setup</TableHead>
                                        <TableHead>Back</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {SLOTS.map((slot, index) => (
                                        <TableRow key={slot}>
                                            <TableCell className="font-semibold">
                                                {slot}
                                            </TableCell>
                                            <TableCell>
                                                {index % 2 ? 'Glen' : 'Simon'}
                                            </TableCell>
                                            <TableCell>
                                                <Checkbox
                                                    defaultChecked={index < 2}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <Checkbox defaultChecked />
                                            </TableCell>
                                            <TableCell>
                                                <Checkbox />
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                        <CardFooter className="justify-end gap-3">
                            <Button variant="outline">Edit</Button>
                            <Button variant="secondary">Start session</Button>
                        </CardFooter>
                    </Card>
                    <div className="flex flex-col gap-4">
                        {['Bohemian Rhapsody', 'Mr. Brightside'].map(
                            (song, index) => (
                                <div
                                    key={song}
                                    className="surface-paper flex items-center justify-between border-2 border-black bg-white px-4 py-3 shadow-brutal"
                                >
                                    <div>
                                        <p className="text-sm font-semibold">
                                            {index ? 'Kim' : 'Alex'}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {index ? 'The Killers' : 'Queen'}
                                        </p>
                                        <p className="font-semibold">{song}</p>
                                    </div>
                                    {index === 0 && (
                                        <StarIcon
                                            weight="fill"
                                            className="size-8 text-yellow-400"
                                        />
                                    )}
                                </div>
                            )
                        )}
                    </div>
                </div>
            </Section>

            <Section title="Screen parts">
                <div className="grid gap-6 lg:grid-cols-2">
                    <div>
                        <PageHeader
                            title="Setlists"
                            actions={
                                <Button variant="accent">
                                    <PlusIcon weight="bold" />
                                    New setlist
                                </Button>
                            }
                        />
                        <EmptyState
                            icon={MusicNotesIcon}
                            line="No setlists yet"
                            action={
                                <Button variant="secondary">New setlist</Button>
                            }
                        />
                    </div>
                    <div className="flex flex-col gap-6">
                        <SongSearch />
                        <Refusal error={new Error('Unknown')} />
                        <EditableSample />
                        <div className="flex flex-col gap-3">
                            <Skeleton className="h-7 w-40" />
                            <Skeleton className="h-16" />
                        </div>
                        <Link
                            href="/design/full-screen"
                            className={buttonVariants({
                                variant: 'outline',
                                className: 'self-start',
                            })}
                        >
                            Full-screen frame
                        </Link>
                    </div>
                </div>
            </Section>
        </main>
    )
}

function EditableSample() {
    const [location, setLocation] = useState('Alte Halle, Berlin')

    return (
        <Card className="py-0">
            <EditableText
                label="Location"
                value={location}
                bound={{ field: 'location', maxLength: 200, required: false }}
                onSave={async (next) => setLocation(next)}
            />
        </Card>
    )
}
