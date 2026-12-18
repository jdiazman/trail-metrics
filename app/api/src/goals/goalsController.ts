import { query } from "../services/postgres.ts"
import { GoalInputSchema, parseGoalId } from "./goalSchema.ts"
import {
  createGoalSql,
  deleteGoalSql,
  listGoalsSql,
  updateGoalSql,
} from "./goalsQueries.ts"
import type { Request, Response, NextFunction } from "express"

export async function getGoals(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const result = await query(listGoalsSql)
    res.json(result.rows)
  } catch (error) {
    console.error("Failed to fetch goals:", error)
    res.status(500).json({ error: "Failed to fetch goals." })
  }
}

export async function insertGoal(
  req: Request,
  res: Response,
  next: NextFunction,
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

export async function updateGoal(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  //TODO: schema validation on mware
  const paramId = req.params.id
  if (paramId === null) {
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
      paramId,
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

export async function deleteGoal(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  //TODO: schema validation on mware
  const paramId = req.params.id
  if (paramId === null) {
    return res
      .status(400)
      .json({ error: "Goal id must be a positive integer." })
  }

  try {
    const result = await query(deleteGoalSql, [paramId])
    if (!result.rows[0]) {
      return res.status(404).json({ error: "Goal not found." })
    }
    res.status(204).end()
  } catch (error) {
    console.error("Failed to delete goal:", error)
    res.status(500).json({ error: "Failed to delete goal." })
  }
}
