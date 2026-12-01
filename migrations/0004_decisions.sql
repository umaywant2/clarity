-- NIMMS / D1
-- Migration 0004: canonical decision persistence.
--
-- This schema stores explicit attributed decision records and their
-- repository metadata.
--
-- It preserves:
--
--   - stable decision identity;
--   - explicit lifecycle status and decision kind;
--   - explicit subject and attributed authority;
--   - explicit interpretation scope;
--   - considered options;
--   - selected option identity;
--   - rationale and constraints;
--   - predecessor and supersession references;
--   - observation and state references;
--   - declared effective intervals;
--   - tags, evidence, assumptions, unknowns, and conflicts;
--   - reasoning attribution;
--   - optimistic-concurrency versions;
--   - decision, creation, update, and storage timestamps;
--   - bounded structural-query support.
--
-- It does NOT:
--
--   - choose an option;
--   - recommend an option;
--   - execute a selected option;
--   - verify decision authority;
--   - infer consent;
--   - establish that a decision was correct;
--   - establish that its rationale was sufficient;
--   - resolve conflicting decisions;
--   - infer that a newer decision supersedes an older one;
--   - validate referenced observations, states, or constraints;
--   - establish that an implemented status proves implementation;
--   - guarantee durable replication;
--   - guarantee secure deletion.
--
-- Core invariants:
--
--   decision recorded       != decision justified
--   option selected         != action executed
--   authority recorded      != authority verified
--   rationale supplied      != rationale sufficient
--   considered option       != endorsed option
--   selected option         != optimal option
--   accepted                != authorized externally
--   implemented             != effect independently confirmed
--   newer decision          != better decision
--   replacement             != supersession
--   supersession reference  != causal proof
--   stored                  != approved
--   deleted                 != securely destroyed


