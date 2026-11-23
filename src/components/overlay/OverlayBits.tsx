import { useEffect, useState, type ReactNode } from 'react'
import { assetUrl, contrastText, initials } from '../../lib/utils'
import type { TeamLite } from '../../lib/types'

const EXIT_MS = 400

/** Keeps a graphic mounted long enough to play its exit animation. Respects reduced motion. */
export function Presence({ show, enter = 'up', children }: { show: boolean; enter?: 'up' | 'down' | 'pop'; children: ReactNode }) {
  const [mounted, setMounted] = useState(show)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    if (show) { setMounted(true); setLeaving(false); return }
    if (!mounted) return
    const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) { setMounted(false); return }
    setLeaving(true)
    const t = setTimeout(() => { setMounted(false); setLeaving(false) }, EXIT_MS)
    return () => clearTimeout(t)
  }, [show, mounted])

  if (!show && !mounted) return null
  const anim = enter === 'down' ? 'anim-slide-down' : enter === 'pop' ? 'anim-pop' : 'anim-slide-up'
  const dir = enter === 'down' ? '-40px' : '40px'
  return (
    <div
      data-presence={leaving ? 'leaving' : 'in'}
      className={leaving ? undefined : anim}
      style={leaving ? { position: 'absolute', inset: 0, opacity: 0, transform: `translateY(${dir})`, transition: `all ${EXIT_MS}ms ease-in` } : { position: 'absolute', inset: 0 }}
    >
      {children}
    </div>
  )
}

export function TeamLogo({ team, size }: { team: Pick<TeamLite, 'name' | 'shortName' | 'logoUrl' | 'primaryColor'>; size: number }) {
  const logo = assetUrl(team.logoUrl)
  const common = { width: size, height: size, flexShrink: 0, borderRadius: '50%' } as const
  if (logo) return <img src={logo} alt="" style={{ ...common, objectFit: 'contain', background: 'rgba(255,255,255,.08)' }} />
  const bg = team.primaryColor ?? '#64748b'
  return (
    <span className="font-display" style={{ ...common, display: 'grid', placeItems: 'center', background: bg, color: contrastText(bg), fontSize: size * 0.3, fontWeight: 700, border: '3px solid rgba(255,255,255,.85)', boxSizing: 'border-box' }}>
      {team.shortName.slice(0, 3)}
    </span>
  )
}

const SHIELD = 'polygon(0 0, 100% 0, 100% 62%, 50% 100%, 0 62%)'

/** The team's heraldic shield badge for the Twin Shields top bar: a gold edge, its logo on white (or its short name in its colour). Taller than wide (size = width). */
export function TeamShield({ team, size }: { team: Pick<TeamLite, 'name' | 'shortName' | 'logoUrl' | 'primaryColor'>; size: number }) {
  const logo = assetUrl(team.logoUrl)
  const h = Math.round(size * 1.18)
  const edge = Math.max(3, Math.round(size * 0.05))
  return (
    <span data-testid="team-shield" style={{ width: size, height: h, flexShrink: 0, clipPath: SHIELD, background: 'linear-gradient(160deg, #fff3a3, #fde047 40%, #d4a017)', padding: edge, boxSizing: 'border-box', display: 'block', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,.35))' }}>
      <span style={{ width: '100%', height: '100%', clipPath: SHIELD, background: '#ffffff', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: h * 0.14, boxSizing: 'border-box' }}>
        {logo
          ? <img src={logo} alt="" style={{ width: size * 0.62, height: size * 0.62, objectFit: 'contain' }} />
          : <span className="font-display" style={{ fontSize: size * 0.3, fontWeight: 800, lineHeight: 1, marginTop: size * 0.08, color: team.primaryColor ?? '#0f172a' }}>{team.shortName.slice(0, 3)}</span>}
      </span>
    </span>
  )
}

