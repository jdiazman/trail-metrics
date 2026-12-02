import type { NextFunction, Request, Response } from 'express'
import type { StravaService } from './stravaService.js'
import { StravaApiError } from './stravaApiError.js'

/**
 * StravaController is a class that handles purely HTTP requests related to Strava activities.
 * It uses the StravaService to fetch data from the Strava API and sends processed responses back to the client.
 * The controller also includes error handling for Strava API errors and validation for query parameters.
 */
export class StravaController {
  constructor(private readonly service: StravaService) {}
/**
 * Retrieves a list of activities for the authenticated user.
 * @param req 
 * @param res 
 * @param next 
 */
  getActivities = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const after = this.optionalInteger(req.query.after, 'after')
      const perPage = this.optionalInteger(req.query.per_page, 'per_page') ?? 200

      const activities = await this.service.getActivities({
        ...(after === undefined ? {} : { afterTimestamp: after }),
        perPage,
      })
      res.json(activities)
    } catch (error) {
      this.handleError(error, res, next)
    }
  }
  /**
   *  Retrieves a specific activity by its ID for the authenticated user.
   * @param req 
   * @param res 
   * @param next 
   * @returns 
   */
  getActivity = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const activityId = req.params.id
      if (typeof activityId !== 'string' || activityId.length === 0) {
        res.status(400).json({ error: 'Activity id is required' })
        return
      }

      const activity = await this.service.getActivity(activityId)
      res.json(activity)
    } catch (error) {
      this.handleError(error, res, next)
    }
  }
  /**
   * Retrieves a summary of recent run and hike activities for the authenticated 
   * user over a specified number of days.
   * @param req 
   * @param res 
   * @param next 
   * @returns 
   */
  getRecentSummary = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const days = this.optionalInteger(req.query.days, 'days') ?? 365
      if (days < 1) {
        res.status(400).json({ error: 'days must be a positive integer' })
        return
      }

      const summary = await this.service.getRecentRunAndHikeSummary(days)
      res.json(summary)
    } catch (error) {
      this.handleError(error, res, next)
    }
  }

  /**
   * Validation: Checks if the provided value is a positive integer. If the value is undefined, it returns undefined. If the value is not a string or does not match the pattern of a positive integer, it throws an error with a message indicating that the specified name must be a positive integer. Otherwise, it converts the string to a number and returns it.
   * @param value 
   * @param name 
   * @returns 
   */
  private optionalInteger(value: unknown, name: string): number | undefined {
    if (value === undefined) return undefined
    if (typeof value !== 'string' || !/^\d+$/.test(value)) {
      throw new Error(`${name} must be a positive integer`)
    }
    return Number(value)
  }

  private handleError(error: unknown, res: Response, next: NextFunction): void {
    if (error instanceof StravaApiError) {
      const hint = error.status === 403
        ? 'The Strava token is missing required permissions or the athlete denied access.'
        : undefined

      res.status(502).json({
        error: 'Strava API request failed',
        upstreamStatus: error.status,
        ...(error.stravaMessage === undefined
          ? {}
          : { upstreamMessage: error.stravaMessage }),
        ...(hint === undefined ? {} : { hint }),
      })
      return
    }

    next(error)
  }
}
