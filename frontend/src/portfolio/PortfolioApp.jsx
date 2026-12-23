import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { getExperience, getProfile, getProjects, getSkills } from '../api/client.js'
import { formatEducationEnd, formatRange } from '../ui/format.js'
import KenCanvas from './KenCanvas.jsx'
import { PALETTE, PALETTE_STYLE_VARS } from './palettes.js'
import ProjectVisual, { PROJECT_IMAGES } from './ProjectVisual.jsx'
import './portfolio.css'

const SECTIONS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Work' },
  { id: 'skills', label: 'Skills' },
]

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'ai-ml', label: 'AI & ML' },
  { id: 'systems', label: 'Systems' },
  { id: 'games', label: 'Games' },
]

const SKILL_ACCENTS = ['var(--pf-a1)', 'var(--pf-a2)', 'var(--pf-a3)', 'var(--pf-a4)']

function shortCompanyLabel(job) {
  if (job.id === 'ai-evaluator') return 'AI Evaluator'
  if (job.id === 'freelance-swe') return 'Freelance SWE'
  if (job.company.includes('Commercial International Bank')) return 'CIB'
  return job.company
}

function githubHandle(url) {
  try {
    const seg = new URL(url).pathname.split('/').filter(Boolean)[0]
    return seg ? `@${seg}` : 'GitHub'
  } catch {
    return 'GitHub'
  }
}

function isEditableTarget(target) {
  return Boolean(target?.closest?.('input, textarea, select, [contenteditable="true"]'))
}

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

// 02. Cursor spotlight + subtle 3D tilt handlers for project cards
function handleCardMove(e) {
  if (e.pointerType === 'touch' || prefersReducedMotion()) return
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  const x = e.clientX - r.left
  const y = e.clientY - r.top
  el.style.setProperty('--mx', `${x}px`)
  el.style.setProperty('--my', `${y}px`)
  const rx = ((y / r.height) - 0.5) * -5
  const ry = ((x / r.width) - 0.5) * 5
  el.style.transform = `perspective(750px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`
}

function handleCardLeave(e) {
  e.currentTarget.style.transform = ''
}

