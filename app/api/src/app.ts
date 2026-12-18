import express from 'express'
import { rateLimit } from 'express-rate-limit'
import cors from 'cors'
import helmet from 'helmet'
import type { TrailMetricsConfig } from './config/configModel.ts'
import { getActivityDateRange } from './activities/activityHelpers.ts'
import {
  getCurrentWeekActivities,
  syncGarminActivities,
} from './activities/activitiesService.ts'
import goalsRouter from './goals/goalRoutes.ts'
import { openApiSpec } from './swagger/openapi.ts'

import swaggerUi from 'swagger-ui-express'

export const createApp = (trailMetricsConfig: TrailMetricsConfig) => {
  const app = express()
  // Security Mware
  app.use(helmet())
  app.use(cors({
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    //credentials: true, 
  }))

  // Rate Limiter Mware
  const limiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 25, // Limit each IP to 25 requests per `window` (here, per 1 minute)
    message: 'Too many requests from this IP, please try again later.',
  })
  app.use(limiter)

  app.use(express.json())

  // Debugger Mware
  app.use((req, res, next) => {
    console.log(`Incoming request: ${req.method} ${req.url}`)
    next()
  })

  // Swagger UI endpoint
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec))
  // Health Check Endpoint
  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'trail-metrics-api',
    })
  })

  // Activities Router
  //app.use('/activities', activitiesRouter)

  // Goals Router
  app.use('/goals', goalsRouter)

app.get('/activities/current-week', async (_req, res) => {
    res.set('Cache-Control', 'no-store')
    try {
      const activities = await getCurrentWeekActivities()
      res.json(activities)
    } catch (error) {
      console.error('Failed to fetch current-week activities:', error)
      res.status(500).json({ error: 'Failed to fetch current-week activities.' })
    }
  })
  // Sync Garmin activities into the database
  app.post('/garmin/activities/sync', async (req, res) => {
    const dateRange = getActivityDateRange(
      req.query.startDate,
      req.query.endDate,
    )
    if (!dateRange.success) {
      return res.status(400).json({ error: dateRange.error })
    }

    try {
      const syncedCount = await syncGarminActivities(
        trailMetricsConfig.clients.garmin,
        dateRange.dateRange,
      )

      res.json({ status: 'completed', syncedCount })
    } catch (error) {
      console.error('Failed to sync Garmin activities:', error)
      res.status(500).json({ error: 'Failed to sync Garmin activities.' })
    }
  })

  return app
}
