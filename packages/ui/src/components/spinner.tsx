import { cn } from "cn"

const BAR_DELAYS_MS = [0, 160, 320, 80]

function Spinner({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      role="status"
      aria-label="Loading"
      data-slot="spinner"
      className={cn("inline-flex size-5 items-end gap-[8%]", className)}
      {...props}
    >
      {BAR_DELAYS_MS.map((delay) => (
        <span
          key={delay}
          className="h-full flex-1 origin-bottom animate-equalize bg-current"
          style={{ animationDelay: `-${delay}ms` }}
        />
      ))}
    </span>
  )
}

export { Spinner }
