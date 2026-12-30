import type { ReactNode } from 'react'

/** The sidebar's cricket line icons, drawn like lucide's (24 px grid, currentColor) so they take the same size and colour classes. */
const icon = (children: ReactNode) => function CricketIcon({ className }: { className?: string }) {
  return <svg aria-hidden="true" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">{children}</svg>
}

export const ScoreboardIcon = icon(<><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M3 9h18M9 9v8M15 9v8M8 21v-4M16 21v-4" /></>)
export const BatBallIcon = icon(<><path d="M14.5 3.5l3 3L8 16l-3.5.5L5 13z" /><path d="M4.7 16.3L3 18" /><circle cx="17.5" cy="17.5" r="3" /></>)
export const JerseyIcon = icon(<path d="M8 3.5L3 6.5l2 4 2-1v11h10v-11l2 1 2-4-5-3c-.8 1.7-2.2 2.500-4 2.500S8.800 5.200 8 3.500z" />)
export const HelmetIcon = icon(<path d="M4 13a8 8 0 0 1 15.500-2.500H22M4 13v4.500h5V13zM9 13h11M9 17h8M13 13v4M17 13v4" />)
export const GroundIcon = icon(<><ellipse cx="12" cy="12" rx="9.500" ry="7.500" /><ellipse cx="12" cy="12" rx="5.500" ry="4.300" /><path d="M11 10h2v4h-2z" /></>)
export const StumpsIcon = icon(<path d="M7 6v14M12 6v14M17 6v14M6.500 4h5M12.500 4h5M4 20.500h16" />)

/** A red cricket ball with its white seam: marks something that is live. */
export function BallIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="11" fill="#c1272d" />
      <path d="M8 2.200c3 5.500 3 14 0 19.600M16 2.200c-3 5.500-3 14 0 19.600" fill="none" stroke="#fff" strokeWidth="1.700" strokeDasharray="1.800 1.600" />
    </svg>
  )
}

/** The ground seen from above, behind the sidebar: mown stripes, and the boundary and inner circle at the foot. */
export function GroundBackdrop() {
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 280 420" preserveAspectRatio="xMidYMax slice">
      <g className="sidebar-stripe">{[0, 80, 160, 240].map((x) => <rect key={x} x={x} width="40" height="420" />)}</g>
      <g fill="none" stroke="#f5c542" strokeWidth="2" opacity=".32">
        <ellipse cx="140" cy="420" rx="165" ry="92" />
        <ellipse cx="140" cy="420" rx="96" ry="62" strokeDasharray="7 7" />
      </g>
    </svg>
  )
}
