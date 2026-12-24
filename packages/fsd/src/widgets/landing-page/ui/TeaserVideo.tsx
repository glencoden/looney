'use client'

import { useEffect, useRef, useState } from 'react'
import type { LandingCopy } from '../model/content'

export type TeaserSources = {
    poster: string
    /** Silent loops, the smallest first. */
    silent: { src: string; type: string }[]
    withSound: string
}

const CONTROL =
    'flex h-11 min-w-11 touch-manipulation items-center justify-center gap-2 border-2 border-black bg-white px-3 text-xs font-semibold text-black uppercase shadow-brutal-sm outline-none focus-visible:ring-2 focus-visible:ring-pink-600 focus-visible:ring-offset-2 pressed:translate-x-0.5 pressed:translate-y-0.5 pressed:bg-yellow-300 pressed:shadow-none'

function Icon({ path }: { path: string }) {
    return (
        <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-current">
            <path d={path} />
        </svg>
    )
}

const ICONS = {
    play: 'M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z',
    pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
    soundOn:
        'M3 9v6h4l6 5V4L7 9H3Zm13.5 3a4.5 4.5 0 0 0-2-3.74v7.48a4.5 4.5 0 0 0 2-3.74ZM14.5 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6Z',
    soundOff:
        'M3 9v6h4l6 5V4L7 9H3Zm18.6.8-1.4-1.4L18 10.6l-2.2-2.2-1.4 1.4 2.2 2.2-2.2 2.2 1.4 1.4 2.2-2.2 2.2 2.2 1.4-1.4-2.2-2.2 2.2-2.2Z',
}

/**
 * The teaser, silent and looping. It waits for the page to have loaded before
 * it asks for a single byte, and does not start by itself for someone who
 * wants less motion or less data. The version with sound loads when asked for.
 */
export function TeaserVideo({
    sources,
    copy,
}: {
    sources: TeaserSources
    copy: LandingCopy['hero']['video']
}) {
    const video = useRef<HTMLVideoElement>(null)
    const [isPlaying, setIsPlaying] = useState(false)
    const [hasSound, setHasSound] = useState(false)
    const [isMuted, setIsMuted] = useState(true)

    useEffect(() => {
        const element = video.current
        const connection = (
            navigator as Navigator & { connection?: { saveData?: boolean } }
        ).connection
        const isCalm =
            matchMedia('(prefers-reduced-motion: reduce)').matches ||
            connection?.saveData === true

        if (!element || isCalm) {
            return
        }

        const start = () => void element.play().catch(() => {})

        if (document.readyState === 'complete') {
            start()

            return
        }

        addEventListener('load', start, { once: true })

        return () => removeEventListener('load', start)
    }, [])

    function togglePlaying() {
        const element = video.current

        if (element?.paused) {
            void element.play().catch(() => {})
        } else {
            element?.pause()
        }
    }

    function toggleSound() {
        const element = video.current

        if (!element) {
            return
        }

        if (hasSound) {
            element.muted = !element.muted
            setIsMuted(element.muted)

            return
        }

        const at = element.currentTime

        element.addEventListener(
            'loadedmetadata',
            () => {
                element.currentTime = at
                void element.play().catch(() => {})
            },
            { once: true }
        )
        element.src = sources.withSound
        element.muted = false
        element.load()
        setHasSound(true)
        setIsMuted(false)
    }

    return (
        <div className="relative">
            <video
                ref={video}
                muted
                loop
                playsInline
                preload="none"
                poster={sources.poster}
                width={854}
                height={480}
                aria-label={copy.label}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onClick={togglePlaying}
                className="block aspect-video h-auto w-full border-4 border-black bg-black object-cover shadow-brutal-lg"
            >
                {sources.silent.map(({ src, type }) => (
                    <source key={src} src={src} type={type} />
                ))}
            </video>
            <div className="absolute right-3 -bottom-5 flex gap-2 lg:right-5">
                <button
                    type="button"
                    onClick={togglePlaying}
                    aria-label={isPlaying ? copy.pause : copy.play}
                    className={CONTROL}
                >
                    <Icon path={isPlaying ? ICONS.pause : ICONS.play} />
                </button>
                <button type="button" onClick={toggleSound} className={CONTROL}>
                    <Icon path={isMuted ? ICONS.soundOn : ICONS.soundOff} />
                    {isMuted ? copy.soundOn : copy.soundOff}
                </button>
            </div>
        </div>
    )
}
