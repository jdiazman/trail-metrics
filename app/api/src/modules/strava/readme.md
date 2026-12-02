
## Strava authentication

The Strava client currently only manages authentication. Activity requests will be added later.

Set `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET`, and an initial `STRAVA_REFRESH_TOKEN` in `app/api/.env`.
`STRAVA_ACCESS_TOKEN` and `STRAVA_ACCESS_TOKEN_EXPIRES_AT` are optional. If the access token is
missing or expired, the server refreshes it during startup.

Strava rotates the refresh token on refresh. The latest token is kept only in memory and token
values are not logged. If the server restarts after a refresh, the token in `.env` may be stale;
reauthorize with Strava and replace it before restarting.

Authentication reference: https://developers.strava.com/docs/authentication/


