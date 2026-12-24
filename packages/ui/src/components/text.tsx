import { cn } from "cn"

const VARIANTS = {
  display: { tag: "p", classes: "font-display text-5xl leading-normal" },
  title: { tag: "h1", classes: "text-2xl leading-tight font-black lg:text-3xl" },
  heading: { tag: "h2", classes: "text-lg leading-snug font-bold" },
  body: { tag: "p", classes: "text-base leading-relaxed" },
  support: { tag: "p", classes: "text-sm leading-normal" },
  meta: { tag: "p", classes: "text-xs leading-4 font-medium" },
} as const

type TextProps = React.HTMLAttributes<HTMLElement> & {
  variant?: keyof typeof VARIANTS
  /** Replaces the variant's own tag, never its look. */
  as?: React.ElementType
  strong?: boolean
  muted?: boolean
  /** Digits of equal width, for figures that stand in a column. */
  numeric?: boolean
}

function Text({
  variant = "body",
  as,
  strong,
  muted,
  numeric,
  className,
  ...props
}: TextProps) {
  const { tag, classes } = VARIANTS[variant]
  const Tag = as ?? tag

  return (
    <Tag
      data-slot="text"
      className={cn(
        classes,
        strong && "font-semibold",
        muted && "text-muted-foreground",
        numeric && "tabular-nums",
        className
      )}
      {...props}
    />
  )
}

export { Text }
