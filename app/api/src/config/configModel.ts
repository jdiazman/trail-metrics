
// Raw env vars
export interface StravaConfigRaw {
  clientId: string
  clientSecret: string
  refreshToken: string
  accessToken?: string
  expiresAt?: number
}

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

export class ServerConfig {
  port: number

  constructor(port: number) {
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('API port must be an integer between 1 and 65535')
    }

    this.port = port
  }
}

export class ClientsConfig {
  strava: StravaConfig

  constructor(strava: StravaConfig) {
    this.strava = strava
  }
}

export class TrailMetricsConfig {
  server: ServerConfig
  clients: ClientsConfig

  constructor(server: ServerConfig, clients: ClientsConfig) {
    this.server = server
    this.clients = clients
  }
}
