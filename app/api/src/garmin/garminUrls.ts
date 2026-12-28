const garminBaseUrl = 'https://personal.connectapi.garmin.com'

const urls = {
  token: `${garminBaseUrl}/personalapitoken-service/personal-api/personal-api-key/token`,
  fetchHRV: `${garminBaseUrl}/hrv-service/hrv/daily`,
  fetchActivities: `${garminBaseUrl}/activitylist-service/activities/search/activities`,
}
export default urls