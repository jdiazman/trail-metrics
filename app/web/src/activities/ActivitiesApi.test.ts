import { afterEach, describe, expect, it, vi } from 'vitest'
import { syncActivities } from './ActivitiesApi.ts'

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
