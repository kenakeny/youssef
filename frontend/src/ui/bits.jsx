// Contract: docs/contracts/ui.md
export function Chips({ items = [], max }) {
  const shown = max ? items.slice(0, max) : items
  if (!shown.length) return null
  return (
    <ul className="chips">
      {shown.map((s) => <li key={s} className="chip">{s}</li>)}
      {max && items.length > max && <li className="chip chip-more">+{items.length - max}</li>}
    </ul>
  )
}

/** External link rendered as a button; reachable by the focus system. */
export function LinkButton({ href, children, className = 'btn', ...rest }) {
  return (
    <a className={className} data-focusable href={href} target="_blank" rel="noopener noreferrer" {...rest}>
      {children}
    </a>
  )
}
