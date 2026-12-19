/**
 * NIMMS / OpenLoop LLM
 * Canonical language-model adapter boundary.
 *
 * An LLMAdapter exposes model capabilities and bounded generation
 * through a provider-neutral OpenLoop contract.
 *
 * It preserves:
 *
 *   - stable adapter and model identity;
 *   - declared model capabilities;
 *   - explicit message and generation input;
 *   - requested and effective generation parameters;
 *   - tool-call structure without executing tools;
 *   - usage and timing observations;
 *   - finish reason and provider attribution;
 *   - evidence, unknowns, and conflicts;
 *   - explicit rejected and deferred outcomes.
 *
 * It does NOT:
 *
 *   - treat model output as fact;
 *   - treat fluent output as reasoning;
 *   - establish model consciousness or intent;
 *   - execute tool calls;
 *   - retrieve external information;
 *   - evaluate IAM or OpenRisk;
 *   - silently select another model or provider;
 *   - silently weaken caller requirements;
 *   - guarantee deterministic output;
 *   - guarantee structured-output validity;
 *   - persist prompts or responses;
 *   - invoke SAI on behalf of the caller.
 *
 * Core invariants:
 *
 *   model available       != model appropriate
 *   capability declared   != capability verified
 *   request accepted      != request safe
 *   generation completed  != output correct
 *   fluent                != factual
 *   model response        != evidence
 *   tool call proposed    != tool call authorized
 *   tool call authorized  != tool call executed
 *   structured requested  != structured valid
 *   temperature zero      != determinism proven
 *   usage reported        != usage independently verified
 *   rejected              != provider failure
 *   deferred              != rejected
 */


/**
 * Stable identities.
 */
export type LLMAdapterId =
  string;


export type LLMModelId =
  string;


export type LLMGenerationId =
  string;


/**
 * Provider/backend classes.
 *
 * These describe the connection boundary rather than a specific vendor.
 */
export const LLM_BACKENDS =
  Object.freeze([
    "local",
    "remote",
    "hybrid",
    "external",
    "null",
    "unknown",
  ] as const);


export type LLMBackend =
  typeof LLM_BACKENDS[number];


/**
 * Model lifecycle.
 */
export const LLM_MODEL_STATUSES =
  Object.freeze([
    "available",
    "busy",
    "unavailable",
    "degraded",
    "retired",
    "unknown",
  ] as const);


export type LLMModelStatus =
  typeof LLM_MODEL_STATUSES[number];


/**
 * Model modalities.
 */
export const LLM_MODALITIES =
  Object.freeze([
    "text",
    "image",
    "audio",
    "video",
    "document",
    "embedding",
    "unknown",
  ] as const);


export type LLMModality =
  typeof LLM_MODALITIES[number];


/**
 * Conversation roles.
 */
export const LLM_MESSAGE_ROLES =
  Object.freeze([
    "system",
    "developer",
    "user",
    "assistant",
    "tool",
  ] as const);


export type LLMMessageRole =
  typeof LLM_MESSAGE_ROLES[number];


/**
 * Message-part kinds.
 */
export const LLM_CONTENT_PART_TYPES =
  Object.freeze([
    "text",
    "image-reference",
    "audio-reference",
    "video-reference",
    "document-reference",
    "json",
  ] as const);


export type LLMContentPartType =
  typeof LLM_CONTENT_PART_TYPES[number];


/**
 * Requested response representations.
 */
export const LLM_RESPONSE_FORMATS =
  Object.freeze([
    "text",
    "json",
    "json-schema",
  ] as const);


export type LLMResponseFormat =
  typeof LLM_RESPONSE_FORMATS[number];


/**
 * Tool-selection modes.
 */
export const LLM_TOOL_CHOICES =
  Object.freeze([
    "none",
    "auto",
    "required",
    "specific",
  ] as const);


export type LLMToolChoice =
  typeof LLM_TOOL_CHOICES[number];


/**
 * Generation outcomes.
 */
export const LLM_GENERATION_OUTCOMES =
  Object.freeze([
    "completed",
    "rejected",
    "deferred",
  ] as const);


export type LLMGenerationOutcome =
  typeof LLM_GENERATION_OUTCOMES[number];


/**
 * Provider finish reasons.
 */
export const LLM_FINISH_REASONS =
  Object.freeze([
    "stop",
    "length",
    "tool-call",
    "content-filter",
    "error",
    "unknown",
  ] as const);


export type LLMFinishReason =
  typeof LLM_FINISH_REASONS[number];


/**
 * Portable JSON value.
 */
export type LLMJsonValue =
  | null
  | boolean
  | number
  | string
  | readonly LLMJsonValue[]
  | {
      readonly [
        key:
          string
      ]:
        LLMJsonValue;
    };


/**
 * Message content.
 */
export type LLMContentPart =
  | {
      readonly type:
        "text";

      readonly text:
        string;
    }
  | {
      readonly type:
        "image-reference"
        | "audio-reference"
        | "video-reference"
        | "document-reference";

      readonly reference:
        string;

      readonly mediaType?:
        string;
    }
  | {
      readonly type:
        "json";

      readonly value:
        LLMJsonValue;
    };


/**
 * One conversation message.
 *
 * Tool-result messages retain the call they answer. They do not execute
 * that call.
 */
export interface LLMMessage {
  readonly id:
    string;

  readonly role:
    LLMMessageRole;

  readonly content:
    readonly LLMContentPart[];

  readonly name?:
    string;

  readonly toolCallId?:
    string;

  readonly createdAt?:
    string;
}


/**
 * Tool parameter definition.
 *
 * `parameters` is a portable JSON Schema-like object supplied to the
 * provider. This module checks portability but does not implement JSON
 * Schema validation.
 */
export interface LLMToolDefinition {
  readonly name:
    string;

  readonly description:
    string;

  readonly parameters:
    Readonly<
      Record<
        string,
        LLMJsonValue
      >
    >;
}


/**
 * Tool-choice request.
 */
export type LLMToolSelection =
  | {
      readonly mode:
        "none"
        | "auto"
        | "required";
    }
  | {
      readonly mode:
        "specific";

      readonly name:
        string;
    };


/**
 * Structured-response request.
 *
 * `schema` is required only for json-schema.
 */
export type LLMResponseFormatRequest =
  | {
      readonly format:
        "text"
        | "json";
    }
  | {
      readonly format:
        "json-schema";

      readonly name:
        string;

      readonly schema:
        Readonly<
          Record<
            string,
            LLMJsonValue
          >
        >;

      readonly strict:
        boolean;
    };


/**
 * Generation parameters.
 *
 * Values describe caller intent. Concrete providers may reject
 * unsupported combinations but may not silently change them.
 */
export interface LLMGenerationParameters {
  readonly temperature?:
    number;

  readonly topP?:
    number;

  readonly maximumOutputTokens?:
    number;

  readonly seed?:
    number;

  readonly stop:
    readonly string[];

  readonly presencePenalty?:
    number;

  readonly frequencyPenalty?:
    number;
}


