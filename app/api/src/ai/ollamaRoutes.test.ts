import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../app.ts'
import { query } from '../services/postgres.ts'
import { generateAnalysis } from './ollamaClient.ts'

vi.mock('../services/postgres.ts', () => ({ query: vi.fn() }))
vi.mock('./ollamaClient.ts', () => ({ generateAnalysis: vi.fn() }))

const withServer = async (
  run: (baseUrl: string) => Promise<void>,
): Promise<void> => {
  const server = createApp().listen(0)
  await new Promise<void>((resolve) => server.once('listening', resolve))

  const address = server.address()
  if (!address || typeof address === 'string') {
    throw new Error('Test server did not bind to a TCP port.')
  }

  try {
    await run(`http://127.0.0.1:${address.port}`)
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error)
        } else {
          resolve()
        }
      })
    })
  }
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe('/ai/analyze/daily', () => {
  it('returns the validated analysis JSON directly', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce({
        rows: [{
          currentDistance: 12000,
          currentElevation: 450,
          currentActivities: 3,
          currentDuration: 5400,
          previousDistance: 18000,
          previousElevation: 700,
          eightWeekDistance: 140000,
          eightWeekElevation: 5600,
          eightWeekActivities: 24,
        }],
      } as never)
      .mockResolvedValueOnce({ rows: [] } as never)
      .mockResolvedValueOnce({ rows: [] } as never)
      .mockResolvedValueOnce({ rows: [] } as never)
      .mockResolvedValueOnce({ rows: [] } as never)
    const analysis = {
      summary: 'Volumen estable.',
      progress: { distance: null, elevation: null, activities: null },
      status: 'INSUFFICIENT_DATA',
      strengths: [],
      weaknesses: [],
      recommendations: [],
      confidence: 'low',
    }
    vi.mocked(generateAnalysis).mockResolvedValue(JSON.stringify(analysis))

    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/ai/analyze/daily`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toContain('application/json')
      await expect(response.json()).resolves.toEqual(analysis)
    })

    expect(generateAnalysis).toHaveBeenCalledOnce()
    expect(generateAnalysis).toHaveBeenCalledWith(
      expect.stringContaining('"activities": null'),
    )
  })
})
