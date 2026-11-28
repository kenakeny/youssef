// Contract: docs/contracts/ui.md
import { useCallback, useEffect, useState } from 'react'

/** Runs `fn()` on mount / when deps change. -> { status: 'loading'|'ok'|'error', data, error, retry } */
export function useApi(fn, deps = []) {
  const [state, setState] = useState({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let ignore = false
    setState({ status: 'loading' })
    Promise.resolve()
      .then(fn)
      .then(
        (data) => { if (!ignore) setState({ status: 'ok', data }) },
        (error) => { if (!ignore) setState({ status: 'error', error }) },
      )
    return () => { ignore = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, ...deps])
  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  return { ...state, retry }
}
