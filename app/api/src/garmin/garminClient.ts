import type { AxiosInstance } from 'axios'
import type { GarminClientConfig, GarminTokenResponse } from './garminModel.ts'
import { GarminApi } from './garminApi.ts'

/**
 * Client for Garmin Connect's Personal API.
 */
export class GarminClient {
  constructor(
    private readonly clientConfig: GarminClientConfig,
    private readonly httpClient?: AxiosInstance,
  ) {}
  /**
   * Requests an access token from Garmin Connect.
   * @throws {Error} If the request fails or the response is invalid.
   * @returns A promise that resolves to the GarminTokenResponse object containing the access token and related information.
   */
  async requestAccessToken(): Promise<GarminTokenResponse> {
    const response = await GarminApi.requestAccessToken(
      this.clientConfig.apiKey,
      this.httpClient,
    )
    return response
  }
}