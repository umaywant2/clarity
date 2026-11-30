/**
 * NIMMS / OpenLoop LLM
 * Canonical model observation.
 *
 * An LLMModelObservation records one bounded observation about a model
 * under explicit conditions.
 *
 * It preserves:
 *
 *   - stable observation identity;
 *   - model and optional manifest identity;
 *   - observation kind and outcome;
 *   - explicit conditions;
 *   - measured or categorical findings;
 *   - optional generation-result lineage;
 *   - source and observer attribution;
 *   - evidence, assumptions, unknowns, and conflicts;
 *   - observation time;
 *   - immutable supersession history.
 *
 * It does NOT:
 *
 *   - modify a model manifest;
 *   - promote one observation into a universal capability;
 *   - establish model quality;
 *   - establish factual correctness;
 *   - establish safety;
 *   - establish consciousness or intent;
 *   - infer behavior outside the observed conditions;
 *   - execute inference;
 *   - execute tool calls;
 *   - authorize model use;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   observation             != declaration
 *   observed behavior       != universal behavior
 *   one successful run      != capability proven
 *   one failed run          != capability disproven
 *   measured value          != causal explanation
 *   provider metric         != independent measurement
 *   generation completed    != output correct
 *   structured output       != semantic correctness
 *   tool call observed      != tool use authorized
 *   repeated behavior       != determinism proven
 *   evidence attached       != evidence true
 *   superseded              != erased
 */

import type {
  LLMFinishReason,
  LLMGenerationCompleted,
  LLMGenerationId,
  LLMGenerationMetrics,
  LLMGenerationParameters,
  LLMGenerationResult,
  LLMJsonValue,
  LLMModelId,
  LLMTokenUsage,
} from "./adapter";

import {
  isLLMFinishReason,
} from "./adapter";

import type {
  LLMModelManifest,
  LLMModelManifestId,
} from "./model-manifest";

import {
  assertLLMModelManifest,
} from "./model-manifest";


/**
 * Structural discriminator.
 */
export const LLM_MODEL_OBSERVATION_TYPE =
  "openloop-llm-model-observation" as const;


/**
 * Stable observation identity.
 */
export type LLMModelObservationId =
  string;


/**
 * Observation lifecycle.
 */
export const LLM_MODEL_OBSERVATION_STATUSES =
  Object.freeze([
    "active",
    "superseded",
    "retired",
    "historical",
  ] as const);


export type LLMModelObservationStatus =
  typeof LLM_MODEL_OBSERVATION_STATUSES[number];


/**
 * Observation kinds.
 *
 * These describe what was examined, not what was proven.
 */
export const LLM_MODEL_OBSERVATION_KINDS =
  Object.freeze([
    "availability",
    "capability",
    "generation",
    "latency",
    "usage",
    "format",
    "tool-call",
    "consistency",
    "quality",
    "safety",
    "behavior",
    "benchmark",
    "custom",
    "unknown",
  ] as const);


export type LLMModelObservationKind =
  typeof LLM_MODEL_OBSERVATION_KINDS[number];


/**
 * Observation outcomes.
 *
 * `observed`
 *     The observation completed and produced findings.
 *
 * `not-observed`
 *     The requested phenomenon was explicitly not observed.
 *
 * `inconclusive`
 *     Available evidence did not support a bounded conclusion.
 *
 * `deferred`
 *     The observation could not safely complete.
 */
export const LLM_MODEL_OBSERVATION_OUTCOMES =
  Object.freeze([
    "observed",
    "not-observed",
    "inconclusive",
    "deferred",
  ] as const);


export type LLMModelObservationOutcome =
  typeof LLM_MODEL_OBSERVATION_OUTCOMES[number];


/**
 * Source kinds.
 */
export const LLM_MODEL_OBSERVATION_SOURCE_KINDS =
  Object.freeze([
    "runtime",
    "provider",
    "operator",
    "test",
    "benchmark",
    "monitor",
    "repository",
    "external",
    "unknown",
  ] as const);


export type LLMModelObservationSourceKind =
  typeof LLM_MODEL_OBSERVATION_SOURCE_KINDS[number];


/**
 * Metric provenance.
 *
 * Provider-reported and locally measured values remain explicitly
 * distinct.
 */
export const LLM_OBSERVATION_MEASUREMENT_KINDS =
  Object.freeze([
    "measured",
    "provider-reported",
    "derived",
    "declared",
    "external",
    "unknown",
  ] as const);


export type LLMObservationMeasurementKind =
  typeof LLM_OBSERVATION_MEASUREMENT_KINDS[number];


/**
 * Observation-value types.
 */
export const LLM_OBSERVATION_VALUE_TYPES =
  Object.freeze([
    "string",
    "number",
    "boolean",
    "strings",
    "numbers",
    "json",
    "reference",
    "null",
  ] as const);


export type LLMObservationValueType =
  typeof LLM_OBSERVATION_VALUE_TYPES[number];


/**
 * Portable observation value.
 */
export type LLMObservationValue =
  | {
      readonly type:
        "string";

      readonly value:
        string;
    }
  | {
      readonly type:
        "number";

      readonly value:
        number;
    }
  | {
      readonly type:
        "boolean";

      readonly value:
        boolean;
    }
  | {
      readonly type:
        "strings";

      readonly value:
        readonly string[];
    }
  | {
      readonly type:
        "numbers";

      readonly value:
        readonly number[];
    }
  | {
      readonly type:
        "json";

      readonly value:
        LLMJsonValue;
    }
  | {
      readonly type:
        "reference";

      readonly value:
        string;
    }
  | {
      readonly type:
        "null";

      readonly value:
        null;
    };


/**
 * Conditions under which the observation was produced.
 *
 * Conditions are deliberately descriptive. Absence means the condition
 * was not recorded, not that it was unconstrained.
 */
export interface LLMObservationConditions {
  readonly adapterId?:
    string;

  readonly providerId?:
    string;

  readonly modelVersion?:
    string;

  readonly region?:
    string;

  readonly endpointReference?:
    string;

  readonly generationParameters?:
    LLMGenerationParameters;

  readonly inputReferenceIds:
    readonly string[];

  readonly toolNames:
    readonly string[];

