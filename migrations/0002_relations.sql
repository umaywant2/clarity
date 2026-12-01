-- NIMMS / D1
-- Migration 0002: canonical relation persistence.
--
-- This schema stores explicit directed relation records and their
-- repository metadata.
--
-- It preserves:
--
--   - stable relation identity;
--   - explicit relation lifecycle status;
--   - explicit relation kind;
--   - explicit source and target references;
--   - directionality;
--   - symmetry and transitivity declarations;
--   - optional inverse-kind declaration;
--   - bounded confidence metadata;
--   - portable JSON qualifiers;
--   - explicit validity intervals;
--   - tags, evidence, assumptions, unknowns, and conflicts;
--   - reasoning attribution;
--   - optimistic-concurrency versions;
--   - creation, update, and storage timestamps;
--   - bounded structural-query support.
--
-- It does NOT establish that a relation is true, verified, causal,
-- symmetric in storage, transitively closed, authorized, or externally
-- valid.
--
-- Core invariants:
--
--   relation recorded       != relation proven
--   source to target        != target to source
--   connected               != equivalent
--   earlier                 != causal
--   association             != causation
--   dependency              != cause
--   same endpoints          != same relation
--   inverse named           != inverse materialized
--   symmetric declared      != symmetric copy stored
--   transitive declared     != transitive closure stored
--   confidence recorded     != probability established
--   stored                  != verified
--   deleted                 != securely destroyed
--   indexed                 != semantically ranked


