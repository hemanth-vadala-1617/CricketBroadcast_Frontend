import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ChevronDown, ChevronUp, LogOut, Menu, Palette, Plus, Search, Settings, Trophy, X } from 'lucide-react'
import { ADMIN, useAuthStore } from '../store/useAuthStore'
import { useMatches } from '../hooks/queries'
import { BRANDING } from '../lib/branding'
import { COLLAPSED_KEY, NAV_RESET_EVENT } from '../lib/prefs'
import ThemeToggle from '../components/ThemeToggle'
import { cn, initials } from '../lib/utils'
import { CommandPalette, type PaletteLink } from './CommandPalette'
import { BatBallIcon, GroundBackdrop, GroundIcon, HelmetIcon, JerseyIcon, ScoreboardIcon, StumpsIcon } from './cricketIcons'
import { OnAirChip } from './OnAirChip'
import { shortcutLabel } from './shortcut'

interface NavGroup { title: string; links: PaletteLink[] }

/** The admin pages, in labelled sections (MAIN, MATCHDAY, MASTER, SETTINGS). Settings only for admins. */
function useGroups(): NavGroup[] {
  const isAdmin = useAuthStore((s) => s.hasRole(...ADMIN))
  return [
    { title: 'Main', links: [{ to: '/admin', label: 'Dashboard', icon: ScoreboardIcon }] },
    { title: 'Matchday', links: [{ to: '/admin/matches', label: 'Matches', icon: BatBallIcon }, { to: '/admin/tournaments', label: 'Tournaments', icon: Trophy }] },
    { title: 'Master', links: [{ to: '/admin/teams', label: 'Teams', icon: JerseyIcon }, { to: '/admin/players', label: 'Players', icon: HelmetIcon }, { to: '/admin/venues', label: 'Venues', icon: GroundIcon }] },
    ...(isAdmin ? [{ title: 'Settings', links: [{ to: '/admin/rules', label: 'Match rules', icon: StumpsIcon }, { to: '/admin/themes', label: 'Overlay themes', icon: Palette }] }] : []),
  ]
}

