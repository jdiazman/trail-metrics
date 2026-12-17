import { z } from 'zod'

export const GoalCategorySchema = z.enum([
  'running',
  'swimming',
  'strength_training',
  'hiit',
  'cycling',
  'hiking',
  'walking',
  'other',
])

export const GoalMetricSchema = z.enum([
  'distance_m',
  'elevation_gain_m',
  'duration_seconds',
])

export const GoalPeriodSchema = z.enum(['weekly', 'monthly', 'yearly'])

export const GoalInputSchema = z.object({
  activityCategory: GoalCategorySchema,
  metric: GoalMetricSchema,
  period: GoalPeriodSchema,
  targetValue: z.number().finite().positive(),
  effectiveFrom: z.iso.date(),
  effectiveTo: z.iso.date().nullable(),
})

export const GoalSchema = GoalInputSchema.extend({
  id: z.string().regex(/^[1-9]\d*$/),
  createdAt: z.iso.datetime(),
})

export const GoalListSchema = z.array(GoalSchema)

export type GoalInput = z.infer<typeof GoalInputSchema>
export type Goal = z.infer<typeof GoalSchema>
