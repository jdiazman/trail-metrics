import type { ActivitySummary } from '../activities/activityModel.ts'
import { query } from '../services/postgres.ts'
import type { Request, Response } from 'express'
import {
  calculateActivityProgress,
  formatDurationRoundedUp,
  getElapsedWeekDays,
  metersToKilometersRoundedUp,
  normalizeRecentActivity,
  roundedUpMeters,
  sumActivityGoal,
  type ActivityMetricGoal,
} from '../activities/activityHelpers.ts'
import {
  addUtcDays,
  formatUtcDate,
  subtractUtcDays,
  getCurrentWeekUtcRange,
} from '../helpers/date.ts'
import {
  getActiveWeeklyGoalsSql,
  getRecentActivitiesSql,
  getWeeklyHRVStatisticsSql,
  getTrainingStatisticsSql,
  getWeeklyTrainingStatisticsSql,
} from './trainingQueries.ts'
import { generateAnalysis } from './ollamaClient.ts'
import {
  TrainingAnalysisSchema,
  type TrainingContext,
} from './ollamaModel.ts'

interface TrainingStatisticsRow {
  currentDistance: number
  currentElevation: number
  currentActivities: number
  currentDuration: number
  eightWeekDistance: number
  eightWeekElevation: number
  eightWeekActivities: number
}

interface WeeklyTrainingStatisticsRow {
  weekStart: string
  distance: number
  elevation: number
  activities: number
}

interface WeeklyHRVStatisticsRow {
  weekStart: string
  weeklyAverage: number
}

interface RecentActivityRow extends Omit<ActivitySummary, 'startedAt' | 'distanceM' | 'elevationGainM' | 'durationSeconds'> {
  startedAt: Date
  distanceM: number | null
  elevationGainM: number | null
  durationSeconds: number | null
}

export async function getTrainingContext(
  now: Date = new Date(),
): Promise<TrainingContext> {
  const { start, endExclusive } = getCurrentWeekUtcRange(now)
  const eightWeekStart = subtractUtcDays(start, 56)
  const elapsedDays = getElapsedWeekDays(start, now)

  const [
    statisticsResult,
    weeklyStatisticsResult,
    weeklyHRVStatisticsResult,
    goalsResult,
    activitiesResult,
  ] = await Promise.all([
    query(getTrainingStatisticsSql, [
      start,
      now,
      eightWeekStart,
    ]),
    query(getWeeklyTrainingStatisticsSql, [eightWeekStart, start]),
    query(getWeeklyHRVStatisticsSql, [eightWeekStart, formatUtcDate(now)]),
    query(getActiveWeeklyGoalsSql, [formatUtcDate(start)]),
    query(getRecentActivitiesSql, [now]),
  ])

  const statistics = statisticsResult.rows[0] as TrainingStatisticsRow | undefined
  if (!statistics) {
    throw new Error('Training statistics query returned no result.')
  }

  const goals = goalsResult.rows as ActivityMetricGoal[]
  const activities = activitiesResult.rows as RecentActivityRow[]
  const weeklyStatistics = weeklyStatisticsResult.rows as WeeklyTrainingStatisticsRow[]
  const weeklyHRVStatistics =
    weeklyHRVStatisticsResult.rows as WeeklyHRVStatisticsRow[]
  const distanceObjective = sumActivityGoal(goals, 'distance_m')
  const elevationObjective = sumActivityGoal(goals, 'elevation_gain_m')
  const distanceProgress = calculateActivityProgress(
    statistics.currentDistance,
    distanceObjective,
  )
  const elevationProgress = calculateActivityProgress(
    statistics.currentElevation,
    elevationObjective,
  )
  const currentWeekStart = formatUtcDate(start)
  const weeklyHRVByStart = new Map(
    weeklyHRVStatistics.map((week) => [week.weekStart, week.weeklyAverage]),
  )
  const hrvWeeks = Array.from({ length: 8 }, (_, index) => {
    const weekStart = formatUtcDate(addUtcDays(eightWeekStart, index * 7))

    return {
      start: weekStart,
      average: weeklyHRVByStart.get(weekStart) ?? null,
    }
  })
  const availableWeeklyHRVAverages = hrvWeeks.flatMap((week) =>
    week.average === null ? [] : [week.average],
  )

  return {
    period: {
      start: formatUtcDate(start),
      end: formatUtcDate(subtractUtcDays(endExclusive, 1)),
      asOf: formatUtcDate(now),
      elapsedDays,
    },
    objectives: {
      distance: distanceObjective
        ? metersToKilometersRoundedUp(distanceObjective)
        : null,
      elevation: elevationObjective
        ? roundedUpMeters(elevationObjective)
        : null,
      activities: null,
    },
    progress: {
      distance: distanceProgress,
      elevation: elevationProgress,
      activities: null,
    },
    actual: {
      distance: metersToKilometersRoundedUp(statistics.currentDistance),
      elevation: roundedUpMeters(statistics.currentElevation),
      activities: statistics.currentActivities,
      totalDuration: formatDurationRoundedUp(statistics.currentDuration),
      weeklyHrvAverage: weeklyHRVByStart.get(currentWeekStart) ?? null,
    },
    lastEightWeeks: {
      distance: metersToKilometersRoundedUp(statistics.eightWeekDistance),
      elevation: roundedUpMeters(statistics.eightWeekElevation),
      activities: statistics.eightWeekActivities,
      averageWeeklyDistance: metersToKilometersRoundedUp(
        statistics.eightWeekDistance / 8,
      ),
      averageWeeklyElevation: roundedUpMeters(
        statistics.eightWeekElevation / 8,
      ),
      averageWeeklyHrv: availableWeeklyHRVAverages.length > 0
        ? availableWeeklyHRVAverages.reduce((sum, average) => sum + average, 0)
          / availableWeeklyHRVAverages.length
        : null,
      hrvWeeks,
      weeks: weeklyStatistics.map((week) => ({
        start: week.weekStart,
        distance: metersToKilometersRoundedUp(week.distance),
        elevation: roundedUpMeters(week.elevation),
        activities: week.activities,
      })),
    },
    recentActivities: activities.map(normalizeRecentActivity),
  }
}

