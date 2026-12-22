import type { CSSProperties } from 'react'
import type { GraphicKey, MatchState } from '../../lib/types'
import { assetUrl, initials } from '../../lib/utils'

const payload = (state: MatchState, key: GraphicKey): Record<string, unknown> | null => state.graphics[key]?.payload ?? null
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
const shadow = 'drop-shadow(0 16px 34px rgba(0,0,0,.6))'

/** Super Chat (paid comment) or a new channel member: a card in the centre, lower third. */
export function SuperChatCard({ state }: { state: MatchState }) {
  const p = payload(state, 'SuperChat')
  const name = str(p?.name)
  if (!p || !name) return null
  const member = p.kind === 'member'
  const amount = str(p.amount)
  const message = str(p.message)
  const head = member ? '#0f9d58' : '#f5b301'
  const body = member ? '#0b7a43' : '#e8a200'
  return (
    <div data-testid="super-chat" data-kind={member ? 'member' : 'superchat'} style={{ position: 'absolute', left: '50%', bottom: 300, transform: 'translateX(-50%)', width: 980, filter: shadow, color: member ? '#fff' : '#1a1200' }}>
      <div className="font-display" style={{ display: 'flex', alignItems: 'center', gap: 24, padding: '16px 28px', background: head, borderRadius: message ? '20px 20px 0 0' : 20 }}>
        <div style={{ width: 84, height: 84, borderRadius: '50%', background: 'rgba(255,255,255,.9)', color: '#222', display: 'grid', placeItems: 'center', fontSize: 38, fontWeight: 700, flex: 'none' }}>{initials(name)}</div>
        <div style={{ flex: 1, minWidth: 0, textTransform: 'uppercase', lineHeight: 1.05 }}>
          <div style={{ fontSize: 24, fontWeight: 600, letterSpacing: 5, opacity: .85 }}>{member ? 'NEW MEMBER · WELCOME!' : 'SUPER CHAT'}</div>
          <div style={{ fontSize: 58, fontWeight: 700, letterSpacing: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{name}</div>
        </div>
        {!member && amount && <div data-testid="super-chat-amount" style={{ fontSize: 66, fontWeight: 800, letterSpacing: 1, whiteSpace: 'nowrap' }}>{amount}</div>}
        {member && <svg width="76" height="76" viewBox="0 0 24 24" aria-hidden fill="#fff"><path d="m12 2 2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.3 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z" /></svg>}
      </div>
      {message && <div style={{ padding: '16px 28px 20px', background: body, borderRadius: '0 0 20px 20px', font: '600 38px/1.25 system-ui, sans-serif' }}>{message}</div>}
    </div>
  )
}

/** A viewer's comment picked from the chat, shown like a speech bubble. */
export function ChatShoutoutCard({ state }: { state: MatchState }) {
  const p = payload(state, 'ChatShoutout')
  const name = str(p?.name), message = str(p?.message)
  if (!p || !name || !message) return null
  const accent = state.theme.accentColor
  return (
    <div data-testid="chat-shoutout" style={{ position: 'absolute', left: '50%', bottom: 300, transform: 'translateX(-50%)', width: 1000, display: 'flex', alignItems: 'flex-end', gap: 20, filter: shadow }}>
      <div className="font-display" style={{ width: 96, height: 96, borderRadius: '50%', flex: 'none', background: accent, color: '#000', display: 'grid', placeItems: 'center', fontSize: 44, fontWeight: 700, border: '4px solid #fff' }}>{initials(name)}</div>
      <div style={{ position: 'relative', flex: 1, minWidth: 0, background: 'rgba(255,255,255,.97)', color: '#0c1838', borderRadius: '28px 28px 28px 4px', padding: '14px 30px 18px', border: `4px solid ${accent}` }}>
        <div className="font-display" style={{ fontSize: 30, fontWeight: 700, letterSpacing: 3, textTransform: 'uppercase', color: '#b8260f' }}>{name} <span style={{ color: '#555', fontWeight: 500, letterSpacing: 2 }}>· in the chat</span></div>
        <div style={{ font: '600 44px/1.2 system-ui, sans-serif' }}>{message}</div>
      </div>
    </div>
  )
}

interface PollOption { label: string; votes: number }
export function pollOptions(p: Record<string, unknown> | null): PollOption[] {
  const raw = Array.isArray(p?.options) ? (p!.options as unknown[]) : []
  return raw.flatMap((o) => {
    if (!o || typeof o !== 'object') return []
    const r = o as Record<string, unknown>
    const label = str(r.label)
    return label ? [{ label, votes: typeof r.votes === 'number' && r.votes > 0 ? r.votes : 0 }] : []
  })
}

/** "Who wins today?" with up to four options; vote bars fill in once you type votes. */
export function PollCard({ state }: { state: MatchState }) {
  const p = payload(state, 'Poll')
  const question = str(p?.question)
  const options = pollOptions(p)
  if (!p || !question || options.length < 2) return null
  const total = options.reduce((s, o) => s + o.votes, 0)
  const { theme } = state
  return (
    <div data-testid="poll-card" style={{ position: 'absolute', left: 40, top: 298, width: 700, color: '#fff', filter: shadow }}>
      <div style={{ border: `3px solid ${theme.accentColor}`, borderRadius: 16, overflow: 'hidden', background: `linear-gradient(160deg, color-mix(in srgb, ${theme.primaryColor} 55%, #04102e), #04102e 75%)` }}>
        <div className="font-display" style={{ padding: '6px 24px', background: theme.accentColor, color: '#000', fontSize: 28, fontWeight: 700, letterSpacing: 5 }}>LIVE POLL</div>
        <div className="font-display" style={{ padding: '14px 24px 8px', fontSize: 42, fontWeight: 700, lineHeight: 1.12, textTransform: 'uppercase' }}>{question}</div>
        <div style={{ padding: '4px 24px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {options.map((o, i) => {
            const pct = total > 0 ? Math.round((o.votes / total) * 100) : 0
            return (
              <div key={i} data-testid="poll-option" style={{ position: 'relative', height: 62, borderRadius: 10, background: 'rgba(255,255,255,.14)', overflow: 'hidden' }}>
                {total > 0 && <div style={{ position: 'absolute', inset: '0 auto 0 0', width: `${pct}%`, background: theme.accentColor, opacity: .85, transition: 'width 600ms ease' }} />}
                <div className="font-display" style={{ position: 'relative', height: '100%', display: 'flex', alignItems: 'center', gap: 16, padding: '0 18px', fontSize: 34, fontWeight: 600, letterSpacing: 1, textTransform: 'uppercase', color: total > 0 && pct > 55 ? '#000' : '#fff' }}>
                  <span style={{ width: 40, height: 40, borderRadius: '50%', background: '#fff', color: '#000', display: 'grid', placeItems: 'center', fontSize: 26, fontWeight: 800, flex: 'none' }}>{String.fromCharCode(65 + i)}</span>
                  <span style={{ flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{o.label}</span>
                  {total > 0 && <b data-testid="poll-pct">{pct}%</b>}
                </div>
              </div>
            )
          })}
          {total > 0 && <div className="font-display" style={{ fontSize: 24, letterSpacing: 3, color: 'rgba(255,255,255,.7)' }}>{total.toLocaleString('en-US')} VOTES</div>}
        </div>
      </div>
    </div>
  )
}

interface Sponsor { name: string; logoUrl: string | null }
export function sponsorItems(p: Record<string, unknown> | null): Sponsor[] {
  const raw = Array.isArray(p?.items) ? (p!.items as unknown[]) : []
  return raw.flatMap((o) => {
    if (!o || typeof o !== 'object') return []
    const r = o as Record<string, unknown>
    const name = str(r.name), logo = str(r.logoUrl)
    return name || logo ? [{ name, logoUrl: logo || null }] : []
  })
}

/** A strip of sponsor logos (or names) across the picture, below the top cards and above the player cards. */
export function SponsorStrip({ state }: { state: MatchState }) {
  const p = payload(state, 'Sponsors')
  const items = sponsorItems(p)
  if (!p || items.length === 0) return null
  const heading = str(p.heading) || 'PROUDLY SUPPORTED BY'
  return (
    <div data-testid="sponsor-strip" style={{ position: 'absolute', left: 0, right: 0, top: 690, height: 96, display: 'flex', alignItems: 'center', gap: 40, padding: '0 40px', background: 'linear-gradient(90deg, rgba(4,10,30,.92), rgba(4,10,30,.82))', borderTop: `4px solid ${state.theme.accentColor}`, borderBottom: `4px solid ${state.theme.accentColor}`, filter: shadow }}>
      <div className="font-display" style={{ flex: 'none', fontSize: 28, fontWeight: 700, letterSpacing: 5, color: state.theme.accentColor, textTransform: 'uppercase' }}>{heading}</div>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-around', gap: 30, minWidth: 0 }}>
        {items.map((s, i) => (
          <div key={i} data-testid="sponsor-item" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 72, padding: '0 22px', borderRadius: 12, background: s.logoUrl ? 'rgba(255,255,255,.95)' : 'transparent', minWidth: 0 }}>
            {s.logoUrl
              ? <img src={assetUrl(s.logoUrl)} alt={s.name} style={{ maxHeight: 56, maxWidth: 260, objectFit: 'contain' }} />
              : <span className="font-display" style={{ fontSize: 40, fontWeight: 700, letterSpacing: 3, color: '#fff', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{s.name}</span>}
          </div>
        ))}
      </div>
    </div>
  )
}

export const PLATFORMS: Record<string, { label: string; short: string; color: string }> = {
  youtube: { label: 'YouTube', short: 'YT', color: '#e62117' },
  instagram: { label: 'Instagram', short: 'IG', color: '#c13584' },
  facebook: { label: 'Facebook', short: 'FB', color: '#1877f2' },
  x: { label: 'X', short: 'X', color: '#111111' },
  whatsapp: { label: 'WhatsApp', short: 'WA', color: '#25d366' },
  telegram: { label: 'Telegram', short: 'TG', color: '#229ed9' },
}
interface Handle { platform: string; handle: string }
export function socialItems(p: Record<string, unknown> | null): Handle[] {
  const raw = Array.isArray(p?.items) ? (p!.items as unknown[]) : []
  return raw.flatMap((o) => {
    if (!o || typeof o !== 'object') return []
    const r = o as Record<string, unknown>
    const platform = str(r.platform), handle = str(r.handle)
    return platform in PLATFORMS && handle ? [{ platform, handle }] : []
  })
}

/** "Follow us" with the channel's handles, on the right under the score bar. */
export function SocialCard({ state }: { state: MatchState }) {
  const p = payload(state, 'SocialHandles')
  const items = socialItems(p)
  if (!p || items.length === 0) return null
  const { theme } = state
  const row: CSSProperties = { display: 'flex', alignItems: 'center', gap: 20, padding: '10px 24px' }
  return (
    <div data-testid="social-card" style={{ position: 'absolute', right: 40, top: 298, width: 560, color: '#fff', filter: shadow }}>
      <div style={{ border: `3px solid ${theme.accentColor}`, borderRadius: 16, overflow: 'hidden', background: `linear-gradient(160deg, color-mix(in srgb, ${theme.primaryColor} 55%, #04102e), #04102e 75%)` }}>
        <div className="font-display" style={{ padding: '6px 24px', background: theme.accentColor, color: '#000', fontSize: 28, fontWeight: 700, letterSpacing: 5 }}>FOLLOW US</div>
        <div style={{ padding: '8px 0 10px' }}>
          {items.map((h, i) => {
            const pl = PLATFORMS[h.platform]
            return (
              <div key={i} data-testid="social-row" style={row}>
                <span className="font-display" style={{ width: 62, height: 62, borderRadius: 16, background: pl.color, display: 'grid', placeItems: 'center', fontSize: 26, fontWeight: 800, flex: 'none', border: '2px solid rgba(255,255,255,.5)' }}>{pl.short}</span>
                <span className="font-display" style={{ flex: 1, minWidth: 0, fontSize: 40, fontWeight: 600, letterSpacing: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{h.handle}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