function loadCollapsed(): string[] {
  try { const v: unknown = JSON.parse(localStorage.getItem(COLLAPSED_KEY) ?? '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [] } catch { return [] }
}

/** One page in the sidebar: the page you are on is a gold pill; Matches carries the number of live matches. */
const PAGE_TIPS: Record<string, string> = {
  '/admin': 'Overview: live matches, analytics and the match board',
  '/admin/matches': 'Schedule matches, set up squads and go live',
  '/admin/tournaments': 'Tournaments and series that matches belong to',
  '/admin/teams': 'Teams, their colours, logos and players',
  '/admin/players': 'Every player, with roles and career figures',
  '/admin/venues': 'Grounds where matches are played',
  '/admin/rules': 'Match rules: overs, powerplay, free hits, Test settings',
  '/admin/themes': 'Colours, logo and watermark of the broadcast graphics',
}

function SideLink({ link, live }: { link: PaletteLink; live: number }) {
  return (
    <NavLink to={link.to} end={link.to === '/admin'} data-tip={PAGE_TIPS[link.to]}
      className={({ isActive }) => cn('flex min-h-10 items-center gap-3 rounded-full px-3.5 py-2 text-[15px] transition focus-visible:outline-2 focus-visible:outline-[#f5c542]',
        isActive ? 'bg-[#f5c542] font-bold text-[#0c1838]' : 'font-medium text-white hover:bg-white/10')}>
      {({ isActive }) => (
        <>
          <link.icon className={cn('size-5 shrink-0', !isActive && 'text-[#f5c542]')} />
          <span className="flex-1 truncate">{link.label}</span>
          {link.to === '/admin/matches' && live > 0 && (
            <span aria-hidden title={`${live} live`} className={cn('flex items-center gap-1.5 text-xs font-bold', isActive ? 'text-[#9b1c1c]' : 'text-[#ff9a9a]')}><span className="size-1.5 rounded-full bg-[#ff5a5f]" />{live} live</span>
          )}
        </>
      )}
    </NavLink>
  )
}

/** The sidebar's pages: a small section label with a chevron that folds the section away (remembered on this browser). */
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
    <nav aria-label="Pages" className="thin-scroll thin-scroll-dark -mr-1 flex flex-1 flex-col gap-3.5 overflow-y-auto pr-1">
      {groups.map((g) => {
        const id = `nav-${g.title.toLowerCase()}`
        const open = !collapsed.includes(g.title)
        return (
          <div key={g.title}>
            <button type="button" onClick={() => toggle(g.title)} aria-expanded={open} aria-controls={id}
              className="flex w-full items-center justify-between px-3.5 pb-1 text-xs font-semibold text-[#b9c5e2] hover:text-white">
              {g.title}<ChevronDown className={cn('size-4 transition', open ? '' : '-rotate-90')} aria-hidden />
            </button>
            <div className="fold" data-open={open} aria-hidden={!open} inert={!open}><div id={id} className="flex flex-col gap-1">{g.links.map((l) => <SideLink key={l.to} link={l} live={live} />)}</div></div>
          </div>
        )
      })}
    </nav>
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
        className="flex w-full items-center gap-3 rounded-2xl bg-[#081028] px-2.5 py-2.5 text-left transition hover:bg-[#050b1e]">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#f5c542] text-xs font-bold text-[#0c1838]">
          {initials(user?.email?.split('@')[0]?.replace(/[._-]/g, ' ') ?? '?')}
        </span>
        <UserLine />
        <ChevronUp className={cn('ml-auto size-4 shrink-0 text-[#b9c5e2] transition', open ? '' : 'rotate-180')} aria-hidden />
      </button>
      {open && (
        <div role="menu" aria-label="Account" className="fx-lift absolute bottom-full left-0 right-0 z-50 mb-2 rounded-2xl border border-white/10 bg-[#081028] p-2 shadow-2xl">
          <Link role="menuitem" to="/admin/account" onClick={() => setOpen(false)}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-white hover:bg-white/10">
            <Settings className="size-4 text-[#f5c542]" aria-hidden />Account settings
          </Link>
          <div className="px-3 pb-2 pt-1">
            <div className="mb-1.5 text-[11px] font-semibold text-[#b9c5e2]">Theme</div>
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
      <div className="truncate text-[#b9c5e2]">{user?.roles.join(', ')}</div>
    </div>
  )
}

/** Phone drawer: the same pages with their names, the theme switch and the signed-in box. */
function DrawerBody({ groups, onSignOut }: { groups: NavGroup[]; onSignOut: () => void }) {
  const user = useAuthStore((s) => s.user)
  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col"><SideNav groups={groups} /></div>
      <div className="mt-3 rounded-2xl bg-[#081028] p-3 text-xs text-[#b9c5e2]">
        <div className="truncate font-semibold text-white">{user?.email}</div>
        <div className="mt-0.5">{user?.roles.join(', ')}</div>
        <button type="button" onClick={onSignOut} className="mt-3 flex items-center gap-2 font-semibold text-white">
          <LogOut className="size-3.5" aria-hidden />Sign out
        </button>
      </div>
    </>
  )
}

/** The channel lockup: round Pavilion One logo, CRICKET STREAM over PAVILION ONE. */
const Lockup = () => (
  <span className="flex items-center gap-3">
    <img src={BRANDING.logoUrl} alt="" className="size-11 rounded-full object-cover" />
    <span className="flex flex-col leading-none">
      <span className="font-[Oswald,sans-serif] text-xl font-semibold tracking-wider text-white">CRICKET STREAM</span>
      <span className="mt-1 text-[10px] font-semibold tracking-[.3em] text-[#f5c542]">{BRANDING.channelName.toUpperCase()}</span>
    </span>
  </span>
)

/**
 * Admin layout: a floating navy sidebar drawn like a cricket ground (pages in labelled, foldable sections) and a floating top bar with the live score, search and
 * New match (see "admin look" in index.css). On a phone: a top bar with a menu button and a drawer. Ctrl+K (⌘K on a Mac) opens the search from anywhere in the admin app.
 */
export default function AppShell() {
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()
  const location = useLocation()
  const isAdmin = useAuthStore((s) => s.hasRole(...ADMIN))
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
    <button type="button" onClick={() => setSearching(true)} aria-label="Search pages and matches" data-tip={`Search pages, matches and teams (${shortcutLabel()})`}
      className="flex min-h-10 min-w-0 items-center gap-2 rounded-full bg-slate-100 py-2 pl-3.5 pr-2 text-sm text-slate-600 transition hover:bg-slate-200 sm:w-28 lg:w-44">
      <Search className="size-4 shrink-0" aria-hidden />
      <span className="hidden flex-1 truncate text-left sm:block">Search</span>
      <kbd className="hidden rounded-md border border-slate-400 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 lg:block">{shortcutLabel()}</kbd>
    </button>
  )

  return (
    <div className="flex h-full flex-col md:flex-row">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      {/* phone / small tablet: a top bar with a menu button */}
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 py-2.5 md:hidden">
        <Link to="/admin" className="flex items-center gap-2"><img src={BRANDING.logoUrl} alt="" className="size-9 rounded-full object-cover" /><span className="text-base font-semibold text-slate-900">Cricket Stream</span></Link>
        <div className="flex items-center gap-2">
          {searchPill}
          <button type="button" aria-label="Open menu" aria-expanded={menuOpen} aria-controls="mobile-menu" onClick={() => setMenuOpen(true)}
            className="rounded-xl p-2 text-slate-700 hover:bg-slate-100"><Menu className="size-6" aria-hidden /></button>
        </div>
      </header>
      {menuOpen && (
        <div className="fixed inset-0 z-50 md:hidden" data-testid="mobile-menu">
          <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="absolute inset-0 bg-slate-900/40" />
          <aside id="mobile-menu" role="dialog" aria-label="Menu" className="sidebar-ground absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col rounded-r-3xl p-4 shadow-2xl">
            <GroundBackdrop />
            <div className="relative mb-4 flex items-center justify-between">
              <Lockup />
              <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="rounded-xl p-2 text-white hover:bg-white/10"><X className="size-5" aria-hidden /></button>
            </div>
            <div className="relative flex min-h-0 flex-1 flex-col"><DrawerBody groups={groups} onSignOut={signOut} /></div>
          </aside>
        </div>
      )}

      {/* tablet / laptop: the sidebar, pages in labelled sections */}
      <div className="hidden h-full w-[17.75rem] shrink-0 p-4 pr-0 md:flex">
        <aside aria-label="Main" className="sidebar-ground relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-3xl px-3.5 pb-3 pt-5">
          <GroundBackdrop />
          <div className="relative flex min-h-0 flex-1 flex-col gap-4">
            <Link to="/admin" aria-label="Cricket Stream home" className="px-1.5"><Lockup /></Link>
            <SideNav groups={groups} />
            <div className="flex items-center"><Account onSignOut={signOut} /></div>
          </div>
        </aside>
      </div>

      {/* the page, under a floating top bar */}
      <main id="main-content" tabIndex={-1} className="admin-frame thin-scroll scroll-pt-28 outline-none min-h-0 min-w-0 flex-1 overflow-y-auto bg-white">
        <div className="admin-topbar sticky top-0 z-20 hidden px-4 pt-4 md:block">
          <div className="flex min-h-16 items-center gap-3 rounded-3xl bg-white py-2.5 pl-6 pr-3 shadow-sm">
            <p className="min-w-0 flex-1 truncate text-lg font-bold text-slate-900 lg:flex-none">{section}</p>
            <div className="hidden min-w-0 flex-1 justify-center lg:flex"><OnAirChip /></div>
            {searchPill}
            {isAdmin && (
              <Link to="/admin/matches?new=1" className="inline-flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-[#f5c542] px-4 text-sm font-bold text-[#0c1838] transition hover:bg-[#ffd75e]">
                <Plus className="size-4" strokeWidth={2.5} aria-hidden />New match
              </Link>
            )}
          </div>
        </div>
        <div key={location.pathname} className="fx-page mx-auto max-w-[1400px] px-3 pb-10 pt-4 sm:px-6 lg:px-9 lg:pt-7">
          <Outlet />
        </div>
      </main>
      {searching && <CommandPalette links={links} onClose={() => setSearching(false)} />}
    </div>
  )
}
