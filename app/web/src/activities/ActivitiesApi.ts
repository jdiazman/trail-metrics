import {
  ActivitySummaryListSchema,
  ActivitySyncResultSchema,
} from './ActivitiesSchema.ts'
import type { ActivitySummary, SyncResult } from './ActivitiesModel.ts'

export const syncActivities = async (): Promise<SyncResult> => {
  const response = await fetch('/api/activities/sync/garmin', {
    method: 'POST',
  })
  if (!response.ok) {
    throw new Error(`Sync failed with status ${response.status}.`)
  }
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Expected the activity sync endpoint to return JSON.')
  }

  const result = ActivitySyncResultSchema.safeParse(await response.json())
  if (!result.success) {
    throw new Error('The activity sync endpoint returned an invalid response.')
  }

  return result.data
}

export const syncHRVStatus = async (): Promise<SyncResult> => {
  const response = await fetch('/api/activities/sync/hrv/garmin', {
    method: 'POST',
  })
  if (!response.ok) {
    throw new Error(`Sync failed with status ${response.status}.`)
  }
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Expected the hrv sync endpoint to return JSON.')
  }

  const result = ActivitySyncResultSchema.safeParse(await response.json())
  if (!result.success) {
    throw new Error('The hrv sync endpoint returned an invalid response.')
  }

  return result.data
}

export const getCurrentWeekActivities = async (): Promise<ActivitySummary[]> => {
  const response = await fetch('/api/activities/current-week', {
    cache: 'no-store',
  })
  if (!response.ok) {
    throw new Error(`Activity list request failed with status ${response.status}.`)
  }
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Expected the activity list endpoint to return JSON.')
  }

  const result = ActivitySummaryListSchema.safeParse(await response.json())
  if (!result.success) {
    throw new Error('The activity list endpoint returned an invalid response.')
  }

  return result.data
}
