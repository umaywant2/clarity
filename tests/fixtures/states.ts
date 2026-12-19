/**
 * NIMMS / Test Fixtures
 * Canonical state fixtures.
 *
 * These fixtures provide deterministic, reusable state inputs and records
 * for repository, invariant, schema, and integration tests.
 *
 * Fixture principles:
 *
 *   - fixtures are structurally valid by default;
 *   - timestamps and identifiers are deterministic;
 *   - lifecycle status remains distinct from represented truth;
 *   - validity intervals remain explicit and half-open;
 *   - overlapping states remain separate records;
 *   - conflicting states remain unresolved;
 *   - predecessor references preserve lineage without implying causation;
 *   - observation references remain references rather than verification;
 *   - nested portable values are exercised;
 *   - unknown and custom vocabulary remain explicit;
 *   - callers receive fresh mutable-compatible fixture objects;
 *   - canonical records are frozen snapshots.
 *
 * Protected grammar:
 *
 *   fixture                 != fact
 *   state recorded          != state proven
 *   active                  != currently true
 *   inactive                != false
 *   historical              != invalid
 *   predecessor             != causal transition
 *   observation referenced  != observation verified
 *   later state             != more accurate state
 *   overlapping states      != automatic corruption
 */

import type {
  CreateStateInput,
  StateRecord,
  StateRepositoryRuntime,
  StateRepositoryVersion,
  StateSubject,
  StoredState,
} from "../../src/persistence/state-repository";

import {
  STATE_RECORD_TYPE,
  assertStateRecord,
} from "../../src/persistence/state-repository";

import type {
  ObservationValue,
} from "../../src/persistence/observation-repository";


/**
 * Stable fixture timestamps.
 */
export const STATE_FIXTURE_TIMES =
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

    stored:
      "2026-01-01T02:02:00.000Z",
  } as const);


/**
 * Stable fixture identities.
 */
export const STATE_FIXTURE_IDS =
  Object.freeze({
    observed:
      "state:observed-health-1",

    declared:
      "state:declared-health-1",

    conflicting:
      "state:declared-health-2",

    derived:
      "state:derived-readiness-1",

    operational:
      "state:operational-runtime-1",

    configuration:
      "state:configuration-1",

    availability:
      "state:availability-1",

    lifecycle:
      "state:lifecycle-1",

    historical:
      "state:historical-1",

    unknown:
      "state:unknown-1",

    custom:
      "state:custom-1",
  } as const);


/**
 * Stable referenced observation identities.
 */
export const STATE_FIXTURE_OBSERVATION_IDS =
  Object.freeze({
    healthAvailable:
      "observation:service-status-1",

    healthUnavailable:
      "observation:service-status-2",

    runtime:
      "observation:runtime-state-1",

    configuration:
      "observation:configuration-1",

    lifecycle:
      "observation:lifecycle-1",

    custom:
      "observation:custom-1",
  } as const);


/**
 * Shared state subjects.
 */
export function createFixtureServiceSubject():
  StateSubject {

  return {
    id:
      "service:fixture-api",

    kind:
      "service",

    label:
      "Fixture API service",
  };
}


export function createFixtureSystemSubject():
  StateSubject {

  return {
    id:
      "system:fixture",

    kind:
      "system",

    label:
      "Fixture system",
  };
}


export function createFixtureProjectSubject():
  StateSubject {

  return {
    id:
      "project:fixture",

    kind:
      "project",

    label:
      "Fixture project",
  };
}


export function createFixtureArtifactSubject():
  StateSubject {

  return {
    id:
      "artifact:fixture-report",

    kind:
      "artifact",

    label:
      "Fixture report",
  };
}


/**
 * Observed state fixture.
 *
 * The state is explicitly supported by an observation reference, but the
 * reference does not independently verify the represented condition.
 */
export function createObservedStateInput():
  CreateStateInput {

  return {
    status:
      "active",

    kind:
      "observed",

    subject:
      createFixtureServiceSubject(),

    scope:
      "runtime.health",

    key:
      "availability",

    value: {
      available:
        true,

      source:
        "health-observation",
    },

    description:
      "The fixture service is recorded as available.",

    rationale:
      "A fixture observation reports successful service health.",

    predecessorStateIds: [],

    observationIds: [
      STATE_FIXTURE_OBSERVATION_IDS
        .healthAvailable,
    ],

    validFrom:
      STATE_FIXTURE_TIMES
        .firstValidFrom,

    validUntil:
      STATE_FIXTURE_TIMES
        .firstValidUntil,

    tags: [
      "fixture",
      "observed",
      "availability",
    ],

    evidenceIds: [
      "evidence:fixture-health-check",
    ],

    assumptionIds: [
      "assumption:health-check-applicable",
    ],

    unknowns: [
      "External reachability is not independently represented.",
    ],

    conflicts: [],
  };
}


