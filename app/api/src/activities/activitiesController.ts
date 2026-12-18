import { getConfig } from "../config/config.ts"
import {
  getCurrentWeekActivities,
  syncActivitiesFromGarmin,
} from "./activitiesService.ts"
import { getActivityDateRange } from "./activityHelpers.ts"
import type { Request, Response, NextFunction } from "express"


export async function getActivities(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  res.set("Cache-Control", "no-store")
  try {
    const activities = await getCurrentWeekActivities()
    res.json(activities)
  } catch (error) {
    console.error("Failed to fetch current-week activities:", error)
    res.status(500).json({ error: "Failed to fetch current-week activities." })
  }
}

export async function syncGarminActivities(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const dateRange = getActivityDateRange(
    req.query.startDate,
    req.query.endDate,
  )
  if (!dateRange.success) {
    return res.status(400).json({ error: dateRange.error })
  }
  const trailMetricsConfig = await getConfig()
  try {
    const syncedCount = await syncActivitiesFromGarmin(
      trailMetricsConfig.clients.garmin,
      dateRange.dateRange,
    )

    res.json({ status: "completed", syncedCount })
  } catch (error) {
    console.error("Failed to sync Garmin activities:", error)
    res.status(500).json({ error: "Failed to sync Garmin activities." })
  }
}
