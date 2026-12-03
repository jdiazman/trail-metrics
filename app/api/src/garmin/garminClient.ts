import type { GarminClientConfig, GarminTokenResponse } from './garminModel.ts'

const TOKEN_URL =
  'https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Client for Garmin Connect's Personal API.
 */
export class GarminClient {
  constructor(
    private readonly clientConfig: GarminClientConfig,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async requestAccessToken(): Promise<GarminTokenResponse> {
    const response = await this.fetchImpl(TOKEN_URL, {
      method: 'POST',
      headers: {
        Authorization: `ApiKey ${this.clientConfig.apiKey}`,
        Accept: 'application/json',
      },
    })

    if (!response.ok) {
      const statusText = response.statusText ? `: ${response.statusText}` : ''
      throw new Error(`Garmin access-token request failed (${response.status})${statusText}`)
    }

    const responseBody = await response.text()
    let responseData: unknown
    try {
      responseData = JSON.parse(responseBody)
    } catch {
      responseData = responseBody
    }

    if (typeof responseData === 'string') {
      if (!responseData) {
        throw new Error('Garmin token endpoint returned an empty response')
      }
      //TODO: for now logging,
      console.debug('Garmin token response summary (values redacted):', { format: 'text', length: responseData.length })
      return responseData
    }

    if (!isRecord(responseData)) {
      throw new Error('Garmin token endpoint returned an unsupported response format')
    }

    const fields = Object.fromEntries(
      Object.entries(responseData).map(([key, value]) => [
        key,
        Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value,
      ]),
    )
     //TODO: for now logging,
    console.debug('Garmin token response summary (values redacted):', {
      format: 'json',
      fields,
      hasAccessToken: typeof responseData.access_token === 'string',
      hasRefreshToken: typeof responseData.refresh_token === 'string',
    })

    return responseData
  }

}
