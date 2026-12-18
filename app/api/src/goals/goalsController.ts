import { query } from "../services/postgres.ts"
import { GoalInputSchema, parseGoalId } from "./goalSchema.ts"
import {
  createGoalSql,
  deleteGoalSql,
  listGoalsSql,
  updateGoalSql,
} from "./goalsQueries.ts"
import type { Request, Response, NextFunction } from "express"

/**
 * Retrieves all configured goals.
 * @param _req Express request object.
 * @param res Express response object used to return the goal list.
 * @param _next Express next middleware function.
 * @returns A JSON array of goals, or an error response.
 */
export async function getGoals(
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  try {
    const result = await query(listGoalsSql)
    res.json(result.rows)
  } catch (error) {
    console.error("Failed to fetch goals:", error)
    res.status(500).json({ error: "Failed to fetch goals." })
  }
}

/**
 * Creates a goal from the validated request body.
 * @param req Express request containing the goal fields in `body`.
 * @param res Express response object used to return the created goal.
 * @param _next Express next middleware function.
 * @returns The created goal with status 201, a validation error with status
 * 400, or a database error with status 500.
 */
export async function insertGoal(
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  //TODO: schema validation on mware
  const goal = GoalInputSchema.safeParse(req.body)
  if (!goal.success) {
    return res.status(400).json({
      error: goal.error.issues.map((issue) => issue.message).join(" "),
    })
  }

  try {
    const {
      activityCategory,
      metric,
      period,
      targetValue,
      effectiveFrom,
      effectiveTo,
    } = goal.data
    const result = await query(createGoalSql, [
      activityCategory,
      metric,
      period,
      targetValue,
      effectiveFrom,
      effectiveTo,
    ])
    res.status(201).json(result.rows[0])
  } catch (error) {
    console.error("Failed to create goal:", error)
    res.status(500).json({ error: "Failed to create goal." })
  }
}

/**
 * Updates an existing goal identified by a positive goal ID.
 * @param req Express request containing the goal ID in `params.id` and the
 * replacement goal fields in `body`.
 * @param res Express response object used to return the updated goal.
 * @param _next Express next middleware function.
 * @returns The updated goal, or 400/404/500 error responses as applicable.
 */
export async function updateGoal(
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  //TODO: schema validation on mware
  const rawGoalId = req.params.id
  const goalId =
    typeof rawGoalId === "string" ? parseGoalId(rawGoalId) : null
  if (goalId === null) {
    return res
      .status(400)
      .json({ error: "Goal id must be a positive integer." })
  }
  
  const goal = GoalInputSchema.safeParse(req.body)
  if (!goal.success) {
    return res.status(400).json({
      error: goal.error.issues.map((issue) => issue.message).join(" "),
    })
  }

  try {
    const {
      activityCategory,
      metric,
      period,
      targetValue,
      effectiveFrom,
      effectiveTo,
    } = goal.data
    const result = await query(updateGoalSql, [
      goalId,
      activityCategory,
      metric,
      period,
      targetValue,
      effectiveFrom,
      effectiveTo,
    ])
    if (!result.rows[0]) {
      return res.status(404).json({ error: "Goal not found." })
    }
    res.json(result.rows[0])
  } catch (error) {
    console.error("Failed to update goal:", error)
    res.status(500).json({ error: "Failed to update goal." })
  }
}

/**
 * Deletes an existing goal identified by a positive goal ID.
 * @param req Express request containing the goal ID in `params.id`.
 * @param res Express response object used to confirm deletion or report an
 * error.
 * @param _next Express next middleware function.
 * @returns Status 204 on success, or 400/404/500 error responses as applicable.
 */
export async function deleteGoal(
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  //TODO: schema validation on mware
  const rawGoalId = req.params.id
  const goalId =
    typeof rawGoalId === "string" ? parseGoalId(rawGoalId) : null
  if (goalId === null) {
    return res
      .status(400)
      .json({ error: "Goal id must be a positive integer." })
  }

  try {
    const result = await query(deleteGoalSql, [goalId])
    if (!result.rows[0]) {
      return res.status(404).json({ error: "Goal not found." })
    }
    res.status(204).end()
  } catch (error) {
    console.error("Failed to delete goal:", error)
    res.status(500).json({ error: "Failed to delete goal." })
  }
}
