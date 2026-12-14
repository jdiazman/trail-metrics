import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  getCurrentWeekActivities,
  syncActivities,
} from './ActivitiesApi.ts'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('syncActivities', () => {
  it('posts to the Garmin sync endpoint and returns a valid result', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ status: 'completed', syncedCount: 2 }), {
        headers: { 'content-type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await expect(syncActivities()).resolves.toEqual({
      status: 'completed',
      syncedCount: 2,
    })
    expect(fetchMock).toHaveBeenCalledWith('/api/garmin/activities/sync', {
      method: 'POST',
    })
  })

  describe('getCurrentWeekActivities', () => {
    it('fetches current-week activity summaries without date parameters', async () => {
      const activity = {
        provider: 'garmin',
        providerActivityId: 'activity-1',
        activityCategory: 'running',
        sourceActivityType: 'trail_running',
        startedAt: '2026-12-14T08:30:00.000Z',
        distanceM: 5000,
        durationSeconds: 1500,
        elevationGainM: 25,
      }
      const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(JSON.stringify([activity]), {
          headers: { 'content-type': 'application/json' },
        }),
      )
      vi.stubGlobal('fetch', fetchMock)

      await expect(getCurrentWeekActivities()).resolves.toEqual([activity])
      expect(fetchMock).toHaveBeenCalledWith('/api/activities/current-week', {
        cache: 'no-store',
      })
    })

    it('rejects invalid activity summaries', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn<typeof fetch>().mockResolvedValue(
          new Response(JSON.stringify([{ provider: 'unknown' }]), {
            headers: { 'content-type': 'application/json' },
          }),
        ),
      )

      await expect(getCurrentWeekActivities()).rejects.toThrow(
        'The activity list endpoint returned an invalid response.',
      )
    })
  })

  it('reports an unsuccessful HTTP response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 503 })),
    )

    await expect(syncActivities()).rejects.toThrow('Sync failed with status 503.')
  })

  it('rejects an invalid sync response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockResolvedValue(
        new Response(JSON.stringify({ status: 'completed', syncedCount: 'two' }), {
          headers: { 'content-type': 'application/json' },
        }),
      ),
    )

    await expect(syncActivities()).rejects.toThrow(
      'The activity sync endpoint returned an invalid response.',
    )
  })
})
