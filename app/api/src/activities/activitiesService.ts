import {
  type ActivityDateRange,
} from './activityHelpers.ts'
import type { ActivityRecord, ActivitySummary, HRV } from './activityModel.ts'
import { getGarminClient } from '../garmin/garminClient.ts'
import type { GarminClientConfig } from '../garmin/garminModel.ts'
import { query } from '../services/postgres.ts'
import { getCurrentWeekUtcRange } from '../helpers/date.ts'
import {
  getCurrentWeekActivitiesSql,
  updateSyncStatusSql,
  upsertActivitiesSql,
  upsertHRVSql,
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
 * Upserts mapped HRV entries into app storage.
 * @param hrv
 * @returns
 */
const upsertHRV = async (
  hrv: HRV[],
): Promise<number> => {
  if (hrv.length === 0) return 0

  const rows = hrv.map((entry) => ({
    calendar_date: entry.hrvSummary.calendarDate,
    hrv_summary: entry.hrvSummary,
    hrv_readings: entry.hrvReadings,
    sleep_start_timestamp_local: entry.sleepStartTimestampLocal,
    sleep_end_timestamp_local: entry.sleepEndTimestampLocal,
    sleep_duration_seconds: entry.sleepDurationSeconds,
  }))
  const result = await query(upsertHRVSql, [JSON.stringify(rows)])

  return result.rowCount ?? 0
}

const updateSyncStatus = async (resource: 'activities' | 'hrv'): Promise<void> => {
  await query(updateSyncStatusSql, ['garmin', resource])
}

export const getCurrentWeekActivities = async (): Promise<ActivitySummary[]> => {
  const { start, endExclusive } = getCurrentWeekUtcRange()
  const result = await query(getCurrentWeekActivitiesSql, [start, endExclusive])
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
export const syncActivitiesFromGarmin = async (
  garminConfig: GarminClientConfig,
  dateRange: ActivityDateRange,
): Promise<number> => {
  const garminClient = await getGarminClient(garminConfig)
  const activities = await garminClient.fetchActivityRecords(dateRange)
  const syncedCount = await upsertActivities(activities)
  await updateSyncStatus('activities')

  return syncedCount
}

/**
 * Main controller method for HRV synchronization.
 * Received the app garmin client and the requested data ranges.
 * Calls garmin api and triggers local storage upsert.
 * @param garminConfig
 * @param dateRange
 * @returns
 */
export const syncHRVStatus = async (
  garminConfig: GarminClientConfig,
  dateRange: ActivityDateRange,
): Promise<number> => {
  const garminClient = await getGarminClient(garminConfig)
  const hrvEntries = await garminClient.fetchHRVRecords(dateRange)
  const syncedCount = await upsertHRV(hrvEntries)
  await updateSyncStatus('hrv')

  return syncedCount
}
