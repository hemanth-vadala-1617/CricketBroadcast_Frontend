import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Check, CircleAlert } from 'lucide-react'
import { Badge, Button, Card, ErrorState, Spinner } from '../../components/ui'
import { api, errorMessage } from '../../lib/api'
import { overlayUrl } from '../../lib/overlayUrl'
import { playSiren } from '../../lib/sound'
import { useLiveMatch } from '../../hooks/useLiveMatch'
import { useMatch } from '../../hooks/queries'
import { toast } from '../../store/useToast'
import type { MatchState } from '../../lib/types'
import { CopyField } from './MatchHub'
import { OBS_SETTINGS, streamChecklist } from './streamKit'

export default function StreamKitPage() {
  const { matchId } = useParams()
  const match = useMatch(matchId)
  const { state, status, apply } = useLiveMatch(matchId)
  const [logoSet, setLogoSet] = useState(false)
  const [soundTested, setSoundTested] = useState(false)
  const [testing, setTesting] = useState(false)

  useEffect(() => {
    let live = true
    api.get<{ logoUrl: string | null }>('/api/branding').then((b) => { if (live) setLogoSet(!!b.logoUrl) }).catch(() => undefined)
    return () => { live = false }
  }, [])

  if (match.isLoading) return <Spinner page />
  if (match.error || !match.data) return <ErrorState message={match.error ? errorMessage(match.error) : 'Match not found.'} onRetry={() => void match.refetch()} />
  const m = match.data
  const checks = streamChecklist({ squadSize: m.squadSize, tossDone: !!m.tossWinnerTeamId, logoSet, soundTested, connected: status === 'live' })
  const ready = checks.filter((c) => c.ok).length

  /** A short alert on the program, then gone, to see the overlay is wired up. */
  async function sendTest() {
    setTesting(true)
    const url = `/api/graphics/match/${m.id}/Alert`
    try {
      apply(await api.put<MatchState>(url, { isVisible: true, payload: { text: 'Test graphic. Everything is working.', tone: 'info' } }))
      toast.success('Test graphic on air for 5 seconds')
      await new Promise((r) => setTimeout(r, 5000))
    } catch (e) { toast.error(errorMessage(e)) } finally {
      try { apply(await api.put<MatchState>(url, { isVisible: false })) } catch { /* it was never shown */ }
      setTesting(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link to={`/admin/matches/${m.id}`} className="mb-1 inline-flex min-h-6 items-center gap-1 text-sm font-semibold text-brand hover:underline"><ArrowLeft className="size-4" aria-hidden />Match control</Link>
        <h1 className="text-2xl font-bold text-slate-900">Stream kit</h1>
        <p className="text-sm text-slate-500">Everything needed to go live, in one place. {state?.title ?? ''}</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">Overlay link</h2>
          <CopyField value={overlayUrl(m.id)} label="Overlay address" />
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={`${overlayUrl(m.id)}?bg=1`} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50">Open test overlay</a>
            <Button variant="secondary" loading={testing} onClick={() => void sendTest()}>Send test graphic</Button>
          </div>
          <h2 className="mb-1 mt-6 text-sm font-bold uppercase tracking-wide text-slate-500">OBS Browser Source settings</h2>
          <dl className="divide-y divide-slate-200 text-sm">
            {OBS_SETTINGS.map(([k, v]) => <div key={k} className="flex justify-between gap-3 py-2"><dt className="text-slate-600">{k}</dt><dd className="font-semibold text-slate-900">{v}</dd></div>)}
          </dl>
        </Card>
        <Card className="p-5">
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">Ready to stream?</h2>
          <p className="text-3xl font-bold text-slate-900" data-testid="kit-score">{ready} of {checks.length} ready</p>
          <div className="mb-3 mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-label="Ready" aria-valuemin={0} aria-valuemax={checks.length} aria-valuenow={ready}><div className="h-full bg-emerald-600" style={{ width: `${(ready / checks.length) * 100}%` }} /></div>
          <ul className="divide-y divide-slate-200">
            {checks.map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-2.5 text-sm">
                {c.ok ? <Check className="size-5 rounded-full bg-emerald-600 p-0.5 text-white" aria-label="Ready" /> : <CircleAlert className="size-5 text-amber-600" aria-label="Not ready" />}
                <span className="flex-1 text-slate-800">{c.label}</span>
                {!c.ok && c.action === 'logo' && <Link to={`/producer/${m.id}`} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50">Set logo</Link>}
                {c.action === 'sound' && <Button size="sm" variant="secondary" onClick={() => { playSiren(); setSoundTested(true) }}>Test sound</Button>}
                {!c.ok && !c.action && <Badge tone="amber">to do</Badge>}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}
