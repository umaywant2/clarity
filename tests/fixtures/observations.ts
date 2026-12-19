/**
 * NIMMS / Test Fixtures
 * Canonical observation fixtures.
 *
 * These fixtures provide deterministic, reusable observation inputs and
 * records for repository, invariant, schema, and integration tests.
 *
 * Fixture principles:
 *
 *   - fixtures are structurally valid by default;
 *   - timestamps and identifiers are deterministic;
 *   - semantic differences remain explicit;
 *   - conflicting observations remain separate observations;
 *   - unknown provenance remains explicit;
 *   - nested portable values are exercised;
 *   - custom vocabulary is represented explicitly;
 *   - callers receive fresh mutable-compatible fixture objects;
 *   - canonical records are frozen snapshots.
 *
 * Protected grammar:
 *
 *   fixture                != fact
 *   observation            != truth
 *   source identified      != source trusted
 *   same value             != same provenance
 *   conflicting value      != conflict resolved
 *   unknown source         != invalid source
 *   later observation      != more accurate observation
 */

import type {
  CreateObservationInput,
  ObservationRecord,
  ObservationRepositoryRuntime,
  ObservationRepositoryVersion,
  ObservationValue,
  StoredObservation,
} from "../../src/persistence/observation-repository";

import {
  OBSERVATION_RECORD_TYPE,
  assertObservationRecord,
} from "../../src/persistence/observation-repository";


/**
 * Stable fixture timestamps.
 */
