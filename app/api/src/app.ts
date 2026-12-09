import express from 'express'
import { getGarminClient } from './garmin/garminClient.ts'
import type { TrailMetricsConfig } from './config/configModel.ts'

export const createApp = (trailMetricsConfig: TrailMetricsConfig) => {
  const app = express()

  app.use(express.json())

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