"use client"

import { Switch as SwitchPrimitive } from "@base-ui/react/switch"
import { cn } from "cn"

function Switch({ className, ...props }: SwitchPrimitive.Root.Props) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "group/switch relative inline-flex h-7 w-12 shrink-0 touch-manipulation items-center rounded-none border-2 border-black bg-white shadow-brutal-sm transition-colors duration-75 outline-none after:absolute after:-inset-x-1 after:-inset-y-2.5 focus-visible:ring-2 focus-visible:ring-ring active:bg-blue-100 data-checked:bg-accent data-checked:active:bg-yellow-300 data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block h-full w-5 border-r-2 border-black bg-blue-300 transition-transform duration-100 data-checked:translate-x-6 data-checked:border-r-0 data-checked:border-l-2 data-checked:bg-black"
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
