
// Config model
export class StravaConfig {
  clientId: string
  clientSecret: string
  refreshToken: string
  accessToken?: string
  expiresAt?: number

  constructor(
    clientId: string,
    clientSecret: string,
    refreshToken: string,
    accessToken?: string,
    expiresAt?: number,
  ) {
    if (!clientId || !clientSecret || !refreshToken) {
      throw new Error('Missing required Strava configuration')
    }

    this.clientId = clientId
    this.clientSecret = clientSecret
    this.refreshToken = refreshToken
    if (accessToken !== undefined) this.accessToken = accessToken
    if (expiresAt !== undefined) this.expiresAt = expiresAt
  }
}

export class GarminConfig {
  apiKey: string

  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error('Missing required Garmin API key')
    }

    this.apiKey = apiKey
  }
}

export class ServerConfig {
  port: number

  constructor(port: number) {
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('API port must be an integer between 1 and 65535')
    }

    this.port = port
  }
}

export class DatabaseConfig {
  host: string
  port: number
  username: string
  password: string
  database: string

  constructor(host: string, port: number, username: string, password: string, database: string) {
    if (!host || !port || !username || !password || !database) {
      throw new Error('Missing required Database configuration')
    }

    this.host = host
    this.port = port
    this.username = username
    this.password = password
    this.database = database
  }
}

export class ClientsConfig {
  strava: StravaConfig
  garmin: GarminConfig

  constructor(strava: StravaConfig, garmin: GarminConfig) {
    this.strava = strava
    this.garmin = garmin
  }
}

export class TrailMetricsConfig {
  server: ServerConfig
  clients: ClientsConfig
  database: DatabaseConfig

  constructor(server: ServerConfig, clients: ClientsConfig, database: DatabaseConfig) {
    this.server = server
    this.clients = clients
    this.database = database
  }
}
