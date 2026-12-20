import { type ActivitySummary } from '../activities/activityModel.ts'
import { z } from 'zod'

/**
 * Input structure for the AI trianing analyzer
 */
export interface TrainingContext {
  period: {
    start: string
    end: string
  }

  objectives: {
    distance: number | null
    elevation: number | null
    activities: number | null
  }

  actual: {
    distance: number
    elevation: number
    activities: number
    totalDuration: number
  }

  previousWeek: {
    distance: number
    elevation: number
  }

  lastEightWeeks: {
    distance: number
    elevation: number
    activities: number
    averageWeeklyDistance: number
    averageWeeklyElevation: number
  }

  recentActivities: ActivitySummary[]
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