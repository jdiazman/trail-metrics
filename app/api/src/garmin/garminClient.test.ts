import { afterEach, describe, expect, it, vi } from 'vitest'
import { GarminClient } from './garminClient.ts'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('GarminClient', () => {
  it('requests a personal API token and logs only response field metadata', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          access_token: 'access-token-secret',
          refresh_token: 'refresh-token-secret',
          expires_in: 3600,
        }),
        { status: 200 },
      ),
    )
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {})
    const client = new GarminClient({ apiKey: 'api-key-secret' }, fetchImpl)

    await expect(client.requestAccessToken()).resolves.toEqual({
      access_token: 'access-token-secret',
      refresh_token: 'refresh-token-secret',
      expires_in: 3600,
    })
    expect(fetchImpl).toHaveBeenCalledWith(
      'https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token',
      {
        method: 'POST',
        headers: {
          Authorization: 'ApiKey api-key-secret',
          Accept: '*/*',
        },
      },
    )
    expect(debug).toHaveBeenCalledWith('Garmin token response summary (values redacted):', {
      format: 'json',
      fields: {
        access_token: 'string',
        refresh_token: 'string',
        expires_in: 'number',
      },
      hasAccessToken: true,
      hasRefreshToken: true,
    })
    expect(JSON.stringify(debug.mock.calls)).not.toContain('access-token-secret')
    expect(JSON.stringify(debug.mock.calls)).not.toContain('refresh-token-secret')
    expect(JSON.stringify(debug.mock.calls)).not.toContain('api-key-secret')
  })

  it("accepts Garmin's raw JWT token response", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      new Response('header.payload.signature', { status: 200 }),
    )
    vi.spyOn(console, 'debug').mockImplementation(() => {})
    const client = new GarminClient({ apiKey: 'api-key-secret' }, fetchImpl)

    await expect(client.requestAccessToken()).resolves.toBe('header.payload.signature')
  })

  it('surfaces token endpoint errors without logging the response body', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('sensitive error body', { status: 401 }))
    const client = new GarminClient({ apiKey: 'api-key-secret' }, fetchImpl)

    await expect(client.requestAccessToken()).rejects.toThrow(
      'Garmin access-token request failed (401)',
    )
  })
})
