BEGIN;

ALTER TABLE trail_metrics.activities
    ADD CONSTRAINT activities_pkey PRIMARY KEY (id),
    ADD CONSTRAINT activities_provider_activity_unique
        UNIQUE (provider, provider_activity_id),
    ADD CONSTRAINT activities_distance_nonnegative
        CHECK (distance_m IS NULL OR distance_m >= 0),
    ADD CONSTRAINT activities_duration_nonnegative
        CHECK (duration_seconds IS NULL OR duration_seconds >= 0),
    ADD CONSTRAINT activities_elevation_nonnegative
        CHECK (elevation_gain_m IS NULL OR elevation_gain_m >= 0);

ALTER TABLE trail_metrics.goals
    ADD CONSTRAINT goals_pkey PRIMARY KEY (id),
    ADD CONSTRAINT goals_target_positive
        CHECK (target_value > 0),
    ADD CONSTRAINT goals_effective_from_monday
        CHECK (EXTRACT(ISODOW FROM effective_from) = 1),
    ADD CONSTRAINT goals_effective_to_monday
        CHECK (
            effective_to IS NULL
            OR (
                effective_to > effective_from
                AND EXTRACT(ISODOW FROM effective_to) = 1
            )
        ),
    ADD CONSTRAINT goals_version_unique
        UNIQUE (activity_category, metric, period, effective_from);

ALTER TABLE trail_metrics.sync_state
    ADD CONSTRAINT sync_state_pkey PRIMARY KEY (id),
    ADD CONSTRAINT sync_state_provider_resource_unique
        UNIQUE (provider, resource);

COMMIT;
