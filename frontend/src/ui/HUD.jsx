// Contract: docs/contracts/ui.md
import { useEffect, useState } from 'react'
import { getProfile } from '../api/client.js'
import { useMuted, useSfx } from '../audio/react.js'
import { glyph } from '../input/glyphs.js'
import { useActiveDevice, useInput } from '../input/react.js'

function useGamepadToast() {
  const input = useInput()
  const [show, setShow] = useState(false)
  useEffect(() => {
    let prev = input.gamepadConnected
    let timer = 0
    const poll = setInterval(() => {
      const now = input.gamepadConnected
      if (now && !prev) {
        setShow(true)
        clearTimeout(timer)
        timer = setTimeout(() => setShow(false), 3000)
      }
      prev = now
    }, 500)
    return () => { clearInterval(poll); clearTimeout(timer) }
  }, [input])
  return show
}

export default function HUD({
  mode = 'world', hasTabs = false, achievement = null, coffee = null, night = false, onToggleNight, onMenuClick, onExitTown,
}) {
  const device = useActiveDevice()
  const toast = useGamepadToast()
  const sfx = useSfx()
  const muted = useMuted()
  const [profile, setProfile] = useState(null)
  useEffect(() => {
    let ignore = false
    getProfile().then((p) => { if (!ignore) setProfile(p) }, () => {}) // the HUD never shows errors
    return () => { ignore = true }
  }, [])

  const g = (a) => glyph(a, device)
  const hints = mode === 'world'
    ? [[g('confirm'), 'Interact'], [g('move'), 'Walk'], [g('menu'), 'Menu']]
    : mode === 'panel'
      ? [[g('confirm'), 'Select'], [g('back'), 'Back'], ...(hasTabs ? [[`${g('tabPrev')}/${g('tabNext')}`, 'Tabs']] : [])]
      : [[g('confirm'), 'Select'], [g('back'), 'Resume']]

  return (
    <div className="hud">
      {profile && (
        <div className="hud-name">
          <span className="hud-title">{profile.name}</span>
          <span className="hud-sub">{profile.title}</span>
        </div>
      )}
      <div className="hud-controls">
        {onExitTown && (
          <button type="button" className="hud-exit" onMouseDown={(e) => e.preventDefault()} onClick={onExitTown}>
            ← Portfolio
          </button>
        )}
        {onToggleNight && (
          <button type="button" className="hud-night" aria-pressed={night} title={night ? 'Switch to day (N)' : 'Switch to night (N)'}
            aria-label={night ? 'Switch to day' : 'Switch to night'} onMouseDown={(e) => e.preventDefault()} onClick={onToggleNight}>
            {night ? '☀️' : '🌙'}
          </button>
        )}
        <button type="button" className="hud-sound" aria-pressed={!muted} title={muted ? 'Sound off' : 'Sound on'}
          aria-label={muted ? 'Turn sound on' : 'Turn sound off'} onMouseDown={(e) => e.preventDefault()} onClick={() => sfx.toggleMute()}>
          {muted ? '🔇' : '🔊'}
        </button>
        <button type="button" className="hud-menu" onMouseDown={(e) => e.preventDefault()} onClick={onMenuClick}>
          ☰ Menu
        </button>
      </div>
      {coffee && coffee.count > 0 && (
        <div className="hud-coffee" aria-label={`Coffee cups collected: ${coffee.count} of ${coffee.total}`}>
          ☕ {coffee.count}/{coffee.total}
        </div>
      )}
      <ul className="hud-hints" aria-label="Controls">
        {hints.map(([k, text]) => (
          <li key={text}><span className="keycap">{k}</span> {text}</li>
        ))}
        {mode === 'world' && device === 'mouse' && <li>Click to walk</li>}
      </ul>
      <div className="hud-toast" aria-live="polite">{toast && <span>🎮 Controller connected</span>}</div>
      <div className="hud-achievement" aria-live="polite">
        {achievement && (
          <div className="achievement-card" role="status">
            <span className="achievement-icon" aria-hidden="true">🏆</span>
            <div className="achievement-copy">
              <span className="achievement-kicker">Achievement Unlocked</span>
              <span className="achievement-title">{achievement.title}</span>
              {achievement.description && <span className="achievement-desc">{achievement.description}</span>}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
