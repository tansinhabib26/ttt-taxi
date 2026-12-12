import { Component, type ReactNode } from 'react'
import { reportError } from '../lib/monitoring'

/** Catches a crash in any screen and shows a way back instead of a blank page. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    reportError(error, { source: 'react' })
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="gate">
        <div className="panel" role="alert">
          <h1>Something went wrong</h1>
          <p>The page hit an unexpected error. Reloading usually fixes it.</p>
          <button className="primary wide" onClick={() => location.reload()}>Reload</button>
        </div>
      </div>
    )
  }
}
