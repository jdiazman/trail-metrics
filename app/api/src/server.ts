import { createApp } from './app.ts'
import { loadConfig } from './config/config.ts'
import { getStravaClient } from './strava/stravaClient.ts'
import { getGarminClient } from './garmin/garminClient.ts'

const config = loadConfig()
const app = createApp(config)

await getStravaClient(config.clients.strava)
await getGarminClient(config.clients.garmin)

// Debugger Mware
app.use((req, res, next) => {
  console.log(`Incoming request: ${req.method} ${req.url}`)
  next()
})

app.listen(config.server.port, () => {
  console.log(`Server is running on port ${config.server.port}`)
})