async function respondWithAnalysis(
  res: Response,
): Promise<void> {
  try {
    const context = await getTrainingContext()
    const prompt = buildTrainingAnalysisPrompt(context)
    const generated = await generateAnalysis(prompt)
    const analysis = TrainingAnalysisSchema.parse(JSON.parse(generated))
    res.json({
      ...analysis,
      progress: context.progress,
    })
  } catch (error) {
    console.error('Failed to generate training analysis:', error)
    res.status(500).json({
      error: 'Failed to generate training analysis.',
    })
  }
}

export async function weeklyAnalysis(
  _req: Request,
  res: Response,
): Promise<void> {
  await respondWithAnalysis(res)
}

export async function dailyAnalysis(
  _req: Request,
  res: Response,
): Promise<void> {
  await respondWithAnalysis(res)
}

export function buildTrainingAnalysisPrompt(
  context: TrainingContext
): string {
  return `
Analyze the athlete's training progression using the following data.

## CURRENT PERIOD

${JSON.stringify(context.period, null, 2)}

## TRAINING OBJECTIVES

${JSON.stringify(context.objectives, null, 2)}

## CALCULATED WEEKLY PROGRESS

${JSON.stringify(context.progress, null, 2)}

## CURRENT PERIOD STATISTICS

${JSON.stringify(context.actual, null, 2)}

## LAST EIGHT WEEKS OVERVIEW

${JSON.stringify(context.lastEightWeeks, null, 2)}

## RECENT ACTIVITIES

${JSON.stringify(context.recentActivities, null, 2)}

## ANALYSIS TASKS

Evaluate the training situation and return the following:

1. SUMMARY

Provide an overview of the athlete's current progression.

Evaluate:
- Progress towards established objectives.
- Training volume and workload distribution.
- Consistency compared with previous weeks.
- Contribution of non-running activities.
- Relevant changes in training patterns.
- HRV trends.

2. PROGRESS

Return the percentage of objective completion for:
- Distance.
- Elevation.
Period is week, from monday to sunday.
Use the deterministic values in CALCULATED WEEKLY PROGRESS exactly.
Do not recalculate or change these values.
The current period can be unfinished. Use elapsedDays and asOf to assess progress,
and only compare actual work completed through asOf against the weekly objective.
Do not extrapolate beyond the evidence unless you clearly label a potential estimate.
Return null for a percentage when its corresponding objective is null.

3. STATUS

Provide a concise assessment of the current training situation.

Consider statuses such as:
- On track.
- Below target.
- Above target.
- Improving.
- Declining.
- Potentially excessive workload.
- Insufficient data.

Choose the most representative status.

4. STRENGTHS

Identify positive aspects supported by the data.

5. WEAKNESSES

Identify negative trends, imbalances or areas requiring attention.

6. RECOMMENDATIONS

Suggest practical adjustments to address identified weaknesses.

Recommendations must be proportional to the evidence.
Do not recommend changes when there is no clear reason.

7. CONFIDENCE

Estimate the reliability of your analysis based on data completeness
and the strength of the available evidence.

## IMPORTANT CONSIDERATIONS

- The main goal is trail running, distance and elevation gain.
- Interpret the current period within the context of the last eight weeks.
- Do not confuse a single low-volume week with a declining trend.
- Do not confuse high objective completion with optimal training.
- Consider cycling, hiking, strength training and other activities.
- Do not assume that all activities have the same training stimulus.
- Do not infer intensity distribution if intensity data is unavailable.
- Do not diagnose overtraining based solely on distance or elevation.
- Distinguish objective observations from potential interpretations.
- Always use whole kilometers for distance.
- Always use whole meters for elevation gain.
- Always use hh:mm duration format.

Return ONLY the JSON object matching the TrainingAnalysis schema.
The object must contain exactly these fields:
summary, progress (distance, elevation, activities), status, strengths,
weaknesses, recommendations, confidence.
Use null for progress values when the corresponding objective is unavailable.
`;
}