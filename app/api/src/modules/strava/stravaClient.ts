import { config, type StravaConfig } from '../../config.js'
import { StravaModel } from './stravaModel.js'
import { StravaService } from './stravaService.js'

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
