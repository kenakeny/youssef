// Contract: docs/contracts/ui.md
import { useEffect, useRef, useState } from 'react'
import { useMuted, useSfx } from '../audio/react.js'
import { glyph } from '../input/glyphs.js'
import { SECTION_IDS, SECTION_LABELS } from '../sections.js'
import { useFocusLayer } from './focus.js'

const CONTROLS = [
  ['Move', 'move'], ['Run', 'run'], ['Interact / Select', 'confirm'], ['Back / Close', 'back'],
  ['Menu', 'menu'], ['Switch tab', ['tabPrev', 'tabNext']],
]
const label = (a, device) => (Array.isArray(a) ? a.map((x) => glyph(x, device)).join(' / ') : glyph(a, device))

export default function PauseMenu({ onResume, onTravel }) {
  const ref = useRef(null)
  const [view, setView] = useState('list')
  const sfx = useSfx()
  const muted = useMuted()
  const focusFirst = useFocusLayer(ref, {
    onBack: () => (view === 'controls' ? setView('list') : onResume()),
  })
  useEffect(() => { focusFirst() }, [view, focusFirst])

  return (
    <div className="overlay overlay-menu" onMouseDown={(e) => { if (e.target === e.currentTarget) onResume() }}>
      <section ref={ref} className="panel panel-menu" role="dialog" aria-modal="true" aria-label="Menu">
        <header className="panel-head">
          <h2 className="panel-title">{view === 'list' ? 'Menu' : 'Controls'}</h2>
        </header>
        <div className="panel-body" data-panel-body data-scroll>
          {view === 'list' ? (
            <ul className="menu-list">
              <li><button type="button" className="menu-item" data-focusable data-autofocus onClick={onResume}>Continue</button></li>
              <li className="menu-heading" aria-hidden="true">Fast travel</li>
              {SECTION_IDS.map((id) => (
                <li key={id}>
                  <button type="button" className="menu-item" data-focusable onClick={() => onTravel(id)}>{SECTION_LABELS[id]}</button>
                </li>
              ))}
              <li className="menu-heading" aria-hidden="true">Help</li>
              <li><button type="button" className="menu-item" data-focusable onClick={() => setView('controls')}>Controls</button></li>
              <li><button type="button" className="menu-item" data-focusable aria-pressed={!muted} onClick={() => sfx.toggleMute()}>Sound: {muted ? 'Off' : 'On'}</button></li>
            </ul>
          ) : (
            <div>
              <table className="controls">
                <thead><tr><th scope="col">Action</th><th scope="col">Keyboard</th><th scope="col">Gamepad</th></tr></thead>
                <tbody>
                  {CONTROLS.map(([name, a]) => (
                    <tr key={name}><th scope="row">{name}</th><td>{label(a, 'keyboard')}</td><td>{label(a, 'gamepad')}</td></tr>
                  ))}
                </tbody>
              </table>
              <ul className="mouse-help">
                <li>Click ground: walk</li>
                <li>Click building: enter</li>
                <li>Menu button: menu</li>
              </ul>
              <button type="button" className="btn" data-focusable data-autofocus onClick={() => setView('list')}>&lt; Back</button>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
