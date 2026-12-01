/**
 * NIMMS / Telemetry
 * Canonical metric boundary.
 *
 * A metric definition describes one measurable quantity. A metric
 * observation records one supplied measurement. A metric snapshot
 * deterministically aggregates compatible observations.
 *
 * It preserves:
 *
 *   - stable metric identity and name;
 *   - explicit metric kind and numeric unit;
 *   - explicit dimensions;
 *   - immutable observations;
 *   - explicit observation timestamps;
 *   - optional source-event references;
 *   - deterministic counter, gauge, and histogram aggregation;
 *   - histogram boundaries and bucket counts;
 *   - reasoning attribution;
 *   - evidence, assumptions, unknowns, and conflicts.
 *
 * It does NOT:
 *
 *   - collect measurements automatically;
 *   - export metrics;
 *   - persist metrics;
 *   - maintain ambient global state;
 *   - infer measurements from event names;
 *   - prove measurement accuracy;
 *   - interpret system health;
 *   - establish service-level objectives;
 *   - establish alert thresholds;
 *   - authenticate producers;
 *   - authorize observation;
 *   - silently collect personal information;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   metric defined          != metric observed
 *   metric observed         != measurement verified
 *   value recorded          != value accurate
 *   counter increased       != work completed
 *   gauge changed           != cause established
 *   histogram aggregated    != distribution explained
 *   source event referenced != source event verified
 *   dimension present       != grouping appropriate
 *   snapshot created        != snapshot exported
 *   metric present          != tracking consent
 */

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";

import type {
  ToolValue,
} from "../tools/tool";

import {
  isToolValue,
} from "../tools/tool";

import type {
  TelemetryEvent,
  TelemetryEventId,
  TelemetryEventRuntime,
} from "./events";

import {
  assertTelemetryEvent,
} from "./events";


/**
 * Structural discriminators.
 */
export const METRIC_DEFINITION_TYPE =
  "nimms-metric-definition" as const;


export const METRIC_OBSERVATION_TYPE =
  "nimms-metric-observation" as const;


export const METRIC_SNAPSHOT_TYPE =
  "nimms-metric-snapshot" as const;


/**
 * Stable identities.
 */
export type MetricId =
  string;


export type MetricObservationId =
  string;


export type MetricSnapshotId =
  string;


/**
 * Metric kinds.
 *
 * Counter observations represent non-negative increments.
 * Gauge observations represent directly observed values.
 * Histogram observations represent samples assigned to explicit buckets.
 */
export const METRIC_KINDS =
  Object.freeze([
    "counter",
    "gauge",
    "histogram",
  ] as const);


export type MetricKind =
  typeof METRIC_KINDS[number];


/**
 * Common units.
 *
 * Unit is descriptive metadata. No automatic conversion is performed.
 */
export const METRIC_UNITS =
  Object.freeze([
    "count",
    "ratio",
    "percent",
    "seconds",
    "milliseconds",
    "microseconds",
    "nanoseconds",
    "bytes",
    "kilobytes",
    "megabytes",
    "requests",
    "operations",
    "messages",
    "tokens",
    "custom",
    "unknown",
  ] as const);


export type MetricUnit =
  typeof METRIC_UNITS[number];


/**
 * Portable metric dimensions.
 *
 * Dimensions intentionally permit only scalar values. Nested structures
 * create unstable or unexpectedly high-cardinality identities.
 */
export type MetricDimensionValue =
  | string
  | number
  | boolean;


export type MetricDimensions =
  Readonly<
    Record<
      string,
      MetricDimensionValue
    >
  >;


/**
 * Canonical immutable metric definition.
 */
export interface MetricDefinition {
  readonly id:
    MetricId;

  readonly type:
    typeof METRIC_DEFINITION_TYPE;

  /**
   * Stable structural name.
   *
   * Examples:
   *
   *   tool.execution.count
   *   tool.execution.duration
   *   queue.delivery.attempts
   *   model.request.tokens
   */
  readonly name:
    string;

  readonly title:
    string;

  readonly description:
    string;

  readonly kind:
    MetricKind;

  readonly unit:
    MetricUnit;

  /**
   * Required when unit is custom.
   */
  readonly customUnit?:
    string;

  /**
   * Ordered histogram upper boundaries.
   *
   * Required for histograms and forbidden for counters and gauges.
   * The implicit final bucket represents values greater than the final
   * explicit boundary.
   */
  readonly boundaries?:
    readonly number[];

  /**
   * Declared dimension keys.
   *
   * Observations may use only these keys.
   */
  readonly dimensionKeys:
    readonly string[];

  readonly unknowns:
    readonly string[];
}


/**
 * Definition construction input.
 */
export interface CreateMetricDefinitionInput {
  readonly id:
    MetricId;

  readonly name:
    string;

  readonly title:
    string;

  readonly description:
    string;

  readonly kind:
    MetricKind;

  readonly unit:
    MetricUnit;

  readonly customUnit?:
    string;

  readonly boundaries?:
    readonly number[];

  readonly dimensionKeys?:
    readonly string[];

  readonly unknowns?:
    readonly string[];
}


/**
 * Canonical immutable metric observation.
 */
export interface MetricObservation {
  readonly id:
    MetricObservationId;

  readonly type:
    typeof METRIC_OBSERVATION_TYPE;

