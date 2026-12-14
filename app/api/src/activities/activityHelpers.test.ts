import { describe, expect, it } from 'vitest'
import { getCurrentWeekUtcRange } from './activityHelpers.ts'

describe('getCurrentWeekUtcRange', () => {
  it('covers Monday through Sunday for the current UTC week', () => {
    const range = getCurrentWeekUtcRange(new Date('2026-12-20T14:30:00.000Z'))

    expect(range.start.toISOString()).toBe('2026-12-14T00:00:00.000Z')
    expect(range.endExclusive.toISOString()).toBe('2026-12-21T00:00:00.000Z')
  })
})
