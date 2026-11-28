// Contract: docs/contracts/ui.md
import { getGithubRepos, getProfile } from '../api/client.js'
import { LinkButton } from './bits.jsx'
import { timeAgo } from './format.js'
import Panel from './Panel.jsx'
import { ErrorBox, Loading } from './Status.jsx'
import { useApi } from './useApi.js'

const load = () => Promise.all([getGithubRepos(12), getProfile().catch(() => null)])

export default function GithubPanel({ onClose }) {
  const { status, data, error, retry } = useApi(load)
  const profileUrl = data?.[1]?.links?.find((l) => l.icon === 'github')?.url
  const repos = data?.[0] ?? []
  return (
    <Panel id="github" title="GitHub" onClose={onClose} status={status}>
      {status === 'loading' && <Loading label="Loading repositories" />}
      {status === 'error' && <ErrorBox error={error} onRetry={retry} />}
      {status === 'ok' && (
        <>
          {repos.length === 0 && <p>No public repositories yet.</p>}
          <ul className="grid grid-wide">
            {repos.map((r) => (
              <li key={r.name}>
                <a className="card" data-focusable href={r.url} target="_blank" rel="noopener noreferrer">
                  <span className="card-title">{r.name}</span>
                  <span className="card-text">{r.description || 'No description'}</span>
                  <span className="meta repo-meta">
                    {r.language && <span>● {r.language}</span>}
                    <span>★ {r.stars}</span>
                    <span>{timeAgo(r.pushed_at)}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          {profileUrl && (
            <div className="btn-row">
              <LinkButton href={profileUrl}>View all on GitHub ↗</LinkButton>
            </div>
          )}
        </>
      )}
    </Panel>
  )
}
