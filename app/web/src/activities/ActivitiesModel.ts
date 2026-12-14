
export type { ActivitySummary, SyncResult } from './ActivitiesSchema.ts'

export type SyncStatus =
  | { kind: 'ready' }
  | { kind: 'loading' }
  | { kind: 'success'; syncedCount: number; completedAt: string }
  | { kind: 'error'; message: string }

export const statusDetails = (status: SyncStatus) => {
  switch (status.kind) {
    case 'ready':
      return {
        label: 'Ready',
        color: 'default' as const,
        message: 'Ready to fetch your latest Garmin activities.',
      }
    case 'loading':
      return {
        label: 'Fetching',
        color: 'info' as const,
        message: 'Fetching and saving activity data…',
      }
    case 'success':
      return {
        label: 'Completed',
        color: 'success' as const,
        message: `${status.syncedCount} activities synced at ${status.completedAt}.`,
      }
    case 'error':
      return {
        label: 'Failed',
        color: 'error' as const,
        message: 'The activity sync could not be completed.',
      }
  }
}