  readonly metricId:
    MetricId;

  readonly metricName:
    string;

  readonly kind:
    MetricKind;

  /**
   * Counter: non-negative increment.
   * Gauge: directly observed finite value.
   * Histogram: one finite sample.
   */
  readonly value:
    number;

  readonly dimensions:
    MetricDimensions;

  readonly sourceEventId?:
    TelemetryEventId;

  readonly attribution:
    ReasoningAttribution;

  readonly observedAt:
    string;

  readonly recordedAt:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Observation construction input.
 */
export interface CreateMetricObservationInput {
  readonly value:
    number;

  readonly dimensions?:
    MetricDimensions;

  readonly sourceEvent?:
    TelemetryEvent;

  readonly observedAt?:
    string;

  readonly evidenceIds?:
    readonly string[];

  readonly assumptionIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];
}


/**
 * Histogram bucket.
 */
export interface MetricHistogramBucket {
  /**
   * Inclusive upper boundary.
   *
   * Undefined identifies the implicit positive-infinity bucket.
   */
  readonly upperBound?:
    number;

  /**
   * Number of observations assigned directly to this bucket.
   */
  readonly count:
    number;

  /**
   * Number of observations at or below this boundary.
   */
  readonly cumulativeCount:
    number;
}


/**
 * Canonical immutable aggregation snapshot.
 */
export interface MetricSnapshot {
  readonly id:
    MetricSnapshotId;

  readonly type:
    typeof METRIC_SNAPSHOT_TYPE;

  readonly metricId:
    MetricId;

  readonly metricName:
    string;

  readonly kind:
    MetricKind;

  readonly unit:
    MetricUnit;

  readonly customUnit?:
    string;

  readonly dimensions:
    MetricDimensions;

  readonly observationIds:
    readonly MetricObservationId[];

  readonly count:
    number;

  readonly sum:
    number;

  readonly minimum?:
    number;

  readonly maximum?:
    number;

  /**
   * Gauge value from the chronologically latest observation.
   */
  readonly latest?:
    number;

  readonly buckets?:
    readonly MetricHistogramBucket[];

  readonly periodStart:
    string;

  readonly periodEnd:
    string;

  readonly createdAt:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Snapshot creation options.
 */
export interface CreateMetricSnapshotOptions {
  /**
   * Optional exact dimension filter.
   *
   * When omitted, all observations must already have identical
   * dimensions. This prevents accidental cross-dimension aggregation.
   */
  readonly dimensions?:
    MetricDimensions;

