import * as React from "react"
import { cn } from "cn"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-20 w-full appearance-none rounded-none border-2 border-input bg-white text-black shadow-brutal-sm px-3 py-2 text-base font-medium transition-colors outline-none placeholder:text-blue-900/60 placeholder:italic focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:bg-blue-50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
