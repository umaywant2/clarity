/**
 * NIMMS / Test Fixtures
 * Regime fixtures.
 *
 * These fixtures exercise the proposed regime schema boundary while no
 * canonical runtime RegimeRecord implementation exists.
 *
 * A regime records a bounded structural context in which conditions,
 * assumptions, constraints, parameters, and applicability limits are
 * declared.
 *
 * Fixture principles:
 *
 *   - fixtures are structurally valid by default;
 *   - identifiers and timestamps are deterministic;
 *   - regime kind remains an open structural vocabulary;
 *   - lifecycle status remains distinct from applicability;
 *   - conditions describe evaluation mechanics, not objective truth;
 *   - overlapping regimes remain separate records;
 *   - succession does not rewrite historical regimes;
 *   - confidence remains metadata rather than probability;
 *   - nested portable values are exercised;
 *   - unknown scope remains explicit;
 *   - callers receive fresh fixture objects;
 *   - direct record fixtures are deeply frozen.
 *
 * Protected grammar:
 *
 *   fixture                 != fact
 *   regime defined          != regime objectively real
 *   active                  != verified applicable
 *   condition matched       != regime proven
 *   boundary declared       != boundary natural
 *   confidence              != probability
 *   parent regime           != causal parent
 *   predecessor             != cause
 *   supersession            != history erased
 *   missing condition       != regime false
 */


/**
 * Recursively portable fixture value.
 */
export interface RegimeFixtureObject {
  readonly [key: string]: RegimeFixtureValue;
}

export type RegimeFixtureValue =
  | null
  | boolean
  | number
  | string
  | readonly RegimeFixtureValue[]
  | RegimeFixtureObject;


/**
 * Regime lifecycle vocabulary from the proposed schema boundary.
 */
export type RegimeFixtureStatus =
  | "proposed"
  | "active"
  | "inactive"
  | "superseded"
  | "retired"
  | "historical"
  | "unknown";


/**
 * Scope vocabulary from the proposed schema boundary.
 */
export type RegimeFixtureScopeKind =
  | "global"
  | "system"
  | "service"
  | "process"
  | "operation"
  | "project"
  | "artifact"
  | "subject"
  | "environment"
  | "temporal"
  | "analytical"
  | "custom"
  | "unknown";


/**
 * Structural condition operators.
 */
export type RegimeFixtureConditionOperator =
  | "exists"
  | "absent"
  | "equals"
  | "not-equals"
  | "less-than"
  | "less-than-or-equal"
  | "greater-than"
  | "greater-than-or-equal"
  | "includes"
  | "not-includes"
  | "one-of"
  | "none-of"
  | "custom";


export interface RegimeFixtureScope {
  readonly kind:
    RegimeFixtureScopeKind;

  readonly customKind?:
    string;

  readonly referenceId?:
    string;

  readonly label?:
    string;

  readonly attributes?:
    Readonly<
      Record<
        string,
        RegimeFixtureValue
      >
    >;

  readonly unknowns:
    readonly string[];
}


export interface RegimeFixtureCondition {
  readonly path:
    string;

  readonly operator:
    RegimeFixtureConditionOperator;

  readonly customOperator?:
    string;

  readonly value?:
    RegimeFixtureValue;

  readonly description?:
    string;

  readonly evidenceIds?:
    readonly string[];

  readonly assumptionIds?:
    readonly string[];

  readonly unknowns:
    readonly string[];
}


export interface RegimeFixtureAttribution {
  readonly observerContextId:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;

  readonly reasonerId?:
    string;

  readonly reasonerVersion?:
    string;
}


/**
 * Local fixture representation of the proposed regime schema.
 *
 * Keep this local until a canonical runtime RegimeRecord contract exists.
 */
export interface RegimeFixtureRecord {
  readonly id:
    string;

  readonly type:
    "nimms-regime-record";

  readonly status:
    RegimeFixtureStatus;

  readonly kind:
    string;

  readonly name:
    string;

  readonly description:
    string;

  readonly scope:
    RegimeFixtureScope;

  readonly parentRegimeId?:
    string;

  readonly predecessorRegimeIds?:
    readonly string[];

  readonly supersedesRegimeIds?:
    readonly string[];

  readonly conditions:
    readonly RegimeFixtureCondition[];

