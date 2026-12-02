import type { StravaActivity, StravaGetActivitiesOptions } from './stravaModel.js'

export interface StravaClientPort {
  getActivities(options?: StravaGetActivitiesOptions): Promise<StravaActivity[]>
  getActivity(activityId: number | string): Promise<StravaActivity>
}

export interface StravaActivitySummary {
  count: number
  totalDistanceKm: number
  totalElevationGainM: number
  activities: StravaActivity[]
}

export interface StravaServiceOptions {
  afterTimestamp?: number
  perPage?: number
}

export class StravaService {
  constructor(private readonly client: StravaClientPort) {}

  async getActivities(options: StravaServiceOptions = {}): Promise<StravaActivity[]> {
    const perPage = options.perPage ?? 200
    const activities: StravaActivity[] = []
    let page = 1

    while (true) {
      const batch = await this.client.getActivities({
        ...(options.afterTimestamp === undefined ? {} : { after: options.afterTimestamp }),
        page,
        perPage,
      })

      if (!batch.length) break
      activities.push(...batch)
      if (batch.length < perPage) break
      page += 1
    }

    return activities
  }

  async getActivity(activityId: number | string): Promise<StravaActivity> {
    return await this.client.getActivity(activityId)
  }

  isRunOrHike(activity: StravaActivity): boolean {
    const sport = (activity.sport_type ?? activity.type ?? '')
      .toLowerCase()
      .replace(/\s/g, '')
    const name = (activity.name ?? '').toLowerCase()

    if (['run', 'trailrun', 'hike', 'walk'].includes(sport)) return true
    if (/(run|trail|hike)/.test(sport)) return true

    return /(run|trail|hike|race|long run|tempo|interval|fartlek)/.test(name)
  }

  filterRunAndHikeActivities(activities: StravaActivity[]): StravaActivity[] {
    return activities.filter((activity) => this.isRunOrHike(activity))
  }

  async getRecentRunAndHikeSummary(days = 365): Promise<StravaActivitySummary> {
    const afterTimestamp = Math.floor(Date.now() / 1000) - days * 24 * 60 * 60
    const activities = await this.getActivities({ afterTimestamp })
    const filtered = this.filterRunAndHikeActivities(activities)

    return {
      count: filtered.length,
      totalDistanceKm: filtered.reduce((total, activity) => total + (activity.distance ?? 0) / 1000, 0),
      totalElevationGainM: filtered.reduce((total, activity) => total + (activity.total_elevation_gain ?? 0), 0),
      activities: filtered,
    }
  }
}
