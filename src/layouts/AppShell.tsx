import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { CalendarDays, ChevronDown, ChevronUp, Settings, LayoutDashboard, LogOut, MapPin, Menu, Palette, Radio, ScrollText, Search, Trophy, Users, UserSquare, X } from 'lucide-react'
import { ADMIN, useAuthStore } from '../store/useAuthStore'
import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import { useMatches } from '../hooks/queries'
import type { MatchState } from '../lib/types'
import { BRANDING } from '../lib/branding'
import { COLLAPSED_KEY, NAV_RESET_EVENT } from '../lib/prefs'
import ThemeToggle from '../components/ThemeToggle'
import { cn, initials } from '../lib/utils'
import { CommandPalette, type PaletteLink } from './CommandPalette'
import { shortcutLabel } from './shortcut'

interface NavGroup { title: string; links: PaletteLink[] }

/** The admin pages, in labelled sections (MAIN, MATCHDAY, MASTER, SETTINGS). Settings only for admins. */
function useGroups(): NavGroup[] {
  const isAdmin = useAuthStore((s) => s.hasRole(...ADMIN))
  return [
    { title: 'Main', links: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard }] },
    { title: 'Matchday', links: [{ to: '/admin/matches', label: 'Matches', icon: CalendarDays }, { to: '/admin/tournaments', label: 'Tournaments', icon: Trophy }] },
    { title: 'Master', links: [{ to: '/admin/teams', label: 'Teams', icon: Users }, { to: '/admin/players', label: 'Players', icon: UserSquare }, { to: '/admin/venues', label: 'Venues', icon: MapPin }] },
    ...(isAdmin ? [{ title: 'Settings', links: [{ to: '/admin/rules', label: 'Match rules', icon: ScrollText }, { to: '/admin/themes', label: 'Overlay themes', icon: Palette }] }] : []),
  ]
}

