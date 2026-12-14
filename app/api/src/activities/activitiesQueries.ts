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

export const updateActivitiesSyncStatusSql = `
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
