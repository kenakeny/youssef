// Contract: docs/contracts/ui.md
import { useEffect, useState } from 'react'
import { getProjects } from '../api/client.js'
import { Chips, LinkButton } from './bits.jsx'
import Panel from './Panel.jsx'
import { ErrorBox, Loading } from './Status.jsx'
import { useApi } from './useApi.js'

const TABS = [
  { id: 'featured', label: 'Featured' },
  { id: 'all', label: 'All' },
  { id: 'ai-ml', label: 'AI & ML' },
  { id: 'systems', label: 'Systems' },
  { id: 'games', label: 'Games' },
]

function filterProjects(projects, tab) {
  if (tab === 'featured') {
    const featured = projects.filter((p) => p.featured)
    return featured.length > 0 ? featured : projects
  }
  if (tab === 'all') return projects
  return projects.filter((p) => p.category === tab)
}

export default function ProjectsPanel({ onClose, params, onDetailChange }) {
  const { status, data, error, retry } = useApi(getProjects)
  const [tab, setTab] = useState('featured')
  const [detailId, setDetailId] = useState(params?.projectId ?? null)
  const [lastId, setLastId] = useState(null) // card to refocus when returning to the grid
  useEffect(() => {
    onDetailChange?.(Boolean(detailId))
    return () => onDetailChange?.(false)
  }, [detailId, onDetailChange])
  const closeDetail = () => { setLastId(detailId); setDetailId(null) }
  const open = (id) => setDetailId(id)
  const project = status === 'ok' && detailId ? data.find((p) => p.id === detailId) : null
  const visible = status === 'ok' ? filterProjects(data, tab) : []

  return (
    <Panel
      id="projects"
      title="Projects"
      tabs={detailId ? undefined : TABS}
      tab={tab}
      onTab={setTab}
      onClose={onClose}
      onBack={detailId ? closeDetail : onClose}
      status={status}
      focusKey={detailId}
      focusTabFirst={!detailId}
    >
      {status === 'loading' && <Loading label="Loading projects" />}
      {status === 'error' && <ErrorBox error={error} onRetry={retry} />}
      {status === 'ok' && !detailId && (
        visible.length === 0 ? <p>No projects in this category yet.</p> : (
          <ul className={`grid${tab === 'featured' ? ' grid-wide' : ''}`}>
            {visible.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  className={`card${p.featured ? ' card-featured' : ''}`}
                  data-focusable
                  {...(p.id === lastId ? { 'data-autofocus': '' } : {})}
                  onClick={() => open(p.id)}
                >
                  {(p.featured || p.highlight) && (
                    <span className="card-tags">
                      {p.featured && <span className="badge">★ Featured</span>}
                      {p.highlight && <span className="highlight-pill">{p.highlight}</span>}
                    </span>
                  )}
                  <span className="card-title">{p.title}</span>
                  <span className="card-text">{p.summary}</span>
                  <Chips items={p.stack} max={4} />
                </button>
              </li>
            ))}
          </ul>
        )
      )}
      {status === 'ok' && detailId && !project && (
        <div className="detail">
          <p>Project not found.</p>
          <button type="button" className="btn" data-focusable onClick={closeDetail}>&lt; All projects</button>
        </div>
      )}
      {status === 'ok' && project && (
        <article className="detail">
          <button type="button" className="btn btn-small detail-back" data-focusable onClick={closeDetail}>&lt; All projects</button>
          <header className="detail-head">
            <h3 className="detail-title">{project.title}</h3>
            {project.featured && <span className="badge">★ Featured</span>}
            {project.highlight && <span className="highlight-pill">{project.highlight}</span>}
          </header>
          <p className="detail-lead">{project.summary}</p>
          {project.description.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}
          <Chips items={project.stack} />
          <div className="btn-row">
            {project.repo_url && <LinkButton href={project.repo_url}>Repo ↗</LinkButton>}
            {project.demo_url && <LinkButton href={project.demo_url}>Live demo ↗</LinkButton>}
          </div>
        </article>
      )}
    </Panel>
  )
}