  readonly assumptionIds:
    readonly string[];

  readonly constraintIds:
    readonly string[];

  readonly parameters:
    Readonly<
      Record<
        string,
        RegimeFixtureValue
      >
    >;

  readonly observationIds:
    readonly string[];

  readonly stateIds:
    readonly string[];

  readonly decisionIds?:
    readonly string[];

  readonly relationIds?:
    readonly string[];

  readonly lineageIds?:
    readonly string[];

  readonly validFrom?:
    string;

  readonly validUntil?:
    string;

  readonly confidence?:
    number;

  readonly tags?:
    readonly string[];

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly attribution:
    RegimeFixtureAttribution;

  readonly createdAt:
    string;

  readonly updatedAt:
    string;
}


/**
 * Stable fixture timestamps.
 */
export const REGIME_FIXTURE_TIMES =
  Object.freeze({
    firstValidFrom:
      "2026-01-01T00:00:00.000Z",

    secondValidFrom:
      "2026-01-01T00:30:00.000Z",

    thirdValidFrom:
      "2026-01-01T01:00:00.000Z",

    firstValidUntil:
      "2026-01-01T01:00:00.000Z",

    secondValidUntil:
      "2026-01-01T01:30:00.000Z",

    created:
      "2026-01-01T02:00:00.000Z",

    updated:
      "2026-01-01T02:01:00.000Z",
  } as const);


/**
 * Stable regime identities.
 */
export const REGIME_FIXTURE_IDS =
  Object.freeze({
    normal:
      "regime:runtime-normal",

    maintenance:
      "regime:runtime-maintenance",

    overlapping:
      "regime:runtime-degraded",

    analytical:
      "regime:analytical-high-uncertainty",

    historical:
      "regime:runtime-prior",

    superseded:
      "regime:runtime-superseded",

    unconditional:
      "regime:declared-unconditional",

    unknown:
      "regime:unknown",

    custom:
      "regime:custom-resonance",
  } as const);


/**
 * Stable referenced records.
 */
export const REGIME_FIXTURE_REFERENCES =
  Object.freeze({
    system:
      "system:fixture",

    service:
      "service:fixture-api",

    project:
      "project:fixture",

    observationAvailable:
      "observation:service-status-1",

    observationUnavailable:
      "observation:service-status-2",

    stateAvailable:
      "state:observed-health-1",

    stateUnavailable:
      "state:declared-health-1",

    decisionMaintenance:
      "decision:maintenance-approved",

    relationDependency:
      "relation:service-database-dependency-1",

    lineageRuntime:
      "lineage:runtime-derivation-1",

    constraintChangeWindow:
      "constraint:change-window",

    assumptionMonitoring:
      "assumption:monitoring-current",
  } as const);


/**
 * Common attribution.
 */
export function createRegimeFixtureAttribution():
  RegimeFixtureAttribution {

  return {
    observerContextId:
      "observer:fixture",

    operationId:
      "operation:fixture-regime",

    contextId:
      "context:fixture-regime",
  };
}


/**
 * Active normal-operation regime.
 *
 * Conditions are deliberately mechanical. Their presence does not mean
 * this fixture proves that the regime applies.
 */
