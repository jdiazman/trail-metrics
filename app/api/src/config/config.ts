import 'dotenv/config'

import {
  ClientsConfig,
  DatabaseConfig,
  GarminConfig,
  ServerConfig,
  StravaConfig,
  TrailMetricsConfig,
} from './configModel.ts'
import { appConfigSchema } from './configSchema.ts'

/**
 * Loads the configuration from the APP_CONFIG environment variable.
 * @param rawConfig The raw configuration string. If not provided, it will be read from the APP_CONFIG environment variable.
 * @returns The loaded configuration.
 * @throws If the configuration is invalid or missing required fields.
 */
export const loadConfig = (
  rawConfig: string | undefined = process.env.APP_CONFIG,
): TrailMetricsConfig => {
  if (!rawConfig) {
    throw new Error('Missing required APP_CONFIG environment variable')
  }

  const parsedConfig: unknown = JSON.parse(rawConfig)
  const configValues = appConfigSchema.parse(parsedConfig)
  const strava = new StravaConfig(
    configValues.clients.strava.clientId,
    configValues.clients.strava.clientSecret,
    configValues.clients.strava.refreshToken,
    configValues.clients.strava.accessToken,
    configValues.clients.strava.expiresAt,
  )
  const garmin = new GarminConfig(configValues.clients.garmin.apiKey)
  const database = new DatabaseConfig(
    configValues.database.host,
    configValues.database.port,
    configValues.database.username,
    configValues.database.password,
    configValues.database.database
  )

  return new TrailMetricsConfig(
    new ServerConfig(configValues.server.port),
    new ClientsConfig(strava, garmin),
    database
  )
}

let configInstance: TrailMetricsConfig | undefined

export const getConfig = (): TrailMetricsConfig => {
  if (!configInstance) {
    configInstance = loadConfig()
  }

  return configInstance
}