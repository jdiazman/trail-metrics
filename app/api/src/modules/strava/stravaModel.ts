export interface StravaActivity {
  id?: number
  name?: string
  type?: string
  sport_type?: string
  distance?: number
  total_elevation_gain?: number
  start_date?: string
  [key: string]: unknown
}

export interface StravaTokenResponse {
  access_token: string
  expires_at: number
  refresh_token?: string
}

export interface StravaGetActivitiesOptions {
  after?: number
  before?: number
  page?: number
  perPage?: number
  per_page?: number
}

export interface StravaModelConfig {
  clientId: string
  clientSecret: string
  refreshToken: string
  accessToken?: string
  expiresAt?: number
  tokenUrl?: string
  baseUrl?: string
  fetchImpl?: typeof fetch
}

export class StravaApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly stravaMessage?: string,
  ) {
    super(message)
  }
}
