BEGIN;

CREATE TYPE trail_metrics.provider_type AS ENUM (
    'garmin',
    'strava'
);

CREATE TYPE trail_metrics.activity_category AS ENUM (
    'running',
    'swimming',
    'strength_training',
    'hiit',
    'cycling',
    'hiking',
    'walking',
    'other'
);

CREATE TYPE trail_metrics.goal_metric AS ENUM (
    'distance_m',
    'elevation_gain_m',
    'duration_seconds'
);

CREATE TYPE trail_metrics.goal_period AS ENUM (
    'weekly',
    'monthly',
    'yearly'
);

COMMIT;