import { create } from 'zustand'

export interface ToastAction { label: string; onClick: () => void }
export interface ToastItem { id: number; tone: 'success' | 'error' | 'info' | 'warning'; message: string; title?: string; /** How many times the same message came in a row. */ count: number; action?: ToastAction }
/** How long each kind stays up (an error stays longest: it is the one people need to read). The Toaster runs the timer, so it can pause while the pointer is over a toast. */
export const TOAST_MS: Record<ToastItem['tone'], number> = { success: 3500, info: 5000, warning: 6500, error: 8000 }
/** The most toasts on screen at once; the oldest goes first. */
export const MAX_TOASTS = 4
let next = 1

interface ToastState {
  items: ToastItem[]
  push: (tone: ToastItem['tone'], message: string, title?: string, action?: ToastAction) => void
  dismiss: (id: number) => void
}

export const useToast = create<ToastState>((set, get) => ({
  items: [],
  // The same message again (a double click on a failing button) replaces the toast already up, counts it ("x2") and restarts its timer, instead of stacking a copy.
  push: (tone, message, title, action) => {
    const id = next++
    const same = get().items.find((t) => t.tone === tone && t.message === message)
    const kept = get().items.filter((t) => t !== same).slice(-(MAX_TOASTS - 1))
    set({ items: [...kept, { id, tone, message, title, action, count: (same?.count ?? 0) + 1 }] })
  },
  dismiss: (id) => set({ items: get().items.filter((t) => t.id !== id) }),
}))

export const toast = {
  success: (m: string, title?: string, action?: ToastAction) => useToast.getState().push('success', m, title, action),
  error: (m: string, title?: string, action?: ToastAction) => useToast.getState().push('error', m, title, action),
  info: (m: string, title?: string, action?: ToastAction) => useToast.getState().push('info', m, title, action),
  warning: (m: string, title?: string, action?: ToastAction) => useToast.getState().push('warning', m, title, action),
}
