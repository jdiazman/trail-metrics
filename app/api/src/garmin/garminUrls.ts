const garminBaseUrl = 'https://personal.connectapi.garmin.com'

const urls = {
  token: `${garminBaseUrl}/personalapitoken-service/personal-api/personal-api-key/token`,
  test: `${garminBaseUrl}/biometric-service/heartRateZones/v2`,
  fetchActivities: `${garminBaseUrl}/activitylist-service/activities/search/activities`,
}
export default urls