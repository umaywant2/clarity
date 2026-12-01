-- NIMMS / D1
-- Migration 0005: canonical lineage persistence.
--
-- This schema stores explicit lineage records describing declared
-- derivation, transformation, provenance, or historical connections
-- between opaque entities.
--
-- It preserves:
--
--   - stable lineage identity;
--   - explicit source and target references;
--   - explicit lineage kind;
--   - directionality;
--   - transformation metadata;
--   - optional sequence metadata;
--   - optional source and target versions;
--   - explicit provenance source;
--   - observation and transformation timestamps;
--   - tags, evidence, assumptions, unknowns, and conflicts;
--   - reasoning attribution;
--   - optimistic-concurrency versions;
--   - creation, update, and storage timestamps;
--   - bounded structural-query support.
--
-- It does NOT establish that:
--
--   - a lineage claim is true;
--   - source content caused target content;
--   - source and target are semantically equivalent;
--   - a transformation was complete or lossless;
--   - a referenced entity exists;
--   - a source is trusted;
--   - sequence implies causation;
--   - a newer version is better;
--   - lineage is complete;
--   - missing lineage proves independent origin.
--
-- Core invariants:
--
--   lineage recorded        != lineage verified
--   source -> target        != source caused target
--   derived-from declared   != derivation independently proven
--   transformed-from        != semantic equivalence
--   copied-from             != unchanged copy
--   version linked          != version compatible
--   earlier                 != causal
--   sequence number         != causal order
--   source identified       != source trusted
--   evidence referenced     != evidence verified
--   lineage absent          != independent origin
--   stored                  != authoritative
--   indexed                 != semantically ranked