function loadCollapsed(): string[] {
  try { const v: unknown = JSON.parse(localStorage.getItem(COLLAPSED_KEY) ?? '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [] } catch { return [] }
}

/** One page in the sidebar (navy, gold accents): the page you are on is a gold pill; Matches carries a red LIVE count. */
function SideLink({ link, live }: { link: PaletteLink; live: number }) {
  return (
    <NavLink to={link.to} end={link.to === '/admin'}
      className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-3 py-2 text-[15px] transition focus-visible:outline-2 focus-visible:outline-[#f5c542]',
        isActive ? 'bg-[#f5c542] font-bold text-[#0c1838] shadow-lg shadow-black/30' : 'font-medium text-slate-300 hover:bg-white/10 hover:text-white')}>
      {({ isActive }) => (
        <>
          <link.icon className={cn('size-[18px] shrink-0', isActive ? 'text-[#0c1838]' : 'text-[#f5c542]/80')} aria-hidden />
          <span className="flex-1 truncate">{link.label}</span>
          {link.to === '/admin/matches' && live > 0 && (
            <span aria-hidden title={`${live} live`} className="flex items-center gap-1.5 rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-red-400"><span className="size-1.5 rounded-full bg-red-500" />{live} LIVE</span>
          )}
        </>
      )}
    </NavLink>
  )
}

/** The sidebar's pages: a small gold section label with a chevron that folds the section away (remembered on this browser). */
function SideNav({ groups }: { groups: NavGroup[] }) {
  const [collapsed, setCollapsed] = useState<string[]>(loadCollapsed)
  const live = (useMatches().data ?? []).filter((m) => m.status === 'Live').length
  useEffect(() => {
    const reset = () => setCollapsed([])
    window.addEventListener(NAV_RESET_EVENT, reset)
    return () => window.removeEventListener(NAV_RESET_EVENT, reset)
  }, [])
  const toggle = (title: string) => setCollapsed((c) => {
    const next = c.includes(title) ? c.filter((t) => t !== title) : [...c, title]
    try { localStorage.setItem(COLLAPSED_KEY, JSON.stringify(next)) } catch { /* private window: just not remembered */ }
    return next
  })
  return (
    <nav aria-label="Pages" className="thin-scroll thin-scroll-dark -mr-1 flex flex-1 flex-col gap-4 overflow-y-auto pr-1">
      {groups.map((g) => {
        const id = `nav-${g.title.toLowerCase()}`
        const open = !collapsed.includes(g.title)
        return (
          <div key={g.title}>
            <button type="button" onClick={() => toggle(g.title)} aria-expanded={open} aria-controls={id}
              className="flex w-full items-center justify-between px-3 pb-1.5 text-xs font-bold uppercase tracking-[.2em] text-[#f5c542]/70 hover:text-[#f5c542]">
              {g.title}<ChevronDown className={cn('size-4 transition', open ? '' : '-rotate-90')} aria-hidden />
            </button>
            <div className="fold" data-open={open} aria-hidden={!open} inert={!open}><div id={id} className="flex flex-col gap-1">{g.links.map((l) => <SideLink key={l.to} link={l} live={live} />)}</div></div>
          </div>
        )
      })}
    </nav>
  )
}

/** The match that is on air right now (first live one): its score, and a button straight to its scorer console. Nothing when no match is live. */
function OnAir() {
  const live = (useMatches().data ?? []).filter((m) => m.status === 'Live')
  const m = live[0]
  const state = useQuery({ queryKey: ['matches', 'state', m?.id], queryFn: () => api.get<MatchState>(`/api/matches/${m!.id}/state`), enabled: !!m, refetchInterval: 15000 }).data
  if (!m) return null
  const inn = state?.innings
  const day = state?.testClock ? ` · Day ${state.testClock.day}` : ''
  return (
    <div className="shrink-0 rounded-2xl border border-white/10 bg-white/5 p-3.5" data-testid="on-air">
      <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[.2em]">
        <span className="flex items-center gap-2 text-red-400"><span className="size-2 animate-pulse rounded-full bg-red-500" aria-hidden />On air</span>
        <span className="truncate font-medium normal-case tracking-normal text-slate-400">{(m.seriesLabel ?? state?.series?.matchLabel ?? m.matchFormat)}{day}</span>
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        {inn
          ? <><span className="font-[Oswald,sans-serif] text-xl font-semibold tracking-wide text-white">{inn.battingTeam.shortName} {inn.runs}/{inn.wickets}</span><span className="text-xs text-slate-400">{inn.overs}</span></>
          : <span className="font-[Oswald,sans-serif] text-xl font-semibold tracking-wide text-white">{m.homeShortName} v {m.awayShortName}</span>}
      </div>
      <Link to={`/scorer/${m.id}`} className="mt-3 block rounded-full bg-[#f5c542] px-3 py-1.5 text-center text-xs font-bold text-[#0c1838] transition hover:bg-[#ffd75e]">Open console</Link>
    </div>
  )
}

/** Signed-in user at the foot of the sidebar: the whole row opens a menu (account settings, theme, sign out). */
function Account({ onSignOut }: { onSignOut: () => void }) {
  const user = useAuthStore((s) => s.user)
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  // closes on a click anywhere else, on Escape, and when you pick a page
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])
  return (
    <div ref={box} className="relative min-w-0 flex-1">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label="Account" aria-expanded={open} aria-haspopup="menu"
        className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-white/10">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#f5c542] text-xs font-bold text-[#0c1838] ring-2 ring-white/20">
          {initials(user?.email?.split('@')[0]?.replace(/[._-]/g, ' ') ?? '?')}
        </span>
        <UserLine />
        <ChevronUp className={cn('ml-auto size-4 shrink-0 text-slate-400 transition', open ? '' : 'rotate-180')} aria-hidden />
      </button>
      {open && (
        <div role="menu" aria-label="Account" className="fx-lift absolute bottom-full left-0 right-0 z-50 mb-2 rounded-2xl border border-white/10 bg-[#101d45] p-2 shadow-2xl">
          <Link role="menuitem" to="/admin/account" onClick={() => setOpen(false)}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-white hover:bg-white/10">
            <Settings className="size-4 text-[#f5c542]" aria-hidden />Account settings
          </Link>
          <div className="px-3 pb-2 pt-1">
            <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[.15em] text-slate-400">Theme</div>
            <ThemeToggle variant="segmented" onDark className="w-full justify-between" />
          </div>
          <div className="my-1 h-px bg-white/10" />
          <button type="button" role="menuitem" onClick={onSignOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-white hover:bg-white/10">
            <LogOut className="size-4 text-red-300" aria-hidden />Sign out
          </button>
        </div>
      )}
    </div>
  )
}

/** The signed-in e-mail and roles, next to the avatar at the foot of the sidebar. */
function UserLine() {
  const user = useAuthStore((s) => s.user)
  return (
    <div className="min-w-0 text-xs">
      <div className="truncate font-semibold text-white">{user?.email}</div>
      <div className="truncate text-slate-400">{user?.roles.join(', ')}</div>
    </div>
  )
}

