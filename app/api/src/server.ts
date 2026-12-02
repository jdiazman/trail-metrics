import app from './app.ts'
import { config } from './config.ts'
import { stravaClient } from './strava/stravaClient.ts'

const PORT = config.port

const stravaToken = await stravaClient.getAccessToken()
console.log('Strava access token:', stravaToken)

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`)
})