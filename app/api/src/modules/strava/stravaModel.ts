export interface StravaTokenResponse {
  access_token: string
  expires_at: number
  refresh_token: string
}

export interface StravaClientConfig {
  clientId: string
  clientSecret: string
  refreshToken: string
  accessToken?: string
  expiresAt?: number
  tokenUrl?: string
}
