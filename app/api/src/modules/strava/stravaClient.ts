import { config } from '../../config.js'
import type { StravaClientConfig, StravaTokenResponse } from './stravaModel.js'

export class StravaClient {
  private accessToken: string | undefined
  private refreshToken: string
  private expiresAt: number
  private refreshInProgress: Promise<void> | undefined

  constructor(
    private readonly clientConfig: StravaClientConfig,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {
    this.accessToken = clientConfig.accessToken
    this.refreshToken = clientConfig.refreshToken
    this.expiresAt = clientConfig.expiresAt ?? 0
  }

  async getAccessToken(): Promise<string> {
    if (!this.accessToken || Date.now() / 1000 >= this.expiresAt) {
      if (!this.refreshInProgress) {
        this.refreshInProgress = this.refreshAccessToken()
      }

      const refreshInProgress = this.refreshInProgress
      try {
        await refreshInProgress
      } finally {
        if (this.refreshInProgress === refreshInProgress) {
          this.refreshInProgress = undefined
        }
      }
    }

    if (!this.accessToken) {
      throw new Error('Strava authentication did not return an access token')
    }
    return this.accessToken
  }

  private async refreshAccessToken(): Promise<void> {
    const body = new URLSearchParams({
      client_id: this.clientConfig.clientId,
      client_secret: this.clientConfig.clientSecret,
      grant_type: 'refresh_token',
      refresh_token: this.refreshToken,
    })

    const response = await this.fetchImpl(
      this.clientConfig.tokenUrl ?? 'https://www.strava.com/oauth/token',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      },
    )

    const responseBody = await response.text()
    if (!response.ok) {
      throw new Error(
        `Strava token refresh failed (${response.status}): ${responseBody || response.statusText}`,
      )
    }

    const data = JSON.parse(responseBody) as StravaTokenResponse
    if (!data.access_token || !data.refresh_token || !data.expires_at) {
      throw new Error('Strava token response is missing an access token, refresh token, or expiry')
    }

    this.accessToken = data.access_token
    this.refreshToken = data.refresh_token
    this.expiresAt = data.expires_at
    console.info('Strava token refreshed; rotated refresh token kept in memory.')
  }
}

export const stravaClient = new StravaClient(config.strava)
