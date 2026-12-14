export type SyncResult = {
  status: 'completed'
  syncedCount: number
}

const isSyncResult = (value: unknown): value is SyncResult =>
  typeof value === 'object' &&
  value !== null &&
  'status' in value &&
  value.status === 'completed' &&
  'syncedCount' in value &&
  typeof value.syncedCount === 'number' &&
  Number.isFinite(value.syncedCount)

export const syncActivities = async (): Promise<SyncResult> => {
  const response = await fetch('/api/garmin/activities/sync', {
    method: 'POST',
  })
  if (!response.ok) {
    throw new Error(`Sync failed with status ${response.status}.`)
  }
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Expected the activity sync endpoint to return JSON.')
  }

  const result: unknown = await response.json()
  if (!isSyncResult(result)) {
    throw new Error('The activity sync endpoint returned an invalid response.')
  }

  return result
}