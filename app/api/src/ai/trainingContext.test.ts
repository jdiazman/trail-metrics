import { afterEach, describe, expect, it, vi } from 'vitest'
import { query } from '../services/postgres.ts'
import { getTrainingContext } from './ollamaController.ts'

vi.mock('../services/postgres.ts', () => ({ query: vi.fn() }))

afterEach(() => {
  vi.clearAllMocks()
})

describe('getTrainingContext', () => {
  it('uses UTC week boundaries and maps available stats and objectives', async () => {
    const activityDate = new Date('2026-12-19T08:30:00.000Z')
    vi.mocked(query)
      .mockResolvedValueOnce({
        rows: [{
          currentDistance: 12000,
          currentElevation: 450,
          currentActivities: 3,
          currentDuration: 5400,
          previousDistance: 18000,
          previousElevation: 700,
          eightWeekDistance: 140000,
          eightWeekElevation: 5600,
          eightWeekActivities: 24,
        }],
      } as never)
      .mockResolvedValueOnce({
        rows: [{
          weekStart: '2026-12-07',
          distance: 18000,
          elevation: 700,
          activities: 3,
        }],
      } as never)
      .mockResolvedValueOnce({
        rows: [
          { weekStart: '2026-10-19', weeklyAverage: 75 },
          { weekStart: '2026-12-07', weeklyAverage: 85 },
          { weekStart: '2026-12-14', weeklyAverage: 88 },
        ],
      } as never)
      .mockResolvedValueOnce({
        rows: [
          { metric: 'distance_m', targetValue: 25000 },
          { metric: 'elevation_gain_m', targetValue: 900 },
          { metric: 'duration_seconds', targetValue: 18000 },
        ],
      } as never)
      .mockResolvedValueOnce({
        rows: [{
          provider: 'garmin',
          providerActivityId: 'activity-1',
          activityCategory: 'running',
          sourceActivityType: 'trail_running',
          startedAt: activityDate,
          distanceM: 12000,
          durationSeconds: 5400,
          elevationGainM: 450,
        }],
      } as never)

    const context = await getTrainingContext(
      new Date('2026-12-20T14:30:00.000Z'),
    )

    expect(context).toEqual({
      period: {
        start: '2026-12-14',
        end: '2026-12-20',
        asOf: '2026-12-20',
        elapsedDays: 7,
      },
      objectives: { distance: 25, elevation: 900, activities: null },
      progress: { distance: 48, elevation: 50, activities: null },
      actual: {
        distance: 12,
        elevation: 450,
        activities: 3,
        totalDuration: '01:30',
        weeklyHrvAverage: 88,
      },
      lastEightWeeks: {
        distance: 140,
        elevation: 5600,
        activities: 24,
        averageWeeklyDistance: 18,
        averageWeeklyElevation: 700,
        averageWeeklyHrv: 80,
        hrvWeeks: [
          { start: '2026-10-19', average: 75 },
          { start: '2026-10-26', average: null },
          { start: '2026-11-02', average: null },
          { start: '2026-11-09', average: null },
          { start: '2026-11-16', average: null },
          { start: '2026-11-23', average: null },
          { start: '2026-11-30', average: null },
          { start: '2026-12-07', average: 85 },
        ],
        weeks: [{
          start: '2026-12-07',
          distance: 18,
          elevation: 700,
          activities: 3,
        }],
      },
      recentActivities: [{
        provider: 'garmin',
        providerActivityId: 'activity-1',
        activityCategory: 'running',
        sourceActivityType: 'trail_running',
        startedAt: activityDate.toISOString(),
        distance: 12,
        duration: '01:30',
        elevation: 450,
      }],
    })
    expect(query).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('FROM trail_metrics.activities'),
      [
        new Date('2026-12-14T00:00:00.000Z'),
        new Date('2026-12-20T14:30:00.000Z'),
        new Date('2026-10-19T00:00:00.000Z'),
      ],
    )
    expect(query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('GROUP BY 1'),
      [
        new Date('2026-10-19T00:00:00.000Z'),
        new Date('2026-12-14T00:00:00.000Z'),
      ],
    )
    expect(query).toHaveBeenNthCalledWith(
      3,
      expect.stringContaining('FROM trail_metrics.hrv'),
      [
        new Date('2026-10-19T00:00:00.000Z'),
        '2026-12-20',
      ],
    )
    expect(query).toHaveBeenNthCalledWith(
      4,
      expect.stringContaining("period = 'weekly'"),
      ['2026-12-14'],
    )
    expect(query).toHaveBeenNthCalledWith(
      5,
      expect.stringContaining('LIMIT 10'),
      [new Date('2026-12-20T14:30:00.000Z')],
    )
  })

  it('leaves objectives unset when no matching weekly goals exist', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce({
        rows: [{
          currentDistance: 0,
          currentElevation: 0,
          currentActivities: 0,
          currentDuration: 0,
          eightWeekDistance: 0,
          eightWeekElevation: 0,
          eightWeekActivities: 0,
        }],
      } as never)
      .mockResolvedValueOnce({ rows: [] } as never)
      .mockResolvedValueOnce({ rows: [] } as never)
      .mockResolvedValueOnce({ rows: [] } as never)
      .mockResolvedValueOnce({ rows: [] } as never)
      .mockResolvedValueOnce({ rows: [] } as never)

    const context = await getTrainingContext(
      new Date('2026-12-20T14:30:00.000Z'),
    )

    expect(context.objectives).toEqual({
      distance: null,
      elevation: null,
      activities: null,
    })
    expect(context.progress).toEqual({
      distance: null,
      elevation: null,
      activities: null,
    })
    expect(context.actual.activities).toBe(0)
    expect(context.actual.weeklyHrvAverage).toBeNull()
    expect(context.lastEightWeeks.averageWeeklyHrv).toBeNull()
    expect(context.lastEightWeeks.hrvWeeks).toHaveLength(8)
    expect(context.lastEightWeeks.hrvWeeks.every((week) => week.average === null))
      .toBe(true)
    expect(context.recentActivities).toEqual([])
  })
})
