import type { MatchState } from '../../lib/types'
import { assetUrl } from '../../lib/utils'
import { BRANDING } from '../../lib/branding'

/** The channel's round logo badge, at the right end of the LIVE row (LIVE sits just left of it). */
export const LOGO_SIZE = 60

/** The theme's watermark image (or, failing that, its logo); the channel's own Pavilion One logo when the theme has neither. */
export function channelLogoUrl(state: MatchState): string {
  return state.theme.watermarkUrl ?? state.theme.logoUrl ?? BRANDING.logoUrl
}

/** Your channel's logo as a small round badge (e.g. Pavilion One), shown whenever the theme has one. */
export function ChannelLogo({ state }: { state: MatchState }) {
  const url = channelLogoUrl(state)
  return (
    <div data-testid="channel-logo" style={{
      width: LOGO_SIZE, height: LOGO_SIZE, flexShrink: 0,
      borderRadius: '50%', overflow: 'hidden', background: '#ffffff', boxShadow: '0 4px 14px rgba(0,0,0,.5), 0 0 0 2px rgba(255,255,255,.25)',
    }}>
      <img src={assetUrl(url)} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} />
    </div>
  )
}
