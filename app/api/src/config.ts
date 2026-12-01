import 'dotenv/config'

export interface StravaConfig {
  clientId: string
  clientSecret: string
  refreshToken: string
  accessToken?: string
  expiresAt?: number
}

export interface AppConfig {
  port: number
  strava: StravaConfig
}

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim()
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`)
  }
  return value
}

function optionalEnv(name: string): string | undefined {
  const value = process.env[name]?.trim()
  return value || undefined
}

function optionalIntegerEnv(name: string): number | undefined {
  const value = optionalEnv(name)
  if (value === undefined) return undefined

  if (!/^\d+$/.test(value)) {
    throw new Error(`Environment variable ${name} must be an integer`)
  }
  return Number(value)
}

export const config: AppConfig = {
  port: optionalIntegerEnv('API_PORT') ?? 3000,
  strava: createStravaConfig(),
}

function createStravaConfig(): StravaConfig {
  const strava: StravaConfig = {
    clientId: requiredEnv('STRAVA_CLIENT_ID'),
    clientSecret: requiredEnv('STRAVA_CLIENT_SECRET'),
    refreshToken: requiredEnv('STRAVA_REFRESH_TOKEN'),
  }

  const accessToken = optionalEnv('STRAVA_ACCESS_TOKEN')
  if (accessToken !== undefined) strava.accessToken = accessToken

  const expiresAt = optionalIntegerEnv('STRAVA_ACCESS_TOKEN_EXPIRES_AT')
  if (expiresAt !== undefined) strava.expiresAt = expiresAt

  return strava
}
