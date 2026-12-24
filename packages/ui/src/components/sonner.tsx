"use client"

import { WarningIcon } from "@phosphor-icons/react"
import { Toaster as Sonner, toast } from "sonner"

/** Holds only failures whose control is no longer on screen. */
function Toaster() {
  return (
    <Sonner
      position="top-center"
      offset="5rem"
      mobileOffset={{ top: "calc(env(safe-area-inset-top) + 5rem)" }}
      icons={{ error: <WarningIcon weight="fill" className="size-5" /> }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-full items-center gap-3 border-2 border-black bg-red-100 px-4 py-3 font-sans text-sm font-semibold text-red-950 shadow-brutal sm:w-(--width)",
          title: "min-w-0 break-words",
          icon: "shrink-0",
        },
      }}
    />
  )
}

function toastFailure(message: string) {
  toast.error(message)
}

export { Toaster, toastFailure }