  readonly environmentLabels:
    readonly string[];

  readonly notes:
    readonly string[];
}


/**
 * One bounded observation metric.
 */
export interface LLMObservationMetric {
  readonly id:
    string;

  readonly name:
    string;

  readonly value:
    number;

  readonly unit:
    string;

  readonly measurementKind:
    LLMObservationMeasurementKind;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];
}


/**
 * One categorical or structured finding.
 *
 * `claim` describes what the observer says was seen under these
 * conditions. It is not automatically promoted into a manifest
 * declaration.
 */
export interface LLMObservationFinding {
  readonly id:
    string;

  readonly name:
    string;

  readonly claim:
    string;

  readonly value?:
    LLMObservationValue;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Snapshot of a completed generation relevant to an observation.
 *
 * This retains observable adapter output without copying the complete
 * conversation input into the observation.
 */
export interface LLMObservedGeneration {
  readonly generationId:
    LLMGenerationId;

  readonly requestId:
    string;

  readonly adapterId:
    string;

  readonly modelId:
    LLMModelId;

  readonly finishReason:
    LLMFinishReason;

  readonly parameters:
    LLMGenerationParameters;

  readonly usage:
    LLMTokenUsage;

  readonly metrics:
    LLMGenerationMetrics;

  readonly returnedToolCallIds:
    readonly string[];

  readonly completedAt:
    string;
}


/**
 * Observation source.
 */
export interface LLMModelObservationSource {
  readonly id:
    string;

  readonly kind:
    LLMModelObservationSourceKind;

  readonly providerId?:
    string;

  readonly reference?:
    string;
}


/**
 * Observer attribution.
 */
export interface LLMModelObservationAttribution {
  readonly observerContextId:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;

  readonly providerId?:
    string;
}


/**
 * Canonical immutable model observation.
 */
export interface LLMModelObservation {
  readonly id:
    LLMModelObservationId;

  readonly type:
    typeof LLM_MODEL_OBSERVATION_TYPE;

  readonly status:
    LLMModelObservationStatus;

  readonly modelId:
    LLMModelId;

  /**
   * Manifest under which this observation was interpreted, when one was
   * explicitly supplied.
   */
  readonly manifestId?:
    LLMModelManifestId;

  readonly kind:
    LLMModelObservationKind;

  /**
   * Required for custom observation kinds.
   */
  readonly name?:
    string;

  readonly outcome:
    LLMModelObservationOutcome;

  readonly conditions:
    LLMObservationConditions;

  readonly metrics:
    readonly LLMObservationMetric[];

  readonly findings:
    readonly LLMObservationFinding[];

  readonly generation?:
    LLMObservedGeneration;

  readonly source:
    LLMModelObservationSource;

  readonly evidenceIds:
    readonly string[];

  readonly assumptions:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly labels:
    readonly string[];

  readonly attribution:
    LLMModelObservationAttribution;

  readonly observedAt:
    string;

  readonly supersedes:
    readonly LLMModelObservationId[];

  readonly supersededBy:
    readonly LLMModelObservationId[];
}


/**
 * Input accepted by createLLMModelObservation().
 */
export interface CreateLLMModelObservationInput {
  readonly id:
    LLMModelObservationId;

  readonly status?:
    LLMModelObservationStatus;

  readonly modelId:
    LLMModelId;

  readonly manifest?:
    LLMModelManifest;

  readonly kind:
    LLMModelObservationKind;

  readonly name?:
    string;

  readonly outcome:
    LLMModelObservationOutcome;

  readonly conditions?:
    Partial<
      LLMObservationConditions
    >;

  readonly metrics?:
    readonly LLMObservationMetric[];

  readonly findings?:
    readonly LLMObservationFinding[];

  readonly generation?:
    LLMGenerationResult;

  readonly source:
    LLMModelObservationSource;

  readonly evidenceIds?:
    readonly string[];

  readonly assumptions?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly labels?:
    readonly string[];

  readonly attribution:
    LLMModelObservationAttribution;

  readonly observedAt:
    string;

  readonly supersedes?:
    readonly LLMModelObservationId[];