export function createNormalRegimeFixture():
  RegimeFixtureRecord {

  return {
    id:
      REGIME_FIXTURE_IDS
        .normal,

    type:
      "nimms-regime-record",

    status:
      "active",

    kind:
      "operational",

    name:
      "runtime-normal",

    description:
      "A fixture regime describing normal runtime conditions.",

    scope: {
      kind:
        "service",

      referenceId:
        REGIME_FIXTURE_REFERENCES
          .service,

      label:
        "Fixture API service",

      attributes: {
        environment:
          "test",

        region:
          "fixture-region",
      },

      unknowns: [],
    },

    predecessorRegimeIds: [
      REGIME_FIXTURE_IDS
        .historical,
    ],

    supersedesRegimeIds: [],

    conditions: [
      {
        path:
          "state.availability",

        operator:
          "equals",

        value:
          true,

        description:
          "Availability is expected to be true.",

        evidenceIds: [
          "evidence:fixture-health-check",
        ],

        assumptionIds: [],

        unknowns: [],
      },
      {
        path:
          "state.mode",

        operator:
          "equals",

        value:
          "normal",

        description:
          "Runtime mode is expected to be normal.",

        evidenceIds: [],

        assumptionIds: [],

        unknowns: [],
      },
    ],

    assumptionIds: [
      REGIME_FIXTURE_REFERENCES
        .assumptionMonitoring,
    ],

    constraintIds: [
      REGIME_FIXTURE_REFERENCES
        .constraintChangeWindow,
    ],

    parameters: {
      retryLimit:
        3,

      timeoutMilliseconds:
        5_000,

      features: {
        queue:
          true,

        persistence:
          true,

        modelFallback:
          false,
      },
    },

    observationIds: [
      REGIME_FIXTURE_REFERENCES
        .observationAvailable,
    ],

    stateIds: [
      REGIME_FIXTURE_REFERENCES
        .stateAvailable,
    ],

    decisionIds: [],

    relationIds: [
      REGIME_FIXTURE_REFERENCES
        .relationDependency,
    ],

    lineageIds: [
      REGIME_FIXTURE_REFERENCES
        .lineageRuntime,
    ],

    validFrom:
      REGIME_FIXTURE_TIMES
        .firstValidFrom,

    validUntil:
      REGIME_FIXTURE_TIMES
        .firstValidUntil,

    confidence:
      0.85,

    tags: [
      "fixture",
      "runtime",
      "normal",
    ],

    evidenceIds: [
      "evidence:fixture-runtime-normal",
    ],

    unknowns: [
      "The fixture does not establish that all external dependencies are healthy.",
    ],

    conflicts: [],

    attribution:
      createRegimeFixtureAttribution(),

    createdAt:
      REGIME_FIXTURE_TIMES
        .created,

    updatedAt:
      REGIME_FIXTURE_TIMES
        .created,
  };
}


/**
 * Maintenance regime.
 *
 * It follows the normal fixture structurally but does not mutate it.
 */
export function createMaintenanceRegimeFixture():
  RegimeFixtureRecord {

  return {
    id:
      REGIME_FIXTURE_IDS
        .maintenance,

    type:
      "nimms-regime-record",

    status:
      "active",

    kind:
      "operational",

    name:
      "runtime-maintenance",

    description:
      "A fixture regime describing declared maintenance conditions.",

    scope: {
      kind:
        "service",

      referenceId:
        REGIME_FIXTURE_REFERENCES
          .service,

      label:
        "Fixture API service",

      attributes: {
        environment:
          "test",
      },

      unknowns: [],
    },

    parentRegimeId:
      REGIME_FIXTURE_IDS
        .normal,

    predecessorRegimeIds: [
      REGIME_FIXTURE_IDS
        .normal,
    ],

    supersedesRegimeIds: [],

    conditions: [
      {
        path:
          "state.mode",

        operator:
          "equals",

        value:
          "maintenance",

        description:
          "Runtime mode is declared as maintenance.",

        evidenceIds: [
          "evidence:fixture-maintenance-notice",
        ],

        assumptionIds: [],

        unknowns: [],
      },
      {
        path:
          "decision.maintenanceApproved",

        operator:
          "equals",

        value:
          true,

        description:
          "A maintenance approval decision is expected.",

        evidenceIds: [],

        assumptionIds: [],

        unknowns: [],
      },
    ],

    assumptionIds: [],

    constraintIds: [
      REGIME_FIXTURE_REFERENCES
        .constraintChangeWindow,
    ],

    parameters: {
      retryLimit:
        0,

      writeMode:
        "restricted",

      queueMode:
        "drain",
    },

    observationIds: [
      REGIME_FIXTURE_REFERENCES
        .observationUnavailable,
    ],

    stateIds: [
      REGIME_FIXTURE_REFERENCES
        .stateUnavailable,
    ],

    decisionIds: [
      REGIME_FIXTURE_REFERENCES
        .decisionMaintenance,
    ],

    relationIds: [],

    lineageIds: [],

    validFrom:
      REGIME_FIXTURE_TIMES
        .thirdValidFrom,

    tags: [
      "fixture",
      "runtime",
      "maintenance",
    ],

    evidenceIds: [
      "evidence:fixture-maintenance-notice",
    ],

    unknowns: [],

    conflicts: [],

    attribution:
      createRegimeFixtureAttribution(),

    createdAt:
      REGIME_FIXTURE_TIMES
        .created,

    updatedAt:
      REGIME_FIXTURE_TIMES
        .updated,
  };
}


