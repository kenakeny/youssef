import { useCallback, useEffect, useRef, useState } from 'react'
import PortfolioApp from './portfolio/PortfolioApp.jsx'
import TownApp, { parseHash, toHash } from './TownApp.jsx'

export { parseHash, toHash }

function isTownHash(hash) {
  return /^#\/?town(\/|$)/i.test(hash)
}

export default function App() {
  const [townMode, setTownMode] = useState(() => isTownHash(window.location.hash))
  const [portalState, setPortalState] = useState('idle') // 'idle' | 'covering' | 'revealing'
  const timersRef = useRef([])

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout)
    timersRef.current = []
  }

  useEffect(() => () => clearTimers(), [])

  useEffect(() => {
    const onHash = () => setTownMode(isTownHash(window.location.hash))
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const transitionTo = useCallback((nextTown) => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    const apply = () => {
      setTownMode(nextTown)
      if (nextTown) {
        if (!isTownHash(window.location.hash)) window.history.pushState(null, '', '#town')
      } else {
        window.history.replaceState(null, '', window.location.pathname + window.location.search)
      }
    }
    if (reduced) {
      apply()
      return
    }
    clearTimers()
    setPortalState('covering')
    timersRef.current.push(setTimeout(() => {
      apply()
      setPortalState('revealing')
    }, 320))
    timersRef.current.push(setTimeout(() => {
      setPortalState('idle')
    }, 680))
  }, [])

  const enterTown = useCallback(() => transitionTo(true), [transitionTo])
  const exitTown = useCallback(() => transitionTo(false), [transitionTo])

  return (
    <>
      {townMode ? <TownApp onExitTown={exitTown} /> : <PortfolioApp onEnterTown={enterTown} />}
      {portalState !== 'idle' && (
        <div
          className={`pf-portal-veil is-${portalState}`}
          aria-hidden="true"
        />
      )}
    </>
  )
}