  readonly supersededBy?:
    readonly LLMModelObservationId[];
}


/**
 * Create one canonical immutable model observation.
 */
export function createLLMModelObservation(
  input:
    CreateLLMModelObservationInput,
): LLMModelObservation {
  validateCreateInput(
    input,
  );

  const generation =
    input.generation?.outcome
      === "completed"
      ? snapshotGeneration(
          input.generation,
        )
      : undefined;

  const metrics =
    Object.freeze(
      (
        input.metrics
        ?? []
      ).map(
        freezeMetric,
      ),
    );

  const findings =
    Object.freeze(
      (
        input.findings
        ?? []
      ).map(
        freezeFinding,
      ),
    );

  const observation:
    LLMModelObservation = {
      id:
        input.id,

      type:
        LLM_MODEL_OBSERVATION_TYPE,

      status:
        input.status
        ?? "active",

      modelId:
        input.modelId,

      ...(input.manifest !== undefined
        ? {
            manifestId:
              input.manifest.id,
          }
        : {}),

      kind:
        input.kind,

      ...(input.name !== undefined
        ? {
            name:
              input.name,
          }
        : {}),

      outcome:
        input.outcome,

      conditions:
        freezeConditions(
          input.conditions
          ?? {},
        ),

      metrics,

      findings,

      ...(generation !== undefined
        ? {
            generation,
          }
        : {}),

      source:
        freezeSource(
          input.source,
        ),

      evidenceIds:
        uniqueStrings([
          ...(input.evidenceIds
            ?? []),

          ...(input.generation
            ?.evidenceIds
            ?? []),

          ...metrics.flatMap(
            metric =>
              metric.evidenceIds,
          ),

          ...findings.flatMap(
            finding =>
              finding.evidenceIds,
          ),
        ]),

      assumptions:
        frozenStrings(
          input.assumptions
          ?? [],
        ),

      unknowns:
        uniqueStrings([
          ...(input.unknowns
            ?? []),

          ...(input.generation
            ?.unknowns
            ?? []),

          ...metrics.flatMap(
            metric =>
              metric.unknowns,
          ),

          ...findings.flatMap(
            finding =>
              finding.unknowns,
          ),
        ]),

      conflicts:
        uniqueStrings([
          ...(input.conflicts
            ?? []),

          ...(input.generation
            ?.conflicts
            ?? []),

          ...findings.flatMap(
            finding =>
              finding.conflicts,
          ),
        ]),

      labels:
        frozenStrings(
          input.labels
          ?? [],
        ),

      attribution:
        freezeAttribution(
          input.attribution,
        ),

      observedAt:
        input.observedAt,

      supersedes:
        frozenStrings(
          input.supersedes
          ?? [],
        ),

      supersededBy:
        frozenStrings(
          input.supersededBy
          ?? [],
        ),
    };

  assertLLMModelObservation(
    observation,
  );

  return deepFreeze(
    observation,
  );
}


/**
 * Validate an observation crossing repository, transport, composition,
 * or test boundaries.
 */
export function assertLLMModelObservation(
  value:
    unknown,
): asserts value is LLMModelObservation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION",
      "LLM model observation must be an ordinary object.",
    );
  }

  if (
    value.type
    !== LLM_MODEL_OBSERVATION_TYPE
  ) {
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_TYPE",
      "LLM model observation has an invalid type discriminator.",
      "llmModelObservation.type",
    );
  }

  validateRequiredString(
    value.id,
    "llmModelObservation.id",
  );

  if (
    !isLLMModelObservationStatus(
      value.status,
    )
  ) {
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_STATUS",
      "LLM model observation has an unsupported lifecycle status.",
      "llmModelObservation.status",
    );
  }

  validateRequiredString(
    value.modelId,
    "llmModelObservation.modelId",
  );

  if (
    value.manifestId !== undefined
  ) {
    validateRequiredString(
      value.manifestId,
      "llmModelObservation.manifestId",
    );
  }

  if (
    !isLLMModelObservationKind(
      value.kind,
    )
  ) {
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_KIND",
      "LLM model observation has an unsupported kind.",
      "llmModelObservation.kind",
    );
  }

  if (
    value.name !== undefined
  ) {
    validateRequiredString(
      value.name,
      "llmModelObservation.name",
    );
  }

  if (
    !isLLMModelObservationOutcome(
      value.outcome,
    )
  ) {
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_OUTCOME",
      "LLM model observation has an unsupported outcome.",
      "llmModelObservation.outcome",
    );
  }

  validateConditions(
    value.conditions,
  );

  validateMetrics(
    value.metrics,
  );

  validateFindings(
    value.findings,
  );

  if (
    value.generation !== undefined
  ) {
    validateObservedGeneration(
      value.generation,
    );
  }

  validateSource(
    value.source,
  );

  validateStringCollection(
    value.evidenceIds,
    "llmModelObservation.evidenceIds",
  );

  validateStringCollection(
    value.assumptions,
    "llmModelObservation.assumptions",
  );

  validateStringCollection(
    value.unknowns,
    "llmModelObservation.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "llmModelObservation.conflicts",
  );

  validateStringCollection(
    value.labels,
    "llmModelObservation.labels",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.observedAt,
    "llmModelObservation.observedAt",
  );

  validateStringCollection(
    value.supersedes,
    "llmModelObservation.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "llmModelObservation.supersededBy",
  );

  validateObservationSemantics(
    value as unknown as
      LLMModelObservation,
  );
}


/**
 * Non-throwing observation guard.
 */