/**
 * Overlapping degraded regime.
 *
 * This intentionally overlaps normal operation. The fixtures do not
 * automatically choose which regime is authoritative.
 */
export function createOverlappingRegimeFixture():
  RegimeFixtureRecord {

  return {
    id:
      REGIME_FIXTURE_IDS
        .overlapping,

    type:
      "nimms-regime-record",

    status:
      "active",

    kind:
      "operational",

    name:
      "runtime-degraded",

    description:
      "A fixture regime describing degraded service while some capability remains available.",

    scope: {
      kind:
        "service",

      referenceId:
        REGIME_FIXTURE_REFERENCES
          .service,

      unknowns: [],
    },

    predecessorRegimeIds: [],

    supersedesRegimeIds: [],

    conditions: [
      {
        path:
          "state.availability",

        operator:
          "equals",

        value:
          true,

        unknowns: [],
      },
      {
        path:
          "state.queueHealthy",

        operator:
          "equals",

        value:
          false,

        unknowns: [],
      },
    ],

    assumptionIds: [
      "assumption:partial-service-is-degraded",
    ],

    constraintIds: [],

    parameters: {
      mode:
        "degraded",

      availableCapabilities: [
        "read",
      ],

      unavailableCapabilities: [
        "write",
      ],
    },

    observationIds: [
      REGIME_FIXTURE_REFERENCES
        .observationAvailable,

      REGIME_FIXTURE_REFERENCES
        .observationUnavailable,
    ],

    stateIds: [
      REGIME_FIXTURE_REFERENCES
        .stateAvailable,

      REGIME_FIXTURE_REFERENCES
        .stateUnavailable,
    ],

    decisionIds: [],

    relationIds: [],

    lineageIds: [],

    validFrom:
      REGIME_FIXTURE_TIMES
        .secondValidFrom,

    validUntil:
      REGIME_FIXTURE_TIMES
        .secondValidUntil,

    confidence:
      0.65,

    tags: [
      "fixture",
      "runtime",
      "degraded",
      "overlap",
    ],

    evidenceIds: [
      "evidence:fixture-degraded-runtime",
    ],

    unknowns: [
      "The proper boundary between normal and degraded operation remains contextual.",
    ],

    conflicts: [
      "Available fixture observations disagree about service health.",
    ],

    attribution:
      createRegimeFixtureAttribution(),

    createdAt:
      REGIME_FIXTURE_TIMES
        .created,

    updatedAt:
      REGIME_FIXTURE_TIMES
        .updated,
  };
}


/**
 * Analytical regime fixture.
 *
 * This demonstrates that a regime may describe an analytical boundary
 * rather than a physical or operational system state.
 */
export function createAnalyticalRegimeFixture():
  RegimeFixtureRecord {

  return {
    id:
      REGIME_FIXTURE_IDS
        .analytical,

    type:
      "nimms-regime-record",

    status:
      "active",

    kind:
      "uncertainty",

    name:
      "high-uncertainty-analysis",

    description:
      "A fixture analytical regime for reasoning under substantial unresolved information.",

    scope: {
      kind:
        "analytical",

      referenceId:
        "analysis:fixture",

      label:
        "Fixture analysis boundary",

      attributes: {
        method:
          "structural",
      },

      unknowns: [],
    },

    predecessorRegimeIds: [],

    supersedesRegimeIds: [],

    conditions: [
      {
        path:
          "analysis.unknownCount",

        operator:
          "greater-than",

        value:
          0,

        description:
          "At least one unresolved element is present.",

        unknowns: [],
      },
      {
        path:
          "analysis.confidence",

        operator:
          "less-than",

        value:
          0.5,

        description:
          "Declared analytical confidence is below the fixture threshold.",

        unknowns: [],
      },
    ],

    assumptionIds: [
      "assumption:fixture-confidence-comparable",
    ],

    constraintIds: [],

    parameters: {
      interpretation:
        "defer-strong-conclusion",

      preserveUnknowns:
        true,

      allowForcedResolution:
        false,
    },

    observationIds: [],

    stateIds: [],

    decisionIds: [],

    relationIds: [],

    lineageIds: [],

    tags: [
      "fixture",
      "analytical",
      "uncertainty",
    ],

    evidenceIds: [],

    unknowns: [
      "The analytical threshold is fixture configuration, not an objective universal boundary.",
    ],

    conflicts: [],

    attribution:
      createRegimeFixtureAttribution(),

    createdAt:
      REGIME_FIXTURE_TIMES
        .created,

    updatedAt:
      REGIME_FIXTURE_TIMES
        .created,
  };
}


