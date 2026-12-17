import { GoalListSchema, GoalSchema } from './GoalsSchema.ts'
import type { Goal, GoalInput } from './GoalsSchema.ts'

const readError = async (response: Response, action: string): Promise<never> => {
  const body: unknown = await response.json().catch(() => null)
  if (
    typeof body === 'object'
    && body !== null
    && 'error' in body
    && typeof body.error === 'string'
  ) {
    throw new Error(body.error)
  }
  throw new Error(`${action} failed with status ${response.status}.`)
}

const readGoal = async (response: Response, action: string): Promise<Goal> => {
  if (!response.ok) return readError(response, action)
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error(`Expected the ${action.toLowerCase()} endpoint to return JSON.`)
  }

  const result = GoalSchema.safeParse(await response.json())
  if (!result.success) {
    throw new Error(`The ${action.toLowerCase()} endpoint returned an invalid response.`)
  }
  return result.data
}

export const getGoals = async (): Promise<Goal[]> => {
  const response = await fetch('/api/goals', { cache: 'no-store' })
  if (!response.ok) return readError(response, 'Goal list request')
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Expected the goal list endpoint to return JSON.')
  }

  const result = GoalListSchema.safeParse(await response.json())
  if (!result.success) {
    throw new Error('The goal list endpoint returned an invalid response.')
  }
  return result.data
}

export const createGoal = async (goal: GoalInput): Promise<Goal> =>
  readGoal(
    await fetch('/api/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(goal),
    }),
    'Goal creation',
  )

export const updateGoal = async (id: string, goal: GoalInput): Promise<Goal> =>
  readGoal(
    await fetch(`/api/goals/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(goal),
    }),
    'Goal update',
  )

export const deleteGoal = async (id: string): Promise<void> => {
  const response = await fetch(`/api/goals/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
  if (!response.ok) return readError(response, 'Goal deletion')
}
