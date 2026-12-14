import type { ActivityDateRange } from './activityHelpers.ts'
import { getGarminClient } from '../garmin/garminClient.ts'
import type { GarminClientConfig } from '../garmin/garminModel.ts'
import { query } from '../services/postgres.ts'
import { upsertActivitiesSql } from './activitiesQueries.ts'

export const syncGarminActivities = async (
  garminConfig: GarminClientConfig,
  dateRange: ActivityDateRange,
): Promise<number> => {
  const garminClient = await getGarminClient(garminConfig)
  const activities = await garminClient.fetchActivityRecords(dateRange)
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
