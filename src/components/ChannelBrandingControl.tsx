import { useEffect, useState } from 'react'
import { api, errorMessage } from '../lib/api'
import { BRANDING } from '../lib/branding'
import { toast } from '../store/useToast'
import { Button, Field, ImageUpload, Input } from './ui'

interface Branding { logoUrl: string | null; channelName: string | null }

/**
 * Your YouTube channel's logo (the round badge beside LIVE) and watermark text (beside SUBSCRIBE).
 * One setting for every match; Save puts it on air at once. Left empty, the theme's or the built-in Pavilion One is used.
 */
export function ChannelBrandingControl() {
  const [logo, setLogo] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let live = true
    api.get<Branding>('/api/branding')
      .then((b) => { if (live) { setLogo(b.logoUrl); setName(b.channelName ?? ''); setLoaded(true) } })
      .catch((e) => { if (live) toast.error(errorMessage(e)) })
    return () => { live = false }
  }, [])

  async function save() {
    setSaving(true)
    try {
      const b = await api.put<Branding>('/api/branding', { logoUrl: logo, channelName: name.trim() || null })
      setLogo(b.logoUrl); setName(b.channelName ?? '')
      toast.success('Channel logo and watermark saved')
    } catch (e) { toast.error(errorMessage(e)) } finally { setSaving(false) }
  }

  return (
    <div className="flex flex-col gap-3" data-testid="channel-branding-control">
      <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">Channel logo and watermark</h2>
      <ImageUpload label="Channel logo" preset="channelLogo" value={logo} onChange={setLogo} hint="Shown as a round badge at the top right. Empty = the built-in logo." />
      <Field label="Watermark text" hint="Shown beside SUBSCRIBE at the top left.">{(id) => <Input id={id} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder={BRANDING.channelName} />}</Field>
      <div><Button variant="success" disabled={!loaded} loading={saving} onClick={() => void save()}>Save branding</Button></div>
      <p className="text-xs text-slate-500">Applies to every match.</p>
    </div>
  )
}