export const OBSERVATION_FIXTURE_TIMES =
  Object.freeze({
    firstObserved:
      "2026-01-01T00:00:00.000Z",

    secondObserved:
      "2026-01-01T00:05:00.000Z",

    thirdObserved:
      "2026-01-01T00:10:00.000Z",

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
export const OBSERVATION_FIXTURE_IDS =
  Object.freeze({
    measurement:
      "observation:temperature-1",

    statement:
      "observation:service-status-1",

    conflictingStatement:
      "observation:service-status-2",

    nestedState:
      "observation:runtime-state-1",

    unknownSource:
      "observation:unknown-source-1",

    custom:
      "observation:custom-1",
  } as const);


/**
 * Shared system subject.
 */
export function createSystemSubject() {
  return {
    id:
      "system:fixture",

    kind:
      "system" as const,

    label:
      "Fixture system",
  };
}


/**
 * Shared artifact subject.
 */
export function createArtifactSubject() {
  return {
    id:
      "artifact:fixture-report",

    kind:
      "artifact" as const,

    label:
      "Fixture report",
  };
}


/**
 * Measurement fixture.
 *
 * This exercises a numeric portable value and explicit sensor
 * provenance.
 */
export function createTemperatureObservationInput():
  CreateObservationInput {

  return {
    kind:
      "measurement",

    subject:
      createSystemSubject(),

    key:
      "temperature.celsius",

    value:
      21.5,

    description:
      "A fixture temperature measurement.",

    source: {
      kind:
        "sensor",

      id:
        "sensor:fixture-temperature",

      providerReference:
        "fixture-sensor-provider",
    },

    observedAt:
      OBSERVATION_FIXTURE_TIMES
        .firstObserved,

    tags: [
      "fixture",
      "temperature",
      "measurement",
    ],

    evidenceIds: [
      "evidence:temperature-reading-1",
    ],

    assumptionIds: [
      "assumption:sensor-calibrated",
    ],

    unknowns: [
      "Fixture data does not establish real sensor accuracy.",
    ],

    conflicts: [],
  };
}


/**
 * Supported-looking statement fixture.
 *
 * The fixture wording may describe availability, but the repository does
 * not promote this observation into verified system state.
 */
export function createAvailableStatementInput():
  CreateObservationInput {

  return {
    kind:
      "statement",

    subject:
      createSystemSubject(),

    key:
      "service.availability",

    value:
      "available",

    description:
      "A fixture statement reports the service as available.",

    source: {
      kind:
        "service",

      id:
        "service:fixture-health",

      operationReference:
        "operation:fixture-health-check",
    },

    observedAt:
      OBSERVATION_FIXTURE_TIMES
        .firstObserved,

    tags: [
      "fixture",
      "availability",
      "service",
    ],

    evidenceIds: [
      "evidence:health-check-available",
    ],

    assumptionIds: [],

    unknowns: [],

    conflicts: [],
  };
}


/**
 * Conflicting statement fixture.
 *
 * It intentionally has the same subject and key as the availability
 * fixture but a different value and provenance.
 */
export function createUnavailableStatementInput():
  CreateObservationInput {

  return {
    kind:
      "statement",

    subject:
      createSystemSubject(),

    key:
      "service.availability",

    value:
      "unavailable",

    description:
      "A later fixture statement reports the service as unavailable.",

    source: {
      kind:
        "message",

      id:
        "message:fixture-operator-report",
    },

    observedAt:
      OBSERVATION_FIXTURE_TIMES
        .secondObserved,

    tags: [
      "fixture",
      "availability",
      "service",
    ],

    evidenceIds: [
      "evidence:operator-report-unavailable",
    ],

    assumptionIds: [],

    unknowns: [],

    conflicts: [
      "This observation conflicts with the earlier available fixture.",
    ],
  };
}


/**
 * Nested portable-value fixture.
 *
 * This exercises object and array cloning/freezing in the repository.
 */
export function createNestedStateObservationInput():
  CreateObservationInput {

  return {
    kind:
      "state",

    subject:
      createSystemSubject(),

    key:
      "runtime.health",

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
      "A fixture observation containing nested runtime-health data.",

    source: {
      kind:
        "system",

      id:
        "system:fixture-monitor",
    },

    observedAt:
      OBSERVATION_FIXTURE_TIMES
        .secondObserved,

    tags: [
      "fixture",
      "runtime",
      "nested-value",
    ],

    evidenceIds: [
      "evidence:runtime-health-1",
    ],

    assumptionIds: [
      "assumption:monitor-report-complete",
    ],

    unknowns: [],

    conflicts: [],
  };
}


/**
 * Explicitly unknown-source fixture.
 *
 * Unknown provenance is still structurally valid. It remains unknown
 * rather than being silently upgraded to a trusted source.
 */
export function createUnknownSourceObservationInput():
  CreateObservationInput {

  return {
    kind:
      "classification",

    subject:
      createArtifactSubject(),

    key:
      "document.category",

    value:
      "technical",

    description:
      "A fixture classification with unresolved source provenance.",

    source: {
      kind:
        "unknown",
    },

    observedAt:
      OBSERVATION_FIXTURE_TIMES
        .thirdObserved,

    tags: [
      "fixture",
      "classification",
      "unknown-source",
    ],

    evidenceIds: [],

    assumptionIds: [],

    unknowns: [
      "The source of this fixture classification is unknown.",
    ],

    conflicts: [],
  };
}


/**
 * Custom observation fixture.
 *
 * This protects the explicit customKind boundary.
 */
export function createCustomObservationInput():
  CreateObservationInput {

  return {
    kind:
      "custom",

    customKind:
      "structural-signal",

    subject: {
      id:
        "subject:fixture-custom",

      kind:
        "custom",

      customKind:
        "structural-system",

      label:
        "Fixture structural subject",
    },

    key:
      "signal.pattern",

    value: {
      pattern:
        "triadic",

      components: [
        "a",
        "b",
        "c",
      ],

      detected:
        true,
    },

    description:
      "A fixture custom structural observation.",

    source: {
      kind:
        "evaluation",

      id:
        "evaluation:fixture-structural",
    },

    observedAt:
      OBSERVATION_FIXTURE_TIMES
        .thirdObserved,

    tags: [
      "fixture",
      "custom",
      "structural",
    ],

    evidenceIds: [
      "evidence:structural-signal-1",
    ],

    assumptionIds: [],

    unknowns: [],

    conflicts: [],
  };
}


/**
 * Standard fixture set for repository query tests.
 *
 * Fresh fixtures are returned on every call so tests may mutate their
 * own input without contaminating another test.
 */
export function createObservationInputs():
  readonly CreateObservationInput[] {

  return [
    createTemperatureObservationInput(),
    createAvailableStatementInput(),
    createUnavailableStatementInput(),
    createNestedStateObservationInput(),
    createUnknownSourceObservationInput(),
    createCustomObservationInput(),
  ];
}


/**
 * Materialize one complete fixture record.
 *
 * This helper is for tests requiring an ObservationRecord directly rather
 * than repository creation input.
 */
export function createObservationRecordFixture(
  input:
    {
      readonly id?:
        string;

      readonly source?:
        CreateObservationInput;

      readonly createdAt?:
        string;

      readonly updatedAt?:
        string;
    } = {},
): ObservationRecord {

  const source =
    input.source
    ?? createNestedStateObservationInput();

  const createdAt =
    input.createdAt
    ?? OBSERVATION_FIXTURE_TIMES
      .created;

  const updatedAt =
    input.updatedAt
    ?? createdAt;

  const record:
    ObservationRecord = {
    id:
      input.id
      ?? OBSERVATION_FIXTURE_IDS
        .nestedState,

    type:
      OBSERVATION_RECORD_TYPE,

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

    key:
      source.key,

    value:
      cloneObservationValue(
        source.value,
      ),

    description:
      source.description,

    source:
      deepFreeze({
        ...source.source,
      }),

    observedAt:
      source.observedAt,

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
          "operation:fixture-observation",
      }),

    createdAt,

    updatedAt,
  };

  assertObservationRecord(
    record,
  );

  return deepFreeze(
    record,
  );
}


