import app from './app.ts'
import { loadConfig } from './config/config.ts'
import { getStravaClient } from './strava/stravaClient.ts'
import { GarminClient } from './garmin/garminClient.ts'

const config = loadConfig()

await getStravaClient(config.clients.strava)
if (config.clients.garmin) {
  await new GarminClient(config.clients.garmin).requestAccessToken()
}

app.listen(config.server.port, () => {
  console.log(`Server is running on port ${config.server.port}`)
})