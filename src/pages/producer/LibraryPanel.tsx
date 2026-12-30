import { useState } from 'react'
import { Library as LibraryIcon, Plus, Trash2 } from 'lucide-react'
import { Button, Card, Field, Input } from '../../components/ui'
import { cn } from '../../lib/utils'
import { LIBRARY_KEY, EMPTY_LIBRARY, cleanLibrary, newId, sponsorsFromNames, type Library } from './library'
import { useLocal } from './useLocal'

type Tab = 'sponsors' | 'banners' | 'shoutouts'
const TABS: { id: Tab; label: string }[] = [{ id: 'sponsors', label: 'Sponsors' }, { id: 'banners', label: 'Banners' }, { id: 'shoutouts', label: 'Shoutouts' }]

/** Saved sponsor sets, banners and shout-out messages: typed once, picked from a list for every match. */
export function LibraryPanel({ onShow }: { onShow: (key: 'Sponsors' | 'Banner' | 'ChatShoutout', payload: Record<string, unknown>, title: string) => void }) {
  const [stored, setStored] = useLocal<unknown>(LIBRARY_KEY, EMPTY_LIBRARY)
  const lib = cleanLibrary(stored)
  const save = (next: Library) => setStored(next)
  const [tab, setTab] = useState<Tab>('sponsors')
  const [a, setA] = useState(''); const [b, setB] = useState(''); const [c, setC] = useState('')
  const reset = () => { setA(''); setB(''); setC('') }

  const savedSponsors = (): { name: string; logoUrl: string | null }[] => { try { const v = JSON.parse(localStorage.getItem('cs.sponsors') ?? '[]') as { name?: string; logoUrl?: string | null }[]; return v.filter((x) => x.name?.trim() || x.logoUrl).map((x) => ({ name: x.name?.trim() ?? '', logoUrl: x.logoUrl ?? null })) } catch { return [] } }

  const row = (key: string, title: string, sub: string, show: () => void, remove: () => void) => (
    <li key={key} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-3">
      <div className="min-w-0 flex-1"><div className="truncate font-semibold text-slate-900">{title}</div><div className="truncate text-sm text-slate-600">{sub}</div></div>
      <Button variant="success" size="sm" onClick={show}>Show</Button>
      <Button variant="ghost" size="sm" aria-label={`Delete ${title}`} onClick={remove}><Trash2 className="size-4" aria-hidden /></Button>
    </li>
  )

  return (
    <Card className="p-4" data-testid="library-panel">
      <h2 className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500"><LibraryIcon className="size-4" aria-hidden />Library</h2>
      <div className="mb-3 flex gap-2" role="tablist" aria-label="Library">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => { setTab(t.id); reset() }}
            className={cn('min-h-10 rounded-lg px-3 text-sm font-bold', tab === t.id ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-800 hover:bg-slate-300')}>{t.label}</button>
        ))}
      </div>

      {tab === 'sponsors' && (<>
        <ul className="mb-3 flex flex-col gap-2">
          {lib.sponsors.length === 0 && <li className="text-sm text-slate-500">No saved sponsor sets yet.</li>}
          {lib.sponsors.map((s) => row(s.id, s.name, s.items.map((i) => i.name || 'logo').join(', '), () => onShow('Sponsors', { heading: s.heading, items: s.items }, s.name), () => save({ ...lib, sponsors: lib.sponsors.filter((x) => x.id !== s.id) })))}
        </ul>
        <div className="flex flex-col gap-2 rounded-lg border border-dashed border-slate-300 p-3">
          <Field label="Set name">{(id) => <Input id={id} value={a} maxLength={30} onChange={(e) => setA(e.target.value)} placeholder="Title sponsors" />}</Field>
          <Field label="Sponsors" hint="Names separated by commas, or use the sponsors you showed last.">{(id) => <Input id={id} value={b} maxLength={120} onChange={(e) => setB(e.target.value)} placeholder="Pepsi, Dream11, Tata" />}</Field>
          <div className="flex flex-wrap gap-2">
            <Button disabled={!a.trim() || sponsorsFromNames(b).length === 0} onClick={() => { save({ ...lib, sponsors: [...lib.sponsors, { id: newId(), name: a.trim(), heading: '', items: sponsorsFromNames(b) }] }); reset() }}><Plus className="size-4" aria-hidden />Save set</Button>
            <Button variant="secondary" disabled={!a.trim() || savedSponsors().length === 0} onClick={() => { let heading = ''; try { heading = JSON.parse(localStorage.getItem('cs.sponsors.heading') ?? '""') as string } catch { /* none */ } save({ ...lib, sponsors: [...lib.sponsors, { id: newId(), name: a.trim(), heading, items: savedSponsors() }] }); reset() }}>Save the ones I showed last (with logos)</Button>
          </div>
        </div>
      </>)}

      {tab === 'banners' && (<>
        <ul className="mb-3 flex flex-col gap-2">
          {lib.banners.length === 0 && <li className="text-sm text-slate-500">No saved banners yet.</li>}
          {lib.banners.map((x) => row(x.id, x.text || 'Image banner', x.imageUrl ? 'with image' : 'text only', () => onShow('Banner', { text: x.text, imageUrl: x.imageUrl }, 'Banner'), () => save({ ...lib, banners: lib.banners.filter((y) => y.id !== x.id) })))}
        </ul>
        <div className="flex flex-col gap-2 rounded-lg border border-dashed border-slate-300 p-3">
          <Field label="Banner text">{(id) => <Input id={id} value={a} maxLength={80} onChange={(e) => setA(e.target.value)} placeholder="Happy Independence Day" />}</Field>
          <div><Button disabled={!a.trim()} onClick={() => { save({ ...lib, banners: [...lib.banners, { id: newId(), text: a.trim(), imageUrl: null }] }); reset() }}><Plus className="size-4" aria-hidden />Save banner</Button></div>
        </div>
      </>)}

      {tab === 'shoutouts' && (<>
        <ul className="mb-3 flex flex-col gap-2">
          {lib.shoutouts.length === 0 && <li className="text-sm text-slate-500">No saved shoutouts yet.</li>}
          {lib.shoutouts.map((x) => row(x.id, x.message, `From ${x.name}`, () => onShow('ChatShoutout', { name: x.name, message: x.message }, 'Shoutout'), () => save({ ...lib, shoutouts: lib.shoutouts.filter((y) => y.id !== x.id) })))}
        </ul>
        <div className="flex flex-col gap-2 rounded-lg border border-dashed border-slate-300 p-3">
          <Field label="Shown as">{(id) => <Input id={id} value={a} maxLength={40} onChange={(e) => setA(e.target.value)} placeholder="Your channel name" />}</Field>
          <Field label="Message">{(id) => <Input id={id} value={c} maxLength={140} onChange={(e) => setC(e.target.value)} placeholder="Thanks for watching! Please like and subscribe" />}</Field>
          <div><Button disabled={!a.trim() || !c.trim()} onClick={() => { save({ ...lib, shoutouts: [...lib.shoutouts, { id: newId(), name: a.trim(), message: c.trim() }] }); reset() }}><Plus className="size-4" aria-hidden />Save shoutout</Button></div>
        </div>
      </>)}
    </Card>
  )
}
