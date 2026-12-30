import { useState } from 'react'
import { Pencil, Plus, Radio } from 'lucide-react'
import { Badge, Button, Card, Checkbox, Field, Input, Modal, Select } from '../../components/ui'
import type { GraphicKey, MatchState } from '../../lib/types'
import { SCENE_GRAPHICS, activeScene, graphicLabel, saveScenes, type Scene } from './scenes'

const keyCap = 'inline-flex min-w-5 items-center justify-center rounded-md border border-b-2 border-slate-300 bg-white px-1.5 py-0.5 text-xs font-bold text-slate-800'

function SceneEditor({ scene, scenes, onSave, onDelete, onClose }: { scene: Scene; scenes: Scene[]; onSave: (s: Scene) => void; onDelete?: () => void; onClose: () => void }) {
  const [name, setName] = useState(scene.name)
  const [graphics, setGraphics] = useState<GraphicKey[]>(scene.graphics)
  const [hideOthers, setHideOthers] = useState(scene.hideOthers)
  const [key, setKey] = useState<number | null>(scene.key)
  const taken = (n: number) => scenes.find((s) => s.key === n && s.id !== scene.id)
  const toggle = (g: GraphicKey) => setGraphics((cur) => (cur.includes(g) ? cur.filter((x) => x !== g) : [...cur, g]))
  const valid = name.trim().length > 0 && graphics.length > 0
  return (
    <Modal open onClose={onClose} title={scene.name ? 'Edit scene' : 'New scene'} size="lg" footer={<>
      {onDelete && <Button variant="danger" className="mr-auto" onClick={onDelete}>Delete scene</Button>}
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      <Button disabled={!valid} onClick={() => onSave({ ...scene, name: name.trim(), graphics, hideOthers, key })}>Save scene</Button>
    </>}>
      <div className="flex flex-col gap-4">
        <Field label="Name">{(id) => <Input id={id} value={name} maxLength={30} onChange={(e) => setName(e.target.value)} />}</Field>
        <fieldset>
          <legend className="mb-1 text-sm font-semibold text-slate-700">Graphics in this scene</legend>
          <div className="grid gap-x-4 gap-y-1 sm:grid-cols-3">
            {SCENE_GRAPHICS.map((g) => <Checkbox key={g.key} label={g.label} checked={graphics.includes(g.key)} onChange={() => toggle(g.key)} className="min-h-9" />)}
          </div>
          <p className="mt-1 text-xs text-slate-500">Poll, Sponsors, Social handles and Banner use what you typed for them last. Set them up below first.</p>
        </fieldset>
        <Field label="Shortcut" hint={key && taken(key) ? `Shift+${key} moves from ${taken(key)!.name} to this scene.` : 'Press Shift and the number to switch to this scene.'}>
          {(id) => (
            <Select id={id} value={key ?? ''} onChange={(e) => setKey(e.target.value ? Number(e.target.value) : null)}>
              <option value="">None</option>
              {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>Shift + {n}</option>)}
            </Select>
          )}
        </Field>
        <Checkbox label="Hide the graphics this scene does not use" checked={hideOthers} onChange={(e) => setHideOthers(e.target.checked)} />
      </div>
    </Modal>
  )
}

export function ScenePanel({ graphics, scenes, setScenes, busy, onPlay }: {
  graphics: MatchState['graphics']; scenes: Scene[]; setScenes: (s: Scene[]) => void; busy: boolean; onPlay: (s: Scene) => void
}) {
  const [editing, setEditing] = useState<{ scene: Scene; isNew: boolean } | null>(null)
  const active = activeScene(scenes, graphics)

  const commit = (next: Scene[]) => { setScenes(next); saveScenes(next) }
  const save = (s: Scene) => {
    // a shortcut belongs to one scene: giving it here takes it from the other
    const others = scenes.map((o) => (o.id !== s.id && s.key !== null && o.key === s.key ? { ...o, key: null } : o))
    commit(others.some((o) => o.id === s.id) ? others.map((o) => (o.id === s.id ? s : o)) : [...others, s])
    setEditing(null)
  }
  const newScene = (graphicsOn: GraphicKey[], name: string): Scene => ({ id: `s${Date.now().toString(36)}`, name, graphics: graphicsOn, hideOthers: true, key: null })
  const onAirNow = SCENE_GRAPHICS.filter((g) => graphics[g.key]?.isVisible).map((g) => g.key)

  return (
    <Card className="p-4">
      <h2 className="mb-1 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500"><Radio className="size-4" aria-hidden />Scenes<Badge tone={active ? 'green' : 'gray'}>{active ? active.name : 'custom look'}</Badge></h2>
      <p className="mb-3 text-xs text-slate-500">One tap puts several graphics on air together. The ones a scene does not use are hidden.</p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {scenes.map((s) => {
          const on = active?.id === s.id
          return (
            <li key={s.id} className={`flex flex-col rounded-xl border-2 p-3 ${on ? 'border-emerald-600 bg-emerald-50' : 'border-slate-200 bg-white'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-bold text-slate-900">{s.name}</span>
                {on ? <Badge tone="green">ON AIR</Badge> : s.key ? <span className={keyCap} title={`Shift + ${s.key}`}>Shift+{s.key}</span> : null}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">{s.graphics.map((g) => <span key={g} className={`rounded-full px-2 py-0.5 text-xs font-semibold ${on ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'}`}>{graphicLabel(g)}</span>)}</div>
              <div className="mt-auto flex gap-2 pt-3">
                <Button size="lg" variant="success" className="flex-1" disabled={on || busy} onClick={() => onPlay(s)}>{on ? 'Showing now' : 'Go on air'}</Button>
                <Button size="lg" variant="secondary" aria-label={`Edit scene ${s.name}`} onClick={() => setEditing({ scene: s, isNew: false })}><Pencil className="size-4" aria-hidden /></Button>
              </div>
            </li>
          )
        })}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => setEditing({ scene: newScene([], ''), isNew: true })}><Plus className="size-4" aria-hidden />New scene</Button>
        <Button variant="secondary" disabled={onAirNow.length === 0} onClick={() => setEditing({ scene: newScene(onAirNow, 'My scene'), isNew: true })}>Save current look as a scene</Button>
      </div>
      {editing && (
        <SceneEditor
          scene={editing.scene} scenes={scenes} onSave={save} onClose={() => setEditing(null)}
          onDelete={editing.isNew || scenes.length <= 1 ? undefined : () => { commit(scenes.filter((s) => s.id !== editing.scene.id)); setEditing(null) }}
        />
      )}
    </Card>
  )
}
