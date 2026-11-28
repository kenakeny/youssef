// Contract: docs/contracts/ui.md
import { useState } from 'react'
import { getExperience } from '../api/client.js'
import { Chips } from './bits.jsx'
import { formatEducationEnd, formatRange } from './format.js'
import Panel from './Panel.jsx'
import { ErrorBox, Loading } from './Status.jsx'
import { useApi } from './useApi.js'

const TABS = [{ id: 'work', label: 'Work' }, { id: 'education', label: 'Education' }]

export default function ExperiencePanel({ onClose, onOpenSection }) {
  const { status, data, error, retry } = useApi(getExperience)
  const [tab, setTab] = useState('work')
  return (
    <Panel id="experience" title="Experience" tabs={TABS} tab={tab} onTab={setTab} onClose={onClose}
      status={status} focusTabFirst>
      {status === 'loading' && <Loading label="Loading experience" />}
      {status === 'error' && <ErrorBox error={error} onRetry={retry} />}
      {status === 'ok' && tab === 'work' && (
        <ol className="timeline">
          {data.jobs.map((job) => (
            <li key={job.id} className="job">
              <h3 className="job-role">{job.role} <span className="at">@ {job.company}</span></h3>
              <p className="meta">
                {formatRange(job.start, job.end)}{job.location ? ` · ${job.location}` : ''}
              </p>
              {job.highlights?.length > 0 && (
                <ul className="highlights">{job.highlights.map((h, i) => <li key={i}>{h}</li>)}</ul>
              )}
              <Chips items={job.stack} />
              {job.project_id && (
                <button type="button" className="btn" data-focusable
                  onClick={() => onOpenSection('projects', { projectId: job.project_id })}>
                  View project ▸
                </button>
              )}
            </li>
          ))}
        </ol>
      )}
      {status === 'ok' && tab === 'education' && (
        <ul className="edu-list">
          {data.education.map((e) => (
            <li key={`${e.school}-${e.degree}`} className="edu">
              <h3 className="job-role">{e.school}</h3>
              <p>{e.degree}</p>
              <p className="meta">
                {formatEducationEnd(e.end, e.expected)}{e.location ? ` · ${e.location}` : ''}
              </p>
              {(e.gpa || e.rank) && (
                <p className="meta">
                  {e.gpa && <>GPA {e.gpa}</>}{e.gpa && e.rank && ' · '}{e.rank && <>Rank {e.rank}</>}
                </p>
              )}
              {e.coursework?.length > 0 && <><h4 className="sub">Coursework</h4><Chips items={e.coursework} /></>}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
