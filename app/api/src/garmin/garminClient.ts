import type { AxiosInstance } from "axios"
import type {
  GarminActivity,
  GarminClientConfig,
  GarminFetchActivitiesParams,
  GarminFetchHRVParams,
  GarminTokenResponse,
} from "./garminModel.ts"
import { GarminApi } from "./garminApi.ts"
import type { ActivityRecord, HRV } from "../activities/activityModel.ts"
import { mapGarminActivityToRecord, mapGarminHRVToEntry } from "./garminActivityMapper.ts"

/**
 * Client for Garmin Connect's Personal API.
 */
export class GarminClient {
  private accessToken?: string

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
    if (typeof response !== "string" || response.length === 0) {
      throw new Error("Garmin returned an invalid access token.")
    }

    this.accessToken = response
    return response
  }

  async fetchActivities(
    params: GarminFetchActivitiesParams,
  ): Promise<GarminActivity[]> {
    if (!this.accessToken) {
      throw new Error("Garmin client has not been initialized.")
    }

    const limit = params.limit ?? 99
    let start = params.start ?? 0
    if (!Number.isInteger(limit) || limit < 1) {
      throw new RangeError("Garmin activity page limit must be a positive integer.")
    }
    if (!Number.isInteger(start) || start < 0) {
      throw new RangeError("Garmin activity start offset must be a non-negative integer.")
    }

    const activities: GarminActivity[] = []
    while (true) {
      const page = await GarminApi.fetchActivities(
        this.accessToken,
        { ...params, start, limit },
        this.httpClient,
      )
      activities.push(...page)
      if (page.length < limit) {
        return activities
      }

      start += page.length
    }
  }
/*
 * Retrieves activities from garmin API and maps them to 
 * internal domain.
 * @param params 
 * @returns ActivityRecord[]
 */
  async fetchActivityRecords(
    params: GarminFetchActivitiesParams,
  ): Promise<ActivityRecord[]> {
    const activities = await this.fetchActivities(params)
    return activities.map(mapGarminActivityToRecord)
  }

/*
 * Retrieves HRV entries from garmin API and maps them to
 * internal domain.
 * @param params
 * @returns ActivityRecord[]
 */
  async fetchHRVRecords(
    params: GarminFetchHRVParams,
  ): Promise<HRV[]> {
    if (!this.accessToken) {
      throw new Error("Garmin client has not been initialized.")
    }

    const hrvEntries = await GarminApi.fetchHRV(
      this.accessToken,
      params,
      this.httpClient,
    )
    return hrvEntries.map(mapGarminHRVToEntry)
  }
}



// Singleton instance and initialization logic for the GarminClient
let garminClientInstance: GarminClient | undefined
let initializationPromise: Promise<GarminClient> | undefined

/**
 * Initializes the Garmin client. If the client has already been initialized, it returns the existing instance.
 * @param clientConfig 
 * @returns A promise that resolves to the initialized Garmin client.
 */
export const initGarminClient = (
  clientConfig: GarminClientConfig,
): Promise<GarminClient> => {
  if (garminClientInstance) return Promise.resolve(garminClientInstance)
  if (initializationPromise) return initializationPromise

  const client = new GarminClient(clientConfig)
  initializationPromise = client
    .requestAccessToken()
    .then(() => {
      garminClientInstance = client
      console.info("Garmin client initialized.")
      return client
    })
    .catch((error: unknown) => {
      initializationPromise = undefined
      throw error
    })

  return initializationPromise
}

/**
 * Gets the singleton instance of the Garmin client. If the client has not been initialized yet, it will initialize it first.
 * @param clientConfig 
 * @returns 
 */
export const getGarminClient = async (
  clientConfig: GarminClientConfig,
): Promise<GarminClient> => {
  if (!garminClientInstance) {
    return await initGarminClient(clientConfig)
  }
  return garminClientInstance
}