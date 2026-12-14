import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { syncActivities } from './ActivitiesApi.ts'
import type { SyncResult } from './ActivitiesModel.ts'
import { ActivitySyncCard } from './ActivitySyncCard.tsx'

vi.mock('./ActivitiesApi.ts', () => ({
  syncActivities: vi.fn(),
}))

const mockedSyncActivities = vi.mocked(syncActivities)

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('ActivitySyncCard', () => {
  it('shows ready status and updates after a successful sync', async () => {
    let resolveSync: (result: SyncResult) => void = () => {}
    mockedSyncActivities.mockReturnValue(
      new Promise((resolve) => {
        resolveSync = resolve
      }),
    )
    render(<ActivitySyncCard />)

    expect(screen.getByText('Ready to fetch your latest Garmin activities.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Refresh activities' }))

    const fetchingButton = screen.getByRole('button', { name: 'Fetching…' })
    expect(fetchingButton.hasAttribute('disabled')).toBe(true)

    resolveSync({ status: 'completed', syncedCount: 3 })

    expect(await screen.findByText(/3 activities synced at/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Refresh activities' })).toBeTruthy()
  })

  it('displays an API error when syncing fails', async () => {
    mockedSyncActivities.mockRejectedValue(new Error('Sync unavailable'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<ActivitySyncCard />)

    fireEvent.click(screen.getByRole('button', { name: 'Refresh activities' }))

    expect(await screen.findByText('Sync unavailable')).toBeTruthy()
  })
})