/**
 * Declared model capabilities.
 */
export interface LLMModelCapabilities {
  readonly inputModalities:
    readonly LLMModality[];

  readonly outputModalities:
    readonly LLMModality[];

  readonly maximumContextTokens?:
    number;

  readonly maximumOutputTokens?:
    number;

  readonly supportsSystemMessages:
    boolean;

  readonly supportsDeveloperMessages:
    boolean;

  readonly supportsToolCalls:
    boolean;

  readonly supportsParallelToolCalls:
    boolean;

  readonly supportsJsonOutput:
    boolean;

  readonly supportsJsonSchema:
    boolean;

  readonly supportsSeed:
    boolean;

  readonly supportsStreaming:
    boolean;

  readonly features:
    readonly string[];

  readonly limitations:
    readonly string[];
}


/**
 * Canonical model description.
 *
 * Descriptive information belongs here until model-manifest.ts defines a
 * richer independently versioned manifest.
 */
export interface LLMModel {
  readonly id:
    LLMModelId;

  readonly name:
    string;

  readonly provider:
    string;

  readonly version?:
    string;

  readonly status:
    LLMModelStatus;

  readonly capabilities:
    LLMModelCapabilities;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Adapter information.
 */
export interface LLMAdapterInfo {
  readonly id:
    LLMAdapterId;

  readonly name:
    string;

  readonly version:
    string;

  readonly backend:
    LLMBackend;

  readonly models:
    readonly LLMModel[];
}


/**
 * Canonical generation request.
 */
export interface LLMGenerationRequest {
  readonly id:
    string;

  readonly modelId?:
    LLMModelId;

  readonly messages:
    readonly LLMMessage[];

  readonly parameters:
    LLMGenerationParameters;

  readonly response:
    LLMResponseFormatRequest;

  readonly tools:
    readonly LLMToolDefinition[];

  readonly toolChoice:
    LLMToolSelection;

  readonly contextId?:
    string;

  readonly operationId?:
    string;

  readonly requestedAt:
    string;
}


/**
 * Tool call proposed by the model.
 *
 * Arguments are retained as provider output. They are not authorization
 * and are never executed by this adapter.
 */
export interface LLMToolCall {
  readonly id:
    string;

  readonly name:
    string;

  readonly arguments:
    LLMJsonValue;
}


/**
 * Token-use observations.
 *
 * These values are provider reports rather than independently verified
 * tokenization measurements.
 */
export interface LLMTokenUsage {
  readonly inputTokens?:
    number;

  readonly outputTokens?:
    number;

  readonly totalTokens?:
    number;

  readonly cachedInputTokens?:
    number;

  readonly reasoningTokens?:
    number;
}


/**
 * Generation timing observations.
 */
export interface LLMGenerationMetrics {
  readonly queueDurationMs?:
    number;

  readonly firstTokenDurationMs?:
    number;

  readonly generationDurationMs?:
    number;

  readonly totalDurationMs?:
    number;
}


/**
 * Completed generation.
 */
export interface LLMGenerationCompleted {
  readonly id:
    LLMGenerationId;

  readonly outcome:
    "completed";

  readonly requestId:
    string;

  readonly adapterId:
    LLMAdapterId;

  readonly modelId:
    LLMModelId;

  readonly message:
    LLMMessage;

  readonly toolCalls:
    readonly LLMToolCall[];

  readonly finishReason:
    LLMFinishReason;

  readonly effectiveParameters:
    LLMGenerationParameters;

  readonly usage:
    LLMTokenUsage;

  readonly metrics:
    LLMGenerationMetrics;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly completedAt:
    string;
}


/**
 * Rejected or deferred generation.
 */
export interface LLMGenerationStopped {
  readonly id:
    LLMGenerationId;

  readonly outcome:
    "rejected"
    | "deferred";

  readonly requestId:
    string;

  readonly adapterId:
    LLMAdapterId;

  readonly modelId?:
    LLMModelId;

  readonly reason:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly completedAt:
    string;
}


/**
 * Canonical generation result.
 */
export type LLMGenerationResult =
  | LLMGenerationCompleted
  | LLMGenerationStopped;


/**
 * Public provider-neutral adapter.
 */
export interface LLMAdapter {
  readonly info:
    LLMAdapterInfo;

  refresh():
    | LLMAdapterInfo
    | Promise<
        LLMAdapterInfo
      >;

  generate(
    request:
      LLMGenerationRequest,
  ):
    | LLMGenerationResult
    | Promise<
        LLMGenerationResult
      >;
}


/**
 * Concrete provider implementation.
 */
export interface LLMAdapterImplementation {
  readonly info:
    LLMAdapterInfo;

  refresh?():
    | LLMAdapterInfo
    | Promise<
        LLMAdapterInfo
      >;

  generate(
    request:
      LLMGenerationRequest,

    model:
      LLMModel,
  ):
    | LLMGenerationResult
    | Promise<
        LLMGenerationResult
      >;
}


/**
 * Injectable runtime.
 */
export interface LLMAdapterRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Construction options.
 */
export interface CreateLLMAdapterOptions {
  readonly implementation:
    LLMAdapterImplementation;