CREATE TABLE relations (
  relation_id TEXT NOT NULL,

  record_type TEXT NOT NULL
    DEFAULT 'nimms-relation-record'
    CHECK (
      record_type = 'nimms-relation-record'
    ),

  relation_status TEXT NOT NULL
    DEFAULT 'active'
    CHECK (
      relation_status IN (
        'active',
        'inactive',
        'retired',
        'historical'
      )
    ),

  relation_kind TEXT NOT NULL
    CHECK (
      relation_kind IN (
        'associated-with',
        'depends-on',
        'supports',
        'conflicts-with',
        'derived-from',
        'references',
        'contains',
        'contained-by',
        'precedes',
        'follows',
        'causal-claim',
        'equivalence-claim',
        'identity-claim',
        'custom',
        'unknown'
      )
    ),

  custom_kind TEXT,

  source_id TEXT NOT NULL,

  source_kind TEXT NOT NULL
    CHECK (
      source_kind IN (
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

  source_custom_kind TEXT,

  source_label TEXT,

  target_id TEXT NOT NULL,

  target_kind TEXT NOT NULL
    CHECK (
      target_kind IN (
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

  target_custom_kind TEXT,

  target_label TEXT,

  relation_name TEXT NOT NULL,

  description TEXT NOT NULL,

  rationale TEXT NOT NULL,

  symmetric INTEGER NOT NULL
    DEFAULT 0
    CHECK (
      symmetric IN (
        0,
        1
      )
    ),

  transitive INTEGER NOT NULL
    DEFAULT 0
    CHECK (
      transitive IN (
        0,
        1
      )
    ),

  inverse_kind TEXT,

  confidence REAL
    CHECK (
      confidence IS NULL
      OR (
        confidence >= 0.0
        AND confidence <= 1.0
      )
    ),

  qualifiers TEXT NOT NULL
    DEFAULT '[]'
    CHECK (
      json_valid(
        qualifiers
      )
      AND json_type(
        qualifiers
      ) = 'array'
    ),

  valid_from TEXT,

  valid_until TEXT,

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
    relation_id
  ),

  CHECK (
    length(
      trim(
        relation_id
      )
    ) > 0
  ),

  CHECK (
    length(
      trim(
        source_id
      )
    ) > 0
  ),

  CHECK (
    length(
      trim(
        target_id
      )
    ) > 0
  ),

  CHECK (
    length(
      trim(
        relation_name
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
   * Custom relation kinds must remain explicit.
   */
  CHECK (
    (
      relation_kind = 'custom'
      AND custom_kind IS NOT NULL
      AND length(
        trim(
          custom_kind
        )
      ) > 0
    )
    OR (
      relation_kind <> 'custom'
      AND custom_kind IS NULL
    )
  ),

  /*
   * Unknown relations must carry an explicit unknown.
   *
   * The canonical TypeScript boundary requires unknowns to be non-empty
   * when relation_kind is unknown. json_array_length preserves that
   * invariant at the storage boundary.
   */
  CHECK (
    relation_kind <> 'unknown'
    OR json_array_length(
      unknowns
    ) > 0
  ),

  /*
   * Custom endpoint kinds must remain explicit.
   */
  CHECK (
    (
      source_kind = 'custom'
      AND source_custom_kind IS NOT NULL
      AND length(
        trim(
          source_custom_kind
        )
      ) > 0
    )
    OR (
      source_kind <> 'custom'
      AND source_custom_kind IS NULL
    )
  ),

  CHECK (
    (
      target_kind = 'custom'
      AND target_custom_kind IS NOT NULL
      AND length(
        trim(
          target_custom_kind
        )
      ) > 0
    )
    OR (
      target_kind <> 'custom'
      AND target_custom_kind IS NULL
    )
  ),

  /*
   * Canonical relation records reject direct self-relations when both
   * endpoint identity and endpoint kind are equal.
   *
   * This does not claim that differently typed references sharing the
   * same opaque ID represent different real-world entities.
   */
  CHECK (
    source_id <> target_id
    OR source_kind <> target_kind
  ),

  /*
   * Optional inverse relation name must not be empty when present.
   */
  CHECK (
    inverse_kind IS NULL
    OR length(
      trim(
        inverse_kind
      )
    ) > 0
  ),

  /*
   * Validity is modeled as the half-open interval:
   *
   *   [valid_from, valid_until)
   *
   * When both bounds exist, valid_until must follow valid_from.
   */
  CHECK (
    valid_from IS NULL
    OR valid_until IS NULL
    OR valid_until > valid_from
  ),

  CHECK (
    updated_at >= created_at
  )
) STRICT;


/*
 * Identity and optimistic-concurrency lookup.
 *
 * The primary key already supports relation_id lookup. This index
 * supports adapters that inspect the current repository version while
 * replacing or deleting a relation.
 */
CREATE INDEX relations_id_version
ON relations (
  relation_id,
  repository_version
);


/*
 * Directed outgoing relation queries.
 *
 * Supports:
 *
 *   endpointId + outgoing
 *   sourceIds
 *   source entity traversal
 */
CREATE INDEX relations_source_created
ON relations (
  source_id,
  created_at,
  relation_id
);


/*
 * Directed incoming relation queries.
 *
 * Supports:
 *
 *   endpointId + incoming
 *   targetIds
 *   target entity traversal
 */
CREATE INDEX relations_target_created
ON relations (
  target_id,
  created_at,
  relation_id
);


/*
 * Source and relation-kind filtering.
 */
CREATE INDEX relations_source_kind_created
ON relations (
  source_id,
  relation_kind,
  created_at,
  relation_id
);


/*
 * Target and relation-kind filtering.
 */
CREATE INDEX relations_target_kind_created
ON relations (
  target_id,
  relation_kind,
  created_at,
  relation_id
);


/*
 * Relation-kind and lifecycle filtering.
 */
CREATE INDEX relations_kind_status_created
ON relations (
  relation_kind,
  relation_status,
  created_at,
  relation_id
);


/*
 * Lifecycle-status queries.
 */
CREATE INDEX relations_status_created
ON relations (
  relation_status,
  created_at,
  relation_id
);


/*
 * Source entity-kind filtering.
 */
CREATE INDEX relations_source_entity_kind
ON relations (
  source_kind,
  source_id,
  relation_id
);


/*
 * Target entity-kind filtering.
 */
CREATE INDEX relations_target_entity_kind
ON relations (
  target_kind,
  target_id,
  relation_id
);


/*
 * Repository creation ordering.
 */
CREATE INDEX relations_created
ON relations (
  created_at,
  relation_id
);


/*
 * Repository update ordering.
 */
CREATE INDEX relations_updated
ON relations (
  updated_at,
  relation_id
);


/*
 * Valid-from ordering and activeAt filtering.
 *
 * Rows without a valid_from value remain valid candidates under the
 * canonical query semantics, so adapters must still account for NULL
 * explicitly when applying an activeAt filter.
 */
CREATE INDEX relations_valid_from
ON relations (
  valid_from,
  relation_id
);


/*
 * Valid-until filtering.
 *
 * valid_until is exclusive according to the canonical repository
 * contract.
 */
CREATE INDEX relations_valid_until
ON relations (
  valid_until,
  relation_id
);


/*
 * Combined validity-window inspection.
 */
CREATE INDEX relations_validity_window
ON relations (
  valid_from,
  valid_until,
  relation_id
);


/*
 * Storage-time inspection.
 *
 * stored_at remains distinct from relation validity and from the
 * canonical created_at / updated_at lifecycle.
 */
CREATE INDEX relations_stored
ON relations (
  stored_at,
  relation_id
);
