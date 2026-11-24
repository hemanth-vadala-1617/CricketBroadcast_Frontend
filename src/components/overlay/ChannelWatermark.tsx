import type { MatchState } from '../../lib/types'
import { BRANDING } from '../../lib/branding'
import { TIMELINE_H, TIMELINE_TOP } from './TimelineBar'

/**
 * YouTube-style "● SUBSCRIBE" tag with the channel name as a soft watermark beside it (the theme's watermark text, else PAVILION ONE),
 * top left, just under the over timeline (the new-batter card covers it while it shows). Pop-up panels cover it.
 */
export function ChannelWatermark({ state }: { state: MatchState }) {
  const name = state.theme.watermarkText?.trim() || BRANDING.channelName
  return (
    <div data-testid="channel-watermark" className="font-display" style={{ position: 'absolute', left: 40, top: TIMELINE_TOP + TIMELINE_H + 24, display: 'flex', alignItems: 'center', gap: 16 }}>
      <style>{'@keyframes sub-pulse { 0%, 82%, 100% { transform: scale(1) } 88% { transform: scale(1.08) } 94% { transform: scale(.98) } }'}</style>
      <span data-testid="subscribe-tag" style={{ height: 38, display: 'flex', alignItems: 'center', gap: 10, padding: '0 16px 0 12px', borderRadius: 19, background: '#ffffff', color: '#0f0f0f', fontSize: 22, fontWeight: 800, letterSpacing: 2, boxShadow: '0 4px 14px rgba(0,0,0,.4)', animation: 'sub-pulse 6s ease-in-out infinite' }}>
        <span aria-hidden style={{ width: 18, height: 18, borderRadius: '50%', background: '#ff0000' }} />
        SUBSCRIBE
      </span>
      <span data-testid="channel-name" style={{ fontSize: 34, fontWeight: 700, letterSpacing: 6, textTransform: 'uppercase', color: 'rgba(255,255,255,.6)', textShadow: '0 2px 6px rgba(0,0,0,.6)', whiteSpace: 'nowrap' }}>{name}</span>
    </div>
  )
}
