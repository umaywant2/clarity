-- NIMMS / D1
-- Migration 0003: canonical state persistence.
--
-- This schema stores explicit state records and their repository
-- metadata.
--
-- A state record describes one explicitly observed, asserted, derived,
-- imported, or otherwise supplied value for one subject and state key.
--
-- It preserves:
--
--   - stable state identity;
--   - explicit subject identity and kind;
--   - explicit state key;
--   - portable JSON state value;
--   - lifecycle status;
--   - explicit source provenance;
--   - optional validity intervals;
--   - optional bounded confidence metadata;
--   - tags, evidence, assumptions, unknowns, and conflicts;
--   - reasoning attribution;
--   - optimistic-concurrency versions;
--   - creation, update, and storage timestamps;
--   - bounded structural-query support.
--
-- It does NOT establish that a state is true, verified, current,
-- complete, authoritative, causally explained, or mutually exclusive
-- with another state record.
--
-- Core invariants:
--
--   state recorded          != state verified
--   state stored            != state current
--   state value             != objective reality
--   latest row              != most accurate state
--   active status           != currently true
--   validity declared       != validity verified
--   confidence recorded     != probability established
--   source identified       != source trusted
--   same subject/key        != duplicate state
--   conflicting states      != conflict resolved
--   repository version      != state time
--   deleted                 != securely destroyed
--   indexed                 != semantically ranked


