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
  userProfilePk: 123,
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
  hrvReadings: [
    {
      hrvValue: 55,
      readingTimeGMT: '2026-12-01T06:00:00Z',
      readingTimeLocal: '2026-12-01T06:00:00',
    },
  ],
  startTimestampGMT: '2026-12-01T00:00:00Z',
  endTimestampGMT: '2026-12-01T08:00:00Z',
  startTimestampLocal: '2026-12-01T00:00:00',
  endTimestampLocal: '2026-12-01T08:00:00',
  sleepStartTimestampGMT: '2026-11-30T22:30:00Z',
  sleepEndTimestampGMT: '2026-12-01T06:30:00Z',
  sleepStartTimestampLocal: '2026-11-30T22:30:00',
  sleepEndTimestampLocal: '2026-12-01T06:30:00',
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

  it('maps HRV fields and calculates sleep duration in seconds', () => {
    const garminHRV = makeGarminHRV()

    expect(mapGarminHRVToEntry(garminHRV)).toEqual({
      hrvSummary: garminHRV.hrvSummary,
      hrvReadings: garminHRV.hrvReadings,
      sleepStartTimestampLocal: garminHRV.sleepStartTimestampLocal,
      sleepEndTimestampLocal: garminHRV.sleepEndTimestampLocal,
      sleepDurationSeconds: 8 * 60 * 60,
    })
  })

  it('maps an HRV summary without inventing readings or sleep metadata', () => {
    const garminHRV = makeGarminHRV({
      hrvReadings: undefined,
      sleepStartTimestampGMT: undefined,
      sleepEndTimestampGMT: undefined,
      sleepStartTimestampLocal: undefined,
      sleepEndTimestampLocal: undefined,
    })

    expect(mapGarminHRVToEntry(garminHRV)).toEqual({
      hrvSummary: garminHRV.hrvSummary,
      hrvReadings: null,
      sleepStartTimestampLocal: null,
      sleepEndTimestampLocal: null,
      sleepDurationSeconds: null,
    })
  })

  it('rejects HRV sleep timestamps when the end precedes the start', () => {
    expect(() =>
      mapGarminHRVToEntry(
        makeGarminHRV({
          sleepEndTimestampGMT: '2026-11-30T22:00:00Z',
        }),
      ),
    ).toThrow('Garmin returned an HRV sleep end time before its start time')
  })
})
