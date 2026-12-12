import express from 'express'
import { rateLimit } from 'express-rate-limit'
import cors from 'cors'
import helmet from 'helmet'
import { getGarminClient } from './garmin/garminClient.ts'
import type { TrailMetricsConfig } from './config/configModel.ts'
import { getActivityDateRange } from './activities/activityHelpers.ts'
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
  // Test Garmin activity fetch endpoint
  app.get('/testActivities', async (req, res) => {
    const dateRange = getActivityDateRange(
      req.query.startDate,
      req.query.endDate,
    )
    if (!dateRange.success) {
      return res.status(400).json({ error: dateRange.error })
    }

    const garminClient = await getGarminClient(trailMetricsConfig.clients.garmin)
    const activities = await garminClient.fetchActivityRecords(dateRange.dateRange)

    res.json(activities)
  })

  return app
}