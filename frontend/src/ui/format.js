// Contract: docs/contracts/ui.md
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** 'YYYY-MM' -> 'Jul 2026' (parsed by hand: no timezone surprises). */
export function formatMonth(ym) {
  const m = /^(\d{4})-(\d{2})/.exec(ym ?? '')
  if (!m) return ym ?? ''
  return `${MONTHS[Number(m[2]) - 1] ?? m[2]} ${m[1]}`
}

/** formatRange(start, end) -> 'Jul 2026 - Aug 2026' (a null end gives '... - Present') */
export function formatRange(start, end) {
  if (!end) return `${formatMonth(start)} - Present`
  if (start === end) return formatMonth(start)
  return `${formatMonth(start)} - ${formatMonth(end)}`
}

/** formatEducationEnd(end, expected) -> 'Expected May 2027' or 'May 2027' */
export const formatEducationEnd = (end, expected) =>
  `${expected ? 'Expected ' : ''}${formatMonth(end)}`

/** timeAgo(iso, now?) -> 'updated 3 days ago' ('' if the date does not parse) */
export function timeAgo(iso, now = Date.now()) {
  const t = Date.parse(iso)
  if (Number.isNaN(t)) return ''
  const s = Math.max(0, (now - t) / 1000)
  const units = [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]]
  for (const [name, secs] of units) {
    const n = Math.floor(s / secs)
    if (n >= 1) return `updated ${n} ${name}${n > 1 ? 's' : ''} ago`
  }
  return 'updated just now'
}
