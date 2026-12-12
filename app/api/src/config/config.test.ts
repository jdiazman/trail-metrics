import { afterEach, describe, expect, it, vi } from 'vitest'
import { getConfig, loadConfig } from './config.ts'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('loadConfig', () => {
  it('loads server and client configuration from APP_CONFIG', () => {
    const config = loadConfig(
      JSON.stringify({
        server: { port: 3000 },
        clients: {
          strava: {
            clientId: 'client-id',
            clientSecret: 'client-secret',
            refreshToken: 'refresh-token',
            accessToken: 'access-token',
            expiresAt: 1_900_000_000,
          },
          garmin: { apiKey: 'garmin-api-key' },
        },
        database: {
          host: 'localhost',
          port: 5432,
          username: 'user',
          password: 'password',
          database: 'database',
        },
      }),
    )

    expect(config.server.port).toBe(3000)
    expect(config.clients.garmin?.apiKey).toBe('garmin-api-key')
    expect(config.clients.strava).toMatchObject({
      clientId: 'client-id',
      clientSecret: 'client-secret',
      refreshToken: 'refresh-token',
      accessToken: 'access-token',
      expiresAt: 1_900_000_000,
    })
  })

  it('rejects configuration with an invalid port', () => {
    const rawConfig = JSON.stringify({
      server: { port: 0 },
      clients: {
        strava: {
          clientId: 'client-id',
          clientSecret: 'client-secret',
          refreshToken: 'refresh-token',
        },
      },
    })

    expect(() => loadConfig(rawConfig)).toThrow()
  })

  it('returns the same lazily loaded config instance on subsequent calls', () => {
    vi.stubEnv(
      'APP_CONFIG',
      JSON.stringify({
        server: { port: 3000 },
        clients: {
          strava: {
            clientId: 'client-id',
            clientSecret: 'client-secret',
            refreshToken: 'refresh-token',
          },
          garmin: { apiKey: 'garmin-api-key' },
        },
        database: {
          host: 'localhost',
          port: 5432,
          username: 'user',
          password: 'password',
          database: 'database',
        },
      }),
    )

    const config = getConfig()

    expect(getConfig()).toBe(config)
  })
})