/**
 * Declared state fixture.
 *
 * This intentionally overlaps the observed-state fixture.
 */
export function createDeclaredStateInput():
  CreateStateInput {

  return {
    status:
      "active",

    kind:
      "declared",

    subject:
      createFixtureServiceSubject(),

    scope:
      "runtime.health",

    key:
      "availability",

    value: {
      available:
        false,

      source:
        "operator-declaration",
    },

    description:
      "An operator fixture declares the service unavailable.",

    rationale:
      "The declaration is retained independently of other overlapping state.",

    predecessorStateIds: [],

    observationIds: [
      STATE_FIXTURE_OBSERVATION_IDS
        .healthUnavailable,
    ],

    validFrom:
      STATE_FIXTURE_TIMES
        .secondValidFrom,

    validUntil:
      STATE_FIXTURE_TIMES
        .secondValidUntil,

    tags: [
      "fixture",
      "declared",
      "availability",
    ],

    evidenceIds: [
      "evidence:fixture-operator-declaration",
    ],

    assumptionIds: [],

    unknowns: [],

    conflicts: [
      "The declaration conflicts with the overlapping observed availability state.",
    ],
  };
}


/**
 * Explicitly conflicting state fixture.
 *
 * A conflict remains recorded rather than being resolved by fixture
 * ordering.
 */
export function createConflictingStateInput():
  CreateStateInput {

  return {
    status:
      "active",

    kind:
      "evaluated",

    subject:
      createFixtureServiceSubject(),

    scope:
      "runtime.health",

    key:
      "availability",

    value: {
      available:
        true,

      classification:
        "degraded-but-serving",
    },

    description:
      "An evaluation fixture records the service as degraded but available.",

    rationale:
      "Available fixture inputs support more than one compatible interpretation.",

    predecessorStateIds: [
      STATE_FIXTURE_IDS
        .declared,
    ],

    observationIds: [
      STATE_FIXTURE_OBSERVATION_IDS
        .healthAvailable,

      STATE_FIXTURE_OBSERVATION_IDS
        .healthUnavailable,
    ],

    validFrom:
      STATE_FIXTURE_TIMES
        .secondValidFrom,

    validUntil:
      STATE_FIXTURE_TIMES
        .secondValidUntil,

    tags: [
      "fixture",
      "evaluated",
      "conflict",
    ],

    evidenceIds: [
      "evidence:fixture-health-evaluation",
    ],

    assumptionIds: [
      "assumption:partial-service-counts-as-available",
    ],

    unknowns: [
      "The appropriate availability threshold remains unresolved.",
    ],

    conflicts: [
      "The referenced observations disagree about service availability.",
    ],
  };
}


/**
 * Derived state fixture.
 *
 * Derivation is classification metadata only. It does not make the
 * resulting state authoritative.
 */
export function createDerivedStateInput():
  CreateStateInput {

  return {
    status:
      "active",

    kind:
      "derived",

    subject:
      createFixtureSystemSubject(),

    scope:
      "reasoning.readiness",

    key:
      "ready",

    value:
      false,

    description:
      "A fixture derived state records the system as not ready.",

    rationale:
      "The represented readiness rule requires all declared dependencies to be available.",

    predecessorStateIds: [
      STATE_FIXTURE_IDS
        .observed,

      STATE_FIXTURE_IDS
        .declared,
    ],

    observationIds: [
      STATE_FIXTURE_OBSERVATION_IDS
        .healthAvailable,

      STATE_FIXTURE_OBSERVATION_IDS
        .healthUnavailable,
    ],

    validFrom:
      STATE_FIXTURE_TIMES
        .secondValidFrom,

    tags: [
      "fixture",
      "derived",
      "readiness",
    ],

    evidenceIds: [
      "evidence:fixture-readiness-evaluation",
    ],

    assumptionIds: [
      "assumption:all-dependencies-required",
    ],

    unknowns: [],

    conflicts: [
      "The underlying service availability evidence is conflicting.",
    ],
  };
}


