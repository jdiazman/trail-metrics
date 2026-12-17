import { z } from 'zod'

export const goalCategories = [
  'running',
  'swimming',
  'strength_training',
  'hiit',
  'cycling',
  'hiking',
  'walking',
  'other',
] as const

export const goalMetrics = [
  'distance_m',
  'elevation_gain_m',
  'duration_seconds',
] as const

export const goalPeriods = ['weekly', 'monthly', 'yearly'] as const

const isMonday = (date: string): boolean =>
  new Date(`${date}T00:00:00.000Z`).getUTCDay() === 1

export const GoalInputSchema = z.object({
  activityCategory: z.enum(goalCategories),
  metric: z.enum(goalMetrics),
  period: z.enum(goalPeriods),
  targetValue: z.number()
    .finite()
    .positive()
    .max(9_999_999_999.99)
    .refine((value) => Number.isInteger(value * 100), {
      message: 'targetValue must have at most two decimal places.',
    }),
  effectiveFrom: z.iso.date().refine(isMonday, {
    message: 'effectiveFrom must be a Monday.',
  }),
  effectiveTo: z.iso.date().nullable(),
}).superRefine((goal, context) => {
  if (goal.effectiveTo === null) return

  if (!isMonday(goal.effectiveTo)) {
    context.addIssue({
      code: 'custom',
      path: ['effectiveTo'],
      message: 'effectiveTo must be a Monday.',
    })
  } else if (goal.effectiveTo <= goal.effectiveFrom) {
    context.addIssue({
      code: 'custom',
      path: ['effectiveTo'],
      message: 'effectiveTo must be after effectiveFrom.',
    })
  }
})

export type GoalInput = z.infer<typeof GoalInputSchema>

export interface Goal extends GoalInput {
  id: string
  createdAt: string
}

export const parseGoalId = (id: string): string | null => {
  if (!/^[1-9]\d*$/.test(id)) return null

  try {
    return BigInt(id) <= 9_223_372_036_854_775_807n ? id : null
  } catch {
    return null
  }
}
