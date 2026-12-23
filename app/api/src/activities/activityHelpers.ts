import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc.js'
import customParseFormat from 'dayjs/plugin/customParseFormat.js'
import type { ActivitySummary } from './activityModel.ts'
import {
  formatUtcDate,
  subtractUtcDaysFromDateString,
} from '../helpers/date.ts'

dayjs.extend(utc)
dayjs.extend(customParseFormat)

export interface ActivityDateRange {
  startDate: string
  endDate: string
}

export interface ActivityTimestampRange {
  start: Date
  endExclusive: Date
}

export type ActivityDateRangeResult =
  | { success: true; dateRange: ActivityDateRange }
  | { success: false; error: string }

export const metersToKilometersRoundedUp = (meters: number): number =>
  Math.ceil(meters / 1000)

export const roundedUpMeters = (meters: number): number =>
  Math.ceil(meters)

export const formatDurationRoundedUp = (durationSeconds: number): string => {
  const totalMinutes = Math.ceil(durationSeconds / 60)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

export const calculateActivityProgress = (
  actual: number,
  objective: number,
): number | null =>
  objective > 0 ? Math.round((actual / objective) * 100) : null

export interface ActivityMetricGoal {
  metric: 'distance_m' | 'elevation_gain_m' | 'duration_seconds'
  targetValue: number
}

export const sumActivityGoal = (
  goals: ActivityMetricGoal[],
  metric: ActivityMetricGoal['metric'],
): number =>
  goals
    .filter((goal) => goal.metric === metric)
    .reduce((total, goal) => total + goal.targetValue, 0)

export const getElapsedWeekDays = (weekStart: Date, now: Date): number =>
  Math.min(
    7,
    Math.max(
      1,
      dayjs.utc(now).startOf('day').diff(dayjs.utc(weekStart), 'day') + 1,
    ),
  )

interface RecentActivityRow extends Omit<
  ActivitySummary,
  'startedAt' | 'distanceM' | 'elevationGainM' | 'durationSeconds'
> {
  startedAt: Date
  distanceM: number | null
  elevationGainM: number | null
  durationSeconds: number | null
}

export const normalizeRecentActivity = (activity: RecentActivityRow) => {
  const {
    startedAt,
    distanceM,
    elevationGainM,
    durationSeconds,
    ...activitySummary
  } = activity

  return {
    ...activitySummary,
    startedAt: dayjs.utc(startedAt).toISOString(),
    distance: distanceM === null
      ? null
      : metersToKilometersRoundedUp(distanceM),
    elevation: elevationGainM === null
      ? null
      : roundedUpMeters(elevationGainM),
    duration: durationSeconds === null
      ? null
      : formatDurationRoundedUp(durationSeconds),
  }
}

const isDateString = (value: unknown): value is string => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const date = dayjs.utc(value, 'YYYY-MM-DD', true)
  return date.isValid() && date.format('YYYY-MM-DD') === value
}


export const getActivityDateRange = (
  startDateValue: unknown,
  endDateValue: unknown,
): ActivityDateRangeResult => {
  if (startDateValue !== undefined && !isDateString(startDateValue)) {
    return {
      success: false,
      error: 'startDate must be a valid YYYY-MM-DD date.',
    }
  }
  if (endDateValue !== undefined && !isDateString(endDateValue)) {
    return {
      success: false,
      error: 'endDate must be a valid YYYY-MM-DD date.',
    }
  }

  const endDate =
    typeof endDateValue === 'string'
      ? endDateValue
      : formatUtcDate(new Date())
  const startDate =
    typeof startDateValue === 'string'
      ? startDateValue
      : subtractUtcDaysFromDateString(endDate, 6)

  if (startDate > endDate) {
    return {
      success: false,
      error: 'startDate must be on or before endDate.',
    }
  }

  return { success: true, dateRange: { startDate, endDate } }
}
