/**
 * NIMMS / Test Fixtures
 * Canonical relation fixtures.
 *
 * These fixtures provide deterministic, reusable relation inputs and
 * records for repository, invariant, schema, and integration tests.
 *
 * Fixture principles:
 *
 *   - fixtures are structurally valid by default;
 *   - timestamps and identifiers are deterministic;
 *   - relation direction remains explicit;
 *   - symmetry and transitivity are declarations only;
 *   - inverse kinds do not materialize inverse records;
 *   - confidence remains metadata rather than probability;
 *   - qualifiers exercise nested portable values;
 *   - unknown relations retain explicit unknowns;
 *   - custom vocabulary remains explicit;
 *   - callers receive fresh mutable-compatible fixture inputs;
 *   - canonical records are deeply frozen snapshots.
 *
 * Protected grammar:
 *
 *   fixture                 != fact
 *   relation recorded       != relation proven
 *   source to target        != target to source
 *   association             != causation
 *   dependency              != cause
 *   symmetric declared      != reverse record stored
 *   transitive declared     != closure materialized
 *   inverse named           != inverse relation created
 *   confidence recorded     != probability established
 *   endpoint referenced     != endpoint existence verified
 */

import type {
  CreateRelationInput,
  RelationEntityReference,
  RelationRecord,
  RelationRepositoryRuntime,
  RelationRepositoryVersion,
  StoredRelation,
} from "../../src/persistence/relation-repository";

import {
  RELATION_RECORD_TYPE,
  assertRelationRecord,
} from "../../src/persistence/relation-repository";

import type {
  ObservationValue,
} from "../../src/persistence/observation-repository";


/**
 * Stable fixture timestamps.
 */
export const RELATION_FIXTURE_TIMES =
  Object.freeze({
    firstValidFrom:
      "2026-01-01T00:00:00.000Z",

    secondValidFrom:
      "2026-01-01T00:05:00.000Z",

    thirdValidFrom:
      "2026-01-01T00:10:00.000Z",

    firstValidUntil:
      "2026-01-01T01:00:00.000Z",

    secondValidUntil:
      "2026-01-01T01:05:00.000Z",

    created:
      "2026-01-01T00:20:00.000Z",

    updated:
      "2026-01-01T00:21:00.000Z",

    stored:
      "2026-01-01T00:22:00.000Z",
  } as const);


/**
 * Stable fixture identities.
 */
export const RELATION_FIXTURE_IDS =
  Object.freeze({
    association:
      "relation:system-artifact-association-1",

    dependency:
      "relation:service-database-dependency-1",

    support:
      "relation:observation-supports-state-1",

    conflict:
      "relation:state-conflict-1",

    derivedFrom:
      "relation:artifact-derivation-1",

    symmetric:
      "relation:concept-association-1",

    transitive:
      "relation:project-contains-artifact-1",

    causalClaim:
      "relation:causal-claim-1",

    unknown:
      "relation:unknown-1",

    custom:
      "relation:custom-1",
  } as const);


/**
 * Stable fixture endpoint identities.
 */
export const RELATION_FIXTURE_ENTITY_IDS =
  Object.freeze({
    system:
      "system:fixture",

    service:
      "service:fixture-api",

    database:
      "external:fixture-database",

    report:
      "artifact:fixture-report",

    sourceReport:
      "artifact:fixture-source-report",

    observation:
      "observation:fixture-health",

    state:
      "state:fixture-health",

    conflictingState:
      "state:fixture-health-conflict",

    project:
      "project:fixture",

    conceptA:
      "concept:fixture-a",

    conceptB:
      "concept:fixture-b",

    event:
      "event:fixture-maintenance",

    customSource:
      "entity:fixture-custom-source",

    customTarget:
      "entity:fixture-custom-target",
  } as const);


/**
 * Shared endpoint factories.
 *
 * Fresh objects are returned so tests can mutate fixture input without
 * contaminating another test.
 */
