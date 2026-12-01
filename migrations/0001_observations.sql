-- NIMMS / D1
-- Migration 0001: canonical observation persistence.
--
-- This schema stores explicit observation records and their repository
-- metadata.
--
-- It preserves:
--
--   - stable observation identity;
--   - explicit observation kind;
--   - subject and source provenance;
--   - portable JSON observation values;
--   - evidence, assumptions, unknowns, and conflicts;
--   - reasoning attribution;
--   - optimistic-concurrency versions;
--   - observation, creation, update, and storage timestamps;
--   - bounded query support.
--
-- It does NOT establish that an observation is true, verified, trusted,
-- authorized, current, complete, or semantically equivalent to another
-- observation.
--
-- Core invariants:
--
--   observed            != true
--   stored              != verified
--   source identified   != source trusted
--   newer observation   != more accurate
--   repository version  != observation time
--   deletion            != secure destruction
--   indexed             != semantically ranked


CREATE TABLE observations (
  observation_id TEXT NOT NULL,

  record_type TEXT NOT NULL
    DEFAULT 'nimms-observation-record'
    CHECK (
      record_type = 'nimms-observation-record'
    ),

  observation_kind TEXT NOT NULL
    CHECK (
      observation_kind IN (
        'measurement',
        'statement',
        'event',
        'state',
        'presence',
        'absence',
        'classification',
        'reference',
        'external',
        'custom'
      )
    ),

  custom_kind TEXT,

  subject_id TEXT NOT NULL,

  subject_kind TEXT NOT NULL
    CHECK (
      subject_kind IN (
        'user',
        'person',
        'agent',
        'system',
        'project',
        'artifact',
        'event',
        'concept',
        'external',
        'custom'
      )
    ),

  subject_custom_kind TEXT,

  subject_label TEXT,

  observation_key TEXT NOT NULL,

  observation_value TEXT NOT NULL
    CHECK (
      json_valid(
        observation_value
      )
    ),

  description TEXT NOT NULL,

  source_kind TEXT NOT NULL
    CHECK (
      source_kind IN (
        'user',
        'system',
        'sensor',
        'document',
        'message',
        'service',
        'reasoning',
        'evaluation',
        'external',
        'import',
        'unknown'
      )
    ),

  source_id TEXT,

  source_provider_reference TEXT,

  source_operation_reference TEXT,

  observed_at TEXT NOT NULL,

  tags TEXT NOT NULL
    DEFAULT '[]'
    CHECK (
      json_valid(
        tags
      )
      AND json_type(
        tags
      ) = 'array'
    ),

  evidence_ids TEXT NOT NULL
    DEFAULT '[]'
    CHECK (
      json_valid(
        evidence_ids
      )
      AND json_type(
        evidence_ids
      ) = 'array'
    ),

  assumption_ids TEXT NOT NULL
    DEFAULT '[]'
    CHECK (
      json_valid(
        assumption_ids
      )
      AND json_type(
        assumption_ids
      ) = 'array'
    ),

  unknowns TEXT NOT NULL
    DEFAULT '[]'
    CHECK (
      json_valid(
        unknowns
      )
      AND json_type(
        unknowns
      ) = 'array'
    ),

  conflicts TEXT NOT NULL
    DEFAULT '[]'
    CHECK (
      json_valid(
        conflicts
      )
      AND json_type(
        conflicts
      ) = 'array'
    ),

  attribution_observer_context_id TEXT NOT NULL,

  attribution_operation_id TEXT,

  attribution_context_id TEXT,

  attribution_reasoner_id TEXT,

  attribution_reasoner_version TEXT,

  repository_version TEXT NOT NULL,

  created_at TEXT NOT NULL,

  updated_at TEXT NOT NULL,

  stored_at TEXT NOT NULL,

  PRIMARY KEY (
    observation_id
  ),

  CHECK (
    length(
      trim(
        observation_id
      )
    ) > 0
  ),

  CHECK (
    length(
      trim(
        subject_id
      )
    ) > 0
  ),

  CHECK (
    length(
      trim(
        observation_key
      )
    ) > 0
  ),

  CHECK (
    length(
      trim(
        description
      )
    ) > 0
  ),

  CHECK (
    length(
      trim(
        attribution_observer_context_id
      )
    ) > 0
  ),

  CHECK (
    length(
      trim(
        repository_version
      )
    ) > 0
  ),

  CHECK (
    (
      observation_kind = 'custom'
      AND custom_kind IS NOT NULL
      AND length(
        trim(
          custom_kind
        )
      ) > 0
    )
    OR (
      observation_kind <> 'custom'
      AND custom_kind IS NULL
    )
  ),

  CHECK (
    (
      subject_kind = 'custom'
      AND subject_custom_kind IS NOT NULL
      AND length(
        trim(
          subject_custom_kind
        )
      ) > 0
    )
    OR (
      subject_kind <> 'custom'
      AND subject_custom_kind IS NULL
    )
  ),

  CHECK (
    updated_at >= created_at
  )
) STRICT;


/*
 * Identity and optimistic-concurrency lookup.
 *
 * The primary key already supports observation_id lookup. This index
 * supports adapters that read the current repository version while
 * replacing or deleting a record.
 */
CREATE INDEX observations_id_version
ON observations (
  observation_id,
  repository_version
);


/*
 * Subject-scoped temporal queries.
 */
CREATE INDEX observations_subject_observed
ON observations (
  subject_id,
  observed_at,
  observation_id
);


/*
 * Subject and kind filtering.
 */
CREATE INDEX observations_subject_kind_observed
ON observations (
  subject_id,
  observation_kind,
  observed_at,
  observation_id
);


/*
 * Observation-kind queries.
 */
CREATE INDEX observations_kind_observed
ON observations (
  observation_kind,
  observed_at,
  observation_id
);


/*
 * Observation-key queries.
 */
CREATE INDEX observations_key_observed
ON observations (
  observation_key,
  observed_at,
  observation_id
);


/*
 * Source-kind queries.
 */
CREATE INDEX observations_source_kind_observed
ON observations (
  source_kind,
  observed_at,
  observation_id
);


/*
 * Source-identity lookup.
 *
 * A source ID is provenance metadata, not a trust declaration.
 */
CREATE INDEX observations_source_id
ON observations (
  source_id,
  observed_at,
  observation_id
)
WHERE source_id IS NOT NULL;


/*
 * Repository creation ordering.
 */
CREATE INDEX observations_created
ON observations (
  created_at,
  observation_id
);


/*
 * Repository update ordering.
 */
CREATE INDEX observations_updated
ON observations (
  updated_at,
  observation_id
);


/*
 * Storage-time inspection.
 *
 * stored_at remains distinct from observed_at and updated_at.
 */
CREATE INDEX observations_stored
ON observations (
  stored_at,
  observation_id
);
