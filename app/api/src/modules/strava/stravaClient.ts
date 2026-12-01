import { config, type StravaConfig } from '../../config.js'
import { StravaService } from './stravaService.js'
import { StravaApiError, type StravaActivity, type StravaGetActivitiesOptions, type StravaModelConfig, type StravaTokenResponse } from './stravaModel.js'

/**
 * StravaClient is a class that encapsulates the Strava API client functionality. 
 * It initializes the StravaModel and StravaService instances using the provided configuration at initialization. 
 */
export class StravaClient {
  readonly model: StravaModel
  readonly service: StravaService

  constructor(stravaConfig: StravaConfig) {
    this.model = new StravaModel({
      clientId: stravaConfig.clientId,
      clientSecret: stravaConfig.clientSecret,
      refreshToken: stravaConfig.refreshToken,
      ...(stravaConfig.accessToken === undefined
        ? {}
        : { accessToken: stravaConfig.accessToken }),
      ...(stravaConfig.expiresAt === undefined
        ? {}
        : { expiresAt: stravaConfig.expiresAt }),
    })
    this.service = new StravaService(this.model)
  }
}

export const stravaClient = new StravaClient(config.strava)



/**
 * StravaModel is a class that handles the low-level interactions with the Strava API. 
 * It manages access tokens, refreshes them when necessary, and provides methods to fetch activities and specific activity details.
 */
class StravaModel {
  private accessToken: string | undefined
  private expiresAt = 0
  private readonly fetchImpl: typeof fetch

  constructor(private readonly config: StravaModelConfig) {
    this.accessToken = config.accessToken
    this.expiresAt = config.expiresAt ?? 0
    this.fetchImpl = config.fetchImpl ?? fetch
  }

  async refreshToken(): Promise<void> {
    const body = new URLSearchParams({
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      grant_type: 'refresh_token',
      refresh_token: this.config.refreshToken,
    })

    const response = await this.fetchImpl(
      this.config.tokenUrl ?? 'https://www.strava.com/oauth/token',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      },
    )

    if (!response.ok) {
      const stravaMessage = await this.readErrorMessage(response)
      throw new StravaApiError(
        `Strava token refresh failed (${response.status})${stravaMessage ? `: ${stravaMessage}` : ''}`,
        response.status,
        stravaMessage,
      )
    }

    const data = await response.json() as StravaTokenResponse
    this.accessToken = data.access_token
    this.expiresAt = data.expires_at
  }

  private async ensureToken(): Promise<void> {
    if (!this.accessToken || Date.now() / 1000 >= this.expiresAt) {
      await this.refreshToken()
    }
  }

  async getActivities(options: StravaGetActivitiesOptions = {}): Promise<StravaActivity[]> {
    const params: Record<string, string | number> = {}
    if (options.after !== undefined) params.after = options.after
    if (options.before !== undefined) params.before = options.before
    if (options.page !== undefined) params.page = options.page

    const perPage = options.perPage ?? options.per_page
    if (perPage !== undefined) params.per_page = perPage

    return await this.get<StravaActivity[]>('/athlete/activities', params)
  }

  async getActivity(activityId: number | string): Promise<StravaActivity> {
    return await this.get<StravaActivity>(`/activities/${activityId}`)
  }

  async get<T>(endpoint: string, params?: Record<string, string | number>): Promise<T> {
    return await this.rawGet<T>(endpoint, params)
  }

  private async rawGet<T>(endpoint: string, params?: Record<string, string | number>): Promise<T> {
    await this.ensureToken()
    const url = new URL(`${this.config.baseUrl ?? 'https://www.strava.com/api/v3'}${endpoint}`)
    if (params) {
      for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value))
    }
    const response = await this.fetchImpl(url, {
      headers: { Authorization: `Bearer ${this.accessToken}` },
    })
    if (!response.ok) {
      const stravaMessage = await this.readErrorMessage(response)
      throw new StravaApiError(
        `Strava API request failed (${response.status})${stravaMessage ? `: ${stravaMessage}` : ''}`,
        response.status,
        stravaMessage,
      )
    }
    return await response.json() as T
  }

  private async readErrorMessage(response: Response): Promise<string | undefined> {
    try {
      const body = await response.text()
      if (!body) return undefined

      try {
        const json = JSON.parse(body) as {
          message?: string
          errors?: Array<{ field?: string; code?: string }>
        }
        if (json.message) return json.message
        if (json.errors?.length) {
          return json.errors
            .map((error) => [error.field, error.code].filter(Boolean).join(': '))
            .join('; ')
        }
      } catch {
        return body
      }
    } catch {
      return undefined
    }
    return undefined
  }
}
