import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getCurrentWeekActivities } from './ActivitiesApi.ts'
import type { ActivitySummary } from './ActivitiesModel.ts'
import { ActivityWeekCard } from './ActivityWeekCard.tsx'

vi.mock('./ActivitiesApi.ts', () => ({
  getCurrentWeekActivities: vi.fn(),
}))

const mockedGetCurrentWeekActivities = vi.mocked(getCurrentWeekActivities)

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('ActivityWeekCard', () => {
  it('shows activity summaries in expandable rows', async () => {
    const activity: ActivitySummary = {
      provider: 'garmin',
      providerActivityId: 'activity-1',
      activityCategory: 'running',
      sourceActivityType: 'trail_running',
      startedAt: '2026-12-14T08:30:00.000Z',
      distanceM: 2500,
      durationSeconds: 3900,
      elevationGainM: 120,
    }
    mockedGetCurrentWeekActivities.mockResolvedValue([activity])

    render(<ActivityWeekCard reloadKey={0} />)

    expect(await screen.findByText('Running')).toBeTruthy()
    expect(screen.getAllByText('2.50 km')).toHaveLength(2)
    fireEvent.click(screen.getByText('Running'))

    expect(await screen.findByText('1h 5m')).toBeTruthy()
    expect(screen.getByText('120 m')).toBeTruthy()
    expect(screen.getByText('Trail Running')).toBeTruthy()
  })

  it('shows an empty state when no activities were returned', async () => {
    mockedGetCurrentWeekActivities.mockResolvedValue([])
    render(<ActivityWeekCard reloadKey={0} />)

    expect(
      await screen.findByText('No activities recorded for this week.'),
    ).toBeTruthy()
  })

  it('reloads activities when the reload button is clicked', async () => {
    const activity: ActivitySummary = {
      provider: 'garmin',
      providerActivityId: 'activity-1',
      activityCategory: 'running',
      sourceActivityType: 'running',
      startedAt: '2026-12-14T08:30:00.000Z',
      distanceM: 2500,
      durationSeconds: 3900,
      elevationGainM: 120,
    }
    mockedGetCurrentWeekActivities
      .mockResolvedValueOnce([activity])
      .mockResolvedValueOnce([activity])
    render(<ActivityWeekCard reloadKey={0} />)
    const categoryLabels = await screen.findAllByText('Running')
    expect(categoryLabels).toHaveLength(2)

    fireEvent.click(
      screen.getByRole('button', { name: 'Reload current-week activities' }),
    )

    await waitFor(() => {
      expect(mockedGetCurrentWeekActivities).toHaveBeenCalledTimes(2)
    })
    expect(await screen.findAllByText('Running')).toHaveLength(2)
  })
})