/**
 * Twin Shields "flag tab": a slanted tab flush with the panel's outer edge, filled edge to edge with the team's flag. Team logos are
 * round flag badges (the circle ~80% of the image), so the logo is sized until the biggest rectangle of the tab's shape that fits
 * inside the circle fills the tab: the whole flag shows, with no circle edge or white. A team without a logo gets its two colours.
 */
export function TeamFlagTab({ team, side, width, height }: { team: Pick<TeamLite, 'name' | 'shortName' | 'logoUrl' | 'primaryColor' | 'secondaryColor'>; side: 'left' | 'right'; width: number; height: number }) {
  const logo = assetUrl(team.logoUrl)
  const clip = side === 'left' ? 'polygon(0 0, 100% 0, 80% 100%, 0 100%)' : 'polygon(20% 0, 100% 0, 100% 100%, 0 100%)'
  const primary = team.primaryColor ?? '#1e293b'
  const secondary = team.secondaryColor ?? '#ffffff'
  const theta = Math.atan2(height, width)
  const size = Math.max(width / Math.cos(theta), height / Math.sin(theta)) / 0.8
  return (
    <span data-testid="team-flag-tab" aria-label={team.name} style={{ position: 'relative', width, height, flexShrink: 0, clipPath: clip, overflow: 'hidden', display: 'block',
      background: `linear-gradient(180deg, ${primary} 0 50%, ${secondary} 50% 100%)` }}>
      {logo && <img src={logo} alt="" style={{ position: 'absolute', left: (width - size) / 2, top: (height - size) / 2, width: size, height: size, maxWidth: 'none', objectFit: 'contain' }} />}
    </span>
  )
}

/** A round player photo (or a silhouette when there is none), inside a coloured ring. */
export function PlayerAvatar({ photoUrl, size, ring, label }: { photoUrl: string | null | undefined; size: number; ring: string; label?: string }) {
  const url = assetUrl(photoUrl)
  return (
    <span style={{ width: size, height: size, flexShrink: 0, borderRadius: '50%', padding: Math.max(3, size * 0.03), background: ring, boxSizing: 'border-box', display: 'block' }}>
      <span style={{ width: '100%', height: '100%', borderRadius: '50%', overflow: 'hidden', background: 'linear-gradient(180deg, #e2e8f0, #94a3b8)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
        {url
          ? <img src={url} alt={label ?? ''} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }} />
          : (
            <svg width="86%" height="86%" viewBox="0 0 120 120" role="img" aria-label={label ? `No photo for ${label}` : 'No photo'}>
              <circle cx="60" cy="44" r="26" fill="#475569" /><path d="M14 120c6-30 24-42 46-42s40 12 46 42z" fill="#475569" />
            </svg>
          )}
      </span>
    </span>
  )
}

export function PlayerPhoto({ name, photoUrl, width, height }: { name: string; photoUrl: string | null; width: number; height: number }) {
  const url = assetUrl(photoUrl)
  if (url) return <img src={url} alt="" style={{ width, height, objectFit: 'contain', objectPosition: 'bottom left' }} />
  return (
    <span className="font-display" style={{ width: width * 0.7, height: width * 0.7, margin: `${height - width * 0.7}px 0 0 ${width * 0.1}px`, display: 'grid', placeItems: 'center', borderRadius: '50%', background: 'rgba(255,255,255,.2)', color: '#fff', fontSize: width * 0.26, fontWeight: 700 }}>
      {initials(name)}
    </span>
  )
}

export function BatIcon({ size = 36, color = '#fff' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4.5 19.5l9.2-9.2 2 2-9.2 9.2a1.4 1.4 0 01-2 0l-.1-.1a1.4 1.4 0 01.1-1.9z" fill={color} />
      <path d="M14.4 9.6l3.6-3.6a2 2 0 012.8 0 2 2 0 010 2.8l-3.6 3.6z" fill={color} opacity=".75" />
      <circle cx="19.5" cy="19.5" r="2" fill={color} />
    </svg>
  )
}