  readonly runtime?:
    Partial<
      TelemetryEventRuntime
    >;
}


/**
 * Create one canonical metric definition.
 */
export function createMetricDefinition(
  input:
    CreateMetricDefinitionInput,
): MetricDefinition {
  validateDefinitionInput(
    input,
  );

  const definition:
    MetricDefinition = {
    id:
      input.id,

    type:
      METRIC_DEFINITION_TYPE,

    name:
      input.name,

    title:
      input.title,

    description:
      input.description,

    kind:
      input.kind,

    unit:
      input.unit,

    ...(input.customUnit !== undefined
      ? {
          customUnit:
            input.customUnit,
        }
      : {}),

    ...(input.boundaries !== undefined
      ? {
          boundaries:
            Object.freeze([
              ...input.boundaries,
            ]),
        }
      : {}),

    dimensionKeys:
      Object.freeze([
        ...(input.dimensionKeys
          ?? []),
      ]),

    unknowns:
      uniqueStrings(
        input.unknowns
        ?? [],
      ),
  };

  assertMetricDefinition(
    definition,
  );

  return deepFreeze(
    definition,
  );
}


/**
 * Create one immutable metric observation.
 *
 * This records a supplied measurement only. It does not collect, verify,
 * persist, or export the measurement.
 */
export function createMetricObservation(
  definition:
    MetricDefinition,

  input:
    CreateMetricObservationInput,

  attribution:
    ReasoningAttribution,

  runtimeInput?:
    Partial<
      TelemetryEventRuntime
    >,
): MetricObservation {
  assertMetricDefinition(
    definition,
  );

  validateObservationInput(
    input,
  );

  validateAttribution(
    attribution,
  );

  const dimensions =
    freezeDimensions(
      input.dimensions
      ?? {},
    );

  validateDimensionsForDefinition(
    dimensions,
    definition,
  );

  validateMetricValue(
    input.value,
    definition.kind,
  );

  if (
    input.sourceEvent !== undefined
  ) {
    assertTelemetryEvent(
      input.sourceEvent,
    );
  }

  const runtime =
    createRuntime(
      runtimeInput,
    );

  const recordedAt =
    runtime.now();

  validateTimestamp(
    recordedAt,
    "metricObservation.recordedAt",
  );

  const observedAt =
    input.observedAt
    ?? input.sourceEvent?.occurredAt
    ?? recordedAt;

  validateTimestamp(
    observedAt,
    "metricObservation.observedAt",
  );

  if (
    Date.parse(
      observedAt,
    ) > Date.parse(
      recordedAt,
    )
  ) {
    throw metricError(
      "INVALID_METRIC_OBSERVATION_TIME",
      "Metric observedAt cannot follow recordedAt.",
    );
  }

  const observation:
    MetricObservation = {
    id:
      createRuntimeId(
        runtime,
        "metric_observation",
      ),

    type:
      METRIC_OBSERVATION_TYPE,

    metricId:
      definition.id,

    metricName:
      definition.name,

    kind:
      definition.kind,

    value:
      input.value,

    dimensions,

    ...(input.sourceEvent !== undefined
      ? {
          sourceEventId:
            input.sourceEvent.id,
        }
      : {}),

    attribution:
      freezeAttribution(
        attribution,
      ),

    observedAt,

    recordedAt,

    evidenceIds:
      uniqueStrings([
        ...(input.sourceEvent?.evidenceIds
          ?? []),
        ...(input.evidenceIds
          ?? []),
      ]),

    assumptionIds:
      uniqueStrings([
        ...(input.sourceEvent?.assumptionIds
          ?? []),
        ...(input.assumptionIds
          ?? []),
      ]),

    unknowns:
      uniqueStrings([
        ...(input.sourceEvent?.unknowns
          ?? []),
        ...(input.unknowns
          ?? []),
      ]),

    conflicts:
      uniqueStrings([
        ...(input.sourceEvent?.conflicts
          ?? []),
        ...(input.conflicts
          ?? []),
      ]),
  };

  assertMetricObservation(
    observation,
  );

  return deepFreeze(
    observation,
  );
}


/**
 * Aggregate compatible observations into one immutable snapshot.
 *
 * Counter snapshots sum increments.
 * Gauge snapshots expose count, sum, minimum, maximum, and latest.
 * Histogram snapshots expose count, sum, minimum, maximum, and buckets.
 */
export function createMetricSnapshot(
  definition:
    MetricDefinition,

  observations:
    readonly MetricObservation[],

  options:
    CreateMetricSnapshotOptions = {},
): MetricSnapshot {
  assertMetricDefinition(
    definition,
  );

  validateSnapshotOptions(
    options,
  );

  if (
    !Array.isArray(
      observations,
    )
    || observations.length === 0
  ) {
    throw metricError(
      "EMPTY_METRIC_OBSERVATIONS",
      "Metric snapshot requires at least one observation.",
    );
  }

  for (
    const observation
    of observations
  ) {
    assertMetricObservation(
      observation,
    );

    if (
      observation.metricId
        !== definition.id
      || observation.metricName
        !== definition.name
      || observation.kind
        !== definition.kind
    ) {
      throw metricError(
        "INCOMPATIBLE_METRIC_OBSERVATION",
        "Metric observation does not match the supplied definition.",
      );
    }
  }

  const selected =
    options.dimensions !== undefined
      ? observations.filter(
          observation =>
            dimensionsEqual(
              observation.dimensions,
              options.dimensions
                as MetricDimensions,
            ),
        )
      : [...observations];

  if (
    selected.length === 0
  ) {
    throw metricError(
      "EMPTY_METRIC_OBSERVATIONS",
      "No observations match the requested dimensions.",
    );
  }

  const dimensions =
    options.dimensions !== undefined
      ? freezeDimensions(
          options.dimensions,
        )
      : freezeDimensions(
          selected[0].dimensions,
        );

  validateDimensionsForDefinition(
    dimensions,
    definition,
  );

  for (
    const observation
    of selected
  ) {
    if (
      !dimensionsEqual(
        observation.dimensions,
        dimensions,
      )
    ) {
      throw metricError(
        "MIXED_METRIC_DIMENSIONS",
        "Metric snapshot cannot aggregate different dimension sets implicitly.",
      );
    }
  }

  const ordered =
    [...selected].sort(
      (
        left,
        right,
      ) => {
        const timeDifference =
          Date.parse(
            left.observedAt,
          )
          - Date.parse(
              right.observedAt,
            );

        return timeDifference !== 0
          ? timeDifference
          : left.id.localeCompare(
              right.id,
            );
      },
    );

  const values =
    ordered.map(
      observation =>
        observation.value,
    );

  const runtime =
    createRuntime(
      options.runtime,
    );

  const createdAt =
    runtime.now();

  validateTimestamp(
    createdAt,
    "metricSnapshot.createdAt",
  );

  const snapshot:
    MetricSnapshot = {
    id:
      createRuntimeId(
        runtime,
        "metric_snapshot",
      ),

    type:
      METRIC_SNAPSHOT_TYPE,

    metricId:
      definition.id,

    metricName:
      definition.name,

    kind:
      definition.kind,

    unit:
      definition.unit,

    ...(definition.customUnit !== undefined
      ? {
          customUnit:
            definition.customUnit,
        }
      : {}),

    dimensions,

    observationIds:
      Object.freeze(
        ordered.map(
          observation =>
            observation.id,
        ),
      ),

    count:
      ordered.length,

    sum:
      values.reduce(
        (
          total,
          value,
        ) =>
          total + value,
        0,
      ),

    minimum:
      Math.min(
        ...values,
      ),

    maximum:
      Math.max(
        ...values,
      ),

    ...(definition.kind === "gauge"
      ? {
          latest:
            ordered[
              ordered.length - 1
            ].value,
        }
      : {}),

    ...(definition.kind === "histogram"
      ? {
          buckets:
            createHistogramBuckets(
              values,
              definition.boundaries
              ?? [],
            ),
        }
      : {}),

    periodStart:
      ordered[0].observedAt,

    periodEnd:
      ordered[
        ordered.length - 1
      ].observedAt,

    createdAt,

    evidenceIds:
      uniqueStrings(
        ordered.flatMap(
          observation =>
            observation.evidenceIds,
        ),
      ),

    assumptionIds:
      uniqueStrings(
        ordered.flatMap(
          observation =>
            observation.assumptionIds,
        ),
      ),

    unknowns:
      uniqueStrings(
        ordered.flatMap(
          observation =>
            observation.unknowns,
        ),
      ),

    conflicts:
      uniqueStrings(
        ordered.flatMap(
          observation =>
            observation.conflicts,
        ),
      ),
  };

  assertMetricSnapshot(
    snapshot,
  );

  return deepFreeze(
    snapshot,
  );
}


/**
 * Return whether an observation belongs to a definition.
 */
export function metricObservationMatchesDefinition(
  observation:
    MetricObservation,

  definition:
    MetricDefinition,
): boolean {
  assertMetricObservation(
    observation,
  );

  assertMetricDefinition(
    definition,
  );

  return (
    observation.metricId
      === definition.id
    && observation.metricName
      === definition.name
    && observation.kind
      === definition.kind
  );
}


/**
 * Return whether a snapshot contains one observation.
 */
export function metricSnapshotContainsObservation(
  snapshot:
    MetricSnapshot,

  observation:
    MetricObservation,
): boolean {
  assertMetricSnapshot(
    snapshot,
  );

  assertMetricObservation(
    observation,
  );

  return snapshot.observationIds
    .includes(
      observation.id,
    );
}


/**
 * Validate one metric definition.
 */
export function assertMetricDefinition(
  value:
    unknown,
): asserts value is MetricDefinition {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw metricError(
      "INVALID_METRIC_DEFINITION",
      "Metric definition must be an ordinary object.",
    );
  }

