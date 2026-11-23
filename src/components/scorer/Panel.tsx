import { useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Card } from '../ui'

// The panels the scorer has OPENED: every panel starts folded and opens only when he wants it.
const KEY = 'cs.scorer.panels.open'

function readOpen(): Set<string> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])
  } catch { return new Set() }
}
function writeOpen(ids: Set<string>) {
  try { localStorage.setItem(KEY, JSON.stringify([...ids])) } catch { /* private mode: just not remembered */ }
}

/** Open / closed state of one side panel: folded until opened, then remembered in this browser (on every match and after a reload). */
function usePanelOpen(id: string): [boolean, () => void] {
  const [open, setOpen] = useState(() => readOpen().has(id))
  const toggle = () => setOpen((was) => {
    const opened = readOpen()
    if (was) opened.delete(id); else opened.add(id)
    writeOpen(opened)
    return !was
  })
  return [open, toggle]
}

/**
 * A card of the scorer console's side column that folds away: its heading row is a button with a chevron. Closed, only the heading
 * (and its badge, e.g. "AUTO · 3 MIN" or "ON AIR") stays, so the scorer keeps the panels he needs open and the rest out of the way.
 */
export function Panel({ id, title, icon, badge, className, titleClassName, testId, children }: {
  id: string; title: ReactNode; icon?: ReactNode; badge?: ReactNode
  className?: string; titleClassName?: string; testId?: string; children: ReactNode
}) {
  const [open, toggle] = usePanelOpen(id)
  const bodyId = `panel-${id}`
  return (
    <Card className={cn('p-4', className)} data-testid={testId} data-panel={id} data-open={open}>
      <h3 className={cn('text-xs font-semibold uppercase tracking-wide text-slate-500', titleClassName)}>
        <button type="button" onClick={toggle} aria-expanded={open} aria-controls={bodyId}
          className="-m-1 flex w-[calc(100%+0.5rem)] items-center gap-1.5 rounded p-1 text-left uppercase tracking-wide hover:bg-slate-500/10 focus-visible:outline-2 focus-visible:outline-brand">
          {icon}
          <span className="min-w-0 flex-1">{title}</span>
          {badge}
          <ChevronDown className={cn('size-4 shrink-0 transition-transform', open ? '' : '-rotate-90')} aria-hidden />
        </button>
      </h3>
      {open && <div id={bodyId} className="mt-2">{children}</div>}
    </Card>
  )
}