  readonly runtime?:
    Partial<
      LLMAdapterRuntime
    >;
}


/**
 * Create one guarded LLM adapter.
 *
 * The wrapper:
 *
 *   - validates adapter and model declarations;
 *   - selects only an explicitly compatible model;
 *   - rejects unsupported request structure;
 *   - defers unresolved capability decisions;
 *   - checks provider-result lineage;
 *   - converts unexpected provider failures into LLMAdapterError.
 *
 * It does not silently select another provider, execute tool calls, or
 * reinterpret model output.
 */
export function createLLMAdapter(
  options:
    CreateLLMAdapterOptions,
): LLMAdapter {
  validateOptions(
    options,
  );

  const runtime =
    createRuntime(
      options.runtime,
    );

  let info =
    freezeAdapterInfo(
      options.implementation
        .info,
    );

  return Object.freeze({
    get info() {
      return info;
    },

    async refresh():
      Promise<
        LLMAdapterInfo
      > {
      if (
        options.implementation
          .refresh === undefined
      ) {
        return info;
      }

      const refreshed =
        await options.implementation
          .refresh();

      assertLLMAdapterInfo(
        refreshed,
      );

      if (
        refreshed.id !== info.id
      ) {
        throw adapterError(
          "LLM_ADAPTER_ID_CHANGED",
          "LLM adapter refresh cannot change adapter identity.",
        );
      }

      info =
        freezeAdapterInfo(
          refreshed,
        );

      return info;
    },

    async generate(
      request:
        LLMGenerationRequest,
    ): Promise<
      LLMGenerationResult
    > {
      validateGenerationRequest(
        request,
      );

      const selection =
        selectModel(
          info,
          request,
        );

      if (
        selection.status
        !== "selected"
      ) {
        return stoppedResult({
          runtime,
          info,
          request,

          outcome:
            selection.status
            === "deferred"
              ? "deferred"
              : "rejected",

          reason:
            selection.reason,

          unknowns:
            selection.status
            === "deferred"
              ? selection.unknowns
              : [],

          conflicts:
            selection.status
            === "deferred"
              ? selection.conflicts
              : [],
        });
      }

      const support =
        validateRequestAgainstModel(
          request,
          selection.model,
        );

      if (
        support.status
        !== "supported"
      ) {
        return stoppedResult({
          runtime,
          info,
          request,

          model:
            selection.model,

          outcome:
            support.status
            === "unknown"
              ? "deferred"
              : "rejected",

          reason:
            support.reason,

          unknowns:
            support.status
            === "unknown"
              ? [
                  support.reason,
                ]
              : [],

          conflicts:
            [],
        });
      }

      try {
        const result =
          await options
            .implementation
            .generate(
              request,
              selection.model,
            );

        validateGenerationResult(
          result,
        );

        if (
          result.requestId
          !== request.id
        ) {
          throw adapterError(
            "LLM_GENERATION_REQUEST_MISMATCH",
            "LLM generation result belongs to another request.",
          );
        }

        if (
          result.adapterId
          !== info.id
        ) {
          throw adapterError(
            "LLM_GENERATION_ADAPTER_MISMATCH",
            "LLM generation result belongs to another adapter.",
          );
        }

        if (
          result.modelId !== undefined
          && result.modelId
          !== selection.model.id
        ) {
          throw adapterError(
            "LLM_GENERATION_MODEL_MISMATCH",
            "LLM generation result belongs to another model.",
          );
        }

        if (
          result.outcome === "completed"
          && !sameParameters(
            result.effectiveParameters,
            request.parameters,
          )
        ) {
          throw adapterError(
            "LLM_EFFECTIVE_PARAMETERS_MISMATCH",
            "LLM provider silently changed generation parameters.",
          );
        }

        return deepFreeze(
          cloneGenerationResult(
            result,
          ),
        );
      } catch (
        error:
          unknown
      ) {
        if (
          error instanceof
          LLMAdapterError
        ) {
          throw error;
        }

        throw new LLMAdapterError({
          code:
            "LLM_PROVIDER_FAILED",

          message:
            "LLM adapter implementation failed unexpectedly.",

          requestId:
            request.id,

          cause:
            error,
        });
      }
    },
  });
}


/**
 * Validate adapter information.
 */
export function assertLLMAdapterInfo(
  value:
    unknown,
): asserts value is LLMAdapterInfo {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw adapterError(
      "INVALID_LLM_ADAPTER_INFO",
      "LLM adapter info must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "llmAdapter.id",
  );

  validateRequiredString(
    value.name,
    "llmAdapter.name",
  );

  validateVersion(
    value.version,
    "llmAdapter.version",
  );

  if (
    !isLLMBackend(
      value.backend,
    )
  ) {
    throw adapterError(
      "INVALID_LLM_BACKEND",
      "LLM adapter has an unsupported backend.",
    );
  }

  if (
    !Array.isArray(
      value.models,
    )
  ) {
    throw adapterError(
      "INVALID_LLM_MODELS",
      "LLM adapter models must be an array.",
    );
  }

  const modelIds:
    string[] = [];

  for (
    const model
    of value.models
  ) {
    assertLLMModel(
      model,
    );

    modelIds.push(
      model.id,
    );
  }

  assertUniqueStrings(
    modelIds,
    "llmAdapter.models",
  );

  if (
    value.backend === "unknown"
    && !value.models.some(
      model =>
        model.unknowns.length > 0,
    )
  ) {
    throw adapterError(
      "UNKNOWN_LLM_ADAPTER_WITHOUT_UNKNOWN",
      "Unknown LLM backend requires explicit unresolved model structure.",
    );
  }
}


/**
 * Validate one model declaration.
 */
export function assertLLMModel(
  value:
    unknown,
): asserts value is LLMModel {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw adapterError(
      "INVALID_LLM_MODEL",
      "LLM model must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "llmModel.id",
  );

  validateRequiredString(
    value.name,
    "llmModel.name",
  );

  validateRequiredString(
    value.provider,
    "llmModel.provider",
  );

  if (
    value.version !== undefined
  ) {
    validateRequiredString(
      value.version,
      "llmModel.version",
    );
  }

  if (
    !isLLMModelStatus(
      value.status,
    )
  ) {
    throw adapterError(
      "INVALID_LLM_MODEL_STATUS",
      "LLM model has an unsupported status.",
    );
  }

  validateCapabilities(
    value.capabilities,
  );

  validateStringCollection(
    value.evidenceIds,
    "llmModel.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "llmModel.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "llmModel.conflicts",
  );

  if (
    (
      value.status === "unknown"
      || value.capabilities
        .inputModalities
        .includes(
          "unknown",
        )
      || value.capabilities
        .outputModalities
        .includes(
          "unknown",
        )
    )
    && value.unknowns.length === 0
  ) {
    throw adapterError(
      "UNKNOWN_LLM_MODEL_WITHOUT_UNKNOWN",
      "Unknown model structure requires an explicit unknown.",
    );
  }
}


/**
 * Vocabulary guards.
 */
export function isLLMBackend(
  value:
    unknown,
): value is LLMBackend {
  return includesString(
    LLM_BACKENDS,
    value,
  );
}


export function isLLMModelStatus(
  value:
    unknown,
): value is LLMModelStatus {
  return includesString(
    LLM_MODEL_STATUSES,
    value,
  );
}


export function isLLMModality(
  value:
    unknown,
): value is LLMModality {
  return includesString(
    LLM_MODALITIES,
    value,
  );
}


export function isLLMMessageRole(
  value:
    unknown,
): value is LLMMessageRole {
  return includesString(
    LLM_MESSAGE_ROLES,
    value,
  );
}


export function isLLMContentPartType(
  value:
    unknown,
): value is LLMContentPartType {
  return includesString(
    LLM_CONTENT_PART_TYPES,
    value,
  );
}


export function isLLMResponseFormat(
  value:
    unknown,
): value is LLMResponseFormat {
  return includesString(
    LLM_RESPONSE_FORMATS,
    value,
  );
}


export function isLLMToolChoice(
  value:
    unknown,
): value is LLMToolChoice {
  return includesString(
    LLM_TOOL_CHOICES,
    value,
  );
}


export function isLLMGenerationOutcome(
  value:
    unknown,
): value is LLMGenerationOutcome {
  return includesString(
    LLM_GENERATION_OUTCOMES,
    value,
  );
}


export function isLLMFinishReason(
  value:
    unknown,
): value is LLMFinishReason {
  return includesString(
    LLM_FINISH_REASONS,
    value,
  );
}


/**
 * Result helpers.
 */
export function isLLMGenerationCompleted(
  result:
    LLMGenerationResult,
): result is LLMGenerationCompleted {
  return result.outcome
    === "completed";
}


export function isLLMGenerationRejected(
  result:
    LLMGenerationResult,
): boolean {
  return result.outcome
    === "rejected";
}


export function isLLMGenerationDeferred(
  result:
    LLMGenerationResult,
): boolean {
  return result.outcome
    === "deferred";
}


/**
 * Return whether model metadata retains unresolved structure.
 */
export function hasUnresolvedLLMModel(
  model:
    LLMModel,
): boolean {
  assertLLMModel(
    model,
  );

  return (
    model.status === "unknown"
    || model.capabilities
      .inputModalities
      .includes(
        "unknown",
      )
    || model.capabilities
      .outputModalities
      .includes(
        "unknown",
      )
    || model.unknowns.length > 0
    || model.conflicts.length > 0
  );
}


/**
 * Validate one request against declared model capability.
 *
 * This evaluates declarations only. It does not prove that the provider
 * will follow instructions, return valid JSON, or generate correct
 * content.
 */
export function validateRequestAgainstModel(
  request:
    LLMGenerationRequest,

  model:
    LLMModel,
):
  | {
      readonly status:
        "supported";
    }
  | {
      readonly status:
        "unsupported"
        | "unknown";

      readonly reason:
        string;
    } {
  validateGenerationRequest(
    request,
  );

  assertLLMModel(
    model,
  );

  if (
    hasUnresolvedLLMModel(
      model,
    )
  ) {
    return Object.freeze({
      status:
        "unknown",

      reason:
        "llm-model-capability-unresolved",
    });
  }

  if (
    model.status !== "available"
    && model.status !== "busy"
  ) {
    return Object.freeze({
      status:
        "unsupported",

      reason:
        "llm-model-unavailable",
    });
  }

  if (
    request.messages.some(
      message =>
        message.role === "system",
    )
    && !model.capabilities
      .supportsSystemMessages
  ) {
    return Object.freeze({
      status:
        "unsupported",

      reason:
        "llm-system-messages-not-supported",
    });
  }

  if (
    request.messages.some(
      message =>
        message.role === "developer",
    )
    && !model.capabilities
      .supportsDeveloperMessages
  ) {
    return Object.freeze({
      status:
        "unsupported",

      reason:
        "llm-developer-messages-not-supported",
    });
  }

  const requiredModalities =
    inferInputModalities(
      request.messages,
    );

  const missingModalities =
    requiredModalities.filter(
      modality =>
        !model.capabilities
          .inputModalities
          .includes(
            modality,
          ),
    );

  if (
    missingModalities.length > 0
  ) {
    return Object.freeze({
      status:
        "unsupported",

      reason:
        `llm-input-modality-not-supported:${missingModalities.join(
          ",",
        )}`,
    });
  }

  if (
    request.tools.length > 0
    && !model.capabilities
      .supportsToolCalls
  ) {
    return Object.freeze({
      status:
        "unsupported",

      reason:
        "llm-tool-calls-not-supported",
    });
  }

  if (
    request.response.format === "json"
    && !model.capabilities
      .supportsJsonOutput
  ) {
    return Object.freeze({
      status:
        "unsupported",

      reason:
        "llm-json-output-not-supported",
    });
  }

  if (
    request.response.format
    === "json-schema"
    && !model.capabilities
      .supportsJsonSchema
  ) {
    return Object.freeze({
      status:
        "unsupported",

      reason:
        "llm-json-schema-not-supported",
    });
  }

  if (
    request.parameters.seed
    !== undefined
    && !model.capabilities
      .supportsSeed
  ) {
    return Object.freeze({
      status:
        "unsupported",

      reason:
        "llm-seed-not-supported",
    });
  }

  if (
    request.parameters
      .maximumOutputTokens
    !== undefined
    && model.capabilities
      .maximumOutputTokens
    !== undefined
    && request.parameters
      .maximumOutputTokens
    > model.capabilities
      .maximumOutputTokens
  ) {
    return Object.freeze({
      status:
        "unsupported",

      reason:
        "llm-maximum-output-tokens-exceeded",
    });
  }

  return Object.freeze({
    status:
      "supported",
  });
}


/**
 * Model selection.
 */
type LLMModelSelection =
  | {
      readonly status:
        "selected";

      readonly model:
        LLMModel;
    }
  | {
      readonly status:
        "rejected";

      readonly reason:
        string;
    }
  | {
      readonly status:
        "deferred";

      readonly reason:
        string;

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    };


function selectModel(
  info:
    LLMAdapterInfo,

  request:
    LLMGenerationRequest,
): LLMModelSelection {
  if (
    request.modelId !== undefined
  ) {
    const model =
      info.models.find(
        candidate =>
          candidate.id
          === request.modelId,
      );

    if (
      model === undefined
    ) {
      return Object.freeze({
        status:
          "rejected",

        reason:
          "requested-llm-model-not-found",
      });
    }

    if (
      hasUnresolvedLLMModel(
        model,
      )
    ) {
      return Object.freeze({
        status:
          "deferred",

        reason:
          "requested-llm-model-unresolved",

        unknowns:
          model.unknowns,

        conflicts:
          model.conflicts,
      });
    }

    return Object.freeze({
      status:
        "selected",

      model,
    });
  }

  let unresolved = false;

  for (
    const model
    of info.models
  ) {
    const support =
      validateRequestAgainstModel(
        request,
        model,
      );

    if (
      support.status === "supported"
      && model.status === "available"
    ) {
      return Object.freeze({
        status:
          "selected",

        model,
      });
    }

    if (
      support.status === "unknown"
    ) {
      unresolved = true;
    }
  }

  if (
    unresolved
  ) {
    return Object.freeze({
      status:
        "deferred",

      reason:
        "llm-model-selection-unresolved",

      unknowns:
        Object.freeze([
          "One or more candidate model capabilities are unresolved.",
        ]),

      conflicts:
        Object.freeze([]),
    });
  }

  return Object.freeze({
    status:
      "rejected",

    reason:
      "no-compatible-llm-model",
  });
}


/**
 * Validate adapter construction.
 */
function validateOptions(
  options:
    CreateLLMAdapterOptions,
): void {
  if (
    !isOrdinaryRecord(
      options,
    )
    || !isOrdinaryRecord(
      options.implementation,
    )
  ) {
    throw adapterError(
      "INVALID_LLM_ADAPTER_OPTIONS",
      "LLM adapter options require an implementation.",
    );
  }

  assertLLMAdapterInfo(
    options.implementation
      .info,
  );

  if (
    typeof options.implementation
      .generate !== "function"
  ) {
    throw adapterError(
      "INVALID_LLM_ADAPTER_IMPLEMENTATION",
      "LLM adapter implementation requires generate().",
    );
  }

  if (
    options.implementation.refresh
    !== undefined
    && typeof options
      .implementation.refresh
    !== "function"
  ) {
    throw adapterError(
      "INVALID_LLM_ADAPTER_IMPLEMENTATION",
      "LLM adapter refresh must be a function.",
    );
  }
}


/**
 * Validate generation request.
 */
function validateGenerationRequest(
  request:
    LLMGenerationRequest,
): void {
  if (
    !isOrdinaryRecord(
      request,
    )
  ) {
    throw adapterError(
      "INVALID_LLM_GENERATION_REQUEST",
      "LLM generation request must be an ordinary object.",
    );
  }

  validateRequiredString(
    request.id,
    "llmGenerationRequest.id",
  );

  if (
    request.modelId !== undefined
  ) {
    validateRequiredString(
      request.modelId,
      "llmGenerationRequest.modelId",
    );
  }

  validateMessages(
    request.messages,
  );

  if (
    request.messages.length === 0
  ) {
    throw adapterError(
      "EMPTY_LLM_MESSAGES",
      "LLM generation requires at least one message.",
    );
  }

  validateParameters(
    request.parameters,
  );

  validateResponseRequest(
    request.response,
  );

  validateTools(
    request.tools,
  );

  validateToolSelection(
    request.toolChoice,
  );

  if (
    request.toolChoice.mode
    !== "none"
    && request.tools.length === 0
  ) {
    throw adapterError(
      "LLM_TOOL_CHOICE_WITHOUT_TOOLS",
      "Tool selection requires at least one tool definition.",
    );
  }

  if (
    request.toolChoice.mode === "specific"
  ) {
    const specificToolName =
      request.toolChoice.name;

    if (
      !request.tools.some(
        tool =>
          tool.name === specificToolName,
      )
    ) {
      throw adapterError(
        "LLM_SPECIFIC_TOOL_NOT_DECLARED",
        "Specific tool choice references an undeclared tool.",
      );
    }
  }

  if (
    request.contextId !== undefined
  ) {
    validateRequiredString(
      request.contextId,
      "llmGenerationRequest.contextId",
    );
  }

  if (
    request.operationId !== undefined
  ) {
    validateRequiredString(
      request.operationId,
      "llmGenerationRequest.operationId",
    );
  }

  validateTimestamp(
    request.requestedAt,
    "llmGenerationRequest.requestedAt",
  );
}


/**
 * Validate messages.
 */
function validateMessages(
  value:
    unknown,
): asserts value is readonly LLMMessage[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw adapterError(
      "INVALID_LLM_MESSAGES",
      "LLM messages must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const message
    of value
  ) {
    if (
      !isOrdinaryRecord(
        message,
      )
    ) {
    throw adapterError(
      "INVALID_LLM_MESSAGE",
      "LLM message must be an ordinary object.",
    );
    }

    validateRequiredString(
      message.id,
      "llmMessage.id",
    );

    if (
      !isLLMMessageRole(
        message.role,
      )
    ) {
      throw adapterError(
        "INVALID_LLM_MESSAGE_ROLE",
        "LLM message has an unsupported role.",
      );
    }

    if (
      !Array.isArray(
        message.content,
      )
      || message.content.length === 0
    ) {
      throw adapterError(
        "EMPTY_LLM_MESSAGE_CONTENT",
        "LLM message requires at least one content part.",
      );
    }

    for (
      const part
      of message.content
    ) {
      validateContentPart(
        part,
      );
    }

    if (
      message.name !== undefined
    ) {
      validateRequiredString(
        message.name,
        "llmMessage.name",
      );
    }

    if (
      message.toolCallId
      !== undefined
    ) {
      validateRequiredString(
        message.toolCallId,
        "llmMessage.toolCallId",
      );
    }

    if (
      message.role === "tool"
      && message.toolCallId
      === undefined
    ) {
      throw adapterError(
        "LLM_TOOL_MESSAGE_WITHOUT_CALL_ID",
        "Tool message requires a tool-call identifier.",
      );
    }

    if (
      message.role !== "tool"
      && message.toolCallId
      !== undefined
    ) {
      throw adapterError(
        "LLM_NONTOOL_MESSAGE_WITH_CALL_ID",
        "Only tool messages may reference a tool-call identifier.",
      );
    }

    if (
      message.createdAt !== undefined
    ) {
      validateTimestamp(
        message.createdAt,
        "llmMessage.createdAt",
      );
    }

    ids.push(
      message.id,
    );
  }

  assertUniqueStrings(
    ids,
    "llmMessages",
  );
}


/**
 * Validate one content part.
 */
function validateContentPart(
  value:
    unknown,
): asserts value is LLMContentPart {
  if (
    !isOrdinaryRecord(
      value,
    )
    || !isLLMContentPartType(
      value.type,
    )
  ) {
    throw adapterError(
      "INVALID_LLM_CONTENT_PART",
      "LLM content part is invalid.",
    );
  }

  if (
    value.type === "text"
  ) {
    validateRequiredString(
      value.text,
      "llmContent.text",
    );

    return;
  }

  if (
    value.type === "json"
  ) {
    if (
      !isJsonValue(
        value.value,
      )
    ) {
      throw adapterError(
        "INVALID_LLM_JSON",
        "LLM JSON content must be portable JSON.",
      );
    }

    return;
  }

  validateRequiredString(
    value.reference,
    "llmContent.reference",
  );

  if (
    value.mediaType !== undefined
  ) {
    validateRequiredString(
      value.mediaType,
      "llmContent.mediaType",
    );
  }
}


/**
 * Validate parameters.
 */
function validateParameters(
  value:
    unknown,
): asserts value is LLMGenerationParameters {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw adapterError(
      "INVALID_LLM_PARAMETERS",
      "LLM generation parameters must be an ordinary object.",
    );
  }

