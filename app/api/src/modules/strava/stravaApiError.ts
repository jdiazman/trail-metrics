export class StravaApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly stravaMessage?: string,
  ) {
    super(message)
    this.name = 'StravaApiError'
  }
}
