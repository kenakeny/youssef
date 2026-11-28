// Contract: docs/contracts/ui.md
export function Loading({ label = 'Loading' }) {
  return (
    <p className="loading" role="status">
      {label}<span className="dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span>
    </p>
  )
}

export function ErrorBox({ error, onRetry }) {
  return (
    <div className="errorbox" role="alert">
      <p className="errorbox-title">Something went wrong</p>
      <p>{error?.message || 'Unknown error'}</p>
      {onRetry && <button type="button" className="btn" data-focusable onClick={onRetry}>Retry</button>}
    </div>
  )
}