  if (
    value.temperature !== undefined
  ) {
    validateNumberRange(
      value.temperature,
      0,
      2,
      "llmParameters.temperature",
    );
  }

  if (
    value.topP !== undefined
  ) {
    validateNumberRange(
      value.topP,
      0,
      1,
      "llmParameters.topP",
    );
  }

  if (
    value.maximumOutputTokens
    !== undefined
  ) {
    validatePositiveInteger(
      value.maximumOutputTokens,
      "llmParameters.maximumOutputTokens",
    );
  }

  if (
    value.seed !== undefined
  ) {
    validateSafeInteger(
      value.seed,
      "llmParameters.seed",
    );
  }

  validateStringCollection(
    value.stop,
    "llmParameters.stop",
  );

  if (
    value.presencePenalty
    !== undefined
  ) {
    validateNumberRange(
      value.presencePenalty,
      -2,
      2,
      "llmParameters.presencePenalty",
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
      "llmParameters.frequencyPenalty",
    );
  }
}


/**
 * Validate response request.
 */
function validateResponseRequest(
  value:
    unknown,
): asserts value is LLMResponseFormatRequest {
  if (
    !isOrdinaryRecord(
      value,
    )
    || !isLLMResponseFormat(
      value.format,
    )
  ) {
    throw adapterError(
      "INVALID_LLM_RESPONSE_FORMAT",
      "LLM response-format request is invalid.",
    );
  }

  if (
    value.format === "json-schema"
  ) {
    validateRequiredString(
      value.name,
      "llmResponse.name",
    );

    if (
      !isOrdinaryRecord(
        value.schema,
      )
      || !isJsonValue(
        value.schema,
      )
    ) {
      throw adapterError(
        "INVALID_LLM_JSON_SCHEMA",
        "LLM response schema must be a portable JSON object.",
      );
    }

    if (
      typeof value.strict
      !== "boolean"
    ) {
      throw adapterError(
        "INVALID_LLM_RESPONSE_FORMAT",
        "LLM schema strict flag must be boolean.",
      );
    }
  }
}


