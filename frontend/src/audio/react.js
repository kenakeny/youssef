// Contract: docs/contracts/audio.md
import { createContext, createElement, useContext, useEffect, useState } from 'react'

const NOOP = { play: () => false, step: () => 0, muted: true, setMuted() {}, toggleMute() {}, subscribe: () => () => {} }
const SfxContext = createContext(NOOP)

export function SfxProvider({ sfx, children }) {
  return createElement(SfxContext.Provider, { value: sfx ?? NOOP }, children)
}

/** The sfx object (a silent no-op outside a provider, e.g. in tests). */
export const useSfx = () => useContext(SfxContext)

export function useMuted() {
  const sfx = useSfx()
  const [muted, setMuted] = useState(sfx.muted)
  useEffect(() => sfx.subscribe(setMuted), [sfx])
  return muted
}