export function isLLMModelObservation(
  value:
    unknown,
): value is LLMModelObservation {
  try {
    assertLLMModelObservation(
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
export function isLLMModelObservationStatus(
  value:
    unknown,
): value is LLMModelObservationStatus {
  return includesString(
    LLM_MODEL_OBSERVATION_STATUSES,
    value,
  );
}


export function isLLMModelObservationKind(
  value:
    unknown,
): value is LLMModelObservationKind {
  return includesString(
    LLM_MODEL_OBSERVATION_KINDS,
    value,
  );
}


export function isLLMModelObservationOutcome(
  value:
    unknown,
): value is LLMModelObservationOutcome {
  return includesString(
    LLM_MODEL_OBSERVATION_OUTCOMES,
    value,
  );
}


export function isLLMModelObservationSourceKind(
  value:
    unknown,
): value is LLMModelObservationSourceKind {
  return includesString(
    LLM_MODEL_OBSERVATION_SOURCE_KINDS,
    value,
  );
}


export function isLLMObservationMeasurementKind(
  value:
    unknown,
): value is LLMObservationMeasurementKind {
  return includesString(
    LLM_OBSERVATION_MEASUREMENT_KINDS,
    value,
  );
}


export function isLLMObservationValueType(
  value:
    unknown,
): value is LLMObservationValueType {
  return includesString(
    LLM_OBSERVATION_VALUE_TYPES,
    value,
  );
}


/**
 * Return whether unresolved observation structure remains.
 */
export function hasUnresolvedLLMModelObservation(
  observation:
    LLMModelObservation,
): boolean {
  assertLLMModelObservation(
    observation,
  );

  return (
    observation.kind === "unknown"
    || observation.source.kind
      === "unknown"
    || observation.outcome
      === "inconclusive"
    || observation.outcome
      === "deferred"
    || observation.metrics.some(
      metric =>
        metric.measurementKind
        === "unknown"
        || metric.unknowns.length
          > 0,
    )
    || observation.findings.some(
      finding =>
        finding.unknowns.length
          > 0
        || finding.conflicts.length
          > 0,
    )
    || observation.generation
      ?.finishReason === "unknown"
    || observation.unknowns.length
      > 0
    || observation.conflicts.length
      > 0
  );
}


/**
 * Return one metric by structural name.
 */
export function getLLMObservationMetric(
  observation:
    LLMModelObservation,

  name:
    string,
): LLMObservationMetric
  | undefined {
  assertLLMModelObservation(
    observation,
  );

  validateRequiredString(
    name,
    "metric name",
  );

  return observation.metrics.find(
    metric =>
      metric.name === name,
  );
}


/**
 * Return findings having a structural name.
 */
export function getLLMObservationFindings(
  observation:
    LLMModelObservation,

  name:
    string,
): readonly LLMObservationFinding[] {
  assertLLMModelObservation(
    observation,
  );

  validateRequiredString(
    name,
    "finding name",
  );

  return Object.freeze(
    observation.findings.filter(
      finding =>
        finding.name === name,
    ),
  );
}


/**
 * Return whether this observation explicitly belongs to one manifest.
 */
export function matchesLLMObservationManifest(
  observation:
    LLMModelObservation,

  manifest:
    LLMModelManifest,
): boolean {
  assertLLMModelObservation(
    observation,
  );

  assertLLMModelManifest(
    manifest,
  );

  return (
    observation.manifestId
      === manifest.id
    && observation.modelId
      === manifest.model.id
  );
}


/**
 * Create a bounded observation from one adapter generation result.
 *
 * A completed generation becomes an `observed` observation.
 *
 * Rejected generation becomes `not-observed` because no model generation
 * occurred.
 *
 * Deferred generation becomes `deferred`.
 *
 * This helper records runtime behavior only. It does not judge the
 * generated content for truth, quality, or safety.
 */
export function observeLLMGeneration(
  input:
    {
      readonly id:
        LLMModelObservationId;

      readonly modelId:
        LLMModelId;

      readonly generation:
        LLMGenerationResult;

      readonly manifest?:
        LLMModelManifest;

      readonly source:
        LLMModelObservationSource;

      readonly attribution:
        LLMModelObservationAttribution;

      readonly observedAt:
        string;

      readonly assumptions?:
        readonly string[];

      readonly labels?:
        readonly string[];
    },
): LLMModelObservation {
  const outcome:
    LLMModelObservationOutcome =
    input.generation.outcome
      === "completed"
      ? "observed"
      : input.generation.outcome
        === "deferred"
        ? "deferred"
        : "not-observed";

  const findings:
    readonly LLMObservationFinding[] =
    input.generation.outcome
      === "completed"
      ? Object.freeze([
          Object.freeze({
            id:
              `${input.id}:finish`,

            name:
              "generation-finish",

            claim:
              `Generation completed with finish reason ${input.generation.finishReason}.`,

            value:
              Object.freeze({
                type:
                  "string",

                value:
                  input.generation.finishReason,
              }),

            evidenceIds:
              frozenStrings(
                input.generation
                  .evidenceIds,
              ),

            unknowns:
              frozenStrings(
                input.generation
                  .unknowns,
              ),

            conflicts:
              frozenStrings(
                input.generation
                  .conflicts,
              ),
          }),
        ])
      : Object.freeze([]);

  return createLLMModelObservation({
    id:
      input.id,

    modelId:
      input.modelId,

    ...(input.manifest !== undefined
      ? {
          manifest:
            input.manifest,
        }
      : {}),

    kind:
      "generation",

    outcome,

    generation:
      input.generation,

    findings,

    source:
      input.source,

    evidenceIds:
      input.generation
        .evidenceIds,

    assumptions:
      input.assumptions
      ?? [],

    unknowns:
      input.generation
        .unknowns,

    conflicts:
      input.generation
        .conflicts,

    labels:
      input.labels
      ?? [],

    attribution:
      input.attribution,

    observedAt:
      input.observedAt,
  });
}


/**
 * Validate factory input.
 */
function validateCreateInput(
  input:
    CreateLLMModelObservationInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_INPUT",
      "LLM model-observation input must be an ordinary object.",
    );
  }

  if (
    input.manifest !== undefined
  ) {
    assertLLMModelManifest(
      input.manifest,
    );

    if (
      input.manifest.model.id
      !== input.modelId
    ) {
      throw observationError(
        "OBSERVATION_MANIFEST_MODEL_MISMATCH",
        "Observation model does not match the supplied manifest model.",
        "llmModelObservation.modelId",
      );
    }
  }

  if (
    input.generation !== undefined
    && input.generation.modelId
      !== undefined
    && input.generation.modelId
      !== input.modelId
  ) {
    throw observationError(
      "OBSERVATION_GENERATION_MODEL_MISMATCH",
      "Observation model does not match the generation model.",
      "llmModelObservation.modelId",
    );
  }

  if (
    input.generation !== undefined
    && input.generation.outcome
      !== "completed"
    && input.outcome === "observed"
  ) {
    throw observationError(
      "STOPPED_GENERATION_RECORDED_AS_OBSERVED",
      "Stopped generation cannot establish a completed generation observation.",
      "llmModelObservation.outcome",
    );
  }

  const normalized:
    LLMModelObservation = {
      id:
        input.id,

      type:
        LLM_MODEL_OBSERVATION_TYPE,

      status:
        input.status
        ?? "active",

      modelId:
        input.modelId,

      ...(input.manifest !== undefined
        ? {
            manifestId:
              input.manifest.id,
          }
        : {}),

      kind:
        input.kind,

      ...(input.name !== undefined
        ? {
            name:
              input.name,
          }
        : {}),

      outcome:
        input.outcome,

      conditions:
        normalizeConditions(
          input.conditions
          ?? {},
        ),

      metrics:
        input.metrics
        ?? [],

      findings:
        input.findings
        ?? [],

      ...(input.generation?.outcome
        === "completed"
        ? {
            generation:
              snapshotGeneration(
                input.generation,
              ),
          }
        : {}),

      source:
        input.source,

      evidenceIds:
        input.evidenceIds
        ?? [],

      assumptions:
        input.assumptions
        ?? [],

      unknowns:
        input.unknowns
        ?? [],

      conflicts:
        input.conflicts
        ?? [],

      labels:
        input.labels
        ?? [],

      attribution:
        input.attribution,

      observedAt:
        input.observedAt,

      supersedes:
        input.supersedes
        ?? [],

      supersededBy:
        input.supersededBy
        ?? [],
    };

  assertLLMModelObservation(
    normalized,
  );
}


/**
 * Validate conditions.
 */
function validateConditions(
  value:
    unknown,
): asserts value is LLMObservationConditions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observationError(
      "INVALID_LLM_OBSERVATION_CONDITIONS",
      "Observation conditions must be an ordinary object.",
      "llmModelObservation.conditions",
    );
  }

  validateOptionalStrings(
    value,
    [
      "adapterId",
      "providerId",
      "modelVersion",
      "region",
      "endpointReference",
    ],
    "llmModelObservation.conditions",
  );

  if (
    value.generationParameters
    !== undefined
  ) {
    validateGenerationParameters(
      value.generationParameters,
    );
  }

  validateStringCollection(
    value.inputReferenceIds,
    "llmModelObservation.conditions.inputReferenceIds",
  );

  validateStringCollection(
    value.toolNames,
    "llmModelObservation.conditions.toolNames",
  );

  validateStringCollection(
    value.environmentLabels,
    "llmModelObservation.conditions.environmentLabels",
  );

  validateStringCollection(
    value.notes,
    "llmModelObservation.conditions.notes",
  );
}