  if (
    value.type !== METRIC_DEFINITION_TYPE
  ) {
    throw metricError(
      "INVALID_METRIC_DEFINITION_TYPE",
      "Metric definition has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "metricDefinition.id",
  );

  validateMetricName(
    value.name,
  );

  validateRequiredString(
    value.title,
    "metricDefinition.title",
  );

  validateRequiredString(
    value.description,
    "metricDefinition.description",
  );

  if (
    !isMetricKind(
      value.kind,
    )
  ) {
    throw metricError(
      "INVALID_METRIC_KIND",
      "Metric definition has an unsupported kind.",
    );
  }

  if (
    !isMetricUnit(
      value.unit,
    )
  ) {
    throw metricError(
      "INVALID_METRIC_UNIT",
      "Metric definition has an unsupported unit.",
    );
  }

  validateCustomVocabulary(
    value.unit,
    value.customUnit,
    "metricDefinition.customUnit",
  );

  validateBoundaries(
    value.boundaries,
    value.kind,
  );

  validateStructuralNameCollection(
    value.dimensionKeys,
    "metricDefinition.dimensionKeys",
  );

  validateStringCollection(
    value.unknowns,
    "metricDefinition.unknowns",
  );

  if (
    value.unit === "unknown"
    && value.unknowns.length === 0
  ) {
    throw metricError(
      "UNKNOWN_METRIC_WITHOUT_UNKNOWN",
      "Unknown metric unit requires an explicit unknown.",
    );
  }
}


/**
 * Non-throwing definition guard.
 */
export function isMetricDefinition(
  value:
    unknown,
): value is MetricDefinition {
  try {
    assertMetricDefinition(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate one metric observation.
 */
export function assertMetricObservation(
  value:
    unknown,
): asserts value is MetricObservation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw metricError(
      "INVALID_METRIC_OBSERVATION",
      "Metric observation must be an ordinary object.",
    );
  }

  if (
    value.type !== METRIC_OBSERVATION_TYPE
  ) {
    throw metricError(
      "INVALID_METRIC_OBSERVATION_TYPE",
      "Metric observation has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "metricObservation.id",
  );

  validateRequiredString(
    value.metricId,
    "metricObservation.metricId",
  );

  validateMetricName(
    value.metricName,
  );

  if (
    !isMetricKind(
      value.kind,
    )
  ) {
    throw metricError(
      "INVALID_METRIC_KIND",
      "Metric observation has an unsupported kind.",
    );
  }

  validateMetricValue(
    value.value,
    value.kind,
  );

  validateDimensions(
    value.dimensions,
  );

  if (
    value.sourceEventId !== undefined
  ) {
    validateRequiredString(
      value.sourceEventId,
      "metricObservation.sourceEventId",
    );
  }

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.observedAt,
    "metricObservation.observedAt",
  );

  validateTimestamp(
    value.recordedAt,
    "metricObservation.recordedAt",
  );

  if (
    Date.parse(
      value.observedAt,
    ) > Date.parse(
      value.recordedAt,
    )
  ) {
    throw metricError(
      "INVALID_METRIC_OBSERVATION_TIME",
      "Metric observedAt cannot follow recordedAt.",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "metricObservation.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "metricObservation.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "metricObservation.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "metricObservation.conflicts",
  );
}


/**
 * Non-throwing observation guard.
 */
export function isMetricObservation(
  value:
    unknown,
): value is MetricObservation {
  try {
    assertMetricObservation(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate one metric snapshot.
 */
export function assertMetricSnapshot(
  value:
    unknown,
): asserts value is MetricSnapshot {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw metricError(
      "INVALID_METRIC_SNAPSHOT",
      "Metric snapshot must be an ordinary object.",
    );
  }

  if (
    value.type !== METRIC_SNAPSHOT_TYPE
  ) {
    throw metricError(
      "INVALID_METRIC_SNAPSHOT_TYPE",
      "Metric snapshot has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "metricSnapshot.id",
  );

  validateRequiredString(
    value.metricId,
    "metricSnapshot.metricId",
  );

  validateMetricName(
    value.metricName,
  );

  if (
    !isMetricKind(
      value.kind,
    )
  ) {
    throw metricError(
      "INVALID_METRIC_KIND",
      "Metric snapshot has an unsupported kind.",
    );
  }

  if (
    !isMetricUnit(
      value.unit,
    )
  ) {
    throw metricError(
      "INVALID_METRIC_UNIT",
      "Metric snapshot has an unsupported unit.",
    );
  }

  validateCustomVocabulary(
    value.unit,
    value.customUnit,
    "metricSnapshot.customUnit",
  );

  validateDimensions(
    value.dimensions,
  );

  validateStringCollection(
    value.observationIds,
    "metricSnapshot.observationIds",
  );

  validatePositiveInteger(
    value.count,
    "metricSnapshot.count",
  );

  if (
    value.count !== value.observationIds.length
  ) {
    throw metricError(
      "INVALID_METRIC_SNAPSHOT_COUNT",
      "Metric snapshot count must equal observationIds length.",
    );
  }

  validateFiniteNumber(
    value.sum,
    "metricSnapshot.sum",
  );

  if (
    value.minimum !== undefined
  ) {
    validateFiniteNumber(
      value.minimum,
      "metricSnapshot.minimum",
    );
  }

  if (
    value.maximum !== undefined
  ) {
    validateFiniteNumber(
      value.maximum,
      "metricSnapshot.maximum",
    );
  }

  if (
    value.minimum !== undefined
    && value.maximum !== undefined
    && value.minimum > value.maximum
  ) {
    throw metricError(
      "INVALID_METRIC_SNAPSHOT_RANGE",
      "Metric snapshot minimum cannot exceed maximum.",
    );
  }

  if (
    value.latest !== undefined
  ) {
    validateFiniteNumber(
      value.latest,
      "metricSnapshot.latest",
    );

    if (
      value.kind !== "gauge"
    ) {
      throw metricError(
        "INVALID_METRIC_SNAPSHOT",
        "Only gauge snapshots may contain latest.",
      );
    }
  }

  if (
    value.kind === "histogram"
  ) {
    validateHistogramBuckets(
      value.buckets,
      value.count,
    );
  } else if (
    value.buckets !== undefined
  ) {
    throw metricError(
      "INVALID_METRIC_SNAPSHOT",
      "Only histogram snapshots may contain buckets.",
    );
  }

  validateTimestamp(
    value.periodStart,
    "metricSnapshot.periodStart",
  );

  validateTimestamp(
    value.periodEnd,
    "metricSnapshot.periodEnd",
  );

  validateTimestamp(
    value.createdAt,
    "metricSnapshot.createdAt",
  );

  if (
    Date.parse(
      value.periodEnd,
    ) < Date.parse(
      value.periodStart,
    )
  ) {
    throw metricError(
      "INVALID_METRIC_SNAPSHOT_TIME",
      "Metric snapshot periodEnd cannot precede periodStart.",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "metricSnapshot.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "metricSnapshot.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "metricSnapshot.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "metricSnapshot.conflicts",
  );
}


/**
 * Non-throwing snapshot guard.
 */
export function isMetricSnapshot(
  value:
    unknown,
): value is MetricSnapshot {
  try {
    assertMetricSnapshot(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Vocabulary guards.
 */
export function isMetricKind(
  value:
    unknown,
): value is MetricKind {
  return includesString(
    METRIC_KINDS,
    value,
  );
}


export function isMetricUnit(
  value:
    unknown,
): value is MetricUnit {
  return includesString(
    METRIC_UNITS,
    value,
  );
}


/**
 * Histogram aggregation.
 */
function createHistogramBuckets(
  values:
    readonly number[],

  boundaries:
    readonly number[],
): readonly MetricHistogramBucket[] {
  const directCounts =
    new Array(
      boundaries.length + 1,
    ).fill(
      0,
    ) as number[];

  for (
    const value
    of values
  ) {
    const index =
      boundaries.findIndex(
        boundary =>
          value <= boundary,
      );

    directCounts[
      index === -1
        ? boundaries.length
        : index
    ] += 1;
  }

  let cumulativeCount =
    0;

  return deepFreeze(
    directCounts.map(
      (
        count,
        index,
      ) => {
        cumulativeCount +=
          count;

        return {
          ...(index < boundaries.length
            ? {
                upperBound:
                  boundaries[
                    index
                  ],
              }
            : {}),

          count,

          cumulativeCount,
        };
      },
    ),
  );
}


/**
 * Construction validation.
 */
function validateDefinitionInput(
  value:
    unknown,
): asserts value is CreateMetricDefinitionInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw metricError(
      "INVALID_METRIC_DEFINITION_INPUT",
      "Metric definition input must be an ordinary object.",
    );
  }

  const candidate:
    MetricDefinition = {
    ...value,

    type:
      METRIC_DEFINITION_TYPE,

    dimensionKeys:
      value.dimensionKeys
      ?? [],

    unknowns:
      value.unknowns
      ?? [],
  } as MetricDefinition;

  assertMetricDefinition(
    candidate,
  );
}


function validateObservationInput(
  value:
    unknown,
): asserts value is CreateMetricObservationInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw metricError(
      "INVALID_METRIC_OBSERVATION_INPUT",
      "Metric observation input must be an ordinary object.",
    );
  }

  validateFiniteNumber(
    value.value,
    "metricObservationInput.value",
  );

  validateDimensions(
    value.dimensions
    ?? {},
  );

  if (
    value.sourceEvent !== undefined
  ) {
    assertTelemetryEvent(
      value.sourceEvent,
    );
  }

  if (
    value.observedAt !== undefined
  ) {
    validateTimestamp(
      value.observedAt,
      "metricObservationInput.observedAt",
    );
  }

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "metricObservationInput.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds
    ?? [],
    "metricObservationInput.assumptionIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "metricObservationInput.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "metricObservationInput.conflicts",
  );
}


function validateSnapshotOptions(
  value:
    unknown,
): asserts value is CreateMetricSnapshotOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw metricError(
      "INVALID_METRIC_SNAPSHOT_OPTIONS",
      "Metric snapshot options must be an ordinary object.",
    );
  }

  if (
    value.dimensions !== undefined
  ) {
    validateDimensions(
      value.dimensions,
    );
  }

  if (
    value.runtime !== undefined
  ) {
    validateRuntimeInput(
      value.runtime,
    );
  }
}


/**
 * Definition-specific validation.
 */
function validateMetricValue(
  value:
    unknown,

  kind:
    MetricKind,
): asserts value is number {
  validateFiniteNumber(
    value,
    "metric.value",
  );

  if (
    kind === "counter"
    && value < 0
  ) {
    throw metricError(
      "NEGATIVE_COUNTER_OBSERVATION",
      "Counter observations must be non-negative increments.",
    );
  }
}


function validateBoundaries(
  value:
    unknown,

  kind:
    MetricKind,
): asserts value is readonly number[]
  | undefined {
  if (
    kind !== "histogram"
  ) {
    if (
      value !== undefined
    ) {
      throw metricError(
        "METRIC_BOUNDARIES_WITHOUT_HISTOGRAM",
        "Only histogram definitions may declare boundaries.",
      );
    }

    return;
  }

  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw metricError(
      "HISTOGRAM_WITHOUT_BOUNDARIES",
      "Histogram definition requires at least one boundary.",
    );
  }

  let previous:
    number
    | undefined;

  for (
    const boundary
    of value
  ) {
    validateFiniteNumber(
      boundary,
      "metricDefinition.boundaries",
    );

    if (
      previous !== undefined
      && boundary <= previous
    ) {
      throw metricError(
        "INVALID_HISTOGRAM_BOUNDARIES",
        "Histogram boundaries must be strictly increasing.",
      );
    }

    previous =
      boundary;
  }
}


function validateDimensionsForDefinition(
  dimensions:
    MetricDimensions,

  definition:
    MetricDefinition,
): void {
  for (
    const key
    of Object.keys(
      dimensions,
    )
  ) {
    if (
      !definition.dimensionKeys
        .includes(
          key,
        )
    ) {
      throw metricError(
        "UNDECLARED_METRIC_DIMENSION",
        `Metric dimension ${key} is not declared by the definition.`,
      );
    }
  }
}


/**
 * Dimension handling.
 */
function validateDimensions(
  value:
    unknown,
): asserts value is MetricDimensions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw metricError(
      "INVALID_METRIC_DIMENSIONS",
      "Metric dimensions must be an ordinary object.",
    );
  }

