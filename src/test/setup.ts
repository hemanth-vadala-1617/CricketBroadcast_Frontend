import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'

// The scorer console's side panels start folded (the scorer opens what he needs). Tests of what is INSIDE a panel open them all
// first; Panel.test.tsx clears this to check the folding itself.
const SIDE_PANELS = ['feed', 'power-surge', 'breaks', 'correct', 'six-meter', 'innings-match', 'test-clock', 'innings', 'lineup', 'photo']
beforeEach(() => {
  try { localStorage.setItem('cs.scorer.panels.open', JSON.stringify(SIDE_PANELS)) } catch { /* no storage in this environment */ }
})

afterEach(() => cleanup())