CREATE TABLE decisions (
  decision_id TEXT NOT NULL,

  record_type TEXT NOT NULL
    DEFAULT 'nimms-decision-record'
    CHECK (
      record_type = 'nimms-decision-record'
    ),

  decision_status TEXT NOT NULL
    DEFAULT 'proposed'
    CHECK (
      decision_status IN (
        'proposed',
        'pending',
        'accepted',
        'rejected',
        'deferred',
        'implemented',
        'superseded',
        'withdrawn',
        'historical',
        'unknown'
      )
    ),

  decision_kind TEXT NOT NULL
    CHECK (
      decision_kind IN (
        'selection',
        'approval',
        'rejection',
        'authorization',
        'prioritization',
        'configuration',
        'policy',
        'routing',
        'scheduling',
        'escalation',
        'custom',
        'unknown'
      )
    ),

  custom_kind TEXT,

  /*
   * Explicit subject of the decision.
   *
   * This remains an opaque reference. No foreign key is declared because
   * decision subjects span multiple domains and may exist outside this
   * database.
   */
  subject_id TEXT NOT NULL,

  subject_kind TEXT NOT NULL
    CHECK (
      subject_kind IN (
        'user',
        'person',
        'agent',
        'system',
        'service',
        'project',
        'artifact',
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
   * Explicit attributed authority.
   *
   * Recording this identity does not establish that the authority was
   * valid, authenticated, informed, consenting, or permitted.
   */
  authority_id TEXT NOT NULL,

  authority_kind TEXT NOT NULL
    CHECK (
      authority_kind IN (
        'user',
        'person',
        'agent',
        'system',
        'organization',
        'policy',
        'process',
        'external',
        'custom',
        'unknown'
      )
    ),

  authority_custom_kind TEXT,

  authority_label TEXT,

  authority_reference TEXT,

  authority_unknowns TEXT NOT NULL
    DEFAULT '[]'
    CHECK (
      json_valid(
        authority_unknowns
      )
      AND json_type(
        authority_unknowns
      ) = 'array'
    ),

  /*
   * Explicit namespace or boundary in which the decision is interpreted.
   *
   * This is a decision scope, not an authorization scope.
   */
  decision_scope TEXT NOT NULL,

  title TEXT NOT NULL,

  description TEXT NOT NULL,

  rationale TEXT NOT NULL,

  /*
   * Decision options remain one immutable JSON array because the
   * canonical repository treats them as components of the decision
   * record rather than independently persisted repository entities.
   *
   * Every option contains:
   *
   *   id
   *   label
   *   description
   *   value
   *   advantages
   *   disadvantages
   *   constraintIds
   *   evidenceIds
   *   assumptionIds
   *   unknowns
   *   conflicts
   *
   * The canonical TypeScript boundary performs deeper per-option
   * structural validation.
   */
  options TEXT NOT NULL
    CHECK (
      json_valid(
        options
      )
      AND json_type(
        options
      ) = 'array'
      AND json_array_length(
        options
      ) > 0
    ),

  /*
   * Selected option identity.
   *
   * The application boundary verifies that this identifier belongs to
   * one of the declared options. SQL additionally preserves the rule that
   * accepted and implemented decisions require a selection.
   */
  selected_option_id TEXT,

  predecessor_decision_ids TEXT NOT NULL
    DEFAULT '[]'
    CHECK (
      json_valid(
        predecessor_decision_ids
      )
      AND json_type(
        predecessor_decision_ids
      ) = 'array'
    ),

  supersedes_decision_ids TEXT NOT NULL
    DEFAULT '[]'
    CHECK (
      json_valid(
        supersedes_decision_ids
      )
      AND json_type(
        supersedes_decision_ids
      ) = 'array'
    ),

  observation_ids TEXT NOT NULL
    DEFAULT '[]'
    CHECK (
      json_valid(
        observation_ids
      )
      AND json_type(
        observation_ids
      ) = 'array'
    ),

  state_ids TEXT NOT NULL
    DEFAULT '[]'
    CHECK (
      json_valid(
        state_ids
      )
      AND json_type(
        state_ids
      ) = 'array'
    ),

  constraint_ids TEXT NOT NULL
    DEFAULT '[]'
    CHECK (
      json_valid(
        constraint_ids
      )
      AND json_type(
        constraint_ids
      ) = 'array'
    ),

  /*
   * Time the decision is attributed as having been made.
   */
  decided_at TEXT NOT NULL,

  /*
   * Optional declared effective interval:
   *
   *   [effective_from, effective_until)
   *
   * effective_until is exclusive.
   *
   * Unlike state validity, the canonical decision contract requires an
   * effective_from whenever effective_until is present.
   */
  effective_from TEXT,

  effective_until TEXT,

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
   */
  attribution_observer_context_id TEXT NOT NULL,

  attribution_operation_id TEXT,

  attribution_context_id TEXT,

  attribution_reasoner_id TEXT,

  attribution_reasoner_version TEXT,

  /*
   * Repository metadata.
   *
   * repository_version exists for optimistic concurrency. It is not the
   * version of the policy, authority, rationale, or selected option.
   */
  repository_version TEXT NOT NULL,

  created_at TEXT NOT NULL,

  updated_at TEXT NOT NULL,

  stored_at TEXT NOT NULL,

  PRIMARY KEY (
    decision_id
  ),

  CHECK (
    length(
      trim(
        decision_id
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
        authority_id
      )
    ) > 0
  ),

  CHECK (
    length(
      trim(
        decision_scope
      )
    ) > 0
  ),

  CHECK (
    length(
      trim(
        title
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
    selected_option_id IS NULL
    OR length(
      trim(
        selected_option_id
      )
    ) > 0
  ),

  CHECK (
    authority_reference IS NULL
    OR length(
      trim(
        authority_reference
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
   * Custom decision kinds remain explicit.
   */
  CHECK (
    (
      decision_kind = 'custom'
      AND custom_kind IS NOT NULL
      AND length(
        trim(
          custom_kind
        )
      ) > 0
    )
    OR (
      decision_kind <> 'custom'
      AND custom_kind IS NULL
    )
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
   * Custom authority kinds remain explicit.
   */
  CHECK (
    (
      authority_kind = 'custom'
      AND authority_custom_kind IS NOT NULL
      AND length(
        trim(
          authority_custom_kind
        )
      ) > 0
    )
    OR (
      authority_kind <> 'custom'
      AND authority_custom_kind IS NULL
    )
  ),

  /*
   * Unknown authority requires explicit uncertainty on the authority
   * itself, matching the canonical DecisionAuthority contract.
   */
  CHECK (
    authority_kind <> 'unknown'
    OR json_array_length(
      authority_unknowns
    ) > 0
  ),

  /*
   * Unknown decision kind or lifecycle status requires an explicit
   * decision-level unknown.
   */
  CHECK (
    (
      decision_kind <> 'unknown'
      AND decision_status <> 'unknown'
    )
    OR json_array_length(
      unknowns
    ) > 0
  ),

  /*
   * Accepted and implemented decisions require one selected option.
   *
   * Membership of selected_option_id in the options array remains a
   * canonical repository validation responsibility.
   */
  CHECK (
    decision_status NOT IN (
      'accepted',
      'implemented'
    )
    OR selected_option_id IS NOT NULL
  ),

  /*
   * effective_until cannot exist without effective_from.
   */
  CHECK (
    effective_until IS NULL
    OR effective_from IS NOT NULL
  ),

  /*
   * Declared effective interval is half-open:
   *
   *   [effective_from, effective_until)
   */
  CHECK (
    effective_until IS NULL
    OR effective_until > effective_from
  ),

  /*
   * Repository update time cannot precede initial creation.
   */
  CHECK (
    updated_at >= created_at
  )
) STRICT;


/*
 * Identity and optimistic-concurrency lookup.
 */
CREATE INDEX decisions_id_version
ON decisions (
  decision_id,
  repository_version
);


/*
 * Subject-scoped decision history.
 */
CREATE INDEX decisions_subject_decided
ON decisions (
  subject_id,
  decided_at,
  decision_id
);


/*
 * Subject-kind filtering.
 */
CREATE INDEX decisions_subject_kind_decided
ON decisions (
  subject_kind,
  subject_id,
  decided_at,
  decision_id
);


/*
 * Authority-scoped history.
 *
 * Authority identity is attribution metadata, not proof of authority.
 */
CREATE INDEX decisions_authority_decided
ON decisions (
  authority_id,
  decided_at,
  decision_id
);


/*
 * Authority-kind filtering.
 */
CREATE INDEX decisions_authority_kind_decided
ON decisions (
  authority_kind,
  authority_id,
  decided_at,
  decision_id
);


/*
 * Decision-scope queries.
 */
CREATE INDEX decisions_scope_decided
ON decisions (
  decision_scope,
  decided_at,
  decision_id
);


/*
 * Decision-kind filtering.
 */
CREATE INDEX decisions_kind_decided
ON decisions (
  decision_kind,
  decided_at,
  decision_id
);


/*
 * Lifecycle-status filtering.
 */
CREATE INDEX decisions_status_decided
ON decisions (
  decision_status,
  decided_at,
  decision_id
);


/*
 * Common combined kind/status queries.
 */
CREATE INDEX decisions_kind_status_decided
ON decisions (
  decision_kind,
  decision_status,
  decided_at,
  decision_id
);


/*
 * Selected-option lookup.
 *
 * This supports the canonical selectedOptionId query without implying
 * that the selected option was correct, optimal, or executed.
 */
CREATE INDEX decisions_selected_option
ON decisions (
  selected_option_id,
  decided_at,
  decision_id
)
WHERE selected_option_id IS NOT NULL;


/*
 * Decision-time ordering and bounded decidedFrom / decidedUntil queries.
 */
CREATE INDEX decisions_decided
ON decisions (
  decided_at,
  decision_id
);


/*
 * Effective-time ordering.
 *
 * The canonical repository orders effective decisions by effective_from,
 * falling back to decided_at when no effective interval was declared.
 * Concrete adapters must preserve that fallback explicitly.
 */
CREATE INDEX decisions_effective_from
ON decisions (
  effective_from,
  decided_at,
  decision_id
);


/*
 * Effective-until inspection.
 *
 * effective_until is exclusive.
 */
CREATE INDEX decisions_effective_until
ON decisions (
  effective_until,
  decision_id
);


/*
 * Combined declared effective interval.
 */
CREATE INDEX decisions_effective_window
ON decisions (
  effective_from,
  effective_until,
  decision_id
);


/*
 * Repository creation ordering.
 */
CREATE INDEX decisions_created
ON decisions (
  created_at,
  decision_id
);


/*
 * Repository update ordering.
 */
CREATE INDEX decisions_updated
ON decisions (
  updated_at,
  decision_id
);


/*
 * Storage-time inspection.
 *
 * stored_at remains distinct from decided_at, effective time, and the
 * repository lifecycle timestamps.
 */
CREATE INDEX decisions_stored
ON decisions (
  stored_at,
  decision_id
);