  for (
    const [
      key,
      item,
    ]
    of Object.entries(
      value,
    )
  ) {
    validateStructuralName(
      key,
      "metricDimension.key",
    );

    if (
      typeof item !== "string"
      && typeof item !== "boolean"
      && (
        typeof item !== "number"
        || !Number.isFinite(
          item,
        )
      )
    ) {
      throw metricError(
        "INVALID_METRIC_DIMENSION_VALUE",
        "Metric dimension values must be finite scalar values.",
      );
    }
  }
}


function freezeDimensions(
  value:
    MetricDimensions,
): MetricDimensions {
  validateDimensions(
    value,
  );

  return Object.freeze({
    ...value,
  });
}


function dimensionsEqual(
  left:
    MetricDimensions,

  right:
    MetricDimensions,
): boolean {
  const leftKeys =
    Object.keys(
      left,
    ).sort();

  const rightKeys =
    Object.keys(
      right,
    ).sort();

  return (
    leftKeys.length
      === rightKeys.length
    && leftKeys.every(
      (
        key,
        index,
      ) =>
        key === rightKeys[
          index
        ]
        && Object.is(
          left[
            key
          ],
          right[
            key
          ],
        ),
    )
  );
}


/**
 * Bucket validation.
 */
function validateHistogramBuckets(
  value:
    unknown,

  expectedCount:
    number,
): asserts value is readonly MetricHistogramBucket[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw metricError(
      "INVALID_HISTOGRAM_BUCKETS",
      "Histogram snapshot requires buckets.",
    );
  }

  let previousBoundary:
    number
    | undefined;

  let expectedCumulative =
    0;

  for (
    const [
      index,
      bucket,
    ]
    of value.entries()
  ) {
    if (
      !isOrdinaryRecord(
        bucket,
      )
    ) {
      throw metricError(
        "INVALID_HISTOGRAM_BUCKET",
        "Histogram bucket must be an ordinary object.",
      );
    }

    if (
      bucket.upperBound !== undefined
    ) {
      validateFiniteNumber(
        bucket.upperBound,
        "metricBucket.upperBound",
      );

      if (
        previousBoundary !== undefined
        && bucket.upperBound
          <= previousBoundary
      ) {
        throw metricError(
          "INVALID_HISTOGRAM_BUCKETS",
          "Histogram bucket boundaries must be strictly increasing.",
        );
      }

      previousBoundary =
        bucket.upperBound;
    } else if (
      index !== value.length - 1
    ) {
      throw metricError(
        "INVALID_HISTOGRAM_BUCKETS",
        "Only the final histogram bucket may omit upperBound.",
      );
    }

    validateNonNegativeInteger(
      bucket.count,
      "metricBucket.count",
    );

    validateNonNegativeInteger(
      bucket.cumulativeCount,
      "metricBucket.cumulativeCount",
    );

    expectedCumulative +=
      bucket.count;

    if (
      bucket.cumulativeCount
        !== expectedCumulative
    ) {
      throw metricError(
        "INVALID_HISTOGRAM_BUCKETS",
        "Histogram cumulative count is inconsistent.",
      );
    }
  }

  if (
    expectedCumulative !== expectedCount
  ) {
    throw metricError(
      "INVALID_HISTOGRAM_BUCKETS",
      "Histogram buckets do not contain the snapshot count.",
    );
  }
}


