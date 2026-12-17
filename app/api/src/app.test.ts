import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp } from './app.ts'
import {
  ClientsConfig,
  DatabaseConfig,
  GarminConfig,
  ServerConfig,
  StravaConfig,
  TrailMetricsConfig,
} from './config/configModel.ts'
import { GarminClient, getGarminClient } from './garmin/garminClient.ts'
import type { ActivityRecord } from './activities/activityModel.ts'
import { getCurrentWeekUtcRange } from './activities/activityHelpers.ts'
import { query } from './services/postgres.ts'

vi.mock('./garmin/garminClient.ts', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('./garmin/garminClient.ts')>()
  return { ...actual, getGarminClient: vi.fn() }
})

vi.mock('./services/postgres.ts', () => ({ query: vi.fn() }))

const makeConfig = (): TrailMetricsConfig =>
  new TrailMetricsConfig(
    new ServerConfig(3000),
    new ClientsConfig(
      new StravaConfig('client-id', 'client-secret', 'refresh-token'),
      new GarminConfig('garmin-api-key'),
    ),
    new DatabaseConfig('localhost', 5432, 'user', 'password', 'database'),
  )

const withServer = async (
  run: (baseUrl: string) => Promise<void>,
): Promise<void> => {
  const server = createApp(makeConfig()).listen(0)
  await new Promise<void>((resolve) => server.once('listening', resolve))

  const address = server.address()
  if (!address || typeof address === 'string') {
    throw new Error('Test server did not bind to a TCP port.')
  }

  try {
    await run(`http://127.0.0.1:${address.port}`)
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error)
        } else {
          resolve()
        }
      })
    })
  }
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe('/activities/current-week', () => {
  it('returns activity summaries for the current UTC week', async () => {
    const startedAt = new Date('2026-12-14T08:30:00.000Z')
    vi.mocked(query).mockResolvedValue({
      rows: [{
        provider: 'garmin',
        providerActivityId: 'activity-1',
        activityCategory: 'running',
        sourceActivityType: 'trail_running',
        startedAt,
        distanceM: 5000,
        durationSeconds: 1500,
        elevationGainM: 25,
      }],
    } as never)
    const expectedRange = getCurrentWeekUtcRange()
    const expectedStart = new Date(expectedRange.start)
    expectedStart.setUTCMonth(expectedStart.getUTCMonth() - 1)

    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/activities/current-week`)

      expect(response.status).toBe(200)
      expect(response.headers.get('cache-control')).toBe('no-store')
      await expect(response.json()).resolves.toEqual([{
        provider: 'garmin',
        providerActivityId: 'activity-1',
        activityCategory: 'running',
        sourceActivityType: 'trail_running',
        startedAt: startedAt.toISOString(),
        distanceM: 5000,
        durationSeconds: 1500,
        elevationGainM: 25,
      }])
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining('FROM trail_metrics.activities'),
        [expectedStart, expectedRange.endExclusive],
      )
      expect(vi.mocked(query).mock.calls[0]?.[0]).toContain(
        'started_at < $2::timestamptz',
      )
    })
  })
})

describe('/goals', () => {
  const goal = {
    id: '7',
    activityCategory: 'running',
    metric: 'distance_m',
    period: 'weekly',
    targetValue: 25000,
    effectiveFrom: '2026-12-14',
    effectiveTo: null,
    createdAt: '2026-12-17T20:00:00.000Z',
  }
  const goalInput = {
    activityCategory: 'running',
    metric: 'distance_m',
    period: 'weekly',
    targetValue: 25000,
    effectiveFrom: '2026-12-14',
    effectiveTo: null,
  }

  it('lists goals', async () => {
    vi.mocked(query).mockResolvedValue({ rows: [goal] } as never)

    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/goals`)

      expect(response.status).toBe(200)
      await expect(response.json()).resolves.toEqual([goal])
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining('FROM trail_metrics.goals'),
      )
    })
  })

  it('creates a goal and returns the saved record', async () => {
    vi.mocked(query).mockResolvedValue({ rows: [goal] } as never)

    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/goals`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(goalInput),
      })

      expect(response.status).toBe(201)
      await expect(response.json()).resolves.toEqual(goal)
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO trail_metrics.goals'),
        ['running', 'distance_m', 'weekly', 25000, '2026-12-14', null],
      )
    })
  })

  it('rejects invalid goal values and effective dates', async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/goals`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...goalInput,
          targetValue: 0,
          effectiveFrom: '2026-12-15',
        }),
      })

      expect(response.status).toBe(400)
      expect(query).not.toHaveBeenCalled()
    })
  })

  it('updates a goal and reports a missing goal', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce({ rows: [goal] } as never)
      .mockResolvedValueOnce({ rows: [] } as never)

    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/goals/7`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...goalInput, targetValue: 30000 }),
      })

      expect(response.status).toBe(200)
      await expect(response.json()).resolves.toEqual(goal)
      expect(query).toHaveBeenNthCalledWith(
        1,
        expect.stringContaining('UPDATE trail_metrics.goals'),
        ['7', 'running', 'distance_m', 'weekly', 30000, '2026-12-14', null],
      )

      const missingResponse = await fetch(`${baseUrl}/goals/8`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(goalInput),
      })
      expect(missingResponse.status).toBe(404)
      await expect(missingResponse.json()).resolves.toEqual({
        error: 'Goal not found.',
      })
    })
  })

  it('deletes a goal and reports invalid or missing ids', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce({ rows: [{ id: '7' }] } as never)
      .mockResolvedValueOnce({ rows: [] } as never)

    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/goals/7`, { method: 'DELETE' })
      expect(response.status).toBe(204)
      expect(query).toHaveBeenNthCalledWith(
        1,
        expect.stringContaining('DELETE FROM trail_metrics.goals'),
        ['7'],
      )

      const missingResponse = await fetch(`${baseUrl}/goals/8`, {
        method: 'DELETE',
      })
      expect(missingResponse.status).toBe(404)
      const invalidResponse = await fetch(`${baseUrl}/goals/invalid`, {
        method: 'DELETE',
      })
      expect(invalidResponse.status).toBe(400)
    })
  })
})

