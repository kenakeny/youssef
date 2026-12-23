// Contract: docs/contracts/ui.md
import { useState } from 'react'
import { getSkills } from '../api/client.js'
import { Chips } from './bits.jsx'
import Panel from './Panel.jsx'
import { ErrorBox, Loading } from './Status.jsx'
import { useApi } from './useApi.js'

const TABS = [{ id: 'stack', label: 'Stack' }, { id: 'learning', label: 'Learning' }]

export default function SkillsPanel({ onClose }) {
  const { status, data, error, retry } = useApi(getSkills)
  const [tab, setTab] = useState('stack')
  return (
    <Panel id="skills" title="Skills" tabs={TABS} tab={tab} onTab={setTab} onClose={onClose}
      status={status} focusTabFirst>
      {status === 'loading' && <Loading label="Loading skills" />}
      {status === 'error' && <ErrorBox error={error} onRetry={retry} />}
      {status === 'ok' && tab === 'stack' && (
        <div className="skill-groups">
          {data.stack.map((g) => (
            <section key={g.category} className="skill-group">
              <h3 className="sub">{g.category}</h3>
              <Chips items={g.items} />
            </section>
          ))}
        </div>
      )}
      {status === 'ok' && tab === 'learning' && (
        <div className="skill-groups">
          {data.learning.map((g) => (
            <section key={g.area} className="skill-group">
              <h3 className="sub">{g.area}</h3>
              <ul className="highlights">
                {g.topics.map((t, i) => <li key={i}>{t}</li>)}
              </ul>
            </section>
          ))}
        </div>
      )}
    </Panel>
  )
}
