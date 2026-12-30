import { lazy, Suspense, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type ChangeEvent, type HTMLAttributes, type InputHTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { BRANDING } from '../lib/branding'
import { createPortal } from 'react-dom'
import { CircleAlert, CircleCheck, Info, Loader2, MoreVertical, Search, TriangleAlert, Upload, X } from 'lucide-react'
import { cn, assetUrl, caretAfterDigits, contrastText, formatIndianNumber, initials, parseWholeNumber } from '../lib/utils'
import { api, errorMessage } from '../lib/api'
import { CROP_PRESETS, type CropPresetName } from '../lib/cropImage'
import { ErrorBoundary } from './ErrorBoundary'
import { TOAST_MS, toast, useToast, type ToastItem } from '../store/useToast'
import type { MatchStatus, TeamLite } from '../lib/types'

// ---------- buttons ----------
type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'success' | 'warning'
const variants: Record<Variant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-dark focus-visible:outline-brand',
  secondary: 'bg-white text-slate-800 border border-slate-300 hover:bg-slate-50',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  ghost: 'text-slate-600 hover:bg-slate-100',
  success: 'bg-emerald-700 text-white hover:bg-emerald-800',
  warning: 'bg-amber-700 text-white hover:bg-amber-800',
}
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: Variant; size?: 'sm' | 'md' | 'lg'; loading?: boolean }
export function Button({ variant = 'primary', size = 'md', loading, className, children, disabled, ...rest }: ButtonProps) {
  const sizes = { sm: 'px-2.5 py-1.5 text-xs', md: 'px-4 py-2 text-sm', lg: 'px-6 py-3 text-base' }
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      className={cn(`ui-btn ui-btn-${variant} ui-btn-${size}`, 'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50', variants[variant], sizes[size], className)}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  )
}

// ---------- form fields ----------
const fieldBase = 'ui-field w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 disabled:bg-slate-100'

export function Field({ label, error, hint, children, className }: { label: string; error?: string; hint?: string; children: (id: string) => ReactNode; className?: string }) {
  const id = useId()
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <label htmlFor={id} className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</label>
      <div className={cn(error && 'fx-shake')}>{children(id)}</div>
      {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
      {error && <p role="alert" className="text-xs font-medium text-red-600">{error}</p>}
    </div>
  )
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) { return <input {...rest} className={cn(fieldBase, className)} /> }
/**
 * Whole-number field: digits only, no leading zeros ("033500" becomes 33,500), Indian grouping while typing
 * (1,00,000), caret stays where the user is typing. Clearing the box is allowed until the field loses focus.
 */
export function NumberInput({ value, onValueChange, min = 0, max, grouped = true, className, onBlur, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'min' | 'max'> & {
  value: number; onValueChange: (n: number) => void; min?: number; max?: number; grouped?: boolean
}) {
  const [cleared, setCleared] = useState(false)
  const ref = useRef<HTMLInputElement>(null)
  const caret = useRef<number | null>(null)
  const show = (n: number) => (grouped ? formatIndianNumber(n) : String(Math.trunc(n)))

  useLayoutEffect(() => {
    if (caret.current !== null && ref.current) { ref.current.setSelectionRange(caret.current, caret.current); caret.current = null }
  })

  function change(e: ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value
    const before = raw.slice(0, e.target.selectionStart ?? raw.length).replace(/\D/g, '').length
    const n = parseWholeNumber(raw, max)
    if (n === null) { setCleared(true); onValueChange(min); return }
    setCleared(false)
    onValueChange(n)
    caret.current = caretAfterDigits(show(n), before)
  }

  return (
    <input
      {...rest} ref={ref} type="text" inputMode="numeric" autoComplete="off" value={cleared ? '' : show(value)}
      onChange={change}
      onBlur={(e) => { setCleared(false); if (value < min) onValueChange(min); onBlur?.(e) }}
      className={cn(fieldBase, className)}
    />
  )
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) { return <select {...rest} className={cn(fieldBase, className)}>{children}</select> }
export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) { return <textarea {...rest} className={cn(fieldBase, 'min-h-24', className)} /> }

export function Checkbox({ label, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className={cn('inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700', className)}>
      <input type="checkbox" {...rest} className="size-4 rounded border-slate-300 text-brand focus:ring-brand" />
      {label}
    </label>
  )
}