/**
 * Validate metric collection.
 */
function validateMetrics(
  value:
    unknown,
): asserts value is readonly LLMObservationMetric[] {
  validateObjectArray(
    value,
    "llmModelObservation.metrics",
  );

  const ids:
    string[] = [];

  for (
    const metric
    of value
  ) {
    validateRequiredString(
      metric.id,
      "llmModelObservation.metrics.id",
    );

    validateStructuralName(
      metric.name,
      "llmModelObservation.metrics.name",
    );

    validateFiniteNumber(
      metric.value,
      "llmModelObservation.metrics.value",
    );

    validateRequiredString(
      metric.unit,
      "llmModelObservation.metrics.unit",
    );

    if (
      !isLLMObservationMeasurementKind(
        metric.measurementKind,
      )
    ) {
      throw observationError(
        "INVALID_LLM_OBSERVATION_MEASUREMENT_KIND",
        "Observation metric has an unsupported measurement kind.",
        "llmModelObservation.metrics.measurementKind",
      );
    }

    validateStringCollection(
      metric.evidenceIds,
      "llmModelObservation.metrics.evidenceIds",
    );

    validateStringCollection(
      metric.unknowns,
      "llmModelObservation.metrics.unknowns",
    );

    if (
      metric.measurementKind
      === "unknown"
      && metric.unknowns.length
        === 0
    ) {
      throw observationError(
        "UNKNOWN_MEASUREMENT_WITHOUT_UNKNOWN",
        "Unknown measurement kind requires an explicit unknown.",
        "llmModelObservation.metrics",
      );
    }

    ids.push(
      metric.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "llmModelObservation.metrics",
  );
}


/**
 * Validate findings.
 */
function validateFindings(
  value:
    unknown,
): asserts value is readonly LLMObservationFinding[] {
  validateObjectArray(
    value,
    "llmModelObservation.findings",
  );

  const ids:
    string[] = [];

  for (
    const finding
    of value
  ) {
    validateRequiredString(
      finding.id,
      "llmModelObservation.findings.id",
    );

    validateStructuralName(
      finding.name,
      "llmModelObservation.findings.name",
    );

    validateRequiredString(
      finding.claim,
      "llmModelObservation.findings.claim",
    );

    if (
      finding.value !== undefined
    ) {
      validateObservationValue(
        finding.value,
      );
    }

    validateStringCollection(
      finding.evidenceIds,
      "llmModelObservation.findings.evidenceIds",
    );

    validateStringCollection(
      finding.unknowns,
      "llmModelObservation.findings.unknowns",
    );

    validateStringCollection(
      finding.conflicts,
      "llmModelObservation.findings.conflicts",
    );

    ids.push(
      finding.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "llmModelObservation.findings",
  );
}


/**
 * Validate one typed finding value.
 */
function validateObservationValue(
  value:
    unknown,
): asserts value is LLMObservationValue {
  if (
    !isOrdinaryRecord(
      value,
    )
    || !isLLMObservationValueType(
      value.type,
    )
  ) {
    throw observationError(
      "INVALID_LLM_OBSERVATION_VALUE",
      "Observation finding contains an invalid value.",
    );
  }

  switch (
    value.type
  ) {
    case "string":
    case "reference":
      validateRequiredString(
        value.value,
        "llmModelObservation.findings.value",
      );
      return;

    case "number":
      validateFiniteNumber(
        value.value,
        "llmModelObservation.findings.value",
      );
      return;

    case "boolean":
      if (
        typeof value.value
        !== "boolean"
      ) {
        throw observationError(
          "INVALID_LLM_OBSERVATION_VALUE",
          "Boolean observation value must be boolean.",
        );
      }
      return;

    case "strings":
      validateStringCollection(
        value.value,
        "llmModelObservation.findings.value",
      );
      return;

    case "numbers":
      if (
        !Array.isArray(
          value.value,
        )
        || value.value.some(
          item =>
            typeof item !== "number"
            || !Number.isFinite(
              item,
            ),
        )
      ) {
        throw observationError(
          "INVALID_LLM_OBSERVATION_VALUE",
          "Numeric observation collection must contain finite numbers.",
        );
      }
      return;

    case "json":
      if (
        !isJsonValue(
          value.value,
        )
      ) {
        throw observationError(
          "INVALID_LLM_OBSERVATION_JSON",
          "JSON observation value must be portable JSON.",
        );
      }
      return;

    case "null":
      if (
        value.value !== null
      ) {
        throw observationError(
          "INVALID_LLM_OBSERVATION_VALUE",
          "Null observation value must contain null.",
        );
      }
      return;
  }
}


/**
 * Validate retained completed-generation snapshot.
 */
function validateObservedGeneration(
  value:
    unknown,
): asserts value is LLMObservedGeneration {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observationError(
      "INVALID_LLM_OBSERVED_GENERATION",
      "Observed generation must be an ordinary object.",
    );
  }

  for (
    const [
      name,
      item,
    ]
    of [
      [
        "generationId",
        value.generationId,
      ],
      [
        "requestId",
        value.requestId,
      ],
      [
        "adapterId",
        value.adapterId,
      ],
      [
        "modelId",
        value.modelId,
      ],
    ] as const
  ) {
    validateRequiredString(
      item,
      `llmModelObservation.generation.${name}`,
    );
  }

  if (
    !isLLMFinishReason(
      value.finishReason,
    )
  ) {
    throw observationError(
      "INVALID_LLM_OBSERVED_FINISH_REASON",
      "Observed generation has an unsupported finish reason.",
    );
  }

  validateGenerationParameters(
    value.parameters,
  );

  validateTokenUsage(
    value.usage,
  );

  validateGenerationMetrics(
    value.metrics,
  );

  validateStringCollection(
    value.returnedToolCallIds,
    "llmModelObservation.generation.returnedToolCallIds",
  );

  validateTimestamp(
    value.completedAt,
    "llmModelObservation.generation.completedAt",
  );
}


/**
 * Validate source.
 */
function validateSource(
  value:
    unknown,
): asserts value is LLMModelObservationSource {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_SOURCE",
      "Observation source must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "llmModelObservation.source.id",
  );

  if (
    !isLLMModelObservationSourceKind(
      value.kind,
    )
  ) {
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_SOURCE_KIND",
      "Observation source has an unsupported kind.",
    );
  }

  validateOptionalStrings(
    value,
    [
      "providerId",
      "reference",
    ],
    "llmModelObservation.source",
  );
}