CREATE TABLE lineage (
  lineage_id TEXT NOT NULL,

  record_type TEXT NOT NULL
    DEFAULT 'nimms-lineage-record'
    CHECK (
      record_type = 'nimms-lineage-record'
    ),

  /*
   * Repository lifecycle for this lineage assertion.
   *
   * Active means the record is currently active in the repository. It
   * does not mean the represented lineage has been verified.
   */
  lineage_status TEXT NOT NULL
    DEFAULT 'active'
    CHECK (
      lineage_status IN (
        'active',
        'inactive',
        'superseded',
        'retired',
        'historical',
        'unknown'
      )
    ),

  /*
   * Lineage kind is intentionally open.
   *
   * No closed semantic vocabulary is enforced in migration 0005 because
   * the canonical TypeScript lineage contract has not yet established
   * one.
   *
   * Suggested structural values may include:
   *
   *   derived-from
   *   transformed-from
   *   copied-from
   *   imported-from
   *   generated-from
   *   summarized-from
   *   revised-from
   *   supersedes
   *
   * These remain application vocabulary rather than SQL truth.
   */
  lineage_kind TEXT NOT NULL,

  /*
   * Explicit source endpoint.
   *
   * Entity classes remain open because lineage may connect artifacts
   * across persistence domains or external systems.
   */
  source_id TEXT NOT NULL,

  source_kind TEXT NOT NULL,

  source_version TEXT,

  source_label TEXT,

  /*
   * Explicit target endpoint.
   */
  target_id TEXT NOT NULL,

  target_kind TEXT NOT NULL,

  target_version TEXT,

  target_label TEXT,

  /*
   * Human-readable description of the declared lineage relationship.
   */
  description TEXT NOT NULL,

  /*
   * Optional rationale explaining why this lineage relationship was
   * recorded.
   */
  rationale TEXT,

  /*
   * Optional structural transformation identifier.
   *
   * This describes a declared transformation. It does not prove that the
   * transformation occurred or that it preserved semantics.
   */
  transformation TEXT,

  /*
   * Portable transformation parameters or metadata.
   *
   * The canonical application layer remains responsible for validating
   * deeper transformation-specific semantics.
   */
  transformation_metadata TEXT NOT NULL
    DEFAULT '{}'
    CHECK (
      json_valid(
        transformation_metadata
      )
      AND json_type(
        transformation_metadata
      ) = 'object'
    ),

  /*
   * Optional sequence number.
   *
   * Sequence describes declared structural ordering inside a lineage
   * stream or derivation sequence. It is not causal proof.
   */
  sequence_number INTEGER
    CHECK (
      sequence_number IS NULL
      OR sequence_number >= 0
    ),

  /*
   * Explicit provenance source for the lineage assertion itself.
   *
   * This is distinct from source_id, which identifies the source endpoint
   * of the lineage relationship.
   */
  provenance_kind TEXT NOT NULL
    CHECK (
      provenance_kind IN (
        'user',
        'system',
        'document',
        'message',
        'service',
        'repository',
        'reasoning',
        'evaluation',
        'model',
        'import',
        'external',
        'custom',
        'unknown'
      )
    ),

  provenance_custom_kind TEXT,

  provenance_id TEXT,

  provenance_provider_reference TEXT,

  provenance_operation_reference TEXT,

  /*
   * Time at which this lineage relationship was observed or asserted.
   */
  observed_at TEXT NOT NULL,

  /*
   * Optional time at which the declared transformation occurred.
   *
   * Absence means the transformation time is not represented by this
   * record.
   */
  transformed_at TEXT,

  /*
   * Optional declared validity interval for the lineage assertion:
   *
   *   [valid_from, valid_until)
   *
   * NULL boundaries remain open/unspecified.
   */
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

  /*
   * Direct references to additional lineage records.
   *
   * These remain opaque references rather than foreign keys because
   * lineage graphs can be imported, partial, distributed, or assembled
   * across storage boundaries.
   */
  parent_lineage_ids TEXT NOT NULL
    DEFAULT '[]'
    CHECK (
      json_valid(
        parent_lineage_ids
      )
      AND json_type(
        parent_lineage_ids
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
   */
  attribution_observer_context_id TEXT NOT NULL,

  attribution_operation_id TEXT,

  attribution_context_id TEXT,

  attribution_reasoner_id TEXT,

  attribution_reasoner_version TEXT,

  /*
   * Repository metadata.
   *
   * repository_version supports optimistic concurrency. It is not a
   * source version, target version, transformation version, or statement
   * about semantic evolution.
   */
  repository_version TEXT NOT NULL,

  created_at TEXT NOT NULL,

  updated_at TEXT NOT NULL,

  stored_at TEXT NOT NULL,

  PRIMARY KEY (
    lineage_id
  ),

  CHECK (
    length(
      trim(
        lineage_id
      )
    ) > 0
  ),

  CHECK (
    length(
      trim(
        lineage_kind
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
        source_kind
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
        target_kind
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
    transformation IS NULL
    OR length(
      trim(
        transformation
      )
    ) > 0
  ),

  CHECK (
    source_version IS NULL
    OR length(
      trim(
        source_version
      )
    ) > 0
  ),

  CHECK (
    target_version IS NULL
    OR length(
      trim(
        target_version
      )
    ) > 0
  ),

  CHECK (
    provenance_id IS NULL
    OR length(
      trim(
        provenance_id
      )
    ) > 0
  ),

  CHECK (
    provenance_provider_reference IS NULL
    OR length(
      trim(
        provenance_provider_reference
      )
    ) > 0
  ),

  CHECK (
    provenance_operation_reference IS NULL
    OR length(
      trim(
        provenance_operation_reference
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
   * Custom provenance kinds remain explicit.
   */
  CHECK (
    (
      provenance_kind = 'custom'
      AND provenance_custom_kind IS NOT NULL
      AND length(
        trim(
          provenance_custom_kind
        )
      ) > 0
    )
    OR (
      provenance_kind <> 'custom'
      AND provenance_custom_kind IS NULL
    )
  ),

  /*
   * Unknown lifecycle or provenance classifications must preserve
   * uncertainty explicitly.
   */
  CHECK (
    (
      lineage_status <> 'unknown'
      AND provenance_kind <> 'unknown'
    )
    OR json_array_length(
      unknowns
    ) > 0
  ),

  /*
   * A lineage row must connect structurally distinct endpoint references.
   *
   * Identical opaque IDs may still be used when their entity kinds differ.
   */
  CHECK (
    source_id <> target_id
    OR source_kind <> target_kind
  ),

  /*
   * Declared validity is represented as a half-open interval:
   *
   *   [valid_from, valid_until)
   */
  CHECK (
    valid_from IS NULL
    OR valid_until IS NULL
    OR valid_until > valid_from
  ),

  /*
   * Repository update time cannot precede repository creation.
   */
  CHECK (
    updated_at >= created_at
  )
) STRICT;


/*
 * Identity and optimistic-concurrency lookup.
 *
 * The primary key supplies direct lineage_id lookup. This composite index
 * supports adapters that inspect repository_version before replacement or
 * deletion.
 */
CREATE INDEX lineage_id_version
ON lineage (
  lineage_id,
  repository_version
);


/*
 * Outgoing lineage traversal.
 *
 * Answers structural questions such as:
 *
 *   what records declare this entity as their source?
 *
 * It does not establish that those derivations are correct.
 */
CREATE INDEX lineage_source_observed
ON lineage (
  source_id,
  observed_at,
  lineage_id
);


/*
 * Incoming lineage traversal.
 *
 * Answers structural questions such as:
 *
 *   what recorded sources lead into this target?
 */
CREATE INDEX lineage_target_observed
ON lineage (
  target_id,
  observed_at,
  lineage_id
);


/*
 * Source entity-kind traversal.
 */
CREATE INDEX lineage_source_kind_observed
ON lineage (
  source_kind,
  source_id,
  observed_at,
  lineage_id
);


/*
 * Target entity-kind traversal.
 */
CREATE INDEX lineage_target_kind_observed
ON lineage (
  target_kind,
  target_id,
  observed_at,
  lineage_id
);


/*
 * Lineage-kind filtering.
 */
CREATE INDEX lineage_kind_observed
ON lineage (
  lineage_kind,
  observed_at,
  lineage_id
);


/*
 * Source + lineage-kind filtering.
 */
CREATE INDEX lineage_source_relation_kind
ON lineage (
  source_id,
  lineage_kind,
  observed_at,
  lineage_id
);


/*
 * Target + lineage-kind filtering.
 */
CREATE INDEX lineage_target_relation_kind
ON lineage (
  target_id,
  lineage_kind,
  observed_at,
  lineage_id
);


/*
 * Repository lifecycle queries.
 */
CREATE INDEX lineage_status_observed
ON lineage (
  lineage_status,
  observed_at,
  lineage_id
);


/*
 * Provenance-kind filtering.
 *
 * Provenance identifies the recorded origin of the lineage assertion. It
 * does not establish source trustworthiness.
 */
CREATE INDEX lineage_provenance_kind
ON lineage (
  provenance_kind,
  observed_at,
  lineage_id
);


/*
 * Provenance-identity lookup.
 */
CREATE INDEX lineage_provenance_id
ON lineage (
  provenance_id,
  observed_at,
  lineage_id
)
WHERE provenance_id IS NOT NULL;


/*
 * Sequence inspection.
 *
 * Sequence numbers are structural ordering metadata only.
 */
CREATE INDEX lineage_sequence
ON lineage (
  sequence_number,
  lineage_id
)
WHERE sequence_number IS NOT NULL;


/*
 * Source-version lineage traversal.
 */
CREATE INDEX lineage_source_version
ON lineage (
  source_id,
  source_version,
  lineage_id
)
WHERE source_version IS NOT NULL;


/*
 * Target-version lineage traversal.
 */
CREATE INDEX lineage_target_version
ON lineage (
  target_id,
  target_version,
  lineage_id
)
WHERE target_version IS NOT NULL;


/*
 * Observation-time ordering.
 */
CREATE INDEX lineage_observed
ON lineage (
  observed_at,
  lineage_id
);


/*
 * Transformation-time ordering.
 *
 * transformed_at describes the declared transformation time, not
 * repository creation or storage time.
 */
CREATE INDEX lineage_transformed
ON lineage (
  transformed_at,
  lineage_id
)
WHERE transformed_at IS NOT NULL;


/*
 * Declared validity-start inspection.
 *
 * Concrete adapters must account for NULL as an open boundary.
 */
CREATE INDEX lineage_valid_from
ON lineage (
  valid_from,
  lineage_id
);


/*
 * Declared validity-end inspection.
 */
CREATE INDEX lineage_valid_until
ON lineage (
  valid_until,
  lineage_id
);


/*
 * Combined validity interval.
 */
CREATE INDEX lineage_validity_window
ON lineage (
  valid_from,
  valid_until,
  lineage_id
);


/*
 * Repository creation ordering.
 */
CREATE INDEX lineage_created
ON lineage (
  created_at,
  lineage_id
);


/*
 * Repository update ordering.
 */
CREATE INDEX lineage_updated
ON lineage (
  updated_at,
  lineage_id
);


/*
 * Storage-time inspection.
 *
 * stored_at remains distinct from observation, transformation, validity,
 * and repository lifecycle time.
 */
CREATE INDEX lineage_stored
ON lineage (
  stored_at,
  lineage_id
);
