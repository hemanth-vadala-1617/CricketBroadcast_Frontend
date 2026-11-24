import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Keyboard, LogOut, Monitor, PanelLeft, Palette, UserRound } from 'lucide-react'
import { Button, Card, Checkbox, PageHeader } from '../../components/ui'
import ThemeToggle from '../../components/ThemeToggle'
import { useAuthStore } from '../../store/useAuthStore'
import { getReduceMotion, resetSidebarSections, setReduceMotion } from '../../lib/prefs'
import { shortcutLabel } from '../../layouts/shortcut'
import { toast } from '../../store/useToast'
import { initials } from '../../lib/utils'

function Section({ icon: Icon, title, hint, children }: { icon: typeof Palette; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <Card className="fx-rise p-5">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#0c1838] text-[#f5c542]"><Icon className="size-[18px]" aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold text-slate-900">{title}</h2>
          {hint && <p className="mt-0.5 text-sm text-slate-600">{hint}</p>}
          <div className="mt-4">{children}</div>
        </div>
      </div>
    </Card>
  )
}

/** Account settings: who is signed in, the look of the app, motion, the sidebar, keyboard shortcuts and sign out. All choices are kept in this browser. */
export default function AccountPage() {
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()
  const [reduce, setReduce] = useState(getReduceMotion)
  const name = user?.email?.split('@')[0] ?? ''

  return (
    <>
      <PageHeader title="Account settings" subtitle="Your sign-in, the look of the app and how it behaves on this browser." />
      <div className="grid max-w-3xl gap-4">
        <Section icon={UserRound} title="Profile">
          <div className="flex items-center gap-4">
            <span className="grid size-14 place-items-center rounded-full bg-[#f5c542] text-lg font-bold text-[#0c1838]">{initials(name.replace(/[._-]/g, ' '))}</span>
            <dl className="min-w-0 text-sm">
              <dt className="sr-only">E-mail</dt><dd className="truncate font-semibold text-slate-900">{user?.email}</dd>
              <dt className="sr-only">Roles</dt><dd className="text-slate-600">{user?.roles.join(', ')}</dd>
            </dl>
          </div>
        </Section>

        <Section icon={Palette} title="Appearance" hint="Light, dark, or follow this device.">
          <ThemeToggle variant="segmented" />
        </Section>

        <Section icon={Monitor} title="Motion" hint="Stops the spinning loader, pulsing dots and sliding effects.">
          <Checkbox label="Reduce motion" checked={reduce} onChange={(e) => { setReduce(e.target.checked); setReduceMotion(e.target.checked) }} />
        </Section>

        <Section icon={PanelLeft} title="Sidebar" hint="Sections you folded away stay folded. Open them all again here.">
          <Button variant="secondary" onClick={() => { resetSidebarSections(); toast.success('All sidebar sections are open.') }}>Open all sections</Button>
        </Section>

        <Section icon={Keyboard} title="Keyboard shortcuts">
          <ul className="grid gap-2 text-sm text-slate-700">
            <li className="flex items-center justify-between gap-3"><span>Search matches, teams and pages</span><kbd className="rounded-md border border-slate-300 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-slate-700">{shortcutLabel()}</kbd></li>
            <li className="flex items-center justify-between gap-3"><span>Close a menu or dialog</span><kbd className="rounded-md border border-slate-300 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-slate-700">Esc</kbd></li>
          </ul>
        </Section>

        <Section icon={LogOut} title="Session">
          <Button variant="secondary" onClick={() => { logout(); navigate('/login') }}><LogOut className="size-4" aria-hidden />Sign out</Button>
        </Section>
      </div>
    </>
  )
}
