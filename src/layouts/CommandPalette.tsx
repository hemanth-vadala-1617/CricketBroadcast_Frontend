import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarDays, CornerDownLeft, Search } from 'lucide-react'
import { useMatches } from '../hooks/queries'
import { cn } from '../lib/utils'

export interface PaletteLink { to: string; label: string; icon: ComponentType<{ className?: string }> }

/**
 * Search box for the whole admin app (Ctrl+K): jump to any page, or straight to a match by team, title or tournament.
 * Arrow keys move, Enter opens, Escape closes.
 */
export function CommandPalette({ links, onClose }: { links: PaletteLink[]; onClose: () => void }) {
  const navigate = useNavigate()
  const matches = useMatches()
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { input.current?.focus() }, [])

  const results = useMemo(() => {
    const t = q.trim().toLowerCase()
    const pages = links.filter((l) => !t || l.label.toLowerCase().includes(t)).map((l) => ({ key: l.to, to: l.to, label: l.label, hint: 'Page', icon: l.icon }))
    const found = t.length < 2 ? [] : (matches.data ?? [])
      .filter((m) => `${m.title} ${m.homeTeamName} ${m.awayTeamName} ${m.homeShortName} ${m.awayShortName} ${m.tournamentName}`.toLowerCase().includes(t))
      .slice(0, 8)
      .map((m) => ({ key: m.id, to: `/admin/matches/${m.id}`, label: m.title, hint: `${m.tournamentName} · ${m.status}`, icon: CalendarDays }))
    return [...pages, ...found]
  }, [q, links, matches.data])

  const go = (to: string) => { onClose(); navigate(to) }

  return (
    <div className="ui-backdrop fixed inset-0 z-[60] flex items-start justify-center bg-slate-900/40 p-4 pt-[12vh]" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div role="dialog" aria-modal="true" aria-label="Search" className="ui-modal w-full max-w-xl overflow-hidden rounded-3xl bg-white shadow-2xl"
        onKeyDown={(e) => {
          if (e.key === 'Escape') { e.preventDefault(); onClose() }
          else if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)) }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
          else if (e.key === 'Enter' && results[active]) { e.preventDefault(); go(results[active].to) }
        }}>
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
          <Search className="size-5 text-slate-400" aria-hidden />
          <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setActive(0) }} placeholder="Search pages and matches…" aria-label="Search pages and matches"
            className="min-w-0 flex-1 bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-400" />
          <kbd className="rounded-md border border-slate-200 px-1.5 py-0.5 text-[11px] font-semibold text-slate-500">Esc</kbd>
        </div>
        <ul role="listbox" aria-label="Results" className="max-h-80 overflow-y-auto p-2">
          {results.map((r, i) => (
            <li key={r.key} role="option" aria-selected={i === active}>
              <button type="button" onMouseEnter={() => setActive(i)} onClick={() => go(r.to)}
                className={cn('flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left', i === active ? 'bg-slate-100' : '')}>
                <span className="grid size-8 place-items-center rounded-xl bg-slate-100 text-slate-600"><r.icon className="size-4" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-slate-900">{r.label}</span>
                  <span className="block truncate text-xs text-slate-500">{r.hint}</span>
                </span>
                {i === active && <CornerDownLeft className="size-4 text-slate-400" aria-hidden />}
              </button>
            </li>
          ))}
          {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-slate-500">Nothing matches “{q}”.</li>}
        </ul>
      </div>
    </div>
  )
}
