import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc.js'
import type { ActivityTimestampRange } from '../activities/activityHelpers.ts'

dayjs.extend(utc)

export const formatUtcDate = (date: Date): string =>
  dayjs.utc(date).format('YYYY-MM-DD')

export const subtractUtcDays = (date: Date, days: number): Date =>
  dayjs.utc(date).subtract(days, 'day').toDate()

export const addUtcDays = (date: Date, days: number): Date =>
  dayjs.utc(date).add(days, 'day').toDate()

export const subtractUtcDaysFromDateString = (
  date: string,
  days: number,
): string =>
  dayjs.utc(`${date}T00:00:00.000Z`).subtract(days, 'day').format('YYYY-MM-DD')

export const getCurrentWeekUtcRange = (
  now: Date = new Date(),
): ActivityTimestampRange => {
  const start = dayjs.utc(now).startOf('day')
  const daysSinceMonday = (start.day() + 6) % 7
  const monday = start.subtract(daysSinceMonday, 'day')

  return {
    start: monday.toDate(),
    endExclusive: monday.add(7, 'day').toDate(),
  }
}