CREATE TABLE states (
  state_id TEXT NOT NULL,

  record_type TEXT NOT NULL
    DEFAULT 'nimms-state-record'
    CHECK (
      record_type = 'nimms-state-record'
    ),

  /*
   * Lifecycle status describes repository-level state-record usage.
   *
   * It must not be interpreted as proof that the represented state is
   * currently true.
   */
  state_status TEXT NOT NULL
    DEFAULT 'active'
    CHECK (
      state_status IN (
        'active',
        'inactive',
        'superseded',
        'retired',
        'historical'
      )
    ),

  /*
   * Subject remains an opaque cross-domain reference.
   *
   * No foreign key is declared because a state may describe many entity
   * classes, including entities stored outside this database.
   */
  subject_id TEXT NOT NULL,

  subject_kind TEXT NOT NULL
    CHECK (
      subject_kind IN (
        'observation',
        'relation',
        'state',
        'decision',
        'lineage',
        'memory-entry',
        'reasoning-result',
        'evaluation-result',
        'artifact',
        'person',
        'agent',
        'system',
        'project',
        'event',
        'concept',
        'external',
        'custom',
        'unknown'
      )
    ),

  subject_custom_kind TEXT,

  subject_label TEXT,

  /*
   * Stable state dimension.
   *
   * Examples might include structural identifiers such as availability,
   * lifecycle, coherence, or execution-status, but this migration does
   * not prescribe a global state vocabulary.
   */
  state_key TEXT NOT NULL,

  /*
   * Portable JSON-compatible state value.
   *
   * Scalars, arrays, and objects remain distinguishable because the
   * original JSON representation is preserved.
   */
  state_value TEXT NOT NULL
    CHECK (
      json_valid(
        state_value
      )
    ),

  description TEXT NOT NULL,

  rationale TEXT,

  /*
   * Source provenance.
   *
   * Source identity is metadata only and does not establish trust.
   */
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

  /*
   * Time at which the represented state was observed or asserted.
   *
   * This remains distinct from repository creation and storage time.
   */
  observed_at TEXT NOT NULL,

  /*
   * Optional validity interval:
   *
   *   [valid_from, valid_until)
   *
   * NULL bounds represent unspecified/open boundaries.
   */
  valid_from TEXT,

  valid_until TEXT,

  /*
   * Optional declared confidence.
   *
   * The bounded numeric representation does not convert confidence into
   * a calibrated probability.
   */
  confidence REAL
    CHECK (
      confidence IS NULL
      OR (
        confidence >= 0.0
        AND confidence <= 1.0
      )
    ),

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

  /*
   * Reasoning attribution.
   *
   * observer_context_id is the required anchor. Optional operation,
   * context, reasoner, and reasoner-version identifiers preserve the
   * same attribution structure used by the surrounding persistence
   * migrations.
   */
  attribution_observer_context_id TEXT NOT NULL,

  attribution_operation_id TEXT,

  attribution_context_id TEXT,

  attribution_reasoner_id TEXT,

  attribution_reasoner_version TEXT,

  /*
   * Repository metadata.
   *
   * repository_version exists for optimistic concurrency. It is not a
   * semantic version of the represented state.
   */
  repository_version TEXT NOT NULL,

  created_at TEXT NOT NULL,

  updated_at TEXT NOT NULL,

  stored_at TEXT NOT NULL,

  PRIMARY KEY (
    state_id
  ),

  CHECK (
    length(
      trim(
        state_id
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
        state_key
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
    rationale IS NULL
    OR length(
      trim(
        rationale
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

  /*
   * Custom subject kinds remain explicit.
   */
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

  /*
   * Unknown subjects preserve uncertainty explicitly.
   */
  CHECK (
    subject_kind <> 'unknown'
    OR json_array_length(
      unknowns
    ) > 0
  ),

  /*
   * Unknown sources likewise require an explicit unknown rather than
   * silently collapsing unknown provenance into ordinary provenance.
   */
  CHECK (
    source_kind <> 'unknown'
    OR json_array_length(
      unknowns
    ) > 0
  ),

  /*
   * Validity is modeled as a half-open interval:
   *
   *   [valid_from, valid_until)
   */
  CHECK (
    valid_from IS NULL
    OR valid_until IS NULL
    OR valid_until > valid_from
  ),

  /*
   * Repository update time cannot precede initial repository creation.
   */
  CHECK (
    updated_at >= created_at
  )
) STRICT;


/*
 * Identity and optimistic-concurrency lookup.
 *
 * The primary key already supports state_id lookup. This index supports
 * adapters inspecting the current repository version while replacing or
 * deleting one state record.
 */
CREATE INDEX states_id_version
ON states (
  state_id,
  repository_version
);


/*
 * Subject-scoped state history.
 *
 * Provides deterministic traversal of states associated with one opaque
 * subject identity.
 */
CREATE INDEX states_subject_observed
ON states (
  subject_id,
  observed_at,
  state_id
);


/*
 * Subject + state-key lookup.
 *
 * This is the primary structural index for retrieving the history of one
 * state dimension for one subject.
 */
CREATE INDEX states_subject_key_observed
ON states (
  subject_id,
  state_key,
  observed_at,
  state_id
);


/*
 * Subject + state-key + lifecycle lookup.
 *
 * This supports retrieving active or historical records without implying
 * that lifecycle status establishes truth.
 */
CREATE INDEX states_subject_key_status_observed
ON states (
  subject_id,
  state_key,
  state_status,
  observed_at,
  state_id
);


/*
 * Subject entity-kind filtering.
 */
CREATE INDEX states_subject_kind_observed
ON states (
  subject_kind,
  subject_id,
  observed_at,
  state_id
);


/*
 * State-key queries across subjects.
 */
CREATE INDEX states_key_observed
ON states (
  state_key,
  observed_at,
  state_id
);


/*
 * Lifecycle-status queries.
 */
CREATE INDEX states_status_observed
ON states (
  state_status,
  observed_at,
  state_id
);


/*
 * Source-kind queries.
 */
CREATE INDEX states_source_kind_observed
ON states (
  source_kind,
  observed_at,
  state_id
);


/*
 * Source-identity lookup.
 *
 * A source reference is provenance metadata, not a trust declaration.
 */
CREATE INDEX states_source_id_observed
ON states (
  source_id,
  observed_at,
  state_id
)
WHERE source_id IS NOT NULL;


/*
 * Observation-time ordering.
 *
 * observed_at describes the represented state observation/assertion
 * boundary and remains distinct from created_at and stored_at.
 */
CREATE INDEX states_observed
ON states (
  observed_at,
  state_id
);


/*
 * Valid-from ordering and active-at filtering.
 *
 * Rows without valid_from remain candidates under open-boundary
 * semantics, so concrete adapters must account for NULL explicitly.
 */
CREATE INDEX states_valid_from
ON states (
  valid_from,
  state_id
);


/*
 * Valid-until filtering.
 *
 * valid_until is exclusive under the half-open interval represented by
 * this migration.
 */
CREATE INDEX states_valid_until
ON states (
  valid_until,
  state_id
);


/*
 * Combined validity-window inspection.
 */
CREATE INDEX states_validity_window
ON states (
  valid_from,
  valid_until,
  state_id
);


/*
 * Repository creation ordering.
 */
CREATE INDEX states_created
ON states (
  created_at,
  state_id
);


/*
 * Repository update ordering.
 */
CREATE INDEX states_updated
ON states (
  updated_at,
  state_id
);


/*
 * Storage-time inspection.
 *
 * stored_at records persistence timing only. It remains distinct from
 * observed_at, validity, and the repository lifecycle timestamps.
 */
CREATE INDEX states_stored
ON states (
  stored_at,
  state_id
);
