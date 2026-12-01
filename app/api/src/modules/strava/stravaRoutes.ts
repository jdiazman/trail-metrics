import { Router } from 'express'
import { StravaController } from './stravaController.js'
import { StravaService } from './stravaService.js'
import { stravaClient } from './stravaClient.js'

export function createStravaRouter(service: StravaService = stravaClient.service): Router {
  const controller = new StravaController(service)
  const router = Router()

  router.get('/activities', controller.getActivities)
  router.get('/activities/:id', controller.getActivity)
  router.get('/summary/recent', controller.getRecentSummary)

  return router
}
