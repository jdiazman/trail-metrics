import type { AxiosInstance } from "axios"
import type { GarminClientConfig, GarminTokenResponse } from "./garminModel.ts"
import { GarminApi } from "./garminApi.ts"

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

  async getUserSummary(): Promise<unknown> {
    if (!this.accessToken) {
      throw new Error("Garmin client has not been initialized.")
    }

    return GarminApi.getUserSummary(this.accessToken, this.httpClient)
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