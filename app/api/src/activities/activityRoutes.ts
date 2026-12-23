import { Router } from "express"
import { syncGarminActivities, getActivities, syncGarminHRVStatus } from "./activitiesController.ts"
import type { GarminConfig } from "../config/configModel.ts"

export const createActivitiesRouter = (garminConfig?: GarminConfig) => {
  const activitiesRouter = Router()

  activitiesRouter.get("/current-week", getActivities)

  activitiesRouter.post("/sync/garmin", (req, res, next) =>
    syncGarminActivities(req, res, next, garminConfig),
  )
  activitiesRouter.post("/sync/hrv/garmin", (req, res, next) =>
    syncGarminHRVStatus(req, res, next, garminConfig),
  )

  return activitiesRouter
}