/**
 * Historical regime fixture.
 *
 * Historical status preserves an earlier declaration without asserting
 * that it was false.
 */
export function createHistoricalRegimeFixture():
  RegimeFixtureRecord {

  return {
    id:
      REGIME_FIXTURE_IDS
        .historical,

    type:
      "nimms-regime-record",

    status:
      "historical",

    kind:
      "operational",

    name:
      "runtime-prior",

    description:
      "A fixture preserves an earlier runtime regime.",

    scope: {
      kind:
        "service",

      referenceId:
        REGIME_FIXTURE_REFERENCES
          .service,

      unknowns: [],
    },

    predecessorRegimeIds: [],

    supersedesRegimeIds: [],

    conditions: [
      {
        path:
          "state.mode",

        operator:
          "equals",

        value:
          "startup",

        unknowns: [],
      },
    ],

    assumptionIds: [],

    constraintIds: [],

    parameters: {
      mode:
        "startup",
    },

    observationIds: [],

    stateIds: [],

    decisionIds: [],

    relationIds: [],

    lineageIds: [],

    validFrom:
      "2025-12-31T23:00:00.000Z",

    validUntil:
      REGIME_FIXTURE_TIMES
        .firstValidFrom,

    tags: [
      "fixture",
      "historical",
      "runtime",
    ],

    evidenceIds: [
      "evidence:fixture-prior-runtime",
    ],

    unknowns: [],

    conflicts: [],

    attribution:
      createRegimeFixtureAttribution(),

    createdAt:
      REGIME_FIXTURE_TIMES
        .created,

    updatedAt:
      REGIME_FIXTURE_TIMES
        .created,
  };
}


/**
 * Superseded regime fixture.
 *
 * Supersession remains explicit structural history rather than deletion.
 */
export function createSupersededRegimeFixture():
  RegimeFixtureRecord {

  return {
    id:
      REGIME_FIXTURE_IDS
        .superseded,

    type:
      "nimms-regime-record",

    status:
      "superseded",

    kind:
      "operational",

    name:
      "runtime-old-policy",

    description:
      "A fixture regime retained after a later regime superseded it.",

    scope: {
      kind:
        "service",

      referenceId:
        REGIME_FIXTURE_REFERENCES
          .service,

      unknowns: [],
    },

    predecessorRegimeIds: [],

    supersedesRegimeIds: [],

    conditions: [
      {
        path:
          "state.mode",

        operator:
          "one-of",

        value: [
          "normal",
          "degraded",
        ],

        unknowns: [],
      },
    ],

    assumptionIds: [],

    constraintIds: [],

    parameters: {
      policyVersion:
        1,
    },

    observationIds: [],

    stateIds: [],

    decisionIds: [],

    relationIds: [],

    lineageIds: [],

    validFrom:
      REGIME_FIXTURE_TIMES
        .firstValidFrom,

    validUntil:
      REGIME_FIXTURE_TIMES
        .thirdValidFrom,

    tags: [
      "fixture",
      "superseded",
    ],

    evidenceIds: [],

    unknowns: [],

    conflicts: [],

    attribution:
      createRegimeFixtureAttribution(),

    createdAt:
      REGIME_FIXTURE_TIMES
        .created,

    updatedAt:
      REGIME_FIXTURE_TIMES
        .updated,
  };
}


/**
 * Unconditional declared regime.
 *
 * Zero conditions are intentionally valid. A regime can be supplied by
 * an upstream declaration without claiming that this fixture can derive
 * its applicability locally.
 */
