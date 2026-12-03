import { afterEach, describe, expect, it, vi } from 'vitest'
import type { StravaClientConfig } from './stravaModel.ts'
import * as stravaModule from './stravaClient.ts'

const makeConfig = (overrides: Partial<StravaClientConfig> = {}): StravaClientConfig => ({
  clientId: 'test-client-id',
  clientSecret: 'test-client-secret',
  refreshToken: 'initial-refresh-token',
  ...overrides,
})

const tokenResponse = (accessToken: string, refreshToken: string, expiresAt: number) =>
  new Response(
    JSON.stringify({
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_at: expiresAt,
    }),
    { status: 200 },
  )

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('StravaClient', () => {
  it('uses a current access token without refreshing', async () => {
    const fetchImpl = vi.fn<typeof fetch>()
    const client = new stravaModule.StravaClient(
      makeConfig({
        accessToken: 'current-access-token',
        expiresAt: Math.floor(Date.now() / 1000) + 3600,
      }),
      fetchImpl,
    )

    await expect(client.getAccessToken()).resolves.toBe('current-access-token')
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('coalesces concurrent refreshes and uses the rotated token next time', async () => {
    vi.useFakeTimers()
    const now = new Date('2026-12-02T12:00:00Z')
    vi.setSystemTime(now)

    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        tokenResponse(
          'first-access-token',
          'rotated-refresh-token',
          Math.floor(now.getTime() / 1000) + 1,
        ),
      )
      .mockResolvedValueOnce(
        tokenResponse(
          'second-access-token',
          'second-rotated-refresh-token',
          Math.floor(now.getTime() / 1000) + 3600,
        ),
      )
    const client = new stravaModule.StravaClient(makeConfig(), fetchImpl)

    await expect(
      Promise.all([client.getAccessToken(), client.getAccessToken()]),
    ).resolves.toEqual(['first-access-token', 'first-access-token'])
    expect(fetchImpl).toHaveBeenCalledTimes(1)

    vi.setSystemTime(new Date(now.getTime() + 2000))
    await expect(client.getAccessToken()).resolves.toBe('second-access-token')
    expect(fetchImpl).toHaveBeenCalledTimes(2)

    const secondRequest = fetchImpl.mock.calls[1]?.[1]
    expect(new URLSearchParams(String(secondRequest?.body)).get('refresh_token')).toBe(
      'rotated-refresh-token',
    )
  })

  it('surfaces refresh errors from Strava', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('invalid refresh token', { status: 400 }))
    const client = new stravaModule.StravaClient(makeConfig(), fetchImpl)

    await expect(client.getAccessToken()).rejects.toThrow(
      'Strava token refresh failed (400): invalid refresh token',
    )
  })
})

describe('Strava client singleton', () => {
  it('initializes lazily, retries failures, then reuses the initialized instance', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('invalid refresh token', { status: 400 }))
      .mockResolvedValueOnce(
        tokenResponse('singleton-access-token', 'singleton-refresh-token', 1_900_000_000),
      )
    const config = makeConfig()
    vi.stubGlobal('fetch', fetchImpl)

    await expect(stravaModule.getStravaClient(config)).rejects.toThrow(
      'Strava token refresh failed (400): invalid refresh token',
    )

    const client = await stravaModule.getStravaClient(config)
    expect(await stravaModule.getStravaClient(config)).toBe(client)
    await expect(stravaModule.initStravaClient(config)).resolves.toBe(client)
    expect(fetchImpl).toHaveBeenCalledTimes(2)
  })
})