// 05. Gentle magnetic pull for primary buttons
function handleMagneticMove(e) {
  if (e.pointerType === 'touch' || prefersReducedMotion()) return
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  const dx = (e.clientX - (r.left + r.width / 2)) * 0.2
  const dy = (e.clientY - (r.top + r.height / 2)) * 0.25
  el.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`
}

function handleMagneticLeave(e) {
  e.currentTarget.style.transform = ''
}

export default function PortfolioApp({ onEnterTown }) {
  const [profile, setProfile] = useState(null)
  const [experience, setExperience] = useState(null)
  const [projects, setProjects] = useState([])
  const [skills, setSkills] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [heroReady, setHeroReady] = useState(false)
  const [activeNav, setActiveNav] = useState('home')
  const [scrollPct, setScrollPct] = useState(0)
  const [showTop, setShowTop] = useState(false)
  const [expIdx, setExpIdx] = useState(0)
  const [spotIdx, setSpotIdx] = useState(0)
  const [spotDir, setSpotDir] = useState(1)
  const [category, setCategory] = useState('all')
  const [detailProject, setDetailProject] = useState(null)
  const [modalDir, setModalDir] = useState(0)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  const lastFocusRef = useRef(null)
  const filterTrackRef = useRef(null)
  const filterBtnRefs = useRef({})
  const [sliderBox, setSliderBox] = useState({ left: 0, width: 0, ready: false })

  // 01. Trigger hero stagger blur-reveal on initial mount
  useEffect(() => {
    const id = requestAnimationFrame(() => setHeroReady(true))
    return () => cancelAnimationFrame(id)
  }, [])

  useEffect(() => {
    document.title = profile?.name || 'Youssef Abdelazim'
  }, [profile])

  useEffect(() => {
    let ignore = false
    Promise.allSettled([
      getProfile(),
      getExperience(),
      getProjects(),
      getSkills(),
    ]).then(([pRes, eRes, prRes, sRes]) => {
      if (ignore) return
      if (pRes.status === 'fulfilled') setProfile(pRes.value)
      if (eRes.status === 'fulfilled') setExperience(eRes.value)
      if (prRes.status === 'fulfilled') setProjects(prRes.value)
      if (sRes.status === 'fulfilled') setSkills(sRes.value)
      if (pRes.status === 'rejected' && prRes.status === 'rejected') {
        setError('Could not load portfolio data from the API.')
      }
      setLoading(false)
    })
    return () => { ignore = true }
  }, [])

  // Track scroll progress, back-to-top visibility, and active section
  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement
      const max = Math.max(1, doc.scrollHeight - window.innerHeight)
      const y = window.scrollY
      setScrollPct(Math.min(100, Math.max(0, (y / max) * 100)))
      setShowTop(y > 420)

      const anchor = y + window.innerHeight * 0.3
      let current = 'home'
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id)
        if (el && el.offsetTop <= anchor) current = s.id
      }
      setActiveNav(current)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [loading])

  // 03. Measure sliding filter pill position
  const updateSlider = useCallback(() => {
    const btn = filterBtnRefs.current[category]
    if (!btn) return
    setSliderBox({ left: btn.offsetLeft, width: btn.offsetWidth, ready: true })
  }, [category])

  useLayoutEffect(() => {
    updateSlider()
  }, [updateSlider, loading, projects.length])

  useEffect(() => {
    window.addEventListener('resize', updateSlider)
    return () => window.removeEventListener('resize', updateSlider)
  }, [updateSlider])

  const jumpToSection = useCallback((id) => {
    const el = document.getElementById(id)
    if (!el) return
    setActiveNav(id)
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  const featured = useMemo(() => {
    const list = projects.filter((p) => p.featured)
    return list.length > 0 ? list : projects.slice(0, 5)
  }, [projects])

  const visibleProjects = useMemo(() => (
    category === 'all' ? projects : projects.filter((p) => p.category === category)
  ), [projects, category])

  const stepSpotlight = useCallback((delta) => {
    if (featured.length < 2) return
    setSpotDir(delta >= 0 ? 1 : -1)
    setSpotIdx((i) => (i + delta + featured.length) % featured.length)
  }, [featured.length])

  const openDetail = useCallback((project) => {
    lastFocusRef.current = document.activeElement
    setModalDir(0)
    setDetailProject(project)
  }, [])

  const closeDetail = useCallback(() => {
    setDetailProject(null)
    requestAnimationFrame(() => lastFocusRef.current?.focus?.())
  }, [])

  const stepModalProject = useCallback((delta) => {
    const deck = visibleProjects.length > 0 ? visibleProjects : projects
    if (!detailProject || deck.length < 2) return
    const idx = deck.findIndex((p) => p.id === detailProject.id)
    if (idx < 0) return
    setModalDir(delta >= 0 ? 1 : -1)
    setDetailProject(deck[(idx + delta + deck.length) % deck.length])
  }, [detailProject, visibleProjects, projects])

  // Lock background scroll while a modal is open
  useEffect(() => {
    if (!detailProject && !shortcutsOpen) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [detailProject, shortcutsOpen])

  // Global keyboard navigation
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (isEditableTarget(e.target)) return

      if (e.key === 'Escape') {
        if (shortcutsOpen) { setShortcutsOpen(false); return }
        if (detailProject) { closeDetail(); return }
        return
      }

      if (e.key === '?') {
        e.preventDefault()
        setShortcutsOpen((v) => !v)
        return
      }

      if (detailProject) {
        if (e.key === 'ArrowRight') { e.preventDefault(); stepModalProject(1) }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); stepModalProject(-1) }
        return
      }

      if (shortcutsOpen) return
      if (e.target?.closest?.('[role="tablist"]')) return

      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault()
        const i = SECTIONS.findIndex((s) => s.id === activeNav)
        const next = SECTIONS[Math.min(SECTIONS.length - 1, Math.max(0, i) + 1)]
        if (next) jumpToSection(next.id)
        return
      }

      if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault()
        const i = SECTIONS.findIndex((s) => s.id === activeNav)
        const prev = SECTIONS[Math.max(0, i - 1)]
        if (prev) jumpToSection(prev.id)
        return
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault()
        stepSpotlight(1)
        return
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        stepSpotlight(-1)
        return
      }

      if (e.key === 't' || e.key === 'T') {
        e.preventDefault()
        onEnterTown()
        return
      }

      const num = Number(e.key)
      if (num >= 1 && num <= SECTIONS.length) {
        e.preventDefault()
        jumpToSection(SECTIONS[num - 1].id)
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeNav, detailProject, shortcutsOpen, jumpToSection, stepSpotlight, stepModalProject, closeDetail, onEnterTown])

  const activeSpot = featured[spotIdx % Math.max(1, featured.length)] ?? null
  const jobs = experience?.jobs ?? []
  const activeJob = jobs[expIdx] ?? jobs[0] ?? null
  const education = experience?.education?.[0] ?? null

  const aboutParagraphs = useMemo(() => (
    (profile?.about ?? '').split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean)
  ), [profile])

  const githubLink = profile?.links?.find((l) => l.icon === 'github')?.url
  const linkedinLink = profile?.links?.find((l) => l.icon === 'linkedin')?.url
  const email = profile?.email ?? 'youssefkenawy05@gmail.com'

  const copyEmail = async () => {
    let ok = false
    try {
      await navigator.clipboard.writeText(email)
      ok = true
    } catch {
      try {
        const ta = document.createElement('textarea')
        ta.value = email
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        ok = document.execCommand('copy')
        document.body.removeChild(ta)
      } catch {
        ok = false
      }
    }
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    }
  }

  const openProjectById = (projectId) => {
    const found = projects.find((p) => p.id === projectId)
    if (found) openDetail(found)
  }

  const modalDeck = visibleProjects.length > 0 ? visibleProjects : projects
  const modalIndex = detailProject ? modalDeck.findIndex((p) => p.id === detailProject.id) : -1

  return (
    <div className="pf-shell" style={PALETTE_STYLE_VARS}>
      <a href="#about" className="pf-skip-link">Skip to content</a>

      {/* Sticky Header with subtle scroll-progress hairline */}
      <header className="pf-header">
        <div className="pf-progress" style={{ width: `${scrollPct}%` }} aria-hidden="true" />
        <div className="pf-header-inner">
          <div className="pf-brand-group">
            <a href="#home" className="pf-brand" onClick={(e) => { e.preventDefault(); jumpToSection('home') }}>
              {profile?.name ?? 'Youssef Abdelazim'}
            </a>
            <nav className="pf-nav" aria-label="Primary">
              {SECTIONS.slice(1).map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className={activeNav === s.id ? 'is-active' : ''}
                  onClick={(e) => { e.preventDefault(); jumpToSection(s.id) }}
                >
                  {s.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="pf-header-actions">
            <button
              type="button"
              className="pf-icon-btn"
              title="Keyboard shortcuts (?)"
              aria-label="Keyboard shortcuts"
              onClick={() => setShortcutsOpen(true)}
            >
              ?
            </button>
            <button
              type="button"
              className="pf-town-pill pf-magnetic"
              onClick={onEnterTown}
              onPointerMove={handleMagneticMove}
              onPointerLeave={handleMagneticLeave}
              title="Switch to playable Town Mode (T)"
            >
              <span className="pf-dot" aria-hidden="true" />
              Town Mode
            </button>
          </div>
        </div>

        <nav className="pf-mobile-nav" aria-label="Sections">
          {SECTIONS.slice(1).map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className={activeNav === s.id ? 'is-active' : ''}
              onClick={(e) => { e.preventDefault(); jumpToSection(s.id) }}
            >
              {s.label}
            </a>
          ))}
        </nav>
      </header>

      {/* Quiet Right-Edge Section Rail */}
      <aside className="pf-rail" aria-label="Section navigation">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`pf-rail-dot${activeNav === s.id ? ' is-active' : ''}`}
            aria-label={`Jump to ${s.label}`}
            aria-current={activeNav === s.id ? 'true' : undefined}
            data-label={s.label}
            onClick={() => jumpToSection(s.id)}
          />
        ))}
      </aside>

      <main className="pf-main">
        {/* 1. Hero with staggered blur-reveal */}
        <section id="home" className="pf-hero">
          <div className="pf-hero-grid">
            <div className={`pf-reveal${heroReady ? ' is-in' : ''}`} style={{ transitionDelay: '0ms' }}>
              <KenCanvas palette={PALETTE} />
            </div>

            <div className="pf-hero-copy">
              <div className={`pf-kicker pf-reveal${heroReady ? ' is-in' : ''}`} style={{ transitionDelay: '60ms' }}>
                <span className="pf-kicker-dot" aria-hidden="true" />
                <span>{profile?.location ?? 'Cairo, Egypt'} · {profile?.title ?? 'Software Engineer | AI & Backend'}</span>
              </div>

              <h1 className={`pf-hero-title pf-reveal${heroReady ? ' is-in' : ''}`} style={{ transitionDelay: '140ms' }}>
                I&apos;m {profile?.name ?? 'Youssef Abdelazim'}.
              </h1>

              <p className={`pf-hero-lead pf-reveal${heroReady ? ' is-in' : ''}`} style={{ transitionDelay: '220ms' }}>
                {profile?.tagline ?? 'I build AI/ML systems, backend services, and the occasional game.'}
              </p>

              <div className={`pf-hero-ctas pf-reveal${heroReady ? ' is-in' : ''}`} style={{ transitionDelay: '300ms' }}>
                <a
                  href={`mailto:${email}`}
                  className="pf-btn-primary pf-magnetic"
                  onPointerMove={handleMagneticMove}
                  onPointerLeave={handleMagneticLeave}
                >
                  Get in touch
                </a>
                <a
                  href="#projects"
                  className="pf-btn-secondary"
                  onClick={(e) => { e.preventDefault(); jumpToSection('projects') }}
                >
                  Selected work
                </a>
                <button type="button" className="pf-btn-ghost" onClick={onEnterTown}>
                  Walk my town →
                </button>
              </div>
            </div>
          </div>
        </section>

        {loading && <div className="pf-status">Loading portfolio…</div>}
        {error && <div className="pf-status">{error}</div>}

        {/* 2. About */}
        {!loading && profile && (
          <section id="about" className="pf-section">
            <h2 className="pf-sec-head">About</h2>
            <div className="pf-about-grid">
              <div className="pf-prose">
                {aboutParagraphs.map((para, i) => <p key={i}>{para}</p>)}
              </div>

              <aside className="pf-about-side">
                <div className="pf-portrait-wrap">
                  <img
                    src={`${import.meta.env.BASE_URL}images/profile.jpg`}
                    alt={profile.name || 'Youssef Abdelazim'}
                    className="pf-portrait"
                  />
                </div>
                {education && (
                  <div className="pf-surface pf-edu-card">
                    <div className="pf-edu-top">
                      <span>EDUCATION</span>
                      <span>{formatEducationEnd(education.end, education.expected)}</span>
                    </div>
                    <div>
                      <div className="pf-edu-degree">{education.degree}</div>
                      <div className="pf-edu-school">{education.school}</div>
                      <div className="pf-pills" style={{ marginTop: 12 }}>
                        {education.gpa && <span className="pf-pill pf-pill-accent">GPA {education.gpa}</span>}
                        {education.rank && <span className="pf-pill pf-pill-warm">Ranked {education.rank}</span>}
                      </div>
                    </div>
                  </div>
                )}
              </aside>
            </div>
          </section>
        )}

        {/* 3. Experience */}
        {!loading && jobs.length > 0 && (
          <section id="experience" className="pf-section">
            <h2 className="pf-sec-head">Experience</h2>
            <div className="pf-exp-grid">
              <div
                className="pf-exp-tabs"
                role="tablist"
                aria-label="Work experience"
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
                    e.preventDefault()
                    setExpIdx((i) => (i + 1) % jobs.length)
                  } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
                    e.preventDefault()
                    setExpIdx((i) => (i - 1 + jobs.length) % jobs.length)
                  }
                }}
              >
                {jobs.map((job, idx) => (
                  <button
                    key={job.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === expIdx}
                    className={`pf-exp-tab${idx === expIdx ? ' is-active' : ''}`}
                    onClick={() => setExpIdx(idx)}
                  >
                    {shortCompanyLabel(job)}
                  </button>
                ))}
              </div>

              {activeJob && (
                <div key={activeJob.id} className="pf-exp-body pf-fade-slide" role="tabpanel">
                  <h3 className="pf-exp-role">
                    {activeJob.role}{' '}
                    <span className="pf-exp-company">@ {activeJob.company}</span>
                  </h3>
                  <div className="pf-exp-meta">
                    {formatRange(activeJob.start, activeJob.end)}
                    {activeJob.location ? ` · ${activeJob.location}` : ''}
                  </div>
                  {activeJob.highlights?.length > 0 && (
                    <ul className="pf-exp-list">
                      {activeJob.highlights.map((h, i) => (
                        <li key={i}>
                          <span className="pf-exp-bullet" aria-hidden="true">•</span>
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="pf-exp-footer">
                    {(activeJob.stack ?? []).map((s) => (
                      <span key={s} className="pf-pill">{s}</span>
                    ))}
                    {activeJob.project_id && (
                      <button
                        type="button"
                        className="pf-link-inline"
                        onClick={() => openProjectById(activeJob.project_id)}
                      >
                        View related project →
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 4. Selected Work */}
        {!loading && projects.length > 0 && (
          <section id="projects" className="pf-section">
            <div className="pf-work-head">
              <h2 className="pf-sec-head">Selected Work</h2>
              {githubLink && (
                <a href={githubLink} target="_blank" rel="noopener noreferrer" className="pf-ext-link">
                  All repos on GitHub →
                </a>
              )}
            </div>

            {/* Spotlight Carousel with Directional Slide */}
            {activeSpot && (
              <>
                <div className="pf-surface pf-spotlight">
                  <div
                    key={activeSpot.id}
                    className={`pf-spot-grid ${spotDir >= 0 ? 'pf-slide-right' : 'pf-slide-left'}`}
                  >
                    <div
                      className="pf-spot-visual"
                      role="button"
                      tabIndex={0}
                      aria-label={`Open ${activeSpot.title} details`}
                      onClick={() => openDetail(activeSpot)}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(activeSpot) } }}
                    >
                      <ProjectVisual project={activeSpot} palette={PALETTE} />
                    </div>
                    <div className="pf-spot-info">
                      <div>
                        {activeSpot.highlight && <div className="pf-spot-metric">{activeSpot.highlight}</div>}
                        <h3 className="pf-spot-title">{activeSpot.title}</h3>
                        <p className="pf-spot-desc">{activeSpot.summary}</p>
                        <div className="pf-spot-stack">
                          {(activeSpot.stack ?? []).slice(0, 5).join(' · ')}
                        </div>
                      </div>

                      <div className="pf-spot-actions">
                        <div className="pf-spot-links">
                          <button type="button" className="is-primary" onClick={() => openDetail(activeSpot)}>
                            Read details
                          </button>
                          {activeSpot.demo_url && (
                            <a href={activeSpot.demo_url} target="_blank" rel="noopener noreferrer">Live demo ↗</a>
                          )}
                          {activeSpot.repo_url && (
                            <a href={activeSpot.repo_url} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
                          )}
                        </div>

                        <div className="pf-spot-nav">
                          <span className="pf-spot-count">{spotIdx + 1}/{featured.length}</span>
                          <button
                            type="button"
                            className="pf-circle-btn"
                            aria-label="Previous featured project"
                            onClick={() => stepSpotlight(-1)}
                          >
                            ‹
                          </button>
                          <button
                            type="button"
                            className="pf-circle-btn"
                            aria-label="Next featured project"
                            onClick={() => stepSpotlight(1)}
                          >
                            ›
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pf-spot-dots" aria-label="Featured project slides">
                  {featured.map((p, i) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`pf-spot-dot${i === spotIdx ? ' is-active' : ''}`}
                      aria-label={`Show ${p.title}`}
                      onClick={() => { setSpotDir(i >= spotIdx ? 1 : -1); setSpotIdx(i) }}
                    />
                  ))}
                </div>
              </>
            )}

            {/* 03. Category Filters with Spring Sliding Pill */}
            <div ref={filterTrackRef} className="pf-filters" role="tablist" aria-label="Filter projects">
              {sliderBox.ready && (
                <div
                  className="pf-filter-slider"
                  style={{ width: `${sliderBox.width}px`, transform: `translateX(${sliderBox.left - 4}px)` }}
                  aria-hidden="true"
                />
              )}
              {CATEGORIES.map((c) => {
                const count = c.id === 'all' ? projects.length : projects.filter((p) => p.category === c.id).length
                return (
                  <button
                    key={c.id}
                    ref={(el) => { filterBtnRefs.current[c.id] = el }}
                    type="button"
                    role="tab"
                    aria-selected={category === c.id}
                    className={`pf-filter-btn${category === c.id ? ' is-active' : ''}`}
                    onClick={() => setCategory(c.id)}
                  >
                    {c.label} <span className="pf-filter-count">{count}</span>
                  </button>
                )
              })}
            </div>

            {/* 02. Project Cards with Cursor Spotlight + Subtle Tilt */}
            <div className="pf-proj-grid">
              {visibleProjects.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="pf-surface pf-proj-card"
                  onClick={() => openDetail(p)}
                  onPointerMove={handleCardMove}
                  onPointerLeave={handleCardLeave}
                >
                  <div>
                    {p.highlight && <div className="pf-proj-metric">{p.highlight}</div>}
                    <h3 className="pf-proj-title">{p.title}</h3>
                    <p className="pf-proj-summary">{p.summary}</p>
                  </div>
                  <div className="pf-proj-stack">
                    {(p.stack ?? []).slice(0, 4).join(' · ')}
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* 5. Skills & Contact */}
        {!loading && (
          <section id="skills" className="pf-section">
            <h2 className="pf-sec-head">Skills &amp; Contact</h2>
            <div className="pf-bottom-grid">
              <div>
                {skills?.stack && (
                  <div className="pf-skills-grid">
                    {skills.stack.map((group, idx) => (
                      <div key={group.category}>
                        <h3 className="pf-skill-cat" style={{ color: SKILL_ACCENTS[idx % SKILL_ACCENTS.length] }}>
                          {group.category}
                        </h3>
                        <p className="pf-skill-items">{group.items.join(', ')}</p>
                      </div>
                    ))}
                  </div>
                )}

                {skills?.learning?.length > 0 && (
                  <div className="pf-research-box">
                    {skills.learning.map((entry) => (
                      <div key={entry.area}>
                        <div className="pf-mini-label">{entry.area}</div>
                        <ul className="pf-research-list">
                          {entry.topics.map((t, i) => <li key={i}>{t}</li>)}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Contact Card with Copy Checkmark Pop */}
              <aside className="pf-surface pf-contact-card">
                <h3 className="pf-contact-title">Want to build something together?</h3>
                <p className="pf-proj-summary">
                  Always happy to talk AI/ML roles, backend engineering, research, or interesting side projects.
                </p>
                <div className="pf-email-row">
                  <span className="pf-email-addr">{email}</span>
                  <button type="button" className="pf-copy-btn" onClick={copyEmail}>
                    {copied ? <span key="ok" className="pf-copy-pop">✓ Copied!</span> : 'Copy'}
                  </button>
                </div>
                <div className="pf-social-links">
                  <a href={`mailto:${email}`}>Send email ↗</a>
                  {githubLink && (
                    <a href={githubLink} target="_blank" rel="noopener noreferrer">
                      GitHub ({githubHandle(githubLink)}) ↗
                    </a>
                  )}
                  {linkedinLink && (
                    <a href={linkedinLink} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
                  )}
                </div>
              </aside>
            </div>
          </section>
        )}

        <footer className="pf-footer">
          <div>{profile?.name ?? 'Youssef Abdelazim'} · {profile?.location ?? 'Cairo, Egypt'} · 2026</div>
          <div className="pf-kbd-hint">
            <kbd>↑</kbd><kbd>↓</kbd> sections · <kbd>←</kbd><kbd>→</kbd> projects · <kbd>T</kbd> town mode · <kbd>?</kbd> shortcuts
          </div>
        </footer>
      </main>

      {/* Subtle Back-to-Top button */}
      {showTop && (
        <button
          type="button"
          className="pf-top-btn"
          aria-label="Back to top"
          title="Back to top"
          onClick={() => jumpToSection('home')}
        >
          ↑
        </button>
      )}

      {/* Project Detail Modal with Directional Slide */}
      {detailProject && (
        <div
          className="pf-modal-backdrop"
          onMouseDown={(e) => { if (e.target === e.currentTarget) closeDetail() }}
        >
          <article className="pf-modal" role="dialog" aria-modal="true" aria-label={detailProject.title}>
            <div
              key={detailProject.id}
              className={`pf-modal-inner ${modalDir > 0 ? 'pf-slide-right' : modalDir < 0 ? 'pf-slide-left' : ''}`}
            >
              <div className="pf-modal-head">
                <div>
                  {detailProject.highlight && <div className="pf-spot-metric">{detailProject.highlight}</div>}
                  <h3 className="pf-modal-title">{detailProject.title}</h3>
                </div>
                <button
                  type="button"
                  className="pf-modal-close"
                  aria-label="Close project details"
                  onClick={closeDetail}
                >
                  ✕
                </button>
              </div>

              {PROJECT_IMAGES[detailProject.id] && (
                <div className="pf-modal-media">
                  <img
                    src={PROJECT_IMAGES[detailProject.id].src}
                    alt={PROJECT_IMAGES[detailProject.id].alt}
                    className={`pf-media-img${PROJECT_IMAGES[detailProject.id].fit === 'contain' ? ' is-contain' : ''}`}
                  />
                </div>
              )}

              <div className="pf-modal-body">
                <p style={{ color: 'var(--pf-text)' }}>{detailProject.summary}</p>
                {(detailProject.description ?? '').split(/\n\s*\n/).map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>

              <div className="pf-pills">
                {(detailProject.stack ?? []).map((item) => (
                  <span key={item} className="pf-pill">{item}</span>
                ))}
              </div>

              <div className="pf-modal-actions">
                <div className="pf-modal-links">
                  {detailProject.demo_url && (
                    <a href={detailProject.demo_url} target="_blank" rel="noopener noreferrer" className="pf-btn-primary">
                      Live demo ↗
                    </a>
                  )}
                  {detailProject.repo_url && (
                    <a href={detailProject.repo_url} target="_blank" rel="noopener noreferrer" className="pf-btn-secondary">
                      GitHub repo ↗
                    </a>
                  )}
                </div>

                {modalIndex >= 0 && modalDeck.length > 1 && (
                  <div className="pf-modal-deck">
                    <button
                      type="button"
                      className="pf-circle-btn"
                      aria-label="Previous project"
                      title="Previous project (←)"
                      onClick={() => stepModalProject(-1)}
                    >
                      ‹
                    </button>
                    <span className="pf-spot-count">{modalIndex + 1}/{modalDeck.length}</span>
                    <button
                      type="button"
                      className="pf-circle-btn"
                      aria-label="Next project"
                      title="Next project (→)"
                      onClick={() => stepModalProject(1)}
                    >
                      ›
                    </button>
                  </div>
                )}
              </div>
            </div>
          </article>
        </div>
      )}

      {/* Keyboard Shortcuts Cheat Sheet Modal */}
      {shortcutsOpen && (
        <div
          className="pf-modal-backdrop"
          onMouseDown={(e) => { if (e.target === e.currentTarget) setShortcutsOpen(false) }}
        >
          <div className="pf-modal pf-modal-sm" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts">
            <div className="pf-modal-head">
              <h3 className="pf-modal-title" style={{ marginTop: 0 }}>Keyboard shortcuts</h3>
              <button
                type="button"
                className="pf-modal-close"
                aria-label="Close shortcuts"
                onClick={() => setShortcutsOpen(false)}
              >
                ✕
              </button>
            </div>
            <ul className="pf-shortcut-list">
              <li><span>Next / previous section</span><span><kbd>↓</kbd> / <kbd>↑</kbd></span></li>
              <li><span>Jump to section 1–5</span><span><kbd>1</kbd> – <kbd>5</kbd></span></li>
              <li><span>Cycle featured / modal projects</span><span><kbd>←</kbd> / <kbd>→</kbd></span></li>
              <li><span>Enter playable Town Mode</span><span><kbd>T</kbd></span></li>
              <li><span>Close modal</span><span><kbd>Esc</kbd></span></li>
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
