import { getCurrentWeekUtcRange } from '../activities/activityHelpers.ts'
import type { ActivitySummary } from '../activities/activityModel.ts'
import { query } from '../services/postgres.ts'
import type { Request, Response } from 'express'
import {
  getActiveWeeklyGoalsSql,
  getRecentActivitiesSql,
  getTrainingStatisticsSql,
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
  previousDistance: number
  previousElevation: number
  eightWeekDistance: number
  eightWeekElevation: number
  eightWeekActivities: number
}

interface WeeklyGoalRow {
  metric: 'distance_m' | 'elevation_gain_m' | 'duration_seconds'
  targetValue: number
}

interface RecentActivityRow extends Omit<ActivitySummary, 'startedAt'> {
  startedAt: Date
}

const subtractUtcDays = (date: Date, days: number): Date => {
  const result = new Date(date)
  result.setUTCDate(result.getUTCDate() - days)
  return result
}

export async function getTrainingContext(
  now: Date = new Date(),
): Promise<TrainingContext> {
  const { start, endExclusive } = getCurrentWeekUtcRange(now)
  const previousWeekStart = subtractUtcDays(start, 7)
  const eightWeekStart = subtractUtcDays(start, 56)

  const [statisticsResult, goalsResult, activitiesResult] = await Promise.all([
    query(getTrainingStatisticsSql, [
      start,
      endExclusive,
      previousWeekStart,
      eightWeekStart,
    ]),
    query(getActiveWeeklyGoalsSql, [start.toISOString().slice(0, 10)]),
    query(getRecentActivitiesSql, [now]),
  ])

  const statistics = statisticsResult.rows[0] as TrainingStatisticsRow | undefined
  if (!statistics) {
    throw new Error('Training statistics query returned no result.')
  }

  const goals = goalsResult.rows as WeeklyGoalRow[]
  const activities = activitiesResult.rows as RecentActivityRow[]
  const distanceObjective = goals
    .filter((goal) => goal.metric === 'distance_m')
    .reduce((total, goal) => total + goal.targetValue, 0)
  const elevationObjective = goals
    .filter((goal) => goal.metric === 'elevation_gain_m')
    .reduce((total, goal) => total + goal.targetValue, 0)

  return {
    period: {
      start: start.toISOString().slice(0, 10),
      end: subtractUtcDays(endExclusive, 1).toISOString().slice(0, 10),
    },
    objectives: {
      distance: distanceObjective || null,
      elevation: elevationObjective || null,
      activities: null,
    },
    actual: {
      distance: statistics.currentDistance,
      elevation: statistics.currentElevation,
      activities: statistics.currentActivities,
      totalDuration: statistics.currentDuration,
    },
    previousWeek: {
      distance: statistics.previousDistance,
      elevation: statistics.previousElevation,
    },
    lastEightWeeks: {
      distance: statistics.eightWeekDistance,
      elevation: statistics.eightWeekElevation,
      activities: statistics.eightWeekActivities,
      averageWeeklyDistance: statistics.eightWeekDistance / 8,
      averageWeeklyElevation: statistics.eightWeekElevation / 8,
    },
    recentActivities: activities.map(({ startedAt, ...activity }) => ({
      ...activity,
      startedAt: startedAt.toISOString(),
    })),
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
    res.json(analysis)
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

## CURRENT PERIOD STATISTICS

${JSON.stringify(context.actual, null, 2)}

## PREVIOUS WEEK STATISTICS

${JSON.stringify(context.previousWeek, null, 2)}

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

2. PROGRESS

Return the percentage of objective completion for:
- Distance.
- Elevation.

Use the current period statistics and objectives.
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

Return ONLY the JSON object matching the TrainingAnalysis schema.
The object must contain exactly these fields:
summary, progress (distance, elevation, activities), status, strengths,
weaknesses, recommendations, confidence.
Use null for progress values when the corresponding objective is unavailable.
`;
}