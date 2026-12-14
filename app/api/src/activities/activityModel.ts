export type ActivityProvider = 'garmin' | 'strava'

export type ActivityCategory =
  | 'running'
  | 'swimming'
  | 'strength_training'
  | 'hiit'
  | 'cycling'
  | 'hiking'
  | 'walking'
  | 'other'

export interface ActivityRecord {
  provider: ActivityProvider
  providerActivityId: string
  activityCategory: ActivityCategory
  sourceActivityType: string | null
  startedAt: Date
  distanceM: number | null
  durationSeconds: number | null
  elevationGainM: number | null
  rawPayload: Record<string, unknown>
}

export type ActivitySummary = Omit<ActivityRecord, 'rawPayload' | 'startedAt'> & {
  startedAt: string
}
