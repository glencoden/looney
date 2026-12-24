import { Component, type ReactNode } from 'react'

/** Shows `fallback` in place of a part that threw while rendering. */
export class Mishap extends Component<
    { fallback: ReactNode; children: ReactNode },
    { hasFailed: boolean }
> {
    state = { hasFailed: false }

    static getDerivedStateFromError() {
        return { hasFailed: true }
    }

    render() {
        return this.state.hasFailed ? this.props.fallback : this.props.children
    }
}
