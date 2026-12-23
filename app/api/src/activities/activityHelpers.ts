import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc.js'
import customParseFormat from 'dayjs/plugin/customParseFormat.js'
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
