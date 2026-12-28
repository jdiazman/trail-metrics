import { createApp } from './app.ts'
import { getConfig } from './config/config.ts'
import { getStravaClient } from './strava/stravaClient.ts'
import { getGarminClient } from './garmin/garminClient.ts'
import {
  syncActivitiesFromGarmin,
  syncHRVStatus,
} from './activities/activitiesService.ts'
import { getActivityDateRange } from './activities/activityHelpers.ts'

const config = getConfig()
const app = createApp(config)

await getStravaClient(config.clients.strava)
await getGarminClient(config.clients.garmin)

app.listen(config.server.port, () => {
  console.log(`Server is running on port ${config.server.port}`)

  void (async () => {
    const dateRange = getActivityDateRange(undefined, undefined)
    if (!dateRange.success) {
      console.error('Failed to determine the Garmin startup sync date range:', dateRange.error)
      return
    }

    try {
      const syncedActivities = await syncActivitiesFromGarmin(
        config.clients.garmin,
        dateRange.dateRange,
      )
      console.info(`Garmin startup activity sync completed: ${syncedActivities} activities.`)
    } catch (error) {
      console.error('Garmin startup activity sync failed:', error)
    }

    try {
      const syncedHRV = await syncHRVStatus(
        config.clients.garmin,
        dateRange.dateRange,
      )
      console.info(`Garmin startup HRV sync completed: ${syncedHRV} entries.`)
    } catch (error) {
      console.error('Garmin startup HRV sync failed:', error)
    }
  })()
})