/**
 * NIMMS / OpenLoop LLM
 * Canonical LLM public boundary.
 *
 * OpenLoop LLM exposes four complementary boundaries:
 *
 *   LLMAdapter
 *       Provider-neutral runtime generation boundary.
 *
 *       "What model capability is declared, and can this explicit
 *        generation request be admitted?"
 *
 *   LLMModelManifest
 *       Independently versioned model declaration.
 *
 *       "What is declared about this model, by whom, from which
 *        sources, and under which version?"
 *
 *   LLMModelObservation
 *       Bounded empirical observation.
 *
 *       "What was actually observed under these stated conditions?"
 *
 *   NullLLMAdapter
 *       Contract-compatible representation of known model absence.
 *
 *       "No language model is available here."
 *
 * These structures are related but intentionally not collapsed:
 *
 *   manifest
 *       != model
 *
 *   declaration
 *       != observation
 *
 *   observation
 *       != universal behavior
 *
 *   capability declared
 *       != capability verified
 *
 *   model available
 *       != model appropriate
 *
 *   generation completed
 *       != output correct
 *
 *   model response
 *       != evidence
 *
 *   fluent output
 *       != factual output
 *
 *   tool call proposed
 *       != tool call authorized
 *
 *   tool call authorized
 *       != tool call executed
 *
 *   null model
 *       != unknown model
 *
 *   rejected
 *       != deferred
 *
 * This barrel introduces no inference, retrieval, tool execution,
 * authorization, safety, factual-validation, persistence, or truth
 * semantics of its own.
 */


/**
 * LLM ADAPTER
 *
 * Canonical provider-neutral model capability and generation boundary.
 */
export {
  LLM_BACKENDS,
  LLM_MODEL_STATUSES,
  LLM_MODALITIES,
  LLM_MESSAGE_ROLES,
  LLM_CONTENT_PART_TYPES,
  LLM_RESPONSE_FORMATS,
  LLM_TOOL_CHOICES,
  LLM_GENERATION_OUTCOMES,
  LLM_FINISH_REASONS,

  createLLMAdapter,

  assertLLMAdapterInfo,
  assertLLMModel,

  isLLMBackend,
  isLLMModelStatus,
  isLLMModality,
  isLLMMessageRole,
  isLLMContentPartType,
  isLLMResponseFormat,
  isLLMToolChoice,
  isLLMGenerationOutcome,
  isLLMFinishReason,

  isLLMGenerationCompleted,
  isLLMGenerationRejected,
  isLLMGenerationDeferred,

  hasUnresolvedLLMModel,
  validateRequestAgainstModel,

  LLMAdapterError,
} from "./adapter";

export type {
  LLMAdapterId,
  LLMModelId,
  LLMGenerationId,

  LLMBackend,
  LLMModelStatus,
  LLMModality,
  LLMMessageRole,
  LLMContentPartType,
  LLMResponseFormat,
  LLMToolChoice,
  LLMGenerationOutcome,
  LLMFinishReason,

  LLMJsonValue,
  LLMContentPart,
  LLMMessage,

  LLMToolDefinition,
  LLMToolSelection,
  LLMResponseFormatRequest,

  LLMGenerationParameters,

  LLMModelCapabilities,
  LLMModel,
  LLMAdapterInfo,

  LLMGenerationRequest,
  LLMToolCall,

  LLMTokenUsage,
  LLMGenerationMetrics,

  LLMGenerationCompleted,
  LLMGenerationStopped,
  LLMGenerationResult,

  LLMAdapter,
  LLMAdapterImplementation,

  LLMAdapterRuntime,
  CreateLLMAdapterOptions,

  LLMAdapterErrorCode,
  LLMAdapterErrorOptions,
} from "./adapter";


/**
 * MODEL MANIFEST
 *
 * Canonical durable declaration describing one model, its identity,
 * capabilities, provenance, limits, architecture, deployment,
 * governing references, and lifecycle.
 */
