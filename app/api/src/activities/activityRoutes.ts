import { Router } from "express"
import { syncGarminActivities, getActivities } from "./activitiesController.ts"

const activitiesRouter = Router()

activitiesRouter.get("/current-week", getActivities)

activitiesRouter.post("/sync/garmin", syncGarminActivities)

export default activitiesRouter