/**
 * Validate tool definitions.
 */
function validateTools(
  value:
    unknown,
): asserts value is readonly LLMToolDefinition[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw adapterError(
      "INVALID_LLM_TOOLS",
      "LLM tools must be an array.",
    );
  }

  const names:
    string[] = [];

  for (
    const tool
    of value
  ) {
    if (
      !isOrdinaryRecord(
        tool,
      )
    ) {
      throw adapterError(
        "INVALID_LLM_TOOL",
        "LLM tool definition must be an ordinary object.",
      );
    }

    validateStructuralName(
      tool.name,
      "llmTool.name",
    );

    validateRequiredString(
      tool.description,
      "llmTool.description",
    );

    if (
      !isOrdinaryRecord(
        tool.parameters,
      )
      || !isJsonValue(
        tool.parameters,
      )
    ) {
      throw adapterError(
        "INVALID_LLM_TOOL_PARAMETERS",
        "LLM tool parameters must be a portable JSON object.",
      );
    }

    names.push(
      tool.name,
    );
  }

  assertUniqueStrings(
    names,
    "llmTools",
  );
}


/**
 * Validate tool selection.
 */
function validateToolSelection(
  value:
    unknown,
): asserts value is LLMToolSelection {
  if (
    !isOrdinaryRecord(
      value,
    )
    || !isLLMToolChoice(
      value.mode,
    )
  ) {
    throw adapterError(
      "INVALID_LLM_TOOL_CHOICE",
      "LLM tool choice is invalid.",
    );
  }

  if (
    value.mode === "specific"
  ) {
    validateStructuralName(
      value.name,
      "llmToolChoice.name",
    );
  }
}


