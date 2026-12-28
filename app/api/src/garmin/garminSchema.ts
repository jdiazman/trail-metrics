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

export const GarminHRVSchema = z.object({
  hrvSummary: GarminHRVSummarySchema,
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
