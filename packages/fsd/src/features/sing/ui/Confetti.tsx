const COLORS = ['bg-yellow-400', 'bg-pink-600', 'bg-blue-800', 'bg-black']
const PIECES = Array.from({ length: 18 }, (_, index) => {
    const angle = (index / 18) * Math.PI * 2 + (index % 3) * 0.2
    const reach = 90 + (index % 4) * 34

    return {
        color: COLORS[index % COLORS.length]!,
        style: {
            '--confetti-x': `${Math.round(Math.cos(angle) * reach)}px`,
            '--confetti-y': `${Math.round(Math.sin(angle) * reach - 40)}px`,
            '--confetti-turn': `${(index % 2 ? 1 : -1) * (180 + index * 20)}deg`,
            animationDelay: `${(index % 5) * 18}ms`,
        },
    }
})

/** A burst of paper from the middle of the box it stands in. */
export function Confetti() {
    return (
        <span
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-1/2 motion-reduce:hidden"
        >
            {PIECES.map(({ color, style }, index) => (
                <span
                    key={index}
                    style={style}
                    className={`absolute -top-1 -left-1 h-3 w-2 animate-confetti ${color}`}
                />
            ))}
        </span>
    )
}
