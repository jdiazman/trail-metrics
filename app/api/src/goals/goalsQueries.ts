export const listGoalsSql = `
  SELECT
    id::text AS id,
    activity_category AS "activityCategory",
    metric,
    period,
    target_value::double precision AS "targetValue",
    effective_from::text AS "effectiveFrom",
    effective_to::text AS "effectiveTo",
    created_at AS "createdAt"
  FROM trail_metrics.goals
  ORDER BY effective_from DESC, id DESC
`

export const createGoalSql = `
  INSERT INTO trail_metrics.goals (
    activity_category,
    metric,
    period,
    target_value,
    effective_from,
    effective_to
  )
  VALUES (
    $1::trail_metrics.activity_category,
    $2::trail_metrics.goal_metric,
    $3::trail_metrics.goal_period,
    $4,
    $5::date,
    $6::date
  )
  RETURNING
    id::text AS id,
    activity_category AS "activityCategory",
    metric,
    period,
    target_value::double precision AS "targetValue",
    effective_from::text AS "effectiveFrom",
    effective_to::text AS "effectiveTo",
    created_at AS "createdAt"
`

export const updateGoalSql = `
  UPDATE trail_metrics.goals
  SET
    activity_category = $2::trail_metrics.activity_category,
    metric = $3::trail_metrics.goal_metric,
    period = $4::trail_metrics.goal_period,
    target_value = $5,
    effective_from = $6::date,
    effective_to = $7::date
  WHERE id = $1::bigint
  RETURNING
    id::text AS id,
    activity_category AS "activityCategory",
    metric,
    period,
    target_value::double precision AS "targetValue",
    effective_from::text AS "effectiveFrom",
    effective_to::text AS "effectiveTo",
    created_at AS "createdAt"
`

export const deleteGoalSql = `
  DELETE FROM trail_metrics.goals
  WHERE id = $1::bigint
  RETURNING id::text AS id
`
