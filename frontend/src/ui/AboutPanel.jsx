// Contract: docs/contracts/ui.md
import { getProfile } from '../api/client.js'
import { LinkButton } from './bits.jsx'
import Panel from './Panel.jsx'
import { ErrorBox, Loading } from './Status.jsx'
import { useApi } from './useApi.js'

const ICONS = { github: '</>', linkedin: 'in', mail: '✉' }

export default function AboutPanel({ onClose }) {
  const { status, data, error, retry } = useApi(getProfile)
  const paragraphs = status === 'ok' ? (data.about ?? '').split(/\n\s*\n|\n/).map((s) => s.trim()).filter(Boolean) : []
  return (
    <Panel id="about" title="About" onClose={onClose} status={status}>
      {status === 'loading' && <Loading label="Loading profile" />}
      {status === 'error' && <ErrorBox error={error} onRetry={retry} />}
      {status === 'ok' && (
        <div className="about">
          <h3 className="about-name">{data.name}</h3>
          <p className="about-title">{data.title}</p>
          {data.tagline && <p className="about-tagline">“{data.tagline}”</p>}
          {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
          {data.location && <p className="about-loc">📍 {data.location}</p>}
          <div className="btn-row">
            {(data.links ?? []).map((l) => (
              <LinkButton key={l.url} href={l.url}>
                <span aria-hidden="true">{ICONS[l.icon] ?? '↗'}</span> {l.label}
              </LinkButton>
            ))}
          </div>
        </div>
      )}
    </Panel>
  )
}