export function createSystemReference():
  RelationEntityReference {

  return {
    id:
      RELATION_FIXTURE_ENTITY_IDS
        .system,

    kind:
      "system",

    label:
      "Fixture system",
  };
}


export function createServiceReference():
  RelationEntityReference {

  return {
    id:
      RELATION_FIXTURE_ENTITY_IDS
        .service,

    kind:
      "external",

    label:
      "Fixture API service",
  };
}


export function createDatabaseReference():
  RelationEntityReference {

  return {
    id:
      RELATION_FIXTURE_ENTITY_IDS
        .database,

    kind:
      "external",

    label:
      "Fixture database",
  };
}


export function createReportReference():
  RelationEntityReference {

  return {
    id:
      RELATION_FIXTURE_ENTITY_IDS
        .report,

    kind:
      "artifact",

    label:
      "Fixture report",
  };
}


export function createSourceReportReference():
  RelationEntityReference {

  return {
    id:
      RELATION_FIXTURE_ENTITY_IDS
        .sourceReport,

    kind:
      "artifact",

    label:
      "Fixture source report",
  };
}


export function createObservationReference():
  RelationEntityReference {

  return {
    id:
      RELATION_FIXTURE_ENTITY_IDS
        .observation,

    kind:
      "observation",

    label:
      "Fixture health observation",
  };
}


export function createStateReference():
  RelationEntityReference {

  return {
    id:
      RELATION_FIXTURE_ENTITY_IDS
        .state,

    kind:
      "state",

    label:
      "Fixture health state",
  };
}


export function createConflictingStateReference():
  RelationEntityReference {

  return {
    id:
      RELATION_FIXTURE_ENTITY_IDS
        .conflictingState,

    kind:
      "state",

    label:
      "Conflicting fixture health state",
  };
}


export function createProjectReference():
  RelationEntityReference {

  return {
    id:
      RELATION_FIXTURE_ENTITY_IDS
        .project,

    kind:
      "project",

    label:
      "Fixture project",
  };
}


export function createConceptAReference():
  RelationEntityReference {

  return {
    id:
      RELATION_FIXTURE_ENTITY_IDS
        .conceptA,

    kind:
      "concept",

    label:
      "Fixture concept A",
  };
}


export function createConceptBReference():
  RelationEntityReference {

  return {
    id:
      RELATION_FIXTURE_ENTITY_IDS
        .conceptB,

    kind:
      "concept",

    label:
      "Fixture concept B",
  };
}


/**
 * Ordinary directed association fixture.
 */
export function createAssociationRelationInput():
  CreateRelationInput {

  return {
    status:
      "active",

    kind:
      "associated-with",

    source:
      createSystemReference(),

    target:
      createReportReference(),

    name:
      "system-associated-with-report",

    description:
      "The fixture system is recorded as associated with the fixture report.",

    rationale:
      "The report is used by the fixture system in this test scenario.",

    symmetric:
      false,

    transitive:
      false,

    confidence:
      0.8,

    qualifiers: [
      {
        key:
          "context",

        value:
          "fixture",
      },
      {
        key:
          "usage",

        value: {
          mode:
            "reference",

          required:
            false,
        },
      },
    ],

    validFrom:
      RELATION_FIXTURE_TIMES
        .firstValidFrom,

    validUntil:
      RELATION_FIXTURE_TIMES
        .firstValidUntil,

    tags: [
      "fixture",
      "association",
      "system",
      "artifact",
    ],

    evidenceIds: [
      "evidence:system-report-association",
    ],

    assumptionIds: [
      "assumption:fixture-context-stable",
    ],

    unknowns: [],

    conflicts: [],
  };
}


/**
 * Directed dependency fixture.
 *
 * The dependency does not imply that the database caused the service or
 * that reversing the endpoints preserves the relation.
 */