/**
 * Nested operational-state fixture.
 *
 * This exercises defensive cloning and deep freezing of portable values.
 */
export function createOperationalStateInput():
  CreateStateInput {

  return {
    status:
      "active",

    kind:
      "operational",

    subject:
      createFixtureSystemSubject(),

    scope:
      "runtime.health",

    key:
      "status",

    value: {
      available:
        true,

      mode:
        "normal",

      checks: [
        {
          name:
            "database",

          passed:
            true,

          latencyMilliseconds:
            12,
        },
        {
          name:
            "queue",

          passed:
            true,

          latencyMilliseconds:
            8,
        },
      ],

      metadata: {
        region:
          "fixture-region",

        generation:
          1,

        maintenance:
          null,
      },
    },

    description:
      "A fixture operational state containing nested runtime data.",

    rationale:
      "The state exercises nested portable-value handling.",

    predecessorStateIds: [],

    observationIds: [
      STATE_FIXTURE_OBSERVATION_IDS
        .runtime,
    ],

    validFrom:
      STATE_FIXTURE_TIMES
        .firstValidFrom,

    tags: [
      "fixture",
      "operational",
      "runtime",
      "nested-value",
    ],

    evidenceIds: [
      "evidence:fixture-runtime-health",
    ],

    assumptionIds: [
      "assumption:runtime-monitor-complete",
    ],

    unknowns: [],

    conflicts: [],
  };
}


/**
 * Configuration state fixture.
 */
export function createConfigurationStateInput():
  CreateStateInput {

  return {
    status:
      "active",

    kind:
      "configuration",

    subject:
      createFixtureSystemSubject(),

    scope:
      "runtime.configuration",

    key:
      "queue-policy",

    value: {
      retries:
        3,

      backoff:
        "exponential",

      deadLetter:
        true,
    },

    description:
      "A fixture records one queue configuration state.",

    rationale:
      "The configuration is supplied explicitly for repository tests.",

    predecessorStateIds: [],

    observationIds: [
      STATE_FIXTURE_OBSERVATION_IDS
        .configuration,
    ],

    validFrom:
      STATE_FIXTURE_TIMES
        .firstValidFrom,

    tags: [
      "fixture",
      "configuration",
      "queue",
    ],

    evidenceIds: [
      "evidence:fixture-configuration",
    ],

    assumptionIds: [],

    unknowns: [],

    conflicts: [],
  };
}


/**
 * Availability-kind fixture.
 */
export function createAvailabilityStateInput():
  CreateStateInput {

  return {
    status:
      "inactive",

    kind:
      "availability",

    subject:
      createFixtureArtifactSubject(),

    scope:
      "artifact.access",

    key:
      "available",

    value:
      false,

    description:
      "The fixture artifact is recorded as unavailable within the declared scope.",

    rationale:
      "The fixture exercises availability kind independently from lifecycle status.",

    predecessorStateIds: [],

    observationIds: [],

    validFrom:
      STATE_FIXTURE_TIMES
        .firstValidFrom,

    validUntil:
      STATE_FIXTURE_TIMES
        .firstValidUntil,

    tags: [
      "fixture",
      "availability",
      "artifact",
    ],

    evidenceIds: [],

    assumptionIds: [],

    unknowns: [
      "The reason for unavailability is not represented.",
    ],

    conflicts: [],
  };
}


/**
 * Lifecycle-kind fixture.
 */
export function createLifecycleStateInput():
  CreateStateInput {

  return {
    status:
      "active",

    kind:
      "lifecycle",

    subject:
      createFixtureProjectSubject(),

    scope:
      "project.lifecycle",

    key:
      "phase",

    value:
      "validation",

    description:
      "The fixture project is recorded in the validation phase.",

    rationale:
      "A lifecycle observation explicitly identifies the represented phase.",

    predecessorStateIds: [
      STATE_FIXTURE_IDS
        .historical,
    ],

    observationIds: [
      STATE_FIXTURE_OBSERVATION_IDS
        .lifecycle,
    ],

    validFrom:
      STATE_FIXTURE_TIMES
        .thirdValidFrom,

    tags: [
      "fixture",
      "lifecycle",
      "project",
    ],

    evidenceIds: [
      "evidence:fixture-lifecycle",
    ],

    assumptionIds: [],

    unknowns: [],

    conflicts: [],
  };
}


