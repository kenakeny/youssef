// Contract: docs/contracts/ui.md
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useSfx } from './audio/react.js'
import { createInput } from './input/index.js'
import { InputProvider, useInput, useInputAction } from './input/react.js'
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
import { createWorld } from './world/index.js'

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
  const cleaned = decodeURIComponent(hash.replace(/^#\/?/, '')).replace(/^town\/?/, '')
  const [id, rest] = cleaned.split('/')
  if (!SECTION_IDS.includes(id)) return { section: null, params: null }
  return { section: id, params: id === 'projects' && rest ? { projectId: rest } : null }
}

export function toHash(section, params) {
  if (!section) return '#town'
  return `#town/${section}${params?.projectId ? `/${encodeURIComponent(params.projectId)}` : ''}`
}

function TownRuntime({ onExitTown }) {
  const input = useInput()
  const canvasRef = useRef(null)
  const worldRef = useRef(null)
  const initial = useRef(parseHash(window.location.hash)).current
  const [stack, setStack] = useState(null)
  const [openSection, setOpenSection] = useState(initial.section)
  const [panelParams, setPanelParams] = useState(initial.params)
  const [inProjectDetail, setInProjectDetail] = useState(Boolean(initial.params?.projectId))
  const [menuOpen, setMenuOpen] = useState(false)
  const [achievement, setAchievement] = useState(null)
  const [coffee, setCoffee] = useState({ count: 0, total: 7 })
  const [night, setNight] = useState(false)
  const achievementTimer = useRef(0)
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

  useEffect(() => {
    document.body.classList.add('is-town-mode')
    return () => { document.body.classList.remove('is-town-mode') }
  }, [])

  // world + focus stack lifetime
  useEffect(() => {
    const s = createFocusStack(input)
    const w = createWorld(canvasRef.current, input, {
      onEnter: (id) => openRef.current(id),
      onStep: ({ surface, pace }) => sfxRef.current.step(surface, pace),
      onDuckTalk: ({ achievement: unlocked }) => sfxRef.current.play(unlocked ? 'travel' : 'select'),
      onCollect: ({ count, total, achievement: unlocked }) => {
        setCoffee({ count, total })
        sfxRef.current.play(unlocked ? 'travel' : 'select')
      },
      onAchievement: (a) => {
        setAchievement(a)
        clearTimeout(achievementTimer.current)
        achievementTimer.current = setTimeout(() => setAchievement(null), 5000)
      },
    })
    worldRef.current = w
    if (initial.section) w.teleportTo(initial.section)
    setStack(s)
    return () => {
      clearTimeout(achievementTimer.current)
      w.destroy()
      s.destroy()
      worldRef.current = null
    }
  }, [input, initial])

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

  useEffect(() => {
    const hash = toHash(openSection, panelParams)
    if (hash !== window.location.hash) {
      window.history.replaceState(null, '', hash)
    }
    document.title = openSection ? `${SECTION_LABELS[openSection]} · Portfolio Town` : 'Youssef Abdelazim · Town Mode'
  }, [openSection, panelParams])

  useInputAction('menu', () => setMenuOpen((o) => !o))

  const toggleNight = useCallback(() => {
    setNight((prev) => {
      const next = !prev
      worldRef.current?.setNight(next)
      return next
    })
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      if (openSection || menuOpen) return
      if (e.target?.closest?.('input, textarea, [contenteditable]')) return
      if (e.key === 'n' || e.key === 'N') {
        toggleNight()
        sfxRef.current.play('select')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openSection, menuOpen, toggleNight])

  // ---- sound effects ----
  const prevSection = useRef(openSection)
  const prevMenu = useRef(menuOpen)
  const quietUntil = useRef(0)
  useLayoutEffect(() => {
    const was = prevMenu.current
    prevMenu.current = menuOpen
    if (was === menuOpen || travelling.current) return
    sfx.play(menuOpen ? 'menuOpen' : 'menuClose')
    quietUntil.current = performance.now() + 250
  }, [menuOpen, sfx])
  useLayoutEffect(() => {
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

  const hasVisibleTabs = TABBED.has(openSection) && !(openSection === 'projects' && inProjectDetail)
  const tabbed = !menuOpen && hasVisibleTabs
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
    <div className="town-root">
      <div className="world-wrap"><canvas ref={canvasRef} aria-label="Interactive town map" /></div>
      <HUD
        mode={mode}
        hasTabs={hasVisibleTabs}
        achievement={achievement}
        coffee={coffee}
        night={night}
        onToggleNight={toggleNight}
        onMenuClick={() => setMenuOpen(true)}
        onExitTown={onExitTown}
      />
      {stack && (
        <FocusProvider stack={stack}>
          {Panel && (
            <Panel
              key={`${openSection}|${JSON.stringify(panelParams)}`}
              params={panelParams}
              onClose={closePanel}
              onOpenSection={openPanel}
              onDetailChange={openSection === 'projects' ? setInProjectDetail : undefined}
            />
          )}
          {menuOpen && <PauseMenu onResume={() => setMenuOpen(false)} onTravel={travel} />}
        </FocusProvider>
      )}
    </div>
  )
}

export default function TownApp({ onExitTown }) {
  const input = useMemo(() => createInput({ target: window }), [])
  useEffect(() => () => input.destroy(), [input])
  return (
    <InputProvider input={input}>
      <TownRuntime onExitTown={onExitTown} />
    </InputProvider>
  )
}