export function createDependencyRelationInput():
  CreateRelationInput {

  return {
    status:
      "active",

    kind:
      "depends-on",

    source:
      createServiceReference(),

    target:
      createDatabaseReference(),

    name:
      "service-depends-on-database",

    description:
      "The fixture service declares a dependency on the fixture database.",

    rationale:
      "The service requires database access for the represented operation.",

    symmetric:
      false,

    transitive:
      false,

    inverseKind:
      "supports",

    confidence:
      0.9,

    qualifiers: [
      {
        key:
          "required",

        value:
          true,
      },
      {
        key:
          "operations",

        value: [
          "read",
          "write",
        ],
      },
    ],

    tags: [
      "fixture",
      "dependency",
      "service",
      "database",
    ],

    evidenceIds: [
      "evidence:service-configuration",
    ],

    assumptionIds: [
      "assumption:configuration-current",
    ],

    unknowns: [
      "Fallback behavior is not represented by this fixture.",
    ],

    conflicts: [],
  };
}


/**
 * Evidence-support fixture.
 */
export function createSupportRelationInput():
  CreateRelationInput {

  return {
    kind:
      "supports",

    source:
      createObservationReference(),

    target:
      createStateReference(),

    name:
      "observation-supports-state",

    description:
      "The fixture observation is recorded as support for the fixture state.",

    rationale:
      "The state declaration cites the observation as supporting material.",

    symmetric:
      false,

    transitive:
      false,

    qualifiers: [
      {
        key:
          "support-strength",

        value:
          "partial",
      },
    ],

    tags: [
      "fixture",
      "support",
      "observation",
      "state",
    ],

    evidenceIds: [
      "evidence:health-observation",
    ],

    assumptionIds: [],

    unknowns: [
      "The support relation does not independently verify the state.",
    ],

    conflicts: [],
  };
}


/**
 * Explicit conflict fixture.
 *
 * Recording a conflict does not select either state as authoritative.
 */
export function createConflictRelationInput():
  CreateRelationInput {

  return {
    kind:
      "conflicts-with",

    source:
      createStateReference(),

    target:
      createConflictingStateReference(),

    name:
      "health-states-conflict",

    description:
      "Two fixture state records contain incompatible health declarations.",

    rationale:
      "The records overlap in scope and time but report different values.",

    symmetric:
      true,

    transitive:
      false,

    qualifiers: [
      {
        key:
          "conflicting-path",

        value:
          "value.available",
      },
      {
        key:
          "values",

        value: {
          source:
            true,

          target:
            false,
        },
      },
    ],

    validFrom:
      RELATION_FIXTURE_TIMES
        .secondValidFrom,

    validUntil:
      RELATION_FIXTURE_TIMES
        .secondValidUntil,

    tags: [
      "fixture",
      "conflict",
      "state",
    ],

    evidenceIds: [
      "evidence:state-comparison",
    ],

    assumptionIds: [
      "assumption:state-scopes-comparable",
    ],

    unknowns: [],

    conflicts: [
      "The relation records conflict but does not resolve it.",
    ],
  };
}


/**
 * Derivation fixture with nested portable qualifiers.
 */
export function createDerivedFromRelationInput():
  CreateRelationInput {

  return {
    kind:
      "derived-from",

    source:
      createReportReference(),

    target:
      createSourceReportReference(),

    name:
      "report-derived-from-source-report",

    description:
      "The fixture report declares the source report as derivation input.",

    rationale:
      "The fixture report was produced by a declared normalization step.",

    symmetric:
      false,

    transitive:
      false,

    inverseKind:
      "references",

    qualifiers: [
      {
        key:
          "transformation",

        value: {
          kind:
            "normalization",

          deterministic:
            true,

          configuration: {
            preserveUnknowns:
              true,

            fields: [
              "title",
              "summary",
              "sources",
            ],
          },
        },
      },
    ],

    tags: [
      "fixture",
      "derivation",
      "artifact",
    ],

    evidenceIds: [
      "evidence:normalization-log",
    ],

    assumptionIds: [
      "assumption:normalization-configuration-applied",
    ],

    unknowns: [
      "Semantic equivalence has not been independently established.",
    ],

    conflicts: [],
  };
}


/**
 * Symmetric association fixture.
 *
 * Reversed endpoint matching is allowed by the declaration, but no second
 * persisted relation is created.
 */
