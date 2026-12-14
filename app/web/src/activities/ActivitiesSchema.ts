import { z } from 'zod'

export const ActivityProviderSchema = z.enum(['garmin', 'strava'])

export const ActivityCategorySchema = z.enum([
  'running',
  'swimming',
  'strength_training',
  'hiit',
  'cycling',
  'hiking',
  'walking',
  'other',
])

export const ActivitySummarySchema = z.object({
  provider: ActivityProviderSchema,
  providerActivityId: z.string().min(1),
  activityCategory: ActivityCategorySchema,
  sourceActivityType: z.string().nullable(),
  startedAt: z.iso.datetime(),
  distanceM: z.number().finite().nonnegative().nullable(),
  durationSeconds: z.number().finite().nonnegative().nullable(),
  elevationGainM: z.number().finite().nonnegative().nullable(),
})

export const ActivitySummaryListSchema = z.array(ActivitySummarySchema)

export const ActivitySyncResultSchema = z.object({
  status: z.literal('completed'),
  syncedCount: z.number().int().nonnegative(),
})

export type ActivitySummary = z.infer<typeof ActivitySummarySchema>
export type SyncResult = z.infer<typeof ActivitySyncResultSchema>
