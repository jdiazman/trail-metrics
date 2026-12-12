import type { AxiosInstance } from 'axios'
import apiClient from '../app/apiClient.ts'
import type {
  GarminActivity,
  GarminFetchActivitiesParams,
  GarminFetchActivitiesResponse,
  GarminTokenResponse,
} from './garminModel.ts'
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
  async getUserSummary(
    accessToken: string,
    httpClient: AxiosInstance = apiClient,
  ): Promise<unknown> {
    const response = await httpClient.get<unknown>(urls.test, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: '*/*',
      },
    })

    return response.data
  },
  /**
   * Fetches one page of Garmin activity summaries.
   */
  async fetchActivities(
    accessToken: string,
    params: GarminFetchActivitiesParams & { start: number; limit: number },
    httpClient: AxiosInstance = apiClient,
  ): Promise<GarminFetchActivitiesResponse> {
    const response = await httpClient.get<GarminActivity[]>(urls.fetchActivities, {
      params,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
    })

    if (!Array.isArray(response.data)) {
      throw new Error('Garmin activity search returned an invalid response.')
    }

    return response.data
  },
}

export { GarminApi }
