import { z } from 'zod'

const GarminHRVSummarySchema = z.object({
  calendarDate: z.string(),
  weeklyAvg: z.number().finite(),
  lastNightAvg: z.number().finite(),
  lastNight5MinHigh: z.number().finite(),
  baseline: z.object({
    lowUpper: z.number().finite(),
    balancedLow: z.number().finite(),
    balancedUpper: z.number().finite(),
    markerValue: z.number().finite(),
  }),
  status: z.string(),
  feedbackPhrase: z.string(),
  createTimeStamp: z.string(),
})

const GarminHRVReadingSchema = z.object({
  hrvValue: z.number().finite(),
  readingTimeGMT: z.string(),
  readingTimeLocal: z.string(),
})

export const GarminHRVSchema = z.object({
  userProfilePk: z.number().finite().optional(),
  hrvSummary: GarminHRVSummarySchema,
  hrvReadings: z.array(GarminHRVReadingSchema).optional(),
  startTimestampGMT: z.string().optional(),
  endTimestampGMT: z.string().optional(),
  startTimestampLocal: z.string().optional(),
  endTimestampLocal: z.string().optional(),
  sleepStartTimestampGMT: z.string().optional(),
  sleepEndTimestampGMT: z.string().optional(),
  sleepStartTimestampLocal: z.string().optional(),
  sleepEndTimestampLocal: z.string().optional(),
})

export const GarminHRVResponseSchema = z
  .union([
    z.object({
      hrvSummaries: z.array(GarminHRVSummarySchema),
    }).transform(({ hrvSummaries }) =>
      hrvSummaries.map((hrvSummary) => ({ hrvSummary })),
    ),
    z.array(GarminHRVSchema),
    GarminHRVSchema,
  ])
  .transform((response) =>
    Array.isArray(response) ? response : [response],
  )

export type GarminHRV = z.infer<typeof GarminHRVSchema>
