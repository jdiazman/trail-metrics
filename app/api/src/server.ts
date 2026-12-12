import { createApp } from './app.ts'
import { getConfig } from './config/config.ts'
import { getStravaClient } from './strava/stravaClient.ts'
import { getGarminClient } from './garmin/garminClient.ts'

const config = getConfig()
const app = createApp(config)

await getStravaClient(config.clients.strava)
await getGarminClient(config.clients.garmin)

app.listen(config.server.port, () => {
  console.log(`Server is running on port ${config.server.port}`)
})