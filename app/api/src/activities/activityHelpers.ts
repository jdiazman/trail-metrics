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

const isDateString = (value: unknown): value is string => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

const addUtcDays = (date: string, days: number): string => {
  const value = new Date(`${date}T00:00:00.000Z`)
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

export const getCurrentWeekUtcRange = (
  now: Date = new Date(),
): ActivityTimestampRange => {
  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  )
  const daysSinceMonday = (start.getUTCDay() + 6) % 7
  start.setUTCDate(start.getUTCDate() - daysSinceMonday)

  const endExclusive = new Date(start)
  endExclusive.setUTCDate(endExclusive.getUTCDate() + 7)

  return { start, endExclusive }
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
      : new Date().toISOString().slice(0, 10)
  const startDate =
    typeof startDateValue === 'string'
      ? startDateValue
      : addUtcDays(endDate, -6)

  if (startDate > endDate) {
    return {
      success: false,
      error: 'startDate must be on or before endDate.',
    }
  }

  return { success: true, dateRange: { startDate, endDate } }
}
