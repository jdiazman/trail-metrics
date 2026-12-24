export const upsertActivitiesSql = `
  INSERT INTO trail_metrics.activities (
    provider,
    provider_activity_id,
    activity_category,
    source_activity_type,
    started_at,
    distance_m,
    duration_seconds,
    elevation_gain_m,
    raw_payload
  )
  SELECT
    activity.provider::trail_metrics.provider_type,
    activity.provider_activity_id,
    activity.activity_category::trail_metrics.activity_category,
    activity.source_activity_type,
    activity.started_at,
    activity.distance_m,
    activity.duration_seconds,
    activity.elevation_gain_m,
    activity.raw_payload
  FROM jsonb_to_recordset($1::jsonb) AS activity (
    provider text,
    provider_activity_id text,
    activity_category text,
    source_activity_type text,
    started_at timestamptz,
    distance_m numeric,
    duration_seconds numeric,
    elevation_gain_m numeric,
    raw_payload jsonb
  )
  ON CONFLICT (provider, provider_activity_id) DO UPDATE SET
    activity_category = EXCLUDED.activity_category,
    source_activity_type = EXCLUDED.source_activity_type,
    started_at = EXCLUDED.started_at,
    distance_m = EXCLUDED.distance_m,
    duration_seconds = EXCLUDED.duration_seconds,
    elevation_gain_m = EXCLUDED.elevation_gain_m,
    raw_payload = EXCLUDED.raw_payload,
    fetched_at = now()
  RETURNING 1
`

export const upsertHRVSql = `
  INSERT INTO trail_metrics.hrv (
    calendar_date,
    weekly_avg,
    last_night_avg,
    hrv_summary,
    fetched_at
  )
  SELECT
    hrv.calendar_date,
    hrv.weekly_avg,
    hrv.last_night_avg,
    hrv.hrv_summary,
    now()
  FROM jsonb_to_recordset($1::jsonb) AS hrv (
    calendar_date date,
    weekly_avg numeric,
    last_night_avg numeric,
    hrv_summary jsonb
  )
  ON CONFLICT (calendar_date) DO UPDATE SET
    weekly_avg = EXCLUDED.weekly_avg,
    last_night_avg = EXCLUDED.last_night_avg,
    hrv_summary = EXCLUDED.hrv_summary,
    fetched_at = now()
  RETURNING 1
`

export const updateSyncStatusSql = `
  INSERT INTO trail_metrics.sync_state (
    provider,
    resource,
    last_successful_sync_at
  )
  VALUES (
    $1::trail_metrics.provider_type,
    $2,
    now()
  )
  ON CONFLICT (provider, resource) DO UPDATE SET
    last_successful_sync_at = EXCLUDED.last_successful_sync_at
`

export const getCurrentWeekActivitiesSql = `
  SELECT
    provider,
    provider_activity_id AS "providerActivityId",
    activity_category AS "activityCategory",
    source_activity_type AS "sourceActivityType",
    started_at AS "startedAt",
    distance_m::double precision AS "distanceM",
    duration_seconds::double precision AS "durationSeconds",
    elevation_gain_m::double precision AS "elevationGainM"
  FROM trail_metrics.activities
  WHERE started_at >= $1::timestamptz
    AND started_at < $2::timestamptz
  ORDER BY started_at DESC, provider, provider_activity_id
`
