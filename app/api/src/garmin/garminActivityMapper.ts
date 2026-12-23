import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc.js'
import type { ActivityCategory, ActivityRecord, HRV } from '../activities/activityModel.ts'
import type { GarminActivity, GarminHRV } from './garminModel.ts'

dayjs.extend(utc)

const categoryByGarminType: Readonly<Record<string, ActivityCategory>> = {
  running: 'running',
  swimming: 'swimming',
  strength_training: 'strength_training',
  hiit: 'hiit',
  cycling: 'cycling',
  hiking: 'hiking',
  walking: 'walking',
}

const normalizeGarminTypeKey = (typeKey: string): string =>
  typeKey
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[\s-]+/g, '_')
    .toLowerCase()

const getActivityCategory = (typeKey: string): ActivityCategory => {
  const normalizedTypeKey = normalizeGarminTypeKey(typeKey)
  const knownCategory = categoryByGarminType[normalizedTypeKey]
  if (knownCategory) return knownCategory

  return /(^|_)(run|running)(_|$)/.test(normalizedTypeKey)
    ? 'running'
    : 'other'
}

const parseGmtTimestamp = (timestamp: string, description: string): Date => {
  const isoTimestamp = timestamp.includes('T')
    ? timestamp
    : timestamp.replace(' ', 'T')
  const date = dayjs.utc(isoTimestamp)

  if (!date.isValid()) {
    throw new Error(`Garmin returned an invalid GMT ${description}: ${timestamp}`)
  }

  return date.toDate()
}

export const mapGarminActivityToRecord = (
  activity: GarminActivity,
): ActivityRecord => ({
  provider: 'garmin',
  providerActivityId: String(activity.activityId),
  activityCategory: getActivityCategory(activity.activityType.typeKey),
  sourceActivityType: activity.activityType.typeKey,
  startedAt: parseGmtTimestamp(activity.startTimeGMT, 'activity start time'),
  distanceM: activity.distance ?? null,
  durationSeconds: activity.duration ?? null,
  elevationGainM: activity.elevationGain ?? null,
  rawPayload: activity,
})

export const mapGarminHRVToEntry = (garminHRV: GarminHRV): HRV => {
  const { sleepStartTimestampGMT, sleepEndTimestampGMT } = garminHRV
  let sleepDurationSeconds: number | null = null

  if (sleepStartTimestampGMT && sleepEndTimestampGMT) {
    const sleepStart = parseGmtTimestamp(
      sleepStartTimestampGMT,
      'HRV sleep start time',
    )
    const sleepEnd = parseGmtTimestamp(
      sleepEndTimestampGMT,
      'HRV sleep end time',
    )
    sleepDurationSeconds = dayjs
      .utc(sleepEnd)
      .diff(dayjs.utc(sleepStart), 'second', true)

    if (sleepDurationSeconds < 0) {
      throw new Error('Garmin returned an HRV sleep end time before its start time.')
    }
  }

  return {
    hrvSummary: garminHRV.hrvSummary,
    hrvReadings: garminHRV.hrvReadings ?? null,
    sleepStartTimestampLocal: garminHRV.sleepStartTimestampLocal ?? null,
    sleepEndTimestampLocal: garminHRV.sleepEndTimestampLocal ?? null,
    sleepDurationSeconds,
  }
}