/**
 * Error vocabulary.
 */
export type MetricErrorCode =
  | "INVALID_METRIC_DEFINITION_INPUT"
  | "INVALID_METRIC_DEFINITION"
  | "INVALID_METRIC_DEFINITION_TYPE"
  | "INVALID_METRIC_NAME"
  | "INVALID_METRIC_KIND"
  | "INVALID_METRIC_UNIT"
  | "UNKNOWN_METRIC_WITHOUT_UNKNOWN"
  | "METRIC_BOUNDARIES_WITHOUT_HISTOGRAM"
  | "HISTOGRAM_WITHOUT_BOUNDARIES"
  | "INVALID_HISTOGRAM_BOUNDARIES"
  | "INVALID_METRIC_OBSERVATION_INPUT"
  | "INVALID_METRIC_OBSERVATION"
  | "INVALID_METRIC_OBSERVATION_TYPE"
  | "INVALID_METRIC_OBSERVATION_TIME"
  | "INCOMPATIBLE_METRIC_OBSERVATION"
  | "NEGATIVE_COUNTER_OBSERVATION"
  | "INVALID_METRIC_DIMENSIONS"
  | "INVALID_METRIC_DIMENSION_VALUE"
  | "UNDECLARED_METRIC_DIMENSION"
  | "MIXED_METRIC_DIMENSIONS"
  | "INVALID_METRIC_SNAPSHOT_OPTIONS"
  | "INVALID_METRIC_SNAPSHOT"
  | "INVALID_METRIC_SNAPSHOT_TYPE"
  | "INVALID_METRIC_SNAPSHOT_COUNT"
  | "INVALID_METRIC_SNAPSHOT_RANGE"
  | "INVALID_METRIC_SNAPSHOT_TIME"
  | "EMPTY_METRIC_OBSERVATIONS"
  | "INVALID_HISTOGRAM_BUCKET"
  | "INVALID_HISTOGRAM_BUCKETS"
  | "INVALID_METRIC_ATTRIBUTION"
  | "INVALID_METRIC_RUNTIME"
  | "INVALID_METRIC_TIMESTAMP"
  | "INVALID_METRIC_NUMBER"
  | "INVALID_METRIC_FIELD"
  | "DUPLICATE_METRIC_VALUE";


