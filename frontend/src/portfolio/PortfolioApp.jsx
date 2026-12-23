import { useEffect, useMemo, useState } from 'react'
import { getExperience, getGithubRepos, getProfile, getProjects, getSkills } from '../api/client.js'
import { formatEducationEnd, formatRange, timeAgo } from '../ui/format.js'
import KenCanvas from './KenCanvas.jsx'
import { PALETTE, PALETTE_STYLE_VARS } from './palettes.js'
import ProjectVisual, { PROJECT_IMAGES } from './ProjectVisual.jsx'
import './portfolio.css'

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

export default function PortfolioApp({ onEnterTown }) {
  const [profile, setProfile] = useState(null)
  const [experience, setExperience] = useState(null)
  const [projects, setProjects] = useState([])
  const [skills, setSkills] = useState(null)
  const [repos, setRepos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [activeNav, setActiveNav] = useState('about')
  const [expIdx, setExpIdx] = useState(0)
  const [spotIdx, setSpotIdx] = useState(0)
  const [category, setCategory] = useState('all')
  const [detailProject, setDetailProject] = useState(null)
  const [copied, setCopied] = useState(false)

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
      getGithubRepos(6),
    ]).then(([pRes, eRes, prRes, sRes, gRes]) => {
      if (ignore) return
      if (pRes.status === 'fulfilled') setProfile(pRes.value)
      if (eRes.status === 'fulfilled') setExperience(eRes.value)
      if (prRes.status === 'fulfilled') setProjects(prRes.value)
      if (sRes.status === 'fulfilled') setSkills(sRes.value)
      if (gRes.status === 'fulfilled') setRepos(gRes.value)
      if (pRes.status === 'rejected' && prRes.status === 'rejected') {
        setError('Could not load portfolio data from the API.')
      }
      setLoading(false)
    })
    return () => { ignore = true }
  }, [])

  // Highlight active section in navbar on scroll
  useEffect(() => {
    const ids = ['about', 'experience', 'projects', 'skills']
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean)
    if (!els.length || typeof IntersectionObserver === 'undefined') return undefined
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)
        if (visible[0]?.target?.id) setActiveNav(visible[0].target.id)
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.4] },
    )
    els.forEach((el) => obs.observe(el))
    return () => obs.disconnect()
  }, [loading])

  // Close project detail modal on Escape
  useEffect(() => {
    if (!detailProject) return undefined
    const onKey = (e) => { if (e.key === 'Escape') setDetailProject(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [detailProject])

  const featured = useMemo(() => {
    const list = projects.filter((p) => p.featured)
    return list.length > 0 ? list : projects.slice(0, 5)
  }, [projects])

  const visibleProjects = useMemo(() => (
    category === 'all' ? projects : projects.filter((p) => p.category === category)
  ), [projects, category])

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
    if (found) setDetailProject(found)
  }

  return (
    <div className="pf-shell" style={PALETTE_STYLE_VARS}>
      {/* Sticky Header */}
      <header className="pf-header">
        <div className="pf-header-inner">
          <div className="pf-brand-group">
            <a href="#home" className="pf-brand">{profile?.name ?? 'Youssef Abdelazim'}</a>
            <nav className="pf-nav" aria-label="Primary">
              <a href="#about" className={activeNav === 'about' ? 'is-active' : ''}>About</a>
              <a href="#experience" className={activeNav === 'experience' ? 'is-active' : ''}>Experience</a>
              <a href="#projects" className={activeNav === 'projects' ? 'is-active' : ''}>Work</a>
              <a href="#skills" className={activeNav === 'skills' ? 'is-active' : ''}>Skills</a>
            </nav>
          </div>

          <div className="pf-header-actions">
            <button type="button" className="pf-town-pill" onClick={onEnterTown}>
              <span className="pf-dot" aria-hidden="true" />
              Town Mode
            </button>
          </div>
        </div>
      </header>

      <main className="pf-main">
        {/* 1. Hero */}
        <section id="home" className="pf-hero">
          <div className="pf-hero-grid">
            <KenCanvas palette={PALETTE} />

            <div className="pf-hero-copy">
              <div className="pf-kicker">
                <span className="pf-kicker-dot" aria-hidden="true" />
                <span>{profile?.location ?? 'Cairo, Egypt'} · {profile?.title ?? 'Software Engineer | AI & Backend'}</span>
              </div>

              <h1 className="pf-hero-title">
                I&apos;m {profile?.name ?? 'Youssef Abdelazim'}.
              </h1>

              <p className="pf-hero-lead">
                {profile?.tagline ?? 'I build AI/ML systems, backend services, and the occasional game.'}
              </p>

              <div className="pf-hero-ctas">
                <a href={`mailto:${email}`} className="pf-btn-primary">Get in touch</a>
                <a href="#projects" className="pf-btn-secondary">Selected work</a>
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
              <div className="pf-exp-tabs" role="tablist" aria-label="Work experience">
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
                <div className="pf-exp-body" role="tabpanel">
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

            {/* Spotlight Carousel */}
            {activeSpot && (
              <>
                <div className="pf-surface pf-spotlight">
                  <div className="pf-spot-grid">
                    <div className="pf-spot-visual">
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
                          <button type="button" className="is-primary" onClick={() => setDetailProject(activeSpot)}>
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
                          <button
                            type="button"
                            className="pf-circle-btn"
                            aria-label="Previous featured project"
                            onClick={() => setSpotIdx((i) => (i - 1 + featured.length) % featured.length)}
                          >
                            ‹
                          </button>
                          <button
                            type="button"
                            className="pf-circle-btn"
                            aria-label="Next featured project"
                            onClick={() => setSpotIdx((i) => (i + 1) % featured.length)}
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
                      onClick={() => setSpotIdx(i)}
                    />
                  ))}
                </div>
              </>
            )}

            {/* Category Filters */}
            <div className="pf-filters" role="tablist" aria-label="Filter projects">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={category === c.id}
                  className={`pf-filter-btn${category === c.id ? ' is-active' : ''}`}
                  onClick={() => setCategory(c.id)}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {/* Project Cards Grid */}
            <div className="pf-proj-grid">
              {visibleProjects.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="pf-surface pf-proj-card"
                  onClick={() => setDetailProject(p)}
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

        {/* 5. Skills, Recent GitHub & Contact */}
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

              {/* Contact Card */}
              <aside className="pf-surface pf-contact-card">
                <h3 className="pf-contact-title">Want to build something together?</h3>
                <p className="pf-proj-summary">
                  Always happy to talk AI/ML roles, backend engineering, research, or interesting side projects.
                </p>
                <div className="pf-email-row">
                  <span className="pf-email-addr">{email}</span>
                  <button type="button" className="pf-copy-btn" onClick={copyEmail}>
                    {copied ? 'Copied!' : 'Copy'}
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

            {repos.length > 0 && (
              <div className="pf-repos-strip">
                <div className="pf-mini-label">RECENT GITHUB REPOSITORIES</div>
                <div className="pf-repos-grid">
                  {repos.slice(0, 6).map((r) => (
                    <a key={r.name} href={r.url} target="_blank" rel="noopener noreferrer" className="pf-repo-item">
                      <span className="pf-repo-name">{r.name}</span>
                      <span className="pf-repo-desc">{r.description || 'View repository on GitHub'}</span>
                      <span className="pf-repo-meta">
                        {r.language ? `${r.language} · ` : ''}{timeAgo(r.pushed_at)}
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        <footer className="pf-footer">
          {profile?.name ?? 'Youssef Abdelazim'} · {profile?.location ?? 'Cairo, Egypt'} · 2026
        </footer>
      </main>

      {/* Project Detail Modal */}
      {detailProject && (
        <div
          className="pf-modal-backdrop"
          onMouseDown={(e) => { if (e.target === e.currentTarget) setDetailProject(null) }}
        >
          <article className="pf-modal" role="dialog" aria-modal="true" aria-label={detailProject.title}>
            <div className="pf-modal-head">
              <div>
                {detailProject.highlight && <div className="pf-spot-metric">{detailProject.highlight}</div>}
                <h3 className="pf-modal-title">{detailProject.title}</h3>
              </div>
              <button
                type="button"
                className="pf-modal-close"
                aria-label="Close project details"
                onClick={() => setDetailProject(null)}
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
          </article>
        </div>
      )}
    </div>
  )
}
