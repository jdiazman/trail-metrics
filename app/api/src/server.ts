import app from './app.js'
import { config } from './config.js'
import { stravaClient } from './modules/strava/stravaClient.js'

const PORT = config.port

await stravaClient.getAccessToken()

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`)
})