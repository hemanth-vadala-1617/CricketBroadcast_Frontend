import type { MatchState } from '../../lib/types'

export type CardFormat = 'thumbnail' | 'square' | 'story'
export const FORMATS: Record<CardFormat, { label: string; w: number; h: number }> = {
  thumbnail: { label: 'Thumbnail 16:9', w: 1280, h: 720 },
  square: { label: 'Community post square', w: 1080, h: 1080 },
  story: { label: 'Story 9:16', w: 1080, h: 1920 },
}
export interface CardOptions { format: CardFormat; score: boolean; result: boolean; performers: boolean; channel: boolean; sponsors: boolean; extra: string; channelName: string; sponsorNames: string[] }

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Best batter (runs, then fewer balls) and best bowler (wickets, then fewer runs) across all innings. */
export function topPerformers(state: MatchState) {
  const bats = state.scorecard.flatMap((i) => i.batting).filter((b) => b.balls > 0)
  const bowls = state.scorecard.flatMap((i) => i.bowling).filter((b) => b.overs !== '0')
  const bat = [...bats].sort((a, b) => b.runs - a.runs || a.balls - b.balls)[0]
  const bowl = [...bowls].sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)[0]
  return {
    bat: bat ? { name: bat.name, line: `${bat.runs} (${bat.balls})` } : null,
    bowl: bowl ? { name: bowl.name, line: `${bowl.wickets}/${bowl.runs}` } : null,
  }
}

/** The card as an SVG document (own text and colours only, so it can be drawn to a PNG without any outside images). */
export function buildCardSvg(state: MatchState, o: CardOptions): string {
  const { w, h } = FORMATS[o.format]
  const tall = o.format === 'story'
  const cx = w / 2
  const a = state.theme.primaryColor || '#0f6b4f', b = state.theme.secondaryColor || '#7a1fa2', gold = state.theme.accentColor || '#ffd400'
  const done = state.status === 'Completed'
  const t = (x: number, y: number, size: number, text: string, fill = '#fff', weight = 800, anchor = 'middle') =>
    `<text x="${x}" y="${y}" font-family="Segoe UI, Arial, sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${esc(text)}</text>`
  const out: string[] = []
  const k = w / 1280                       // text scales with the width, positions with the height
  const Y = (f: number) => Math.round(h * f)
  out.push(t(cx, Y(tall ? 0.09 : 0.125), 46 * k, done ? 'FULL TIME' : 'MATCH UPDATE', gold, 800))
  out.push(t(cx, Y(tall ? 0.13 : 0.19), 28 * k, [state.tournamentName, state.venueName].filter(Boolean).join(' · '), '#e5e7eb', 600))
  if (o.score) {
    const inns = state.scorecard.filter((i) => !i.isSuperOver)
    inns.forEach((i, n) => {
      // wide cards put the two innings side by side, the story stacks them
      const x = tall || inns.length < 2 ? cx : w * (n === 0 ? 0.27 : 0.73)
      const y = tall ? Y(0.25 + n * 0.12) : Y(0.36)
      out.push(t(x, y, 66 * k, `${i.battingTeam.shortName}  ${i.runs}/${i.wickets}`, '#fff', 900))
      out.push(t(x, y + 40 * k, 26 * k, `${i.overs} overs`, '#d1d5db', 600))
    })
  }
  if (o.result && state.resultText) out.push(t(cx, Y(tall ? 0.5 : 0.56), 38 * k, state.resultText, gold, 800))
  if (o.performers) {
    const p = topPerformers(state)
    const items = [p.bat && { label: 'TOP BATTER', text: `${p.bat.name}  ${p.bat.line}` }, p.bowl && { label: 'TOP BOWLER', text: `${p.bowl.name}  ${p.bowl.line}` }].filter(Boolean) as { label: string; text: string }[]
    items.forEach((it, n) => {
      const x = tall || items.length < 2 ? cx : w * (n === 0 ? 0.27 : 0.73)
      const y = tall ? Y(0.6 + n * 0.12) : Y(0.68)
      out.push(t(x, y, 24 * k, it.label, '#d1d5db', 700)); out.push(t(x, y + 44 * k, 38 * k, it.text, '#fff', 800))
    })
  }
  if (o.extra.trim()) out.push(t(cx, Y(0.86), 34 * k, o.extra.trim(), '#fff', 700))
  if (o.sponsors && o.sponsorNames.length) out.push(t(cx, Y(0.925), 24 * k, o.sponsorNames.join('   ·   '), '#cbd5e1', 600))
  if (o.channel && o.channelName) out.push(t(40 * k, Y(0.97), 22 * k, o.channelName, gold, 800, 'start'))
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${esc(a)}"/><stop offset="1" stop-color="${esc(b)}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><rect width="${w}" height="${h}" fill="#000" opacity="0.28"/>${out.join('')}</svg>`
}

/** Draws the SVG to a PNG blob. */
export function svgToPng(svg: string, w: number, h: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = w; c.height = h
      const g = c.getContext('2d'); if (!g) { reject(new Error('Canvas not available')); return }
      g.drawImage(img, 0, 0, w, h)
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not make the image'))), 'image/png')
    }
    img.onerror = () => reject(new Error('Could not draw the card'))
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  })
}
