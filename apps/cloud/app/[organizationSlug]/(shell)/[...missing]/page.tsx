import { notFound } from 'next/navigation'

// Brings an unknown address to the not-found screen inside the shell.
export default function MissingPage() {
    notFound()
}