/** Search input. Rule: in every filter bar the search box goes FIRST (leftmost). */
export function SearchBox({ value, onChange, placeholder = 'Search…', className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <div className={cn('relative min-w-56 flex-1', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className={cn(fieldBase, 'pl-9')} />
    </div>
  )
}

/** Container for filters. Children order is the caller's job: SearchBox, selects, Clear, then actions. */
export function FilterBar({ children }: { children: ReactNode }) {
  return <div className="ui-filterbar mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">{children}</div>
}

// "#0F6B4F", "0f6b4f", "#fa0" (short form) -> "#0f6b4f"; null when it is not a colour code.
export function normaliseHex(raw: string): string | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(raw.trim())
  if (!m) return null
  const hex = m[1]!.length === 3 ? m[1]!.split('').map((c) => c + c).join('') : m[1]!
  return `#${hex.toLowerCase()}`
}

/** Colour picker plus a box to paste a hex code (with or without the #). The box only commits a valid code. */
export function ColorField({ value, onChange, label }: { value: string | null; onChange: (v: string) => void; label: string }) {
  const [draft, setDraft] = useState<string | null>(null)   // null = show the current value
  const shown = draft ?? value ?? ''
  const invalid = draft !== null && draft.trim() !== '' && normaliseHex(draft) === null
  return (
    <Field label={label}>
      {(id) => (
        <div className="flex items-center gap-2">
          <input type="color" aria-label={`${label} picker`} value={value && /^#[0-9a-f]{6}$/i.test(value) ? value : '#cccccc'} onChange={(e) => { setDraft(null); onChange(e.target.value) }} className="h-9 w-12 shrink-0 cursor-pointer rounded border border-slate-300 bg-white p-0.5" />
          <Input
            id={id} value={shown} maxLength={7} spellCheck={false} placeholder="#0f6b4f" aria-invalid={invalid || undefined}
            className={cn('w-32 font-mono text-sm', invalid && 'border-red-500 focus-visible:outline-red-500')}
            onChange={(e) => {
              setDraft(e.target.value)
              const hex = normaliseHex(e.target.value)
              if (hex) onChange(hex)
            }}
            onPaste={(e) => {
              const hex = normaliseHex(e.clipboardData.getData('text'))
              if (hex) { e.preventDefault(); setDraft(null); onChange(hex) }
            }}
            onBlur={() => setDraft(null)}
          />
          {invalid && <span role="alert" className="text-xs text-red-600">Use a code like #0f6b4f</span>}
        </div>
      )}
    </Field>
  )
}

const ImageCropModal = lazy(() => import('./ImageCropModal'))

/**
 * Picks an image, lets the user crop it to the right shape (preset), then uploads the result.
 * Pass preset={null} to upload exactly as chosen. Animated GIFs are never cropped (a crop would flatten them).
 */
export function ImageUpload({ label, value, onChange, hint, preset = 'logo' }: {
  label: string; value: string | null; onChange: (url: string | null) => void; hint?: string; preset?: CropPresetName | null
}) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState<File | null>(null)

  async function upload(file: File) {
    setBusy(true)
    try { onChange(await api.upload(file)); setPending(null) } catch (e) { toast.error(errorMessage(e)); throw e } finally { setBusy(false) }
  }
  function pick(file: File | undefined) {
    if (input.current) input.current.value = ''
    if (!file) return
    if (!preset || file.type === 'image/gif') void upload(file).catch(() => undefined)
    else setPending(file)
  }
  return (
    <Field label={label} hint={hint ?? (preset ? `You can crop and zoom after choosing a picture. ${CROP_PRESETS[preset].label}: ${CROP_PRESETS[preset].type === 'image/png' ? 'transparent PNG works best.' : 'saved as a JPEG.'}` : 'PNG, JPEG, WebP or GIF, up to 5 MB.')}>
      {() => (
        <div className="flex items-center gap-3">
          <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg border border-dashed border-slate-300 bg-[repeating-conic-gradient(#e2e8f0_0_25%,#fff_0_50%)] bg-[length:12px_12px]">
            {value ? <img src={assetUrl(value)} alt="" className="max-h-full max-w-full object-contain" /> : <Upload className="size-5 text-slate-400" aria-hidden />}
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" loading={busy} onClick={() => input.current?.click()}>{value ? 'Replace' : 'Upload'}</Button>
            {value && <Button size="sm" variant="ghost" onClick={() => onChange(null)}>Remove</Button>}
          </div>
          <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
          {pending && preset && (
            <ErrorBoundary fallback={(err) => (
              <Modal open onClose={() => setPending(null)} title="Cropping is unavailable" size="sm"
                footer={<><Button variant="secondary" onClick={() => setPending(null)}>Cancel</Button><Button loading={busy} onClick={() => void upload(pending).catch(() => undefined)}>Upload original</Button></>}>
                <p className="text-sm text-slate-600">The crop tool could not be loaded. Reload the page to fix it, or upload the picture as it is.</p>
                <pre className="mt-2 max-h-24 overflow-auto rounded bg-slate-100 p-2 text-xs text-slate-700">{err.message}</pre>
              </Modal>
            )}>
              <Suspense fallback={null}>
                <ImageCropModal file={pending} preset={preset} onCancel={() => setPending(null)}
                  onConfirm={(cropped) => upload(cropped)} onUseOriginal={() => upload(pending)} />
              </Suspense>
            </ErrorBoundary>
          )}
        </div>
      )}
    </Field>
  )
}

// ---------- layout ----------
export function Card({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('ui-card rounded-xl border border-slate-200 bg-white shadow-sm', className)} {...rest}>{children}</div>
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="ui-page-header mb-6 flex items-start justify-between gap-3">
      <div className="min-w-0 flex-1">
        <h1 className="ui-page-title text-2xl font-bold text-slate-900">{title}</h1>
        {subtitle && <p className="ui-page-sub mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">{actions}</div>}
    </div>
  )
}

/** Loading: the channel logo stands still inside a gold radar ring that sweeps round it. */
/** `screen`: centred in the whole window; `page`: centred in the page area; neither: inline (cards, modals). */
export function Spinner({ label = 'Loading…', screen, page }: { label?: string; screen?: boolean; page?: boolean }) {
  const ring = 'radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 3px))'
  return (
    <div role="status" className={cn('flex flex-col items-center justify-center gap-3 p-10 text-sm text-slate-600', screen && 'min-h-dvh', page && 'min-h-[calc(100dvh-14rem)]')}>
      <div className="relative size-20">
        <span aria-hidden className="absolute inset-0 rounded-full border-2 border-[#f5c542]/25" />
        <span aria-hidden className="absolute inset-0 animate-spin rounded-full"
          style={{ animationDuration: '1.4s', background: 'conic-gradient(from 0deg, transparent 0 55%, rgba(245,197,66,.15) 70%, #f5c542 100%)', WebkitMask: ring, mask: ring }} />
        <img src={BRANDING.logoUrl} alt="" aria-hidden className="absolute inset-2.5 size-[60px] rounded-full object-cover shadow-md" />
      </div>
      {label}
    </div>
  )
}

/** Grey shapes in the layout of the finished content, shimmering while data loads. `rows`: a list of avatar + two lines; `cards`: a grid of cards. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('ui-skeleton rounded-md bg-slate-200', className)} />
}
export function SkeletonList({ rows = 5, label = 'Loading…' }: { rows?: number; label?: string }) {
  return (
    <div role="status" className="flex flex-col gap-4 p-5">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-2"><Skeleton className="h-3 w-2/5" /><Skeleton className="h-2.5 w-1/4" /></div>
          <Skeleton className="hidden h-6 w-16 rounded-full sm:block" />
        </div>
      ))}
    </div>
  )
}
export function SkeletonCards({ count = 6, label = 'Loading…' }: { count?: number; label?: string }) {
  return (
    <div role="status" className="grid grid-cols-1 gap-4 p-1 sm:grid-cols-2 xl:grid-cols-3">
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex flex-col gap-3 rounded-[20px] border border-slate-200 bg-white p-5">
          <Skeleton className="h-3 w-1/4" /><Skeleton className="h-5 w-3/4" /><Skeleton className="h-3 w-1/2" /><Skeleton className="mt-2 h-1.5 w-full rounded-full" />
        </div>
      ))}
    </div>
  )
}

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 p-10 text-center">
      <svg aria-hidden width="96" height="90" viewBox="0 0 160 150" className="mb-1">
        <ellipse className="ui-empty-shadow" cx="80" cy="136" rx="26" ry="5" fill="#0c1838" />
        <g fill="#d6b26a"><rect x="44" y="64" width="8" height="70" rx="2" /><rect x="76" y="64" width="8" height="70" rx="2" /><rect x="108" y="64" width="8" height="70" rx="2" /></g>
        <rect x="42" y="58" width="32" height="5" rx="2" fill="#b8890b" /><rect x="86" y="58" width="32" height="5" rx="2" fill="#b8890b" />
        <g className="ui-empty-ball"><circle cx="80" cy="40" r="11" fill="#b91c1c" /><path d="M71 36q9 4 18 0M71 44q9-4 18 0" stroke="#fff" strokeWidth="1.5" fill="none" /></g>
      </svg>
      <p className="font-semibold text-slate-700">{title}</p>
      {hint && <p className="max-w-md text-sm text-slate-500">{hint}</p>}
      {action}
    </div>
  )
}

/** A problem shown inside a form or modal: the same look as the error pop-up (red stripe, icon), so errors read alike everywhere. */
export function InlineError({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div role="alert" className={`flex items-start gap-2.5 rounded-xl border-l-4 border-red-500 bg-red-50 px-3 py-2.5 text-sm font-medium text-red-800 ${className}`}>
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-red-600" />
      <div className="min-w-0">{children}</div>
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <InlineError className="m-4 items-center justify-between p-1 py-2">
      <span>{message}</span>
      {onRetry && <Button size="sm" variant="secondary" onClick={onRetry}>Retry</Button>}
    </InlineError>
  )
}

const tones = {
  gray: 'bg-slate-100 text-slate-700 border-slate-200',
  green: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  red: 'bg-red-100 text-red-800 border-red-200',
  amber: 'bg-amber-100 text-amber-800 border-amber-200',
  blue: 'bg-blue-100 text-blue-800 border-blue-200',
  purple: 'bg-purple-100 text-purple-800 border-purple-200',
}
export function Badge({ tone = 'gray', children, className, tip }: { tone?: keyof typeof tones; children: ReactNode; className?: string; tip?: string }) {
  return <span data-tip={tip} className={cn('ui-badge inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold', tones[tone], className)}>{children}</span>
}

const statusTone: Record<MatchStatus, keyof typeof tones> = {
  Scheduled: 'gray', TossCompleted: 'blue', Live: 'green', InningsBreak: 'amber', RainDelay: 'amber', Paused: 'amber',
  Completed: 'purple', Abandoned: 'red', Cancelled: 'red',
}
const statusLabel: Record<MatchStatus, string> = {
  Scheduled: 'Scheduled', TossCompleted: 'Toss done', Live: 'LIVE', InningsBreak: 'Innings break', RainDelay: 'Rain delay',
  Paused: 'Paused', Completed: 'Completed', Abandoned: 'Abandoned', Cancelled: 'Cancelled',
}
export const STATUS_TIPS: Record<MatchStatus, string> = {
  Scheduled: 'Planned. Set up the squads and record the toss to go live.',
  TossCompleted: 'Toss recorded. Press Start to go live.',
  Live: 'In play. Scoring and graphics are on.',
  InningsBreak: 'Between innings.',
  RainDelay: 'Play stopped by rain.',
  Paused: 'Play paused.',
  Completed: 'Finished, with a result.',
  Abandoned: 'Ended without a result.',
  Cancelled: 'Will not be played.',
}
export function StatusBadge({ status }: { status: MatchStatus }) {
  return <Badge tone={statusTone[status]} tip={STATUS_TIPS[status]}>{status === 'Live' && <span className="mr-1.5 size-1.5 animate-pulse rounded-full bg-emerald-600" aria-hidden />}{statusLabel[status]}</Badge>
}

export function TeamBadge({ team, size = 32 }: { team: Pick<TeamLite, 'name' | 'shortName' | 'logoUrl' | 'primaryColor'>; size?: number }) {
  const logo = assetUrl(team.logoUrl)
  if (logo) return <img src={logo} alt={team.name} data-tip={team.name} width={size} height={size} className="shrink-0 rounded-full object-contain" style={{ width: size, height: size }} />
  const bg = team.primaryColor ?? '#64748b'
  return (
    <span aria-label={team.name} data-tip={team.name} className="grid shrink-0 place-items-center rounded-full text-[10px] font-bold" style={{ width: size, height: size, background: bg, color: contrastText(bg) }}>
      {team.shortName.slice(0, 3)}
    </span>
  )
}

export function Avatar({ name, src, size = 32 }: { name: string; src?: string | null; size?: number }) {
  const url = assetUrl(src)
  if (url) return <img src={url} alt="" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  return <span aria-hidden className="grid shrink-0 place-items-center rounded-full bg-slate-200 text-[11px] font-bold text-slate-600" style={{ width: size, height: size }}>{initials(name)}</span>
}

// ---------- overlays ----------
const openModals: symbol[] = []

export function Modal({ open, onClose, title, children, footer, size = 'md' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    // Escape closes only the TOPMOST dialog (the crop dialog opens on top of the edit form).
    const token = Symbol('modal')
    openModals.push(token)
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && openModals[openModals.length - 1] === token) onClose() }
    document.addEventListener('keydown', onKey)
    // preventScroll: focusing the (taller than the window) dialog must not scroll its title out of view
    ref.current?.focus({ preventScroll: true })
    if (ref.current?.parentElement) ref.current.parentElement.scrollTop = 0
    return () => {
      document.removeEventListener('keydown', onKey)
      openModals.splice(openModals.indexOf(token), 1)
    }
  }, [open, onClose])
  if (!open) return null
  const width = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-3xl', xl: 'max-w-5xl' }[size]
  // portalled to <body>: a dialog opened from inside a page (or another dialog) must never be trapped under the sticky top bar or clipped by an animated parent
  return createPortal(
    <div className="ui-backdrop fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 sm:p-8" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} className={cn('ui-modal w-full rounded-xl bg-white shadow-xl outline-none', width)}>
        <div className="ui-modal-head flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
          <h2 className="min-w-0 break-words text-lg font-bold text-slate-900">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded p-1 text-slate-500 hover:bg-slate-100"><X className="size-5" /></button>
        </div>
        <div className="px-4 py-4 sm:px-5">{children}</div>
        {footer && <div className="ui-modal-foot flex flex-wrap justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-5">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', danger, loading, onConfirm, onClose }: {
  open: boolean; title: string; message: ReactNode; confirmLabel?: string; danger?: boolean; loading?: boolean; onConfirm: () => void; onClose: () => void
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm" footer={<>
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      <Button variant={danger ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
    </>}>
      <p className="text-sm text-slate-600">{message}</p>
    </Modal>
  )
}

