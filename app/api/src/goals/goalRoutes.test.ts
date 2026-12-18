import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../app.ts'
import {
  ClientsConfig,
  DatabaseConfig,
  GarminConfig,
  ServerConfig,
  StravaConfig,
  TrailMetricsConfig,
} from '../config/configModel.ts'
import { query } from '../services/postgres.ts'

vi.mock('../garmin/garminClient.ts', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../garmin/garminClient.ts')>()
  return { ...actual, getGarminClient: vi.fn() }
})

vi.mock('../services/postgres.ts', () => ({ query: vi.fn() }))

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
      const invalidIdResponse = await fetch(`${baseUrl}/goals/0`, {
        method: 'DELETE',
      })
      expect(invalidIdResponse.status).toBe(400)
      await expect(invalidIdResponse.json()).resolves.toEqual({
        error: 'Goal id must be a positive integer.',
      })

      const missingRouteResponse = await fetch(`${baseUrl}/goals/`, {
        method: 'DELETE',
      })
      expect(missingRouteResponse.status).toBe(404)
    })
  })
})