export function createSymmetricRelationInput():
  CreateRelationInput {

  return {
    kind:
      "associated-with",

    source:
      createConceptAReference(),

    target:
      createConceptBReference(),

    name:
      "concepts-associated",

    description:
      "Two fixture concepts are declared structurally associated.",

    rationale:
      "The association is intended to preserve meaning under reversal.",

    symmetric:
      true,

    transitive:
      false,

    tags: [
      "fixture",
      "symmetric",
      "concept",
    ],

    evidenceIds: [
      "evidence:concept-comparison",
    ],

    assumptionIds: [],

    unknowns: [],

    conflicts: [],
  };
}


/**
 * Transitive declaration fixture.
 *
 * The repository records transitivity metadata but does not calculate or
 * persist a transitive closure.
 */
export function createTransitiveRelationInput():
  CreateRelationInput {

  return {
    kind:
      "contains",

    source:
      createProjectReference(),

    target:
      createReportReference(),

    name:
      "project-contains-report",

    description:
      "The fixture project declares that it contains the fixture report.",

    rationale:
      "The report belongs to the project fixture set.",

    symmetric:
      false,

    transitive:
      true,

    inverseKind:
      "contained-by",

    tags: [
      "fixture",
      "transitive",
      "containment",
    ],

    evidenceIds: [
      "evidence:project-manifest",
    ],

    assumptionIds: [],

    unknowns: [
      "No transitive closure is persisted by this fixture.",
    ],

    conflicts: [],
  };
}


/**
 * Explicit causal-claim fixture.
 *
 * The relation kind records that causation is being claimed. It does not
 * establish that causation has been proven.
 */
export function createCausalClaimRelationInput():
  CreateRelationInput {

  return {
    kind:
      "causal-claim",

    source: {
      id:
        RELATION_FIXTURE_ENTITY_IDS
          .event,

      kind:
        "event",

      label:
        "Fixture maintenance event",
    },

    target:
      createConflictingStateReference(),

    name:
      "maintenance-event-caused-state-change",

    description:
      "A fixture causal claim links maintenance to a later state record.",

    rationale:
      "The state change was reported after the maintenance event.",

    symmetric:
      false,

    transitive:
      false,

    confidence:
      0.55,

    qualifiers: [
      {
        key:
          "basis",

        value:
          "temporal-and-reported",
      },
    ],

    tags: [
      "fixture",
      "causal-claim",
    ],

    evidenceIds: [
      "evidence:maintenance-timeline",
    ],

    assumptionIds: [
      "assumption:no-unrecorded-intervening-event",
    ],

    unknowns: [
      "Temporal ordering alone does not establish causation.",
    ],

    conflicts: [],
  };
}


/**
 * Unknown relation fixture.
 *
 * The canonical repository requires an explicit unknown whenever the
 * relation kind itself is unknown.
 */
export function createUnknownRelationInput():
  CreateRelationInput {

  return {
    kind:
      "unknown",

    source:
      createSystemReference(),

    target: {
      id:
        "external:fixture-unresolved-entity",

      kind:
        "unknown",

      label:
        "Unresolved fixture entity",
    },

    name:
      "unresolved-system-relation",

    description:
      "A relation is suspected but its structural kind is unresolved.",

    rationale:
      "Available fixture information does not support a more specific kind.",

    symmetric:
      false,

    transitive:
      false,

    tags: [
      "fixture",
      "unknown",
    ],

    evidenceIds: [],

    assumptionIds: [],

    unknowns: [
      "The relation kind is unresolved.",
      "The target entity kind is unresolved.",
    ],

    conflicts: [],
  };
}


/**
 * Custom relation and custom endpoints fixture.
 */