export {
  LLM_MODEL_MANIFEST_TYPE,

  LLM_MODEL_MANIFEST_STATUSES,
  LLM_MODEL_MANIFEST_SOURCE_KINDS,
  LLM_MODEL_DEPLOYMENT_KINDS,
  LLM_MODEL_ARCHITECTURE_KINDS,
  LLM_MODEL_WEIGHT_ACCESS,

  createLLMModelManifest,

  assertLLMModelManifest,
  isLLMModelManifest,

  isLLMModelManifestStatus,
  isLLMModelManifestSourceKind,
  isLLMModelDeploymentKind,
  isLLMModelArchitectureKind,
  isLLMModelWeightAccess,

  isLLMModelManifestCurrent,
  hasUnresolvedLLMModelManifest,

  toLLMModel,
  matchesLLMModelManifest,

  LLMModelManifestError,
} from "./model-manifest";

export type {
  LLMModelManifestId,
  LLMModelManifestStatus,

  LLMModelManifestSourceKind,
  LLMModelDeploymentKind,
  LLMModelArchitectureKind,
  LLMModelWeightAccess,

  LLMManifestModelIdentity,
  LLMManifestLimits,
  LLMManifestArchitecture,
  LLMManifestDeployment,
  LLMManifestTraining,

  LLMManifestGoverningReference,
  LLMManifestEvaluationReference,

  LLMModelManifestSource,
  LLMModelManifestAttribution,

  LLMModelManifest,
  CreateLLMModelManifestInput,

  LLMModelManifestErrorCode,
  LLMModelManifestErrorOptions,
} from "./model-manifest";


/**
 * MODEL OBSERVATION
 *
 * Canonical bounded record of what was observed about one model under
 * explicit conditions.
 */
export {
  LLM_MODEL_OBSERVATION_TYPE,

  LLM_MODEL_OBSERVATION_STATUSES,
  LLM_MODEL_OBSERVATION_KINDS,
  LLM_MODEL_OBSERVATION_OUTCOMES,
  LLM_MODEL_OBSERVATION_SOURCE_KINDS,
  LLM_OBSERVATION_MEASUREMENT_KINDS,
  LLM_OBSERVATION_VALUE_TYPES,

  createLLMModelObservation,

  assertLLMModelObservation,
  isLLMModelObservation,

  isLLMModelObservationStatus,
  isLLMModelObservationKind,
  isLLMModelObservationOutcome,
  isLLMModelObservationSourceKind,
  isLLMObservationMeasurementKind,
  isLLMObservationValueType,

  hasUnresolvedLLMModelObservation,

  getLLMObservationMetric,
  getLLMObservationFindings,

  matchesLLMObservationManifest,
  observeLLMGeneration,

  LLMModelObservationError,
} from "./model-observation";

export type {
  LLMModelObservationId,
  LLMModelObservationStatus,
  LLMModelObservationKind,
  LLMModelObservationOutcome,
  LLMModelObservationSourceKind,

  LLMObservationMeasurementKind,
  LLMObservationValueType,
  LLMObservationValue,

  LLMObservationConditions,
  LLMObservationMetric,
  LLMObservationFinding,

  LLMObservedGeneration,

  LLMModelObservationSource,
  LLMModelObservationAttribution,

  LLMModelObservation,
  CreateLLMModelObservationInput,

  LLMModelObservationErrorCode,
  LLMModelObservationErrorOptions,
} from "./model-observation";


/**
 * NULL MODEL
 *
 * Canonical contract-compatible representation of a known environment
 * without language-model generation capability.
 */
export {
  NULL_LLM_ADAPTER_ID,
  NULL_LLM_ADAPTER_NAME,
  NULL_LLM_ADAPTER_VERSION,

  NULL_LLM_UNAVAILABLE_REASON,
  NULL_LLM_MODEL_NOT_FOUND_REASON,

  NULL_LLM_ADAPTER_INFO,

  createNullLLMAdapter,
  createNullModel,

  isNullLLMAdapter,
  isNullModel,
  isNullLLMAdapterInfo,

  isNullLLMRejection,
  isNullModelRejection,

  NullLLMInvariantError,
} from "./null-model";

export type {
  CreateNullLLMAdapterOptions,
  NullLLMAdapter,

  NullLLMInvariantErrorCode,
  NullLLMInvariantErrorOptions,
} from "./null-model";
