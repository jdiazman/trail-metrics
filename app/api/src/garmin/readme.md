# Garmin Connect Personal API

This integration is intended for accessing your own Garmin Connect data. Start with the [official Personal API guide](https://developer.garmin.com/gc-developer-program/personal/personal-api/).

[Swagger Docs](https://developer.garmin.com/gc-developer-program/personal/swagger-docs/)

## Get access

1. Sign in to Garmin Connect and create a Personal API Key from the [Personal API Key page](https://connect.garmin.com/app/settings/personalApiToken).
2. Choose an expiration period and save the key securely; Garmin displays it only once.
3. Exchange the key for an access token using the endpoint and `Authorization: ApiKey <your-api-key>` header documented in the guide. Treat both the key and token as secrets.

`curl -X POST 'https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token' -H 'Authorization: ApiKey [your-api-key]'`

`GarminClient.requestAccessToken()` sends this request with `Accept: */*`; Garmin returns the access token as raw JWT text. In non-production environments it logs response field names and types, not token values, so the response shape can be inspected safely.

## Integrate with TrailMetrics

1. Confirm which Garmin data is needed and the Personal API terms and available endpoints.
2. Add Garmin settings under `clients.garmin` in the app config; keep credentials out of source control and use deployment secrets in production.

