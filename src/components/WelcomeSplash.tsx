import { useEffect } from 'react'
import { initials } from '../lib/utils'
import { useWelcome } from '../store/useWelcome'

/** Total time on screen. The split-open reveal starts at 2.1 s; with Reduce motion there is no animation, only a short greeting. */
export const WELCOME_MS = 2900
export const WELCOME_REDUCED_MS = 1100
const BACKDROP = 'radial-gradient(1200px 600px at 20% 0%, #1a2f6b 0%, #0c1838 55%, #081028 100%)'

/** Full-screen welcome after sign-in: a gold ring draws round the person's initials, their name settles in, then the screen splits open on the home page. Click or press a key to skip. */
export function WelcomeSplash() {
  const name = useWelcome((s) => s.name)
  const hide = useWelcome((s) => s.hide)

  useEffect(() => {
    if (!name) return
    const reduced = document.documentElement.classList.contains('reduce-motion') || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const timer = window.setTimeout(hide, reduced ? WELCOME_REDUCED_MS : WELCOME_MS)
    window.addEventListener('keydown', hide)
    return () => { window.clearTimeout(timer); window.removeEventListener('keydown', hide) }
  }, [name, hide])

  if (!name) return null
  return (
    <div data-testid="welcome-splash" role="status" aria-live="polite" onClick={hide} className="fixed inset-0 z-[100] cursor-pointer overflow-hidden">
      <span className="sr-only">Welcome back, {name}</span>
      <div className="welcome-top absolute inset-x-0 top-0 h-1/2" style={{ background: BACKDROP, backgroundSize: '100% 200%', backgroundPosition: 'top' }} />
      <div className="welcome-bottom absolute inset-x-0 bottom-0 h-1/2" style={{ background: BACKDROP, backgroundSize: '100% 200%', backgroundPosition: 'bottom' }} />
      <div aria-hidden className="welcome-mid absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 text-center">
        <svg width="132" height="132" viewBox="0 0 132 132" fill="none">
          <circle cx="66" cy="66" r="56" stroke="#1e2a55" strokeWidth="5" />
          <circle cx="66" cy="66" r="56" stroke="#f5c542" strokeWidth="5" strokeLinecap="round" className="welcome-ring" transform="rotate(-90 66 66)" />
          <text x="66" y="79" textAnchor="middle" className="font-display" fontWeight="700" fontSize="38" fill="#fff">{initials(name)}</text>
        </svg>
        <div className="text-[13px] font-semibold tracking-[.3em] text-[#f5c542]">WELCOME BACK</div>
        <div className="welcome-name font-display text-5xl font-bold uppercase leading-tight text-white sm:text-6xl">{name}</div>
        <div className="h-1 w-56 overflow-hidden rounded-full bg-[#1e2a55]"><div className="welcome-load h-full bg-[#f5c542]" /></div>
        <div className="text-sm text-slate-300">Getting your matches ready</div>
      </div>
    </div>
  )
}