const TOAST_LOOK = {
  error: { Icon: CircleAlert, title: "Couldn't do that", icon: 'bg-red-100 text-red-700', bar: 'bg-red-600', action: 'bg-red-100 text-red-800 hover:bg-red-200' },
  success: { Icon: CircleCheck, title: 'Done', icon: 'bg-emerald-100 text-emerald-700', bar: 'bg-emerald-600', action: 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' },
  info: { Icon: Info, title: 'Heads up', icon: 'bg-blue-100 text-blue-700', bar: 'bg-blue-600', action: 'bg-blue-100 text-blue-800 hover:bg-blue-200' },
  warning: { Icon: TriangleAlert, title: 'Careful', icon: 'bg-amber-100 text-amber-800', bar: 'bg-amber-600', action: 'bg-amber-100 text-amber-900 hover:bg-amber-200' },
} as const

/** One notification: a round icon, a bold title, the message, an optional one-tap action, and a bar along the bottom that runs down as it times out.
 *  Hovering (or tabbing into) it pauses the timer; Esc while it has focus closes it. A message that came again shows its count. */
function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: () => void }) {
  const look = TOAST_LOOK[item.tone]
  const total = TOAST_MS[item.tone]
  const [paused, setPaused] = useState(false)
  const left = useRef(total)
  useEffect(() => {
    if (paused) return
    const started = Date.now()
    const timer = setTimeout(onDismiss, left.current)
    return () => { clearTimeout(timer); left.current = Math.max(0, left.current - (Date.now() - started)) }
  }, [paused, onDismiss])
  return (
    <div role={item.tone === 'error' ? 'alert' : 'status'} data-tone={item.tone}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
      onKeyDown={(e) => { if (e.key === 'Escape') onDismiss() }}
      className="ui-toast fx-slide-left pointer-events-auto relative overflow-hidden rounded-2xl bg-white shadow-[0_10px_30px_rgba(15,23,42,.18),0_1px_3px_rgba(15,23,42,.12)]">
      <div className="flex items-start gap-3 px-3.5 pb-3 pt-3.5">
        <span aria-hidden className={cn('grid size-9 shrink-0 place-items-center rounded-full', look.icon)}><look.Icon className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
            <span className="min-w-0 break-words">{item.title ?? look.title}</span>
            {item.count > 1 && <span aria-label={`${item.count} times`} className="shrink-0 rounded-full bg-slate-200 px-1.5 text-xs font-bold text-slate-700">×{item.count}</span>}
          </p>
          <p className="mt-0.5 break-words text-sm leading-snug text-slate-600">{item.message}</p>
        </div>
        {item.action && (
          <button type="button" onClick={() => { item.action!.onClick(); onDismiss() }}
            className={cn('shrink-0 rounded-lg px-2.5 py-1.5 text-[13px] font-bold transition', look.action)}>{item.action.label}</button>
        )}
        <button type="button" onClick={onDismiss} aria-label="Dismiss" className="-mr-1 shrink-0 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X className="size-4" /></button>
      </div>
      <span aria-hidden className="ui-toast-bar block h-1 origin-left bg-slate-200" style={{ animation: `fx-toast-bar ${total}ms linear forwards`, animationPlayState: paused ? 'paused' : 'running' }}>
        <span className={cn('block h-full w-full', look.bar)} />
      </span>
    </div>
  )
}

