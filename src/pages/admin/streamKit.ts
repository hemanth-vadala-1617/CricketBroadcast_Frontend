export interface KitCheck { id: string; label: string; ok: boolean; action?: 'logo' | 'sound' }

export const OBS_SETTINGS: [string, string][] = [
  ['Source type', 'Browser'], ['Width x height', '1920 x 1080'], ['Frame rate', '30'], ['Custom CSS', 'Leave empty'],
  ['Shutdown source when not visible', 'Off'], ['Refresh when scene becomes active', 'Off or on, either works'],
]

/** What must be true before going live. */
export function streamChecklist(i: { squadSize: number; tossDone: boolean; logoSet: boolean; soundTested: boolean; connected: boolean }): KitCheck[] {
  return [
    { id: 'squads', label: 'Playing XIs picked for both teams', ok: i.squadSize >= 4 },
    { id: 'toss', label: 'Toss recorded', ok: i.tossDone },
    { id: 'logo', label: 'Channel logo set', ok: i.logoSet, action: 'logo' },
    { id: 'sound', label: 'Sound tested in this browser', ok: i.soundTested, action: 'sound' },
    { id: 'live', label: 'Overlay connected to the match', ok: i.connected },
  ]
}
