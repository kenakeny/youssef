import { useCallback, useEffect, useState } from 'react'
import PortfolioApp from './portfolio/PortfolioApp.jsx'
import TownApp, { parseHash, toHash } from './TownApp.jsx'

export { parseHash, toHash }

function isTownHash(hash) {
  return /^#\/?town(\/|$)/i.test(hash)
}

export default function App() {
  const [townMode, setTownMode] = useState(() => isTownHash(window.location.hash))

  useEffect(() => {
    const onHash = () => setTownMode(isTownHash(window.location.hash))
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const enterTown = useCallback(() => {
    setTownMode(true)
    if (!isTownHash(window.location.hash)) {
      window.history.pushState(null, '', '#town')
    }
  }, [])

  const exitTown = useCallback(() => {
    setTownMode(false)
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
  }, [])

  if (townMode) {
    return <TownApp onExitTown={exitTown} />
  }
  return <PortfolioApp onEnterTown={enterTown} />
}