export function Toaster() {
  const items = useToast((s) => s.items)
  const dismiss = useToast((s) => s.dismiss)
  return (
    <div aria-live="polite" className="pointer-events-none fixed right-4 top-16 z-[60] flex w-[24rem] max-w-[calc(100vw-2rem)] flex-col-reverse gap-3">
      {items.map((t) => <ToastCard key={t.id} item={t} onDismiss={() => dismiss(t.id)} />)}
    </div>
  )
}

// ---------- table ----------
// On a phone each row becomes a small card (see .stack-table in index.css). The cell labels come from the column headings, copied onto
// every cell after each render, so no page has to name its cells twice.
export function Table({ head, children }: { head: ReactNode; children: ReactNode }) {
  const table = useRef<HTMLTableElement>(null)
  useLayoutEffect(() => {
    const el = table.current
    if (!el) return
    const labels = [...el.querySelectorAll('thead th')].map((th) => th.textContent?.trim() ?? '')
    el.querySelectorAll('tbody tr').forEach((tr) => tr.querySelectorAll(':scope > td').forEach((td, i) => {
      const label = labels[i] ?? ''
      if (td.getAttribute('data-label') !== label) td.setAttribute('data-label', label)
    }))
  })
  return (
    <div className="ui-table overflow-x-auto">
      <table ref={table} className="stack-table w-full text-left text-sm">
        <thead className="ui-thead border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">{head}</thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  )
}
export const Th = ({ children, className }: { children?: ReactNode; className?: string }) => <th className={cn('px-4 py-3 font-semibold', className)}>{children}</th>
export const Td = ({ children, className }: { children?: ReactNode; className?: string }) => <td className={cn('px-4 py-3 align-middle', className)}>{children}</td>

