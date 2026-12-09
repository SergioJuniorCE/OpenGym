import { describe, it, expect } from 'vitest'
import { cleanScopes, leadScopes, sharesNothing, leadModeOf, TRAINER_DEFAULTS } from './sharing-scopes.js'

// The server exercises the same rules in api/scopes/scopes_test.go.
describe('sharing scope rules', () => {
  const empty = { metrics: 'off', workouts: 'off', plans: 'off', bodyweight: 'off', measurements: 'off', photos: 'off', notes: 'off', nutrition: 'off' }
  const trainer = { workouts: 'apply', photos: 'apply', unknown: 'apply' }

  it('enforces category and lead caps and drops unknown fields', () => {
    expect(cleanScopes(trainer)).toEqual({ ...empty, workouts: 'apply', photos: 'view' })
    expect(cleanScopes(trainer, 'view')).toEqual({ ...empty, workouts: 'view', photos: 'view' })
    expect(cleanScopes(null)).toEqual(empty)
    expect(sharesNothing(empty)).toBe(true)
    expect(sharesNothing(TRAINER_DEFAULTS)).toBe(false)
  })

  it('lets a lead mirror or narrow the trainer access, or see names only', () => {
    const picked = { plans: 'view', workouts: 'suggest' }
    expect(leadModeOf('unknown')).toBe('row')
    expect(leadScopes('row', trainer, picked)).toEqual({ ...empty, workouts: 'view' })
    expect(leadScopes('mirror', trainer, picked)).toEqual({ ...empty, workouts: 'view', photos: 'view' })
    expect(leadScopes('none', trainer, picked)).toEqual(empty)
  })
})
