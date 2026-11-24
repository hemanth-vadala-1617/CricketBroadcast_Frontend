/**
 * The channel's own branding, shipped with the app (public/branding) so a fresh install has it without any uploads.
 * A theme can still override each one (watermark image, watermark text, background).
 */
export const BRANDING = {
  channelName: 'Pavilion One',
  logoUrl: '/branding/pavilion-one-logo.png',
  backgroundUrl: '/branding/stadium-background.jpg',
} as const

/** Files bundled with the frontend itself (served by the frontend host, not the API). */
export const isBundledAsset = (url: string) => url.startsWith('/branding/')