// ---------- three-dots action menu ----------
export interface ActionMenuItem {
  label: string
  icon?: ReactNode
  onSelect?: () => void
  danger?: boolean
  hidden?: boolean
  /** A short line under the label (used by the header "Create" menus). */
  hint?: string
}

const MENU_ITEM_H = 40
const MENU_HINT_H = 18
const MENU_PAD = 8

// One menu for every list row (View / Edit / Delete ...). The popup is portalled to <body> with fixed
// positioning, so a table's overflow-x-auto can never clip it, and it flips upward near the screen bottom.
// With `trigger` it is a labelled button instead of the three dots (e.g. "+ Create ▾" in a page header).
export function ActionMenu({ label, items, trigger }: { label: string; items: ActionMenuItem[]; trigger?: ReactNode }) {
  const visible = items.filter((i) => !i.hidden)
  const [open, setOpen] = useState(false)
  const [place, setPlace] = useState<{ right: number; top?: number; bottom?: number } | null>(null)
  const button = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const count = visible.length

  const close = useCallback((refocus: boolean) => {
    setOpen(false)
    if (refocus) button.current?.focus()
  }, [])

  function toggle() {
    if (open) return close(true)
    const rect = button.current?.getBoundingClientRect()
    if (!rect) return
    const height = count * MENU_ITEM_H + visible.filter((i) => i.hint).length * MENU_HINT_H + MENU_PAD
    const flip = window.innerHeight - rect.bottom < height + 8 && rect.top > height + 8
    const right = Math.max(8, window.innerWidth - rect.right)
    setPlace(flip ? { right, bottom: window.innerHeight - rect.top + 4 } : { right, top: rect.bottom + 4 })
    setOpen(true)
  }

  // while open: Escape closes only this menu (it sits on top of the shared dialog stack), outside click,
  // scrolling or resizing closes it, and the first item takes focus
  useEffect(() => {
    if (!open) return
    const token = Symbol('menu')
    openModals.push(token)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && openModals[openModals.length - 1] === token) close(true)
    }
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (!menu.current?.contains(t) && !button.current?.contains(t)) close(false)
    }
    const away = () => close(false)
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    window.addEventListener('resize', away)
    window.addEventListener('scroll', away, true)
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('resize', away)
      window.removeEventListener('scroll', away, true)
      openModals.splice(openModals.indexOf(token), 1)
    }
  }, [open, close])

  function onMenuKey(e: ReactKeyboardEvent<HTMLDivElement>) {
    const nodes = Array.from(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
    const at = nodes.indexOf(document.activeElement as HTMLElement)
    const go = (i: number) => { e.preventDefault(); nodes[(i + nodes.length) % nodes.length]?.focus() }
    if (e.key === 'ArrowDown') go(at + 1)
    else if (e.key === 'ArrowUp') go(at - 1)
    else if (e.key === 'Home') go(0)
    else if (e.key === 'End') go(nodes.length - 1)
    else if (e.key === 'Tab') close(false)
  }

  if (count === 0) return null
  return (
    <>
      <button
        ref={button} type="button" aria-label={trigger ? undefined : label} aria-haspopup="menu" aria-expanded={open} onClick={toggle}
        onKeyDown={(e) => { if (e.key === 'ArrowDown' && !open) { e.preventDefault(); toggle() } }}
        className={trigger
          ? cn('inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2', variants.primary)
          : 'rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'}
      >
        {trigger ?? <MoreVertical className="size-5" aria-hidden />}
      </button>
      {open && place && createPortal(
        <div
          ref={menu} role="menu" aria-label={label} onKeyDown={onMenuKey}
          style={{ position: 'fixed', right: place.right, top: place.top, bottom: place.bottom }}
          className="ui-menu z-[70] min-w-40 rounded-lg border border-slate-200 bg-white py-1 shadow-xl"
        >
          {visible.map((item) => (
            <button
              key={item.label} type="button" role="menuitem" tabIndex={-1}
              onClick={() => { close(true); item.onSelect?.() }}
              className={cn('flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium outline-none hover:bg-slate-100 focus:bg-slate-100', item.danger ? 'text-red-600' : 'text-slate-700')}
            >
              {item.icon}
              {item.hint
                ? <span className="flex flex-col"><span>{item.label}</span><span className="text-xs font-normal text-slate-500">{item.hint}</span></span>
                : item.label}
            </button>
          ))}
        </div>,
        document.body,
      )}
    </>
  )
}

// Long text kept to ONE line with an ellipsis; hovering (or keyboard focus) shows the full text in a tooltip.
// Use it in table cells so a long tournament or venue name never turns a row into a tall column of words.
export function Truncate({ text, max = 'max-w-[12rem]', className, empty = '—', focusable = true }: { text: string | null | undefined; max?: string; className?: string; empty?: string; focusable?: boolean }) {
  const value = text?.trim()
  if (!value) return <span className="text-slate-400">{empty}</span>
  return <span title={value} tabIndex={focusable ? 0 : undefined} className={cn('block truncate rounded-sm focus-visible:outline-2 focus-visible:outline-brand', max, className)}>{value}</span>
}