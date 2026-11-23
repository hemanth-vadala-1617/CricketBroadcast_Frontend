/** "Ctrl K" on Windows / Linux, "⌘K" on a Mac: the label of the admin search shortcut. */
export const shortcutLabel = (): string => (typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K')
