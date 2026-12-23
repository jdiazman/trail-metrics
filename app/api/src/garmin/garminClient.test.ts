import axios, {
  AxiosError,
  AxiosHeaders,
  type AxiosAdapter,
  type InternalAxiosRequestConfig,
} from 'axios'
import { describe, expect, it } from 'vitest'
import { GarminClient } from './garminClient.ts'
import type { GarminActivity, GarminHRV } from './garminModel.ts'
import { GarminApi } from './garminApi.ts'

describe('GarminClient', () => {
  it('requests a token with the expected URL, headers, and text response type', async () => {
    let requestConfig: InternalAxiosRequestConfig | undefined
    const adapter: AxiosAdapter = async (config) => {
      requestConfig = config
      return {
        data: 'header.payload.signature',
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
      }
    }
    const client = new GarminClient(
      { apiKey: 'api-key-secret' },
      axios.create({ adapter }),
    )

    await expect(client.requestAccessToken()).resolves.toBe('header.payload.signature')
    expect(requestConfig).toMatchObject({
      method: 'post',
      url: 'https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token',
      headers: {
        Authorization: 'ApiKey api-key-secret',
        Accept: '*/*',
      },
      responseType: 'text',
    })
  })

  it('propagates token endpoint errors', async () => {
    const adapter: AxiosAdapter = async (config) => {
      const response = {
        data: 'error',
        status: 401,
        statusText: 'Unauthorized',
        headers: new AxiosHeaders(),
        config,
      }
      throw new AxiosError(
        'Request failed with status code 401',
        AxiosError.ERR_BAD_REQUEST,
        config,
        undefined,
        response,
      )
    }
    const client = new GarminClient(
      { apiKey: 'api-key-secret' },
      axios.create({ adapter }),
    )

    await expect(client.requestAccessToken()).rejects.toMatchObject({
      response: { status: 401 },
    })
  })

  it('uses the stored access token for user summary requests', async () => {
    const requestConfigs: InternalAxiosRequestConfig[] = []
    const adapter: AxiosAdapter = async (config) => {
      requestConfigs.push(config)
      return {
        data: config.url?.endsWith('/token')
          ? 'header.payload.signature'
          : { summary: true },
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
      }
    }
    const client = new GarminClient(
      { apiKey: 'api-key-secret' },
      axios.create({ adapter }),
    )

    await client.requestAccessToken()
    await expect(client.getUserSummary()).resolves.toEqual({ summary: true })
    expect(requestConfigs[1]?.headers.get('Authorization')).toBe(
      'Bearer header.payload.signature',
    )
  })

  it('fetches all activity pages using the Garmin search endpoint', async () => {
    const requestConfigs: InternalAxiosRequestConfig[] = []
    const makeActivity = (activityId: number, typeKey: string): GarminActivity => ({
      activityId,
      activityName: `${typeKey} activity`,
      activityType: { typeId: 1, typeKey, parentTypeId: 17 },
      startTimeLocal: '2026-12-01 10:00:00',
      startTimeGMT: '2026-12-01 15:00:00',
      distance: 5000,
      duration: 1500.25,
    })
    const adapter: AxiosAdapter = async (config) => {
      requestConfigs.push(config)
      const data = config.url?.endsWith('/token')
        ? 'header.payload.signature'
        : Number(config.params?.start) === 0
          ? [makeActivity(1, 'running'), makeActivity(2, 'swimming')]
          : [makeActivity(3, 'strength_training')]

      return {
        data,
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
      }
    }
    const client = new GarminClient(
      { apiKey: 'api-key-secret' },
      axios.create({ adapter }),
    )

    await client.requestAccessToken()
    const activities = await client.fetchActivityRecords({
      startDate: '2026-12-01',
      endDate: '2026-12-07',
      limit: 2,
      excludeChildren: false,
    })

    expect(activities.map(({ activityCategory }) => activityCategory)).toEqual([
      'running',
      'swimming',
      'strength_training',
    ])
    expect(activities[0]).toMatchObject({
      provider: 'garmin',
      providerActivityId: '1',
      sourceActivityType: 'running',
      startedAt: new Date('2026-12-01T15:00:00Z'),
      distanceM: 5000,
      durationSeconds: 1500.25,
    })
    const activityRequests = requestConfigs.slice(1)
    expect(activityRequests.map(({ params }) => params.start)).toEqual([0, 2])
    expect(activityRequests[0]?.url).toBe(
      'https://personal.connectapi.garmin.com/activitylist-service/activities/search/activities',
    )
    expect(activityRequests[0]?.headers.get('Authorization')).toBe(
      'Bearer header.payload.signature',
    )
    expect(activityRequests[0]?.params).toMatchObject({
      startDate: '2026-12-01',
      endDate: '2026-12-07',
      limit: 2,
      excludeChildren: false,
    })
  })

  it('fetches HRV data with the date range in the URL path', async () => {
    let requestConfig: InternalAxiosRequestConfig | undefined
    const adapter: AxiosAdapter = async (config) => {
      requestConfig = config
      return {
        data: [],
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
      }
    }

    await expect(
      GarminApi.fetchHRV(
        'access-token',
        { startDate: '2026-12-01', endDate: '2026-12-07' },
        axios.create({ adapter }),
      ),
    ).resolves.toEqual([])

    expect(requestConfig?.url).toBe(
      'https://personal.connectapi.garmin.com/hrv-service/hrv/daily/2026-12-01/2026-12-07',
    )
    expect(requestConfig?.params).toBeUndefined()
    expect(requestConfig?.headers.get('Authorization')).toBe('Bearer access-token')
  })

  it('normalizes a single HRV response object into an entry array', async () => {
    const hrv: GarminHRV = {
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
      hrvReadings: [{
        hrvValue: 55,
        readingTimeGMT: '2026-12-01T06:00:00Z',
        readingTimeLocal: '2026-12-01T06:00:00',
      }],
      startTimestampGMT: '2026-12-01T00:00:00Z',
      endTimestampGMT: '2026-12-01T08:00:00Z',
      startTimestampLocal: '2026-12-01T00:00:00',
      endTimestampLocal: '2026-12-01T08:00:00',
      sleepStartTimestampGMT: '2026-11-30T22:30:00Z',
      sleepEndTimestampGMT: '2026-12-01T06:30:00Z',
      sleepStartTimestampLocal: '2026-11-30T22:30:00',
      sleepEndTimestampLocal: '2026-12-01T06:30:00',
    }
    const adapter: AxiosAdapter = async (config) => ({
      data: hrv,
      status: 200,
      statusText: 'OK',
      headers: new AxiosHeaders(),
      config,
    })

    await expect(
      GarminApi.fetchHRV(
        'access-token',
        { startDate: '2026-12-01', endDate: '2026-12-01' },
        axios.create({ adapter }),
      ),
    ).resolves.toEqual([hrv])
  })

  it('normalizes the hrvSummaries response envelope into entries by date', async () => {
    const hrvSummary = {
      calendarDate: '2026-12-01',
      weeklyAvg: 85,
      lastNightAvg: 95,
      lastNight5MinHigh: 131,
      baseline: {
        lowUpper: 74,
        balancedLow: 81,
        balancedUpper: 122,
        markerValue: 0.2987671,
      },
      status: 'BALANCED',
      feedbackPhrase: 'HRV_BALANCED_5',
      createTimeStamp: '2026-12-01T06:48:12.127',
    }
    const adapter: AxiosAdapter = async (config) => ({
      data: { hrvSummaries: [hrvSummary] },
      status: 200,
      statusText: 'OK',
      headers: new AxiosHeaders(),
      config,
    })

    await expect(
      GarminApi.fetchHRV(
        'access-token',
        { startDate: '2026-12-01', endDate: '2026-12-01' },
        axios.create({ adapter }),
      ),
    ).resolves.toEqual([{ hrvSummary }])
  })
})
