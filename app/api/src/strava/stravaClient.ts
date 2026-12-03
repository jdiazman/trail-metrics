import type { StravaClientConfig, StravaTokenResponse } from './stravaModel.ts'


/**
 * A client for interacting with the Strava API, handling access token management and refresh logic.
 */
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
  /**
   * Gets a valid access token for the Strava API. If the current access token is expired or not present, it will refresh the token using the refresh token.
   * @returns A promise that resolves to a valid access token string.
   */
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
  /**
   * Refreshes the access token using the refresh token. This method is called internally when the access token is expired or not present. It updates the access token, refresh token, and expiration time in memory.
   * @returns A promise that resolves when the access token has been refreshed successfully.
   */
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
    //TODO: remove logging, debugging
    console.info('Strava token refreshed; rotated refresh token kept in memory.')
    console.log('AT:', this.accessToken)
    console.log('RT:', this.refreshToken)
    console.log('Expires at:', this.expiresAt)
  }

  }
  
// Singleton instance and initialization logic for the StravaClient
let stravaClientInstance: StravaClient | undefined
let initializationPromise: Promise<StravaClient> | undefined

/**
 * Initializes the Strava client and returns a promise resolving to the client instance.
 * @returns A promise that resolves to the initialized Strava client.
 */
export function initStravaClient(clientConfig: StravaClientConfig): Promise<StravaClient> {
  if (stravaClientInstance) return Promise.resolve(stravaClientInstance)
  if (initializationPromise) return initializationPromise

  const client = new StravaClient(clientConfig)
  initializationPromise = client
    .getAccessToken()
    .then(() => {
      stravaClientInstance = client
      console.info('Strava client initialized.')
      return client
    })
    .catch((error: unknown) => {
      initializationPromise = undefined
      throw error
    })

  return initializationPromise
}

/**
 * Gets the singleton instance of the Strava client. If the client has not been initialized yet, it will initialize it first.
 * @returns A promise that resolves to the Strava client instance.
 */
export async function getStravaClient(clientConfig: StravaClientConfig): Promise<StravaClient> {
  if (!stravaClientInstance) {
    return await initStravaClient(clientConfig)
  }
  return stravaClientInstance
}
