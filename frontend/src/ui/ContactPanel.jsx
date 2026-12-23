// Contract: docs/contracts/ui.md
import { useEffect, useRef, useState } from 'react'
import { getProfile } from '../api/client.js'
import { LinkButton } from './bits.jsx'
import Panel from './Panel.jsx'
import { ErrorBox, Loading } from './Status.jsx'
import { useApi } from './useApi.js'

const hostOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return '' } }
const isMail = (l) => /^mailto:/i.test(l.url ?? '')
const isGithub = (l) => l.icon === 'github' || hostOf(l.url) === 'github.com'
const isLinkedin = (l) => l.icon === 'linkedin' || hostOf(l.url).endsWith('linkedin.com')

/** "https://github.com/kenakeny" -> "@kenakeny" */
export function githubHandle(url) {
  try {
    const seg = new URL(url).pathname.split('/').filter(Boolean)[0]
    return seg ? `@${seg}` : ''
  } catch { return '' }
}

/** "https://www.linkedin.com/in/youssef-abdelazim-70a251296/" -> "in/youssef-abdelazim-70a251296" */
function linkedinHandle(url) {
  try {
    const parts = new URL(url).pathname.split('/').filter(Boolean)
    return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : parts[0] || ''
  } catch { return '' }
}

function emailOf(data) {
  if (data.email) return data.email
  const m = (data.links ?? []).find(isMail)
  return m ? m.url.replace(/^mailto:/i, '').split('?')[0] : ''
}

function Row({ icon, label, children, actions }) {
  return (
    <div className="card-row">
      <span className="card-icon" aria-hidden="true">{icon}</span>
      <div className="card-main">
        <p className="card-label">{label}</p>
        {children}
      </div>
      <div className="card-actions">{actions}</div>
    </div>
  )
}

function ContactCard({ data }) {
  const [copied, setCopied] = useState(false)
  const addrRef = useRef(null)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  const email = emailOf(data)
  const links = data.links ?? []
  const github = links.find(isGithub)
  const linkedin = links.find(isLinkedin)
  const others = links.filter((l) => !isMail(l) && l !== github && l !== linkedin)

  function selectAddress() {
    const el = addrRef.current
    if (!el) return
    const range = document.createRange()
    range.selectNodeContents(el)
    const sel = window.getSelection()
    sel.removeAllRanges()
    sel.addRange(range)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(email)
      clearTimeout(timer.current)
      setCopied(true)
      timer.current = setTimeout(() => setCopied(false), 1500)
    } catch {
      selectAddress()
    }
  }

  return (
    <div className="postcard">
      <div className="postcard-stamp" aria-hidden="true">✉</div>
      <p className="postcard-head">Get in touch</p>
      {email && (
        <Row icon="✉" label="Email" actions={
          <>
            <button type="button" className="btn btn-small" data-focusable onClick={copy}>Copy</button>
            <a className="btn btn-small btn-primary" data-focusable href={`mailto:${email}`}>Send email</a>
          </>
        }>
          <p className="card-value" ref={addrRef}>{email}</p>
        </Row>
      )}
      {github && (
        <Row icon="</>" label="GitHub" actions={<LinkButton className="btn btn-small" href={github.url}>Open profile</LinkButton>}>
          <p className="card-value">{githubHandle(github.url) || github.label}</p>
        </Row>
      )}
      {linkedin && (
        <Row icon="in" label="LinkedIn" actions={<LinkButton className="btn btn-small" href={linkedin.url}>Open profile</LinkButton>}>
          <p className="card-value">{linkedinHandle(linkedin.url) || linkedin.label}</p>
        </Row>
      )}
      {others.map((l) => (
        <Row key={l.url} icon="↗" label={l.label} actions={<LinkButton className="btn btn-small" href={l.url}>Open</LinkButton>}>
          <p className="card-value">{hostOf(l.url) || l.url}</p>
        </Row>
      ))}
      {copied && <div className="toast" role="status">Copied!</div>}
    </div>
  )
}

export default function ContactPanel({ onClose }) {
  const { status, data, error, retry } = useApi(getProfile)
  return (
    <Panel id="contact" title="Contact" onClose={onClose} status={status}>
      {status === 'loading' && <Loading label="Loading contact details" />}
      {status === 'error' && <ErrorBox error={error} onRetry={retry} />}
      {status === 'ok' && <ContactCard data={data} />}
    </Panel>
  )
}
