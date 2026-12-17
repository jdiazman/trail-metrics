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
import { GoalInputSchema, parseGoalId } from './goals/goalModel.ts'
import {
  createGoalSql,
  deleteGoalSql,
  listGoalsSql,
  updateGoalSql,
} from './goals/goalsQueries.ts'
import { openApiSpec } from './swagger/openapi.ts'
import { query } from './services/postgres.ts'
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
  app.get('/goals', async (_req, res) => {
    try {
      const result = await query(listGoalsSql)
      res.json(result.rows)
    } catch (error) {
      console.error('Failed to fetch goals:', error)
      res.status(500).json({ error: 'Failed to fetch goals.' })
    }
  })
  app.post('/goals', async (req, res) => {
    const goal = GoalInputSchema.safeParse(req.body)
    if (!goal.success) {
      return res.status(400).json({
        error: goal.error.issues.map((issue) => issue.message).join(' '),
      })
    }

    try {
      const { activityCategory, metric, period, targetValue, effectiveFrom, effectiveTo } =
        goal.data
      const result = await query(createGoalSql, [
        activityCategory,
        metric,
        period,
        targetValue,
        effectiveFrom,
        effectiveTo,
      ])
      res.status(201).json(result.rows[0])
    } catch (error) {
      if (isUniqueViolation(error)) {
        return res.status(409).json({
          error: 'A goal already exists for this category, metric, period, and start date.',
        })
      }
      console.error('Failed to create goal:', error)
      res.status(500).json({ error: 'Failed to create goal.' })
    }
  })
  app.put('/goals/:id', async (req, res) => {
    const id = parseGoalId(req.params.id)
    if (id === null) {
      return res.status(400).json({ error: 'Goal id must be a positive integer.' })
    }
    const goal = GoalInputSchema.safeParse(req.body)
    if (!goal.success) {
      return res.status(400).json({
        error: goal.error.issues.map((issue) => issue.message).join(' '),
      })
    }

    try {
      const { activityCategory, metric, period, targetValue, effectiveFrom, effectiveTo } =
        goal.data
      const result = await query(updateGoalSql, [
        id,
        activityCategory,
        metric,
        period,
        targetValue,
        effectiveFrom,
        effectiveTo,
      ])
      if (!result.rows[0]) {
        return res.status(404).json({ error: 'Goal not found.' })
      }
      res.json(result.rows[0])
    } catch (error) {
      if (isUniqueViolation(error)) {
        return res.status(409).json({
          error: 'A goal already exists for this category, metric, period, and start date.',
        })
      }
      console.error('Failed to update goal:', error)
      res.status(500).json({ error: 'Failed to update goal.' })
    }
  })
  app.delete('/goals/:id', async (req, res) => {
    const id = parseGoalId(req.params.id)
    if (id === null) {
      return res.status(400).json({ error: 'Goal id must be a positive integer.' })
    }

    try {
      const result = await query(deleteGoalSql, [id])
      if (!result.rows[0]) {
        return res.status(404).json({ error: 'Goal not found.' })
      }
      res.status(204).end()
    } catch (error) {
      console.error('Failed to delete goal:', error)
      res.status(500).json({ error: 'Failed to delete goal.' })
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

const isUniqueViolation = (error: unknown): error is { code: string } =>
  typeof error === 'object'
  && error !== null
  && 'code' in error
  && error.code === '23505'