import { describe, expect, it } from 'vitest'
import { loadConfig } from './config.ts'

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
          user: 'user',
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
})
