import type { ActivityCategory, ActivityRecord } from '../activities/activityModel.ts'
import type { GarminActivity } from './garminModel.ts'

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

const parseGmtTimestamp = (timestamp: string): Date => {
  const isoTimestamp = timestamp.includes('T')
    ? timestamp
    : timestamp.replace(' ', 'T')
  const hasTimezone = /(?:Z|[+-]\d{2}(?::?\d{2})?)$/i.test(isoTimestamp)
  const date = new Date(hasTimezone ? isoTimestamp : `${isoTimestamp}Z`)

  if (Number.isNaN(date.getTime())) {
    throw new Error(`Garmin returned an invalid GMT activity start time: ${timestamp}`)
  }

  return date
}

export const mapGarminActivityToRecord = (
  activity: GarminActivity,
): ActivityRecord => ({
  provider: 'garmin',
  providerActivityId: String(activity.activityId),
  activityCategory: getActivityCategory(activity.activityType.typeKey),
  sourceActivityType: activity.activityType.typeKey,
  startedAt: parseGmtTimestamp(activity.startTimeGMT),
  distanceM: activity.distance ?? null,
  durationSeconds: activity.duration ?? null,
  elevationGainM: activity.elevationGain ?? null,
  rawPayload: activity,
})
