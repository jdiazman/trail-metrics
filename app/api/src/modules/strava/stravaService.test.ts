import { describe, expect, it } from 'vitest'
import { StravaService, type StravaClientPort } from './stravaService.js'
import type { StravaActivity } from './stravaModel.js'

describe('StravaService', () => {
  it('filters run and hike activities', () => {
    const client: StravaClientPort = {
      getActivities: async () => [],
      getActivity: async () => ({}),
    }
    const service = new StravaService(client)

    const activities: StravaActivity[] = [
      { name: 'Morning Run', sport_type: 'Run', distance: 5000, total_elevation_gain: 100 },
      { name: 'Trail outing', sport_type: 'TrailRun', distance: 12000, total_elevation_gain: 300 },
      { name: 'Evening ride', sport_type: 'Ride', distance: 40000, total_elevation_gain: 20 },
    ]

    expect(service.filterRunAndHikeActivities(activities)).toEqual(activities.slice(0, 2))
  })

  it('paginates activities and returns the complete list', async () => {
    let page = 0
    const client: StravaClientPort = {
      getActivities: async (options) => {
        page += 1
        expect(options?.perPage).toBe(2)
        return page === 1
          ? [{ id: 1 }, { id: 2 }]
          : [{ id: 3 }]
      },
      getActivity: async () => ({}),
    }
    const service = new StravaService(client)

    const activities = await service.getActivities({ perPage: 2 })
    expect(activities.map((activity) => activity.id)).toEqual([1, 2, 3])
  })
})
