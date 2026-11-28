// Contract: docs/contracts/input.md
import React, { createContext, useContext, useEffect, useRef, useSyncExternalStore } from 'react'

const h = React.createElement
const InputContext = createContext(null)

/** <InputProvider input={input}>…</InputProvider> */
export function InputProvider({ input, children }) {
  return h(InputContext.Provider, { value: input }, children)
}

/** useInput() */
export function useInput() {
  const input = useContext(InputContext)
  if (!input) throw new Error('useInput must be used inside <InputProvider>')
  return input
}

/** useInputAction(action, fn, deps, { enabled = true }) */
export function useInputAction(action, fn, deps = [], { enabled = true } = {}) {
  const input = useInput()
  const fnRef = useRef(fn)
  fnRef.current = fn
  useEffect(
    () => (enabled ? input.on(action, (e) => fnRef.current(e)) : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [input, action, enabled, ...deps],
  )
}

/** useActiveDevice() */
export function useActiveDevice() {
  const input = useInput()
  return useSyncExternalStore(
    (cb) => input.onDeviceChange(cb),
    () => input.activeDevice,
  )
}