/**
 * Validate capabilities.
 */
function validateCapabilities(
  value:
    unknown,
): asserts value is LLMModelCapabilities {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw adapterError(
      "INVALID_LLM_CAPABILITIES",
      "LLM model capabilities must be an ordinary object.",
    );
  }

  validateModalities(
    value.inputModalities,
    "llmCapabilities.inputModalities",
  );

  validateModalities(
    value.outputModalities,
    "llmCapabilities.outputModalities",
  );

  if (
    value.maximumContextTokens
    !== undefined
  ) {
    validatePositiveInteger(
      value.maximumContextTokens,
      "llmCapabilities.maximumContextTokens",
    );
  }

  if (
    value.maximumOutputTokens
    !== undefined
  ) {
    validatePositiveInteger(
      value.maximumOutputTokens,
      "llmCapabilities.maximumOutputTokens",
    );
  }

  for (
    const flag
    of [
      value.supportsSystemMessages,
      value.supportsDeveloperMessages,
      value.supportsToolCalls,
      value.supportsParallelToolCalls,
      value.supportsJsonOutput,
      value.supportsJsonSchema,
      value.supportsSeed,
      value.supportsStreaming,
    ]
  ) {
    if (
      typeof flag !== "boolean"
    ) {
      throw adapterError(
        "INVALID_LLM_CAPABILITIES",
        "LLM capability flags must be boolean.",
      );
    }
  }

  if (
    value.supportsParallelToolCalls
    && !value.supportsToolCalls
  ) {
    throw adapterError(
      "INVALID_LLM_CAPABILITIES",
      "Parallel tool calls require tool-call support.",
    );
  }

  if (
    value.supportsJsonSchema
    && !value.supportsJsonOutput
  ) {
    throw adapterError(
      "INVALID_LLM_CAPABILITIES",
      "JSON Schema support requires JSON-output support.",
    );
  }

  validateStringCollection(
    value.features,
    "llmCapabilities.features",
  );

  validateStringCollection(
    value.limitations,
    "llmCapabilities.limitations",
  );
}


/**
 * Validate provider result.
 */
function validateGenerationResult(
  value:
    LLMGenerationResult,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw adapterError(
      "INVALID_LLM_GENERATION_RESULT",
      "LLM generation result must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "llmGenerationResult.id",
  );

  if (
    !isLLMGenerationOutcome(
      value.outcome,
    )
  ) {
    throw adapterError(
      "INVALID_LLM_GENERATION_OUTCOME",
      "LLM generation result has an unsupported outcome.",
    );
  }

  validateRequiredString(
    value.requestId,
    "llmGenerationResult.requestId",
  );

  validateRequiredString(
    value.adapterId,
    "llmGenerationResult.adapterId",
  );

  if (
    value.modelId !== undefined
  ) {
    validateRequiredString(
      value.modelId,
      "llmGenerationResult.modelId",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "llmGenerationResult.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "llmGenerationResult.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "llmGenerationResult.conflicts",
  );

  validateTimestamp(
    value.completedAt,
    "llmGenerationResult.completedAt",
  );

  if (
    value.outcome === "completed"
  ) {
    validateRequiredString(
      value.modelId,
      "llmGenerationResult.modelId",
    );

    validateMessages([
      value.message,
    ]);

    if (
      value.message.role !== "assistant"
    ) {
      throw adapterError(
        "LLM_COMPLETION_WITH_NONASSISTANT_MESSAGE",
        "Completed generation requires an assistant message.",
      );
    }

    validateToolCalls(
      value.toolCalls,
    );

    if (
      !isLLMFinishReason(
        value.finishReason,
      )
    ) {
      throw adapterError(
        "INVALID_LLM_FINISH_REASON",
        "LLM generation has an unsupported finish reason.",
      );
    }

    validateParameters(
      value.effectiveParameters,
    );

    validateTokenUsage(
      value.usage,
    );

    validateMetrics(
      value.metrics,
    );

    if (
      value.finishReason === "tool-call"
      && value.toolCalls.length === 0
    ) {
      throw adapterError(
        "LLM_TOOL_FINISH_WITHOUT_TOOL_CALL",
        "Tool-call finish requires at least one tool call.",
      );
    }

    if (
      value.toolCalls.length > 0
      && value.finishReason !== "tool-call"
    ) {
      throw adapterError(
        "LLM_TOOL_CALL_WITHOUT_TOOL_FINISH",
        "Returned tool calls require a tool-call finish reason.",
      );
    }

    if (
      value.finishReason === "unknown"
      && value.unknowns.length === 0
    ) {
      throw adapterError(
        "UNKNOWN_LLM_FINISH_WITHOUT_UNKNOWN",
        "Unknown finish reason requires an explicit unknown.",
      );
    }

    return;
  }

  validateRequiredString(
    value.reason,
    "llmGenerationResult.reason",
  );

  if (
    value.outcome === "deferred"
    && value.unknowns.length === 0
    && value.conflicts.length === 0
  ) {
    throw adapterError(
      "DEFERRED_LLM_GENERATION_WITHOUT_UNRESOLVED_STRUCTURE",
      "Deferred generation requires an unknown or conflict.",
    );
  }
}


/**
 * Validate model-proposed tool calls.
 */
function validateToolCalls(
  value:
    unknown,
): asserts value is readonly LLMToolCall[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw adapterError(
      "INVALID_LLM_TOOL_CALLS",
      "LLM tool calls must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const call
    of value
  ) {
    if (
      !isOrdinaryRecord(
        call,
      )
    ) {
      throw adapterError(
        "INVALID_LLM_TOOL_CALL",
        "LLM tool call must be an ordinary object.",
      );
    }

    validateRequiredString(
      call.id,
      "llmToolCall.id",
    );

    validateStructuralName(
      call.name,
      "llmToolCall.name",
    );

    if (
      !isJsonValue(
        call.arguments,
      )
    ) {
      throw adapterError(
        "INVALID_LLM_TOOL_ARGUMENTS",
        "LLM tool-call arguments must be portable JSON.",
      );
    }

    ids.push(
      call.id,
    );
  }

  assertUniqueStrings(
    ids,
    "llmToolCalls",
  );
}


/**
 * Validate token usage.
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
    throw adapterError(
      "INVALID_LLM_TOKEN_USAGE",
      "LLM token usage must be an ordinary object.",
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
        "llmTokenUsage",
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
    throw adapterError(
      "INVALID_LLM_TOKEN_USAGE",
      "Total tokens cannot be lower than input plus output tokens.",
    );
  }
}


/**
 * Validate timing observations.
 */
function validateMetrics(
  value:
    unknown,
): asserts value is LLMGenerationMetrics {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw adapterError(
      "INVALID_LLM_GENERATION_METRICS",
      "LLM generation metrics must be an ordinary object.",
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
        "llmGenerationMetrics",
      );
    }
  }
}