describe('/garmin/activities/sync', () => {
  it('defaults to the last seven days and accepts date overrides', async () => {
    const client = new GarminClient({ apiKey: 'garmin-api-key' })
    const fetchActivityRecords = vi
      .spyOn(client, 'fetchActivityRecords')
      .mockResolvedValue([])
    vi.mocked(getGarminClient).mockResolvedValue(client)

    const endDate = new Date().toISOString().slice(0, 10)
    const startDateValue = new Date(`${endDate}T00:00:00.000Z`)
    startDateValue.setUTCDate(startDateValue.getUTCDate() - 6)
    const defaultStartDate = startDateValue.toISOString().slice(0, 10)

    await withServer(async (baseUrl) => {
      const defaultResponse = await fetch(`${baseUrl}/garmin/activities/sync`, {
        method: 'POST',
      })
      expect(defaultResponse.status).toBe(200)
      expect(fetchActivityRecords).toHaveBeenNthCalledWith(1, {
        startDate: defaultStartDate,
        endDate,
      })

      const overrideResponse = await fetch(
        `${baseUrl}/garmin/activities/sync?startDate=2026-12-01&endDate=2026-12-07`,
        { method: 'POST' },
      )
      expect(overrideResponse.status).toBe(200)
      expect(fetchActivityRecords).toHaveBeenNthCalledWith(2, {
        startDate: '2026-12-01',
        endDate: '2026-12-07',
      })
      expect(query).toHaveBeenCalledTimes(2)
      expect(query).toHaveBeenNthCalledWith(
        1,
        expect.stringContaining('INSERT INTO trail_metrics.sync_state'),
        ['garmin', 'activities'],
      )
      expect(query).toHaveBeenNthCalledWith(
        2,
        expect.stringContaining('last_successful_sync_at'),
        ['garmin', 'activities'],
      )
    })
  })

  it('upserts fetched activities and reports the affected row count', async () => {
    const activity: ActivityRecord = {
      provider: 'garmin',
      providerActivityId: 'activity-1',
      activityCategory: 'running',
      sourceActivityType: 'running',
      startedAt: new Date('2026-12-07T10:00:00.000Z'),
      distanceM: 5000,
      durationSeconds: 1500,
      elevationGainM: 25,
      rawPayload: { activityId: 1 },
    }
    const client = new GarminClient({ apiKey: 'garmin-api-key' })
    vi.spyOn(client, 'fetchActivityRecords').mockResolvedValue([activity])
    vi.mocked(getGarminClient).mockResolvedValue(client)
    vi.mocked(query)
      .mockResolvedValueOnce({ rowCount: 1 } as never)
      .mockResolvedValueOnce({ rowCount: 1 } as never)

    await withServer(async (baseUrl) => {
      const response = await fetch(
        `${baseUrl}/garmin/activities/sync?startDate=2026-12-01&endDate=2026-12-07`,
        { method: 'POST' },
      )

      expect(response.status).toBe(200)
      await expect(response.json()).resolves.toEqual({
        status: 'completed',
        syncedCount: 1,
      })
      expect(query).toHaveBeenCalledTimes(2)
      const [activitySql, activityParams] = vi.mocked(query).mock.calls[0] ?? []
      expect(activitySql).toContain('INSERT INTO trail_metrics.activities')
      expect(activitySql).toContain('ON CONFLICT (provider, provider_activity_id) DO UPDATE')
      expect(activitySql).not.toContain('INSERT INTO trail_metrics.sync_state')
      expect(activityParams).toEqual([
        JSON.stringify([{
          provider: 'garmin',
          provider_activity_id: 'activity-1',
          activity_category: 'running',
          source_activity_type: 'running',
          started_at: activity.startedAt,
          distance_m: 5000,
          duration_seconds: 1500,
          elevation_gain_m: 25,
          raw_payload: activity.rawPayload,
        }]),
      ])
      const [statusSql, statusParams] = vi.mocked(query).mock.calls[1] ?? []
      expect(statusSql).toContain('INSERT INTO trail_metrics.sync_state')
      expect(statusParams).toEqual(['garmin', 'activities'])
    })
  })

  it('rejects invalid date ranges without fetching from Garmin', async () => {
    const client = new GarminClient({ apiKey: 'garmin-api-key' })
    const fetchActivityRecords = vi.spyOn(client, 'fetchActivityRecords')
    vi.mocked(getGarminClient).mockResolvedValue(client)

    await withServer(async (baseUrl) => {
      const response = await fetch(
        `${baseUrl}/garmin/activities/sync?startDate=2026-02-31&endDate=2026-03-01`,
        { method: 'POST' },
      )

      expect(response.status).toBe(400)
      await expect(response.json()).resolves.toEqual({
        error: 'startDate must be a valid YYYY-MM-DD date.',
      })
      expect(getGarminClient).not.toHaveBeenCalled()
      expect(fetchActivityRecords).not.toHaveBeenCalled()
      expect(query).not.toHaveBeenCalled()
    })
  })

  it('reports sync status failures instead of returning a successful sync', async () => {
    const client = new GarminClient({ apiKey: 'garmin-api-key' })
    vi.spyOn(client, 'fetchActivityRecords').mockResolvedValue([{
      provider: 'garmin',
      providerActivityId: 'activity-1',
      activityCategory: 'running',
      sourceActivityType: 'running',
      startedAt: new Date('2026-12-07T10:00:00.000Z'),
      distanceM: 5000,
      durationSeconds: 1500,
      elevationGainM: 25,
      rawPayload: { activityId: 1 },
    }])
    vi.mocked(getGarminClient).mockResolvedValue(client)
    vi.mocked(query)
      .mockResolvedValueOnce({ rowCount: 1 } as never)
      .mockRejectedValueOnce(new Error('database unavailable'))
    vi.spyOn(console, 'error').mockImplementation(() => {})

    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/garmin/activities/sync`, {
        method: 'POST',
      })

      expect(response.status).toBe(500)
      await expect(response.json()).resolves.toEqual({
        error: 'Failed to sync Garmin activities.',
      })
      expect(query).toHaveBeenCalledTimes(2)
      expect(vi.mocked(query).mock.calls[1]?.[0]).toContain(
        'INSERT INTO trail_metrics.sync_state',
      )
    })
  })
})
