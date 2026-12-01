import express from 'express'
import { createStravaRouter } from './modules/strava/stravaRoutes.js'

const app = express()

app.use(express.json())
app.use('/strava', createStravaRouter())

app.get('/health', (_req, res) => {
  res.json(
    { 
        status: 'ok',
        service: 'trail-metrics-api',
    }
  )
})

export default app