# TrailMetrics data model

The model separates imported activity facts from user-authored goals. All
tables and enum types live in the PostgreSQL `trail_metrics` schema. Goals do
not reference individual activities; progress is calculated by aggregating
activities that match a goal's category, metric, and period.

```mermaid
erDiagram
    ACTIVITIES {
        bigint id PK
        provider_type provider
        text provider_activity_id
        activity_category activity_category
        text source_activity_type
        timestamptz started_at
        numeric distance_m
        numeric duration_seconds
        numeric elevation_gain_m
        jsonb raw_payload
        timestamptz fetched_at
    }

    GOALS {
        bigint id PK
        activity_category activity_category
        goal_metric metric
        goal_period period
        numeric target_value
        date effective_from
        date effective_to
    }

    SYNC_STATE {
        bigint id PK
        provider_type provider
        text resource
        text cursor
        date completed_through_local_date
        timestamptz last_successful_sync_at
    }
```

## Activities

`trail_metrics.activities` stores one row per provider activity. The
`(provider, provider_activity_id)` pair is unique, so syncing the same activity
again updates its row instead of creating a duplicate. Provider IDs are text
to support different ID formats.

The raw provider object is kept in `raw_payload` (`jsonb`) alongside commonly
queried fields. Distance and elevation are stored in metres, duration in
seconds (including fractional seconds), and `started_at` as a timestamp with
time zone. Metrics can be null when the provider does not supply them.
`activity_category` is the app's normalized category; retain the provider's
original type separately in `source_activity_type`.

## Enums

The schema uses enums for values that the application interprets as
categories:

| Type | Initial values |
| --- | --- |
| `provider_type` | `garmin`, `strava` |
| `activity_category` | `running`, `swimming`, `strength_training`, `hiit`, `cycling`, `hiking`, `walking`, `other` |
| `goal_metric` | `distance_m`, `elevation_gain_m`, `duration_seconds` |
| `goal_period` | `weekly`, `monthly`, `yearly` |

Add enum values through a database migration when the application needs a new
provider, activity category, metric, or period. `source_activity_type` remains
text because provider-specific activity names can change independently of the
app's normalized categories.

## Goals

`trail_metrics.goals` stores one target per category, metric, period, and
effective start rather than adding a column for each kind of goal. Examples:

| activity_category | metric | target_value |
| --- | --- | ---: |
| `running` | `distance_m` | 30000 |
| `running` | `elevation_gain_m` | 1000 |
| `running` | `duration_seconds` | 7200 |
| `swimming` | `distance_m` | 2000 |
| `swimming` | `duration_seconds` | 3600 |

Target values use the unit encoded in `goal_metric`: metres, metres of
elevation, or seconds. The UI can display or accept kilometres and hours, then
convert to those canonical units.

`effective_from` is the Monday of the first week the target applies;
`effective_to` is an optional exclusive Monday. This preserves prior targets
when a goal changes. The application should prevent overlapping effective
ranges for the same category, metric, and period.

For weekly calculations, store activity timestamps in UTC and use the user's
configured time zone to determine the Monday start and following Monday end.
The initial model assumes one user; a user/account table can be added if that
scope changes.

## Sync state

`trail_metrics.sync_state` stores ingestion progress per provider and
resource. `completed_through_local_date` records the last fully imported
activity date where the provider's API uses local dates; `cursor` is available
for providers with cursor-based pagination. Always upsert activities by
provider identity and advance sync state only after the corresponding import
succeeds.

## Garmin activity search

The Garmin Personal API documents
`GET /activitylist-service/activities/search/activities` as a paginated
activity-summary search. Its response maps to the activity facts as follows:

| Garmin response field | Stored field |
| --- | --- |
| `activityId` | `provider_activity_id` |
| `activityType.typeKey` | Source value for `source_activity_type` and normalized `activity_category` |
| `startTimeGMT` | `started_at` (parse explicitly as UTC) |
| `distance` | `distance_m` |
| `duration` | `duration_seconds` |
| `elevationGain` | `elevation_gain_m` |
| Activity summary object | `raw_payload` |

The search uses zero-based offset pagination (`start`, `limit`; default limit
99), not a continuation cursor. `startDate` and `endDate` are inclusive and
refer to the activity's local start date. Use a completed-through local date,
re-fetch an overlapping date range, and upsert by activity ID to make retries
safe. The endpoint defaults `excludeChildren` to true; set it to false if
multisport child activities need to be imported, and avoid counting both a
parent summary and its child activities toward the same goal. The raw payload
retains parent/child metadata for that later handling.

This endpoint returns summaries, which include the fields needed for the
current distance, duration, and elevation goals. Detailed activity data or
downloadable activity files are exposed through separate operations in the
[Garmin Personal API Swagger docs](https://developer.garmin.com/gc-developer-program/personal/swagger-docs/).

Weekly progress should initially be calculated from activities when read.
Persisted weekly summaries can be added later if query volume justifies them.

## DDL files

Apply these files in numeric order to a new database:

1. [`01_schema.sql`](../../app/api/db/DDL/01_schema.sql) creates the
   `trail_metrics` schema.
2. [`02_types.sql`](../../app/api/db/DDL/02_types.sql) creates the enum types.
3. [`03_tables.sql`](../../app/api/db/DDL/03_tables.sql) creates the activity,
   goal, and sync-state tables and query indexes.
4. [`04_constraints.sql`](../../app/api/db/DDL/04_constraints.sql) adds
   primary keys, uniqueness, and validation constraints.

These are manually applied DDL scripts, not an automated migration runner.
For an existing database, apply `05_hrv.sql` if HRV has not been added yet,
then apply `06_hrv_summary_metrics.sql`. For a new database, apply all six
files in order.

## Application model and mapping

The Garmin API response types are kept in `garminModel.ts`. They represent the
provider's activity summaries, including provider-specific activity fields.
`activities/activityModel.ts` defines the application `ActivityRecord` and HRV
entry models. Garmin's `hrvSummaries` response is normalized to one entry per
calendar date and stored in `trail_metrics.hrv`. Separate per-interval readings
and local sleep metadata are not part of this response. The table stores
`weekly_avg` and `last_night_avg` as numeric columns, with the full summary
retained in `hrv_summary`.

`garminActivityMapper.ts` converts a Garmin summary into an `ActivityRecord`.
It normalizes known `activityType.typeKey` values to the app's category enum,
maps Garmin GMT start times to UTC `Date` values, and retains the original
summary as `rawPayload`. The stored `durationSeconds` comes from Garmin's
`duration`; `elapsedDuration` and `movingDuration` remain available in the raw
payload. Unknown Garmin type keys map to `other` without discarding the source
key or payload.
