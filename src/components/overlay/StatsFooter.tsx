import type { MatchState } from '../../lib/types'
import { footerTiles } from './twinShields'

export const FOOTER_H = 72

/** Each tile's glow colour, and how much of the row it takes. */
const LOOK: Record<string, { color: string; grow: number }> = {
  out: { color: '#ef4444', grow: 1.5 },
  next: { color: '#3b82f6', grow: 1.5 },
  recent: { color: '#22d3ee', grow: 1 },
  boundaries: { color: '#3b82f6', grow: 1.1 },
  extras: { color: '#a855f7', grow: 0.6 },
}
const CHIP: Record<string, string> = { '4s': '#2563eb', '6s': '#f59e0b' }

/**
 * Twin Shields bottom bar: a row of separate rounded tiles on dark navy, each with a glowing coloured border, a small label on top
 * and the figure under it (the dismissed batter's runs in gold, boundaries as 4s / 6s badges).
 */
export function StatsFooter({ state }: { state: MatchState }) {
  const tiles = footerTiles(state)
  if (tiles.length === 0) return null
  const accent = state.theme.accentColor
  return (
    <div data-testid="stats-footer" style={{ position: 'absolute', left: 40, right: 40, bottom: 6, height: FOOTER_H - 10, display: 'flex', gap: 12, color: '#fff' }}>
      {tiles.map((t) => {
        const { color, grow } = LOOK[t.key] ?? { color: '#64748b', grow: 1 }
        return (
          <div key={t.key} data-testid={`tile-${t.key}`} style={{
            flex: grow, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, padding: '0 14px', boxSizing: 'border-box',
            borderRadius: 12, border: `2px solid ${color}`, background: 'linear-gradient(180deg, #16213f, #0a1024)',
            boxShadow: `0 0 12px color-mix(in srgb, ${color} 55%, transparent), inset 0 0 14px color-mix(in srgb, ${color} 30%, transparent), 0 6px 14px rgba(0,0,0,.45)`,
          }}>
            <span className="font-display" style={{ fontSize: 15, fontWeight: 700, letterSpacing: 2, color: '#e2e8f0', lineHeight: 1, textShadow: '0 1px 2px rgba(0,0,0,.6)' }}>{t.label}</span>
            {t.chips ? (
              <span style={{ display: 'flex', gap: 10 }}>
                {t.chips.map((c) => (
                  <span key={c.label} className="font-display" style={{ display: 'flex', alignItems: 'center', borderRadius: 6, overflow: 'hidden', border: `1px solid ${CHIP[c.label] ?? color}`, fontSize: 24, fontWeight: 700, lineHeight: 1 }}>
                    <span style={{ padding: '3px 7px', background: CHIP[c.label] ?? color, color: c.label === '6s' ? '#111' : '#fff', fontSize: 18 }}>{c.label}</span>
                    <span style={{ padding: '3px 9px' }}>{c.value}</span>
                  </span>
                ))}
              </span>
            ) : (
              <span className="font-display" style={{ maxWidth: '100%', fontSize: 28, fontWeight: 700, lineHeight: 1.1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', textTransform: 'uppercase', textShadow: '0 2px 3px rgba(0,0,0,.6)' }}>
                {t.main !== undefined ? <>{t.main} <span style={{ color: accent }}>{t.highlight}</span></> : t.value}
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}
