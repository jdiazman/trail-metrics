import { describe, expect, it } from 'vitest'
import type { GarminActivity, GarminHRV } from './garminModel.ts'
import {
  mapGarminActivityToRecord,
  mapGarminHRVToEntry,
} from './garminActivityMapper.ts'

const makeActivity = (
  overrides: Partial<GarminActivity> = {},
): GarminActivity => ({
  activityId: 123,
  activityName: 'Garmin activity',
  activityType: { typeId: 1, typeKey: 'running', parentTypeId: 17 },
  startTimeLocal: '2026-12-01 10:00:00',
  startTimeGMT: '2026-12-01 15:00:00',
  distance: 5250.5,
  duration: 1500.25,
  elapsedDuration: 1520.5,
  movingDuration: 1490,
  elevationGain: 42.5,
  ...overrides,
})

const makeGarminHRV = (overrides: Partial<GarminHRV> = {}): GarminHRV => ({
  hrvSummary: {
    calendarDate: '2026-12-01',
    weeklyAvg: 50,
    lastNightAvg: 55,
    lastNight5MinHigh: 70,
    baseline: {
      lowUpper: 40,
      balancedLow: 45,
      balancedUpper: 60,
      markerValue: 52,
    },
    status: 'BALANCED',
    feedbackPhrase: 'Balanced',
    createTimeStamp: '2026-12-01T08:00:00Z',
  },
  ...overrides,
})

describe('mapGarminActivityToRecord', () => {
  it('maps common activity fields and retains the original response', () => {
    const activity = makeActivity()
    const record = mapGarminActivityToRecord(activity)

    expect(record).toEqual({
      provider: 'garmin',
      providerActivityId: '123',
      activityCategory: 'running',
      sourceActivityType: 'running',
      startedAt: new Date('2026-12-01T15:00:00Z'),
      distanceM: 5250.5,
      durationSeconds: 1500.25,
      elevationGainM: 42.5,
      rawPayload: activity,
    })
  })

  it('maps unrecognized Garmin activity types to other while preserving their key', () => {
    const record = mapGarminActivityToRecord(
      makeActivity({
        activityType: { typeId: 99, typeKey: 'new_garmin_sport' },
      }),
    )

    expect(record.activityCategory).toBe('other')
    expect(record.sourceActivityType).toBe('new_garmin_sport')
  })

  it.each(['trail_running', 'Trail-Running', 'trailRunning', 'run'])(
    'classifies Garmin run type %s as running and retains the original type key',
    (typeKey) => {
      const record = mapGarminActivityToRecord(
        makeActivity({
          activityType: { typeId: 2, typeKey },
        }),
      )

      expect(record.activityCategory).toBe('running')
      expect(record.sourceActivityType).toBe(typeKey)
    },
  )

  it('rejects invalid Garmin GMT timestamps', () => {
    expect(() =>
      mapGarminActivityToRecord(makeActivity({ startTimeGMT: 'not-a-date' })),
    ).toThrow('Garmin returned an invalid GMT activity start time')
  })

  it('maps the HRV summary', () => {
    const garminHRV = makeGarminHRV()

    expect(mapGarminHRVToEntry(garminHRV)).toEqual({
      hrvSummary: garminHRV.hrvSummary,
    })
  })
})
