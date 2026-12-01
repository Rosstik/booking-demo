import { create } from 'zustand'
import type { Lang } from './i18n'

export type TrackedEvent = { event: string; ts: string } & Record<string, unknown>

declare global {
  interface Window {
    dataLayer?: unknown[]
  }
}

type UiState = {
  lang: Lang
  events: TrackedEvent[]
  setLang: (l: Lang) => void
  track: (event: string, payload?: Record<string, unknown>) => void
}

export const useUi = create<UiState>((set) => ({
  lang: 'de',
  events: [],
  setLang: (lang) => set({ lang }),
  track: (event, payload = {}) => {
    const e: TrackedEvent = { event, ...payload, ts: new Date().toISOString().slice(11, 19) }
    window.dataLayer = window.dataLayer ?? []
    window.dataLayer.push(e)
    set((s) => ({ events: [...s.events, e].slice(-8) }))
  },
}))
