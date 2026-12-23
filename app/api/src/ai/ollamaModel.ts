import { z } from 'zod'

/**
 * Input structure for the AI trianing analyzer
 */
export interface RecentTrainingActivity {
  provider: 'garmin' | 'strava'
  providerActivityId: string
  activityCategory: string
  sourceActivityType: string | null
  startedAt: string
  distance: number | null
  elevation: number | null
  duration: string | null
}

export interface TrainingContext {
  period: {
    start: string
    end: string
    asOf: string
    elapsedDays: number
  }

  objectives: {
    distance: number | null
    elevation: number | null
    activities: number | null
  }

  progress: {
    distance: number | null
    elevation: number | null
    activities: number | null
  }

  actual: {
    distance: number
    elevation: number
    activities: number
    totalDuration: string
    weeklyHrvAverage: number | null
  }

  lastEightWeeks: {
    distance: number
    elevation: number
    activities: number
    averageWeeklyDistance: number
    averageWeeklyElevation: number
    averageWeeklyHrv: number | null
    hrvWeeks: Array<{
      start: string
      average: number | null
    }>
    weeks: Array<{
      start: string
      distance: number
      elevation: number
      activities: number
    }>
  }

  recentActivities: RecentTrainingActivity[]
}
export const TrainingAnalysisSchema = z.object({
  summary: z.string(),
  progress: z.object({
    distance: z.number().nullable(),
    elevation: z.number().nullable(),
    activities: z.number().nullable(),
  }),
  status: z.enum([
    'ON_TRACK',
    'BELOW_TARGET',
    'ABOVE_TARGET',
    'IMPROVING',
    'DECLINING',
    'HIGH_WORKLOAD',
    'INSUFFICIENT_DATA',
  ]),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  recommendations: z.array(z.string()),
  confidence: z.enum(['low', 'medium', 'high']),
})

export type TrainingAnalysis = z.infer<typeof TrainingAnalysisSchema>