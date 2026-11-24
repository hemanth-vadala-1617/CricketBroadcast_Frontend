import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

/**
 * One tooltip for the whole app, so every control gets the same look and behaviour without each one carrying its own markup.
 *
 * What gets a tooltip (first match wins, looking up from the element under the pointer / focus):
 *  1. `data-tip="..."`                    explicit text
 *  2. `title="..."`                        (the browser's own tooltip is switched off while ours shows, then the title is put back)
 *  3. an icon-only button / link          its `aria-label`
 *  4. text cut off with an ellipsis       the full text
 *
 * WCAG 1.4.13: it appears on hover (after a short pause) and on keyboard focus at once, stays while the pointer is over it, and Escape,
 * a click or a scroll dismisses it. It is wired to its control with aria-describedby while visible.
 */

interface Tip { text: string; target: HTMLElement; x: number; y: number; below: boolean }

const SHOW_DELAY = 350
const HIDE_DELAY = 120

const interactive = (el: HTMLElement) => el.matches('button, a[href], [role="button"], [role="switch"], [role="menuitem"], [role="radio"]')
const hasVisibleText = (el: HTMLElement) => !!el.textContent?.replace(/\s+/g, '').length

function find(start: EventTarget | null): { el: HTMLElement; text: string; titled: boolean } | null {
  let el = start instanceof HTMLElement ? start : (start as Node | null)?.parentElement ?? null
  for (let depth = 0; el && depth < 6; depth++, el = el.parentElement) {
    if (el.dataset.tip) return { el, text: el.dataset.tip, titled: false }
    const title = el.getAttribute('title')
    if (title) return { el, text: title, titled: true }
    if (interactive(el)) {
      const label = el.getAttribute('aria-label')
      // an icon-only control: its name is the only thing telling what it does
      if (label && !hasVisibleText(el)) return { el, text: label, titled: false }
      // a button with text is its own explanation: do not look further up
      if (hasVisibleText(el)) return depth === 0 ? findTruncated(el) : null
    }
    const cut = findTruncated(el)
    if (cut) return cut
  }
  return null
}

function findTruncated(el: HTMLElement): { el: HTMLElement; text: string; titled: boolean } | null {
  const cs = getComputedStyle(el)
  if (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) {
    const text = el.textContent?.trim()
    if (text) return { el, text, titled: false }
  }
  return null
}

export default function TooltipHost() {
  const [tip, setTip] = useState<Tip | null>(null)
  const [pos, setPos] = useState<{ left: number; top: number; below: boolean } | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const state = useRef<{ el: HTMLElement | null; stashed: string | null; show: number; hide: number }>({ el: null, stashed: null, show: 0, hide: 0 })
  const idRef = useRef(`tip-${Math.random().toString(36).slice(2, 8)}`)

  useEffect(() => {
    if (document.documentElement.classList.contains('overlay-mode')) return
    const s = state.current

    const release = () => {
      window.clearTimeout(s.show); window.clearTimeout(s.hide)
      if (s.el) {
        if (s.stashed !== null) s.el.setAttribute('title', s.stashed)
        if (s.el.getAttribute('aria-describedby') === idRef.current) s.el.removeAttribute('aria-describedby')
      }
      s.el = null; s.stashed = null
      setTip(null); setPos(null)
    }

    const open = (found: { el: HTMLElement; text: string; titled: boolean }, immediate: boolean) => {
      window.clearTimeout(s.hide)
      if (s.el === found.el) return
      release()
      s.el = found.el
      if (found.titled) { s.stashed = found.text; found.el.removeAttribute('title') } // no second, native tooltip
      const go = () => {
        if (s.el !== found.el || !found.el.isConnected) return
        found.el.setAttribute('aria-describedby', idRef.current)
        const r = found.el.getBoundingClientRect()
        setTip({ text: found.text, target: found.el, x: r.left + r.width / 2, y: r.top, below: false })
      }
      if (immediate) go(); else s.show = window.setTimeout(go, SHOW_DELAY)
    }

    const onOver = (e: MouseEvent) => {
      if (box.current?.contains(e.target as Node)) { window.clearTimeout(s.hide); return }
      const found = find(e.target)
      if (found) open(found, false)
      else if (s.el && !s.el.contains(e.target as Node)) { window.clearTimeout(s.hide); s.hide = window.setTimeout(release, HIDE_DELAY) }
    }
    const onOut = (e: MouseEvent) => {
      if (!s.el) return
      const to = e.relatedTarget as Node | null
      if (to && (s.el.contains(to) || box.current?.contains(to))) return
      window.clearTimeout(s.show); window.clearTimeout(s.hide)
      s.hide = window.setTimeout(release, HIDE_DELAY)
    }
    const onFocus = (e: FocusEvent) => {
      const t = e.target as HTMLElement
      if (!(t instanceof HTMLElement) || !t.matches(':focus-visible')) return
      const found = find(t)
      if (found) open(found, true)
    }
    const onBlur = () => release()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && s.el) release() }

    document.addEventListener('mouseover', onOver)
    document.addEventListener('mouseout', onOut)
    document.addEventListener('focusin', onFocus)
    document.addEventListener('focusout', onBlur)
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', release, true)
    window.addEventListener('scroll', release, true)
    window.addEventListener('resize', release)
    return () => {
      release()
      document.removeEventListener('mouseover', onOver)
      document.removeEventListener('mouseout', onOut)
      document.removeEventListener('focusin', onFocus)
      document.removeEventListener('focusout', onBlur)
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', release, true)
      window.removeEventListener('scroll', release, true)
      window.removeEventListener('resize', release)
    }
  }, [])

  // place it above the control (below when there is no room), centred, kept inside the window
  useEffect(() => {
    if (!tip || !box.current) return
    const b = box.current.getBoundingClientRect()
    const r = tip.target.getBoundingClientRect()
    const gap = 8
    const below = r.top - b.height - gap < 4
    const top = below ? r.bottom + gap : r.top - b.height - gap
    const left = Math.min(window.innerWidth - b.width - 6, Math.max(6, r.left + r.width / 2 - b.width / 2))
    setPos({ left, top, below })
  }, [tip])

  if (!tip) return null
  return createPortal(
    <div ref={box} id={idRef.current} role="tooltip" data-below={pos?.below ? 'true' : 'false'}
      className="app-tooltip" style={{ left: pos?.left ?? tip.x, top: pos?.top ?? tip.y - 40, visibility: pos ? 'visible' : 'hidden' }}>
      {tip.text}
    </div>,
    document.body,
  )
}