/**
 * Infer request modalities from explicit message parts.
 */
function inferInputModalities(
  messages:
    readonly LLMMessage[],
): readonly LLMModality[] {
  const modalities =
    new Set<
      LLMModality
    >();

  for (
    const message
    of messages
  ) {
    for (
      const part
      of message.content
    ) {
      if (
        part.type === "text"
        || part.type === "json"
      ) {
        modalities.add(
          "text",
        );
      } else if (
        part.type === "image-reference"
      ) {
        modalities.add(
          "image",
        );
      } else if (
        part.type === "audio-reference"
      ) {
        modalities.add(
          "audio",
        );
      } else if (
        part.type === "video-reference"
      ) {
        modalities.add(
          "video",
        );
      } else {
        modalities.add(
          "document",
        );
      }
    }
  }

  return Object.freeze([
    ...modalities,
  ]);
}


/**
 * Create an ordinary stopped result.
 */
function stoppedResult(
  input:
    {
      readonly runtime:
        LLMAdapterRuntime;

      readonly info:
        LLMAdapterInfo;

      readonly request:
        LLMGenerationRequest;

      readonly model?:
        LLMModel;

      readonly outcome:
        "rejected"
        | "deferred";

      readonly reason:
        string;

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    },
): LLMGenerationStopped {
  const completedAt =
    input.runtime.now();

  validateTimestamp(
    completedAt,
    "llmGenerationResult.completedAt",
  );

  return deepFreeze({
    id:
      input.runtime.createId(
        "llm_generation",
      ),

    outcome:
      input.outcome,

    requestId:
      input.request.id,

    adapterId:
      input.info.id,

    ...(input.model !== undefined
      ? {
          modelId:
            input.model.id,
        }
      : {}),

    reason:
      input.reason,

    evidenceIds:
      input.model?.evidenceIds
      ?? Object.freeze([]),

    unknowns:
      frozenStrings(
        input.unknowns,
      ),

    conflicts:
      frozenStrings(
        input.conflicts,
      ),

    completedAt,
  });
}


/**
 * Compare generation parameter declarations.
 */
function sameParameters(
  first:
    LLMGenerationParameters,

  second:
    LLMGenerationParameters,
): boolean {
  return (
    first.temperature
      === second.temperature
    && first.topP
      === second.topP
    && first.maximumOutputTokens
      === second.maximumOutputTokens
    && first.seed
      === second.seed
    && first.presencePenalty
      === second.presencePenalty
    && first.frequencyPenalty
      === second.frequencyPenalty
    && first.stop.length
      === second.stop.length
    && first.stop.every(
      (
        stop,
        index,
      ) =>
        stop
        === second.stop[index],
    )
  );
}


/**
 * Freeze adapter information.
 */
function freezeAdapterInfo(
  value:
    LLMAdapterInfo,
): LLMAdapterInfo {
  assertLLMAdapterInfo(
    value,
  );

  return deepFreeze({
    id:
      value.id,

    name:
      value.name,

    version:
      value.version,

    backend:
      value.backend,

    models:
      value.models.map(
        model => ({
          ...model,

          capabilities: {
            ...model.capabilities,

            inputModalities: [
              ...model.capabilities
                .inputModalities,
            ],

            outputModalities: [
              ...model.capabilities
                .outputModalities,
            ],

            features: [
              ...model.capabilities
                .features,
            ],

            limitations: [
              ...model.capabilities
                .limitations,
            ],
          },

          evidenceIds: [
            ...model.evidenceIds,
          ],

          unknowns: [
            ...model.unknowns,
          ],

          conflicts: [
            ...model.conflicts,
          ],
        }),
      ),
  });
}


/**
 * Clone a provider result into adapter-owned structure.
 */
function cloneGenerationResult(
  value:
    LLMGenerationResult,
): LLMGenerationResult {
  if (
    value.outcome !== "completed"
  ) {
    return {
      ...value,

      evidenceIds: [
        ...value.evidenceIds,
      ],

      unknowns: [
        ...value.unknowns,
      ],

      conflicts: [
        ...value.conflicts,
      ],
    };
  }

  return {
    ...value,

    message:
      cloneMessage(
        value.message,
      ),

    toolCalls:
      value.toolCalls.map(
        call => ({
          ...call,

          arguments:
            cloneJsonValue(
              call.arguments,
            ),
        }),
      ),

    effectiveParameters: {
      ...value.effectiveParameters,

      stop: [
        ...value.effectiveParameters
          .stop,
      ],
    },

    usage: {
      ...value.usage,
    },

    metrics: {
      ...value.metrics,
    },

    evidenceIds: [
      ...value.evidenceIds,
    ],

    unknowns: [
      ...value.unknowns,
    ],

    conflicts: [
      ...value.conflicts,
    ],
  };
}


/**
 * Clone one message.
 */
function cloneMessage(
  message:
    LLMMessage,
): LLMMessage {
  return {
    ...message,

    content:
      message.content.map(
        part =>
          part.type === "json"
            ? {
                type:
                  "json",

                value:
                  cloneJsonValue(
                    part.value,
                  ),
              }
            : {
                ...part,
              },
      ),
  };
}


