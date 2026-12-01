// Contract: docs/contracts/ui.md
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useSfx } from './audio/react.js'
import { useInput, useInputAction } from './input/react.js'
import { createWorld } from './world/index.js'
import { SECTION_IDS, SECTION_LABELS } from './sections.js'
import AboutPanel from './ui/AboutPanel.jsx'
import ContactPanel from './ui/ContactPanel.jsx'
import ExperiencePanel from './ui/ExperiencePanel.jsx'
import { createFocusStack, FocusProvider } from './ui/focus.js'
import GithubPanel from './ui/GithubPanel.jsx'
import HUD from './ui/HUD.jsx'
import PauseMenu from './ui/PauseMenu.jsx'
import ProjectsPanel from './ui/ProjectsPanel.jsx'
import SkillsPanel from './ui/SkillsPanel.jsx'

const PANELS = {
  about: AboutPanel,
  experience: ExperiencePanel,
  projects: ProjectsPanel,
  skills: SkillsPanel,
  github: GithubPanel,
  contact: ContactPanel,
}
const TABBED = new Set(['experience', 'projects', 'skills'])

/** '#projects' / '#projects/zero2synced' -> { section, params } (unknown sections are ignored). */
export function parseHash(hash) {
  const [id, rest] = decodeURIComponent(hash.replace(/^#\/?/, '')).split('/')
  if (!SECTION_IDS.includes(id)) return { section: null, params: null }
  return { section: id, params: id === 'projects' && rest ? { projectId: rest } : null }
}

export function toHash(section, params) {
  if (!section) return ''
  return `#${section}${params?.projectId ? `/${encodeURIComponent(params.projectId)}` : ''}`
}

export default function App() {
  const input = useInput()
  const canvasRef = useRef(null)
  const worldRef = useRef(null)
  const initial = useRef(parseHash(window.location.hash)).current
  const [stack, setStack] = useState(null)
  const [openSection, setOpenSection] = useState(initial.section)
  const [panelParams, setPanelParams] = useState(initial.params)
  const [menuOpen, setMenuOpen] = useState(false)
  const sfx = useSfx()
  const sfxRef = useRef(sfx)
  sfxRef.current = sfx
  const travelling = useRef(false)

  const openPanel = useCallback((id, params = null) => {
    setOpenSection(id)
    setPanelParams(params)
  }, [])
  const closePanel = useCallback(() => { setOpenSection(null); setPanelParams(null) }, [])
  const openRef = useRef(openPanel)
  openRef.current = openPanel

  // world + focus stack lifetime
  useEffect(() => {
    const s = createFocusStack(input)
    const w = createWorld(canvasRef.current, input, {
      onEnter: (id) => openRef.current(id),
      onStep: ({ surface, pace }) => sfxRef.current.step(surface, pace),
    })
    worldRef.current = w
    if (initial.section) w.teleportTo(initial.section)
    setStack(s)
    return () => {
      w.destroy()
      s.destroy()
      worldRef.current = null
    }
  }, [input, initial])

  // The world is paused whenever a panel or the menu is open. Resuming is deferred one tick: a
  // `confirm` on a Close button closes the panel synchronously, and the world's own `confirm`
  // listener (same key press) would otherwise re-enter the building we're standing at.
  useEffect(() => {
    const w = worldRef.current
    if (!w) return undefined
    if (openSection || menuOpen) {
      w.pause()
      return undefined
    }
    const t = setTimeout(() => w.resume(), 0)
    return () => clearTimeout(t)
  }, [openSection, menuOpen, stack])

  // URL hash mirrors the open section
  useEffect(() => {
    const hash = toHash(openSection, panelParams)
    if (hash !== window.location.hash) {
      window.history.replaceState(null, '', hash || window.location.pathname + window.location.search)
    }
    document.title = openSection ? `${SECTION_LABELS[openSection]} · Portfolio` : 'Youssef Abdelazim'
  }, [openSection, panelParams])

  useEffect(() => {
    const onHash = () => {
      const { section, params } = parseHash(window.location.hash)
      if (section) worldRef.current?.teleportTo(section)
      openPanel(section, params)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [openPanel])

  useInputAction('menu', () => setMenuOpen((o) => !o))

  // ---- sound effects (docs/contracts/audio.md) ----
  const prevSection = useRef(openSection)
  const prevMenu = useRef(menuOpen)
  const quietUntil = useRef(0) // the autofocus tick right after a door/book sound would be noise
  useLayoutEffect(() => { // layout: runs before the panel's autofocus, so its tick is muted
    const was = prevMenu.current
    prevMenu.current = menuOpen
    if (was === menuOpen || travelling.current) return // fast travel plays one sound (below)
    sfx.play(menuOpen ? 'menuOpen' : 'menuClose')
    quietUntil.current = performance.now() + 250
  }, [menuOpen, sfx])
  useLayoutEffect(() => { // layout: runs before the panel's autofocus, so its tick is muted
    const was = prevSection.current
    prevSection.current = openSection
    if (was === openSection) return
    if (travelling.current) { travelling.current = false; sfx.play('travel') }
    else sfx.play(openSection ? 'enter' : 'leave')
    quietUntil.current = performance.now() + 250
  }, [openSection, sfx])
  useEffect(() => {
    const onFocus = (e) => {
      if (performance.now() < quietUntil.current) return
      if (e.target?.closest?.('.overlay')) sfx.play('focus')
    }
    const onClick = (e) => {
      if (e.target?.closest?.('button, a[href]')) {
        sfx.play('select')
        quietUntil.current = performance.now() + 120
      }
    }
    document.addEventListener('focusin', onFocus)
    document.addEventListener('click', onClick, true)
    return () => { document.removeEventListener('focusin', onFocus); document.removeEventListener('click', onClick, true) }
  }, [sfx])
  const tabbed = !menuOpen && TABBED.has(openSection)
  const flip = () => { if (tabbed) { sfx.play('tab'); quietUntil.current = performance.now() + 250 } }
  useInputAction('tabPrev', flip, [tabbed, sfx])
  useInputAction('tabNext', flip, [tabbed, sfx])

  const travel = (id) => {
    if (id !== openSection) travelling.current = true
    setMenuOpen(false)
    worldRef.current?.teleportTo(id)
    openPanel(id)
  }

  const Panel = openSection ? PANELS[openSection] : null
  const mode = menuOpen ? 'menu' : openSection ? 'panel' : 'world'
  return (
    <>
      <div className="world-wrap"><canvas ref={canvasRef} aria-label="Interactive town map" /></div>
      <HUD mode={mode} hasTabs={TABBED.has(openSection)} onMenuClick={() => setMenuOpen(true)} />
      {stack && (
        <FocusProvider stack={stack}>
          {Panel && (
            <Panel
              key={`${openSection}|${JSON.stringify(panelParams)}`}
              params={panelParams}
              onClose={closePanel}
              onOpenSection={openPanel}
            />
          )}
          {menuOpen && <PauseMenu onResume={() => setMenuOpen(false)} onTravel={travel} />}
        </FocusProvider>
      )}
    </>
  )
}
