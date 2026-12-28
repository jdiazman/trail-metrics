import type { GarminHRV } from './garminSchema.ts'

export interface GarminClientConfig {
  apiKey: string
}

export interface GarminFetchActivitiesParams {
  startDate: string
  endDate: string
  start?: number
  limit?: number
  sortOrder?: 'asc' | 'desc'
  sortBy?: string
  excludeChildren?: boolean
  activityType?: string
  activitySubType?: string
  eventType?: string
}

export interface GarminFetchHRVParams {
  startDate: string
  endDate: string
}

export interface GarminActivityType<TTypeKey extends string = string> {
  typeId: number
  typeKey: TTypeKey
  parentTypeId?: number
}

export interface GarminActivity<TTypeKey extends string = string> {
  activityId: number
  activityName?: string | null
  activityType: GarminActivityType<TTypeKey>
  startTimeLocal: string
  startTimeGMT: string
  distance?: number | null
  duration?: number | null
  elapsedDuration?: number | null
  movingDuration?: number | null
  elevationGain?: number | null
  averageSpeed?: number | null
  maxSpeed?: number | null
  calories?: number | null
  averageHR?: number | null
  maxHR?: number | null
  isParent?: boolean
  parentId?: number | null
  [field: string]: unknown
}

export interface RunActivity extends GarminActivity<'running'> {
  averageRunningCadenceInStepsPerMinute?: number | null
  maxRunningCadenceInStepsPerMinute?: number | null
  avgStrideLength?: number | null
  avgVerticalOscillation?: number | null
  avgGroundContactTime?: number | null
  avgGroundContactBalance?: number | null
}

export interface SwimActivity extends GarminActivity<'swimming'> {
  averageSwimCadenceInStrokesPerMinute?: number | null
  maxSwimCadenceInStrokesPerMinute?: number | null
  averageSwolf?: number | null
  activeLengths?: number | null
  poolLength?: number | null
  strokes?: number | null
  avgStrokeDistance?: number | null
}

export interface GarminExerciseSet {
  category?: string | null
  subCategory?: string | null
  reps?: number | null
  volume?: number | null
  duration?: number | null
  sets?: number | null
  maxWeight?: number | null
  peakPower?: number | null
  concentricMeanVelocity?: number | null
}

export interface StrengthTrainingActivity
  extends GarminActivity<'strength_training'> {
  summarizedExerciseSets?: GarminExerciseSet[] | null
  totalSets?: number | null
  activeSets?: number | null
  totalReps?: number | null
}

export type { GarminHRV }

export type GarminFetchActivitiesResponse = GarminActivity[]
export type GarminFetchHRVResponse = GarminHRV[]
export type GarminTokenResponse = Record<string, unknown> | string