/**
 * Validate observer attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is LLMModelObservationAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_ATTRIBUTION",
      "Observation attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "llmModelObservation.attribution.observerContextId",
  );

  validateOptionalStrings(
    value,
    [
      "operationId",
      "contextId",
      "providerId",
    ],
    "llmModelObservation.attribution",
  );
}


/**
 * Validate cross-field semantics.
 */
function validateObservationSemantics(
  observation:
    LLMModelObservation,
): void {
  if (
    observation.kind === "custom"
    && observation.name === undefined
  ) {
    throw observationError(
      "CUSTOM_OBSERVATION_WITHOUT_NAME",
      "Custom observation requires an explicit name.",
    );
  }

  if (
    observation.kind !== "custom"
    && observation.name !== undefined
  ) {
    throw observationError(
      "NAMED_NONCUSTOM_OBSERVATION",
      "Only custom observations may declare a custom name.",
    );
  }

  if (
    (
      observation.kind === "unknown"
      || observation.source.kind
        === "unknown"
    )
    && observation.unknowns.length
      === 0
  ) {
    throw observationError(
      "UNKNOWN_OBSERVATION_WITHOUT_UNKNOWN",
      "Unknown observation structure requires an explicit unknown.",
    );
  }

  if (
    (
      observation.outcome
        === "inconclusive"
      || observation.outcome
        === "deferred"
    )
    && observation.unknowns.length
      === 0
    && observation.conflicts.length
      === 0
  ) {
    throw observationError(
      "UNRESOLVED_OBSERVATION_WITHOUT_STRUCTURE",
      "Inconclusive or deferred observations require an unknown or conflict.",
    );
  }

  if (
    observation.outcome === "observed"
    && observation.metrics.length === 0
    && observation.findings.length === 0
    && observation.generation
      === undefined
  ) {
    throw observationError(
      "OBSERVED_WITHOUT_OBSERVATION",
      "Observed outcome requires a metric, finding, or generation observation.",
    );
  }

  if (
    observation.generation !== undefined
    && observation.generation.modelId
      !== observation.modelId
  ) {
    throw observationError(
      "OBSERVATION_GENERATION_MODEL_MISMATCH",
      "Observed generation belongs to a different model.",
    );
  }

  if (
    observation.generation !== undefined
    && Date.parse(
      observation.generation.completedAt,
    ) > Date.parse(
      observation.observedAt,
    )
  ) {
    throw observationError(
      "GENERATION_AFTER_OBSERVATION",
      "Generation cannot complete after the observation was recorded.",
    );
  }

  if (
    observation.supersedes.includes(
      observation.id,
    )
    || observation.supersededBy
      .includes(
        observation.id,
      )
  ) {
    throw observationError(
      "SELF_SUPERSESSION",
      "Model observation cannot supersede itself.",
    );
  }

  assertNoOverlap(
    observation.supersedes,
    observation.supersededBy,
  );

  if (
    observation.status === "superseded"
    && observation.supersededBy.length
      === 0
  ) {
    throw observationError(
      "SUPERSEDED_OBSERVATION_WITHOUT_SUCCESSOR",
      "Superseded observation must identify a successor.",
    );
  }

  if (
    observation.status !== "superseded"
    && observation.supersededBy.length
      > 0
  ) {
    throw observationError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only a superseded observation may identify a successor.",
    );
  }
}


/**
 * Build generation snapshot.
 */
function snapshotGeneration(
  generation:
    LLMGenerationCompleted,
): LLMObservedGeneration {
  return deepFreeze({
    generationId:
      generation.id,

    requestId:
      generation.requestId,

    adapterId:
      generation.adapterId,

    modelId:
      generation.modelId,

    finishReason:
      generation.finishReason,

    parameters:
      freezeGenerationParameters(
        generation.effectiveParameters,
      ),

    usage:
      Object.freeze({
        ...generation.usage,
      }),

    metrics:
      Object.freeze({
        ...generation.metrics,
      }),

    returnedToolCallIds:
      frozenStrings(
        generation.toolCalls.map(
          call =>
            call.id,
        ),
      ),

    completedAt:
      generation.completedAt,
  });
}


/**
 * Conditions normalization.
 */
function normalizeConditions(
  value:
    Partial<
      LLMObservationConditions
    >,
): LLMObservationConditions {
  return {
    ...(value.adapterId !== undefined
      ? {
          adapterId:
            value.adapterId,
        }
      : {}),

    ...(value.providerId !== undefined
      ? {
          providerId:
            value.providerId,
        }
      : {}),

    ...(value.modelVersion !== undefined
      ? {
          modelVersion:
            value.modelVersion,
        }
      : {}),

    ...(value.region !== undefined
      ? {
          region:
            value.region,
        }
      : {}),

    ...(value.endpointReference
      !== undefined
      ? {
          endpointReference:
            value.endpointReference,
        }
      : {}),

    ...(value.generationParameters
      !== undefined
      ? {
          generationParameters:
            value.generationParameters,
        }
      : {}),

    inputReferenceIds:
      value.inputReferenceIds
      ?? [],

    toolNames:
      value.toolNames
      ?? [],

    environmentLabels:
      value.environmentLabels
      ?? [],

    notes:
      value.notes
      ?? [],
  };
}


/**
 * Freeze conditions.
 */
