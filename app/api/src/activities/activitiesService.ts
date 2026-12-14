import {
  getCurrentWeekUtcRange,
  type ActivityDateRange,
} from './activityHelpers.ts'
import type { ActivityRecord, ActivitySummary } from './activityModel.ts'
import { getGarminClient } from '../garmin/garminClient.ts'
import type { GarminClientConfig } from '../garmin/garminModel.ts'
import { query } from '../services/postgres.ts'
import {
  getCurrentWeekActivitiesSql,
  updateActivitiesSyncStatusSql,
  upsertActivitiesSql,
} from './activitiesQueries.ts'

interface ActivitySummaryQueryRow extends Omit<ActivitySummary, 'startedAt'> {
  startedAt: Date
}

/**
 * Provided a list of activities, it will upsert the app storage.
 * @param activities 
 * @returns 
 */
const upsertActivities = async (
  activities: ActivityRecord[],
): Promise<number> => {
  if (activities.length === 0) return 0

  const rows = activities.map((activity) => ({
    provider: activity.provider,
    provider_activity_id: activity.providerActivityId,
    activity_category: activity.activityCategory,
    source_activity_type: activity.sourceActivityType,
    started_at: activity.startedAt,
    distance_m: activity.distanceM,
    duration_seconds: activity.durationSeconds,
    elevation_gain_m: activity.elevationGainM,
    raw_payload: activity.rawPayload,
  }))
  const result = await query(upsertActivitiesSql, [JSON.stringify(rows)])

  return result.rowCount ?? 0
}

/**
 * Update method for latest successfull activities fetch
 */
export const updateActivitiesSyncStatus = async (): Promise<void> => {
  await query(updateActivitiesSyncStatusSql, ['garmin', 'activities'])
}

export const getCurrentWeekActivities = async (): Promise<ActivitySummary[]> => {
  const { start, endExclusive } = getCurrentWeekUtcRange()
  // TODO: Replace this placeholder with the intended testing start date.
  const testingStart = new Date(start)
  testingStart.setUTCMonth(testingStart.getUTCMonth() - 1)
  const result = await query(getCurrentWeekActivitiesSql, [testingStart, endExclusive])
  const rows: ActivitySummaryQueryRow[] = result.rows

  return rows.map(({ startedAt, ...activity }) => ({
    ...activity,
    startedAt: startedAt.toISOString(),
  }))
}

/**
 * Main controller method for activity synchronization.
 * Received the app garmin client and the requested data ranges.
 * Calls garmin api and triggers local storage upsert.
 * @param garminConfig 
 * @param dateRange 
 * @returns 
 */
export const syncGarminActivities = async (
  garminConfig: GarminClientConfig,
  dateRange: ActivityDateRange,
): Promise<number> => {
  const garminClient = await getGarminClient(garminConfig)
  const activities = await garminClient.fetchActivityRecords(dateRange)
  const syncedCount = await upsertActivities(activities)
  await updateActivitiesSyncStatus()

  return syncedCount
}
