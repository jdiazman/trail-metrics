import app from './app.ts'
import { config } from './config.ts'
import { getStravaClient } from './strava/stravaClient.ts'

const PORT = config.port

await getStravaClient()

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`)
})