/**
 * Historical state fixture.
 *
 * Historical is repository lifecycle metadata, not a declaration that the
 * represented value was false.
 */
export function createHistoricalStateInput():
  CreateStateInput {

  return {
    status:
      "historical",

    kind:
      "lifecycle",

    subject:
      createFixtureProjectSubject(),

    scope:
      "project.lifecycle",

    key:
      "phase",

    value:
      "implementation",

    description:
      "The fixture project previously recorded an implementation phase.",

    rationale:
      "The fixture preserves a bounded prior lifecycle declaration.",

    predecessorStateIds: [],

    observationIds: [],

    validFrom:
      STATE_FIXTURE_TIMES
        .firstValidFrom,

    validUntil:
      STATE_FIXTURE_TIMES
        .thirdValidFrom,

    tags: [
      "fixture",
      "historical",
      "lifecycle",
    ],

    evidenceIds: [
      "evidence:fixture-prior-lifecycle",
    ],

    assumptionIds: [],

    unknowns: [],

    conflicts: [],
  };
}


/**
 * Explicitly unknown state fixture.
 *
 * The canonical repository requires an explicit unknown whenever state
 * kind or status is unknown.
 */
export function createUnknownStateInput():
  CreateStateInput {

  return {
    status:
      "unknown",

    kind:
      "unknown",

    subject: {
      id:
        "external:fixture-unresolved-subject",

      kind:
        "unknown",

      label:
        "Unresolved fixture subject",
    },

    scope:
      "external.condition",

    key:
      "status",

    value:
      null,

    description:
      "A fixture state whose classification and lifecycle are unresolved.",

    rationale:
      "The available fixture material does not support a more specific state classification.",

    predecessorStateIds: [],

    observationIds: [],

    validFrom:
      STATE_FIXTURE_TIMES
        .thirdValidFrom,

    tags: [
      "fixture",
      "unknown",
    ],

    evidenceIds: [],

    assumptionIds: [],

    unknowns: [
      "The state kind is unresolved.",
      "The state lifecycle status is unresolved.",
      "The subject kind is unresolved.",
      "The represented value is unavailable.",
    ],

    conflicts: [],
  };
}


/**
 * Custom state and custom subject fixture.
 *
 * This protects both explicit customKind boundaries.
 */
export function createCustomStateInput():
  CreateStateInput {

  return {
    status:
      "active",

    kind:
      "custom",

    customKind:
      "resonance-regime",

    subject: {
      id:
        "subject:fixture-structural-system",

      kind:
        "custom",

      customKind:
        "structural-system",

      label:
        "Fixture structural system",
    },

    scope:
      "structural.resonance",

    key:
      "regime",

    value: {
      name:
        "coherent",

      dimensions: {
        awareness:
          true,

        alignment:
          true,

        coherence:
          true,

        clarity:
          true,

        continuity:
          true,
      },

      signals: [
        "stable",
        "bounded",
        "inspectable",
      ],
    },

    description:
      "A fixture custom structural state.",

    rationale:
      "The fixture exercises explicit extension vocabulary without promoting it to a universal state ontology.",

    predecessorStateIds: [],

    observationIds: [
      STATE_FIXTURE_OBSERVATION_IDS
        .custom,
    ],

    validFrom:
      STATE_FIXTURE_TIMES
        .thirdValidFrom,

    tags: [
      "fixture",
      "custom",
      "structural",
    ],

    evidenceIds: [
      "evidence:fixture-structural-state",
    ],

    assumptionIds: [
      "assumption:fixture-structural-mapping",
    ],

    unknowns: [],

    conflicts: [],
  };
}


/**
 * Standard state input set.
 *
 * Fresh fixture inputs are returned on every call so tests may safely
 * mutate their own copies.
 */
export function createStateInputs():
  readonly CreateStateInput[] {

  return [
    createObservedStateInput(),
    createDeclaredStateInput(),
    createConflictingStateInput(),
    createDerivedStateInput(),
    createOperationalStateInput(),
    createConfigurationStateInput(),
    createAvailabilityStateInput(),
    createLifecycleStateInput(),
    createHistoricalStateInput(),
    createUnknownStateInput(),
    createCustomStateInput(),
  ];
}


/**
 * Materialize one complete fixture record.
 *
 * This helper is for tests requiring StateRecord directly rather than
 * passing creation input through StateRepository.
 */
