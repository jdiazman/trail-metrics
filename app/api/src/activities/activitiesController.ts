import { getConfig } from "../config/config.ts"
import type { GarminConfig } from "../config/configModel.ts"
import {
  getCurrentWeekActivities,
  syncActivitiesFromGarmin,
  syncHRVStatus,
} from "./activitiesService.ts"
import { getActivityDateRange } from "./activityHelpers.ts"
import type { Request, Response, NextFunction } from "express"

/**
 * Retrieves activity summaries for the current UTC week.
 * @param _req Express request object.
 * @param res Express response object used to return the activity summaries.
 * @param _next Express next middleware function.
 * @returns A JSON array of activity summaries with caching disabled, or an
 * error response with status 500.
 */
export async function getActivities(
  _req: Request,
  res: Response,
  _next: NextFunction,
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

/**
 * Synchronizes Garmin activities for an optional inclusive date range.
 * @param req Express request whose optional `startDate` and `endDate` query
 * parameters use the `YYYY-MM-DD` format.
 * @param res Express response object used to report the synchronization status
 * and affected row count.
 * @param _next Express next middleware function.
 * @returns A completion status and synced row count, or 400/500 error responses
 * for invalid ranges and synchronization failures.
 */
export async function syncGarminActivities(
  req: Request,
  res: Response,
  _next: NextFunction,
  garminConfig?: GarminConfig,
) {
  const dateRange = getActivityDateRange(
    req.query.startDate,
    req.query.endDate,
  )
  if (!dateRange.success) {
    return res.status(400).json({ error: dateRange.error })
  }
  try {
    const syncedCount = await syncActivitiesFromGarmin(
      garminConfig ?? getConfig().clients.garmin,
      dateRange.dateRange,
    )

    res.json({ status: "completed", syncedCount })
  } catch (error) {
    console.error("Failed to sync Garmin activities:", error)
    res.status(500).json({ error: "Failed to sync Garmin activities." })
  }
}

/**
 * Synchronizes Garmin HRV for an optional inclusive date range.
 * @param req Express request whose optional `fromDate` and `toDate` query
 * parameters use the `YYYY-MM-DD` format.
 * @param res Express response object used to report the synchronization status
 * and affected row count.
 * @param _next Express next middleware function.
 * @returns A completion status and synced row count, or 400/500 error responses
 * for invalid ranges and synchronization failures.
 */
export async function syncGarminHRVStatus(
  req: Request,
  res: Response,
  _next: NextFunction,
  garminConfig?: GarminConfig,
) {
  const dateRange = getActivityDateRange(
    req.query.fromDate,
    req.query.toDate,
  )
  if (!dateRange.success) {
    return res.status(400).json({ error: dateRange.error })
  }
  try {
    const syncedCount = await syncHRVStatus(
      garminConfig ?? getConfig().clients.garmin,
      dateRange.dateRange,
    )

    res.json({ status: "completed", syncedCount })
  } catch (error) {
    console.error("Failed to sync Garmin HRV:", error)
    res.status(500).json({ error: "Failed to sync Garmin HRV." })
  }
}
