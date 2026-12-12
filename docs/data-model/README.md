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
        integer duration_seconds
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
seconds, and `started_at` as a timestamp with time zone. Metrics can be null
when the provider does not supply them. `activity_category` is the app's
normalized category; retain the provider's original type separately in
`source_activity_type`.

## Enums

The schema uses enums for values that the application interprets as
categories:

| Type | Initial values |
| --- | --- |
| `provider_type` | `garmin`, `strava` |
| `activity_category` | `running`, `swimming`, `strength_training`, `cycling`, `hiking`, `walking`, `other` |
| `goal_metric` | `distance_m`, `elevation_gain_m`, `duration_seconds` |
| `goal_period` | `weekly` |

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
resource, such as an opaque API cursor and the last successful sync time. If
the provider has no cursor, sync using an overlapping time window and upsert
activities by their provider identity. Advance sync state only after the
corresponding import succeeds.

Weekly progress should initially be calculated from activities when read.
Persisted weekly summaries can be added later if query volume justifies them.

## DDL files

Apply these files in numeric order to a new database:

1. [`01_schema.sql`](../../app/api/db/DDL/01_schema.sql) creates the
   `trail_metrics` schema.
2. [`02_types.sql`](../../app/api/db/DDL/02_types.sql) creates the enum types.
3. [`03_tables.sql`](../../app/api/db/DDL/03_tables.sql) creates the tables
   and query indexes.
4. [`04_constraints.sql`](../../app/api/db/DDL/04_constraints.sql) adds
   primary keys, uniqueness, and validation constraints.

These are initial setup DDL scripts, not an automated migration runner.
