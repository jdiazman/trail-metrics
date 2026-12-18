import { afterEach, describe, expect, it, vi } from 'vitest'
import { createGoal, deleteGoal, getGoals, updateGoal } from './GoalsApi.ts'
import type { GoalInput } from './GoalsSchema.ts'

const goal = {
  id: '12',
  activityCategory: 'running',
  metric: 'distance_m',
  period: 'weekly',
  targetValue: 25000,
  effectiveFrom: '2026-12-14',
  effectiveTo: null,
  createdAt: '2026-12-17T20:00:00.000Z',
}

const goalInput: GoalInput = {
  activityCategory: 'running',
  metric: 'distance_m',
  period: 'weekly',
  targetValue: 25000,
  effectiveFrom: '2026-12-14',
  effectiveTo: null,
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('GoalsApi', () => {
  it('lists and creates goals', async () => {
    const fetchMock = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify([goal]), {
        headers: { 'content-type': 'application/json' },
      }))
      .mockResolvedValueOnce(new Response(JSON.stringify(goal), {
        headers: { 'content-type': 'application/json' },
      }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(getGoals()).resolves.toEqual([goal])
    await expect(createGoal(goalInput)).resolves.toEqual(goal)
    expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/goals', {
      cache: 'no-store',
    })
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(goalInput),
    })
  })

  it('updates and deletes a goal', async () => {
    const fetchMock = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify(goal), {
        headers: { 'content-type': 'application/json' },
      }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(updateGoal('12', goalInput)).resolves.toEqual(goal)
    await expect(deleteGoal('12')).resolves.toBeUndefined()
    expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/goals/12', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(goalInput),
    })
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/goals/12', {
      method: 'DELETE',
    })
  })

  it('surfaces endpoint errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockResolvedValue(
        new Response(JSON.stringify({ error: 'Goal not found.' }), {
          status: 404,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    )

    await expect(deleteGoal('99')).rejects.toThrow('Goal not found.')
  })
})
