import type { AxiosInstance } from 'axios'
import apiClient from '../app/apiClient.ts'
import type {
  GarminActivity,
  GarminFetchActivitiesParams,
  GarminFetchActivitiesResponse,
  GarminFetchHRVParams,
  GarminFetchHRVResponse,
  GarminTokenResponse,
} from './garminModel.ts'
import { GarminHRVResponseSchema } from './garminSchema.ts'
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
  /**
   * Fetches HRV summary
   */
  async fetchHRV(
    accessToken: string,
    params: GarminFetchHRVParams,
    httpClient: AxiosInstance = apiClient,
  ): Promise<GarminFetchHRVResponse> {
    const url = `${urls.fetchHRV}/${encodeURIComponent(params.startDate)}/${encodeURIComponent(params.endDate)}`
    const response = await httpClient.get<unknown>(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
    })

    const parsedResponse = GarminHRVResponseSchema.safeParse(response.data)
    if (!parsedResponse.success) {
      throw new Error(
        `Garmin HRV endpoint returned an invalid response: ${parsedResponse.error.message}`,
      )
    }

    return parsedResponse.data
  }
}

export { GarminApi }