/**
 * Create a fixture record for each common observation shape.
 */
export function createObservationRecordFixtures():
  readonly ObservationRecord[] {

  return Object.freeze([
    createObservationRecordFixture({
      id:
        OBSERVATION_FIXTURE_IDS
          .measurement,

      source:
        createTemperatureObservationInput(),
    }),

    createObservationRecordFixture({
      id:
        OBSERVATION_FIXTURE_IDS
          .statement,

      source:
        createAvailableStatementInput(),
    }),

    createObservationRecordFixture({
      id:
        OBSERVATION_FIXTURE_IDS
          .conflictingStatement,

      source:
        createUnavailableStatementInput(),
    }),

    createObservationRecordFixture({
      id:
        OBSERVATION_FIXTURE_IDS
          .nestedState,

      source:
        createNestedStateObservationInput(),
    }),

    createObservationRecordFixture({
      id:
        OBSERVATION_FIXTURE_IDS
          .unknownSource,

      source:
        createUnknownSourceObservationInput(),
    }),

    createObservationRecordFixture({
      id:
        OBSERVATION_FIXTURE_IDS
          .custom,

      source:
        createCustomObservationInput(),
    }),
  ]);
}


/**
 * Create one stored-observation fixture.
 *
 * Repository version and storedAt are deliberately separate from the
 * semantic observation timestamps.
 */
export function createStoredObservationFixture(
  input:
    {
      readonly observation?:
        ObservationRecord;

      readonly version?:
        string;

      readonly storedAt?:
        string;
    } = {},
): StoredObservation {

  return deepFreeze({
    observation:
      input.observation
      ?? createObservationRecordFixture(),

    version:
      input.version
      ?? "version_fixture_1",

    storedAt:
      input.storedAt
      ?? OBSERVATION_FIXTURE_TIMES
        .stored,
  });
}


/**
 * Deterministic repository runtime fixture.
 *
 * A fresh runtime should be created per test to avoid sequence coupling
 * across test cases.
 */
export function createObservationRepositoryRuntimeFixture():
  ObservationRepositoryRuntime {

  let clock =
    Date.parse(
      OBSERVATION_FIXTURE_TIMES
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
      (prior: ObservationRepositoryVersion | undefined) => {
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
 * Fixture input factories intentionally return fresh values so individual
 * tests can mutate input data without cross-test contamination.
 */
function cloneObservationValue(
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
        cloneObservationValue,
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
          cloneObservationValue(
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
