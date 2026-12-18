import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deleteGoal, getGoals, updateGoal } from './GoalsApi.ts'
import { GoalsCard } from './GoalsCard.tsx'

vi.mock('./GoalsApi.ts', () => ({
  createGoal: vi.fn(),
  deleteGoal: vi.fn(),
  getGoals: vi.fn(),
  updateGoal: vi.fn(),
}))

const goal = {
  id: '12',
  activityCategory: 'running' as const,
  metric: 'distance_m' as const,
  period: 'weekly' as const,
  targetValue: 25000,
  effectiveFrom: '2026-12-14',
  effectiveTo: null,
  createdAt: '2026-12-17T20:00:00.000Z',
}

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('GoalsCard', () => {
  it('shows goals and supports editing and deleting them', async () => {
    vi.mocked(getGoals).mockResolvedValue([goal])
    vi.mocked(updateGoal).mockResolvedValue(goal)
    vi.mocked(deleteGoal).mockResolvedValue()
    render(<GoalsCard />)

    expect(await screen.findByText('Running · 25 km weekly')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Edit Running goal' }))
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Target value' }), {
      target: { value: '30000' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save goal' }))

    await waitFor(() => {
      expect(updateGoal).toHaveBeenCalledWith('12', expect.objectContaining({
        targetValue: 30000,
      }))
    })

    fireEvent.click(screen.getByRole('button', { name: 'Delete Running goal' }))
    await waitFor(() => {
      expect(deleteGoal).toHaveBeenCalledWith('12')
    })
  })
})
