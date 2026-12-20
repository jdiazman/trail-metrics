import express from 'express'
import cors from 'cors'
import { openApiSpec } from './swagger/openapi.ts'
import swaggerUi from 'swagger-ui-express'

import { createActivitiesRouter } from './activities/activityRoutes.ts'
import debuggerMiddleware from './middleware/debugger.ts'
import rateLimiter from './middleware/rateLimiter.ts'
import helmet from './middleware/helmet.ts'
import goalsRouter from './goals/goalRoutes.ts'
import ollamaRouter from './ai/ollamaRoutes.ts'
import type { TrailMetricsConfig } from './config/configModel.ts'


export const createApp = (config?: TrailMetricsConfig) => {
  const app = express()
  // Security Mware
  app.use(helmet)
  app.use(cors({
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    //credentials: true, 
  }))
  // Rate Limiting
  app.use(rateLimiter)
  // Express
  app.use(express.json())
  // Debugger Mware
  app.use(debuggerMiddleware)
  // Swagger UI endpoint
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec))
  // Health Check Endpoint
  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'trail-metrics-api',
    })
  })

  // -- Domain Routers
  // Activities Router
  app.use(
    '/activities',
    createActivitiesRouter(config?.clients.garmin),
  )
  // Goals Router
  app.use('/goals', goalsRouter)
  // Training AI
  app.use('/ai', ollamaRouter)

  return app
}