export interface MetricErrorOptions {
  readonly code:
    MetricErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical metric structural/runtime failure.
 */
export class MetricError
  extends Error {

  readonly code:
    MetricErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      MetricErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "MetricError";

    this.code =
      options.code;

    if (
      options.path !== undefined
    ) {
      this.path =
        options.path;
    }

    if (
      options.cause !== undefined
    ) {
      this.cause =
        options.cause;
    }
  }
}


function metricError(
  code:
    MetricErrorCode,

  message:
    string,

  path?:
    string,
): MetricError {
  return new MetricError({
    code,
    message,

    ...(path !== undefined
      ? {
          path,
        }
      : {}),
  });
}


/**
 * Runtime.
 */
function validateRuntimeInput(
  value:
    unknown,
): asserts value is Partial<
  TelemetryEventRuntime
> {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.now !== undefined
      && typeof value.now !== "function"
    )
    || (
      value.createId !== undefined
      && typeof value.createId
        !== "function"
    )
  ) {
    throw metricError(
      "INVALID_METRIC_RUNTIME",
      "Metric runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      TelemetryEventRuntime
    >
    | undefined,
): TelemetryEventRuntime {
  if (
    input !== undefined
  ) {
    validateRuntimeInput(
      input,
    );
  }

  return Object.freeze({
    now:
      input?.now
      ?? (() =>
        new Date()
          .toISOString()),

    createId:
      input?.createId
      ?? (
        prefix =>
          `${prefix}_${crypto.randomUUID()}`
      ),
  });
}


function createRuntimeId(
  runtime:
    TelemetryEventRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "metric.runtime.createId",
  );

  return id;
}


