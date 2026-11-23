import { useMemo, useState } from 'react'
import { ChevronDown, Eye, Pencil, Plus, Swords, Trash2, Trophy } from 'lucide-react'
import { ActionMenu, Badge, Button, Field, FilterBar, ImageUpload, Input, NumberInput, PageHeader, SearchBox, Select, Table, Td, Textarea, Th, Truncate } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import type { CompetitionKind, MatchFormat, Tournament, TournamentInput } from '../../lib/types'
import { keys, useRules, useSaveMutation, useTeams, useThemes, useTournaments } from '../../hooks/queries'
import { toast } from '../../store/useToast'
import { DeleteDialog, EntityModal, FormGrid, ListCard } from './AdminKit'
import { rowClick } from './rowClick'
import { useDeleteFlow, useIsAdmin } from './adminHooks'
import TournamentViewModal from './TournamentViewModal'

const FORMATS: MatchFormat[] = ['T20', 'ODI', 'TEST', 'CUSTOM']
const STATUSES = ['Upcoming', 'Live', 'Completed']
const day = (iso: string) => iso.slice(0, 10)
const toIso = (d: string) => new Date(`${d}T00:00:00Z`).toISOString()

function TournamentModal({ tournament, initialKind = 'Tournament', onClose }: { tournament: Tournament | null; initialKind?: CompetitionKind; onClose: () => void }) {
  const rules = useRules()
  const themes = useThemes()
  const [form, setForm] = useState(() => {
    const today = new Date().toISOString().slice(0, 10)
    return {
    name: tournament?.name ?? '', shortName: tournament?.shortName ?? '', season: tournament?.season ?? String(new Date().getFullYear()),
    format: (tournament?.format ?? 'T20') as MatchFormat, startDate: tournament ? day(tournament.startDate) : today, endDate: tournament ? day(tournament.endDate) : today,
    status: tournament?.status ?? 'Upcoming', description: tournament?.description ?? '', logoUrl: tournament?.logoUrl ?? null,
    defaultMatchRulesId: tournament?.defaultMatchRulesId ?? '', overlayThemeId: tournament?.overlayThemeId ?? '',
    kind: (tournament?.kind ?? initialKind) as CompetitionKind, seriesMatches: tournament?.seriesMatches ?? 3,
    seriesTeamAId: tournament?.seriesTeamAId ?? '', seriesTeamBId: tournament?.seriesTeamBId ?? '',
    }
  })
  const teams = useTeams()
  const isSeries = form.kind === 'Series'
  const noun = isSeries ? 'series' : 'tournament'
  const [error, setError] = useState<string | null>(null)
  const save = useSaveMutation<TournamentInput>('/api/tournaments', [keys.tournaments])
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }))

  function submit() {
    if (!form.name.trim()) return setError(`Enter the ${noun} name.`)
    if (!form.shortName.trim()) return setError(isSeries ? 'Enter a short name (e.g. IND v AUS).' : 'Enter a short name (e.g. IPL).')
    if (!form.startDate || !form.endDate) return setError('Pick the start and end dates.')
    if (form.endDate < form.startDate) return setError('The end date is before the start date.')
    if (isSeries) {
      if (!form.seriesTeamAId || !form.seriesTeamBId) return setError('Choose the two teams of the series.')
      if (form.seriesTeamAId === form.seriesTeamBId) return setError('The two teams must be different.')
      if (!(form.seriesMatches >= 1 && form.seriesMatches <= 15)) return setError('A series has between 1 and 15 matches.')
    }
    setError(null)
    const body: TournamentInput = {
      name: form.name.trim(), shortName: form.shortName.trim(), season: form.season.trim(), format: form.format,
      startDate: toIso(form.startDate), endDate: toIso(form.endDate), logoUrl: form.logoUrl, status: form.status,
      description: form.description.trim() || null, defaultMatchRulesId: form.defaultMatchRulesId || null, overlayThemeId: form.overlayThemeId || null,
      kind: form.kind, seriesMatches: isSeries ? form.seriesMatches : null,
      seriesTeamAId: isSeries ? form.seriesTeamAId : null, seriesTeamBId: isSeries ? form.seriesTeamBId : null,
    }
    save.mutate({ id: tournament?.id, body }, {
      onSuccess: () => { toast.success(`${isSeries ? 'Series' : 'Tournament'} ${tournament ? 'updated' : 'created'}.`); onClose() },
      onError: (e) => setError(errorMessage(e)),
    })
  }

  return (
    <EntityModal title={tournament ? `Edit ${noun}` : `Create ${noun}`} size="lg" onClose={onClose} onSave={submit} saving={save.isPending} error={error}>
      <Field label="Type" hint={isSeries ? 'Two teams playing a set number of matches (e.g. 3 ODIs). The series score is kept for you.' : 'Many teams (IPL, World Cup, a league).'}>
        {(id) => (
          <div id={id} role="radiogroup" aria-label="Type" className="flex gap-2">
            {(['Tournament', 'Series'] as CompetitionKind[]).map((k) => (
              <button key={k} type="button" role="radio" aria-checked={form.kind === k} onClick={() => set('kind', k)}
                className={form.kind === k ? 'rounded-lg border-2 border-brand bg-brand/10 px-4 py-2 text-sm font-semibold text-slate-900' : 'rounded-lg border-2 border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50'}>
                {k}
              </button>
            ))}
          </div>
        )}
      </Field>
      {isSeries && (
        <FormGrid>
          <Field label="Team 1">{(id) => (
            <Select id={id} value={form.seriesTeamAId} onChange={(e) => set('seriesTeamAId', e.target.value)}>
              <option value="">Choose a team…</option>
              {(teams.data ?? []).filter((t) => t.id !== form.seriesTeamBId).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
          )}</Field>
          <Field label="Team 2">{(id) => (
            <Select id={id} value={form.seriesTeamBId} onChange={(e) => set('seriesTeamBId', e.target.value)}>
              <option value="">Choose a team…</option>
              {(teams.data ?? []).filter((t) => t.id !== form.seriesTeamAId).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
          )}</Field>
          <Field label="Number of matches" hint="e.g. 3 for a three-match ODI series.">
            {(id) => <NumberInput id={id} grouped={false} min={1} max={15} value={form.seriesMatches} onValueChange={(n) => set('seriesMatches', n)} />}
          </Field>
        </FormGrid>
      )}
      <FormGrid>
        <Field label="Name">{(id) => <Input id={id} autoFocus value={form.name} placeholder={isSeries ? 'e.g. India tour of Australia' : 'e.g. Indian Premier League'} onChange={(e) => set('name', e.target.value)} />}</Field>
        <Field label="Short name">{(id) => <Input id={id} value={form.shortName} maxLength={20} onChange={(e) => set('shortName', e.target.value)} />}</Field>
        <Field label="Season">{(id) => <Input id={id} value={form.season} onChange={(e) => set('season', e.target.value)} />}</Field>
        <Field label="Format">{(id) => <Select id={id} value={form.format} onChange={(e) => set('format', e.target.value as MatchFormat)}>{FORMATS.map((f) => <option key={f}>{f}</option>)}</Select>}</Field>
        <Field label="Start date">{(id) => <Input id={id} type="date" value={form.startDate} onChange={(e) => set('startDate', e.target.value)} />}</Field>
        <Field label="End date">{(id) => <Input id={id} type="date" value={form.endDate} min={form.startDate} onChange={(e) => set('endDate', e.target.value)} />}</Field>
        <Field label="Status">{(id) => <Select id={id} value={form.status} onChange={(e) => set('status', e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</Select>}</Field>
        <Field label="Default match rules" hint="Pre-fills new matches.">
          {(id) => (
            <Select id={id} value={form.defaultMatchRulesId} onChange={(e) => set('defaultMatchRulesId', e.target.value)}>
              <option value="">None</option>
              {(rules.data ?? []).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Overlay theme" hint="Colours and watermark for this tournament.">
          {(id) => (
            <Select id={id} value={form.overlayThemeId} onChange={(e) => set('overlayThemeId', e.target.value)}>
              <option value="">None</option>
              {(themes.data ?? []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
          )}
        </Field>
      </FormGrid>
      <Field label="Description">{(id) => <Textarea id={id} value={form.description} onChange={(e) => set('description', e.target.value)} />}</Field>
      <ImageUpload label="Logo" preset="logo" value={form.logoUrl} onChange={(v) => set('logoUrl', v)} />
    </EntityModal>
  )
}

export default function TournamentsPage() {
  const isAdmin = useIsAdmin()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [kind, setKind] = useState('')
  const [editing, setEditing] = useState<Tournament | 'new' | 'newSeries' | null>(null)
  const [viewing, setViewing] = useState<Tournament | null>(null)
  const tournaments = useTournaments()
  const rules = useRules()
  const themes = useThemes()
  const del = useDeleteFlow('/api/tournaments', [keys.tournaments], 'Tournament')

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (tournaments.data ?? []).filter((t) => (!q || `${t.name} ${t.shortName} ${t.season}`.toLowerCase().includes(q)) && (!status || t.status === status)
      && (!kind || (t.kind ?? 'Tournament') === kind))
  }, [tournaments.data, search, status, kind])
  const filtered = search !== '' || status !== '' || kind !== ''
  const ruleName = (id: string | null) => (rules.data ?? []).find((r) => r.id === id)?.name ?? '—'
  const themeName = (id: string | null) => (themes.data ?? []).find((t) => t.id === id)?.name ?? '—'

  return (
    <>
      <PageHeader title="Tournaments & series" subtitle="IPL, World Cup, and bilateral series (two teams, a set number of matches). Defaults here pre-fill each match."
        actions={isAdmin && (
          // one main action for the page: the menu opens the same form with Tournament or Series already chosen
          <ActionMenu label="Create" trigger={<><Plus className="size-4" aria-hidden />Create<ChevronDown className="size-4" aria-hidden /></>} items={[
            { label: 'Tournament', hint: 'Many teams: IPL, World Cup, a league', icon: <Trophy className="size-4 text-amber-600" aria-hidden />, onSelect: () => setEditing('new') },
            { label: 'Series', hint: 'Two teams, a set number of matches', icon: <Swords className="size-4 text-brand" aria-hidden />, onSelect: () => setEditing('newSeries') },
          ]} />
        )} />
      <FilterBar>
        <SearchBox value={search} onChange={setSearch} placeholder="Search tournaments and series…" />
        <Select aria-label="Filter by type" className="w-40" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">All types</option>
          <option value="Tournament">Tournaments</option>
          <option value="Series">Series</option>
        </Select>
        <Select aria-label="Filter by status" className="w-44" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </Select>
        {filtered && <Button variant="ghost" onClick={() => { setSearch(''); setStatus(''); setKind('') }}>Clear filters</Button>}
      </FilterBar>
      <ListCard loading={tournaments.isLoading} error={tournaments.error ? errorMessage(tournaments.error) : null} onRetry={() => void tournaments.refetch()}
        isEmpty={rows.length === 0} emptyTitle={filtered ? 'No tournaments match these filters.' : 'No tournaments yet.'} emptyHint={filtered ? undefined : 'Create one before scheduling matches.'}>
        <Table head={<tr><Th>Name</Th><Th>Type &amp; format</Th><Th>Dates</Th><Th>Rules</Th><Th>Theme</Th><Th>Status</Th><Th className="text-right">Actions</Th></tr>}>
          {rows.map((t) => (
            <tr key={t.id} className="cursor-pointer hover:bg-slate-50" onClick={rowClick(() => setViewing(t))}>
              <Td>
                <button type="button" onClick={() => setViewing(t)} title={t.name} className="block max-w-[16rem] truncate text-left font-semibold text-slate-900 hover:text-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand">{t.name}</button>
                <div className="text-xs text-slate-500">{t.shortName} · {t.season}</div>
                {t.standing && <div className="mt-0.5 text-xs font-semibold text-emerald-700" data-testid="series-score">{t.standing.text}</div>}
              </Td>
              <Td><div className="flex flex-wrap gap-1"><Badge tone={t.kind === 'Series' ? 'amber' : 'gray'}>{t.kind === 'Series' ? `Series · ${t.seriesMatches ?? '?'}` : 'Tournament'}</Badge><Badge tone="blue">{t.format}</Badge></div></Td>
              <Td className="whitespace-nowrap text-xs">{day(t.startDate)} → {day(t.endDate)}</Td>
              <Td><Truncate text={ruleName(t.defaultMatchRulesId)} max="max-w-[9rem]" /></Td>
              <Td><Truncate text={themeName(t.overlayThemeId)} max="max-w-[9rem]" /></Td>
              <Td><Badge tone={t.status === 'Live' ? 'green' : t.status === 'Completed' ? 'purple' : 'gray'}>{t.status}</Badge></Td>
              <Td className="text-right">
                <ActionMenu label={`Actions for ${t.name}`} items={[
                  { label: 'View', icon: <Eye className="size-4" aria-hidden />, onSelect: () => setViewing(t) },
                  { label: 'Edit', icon: <Pencil className="size-4" aria-hidden />, onSelect: () => setEditing(t), hidden: !isAdmin },
                  { label: 'Delete', icon: <Trash2 className="size-4" aria-hidden />, onSelect: () => del.ask(t.id, t.name), danger: true, hidden: !isAdmin },
                ]} />
              </Td>
            </tr>
          ))}
        </Table>
      </ListCard>
      {editing && <TournamentModal key={typeof editing === 'string' ? editing : editing.id} tournament={typeof editing === 'string' ? null : editing}
        initialKind={editing === 'newSeries' ? 'Series' : 'Tournament'} onClose={() => setEditing(null)} />}
      {viewing && <TournamentViewModal key={viewing.id} tournament={viewing} isAdmin={isAdmin} onClose={() => setViewing(null)} onEdit={() => { setEditing(viewing); setViewing(null) }} />}
      <DeleteDialog flow={del} noun="tournament" extra="A tournament that has matches cannot be deleted." />
    </>
  )
}