export function createUnconditionalRegimeFixture():
  RegimeFixtureRecord {

  return {
    id:
      REGIME_FIXTURE_IDS
        .unconditional,

    type:
      "nimms-regime-record",

    status:
      "proposed",

    kind:
      "declared",

    name:
      "declared-unconditional",

    description:
      "A fixture regime supplied without locally evaluable conditions.",

    scope: {
      kind:
        "project",

      referenceId:
        REGIME_FIXTURE_REFERENCES
          .project,

      label:
        "Fixture project",

      unknowns: [],
    },

    predecessorRegimeIds: [],

    supersedesRegimeIds: [],

    conditions: [],

    assumptionIds: [
      "assumption:upstream-classifier-supplied-regime",
    ],

    constraintIds: [],

    parameters: {
      source:
        "fixture-upstream-classifier",
    },

    observationIds: [],

    stateIds: [],

    decisionIds: [],

    relationIds: [],

    lineageIds: [],

    tags: [
      "fixture",
      "declared",
      "unconditional",
    ],

    evidenceIds: [],

    unknowns: [
      "Local conditions for this proposed regime are not represented.",
    ],

    conflicts: [],

    attribution:
      createRegimeFixtureAttribution(),

    createdAt:
      REGIME_FIXTURE_TIMES
        .created,

    updatedAt:
      REGIME_FIXTURE_TIMES
        .created,
  };
}


/**
 * Explicitly unknown regime fixture.
 */
export function createUnknownRegimeFixture():
  RegimeFixtureRecord {

  return {
    id:
      REGIME_FIXTURE_IDS
        .unknown,

    type:
      "nimms-regime-record",

    status:
      "unknown",

    kind:
      "unresolved",

    name:
      "unresolved-regime",

    description:
      "A fixture regime whose lifecycle and scope classification remain unresolved.",

    scope: {
      kind:
        "unknown",

      referenceId:
        REGIME_FIXTURE_REFERENCES
          .system,

      unknowns: [
        "The appropriate scope kind is unresolved.",
      ],
    },

    predecessorRegimeIds: [],

    supersedesRegimeIds: [],

    conditions: [
      {
        path:
          "state.mode",

        operator:
          "exists",

        description:
          "A runtime mode is expected to exist, but its interpretation is unresolved.",

        unknowns: [
          "The observed mode is unavailable.",
        ],
      },
    ],

    assumptionIds: [],

    constraintIds: [],

    parameters: {},

    observationIds: [],

    stateIds: [],

    decisionIds: [],

    relationIds: [],

    lineageIds: [],

    tags: [
      "fixture",
      "unknown",
    ],

    evidenceIds: [],

    unknowns: [
      "The regime lifecycle status is unresolved.",
      "The appropriate regime classification is unresolved.",
    ],

    conflicts: [],

    attribution:
      createRegimeFixtureAttribution(),

    createdAt:
      REGIME_FIXTURE_TIMES
        .created,

    updatedAt:
      REGIME_FIXTURE_TIMES
        .created,
  };
}


/**
 * Custom regime and custom scope fixture.
 *
 * This is useful for future structural-framework tests without promoting
 * the fixture vocabulary into the generic regime ontology.
 */