export function createStateRecordFixture(
  input:
    {
      readonly id?:
        string;

      readonly source?:
        CreateStateInput;

      readonly createdAt?:
        string;

      readonly updatedAt?:
        string;
    } = {},
): StateRecord {

  const source =
    input.source
    ?? createOperationalStateInput();

  const createdAt =
    input.createdAt
    ?? STATE_FIXTURE_TIMES
      .created;

  const updatedAt =
    input.updatedAt
    ?? createdAt;

  const state:
    StateRecord = {
    id:
      input.id
      ?? STATE_FIXTURE_IDS
        .operational,

    type:
      STATE_RECORD_TYPE,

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

    subject:
      deepFreeze({
        ...source.subject,
      }),

    scope:
      source.scope,

    key:
      source.key,

    value:
      clonePortableValue(
        source.value,
      ),

    description:
      source.description,

    rationale:
      source.rationale,

    predecessorStateIds:
      frozenStrings(
        source.predecessorStateIds
        ?? [],
      ),

    observationIds:
      frozenStrings(
        source.observationIds
        ?? [],
      ),

    validFrom:
      source.validFrom,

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
          "operation:fixture-state",
      }),

    createdAt,

    updatedAt,
  };

  assertStateRecord(
    state,
  );

  return deepFreeze(
    state,
  );
}


/**
 * Create complete records for the common state shapes.
 */
export function createStateRecordFixtures():
  readonly StateRecord[] {

  return Object.freeze([
    createStateRecordFixture({
      id:
        STATE_FIXTURE_IDS
          .observed,

      source:
        createObservedStateInput(),
    }),

    createStateRecordFixture({
      id:
        STATE_FIXTURE_IDS
          .declared,

      source:
        createDeclaredStateInput(),
    }),

    createStateRecordFixture({
      id:
        STATE_FIXTURE_IDS
          .conflicting,

      source:
        createConflictingStateInput(),
    }),

    createStateRecordFixture({
      id:
        STATE_FIXTURE_IDS
          .derived,

      source:
        createDerivedStateInput(),
    }),

    createStateRecordFixture({
      id:
        STATE_FIXTURE_IDS
          .operational,

      source:
        createOperationalStateInput(),
    }),

    createStateRecordFixture({
      id:
        STATE_FIXTURE_IDS
          .configuration,

      source:
        createConfigurationStateInput(),
    }),

    createStateRecordFixture({
      id:
        STATE_FIXTURE_IDS
          .availability,

      source:
        createAvailabilityStateInput(),
    }),

    createStateRecordFixture({
      id:
        STATE_FIXTURE_IDS
          .lifecycle,

      source:
        createLifecycleStateInput(),
    }),

    createStateRecordFixture({
      id:
        STATE_FIXTURE_IDS
          .historical,

      source:
        createHistoricalStateInput(),
    }),

    createStateRecordFixture({
      id:
        STATE_FIXTURE_IDS
          .unknown,

      source:
        createUnknownStateInput(),
    }),

    createStateRecordFixture({
      id:
        STATE_FIXTURE_IDS
          .custom,

      source:
        createCustomStateInput(),
    }),
  ]);
}


/**
 * Create one stored-state fixture.
 *
 * Repository version and storedAt remain separate from state validity and
 * semantic record timestamps.
 */
export function createStoredStateFixture(
  input:
    {
      readonly state?:
        StateRecord;

      readonly version?:
        string;

      readonly storedAt?:
        string;
    } = {},
): StoredState {

  return deepFreeze({
    state:
      input.state
      ?? createStateRecordFixture(),

    version:
      input.version
      ?? "version_fixture_1",

    storedAt:
      input.storedAt
      ?? STATE_FIXTURE_TIMES
        .stored,
  });
}


/**
 * Deterministic repository runtime fixture.
 *
 * Create a fresh runtime per test so timestamp, identifier, and version
 * sequences remain local to that test.
 */
export function createStateRepositoryRuntimeFixture():
  StateRepositoryRuntime {

  let clock =
    Date.parse(
      STATE_FIXTURE_TIMES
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
      (prior: StateRepositoryVersion | undefined) => {
        versionSequence +=
          1;

        return prior === undefined
          ? `fixture_version_${versionSequence}`
          : `${prior}_next_${versionSequence}`;
      },
  });
}


/**
 * Clone portable fixture values.
 *
 * Canonical fixture records are snapshots and must not retain mutable
 * nested values from their creation input.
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
