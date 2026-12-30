import { create } from 'zustand'

export interface ToastItem { id: number; tone: 'success' | 'error' | 'info'; message: string; title?: string }
/** How long each kind stays up (an error stays longest: it is the one people need to read). The Toaster runs the timer, so it can pause while the pointer is over a toast. */
export const TOAST_MS: Record<ToastItem['tone'], number> = { success: 3500, info: 5000, error: 8000 }
let next = 1

interface ToastState {
  items: ToastItem[]
  push: (tone: ToastItem['tone'], message: string, title?: string) => void
  dismiss: (id: number) => void
}

export const useToast = create<ToastState>((set, get) => ({
  items: [],
  // The same message again (a double click on a failing button) replaces the toast already up instead of stacking a copy.
  push: (tone, message, title) => {
    const id = next++
    set({ items: [...get().items.filter((t) => !(t.tone === tone && t.message === message)).slice(-3), { id, tone, message, title }] })
  },
  dismiss: (id) => set({ items: get().items.filter((t) => t.id !== id) }),
}))

export const toast = {
  success: (m: string, title?: string) => useToast.getState().push('success', m, title),
  error: (m: string, title?: string) => useToast.getState().push('error', m, title),
  info: (m: string, title?: string) => useToast.getState().push('info', m, title),
}