export function createCustomRelationInput():
  CreateRelationInput {

  return {
    kind:
      "custom",

    customKind:
      "resonates-with",

    source: {
      id:
        RELATION_FIXTURE_ENTITY_IDS
          .customSource,

      kind:
        "custom",

      customKind:
        "structural-signal",

      label:
        "Fixture structural signal",
    },

    target: {
      id:
        RELATION_FIXTURE_ENTITY_IDS
          .customTarget,

      kind:
        "custom",

      customKind:
        "structural-regime",

      label:
        "Fixture structural regime",
    },

    name:
      "signal-resonates-with-regime",

    description:
      "A fixture custom relation connects a signal and a regime.",

    rationale:
      "The custom relation exercises explicit extension vocabulary.",

    symmetric:
      false,

    transitive:
      false,

    confidence:
      0.7,

    qualifiers: [
      {
        key:
          "dimensions",

        value: [
          "coherence",
          "alignment",
          "continuity",
        ],
      },
    ],

    tags: [
      "fixture",
      "custom",
      "structural",
    ],

    evidenceIds: [
      "evidence:custom-structural-comparison",
    ],

    assumptionIds: [],

    unknowns: [],

    conflicts: [],
  };
}


/**
 * Standard relation input set.
 *
 * Fresh fixtures are returned on every call.
 */
export function createRelationInputs():
  readonly CreateRelationInput[] {

  return [
    createAssociationRelationInput(),
    createDependencyRelationInput(),
    createSupportRelationInput(),
    createConflictRelationInput(),
    createDerivedFromRelationInput(),
    createSymmetricRelationInput(),
    createTransitiveRelationInput(),
    createCausalClaimRelationInput(),
    createUnknownRelationInput(),
    createCustomRelationInput(),
  ];
}


/**
 * Materialize one complete relation record fixture.
 *
 * This helper is for tests requiring a RelationRecord directly rather
 * than repository creation input.
 */
export function createRelationRecordFixture(
  input:
    {
      readonly id?:
        string;

      readonly source?:
        CreateRelationInput;

      readonly createdAt?:
        string;

      readonly updatedAt?:
        string;
    } = {},
): RelationRecord {

  const source =
    input.source
    ?? createAssociationRelationInput();

  const createdAt =
    input.createdAt
    ?? RELATION_FIXTURE_TIMES
      .created;

  const updatedAt =
    input.updatedAt
    ?? createdAt;

  const relation:
    RelationRecord = {
    id:
      input.id
      ?? RELATION_FIXTURE_IDS
        .association,

    type:
      RELATION_RECORD_TYPE,

    status:
      source.status
      ?? "active",

    kind:
      source.kind,

    ...(source.customKind !== undefined
      ? {
          customKind:
            source.customKind,
        }
      : {}),

    source:
      deepFreeze({
        ...source.source,
      }),

    target:
      deepFreeze({
        ...source.target,
      }),

    name:
      source.name,

    description:
      source.description,

    rationale:
      source.rationale,

    symmetric:
      source.symmetric
      ?? false,

    transitive:
      source.transitive
      ?? false,

    ...(source.inverseKind !== undefined
      ? {
          inverseKind:
            source.inverseKind,
        }
      : {}),

    ...(source.confidence !== undefined
      ? {
          confidence:
            source.confidence,
        }
      : {}),

    qualifiers:
      deepFreeze(
        (
          source.qualifiers
          ?? []
        ).map(
          qualifier => ({
            key:
              qualifier.key,

            value:
              clonePortableValue(
                qualifier.value,
              ),
          }),
        ),
      ),

    ...(source.validFrom !== undefined
      ? {
          validFrom:
            source.validFrom,
        }
      : {}),

    ...(source.validUntil !== undefined
      ? {
          validUntil:
            source.validUntil,
        }
      : {}),

    tags:
      frozenStrings(
        source.tags
        ?? [],
      ),

    evidenceIds:
      frozenStrings(
        source.evidenceIds
        ?? [],
      ),

    assumptionIds:
      frozenStrings(
        source.assumptionIds
        ?? [],
      ),

    unknowns:
      frozenStrings(
        source.unknowns
        ?? [],
      ),

    conflicts:
      frozenStrings(
        source.conflicts
        ?? [],
      ),

    attribution:
      Object.freeze({
        observerContextId:
          "observer:fixture",

        operationId:
          "operation:fixture-relation",
      }),

    createdAt,

    updatedAt,
  };

  assertRelationRecord(
    relation,
  );

  return deepFreeze(
    relation,
  );
}


