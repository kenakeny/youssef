// Contract: docs/contracts/ui.md
import { useEffect, useId, useRef } from 'react'
import { glyph } from '../input/glyphs.js'
import { useActiveDevice } from '../input/react.js'
import { useFocusLayer } from './focus.js'

/**
 * Shared modal frame. Props:
 *  id, title, tabs [{id,label}], tab, onTab(id), onClose, onBack (default onClose),
 *  status ('loading'|'ok'|'error') / focusKey: re-focus the first item when either changes,
 *  focusTabFirst: initial focus goes to the selected tab instead of body content.
 */
export default function Panel({
  id, title, tabs, tab, onTab, onClose, onBack, status = 'ok', focusKey, focusTabFirst = false, children,
}) {
  const device = useActiveDevice()
  const ref = useRef(null)
  const titleId = useId()
  const shoulder = useRef(false)
  const prevTab = useRef(tab)

  const cycle = (delta) => {
    if (!tabs || tabs.length < 2) return
    const i = Math.max(0, tabs.findIndex((t) => t.id === tab))
    shoulder.current = true
    onTab(tabs[(i + delta + tabs.length) % tabs.length].id)
  }

  const focusFirst = useFocusLayer(ref, {
    onBack: onBack ?? onClose,
    onTabPrev: tabs ? () => cycle(-1) : undefined,
    onTabNext: tabs ? () => cycle(1) : undefined,
  })

  useEffect(() => { if (status !== 'loading') focusFirst() }, [status, focusKey, focusFirst])

  // After a tab switch keep the pad on the tab strip (the body content just changed under it).
  useEffect(() => {
    if (prevTab.current === tab) return
    prevTab.current = tab
    const root = ref.current
    const lost = !root?.contains(document.activeElement) || document.activeElement === document.body
    if (shoulder.current || lost) root?.querySelector('[role="tab"][aria-selected="true"]')?.focus({ preventScroll: true })
    shoulder.current = false
  }, [tab])

  const multi = tabs && tabs.length > 1
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <section ref={ref} className="panel" role="dialog" aria-modal="true" aria-labelledby={titleId} data-panel={id}>
        <header className="panel-head">
          <h2 id={titleId} className="panel-title">{title}</h2>
          {tabs && (
            <div className="tabstrip">
              {multi && <span className="keycap" aria-hidden="true">{glyph('tabPrev', device)}</span>}
              <div role="tablist" className="tabs" aria-label={`${title} sections`}>
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={t.id === tab}
                    className={`tab${t.id === tab ? ' is-active' : ''}`}
                    data-focusable
                    {...(focusTabFirst && t.id === tab ? { 'data-autofocus': '' } : {})}
                    onClick={() => onTab(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              {multi && <span className="keycap" aria-hidden="true">{glyph('tabNext', device)}</span>}
            </div>
          )}
          <button type="button" className="btn btn-close" data-focusable onClick={onClose}>
            <span className="keycap" aria-hidden="true">{glyph('back', device)}</span> Close
          </button>
        </header>
        <div className="panel-body" data-panel-body data-scroll tabIndex={-1}>{children}</div>
      </section>
    </div>
  )
}
