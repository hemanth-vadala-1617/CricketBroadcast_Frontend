/** Small per-browser preferences (account settings page). Stored locally; nothing is sent to the server. */
const MOTION_KEY = 'pref.reduceMotion'
export const NAV_RESET_EVENT = 'nav-reset'
export const COLLAPSED_KEY = 'nav.collapsed'

export function getReduceMotion(): boolean {
  try { return localStorage.getItem(MOTION_KEY) === '1' } catch { return false }
}
/** Saves the choice and puts/removes `reduce-motion` on <html> (index.css turns the animations off under it). */
export function setReduceMotion(on: boolean): void {
  try { localStorage.setItem(MOTION_KEY, on ? '1' : '0') } catch { /* private window: just not remembered */ }
  applyPrefs()
}
export function applyPrefs(): void {
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('reduce-motion', getReduceMotion())
}
/** Opens every sidebar section again. */
export function resetSidebarSections(): void {
  try { localStorage.removeItem(COLLAPSED_KEY) } catch { /* ignore */ }
  window.dispatchEvent(new Event(NAV_RESET_EVENT))
}
