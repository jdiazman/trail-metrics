import type { AxiosInstance } from 'axios'
import apiClient from '../app/apiClient.ts'
import type { GarminTokenResponse } from './garminModel.ts'
import urls from './garminUrls.ts'

/**
 * Client for Garmin Connect's Personal API.
 */
const GarminApi = {
  /**
   * Requests an access token from Garmin Connect.
   * @throws {Error} If the request fails or the response is invalid.
   * @returns A promise that resolves to the GarminTokenResponse object containing the access token and related information.
   */
  async requestAccessToken(
    apiKey: string,
    httpClient: AxiosInstance = apiClient,
  ): Promise<GarminTokenResponse> {
    const response = await httpClient.post<GarminTokenResponse>(urls.token, undefined, {
      headers: {
        Authorization: `ApiKey ${apiKey}`,
        Accept: '*/*',
      },
      responseType: 'text',
    })

    return response.data
  },
}

export { GarminApi }