/** Phone drawer: the same pages with their names, the theme switch and the signed-in box. */
function DrawerBody({ groups, onSignOut }: { groups: NavGroup[]; onSignOut: () => void }) {
  const user = useAuthStore((s) => s.user)
  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col"><SideNav groups={groups} /></div>
      <div className="mt-3"><OnAir /></div>
      <div className="mt-3 rounded-2xl bg-white/5 p-3 text-xs text-slate-400">
        <div className="truncate font-semibold text-white">{user?.email}</div>
        <div className="mt-0.5">{user?.roles.join(', ')}</div>
        <button type="button" onClick={onSignOut} className="mt-3 flex items-center gap-2 font-semibold text-[#f5c542]">
          <LogOut className="size-3.5" aria-hidden />Sign out
        </button>
      </div>
    </>
  )
}

/** The channel lockup: round Pavilion One logo, CRICKET STREAM over PAVILION ONE. */
const Lockup = () => (
  <span className="flex items-center gap-3">
    <img src={BRANDING.logoUrl} alt="" className="size-11 rounded-full object-cover ring-2 ring-[#f5c542]" />
    <span className="flex flex-col leading-none">
      <span className="font-[Oswald,sans-serif] text-xl font-semibold tracking-wider text-white">CRICKET STREAM</span>
      <span className="mt-1 text-[10px] font-semibold tracking-[.3em] text-[#f5c542]">{BRANDING.channelName.toUpperCase()}</span>
    </span>
  </span>
)

const Logo = ({ className }: { className?: string }) => (
  <span className={cn('grid size-11 place-items-center rounded-2xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900', className)}><Radio className="size-5" aria-hidden /></span>
)

/**
 * Admin layout: a sidebar on the left (pages in labelled, foldable sections) and the page in one big rounded frame (the light, airy admin look; see "admin look" in
 * index.css). On a phone: a top bar with a menu button and a drawer. Ctrl+K (⌘K on a Mac) opens the search from anywhere in the admin app.
 */
export default function AppShell() {
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()
  const location = useLocation()
  const groups = useGroups()
  const links = groups.flatMap((g) => g.links)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searching, setSearching] = useState(false)
  const signOut = () => { logout(); navigate('/login') }
  const section = links.filter((l) => l.to === '/admin' ? location.pathname === '/admin' : location.pathname.startsWith(l.to)).at(-1)?.label ?? (location.pathname.startsWith('/admin/account') ? 'Account settings' : 'Admin')

  // the tab title names the page (WCAG 2.4.2)
  useEffect(() => { document.title = `${section} · Cricket Stream` }, [section])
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
    <div className="flex h-full flex-col md:flex-row">
      <a href="#main-content" className="skip-link">Skip to main content</a>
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
          <aside id="mobile-menu" role="dialog" aria-label="Menu" className="sidebar-navy absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col rounded-r-3xl p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <Lockup />
              <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="rounded-xl p-2 text-slate-400 hover:bg-white/10"><X className="size-5" aria-hidden /></button>
            </div>
            <DrawerBody groups={groups} onSignOut={signOut} />
          </aside>
        </div>
      )}

      {/* tablet / laptop: the sidebar, pages in labelled sections */}
      <aside aria-label="Main" className="sidebar-navy hidden h-full w-64 shrink-0 flex-col gap-3 px-3 py-4 md:flex">
        <Link to="/admin" aria-label="Cricket Stream home" className="px-2 pb-2"><Lockup /></Link>
        <SideNav groups={groups} />
        <OnAir />
        <div className="flex items-center border-t border-white/10 pt-2">
          <Account onSignOut={signOut} />
        </div>
      </aside>

      {/* the page, in one big rounded frame */}
      <main id="main-content" tabIndex={-1} className="admin-frame thin-scroll scroll-pt-20 outline-none min-h-0 min-w-0 flex-1 overflow-y-auto bg-white">
        <div className="admin-topbar sticky top-0 z-20 hidden items-center justify-between gap-4 px-6 py-3 md:flex lg:px-10">
          <p className="text-sm text-slate-500">Cricket Stream <span className="text-slate-300">/</span> <span className="font-medium text-slate-700">{section}</span></p>
          {searchPill}
        </div>
        <div key={location.pathname} className="fx-fade mx-auto max-w-[1400px] px-3 pb-10 pt-4 sm:px-6 lg:px-10 lg:pt-8">
          <Outlet />
        </div>
      </main>
      {searching && <CommandPalette links={links} onClose={() => setSearching(false)} />}
    </div>
  )
}
