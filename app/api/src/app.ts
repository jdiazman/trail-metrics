import express from 'express'
import { rateLimit } from 'express-rate-limit'
import cors from 'cors'
import helmet from 'helmet'
import { getGarminClient } from './garmin/garminClient.ts'
import type { TrailMetricsConfig } from './config/configModel.ts'

export const createApp = (trailMetricsConfig: TrailMetricsConfig) => {
  const app = express()
  app.use(helmet())
  app.use(cors({
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    //credentials: true, 
  }))

  app.use(express.json())


  // Debugger Mware
  app.use((req, res, next) => {
    console.log(`Incoming request: ${req.method} ${req.url}`)
    next()
  })

  // Rate Limiter Mware
  const limiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 25, // Limit each IP to 25 requests per `window` (here, per 1 minute)
    message: 'Too many requests from this IP, please try again later.',
  })
  app.use(limiter)

  // Health Check Endpoint

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'trail-metrics-api',
    })
  })

  app.get('/testSummary', async (_req, res) => {
    const garminClient = await getGarminClient(trailMetricsConfig.clients.garmin)
    const userSummary = await garminClient.getUserSummary()

    res.json(userSummary)
  })

  return app
}