/**
 * Runtime construction.
 */
function createRuntime(
  input:
    Partial<
      LLMAdapterRuntime
    >
    | undefined,
): LLMAdapterRuntime {
  const runtime:
    LLMAdapterRuntime = {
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
    };

  validateTimestamp(
    runtime.now(),
    "llmAdapter.runtime.now",
  );

  validateRequiredString(
    runtime.createId(
      "llm_generation",
    ),
    "llmAdapter.runtime.createId",
  );

  return Object.freeze(
    runtime,
  );
}


/**
 * Adapter structural/runtime failure vocabulary.
 *
 * Rejection and deferral are ordinary generation outcomes.
 */
export type LLMAdapterErrorCode =
  | "INVALID_LLM_ADAPTER_OPTIONS"
  | "INVALID_LLM_ADAPTER_IMPLEMENTATION"
  | "INVALID_LLM_ADAPTER_INFO"
  | "INVALID_LLM_BACKEND"
  | "INVALID_LLM_MODELS"
  | "LLM_ADAPTER_ID_CHANGED"
  | "UNKNOWN_LLM_ADAPTER_WITHOUT_UNKNOWN"
  | "INVALID_LLM_MODEL"
  | "INVALID_LLM_MODEL_STATUS"
  | "UNKNOWN_LLM_MODEL_WITHOUT_UNKNOWN"
  | "INVALID_LLM_CAPABILITIES"
  | "INVALID_LLM_MODALITY"
  | "INVALID_LLM_GENERATION_REQUEST"
  | "INVALID_LLM_MESSAGES"
  | "EMPTY_LLM_MESSAGES"
  | "INVALID_LLM_MESSAGE"
  | "INVALID_LLM_MESSAGE_ROLE"
  | "EMPTY_LLM_MESSAGE_CONTENT"
  | "INVALID_LLM_CONTENT_PART"
  | "LLM_TOOL_MESSAGE_WITHOUT_CALL_ID"
  | "LLM_NONTOOL_MESSAGE_WITH_CALL_ID"
  | "INVALID_LLM_PARAMETERS"
  | "INVALID_LLM_RESPONSE_FORMAT"
  | "INVALID_LLM_JSON_SCHEMA"
  | "INVALID_LLM_TOOLS"
  | "INVALID_LLM_TOOL"
  | "INVALID_LLM_TOOL_PARAMETERS"
  | "INVALID_LLM_TOOL_CHOICE"
  | "LLM_TOOL_CHOICE_WITHOUT_TOOLS"
  | "LLM_SPECIFIC_TOOL_NOT_DECLARED"
  | "INVALID_LLM_GENERATION_RESULT"
  | "INVALID_LLM_GENERATION_OUTCOME"
  | "LLM_GENERATION_REQUEST_MISMATCH"
  | "LLM_GENERATION_ADAPTER_MISMATCH"
  | "LLM_GENERATION_MODEL_MISMATCH"
  | "LLM_EFFECTIVE_PARAMETERS_MISMATCH"
  | "LLM_COMPLETION_WITH_NONASSISTANT_MESSAGE"
  | "INVALID_LLM_FINISH_REASON"
  | "UNKNOWN_LLM_FINISH_WITHOUT_UNKNOWN"
  | "INVALID_LLM_TOOL_CALLS"
  | "INVALID_LLM_TOOL_CALL"
  | "INVALID_LLM_TOOL_ARGUMENTS"
  | "LLM_TOOL_FINISH_WITHOUT_TOOL_CALL"
  | "LLM_TOOL_CALL_WITHOUT_TOOL_FINISH"
  | "INVALID_LLM_TOKEN_USAGE"
  | "INVALID_LLM_GENERATION_METRICS"
  | "DEFERRED_LLM_GENERATION_WITHOUT_UNRESOLVED_STRUCTURE"
  | "INVALID_LLM_JSON"
  | "LLM_PROVIDER_FAILED"
  | "INVALID_LLM_VERSION"
  | "INVALID_LLM_TIMESTAMP"
  | "INVALID_LLM_VALUE"
  | "INVALID_LLM_COUNT"
  | "DUPLICATE_LLM_VALUE";


export interface LLMAdapterErrorOptions {
  readonly code:
    LLMAdapterErrorCode;

  readonly message:
    string;

  readonly requestId?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical unexpected adapter failure.
 */
export class LLMAdapterError
  extends Error {

  readonly code:
    LLMAdapterErrorCode;

  readonly requestId?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      LLMAdapterErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "LLMAdapterError";

    this.code =
      options.code;

    if (
      options.requestId !== undefined
    ) {
      this.requestId =
        options.requestId;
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
 * Construct bounded adapter error.
 */
function adapterError(
  code:
    LLMAdapterErrorCode,

  message:
    string,
): LLMAdapterError {
  return new LLMAdapterError({
    code,
    message,
  });
}


/**
 * Shared structural helpers.
 */
function validateModalities(
  value:
    unknown,

  path:
    string,
): asserts value is readonly LLMModality[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw adapterError(
      "INVALID_LLM_VALUE",
      `${path} must be an array.`,
    );
  }

  for (
    const modality
    of value
  ) {
    if (
      !isLLMModality(
        modality,
      )
    ) {
      throw adapterError(
        "INVALID_LLM_MODALITY",
        `${path} contains an unsupported modality.`,
      );
    }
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
    throw adapterError(
      "INVALID_LLM_VALUE",
      `${path} contains unsupported characters.`,
    );
  }
}


function validateVersion(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  if (
    typeof value !== "string"
    || !/^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(
      value,
    )
  ) {
    throw adapterError(
      "INVALID_LLM_VERSION",
      `${path} must use semantic version structure.`,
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
    throw adapterError(
      "INVALID_LLM_VALUE",
      `${path} must be an array.`,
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
    throw adapterError(
      "INVALID_LLM_VALUE",
      `${path} cannot be empty.`,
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
    throw adapterError(
      "INVALID_LLM_TIMESTAMP",
      `${path} is not a valid timestamp.`,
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
    throw adapterError(
      "INVALID_LLM_COUNT",
      `${path} must be a positive safe integer.`,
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
    throw adapterError(
      "INVALID_LLM_COUNT",
      `${path} must be a non-negative safe integer.`,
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
    throw adapterError(
      "INVALID_LLM_COUNT",
      `${path} must be a safe integer.`,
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
    throw adapterError(
      "INVALID_LLM_VALUE",
      `${path} must be between ${minimum} and ${maximum}.`,
    );
  }
}


function validateNonNegativeNumber(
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
    || value < 0
  ) {
    throw adapterError(
      "INVALID_LLM_VALUE",
      `${path} must be a non-negative finite number.`,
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
      throw adapterError(
        "DUPLICATE_LLM_VALUE",
        `${path} contains duplicate values.`,
      );
    }

    seen.add(
      value,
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
 * Freeze adapter-owned ordinary structure.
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
