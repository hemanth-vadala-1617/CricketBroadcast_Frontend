import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { CalendarDays, Globe, LayoutDashboard, LogOut, MapPin, Menu, Palette, Radio, ScrollText, Search, Trophy, Users, UserSquare, X } from 'lucide-react'
import { ADMIN, useAuthStore } from '../store/useAuthStore'
import ThemeToggle from '../components/ThemeToggle'
import { cn, initials } from '../lib/utils'
import { CommandPalette, type PaletteLink } from './CommandPalette'
import { shortcutLabel } from './shortcut'

function useLinks(): PaletteLink[] {
  const isAdmin = useAuthStore((s) => s.hasRole(...ADMIN))
  return [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/admin/matches', label: 'Matches', icon: CalendarDays },
    { to: '/admin/tournaments', label: 'Tournaments', icon: Trophy },
    { to: '/admin/teams', label: 'Teams', icon: Users },
    { to: '/admin/players', label: 'Players', icon: UserSquare },
    { to: '/admin/venues', label: 'Venues', icon: MapPin },
    ...(isAdmin ? [{ to: '/admin/rules', label: 'Match rules', icon: ScrollText }, { to: '/admin/themes', label: 'Overlay themes', icon: Palette }] : []),
  ]
}

/** One icon of the slim rail. The page name is its accessible name, and shows as a tooltip on hover / keyboard focus. */
function RailLink({ link }: { link: PaletteLink }) {
  return (
    <NavLink to={link.to} end={link.to === '/admin'} aria-label={link.label}
      className={({ isActive }) => cn('group relative grid size-11 place-items-center rounded-2xl transition focus-visible:outline-2 focus-visible:outline-slate-900',
        isActive ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:bg-white hover:text-slate-900')}>
      <link.icon className="size-5" />
      <span role="tooltip" className="pointer-events-none absolute left-full z-50 ml-3 hidden whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white shadow-lg group-hover:block group-focus-visible:block dark:bg-slate-100 dark:text-slate-900">
        {link.label}
      </span>
    </NavLink>
  )
}

/** Signed-in user: avatar at the bottom of the rail; opens a small card with the e-mail, roles and Sign out. */
function Account({ onSignOut }: { onSignOut: () => void }) {
  const user = useAuthStore((s) => s.user)
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  // closes on a click anywhere else, and on Escape
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label="Account" aria-expanded={open}
        className="grid size-10 place-items-center rounded-full bg-slate-900 text-xs font-bold text-white ring-4 ring-white dark:bg-slate-100 dark:text-slate-900 dark:ring-[#0c1220]">
        {initials(user?.email?.split('@')[0]?.replace(/[._-]/g, ' ') ?? '?')}
      </button>
      {open && (
        <div className="ui-menu absolute bottom-0 left-full z-50 ml-3 w-64 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
          <div className="truncate text-sm font-semibold text-slate-900">{user?.email}</div>
          <div className="mt-0.5 text-xs text-slate-500">{user?.roles.join(', ')}</div>
          <div className="mt-3"><ThemeToggle variant="segmented" className="w-full justify-between" /></div>
          <button type="button" onClick={onSignOut} className="mt-3 flex w-full items-center gap-2 rounded-xl px-2 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">
            <LogOut className="size-4" aria-hidden />Sign out
          </button>
        </div>
      )}
    </div>
  )
}

/** Phone drawer: the same pages with their names, the theme switch and the signed-in box. */
function DrawerBody({ links, onSignOut }: { links: PaletteLink[]; onSignOut: () => void }) {
  const user = useAuthStore((s) => s.user)
  return (
    <>
      <nav aria-label="Main" className="flex flex-1 flex-col gap-1 overflow-y-auto">
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.to === '/admin'}
            className={({ isActive }) => cn('flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold transition', isActive ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900' : 'text-slate-600 hover:bg-slate-100')}>
            <l.icon className="size-4" /><span>{l.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="mt-4"><ThemeToggle variant="segmented" className="w-full justify-between" /></div>
      <div className="mt-3 rounded-2xl bg-slate-50 p-3 text-xs text-slate-500">
        <div className="truncate font-semibold text-slate-800">{user?.email}</div>
        <div className="mt-0.5">{user?.roles.join(', ')}</div>
        <button type="button" onClick={onSignOut} className="mt-3 flex items-center gap-2 font-semibold text-slate-900">
          <LogOut className="size-3.5" aria-hidden />Sign out
        </button>
      </div>
    </>
  )
}

const Logo = ({ className }: { className?: string }) => (
  <span className={cn('grid size-11 place-items-center rounded-2xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900', className)}><Radio className="size-5" aria-hidden /></span>
)

/**
 * Admin layout: a slim icon rail on the left and the page in one big rounded frame (the light, airy admin look; see "admin look" in
 * index.css). On a phone: a top bar with a menu button and a drawer. Ctrl+K (⌘K on a Mac) opens the search from anywhere in the admin app.
 */
export default function AppShell() {
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()
  const location = useLocation()
  const links = useLinks()
  const [menuOpen, setMenuOpen] = useState(false)
  const [searching, setSearching] = useState(false)
  const signOut = () => { logout(); navigate('/login') }
  const section = links.filter((l) => l.to === '/admin' ? location.pathname === '/admin' : location.pathname.startsWith(l.to)).at(-1)?.label ?? 'Admin'

  // the drawer closes when you pick a page, and on Escape
  useEffect(() => { setMenuOpen(false) }, [location.pathname])
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])
  // Ctrl+K / ⌘K: the browser would otherwise put the cursor in its own address bar
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearching((s) => !s) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const searchPill = (
    <button type="button" onClick={() => setSearching(true)} aria-label="Search pages and matches"
      className="flex min-w-0 items-center gap-2 rounded-full border border-slate-200 bg-white py-2 pl-3 pr-2 text-sm text-slate-500 shadow-sm transition hover:border-slate-300 sm:w-72">
      <Search className="size-4 shrink-0" aria-hidden />
      <span className="hidden flex-1 truncate text-left sm:block">Search matches, teams, pages…</span>
      <kbd className="hidden rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-semibold text-slate-500 sm:block">{shortcutLabel()}</kbd>
    </button>
  )

  return (
    <div className="flex h-full flex-col md:flex-row md:gap-3 md:p-3">
      {/* phone / small tablet: a top bar with a menu button */}
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 py-2.5 md:hidden">
        <Link to="/admin" className="flex items-center gap-2"><Logo className="size-9 rounded-xl" /><span className="text-base font-semibold text-slate-900">Cricket Stream</span></Link>
        <div className="flex items-center gap-2">
          {searchPill}
          <button type="button" aria-label="Open menu" aria-expanded={menuOpen} aria-controls="mobile-menu" onClick={() => setMenuOpen(true)}
            className="rounded-xl p-2 text-slate-700 hover:bg-slate-100"><Menu className="size-6" aria-hidden /></button>
        </div>
      </header>
      {menuOpen && (
        <div className="fixed inset-0 z-50 md:hidden" data-testid="mobile-menu">
          <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="absolute inset-0 bg-slate-900/40" />
          <aside id="mobile-menu" role="dialog" aria-label="Menu" className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col rounded-r-3xl bg-white p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <span className="flex items-center gap-2"><Logo className="size-9 rounded-xl" /><span className="font-semibold text-slate-900">Cricket Stream</span></span>
              <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"><X className="size-5" aria-hidden /></button>
            </div>
            <DrawerBody links={links} onSignOut={signOut} />
          </aside>
        </div>
      )}

      {/* tablet / laptop: the slim icon rail */}
      <aside aria-label="Main" className="hidden w-14 shrink-0 flex-col items-center gap-2 py-2 md:flex">
        <Link to="/admin" aria-label="Cricket Stream home"><Logo /></Link>
        <nav aria-label="Pages" className="mt-4 flex flex-1 flex-col items-center gap-1.5">
          {links.map((l) => <RailLink key={l.to} link={l} />)}
        </nav>
        <a href="/" target="_blank" rel="noreferrer" aria-label="Public page" title="Public page"
          className="grid size-11 place-items-center rounded-2xl text-slate-500 transition hover:bg-white hover:text-slate-900"><Globe className="size-5" aria-hidden /></a>
        <Account onSignOut={signOut} />
      </aside>

      {/* the page, in one big rounded frame */}
      <main className="admin-frame min-h-0 min-w-0 flex-1 overflow-y-auto bg-white md:rounded-[28px] md:border md:border-slate-200 md:shadow-sm">
        <div className="hidden items-center justify-between gap-4 px-6 pt-5 md:flex lg:px-10 lg:pt-7">
          <p className="text-sm text-slate-500">Cricket Stream <span className="text-slate-300">/</span> <span className="font-medium text-slate-700">{section}</span></p>
          {searchPill}
        </div>
        <div className="mx-auto max-w-[1400px] px-3 pb-10 pt-4 sm:px-6 lg:px-10 lg:pt-6">
          <Outlet />
        </div>
      </main>
      {searching && <CommandPalette links={links} onClose={() => setSearching(false)} />}
    </div>
  )
}
