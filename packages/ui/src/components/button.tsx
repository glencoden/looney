import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const pressable =
  "border-2 border-black shadow-brutal active:not-aria-[haspopup]:translate-x-0.5 active:not-aria-[haspopup]:translate-y-0.5 active:not-aria-[haspopup]:shadow-brutal-sm"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-none bg-clip-padding text-sm font-semibold whitespace-nowrap outline-none select-none relative touch-manipulation appearance-none transition-[color,background-color] duration-75 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-black disabled:pointer-events-none disabled:opacity-50 disabled:not-aria-busy:shadow-none aria-busy:animate-pulse aria-busy:disabled:opacity-75 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: cn(
          pressable,
          "bg-primary text-primary-foreground hover:text-white active:bg-blue-700 lg:hover:animate-flicker-primary"
        ),
        secondary: cn(
          pressable,
          "bg-secondary text-secondary-foreground hover:text-white active:bg-pink-500 lg:hover:animate-flicker-secondary"
        ),
        accent: cn(
          pressable,
          "bg-accent text-accent-foreground active:bg-yellow-300"
        ),
        outline: cn(
          pressable,
          "bg-white text-black hover:bg-blue-50 active:bg-blue-100 aria-expanded:bg-blue-50"
        ),
        destructive: cn(
          pressable,
          "bg-destructive text-white active:bg-red-500"
        ),
        ghost:
          "hover:bg-foreground/10 active:bg-foreground/20 aria-expanded:bg-foreground/10",
        link: "underline-offset-4 hover:underline active:underline active:opacity-70",
      },
      size: {
        default:
          "h-11 gap-2 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        xs: "h-7 gap-1 after:absolute after:-inset-x-0.5 after:-inset-y-2.5 px-2 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 after:absolute after:-inset-x-0.5 after:-inset-y-2 px-3 text-xs [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-12 gap-2 border-4 px-6 text-base",
        icon: "size-11",
        "icon-xs": "size-7 after:absolute after:-inset-2.5 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8 after:absolute after:-inset-2",
        "icon-lg": "size-12 border-4",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