export function createCustomRegimeFixture():
  RegimeFixtureRecord {

  return {
    id:
      REGIME_FIXTURE_IDS
        .custom,

    type:
      "nimms-regime-record",

    status:
      "active",

    kind:
      "resonance",

    name:
      "structural-resonance-regime",

    description:
      "A fixture custom structural regime.",

    scope: {
      kind:
        "custom",

      customKind:
        "structural-system",

      referenceId:
        "subject:fixture-structural-system",

      label:
        "Fixture structural system",

      attributes: {
        framework:
          "fixture",

        layer:
          "structural",
      },

      unknowns: [],
    },

    predecessorRegimeIds: [],

    supersedesRegimeIds: [],

    conditions: [
      {
        path:
          "structure.coherence",

        operator:
          "greater-than-or-equal",

        value:
          0.8,

        description:
          "Fixture coherence meets the declared structural threshold.",

        evidenceIds: [
          "evidence:fixture-coherence",
        ],

        assumptionIds: [
          "assumption:fixture-coherence-scale",
        ],

        unknowns: [],
      },
      {
        path:
          "structure.phase",

        operator:
          "custom",

        customOperator:
          "structurally-compatible",

        value: {
          expected:
            "stable",

          tolerance:
            "bounded",
        },

        description:
          "A custom condition exercises explicit operator extension.",

        unknowns: [
          "The custom evaluator is outside this fixture file.",
        ],
      },
    ],

    assumptionIds: [
      "assumption:fixture-structural-mapping",
    ],

    constraintIds: [
      "constraint:fixture-structural-boundary",
    ],

    parameters: {
      awareness:
        true,

      alignment:
        true,

      coherence:
        0.84,

      clarity:
        0.81,

      continuity:
        0.86,

      signals: [
        "stable",
        "bounded",
        "inspectable",
      ],
    },

    observationIds: [
      "observation:custom-1",
    ],

    stateIds: [
      "state:custom-1",
    ],

    decisionIds: [],

    relationIds: [
      "relation:custom-1",
    ],

    lineageIds: [],

    validFrom:
      REGIME_FIXTURE_TIMES
        .thirdValidFrom,

    confidence:
      0.72,

    tags: [
      "fixture",
      "custom",
      "structural",
    ],

    evidenceIds: [
      "evidence:fixture-structural-regime",
    ],

    unknowns: [
      "The custom structural regime remains a fixture classification rather than an established physical regime.",
    ],

    conflicts: [],

    attribution:
      createRegimeFixtureAttribution(),

    createdAt:
      REGIME_FIXTURE_TIMES
        .created,

    updatedAt:
      REGIME_FIXTURE_TIMES
        .updated,
  };
}


/**
 * Standard fixture set.
 *
 * Fresh records are returned on every call so callers may safely mutate
 * their test-local copies.
 */
export function createRegimeFixtures():
  readonly RegimeFixtureRecord[] {

  return [
    createNormalRegimeFixture(),
    createMaintenanceRegimeFixture(),
    createOverlappingRegimeFixture(),
    createAnalyticalRegimeFixture(),
    createHistoricalRegimeFixture(),
    createSupersededRegimeFixture(),
    createUnconditionalRegimeFixture(),
    createUnknownRegimeFixture(),
    createCustomRegimeFixture(),
  ];
}


/**
 * Create deeply frozen regime snapshots.
 *
 * This is useful for tests consuming canonical-looking artifacts rather
 * than mutable fixture input.
 */
export function createFrozenRegimeFixtures():
  readonly RegimeFixtureRecord[] {

  return deepFreeze(
    createRegimeFixtures(),
  );
}


/**
 * Clone a regime fixture.
 *
 * A fresh mutable-compatible object is useful when schema tests need to
 * introduce one deliberate invalidity without changing the shared source
 * fixture.
 */
export function cloneRegimeFixture(
  regime:
    RegimeFixtureRecord,
): RegimeFixtureRecord {

  return clonePortableValue(
    regime,
  ) as unknown as RegimeFixtureRecord;
}


/**
 * Lookup one standard fixture by ID.
 */
export function getRegimeFixture(
  id:
    string,
): RegimeFixtureRecord
  | undefined {

  return createRegimeFixtures()
    .find(
      regime =>
        regime.id === id,
    );
}


/**
 * Clone JSON-portable fixture structures.
 */
function clonePortableValue(
  value:
    unknown,
): unknown {

  if (
    value === null
    || typeof value !== "object"
  ) {
    return value;
  }

  if (
    Array.isArray(
      value,
    )
  ) {
    return value.map(
      clonePortableValue,
    );
  }

  return Object.fromEntries(
    Object.entries(
      value,
    ).map(
      (
        [
          key,
          item,
        ],
      ) => [
        key,
        clonePortableValue(
          item,
        ),
      ],
    ),
  );
}


/**
 * Deep-freeze JSON-like fixture artifacts.
 */
function deepFreeze<T>(
  value:
    T,
): T {

  if (
    value === null
    || typeof value !== "object"
  ) {
    return value;
  }

  const prototype =
    Object.getPrototypeOf(
      value,
    );

  if (
    prototype !== Object.prototype
    && prototype !== Array.prototype
    && prototype !== null
  ) {
    return value;
  }

  for (
    const child
    of Object.values(
      value as Record<
        string,
        unknown
      >,
    )
  ) {
    deepFreeze(
      child,
    );
  }

  return Object.freeze(
    value,
  );
}