/**
 * Create a complete record for each common relation shape.
 */
export function createRelationRecordFixtures():
  readonly RelationRecord[] {

  return Object.freeze([
    createRelationRecordFixture({
      id:
        RELATION_FIXTURE_IDS
          .association,

      source:
        createAssociationRelationInput(),
    }),

    createRelationRecordFixture({
      id:
        RELATION_FIXTURE_IDS
          .dependency,

      source:
        createDependencyRelationInput(),
    }),

    createRelationRecordFixture({
      id:
        RELATION_FIXTURE_IDS
          .support,

      source:
        createSupportRelationInput(),
    }),

    createRelationRecordFixture({
      id:
        RELATION_FIXTURE_IDS
          .conflict,

      source:
        createConflictRelationInput(),
    }),

    createRelationRecordFixture({
      id:
        RELATION_FIXTURE_IDS
          .derivedFrom,

      source:
        createDerivedFromRelationInput(),
    }),

    createRelationRecordFixture({
      id:
        RELATION_FIXTURE_IDS
          .symmetric,

      source:
        createSymmetricRelationInput(),
    }),

    createRelationRecordFixture({
      id:
        RELATION_FIXTURE_IDS
          .transitive,

      source:
        createTransitiveRelationInput(),
    }),

    createRelationRecordFixture({
      id:
        RELATION_FIXTURE_IDS
          .causalClaim,

      source:
        createCausalClaimRelationInput(),
    }),

    createRelationRecordFixture({
      id:
        RELATION_FIXTURE_IDS
          .unknown,

      source:
        createUnknownRelationInput(),
    }),

    createRelationRecordFixture({
      id:
        RELATION_FIXTURE_IDS
          .custom,

      source:
        createCustomRelationInput(),
    }),
  ]);
}


/**
 * Create one stored-relation fixture.
 *
 * Repository version and storage time remain separate from relation
 * validity and semantic timestamps.
 */
export function createStoredRelationFixture(
  input:
    {
      readonly relation?:
        RelationRecord;

      readonly version?:
        string;

      readonly storedAt?:
        string;
    } = {},
): StoredRelation {

  return deepFreeze({
    relation:
      input.relation
      ?? createRelationRecordFixture(),

    version:
      input.version
      ?? "version_fixture_1",

    storedAt:
      input.storedAt
      ?? RELATION_FIXTURE_TIMES
        .stored,
  });
}


/**
 * Deterministic repository runtime fixture.
 *
 * A fresh runtime should be created per test to avoid coupling identifier,
 * version, or timestamp sequences across test cases.
 */
export function createRelationRepositoryRuntimeFixture():
  RelationRepositoryRuntime {

  let clock =
    Date.parse(
      RELATION_FIXTURE_TIMES
        .created,
    );

  let idSequence =
    0;

  let versionSequence =
    0;

  return Object.freeze({
    now:
      () => {
        const timestamp =
          new Date(
            clock,
          ).toISOString();

        clock +=
          1_000;

        return timestamp;
      },

    createId:
      (prefix: string) => {
        idSequence +=
          1;

        return `${prefix}_fixture_${idSequence}`;
      },

    createVersion:
      (prior: RelationRepositoryVersion | undefined) => {
        versionSequence +=
          1;

        return prior === undefined
          ? `fixture_version_${versionSequence}`
          : `${prior}_next_${versionSequence}`;
      },
  });
}


/**
 * Clone portable qualifier values.
 */
function clonePortableValue(
  value:
    ObservationValue,
): ObservationValue {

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
    return Object.freeze(
      value.map(
        clonePortableValue,
      ),
    );
  }

  return Object.freeze(
    Object.fromEntries(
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
    ),
  );
}


function frozenStrings<
  T extends string,
>(
  values:
    readonly T[],
): readonly T[] {

  return Object.freeze([
    ...values,
  ]);
}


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