function freezeConditions(
  value:
    Partial<
      LLMObservationConditions
    >,
): LLMObservationConditions {
  const normalized =
    normalizeConditions(
      value,
    );

  return deepFreeze({
    ...normalized,

    ...(normalized
      .generationParameters
      !== undefined
      ? {
          generationParameters:
            freezeGenerationParameters(
              normalized
                .generationParameters,
            ),
        }
      : {}),

    inputReferenceIds:
      [
        ...normalized
          .inputReferenceIds,
      ],

    toolNames:
      [
        ...normalized.toolNames,
      ],

    environmentLabels:
      [
        ...normalized
          .environmentLabels,
      ],

    notes:
      [
        ...normalized.notes,
      ],
  });
}


/**
 * Freeze metric.
 */
function freezeMetric(
  value:
    LLMObservationMetric,
): LLMObservationMetric {
  return Object.freeze({
    ...value,

    evidenceIds:
      frozenStrings(
        value.evidenceIds,
      ),

    unknowns:
      frozenStrings(
        value.unknowns,
      ),
  });
}


/**
 * Freeze finding.
 */
function freezeFinding(
  value:
    LLMObservationFinding,
): LLMObservationFinding {
  return deepFreeze({
    ...value,

    ...(value.value !== undefined
      ? {
          value:
            freezeObservationValue(
              value.value,
            ),
        }
      : {}),

    evidenceIds:
      [
        ...value.evidenceIds,
      ],

    unknowns:
      [
        ...value.unknowns,
      ],

    conflicts:
      [
        ...value.conflicts,
      ],
  });
}


/**
 * Freeze one observation value.
 */
function freezeObservationValue(
  value:
    LLMObservationValue,
): LLMObservationValue {
  switch (
    value.type
  ) {
    case "strings":
      return Object.freeze({
        type:
          "strings",

        value:
          frozenStrings(
            value.value,
          ),
      });

    case "numbers":
      return Object.freeze({
        type:
          "numbers",

        value:
          Object.freeze([
            ...value.value,
          ]),
      });

    case "json":
      return Object.freeze({
        type:
          "json",

        value:
          deepFreeze(
            cloneJsonValue(
              value.value,
            ),
          ),
      });

    default:
      return Object.freeze({
        ...value,
      });
  }
}


/**
 * Freeze source.
 */
function freezeSource(
  value:
    LLMModelObservationSource,
): LLMModelObservationSource {
  return Object.freeze({
    ...value,
  });
}


/**
 * Freeze attribution.
 */
function freezeAttribution(
  value:
    LLMModelObservationAttribution,
): LLMModelObservationAttribution {
  return Object.freeze({
    ...value,
  });
}


/**
 * Freeze generation parameters.
 */
function freezeGenerationParameters(
  value:
    LLMGenerationParameters,
): LLMGenerationParameters {
  return Object.freeze({
    ...value,

    stop:
      frozenStrings(
        value.stop,
      ),
  });
}


/**
 * Observation structural failure vocabulary.
 */
export type LLMModelObservationErrorCode =
  | "INVALID_LLM_MODEL_OBSERVATION_INPUT"
  | "INVALID_LLM_MODEL_OBSERVATION"
  | "INVALID_LLM_MODEL_OBSERVATION_TYPE"
  | "INVALID_LLM_MODEL_OBSERVATION_STATUS"
  | "INVALID_LLM_MODEL_OBSERVATION_KIND"
  | "INVALID_LLM_MODEL_OBSERVATION_OUTCOME"
  | "INVALID_LLM_OBSERVATION_CONDITIONS"
  | "INVALID_LLM_OBSERVATION_MEASUREMENT_KIND"
  | "INVALID_LLM_OBSERVATION_VALUE"
  | "INVALID_LLM_OBSERVATION_JSON"
  | "INVALID_LLM_OBSERVED_GENERATION"
  | "INVALID_LLM_OBSERVED_FINISH_REASON"
  | "INVALID_LLM_MODEL_OBSERVATION_SOURCE"
  | "INVALID_LLM_MODEL_OBSERVATION_SOURCE_KIND"
  | "INVALID_LLM_MODEL_OBSERVATION_ATTRIBUTION"
  | "OBSERVATION_MANIFEST_MODEL_MISMATCH"
  | "OBSERVATION_GENERATION_MODEL_MISMATCH"
  | "STOPPED_GENERATION_RECORDED_AS_OBSERVED"
  | "CUSTOM_OBSERVATION_WITHOUT_NAME"
  | "NAMED_NONCUSTOM_OBSERVATION"
  | "UNKNOWN_OBSERVATION_WITHOUT_UNKNOWN"
  | "UNKNOWN_MEASUREMENT_WITHOUT_UNKNOWN"
  | "UNRESOLVED_OBSERVATION_WITHOUT_STRUCTURE"
  | "OBSERVED_WITHOUT_OBSERVATION"
  | "GENERATION_AFTER_OBSERVATION"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_OBSERVATION_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "OVERLAPPING_LLM_MODEL_OBSERVATION_VALUES"
  | "INVALID_LLM_MODEL_OBSERVATION_TIMESTAMP"
  | "INVALID_LLM_MODEL_OBSERVATION_FIELD"
  | "INVALID_LLM_MODEL_OBSERVATION_NUMBER"
  | "DUPLICATE_LLM_MODEL_OBSERVATION_VALUE";