/**
 * Attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is ReasoningAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw metricError(
      "INVALID_METRIC_ATTRIBUTION",
      "Metric attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "metricAttribution.observerContextId",
  );

  for (
    const item
    of [
      value.operationId,
      value.contextId,
      value.reasonerId,
      value.reasonerVersion,
    ]
  ) {
    if (
      item !== undefined
    ) {
      validateRequiredString(
        item,
        "metricAttribution",
      );
    }
  }
}


function freezeAttribution(
  value:
    ReasoningAttribution,
): ReasoningAttribution {
  validateAttribution(
    value,
  );

  return Object.freeze({
    ...value,
  });
}


/**
 * Shared structural helpers.
 */
function validateMetricName(
  value:
    unknown,
): asserts value is string {
  validateRequiredString(
    value,
    "metric.name",
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw metricError(
      "INVALID_METRIC_NAME",
      "Metric name contains unsupported characters.",
    );
  }
}


function validateCustomVocabulary(
  value:
    string,

  customValue:
    unknown,

  path:
    string,
): void {
  if (
    customValue !== undefined
  ) {
    validateStructuralName(
      customValue,
      path,
    );
  }

  if (
    value === "custom"
    && customValue === undefined
  ) {
    throw metricError(
      "INVALID_METRIC_FIELD",
      `${path} is required for custom vocabulary.`,
      path,
    );
  }

  if (
    value !== "custom"
    && customValue !== undefined
  ) {
    throw metricError(
      "INVALID_METRIC_FIELD",
      `${path} is permitted only for custom vocabulary.`,
      path,
    );
  }
}


function validateStructuralNameCollection(
  value:
    unknown,

  path:
    string,
): asserts value is readonly string[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw metricError(
      "INVALID_METRIC_FIELD",
      `${path} must be an array.`,
      path,
    );
  }

  for (
    const item
    of value
  ) {
    validateStructuralName(
      item,
      path,
    );
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
  );
}


function validateStructuralName(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  validateRequiredString(
    value,
    path,
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw metricError(
      "INVALID_METRIC_FIELD",
      `${path} contains unsupported characters.`,
      path,
    );
  }
}


function validateStringCollection(
  value:
    unknown,

  path:
    string,
): asserts value is readonly string[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw metricError(
      "INVALID_METRIC_FIELD",
      `${path} must be an array.`,
      path,
    );
  }

  for (
    const item
    of value
  ) {
    validateRequiredString(
      item,
      path,
    );
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
  );
}


function validateRequiredString(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  if (
    typeof value !== "string"
    || value.trim().length === 0
  ) {
    throw metricError(
      "INVALID_METRIC_FIELD",
      `${path} cannot be empty.`,
      path,
    );
  }
}


function validateTimestamp(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  if (
    typeof value !== "string"
    || Number.isNaN(
      Date.parse(
        value,
      ),
    )
  ) {
    throw metricError(
      "INVALID_METRIC_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


function validateFiniteNumber(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isFinite(
      value,
    )
  ) {
    throw metricError(
      "INVALID_METRIC_NUMBER",
      `${path} must be a finite number.`,
      path,
    );
  }
}


function validatePositiveInteger(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isSafeInteger(
      value,
    )
    || value < 1
  ) {
    throw metricError(
      "INVALID_METRIC_NUMBER",
      `${path} must be a positive safe integer.`,
      path,
    );
  }
}


function validateNonNegativeInteger(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isSafeInteger(
      value,
    )
    || value < 0
  ) {
    throw metricError(
      "INVALID_METRIC_NUMBER",
      `${path} must be a non-negative safe integer.`,
      path,
    );
  }
}


function assertUniqueStrings(
  values:
    readonly string[],

  path:
    string,
): void {
  const seen =
    new Set<string>();

  for (
    const value
    of values
  ) {
    if (
      seen.has(
        value,
      )
    ) {
      throw metricError(
        "DUPLICATE_METRIC_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
    );
  }
}


function uniqueStrings<
  T extends string,
>(
  values:
    readonly T[],
): readonly T[] {
  return Object.freeze([
    ...new Set(
      values,
    ),
  ]);
}


function includesString<
  T extends readonly string[],
>(
  vocabulary:
    T,

  value:
    unknown,
): value is T[number] {
  return (
    typeof value === "string"
    && (
      vocabulary as readonly string[]
    ).includes(
      value,
    )
  );
}


function isOrdinaryRecord(
  value:
    unknown,
): value is Record<
  string,
  any
> {
  if (
    value === null
    || typeof value !== "object"
    || Array.isArray(
      value,
    )
  ) {
    return false;
  }

  const prototype =
    Object.getPrototypeOf(
      value,
    );

  return (
    prototype === Object.prototype
    || prototype === null
  );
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
