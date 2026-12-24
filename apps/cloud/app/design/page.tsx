'use client'

import logo from '@looney/ui/assets/logo-white.png'
import { Badge } from '@looney/ui/components/badge'
import { Button } from '@looney/ui/components/button'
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
import {
    Field,
    FieldDescription,
    FieldLabel,
} from '@looney/ui/components/field'
import { Input } from '@looney/ui/components/input'
import {
    InputOTP,
    InputOTPGroup,
    InputOTPSlot,
} from '@looney/ui/components/input-otp'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@looney/ui/components/select'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@looney/ui/components/table'
import { Tabs, TabsList, TabsTrigger } from '@looney/ui/components/tabs'
import { Textarea } from '@looney/ui/components/textarea'
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@looney/ui/components/tooltip'
import { MicrophoneStageIcon, PlusIcon, StarIcon } from '@phosphor-icons/react'
import Image from 'next/image'
import type { ReactNode } from 'react'

const SCALES = ['blue', 'pink', 'yellow'] as const
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const

const SLOTS = ['Drums', 'Guitar', 'Bass', 'Host']

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="flex flex-col gap-4">
            <h2 className="text-xl font-semibold">{title}</h2>
            {children}
        </section>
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
                <Field>
                    <FieldLabel htmlFor="design-title">Title</FieldLabel>
                    <Input id="design-title" placeholder="Kiezkaraoke" />
                    <FieldDescription>Shown on the event.</FieldDescription>
                </Field>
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
                <Field className="sm:col-span-2">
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
        <main className="mx-auto flex max-w-6xl flex-col gap-12 px-main py-main">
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
                </div>
            </Section>

            <Section title="Type">
                <div className="flex flex-col gap-3">
                    <p className="animate-flicker-primary font-display text-5xl">
                        Looneytunez
                    </p>
                    <p className="animate-flicker-accent font-display text-4xl">
                        Live Karaoke
                    </p>
                    <p className="text-3xl font-black">Poppins Black 900</p>
                    <p className="text-xl font-semibold">Poppins Semibold</p>
                    <p className="max-w-prose">
                        Body text on the stage. Pick a song, put your name on
                        the list and the band plays it live with you.
                    </p>
                    <p className="text-sm text-muted-foreground">
                        Muted text on the stage.
                    </p>
                </div>
            </Section>

            <Section title="On the stage">
                <Controls />
            </Section>

            <Section title="On paper">
                <Card>
                    <CardHeader>
                        <CardTitle>Controls inside a card</CardTitle>
                        <CardDescription>
                            The same components, reading the paper tokens.
                        </CardDescription>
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
                                        <TableHead>Slot</TableHead>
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
        </main>
    )
}