export interface LLMModelObservationErrorOptions {
  readonly code:
    LLMModelObservationErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical observation structural failure.
 */
export class LLMModelObservationError
  extends Error {

  readonly code:
    LLMModelObservationErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      LLMModelObservationErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "LLMModelObservationError";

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


/**
 * Construct bounded observation error.
 */
function observationError(
  code:
    LLMModelObservationErrorCode,

  message:
    string,

  path?:
    string,
): LLMModelObservationError {
  return new LLMModelObservationError({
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
 * Validate generation parameters reused from adapter output.
 */
function validateGenerationParameters(
  value:
    unknown,
): asserts value is LLMGenerationParameters {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_FIELD",
      "Generation parameters must be an ordinary object.",
    );
  }

  if (
    value.temperature !== undefined
  ) {
    validateNumberRange(
      value.temperature,
      0,
      2,
      "generationParameters.temperature",
    );
  }

  if (
    value.topP !== undefined
  ) {
    validateNumberRange(
      value.topP,
      0,
      1,
      "generationParameters.topP",
    );
  }

  if (
    value.maximumOutputTokens
    !== undefined
  ) {
    validatePositiveInteger(
      value.maximumOutputTokens,
      "generationParameters.maximumOutputTokens",
    );
  }

  if (
    value.seed !== undefined
  ) {
    validateSafeInteger(
      value.seed,
      "generationParameters.seed",
    );
  }

  validateStringCollection(
    value.stop,
    "generationParameters.stop",
  );

  if (
    value.presencePenalty
    !== undefined
  ) {
    validateNumberRange(
      value.presencePenalty,
      -2,
      2,
      "generationParameters.presencePenalty",
    );
  }

  if (
    value.frequencyPenalty
    !== undefined
  ) {
    validateNumberRange(
      value.frequencyPenalty,
      -2,
      2,
      "generationParameters.frequencyPenalty",
    );
  }
}


/**
 * Validate token-use observation.
 */
function validateTokenUsage(
  value:
    unknown,
): asserts value is LLMTokenUsage {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_FIELD",
      "Token usage must be an ordinary object.",
    );
  }

  for (
    const count
    of [
      value.inputTokens,
      value.outputTokens,
      value.totalTokens,
      value.cachedInputTokens,
      value.reasoningTokens,
    ]
  ) {
    if (
      count !== undefined
    ) {
      validateNonNegativeInteger(
        count,
        "token usage",
      );
    }
  }

  if (
    value.totalTokens !== undefined
    && value.inputTokens !== undefined
    && value.outputTokens !== undefined
    && value.totalTokens
      < value.inputTokens
        + value.outputTokens
  ) {
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_NUMBER",
      "Total tokens cannot be lower than input plus output tokens.",
    );
  }
}


/**
 * Validate generation metrics.
 */
function validateGenerationMetrics(
  value:
    unknown,
): asserts value is LLMGenerationMetrics {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_FIELD",
      "Generation metrics must be an ordinary object.",
    );
  }

  for (
    const metric
    of [
      value.queueDurationMs,
      value.firstTokenDurationMs,
      value.generationDurationMs,
      value.totalDurationMs,
    ]
  ) {
    if (
      metric !== undefined
    ) {
      validateNonNegativeNumber(
        metric,
        "generation metric",
      );
    }
  }
}


/**
 * Shared structural helpers.
 */
function validateObjectArray(
  value:
    unknown,

  path:
    string,
): asserts value is readonly Record<
  string,
  any
>[] {
  if (
    !Array.isArray(
      value,
    )
    || value.some(
      item =>
        !isOrdinaryRecord(
          item,
        ),
    )
  ) {
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_FIELD",
      `${path} must be an array of ordinary objects.`,
      path,
    );
  }
}


function validateOptionalStrings(
  value:
    Record<
      string,
      any
    >,

  names:
    readonly string[],

  path:
    string,
): void {
  for (
    const name
    of names
  ) {
    if (
      value[name] !== undefined
    ) {
      validateRequiredString(
        value[name],
        `${path}.${name}`,
      );
    }
  }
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
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_FIELD",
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
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_FIELD",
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
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_FIELD",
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
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_TIMESTAMP",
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
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_NUMBER",
      `${path} must be finite.`,
      path,
    );
  }
}


function validateNonNegativeNumber(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  validateFiniteNumber(
    value,
    path,
  );

  if (
    value < 0
  ) {
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_NUMBER",
      `${path} must be non-negative.`,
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
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_NUMBER",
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
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_NUMBER",
      `${path} must be a non-negative safe integer.`,
      path,
    );
  }
}


function validateSafeInteger(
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
  ) {
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_NUMBER",
      `${path} must be a safe integer.`,
      path,
    );
  }
}


function validateNumberRange(
  value:
    unknown,

  minimum:
    number,

  maximum:
    number,

  path:
    string,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isFinite(
      value,
    )
    || value < minimum
    || value > maximum
  ) {
    throw observationError(
      "INVALID_LLM_MODEL_OBSERVATION_NUMBER",
      `${path} must be between ${minimum} and ${maximum}.`,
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
      throw observationError(
        "DUPLICATE_LLM_MODEL_OBSERVATION_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
    );
  }
}


function assertNoOverlap(
  first:
    readonly string[],

  second:
    readonly string[],
): void {
  const right =
    new Set(
      second,
    );

  if (
    first.some(
      value =>
        right.has(
          value,
        ),
    )
  ) {
    throw observationError(
      "OVERLAPPING_LLM_MODEL_OBSERVATION_VALUES",
      "Observation cannot both supersede and be superseded by the same record.",
    );
  }
}


/**
 * Portable JSON guard.
 */
function isJsonValue(
  value:
    unknown,
): value is LLMJsonValue {
  if (
    value === null
    || typeof value === "string"
    || typeof value === "boolean"
  ) {
    return true;
  }

  if (
    typeof value === "number"
  ) {
    return Number.isFinite(
      value,
    );
  }

  if (
    Array.isArray(
      value,
    )
  ) {
    return value.every(
      item =>
        isJsonValue(
          item,
        ),
    );
  }

  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    return false;
  }

  return Object.values(
    value,
  ).every(
    item =>
      isJsonValue(
        item,
      ),
  );
}


/**
 * Clone portable JSON.
 */
function cloneJsonValue(
  value:
    LLMJsonValue,
): LLMJsonValue {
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
        item =>
          cloneJsonValue(
            item,
          ),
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
          cloneJsonValue(
            item,
          ),
        ],
      ),
    ),
  );
}


function uniqueStrings(
  values:
    readonly string[],
): readonly string[] {
  return Object.freeze([
    ...new Set(
      values,
    ),
  ]);
}


function frozenStrings(
  values:
    readonly string[],
): readonly string[] {
  return Object.freeze([
    ...values,
  ]);
}


function includesString<
  T extends readonly string[],
>(
  values:
    T,

  value:
    unknown,
): value is T[number] {
  return (
    typeof value === "string"
    && (
      values as readonly string[]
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


/**
 * Freeze ordinary observation-owned structure.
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
