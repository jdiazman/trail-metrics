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

vi.mock('./garmin/garminClient.ts', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('./garmin/garminClient.ts')>()
  return { ...actual, getGarminClient: vi.fn() }
})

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
  vi.clearAllMocks()
})

describe('/testActivities', () => {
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
      const defaultResponse = await fetch(`${baseUrl}/testActivities`)
      expect(defaultResponse.status).toBe(200)
      expect(fetchActivityRecords).toHaveBeenNthCalledWith(1, {
        startDate: defaultStartDate,
        endDate,
      })

      const overrideResponse = await fetch(
        `${baseUrl}/testActivities?startDate=2026-12-01&endDate=2026-12-07`,
      )
      expect(overrideResponse.status).toBe(200)
      expect(fetchActivityRecords).toHaveBeenNthCalledWith(2, {
        startDate: '2026-12-01',
        endDate: '2026-12-07',
      })
    })
  })

  it('rejects invalid date ranges without fetching from Garmin', async () => {
    const client = new GarminClient({ apiKey: 'garmin-api-key' })
    const fetchActivityRecords = vi.spyOn(client, 'fetchActivityRecords')
    vi.mocked(getGarminClient).mockResolvedValue(client)

    await withServer(async (baseUrl) => {
      const response = await fetch(
        `${baseUrl}/testActivities?startDate=2026-02-31&endDate=2026-03-01`,
      )

      expect(response.status).toBe(400)
      await expect(response.json()).resolves.toEqual({
        error: 'startDate must be a valid YYYY-MM-DD date.',
      })
      expect(getGarminClient).not.toHaveBeenCalled()
      expect(fetchActivityRecords).not.toHaveBeenCalled()
    })
  })
})
