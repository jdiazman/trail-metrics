import app from './app.ts'
import { loadConfig } from './config/config.ts'
import { getStravaClient } from './strava/stravaClient.ts'

const config = loadConfig()

await getStravaClient(config.clients.strava)

app.listen(config.server.port, () => {
  console.log(`Server is running on port ${config.server.port}`)
})