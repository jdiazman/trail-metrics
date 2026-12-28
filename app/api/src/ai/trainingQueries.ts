export const getTrainingStatisticsSql = `
  SELECT
    COALESCE(
      SUM(distance_m) FILTER (
        WHERE started_at >= $1::timestamptz
          AND started_at < $2::timestamptz
          AND activity_category = 'running'::trail_metrics.activity_category
      ),
      0
    )::double precision AS "currentDistance",
    COALESCE(
      SUM(elevation_gain_m) FILTER (
        WHERE started_at >= $1::timestamptz
          AND started_at < $2::timestamptz
          AND activity_category = 'running'::trail_metrics.activity_category
      ),
      0
    )::double precision AS "currentElevation",
    COUNT(*) FILTER (
      WHERE started_at >= $1::timestamptz AND started_at < $2::timestamptz
    )::integer AS "currentActivities",
    COALESCE(
      SUM(duration_seconds) FILTER (
        WHERE started_at >= $1::timestamptz AND started_at < $2::timestamptz
      ),
      0
    )::double precision AS "currentDuration",
    COALESCE(
      SUM(distance_m) FILTER (
        WHERE started_at >= $3::timestamptz AND started_at < $1::timestamptz
          AND activity_category = 'running'::trail_metrics.activity_category
      ),
      0
    )::double precision AS "eightWeekDistance",
    COALESCE(
      SUM(elevation_gain_m) FILTER (
        WHERE started_at >= $3::timestamptz AND started_at < $1::timestamptz
          AND activity_category = 'running'::trail_metrics.activity_category
      ),
      0
    )::double precision AS "eightWeekElevation",
    COUNT(*) FILTER (
      WHERE started_at >= $3::timestamptz AND started_at < $1::timestamptz
    )::integer AS "eightWeekActivities"
  FROM trail_metrics.activities
  WHERE started_at >= $3::timestamptz
    AND started_at < $2::timestamptz
`

export const getWeeklyTrainingStatisticsSql = `
  SELECT
    (date_trunc('week', started_at AT TIME ZONE 'UTC'))::date::text AS "weekStart",
    COALESCE(
      SUM(distance_m) FILTER (
        WHERE activity_category = 'running'::trail_metrics.activity_category
      ),
      0
    )::double precision AS "distance",
    COALESCE(
      SUM(elevation_gain_m) FILTER (
        WHERE activity_category = 'running'::trail_metrics.activity_category
      ),
      0
    )::double precision AS "elevation",
    COUNT(*)::integer AS "activities"
  FROM trail_metrics.activities
  WHERE started_at >= $1::timestamptz
    AND started_at < $2::timestamptz
  GROUP BY 1
  ORDER BY 1
`

export const getWeeklyHRVStatisticsSql = `
  SELECT DISTINCT ON (
    date_trunc('week', calendar_date::timestamp)
  )
    date_trunc('week', calendar_date::timestamp)::date::text AS "weekStart",
    weekly_avg::double precision AS "weeklyAverage"
  FROM trail_metrics.hrv
  WHERE calendar_date >= $1::date
    AND calendar_date <= $2::date
  ORDER BY date_trunc('week', calendar_date::timestamp), calendar_date DESC
`

export const getActiveWeeklyGoalsSql = `
  SELECT
    metric,
    target_value::double precision AS "targetValue"
  FROM trail_metrics.goals
  WHERE period = 'weekly'::trail_metrics.goal_period
    AND activity_category = 'running'::trail_metrics.activity_category
    AND effective_from <= $1::date
    AND (effective_to IS NULL OR effective_to > $1::date)
`

export const getRecentActivitiesSql = `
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
  WHERE started_at < $1::timestamptz
  ORDER BY started_at DESC, provider, provider_activity_id
  LIMIT 10
`
