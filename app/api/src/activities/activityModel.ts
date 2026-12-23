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

export interface HRV {
  hrvSummary: {
    calendarDate: string
    weeklyAvg: number
    lastNightAvg: number
    lastNight5MinHigh: number
    baseline: {
      lowUpper: number
      balancedLow: number
      balancedUpper: number
      markerValue: number
    }
    status: string
    feedbackPhrase: string
    createTimeStamp: string
  }
  hrvReadings: {
    hrvValue: number
    readingTimeGMT: string
    readingTimeLocal: string
  }[] | null
  sleepStartTimestampLocal: string | null
  sleepEndTimestampLocal: string | null
  sleepDurationSeconds: number | null
}
