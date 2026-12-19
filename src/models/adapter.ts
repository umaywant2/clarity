/**
 * NIMMS / Models
 * Canonical model-adapter boundary.
 *
 * A ModelAdapter provides an explicit interface to an optional external
 * or local predictive/generative model.
 *
 * It preserves:
 *
 *   - stable adapter identity;
 *   - explicit model identity;
 *   - declared capabilities;
 *   - portable request and response values;
 *   - explicit sampling parameters;
 *   - explicit tool-call proposals;
 *   - provider metadata isolation;
 *   - token/usage declarations;
 *   - termination reasons;
 *   - attribution and timestamps;
 *   - structured diagnostics;
 *   - unknowns and conflicts.
 *
 * It does NOT:
 *
 *   - make the model authoritative;
 *   - treat generated text as truth;
 *   - authorize tool execution;
 *   - execute proposed tool calls;
 *   - persist conversation state;
 *   - infer provenance not returned by the provider;
 *   - infer deterministic behavior;
 *   - guarantee reproducibility;
 *   - require one model provider;
 *   - require an LLM at all.
 *
 * Core invariants:
 *
 *   model output          != fact
 *   model confidence      != truth probability
 *   tool call proposed    != tool call authorized
 *   tool call proposed    != tool call executed
 *   provider metadata     != canonical state
 *   token count reported  != independently verified usage
 *   temperature zero      != deterministic execution
 *   same model name       != same model behavior
 *   successful response   != correct response
 *   model unavailable     != structural reasoning unavailable
 */

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";

import type {
  ToolDefinition,
  ToolValue,
} from "../tools/tool";

import {
  assertToolDefinition,
  isToolValue,
} from "../tools/tool";


/**
 * Structural discriminators.
 */
export const MODEL_REQUEST_TYPE =
  "nimms-model-request" as const;


export const MODEL_RESULT_TYPE =
  "nimms-model-result" as const;


/**
 * Stable identities.
 */
export type ModelAdapterId =
  string;


export type ModelRequestId =
  string;


/**
 * Portable model value.
 */
export type ModelValue =
  ToolValue;


/**
 * Message roles.
 */
export const MODEL_MESSAGE_ROLES =
  Object.freeze([
    "system",
    "developer",
    "user",
    "assistant",
    "tool",
  ] as const);


export type ModelMessageRole =
  typeof MODEL_MESSAGE_ROLES[number];


/**
 * Canonical model capabilities.
 *
 * These are declarations supplied by the adapter. They are not
 * independently verified performance guarantees.
 */
export const MODEL_CAPABILITIES =
  Object.freeze([
    "text-generation",
    "structured-output",
    "tool-proposal",
    "vision-input",
    "audio-input",
    "audio-output",
    "streaming",
    "custom",
    "unknown",
  ] as const);


export type ModelCapability =
  typeof MODEL_CAPABILITIES[number];


/**
 * Model termination vocabulary.
 */
export const MODEL_FINISH_REASONS =
  Object.freeze([
    "completed",
    "length",
    "tool-proposal",
    "content-filter",
    "cancelled",
    "provider-error",
    "unknown",
  ] as const);


export type ModelFinishReason =
  typeof MODEL_FINISH_REASONS[number];


/**
 * Model result status.
 */
export const MODEL_RESULT_STATUSES =
  Object.freeze([
    "success",
    "rejected",
    "failed",
    "cancelled",
  ] as const);


export type ModelResultStatus =
  typeof MODEL_RESULT_STATUSES[number];


/**
 * Diagnostic severity.
 */
export const MODEL_DIAGNOSTIC_SEVERITIES =
  Object.freeze([
    "information",
    "warning",
    "error",
  ] as const);


export type ModelDiagnosticSeverity =
  typeof MODEL_DIAGNOSTIC_SEVERITIES[number];


/**
 * Portable diagnostic.
 */
export interface ModelDiagnostic {
  readonly code:
    string;

  readonly severity:
    ModelDiagnosticSeverity;

  readonly message:
    string;

  readonly path?:
    string;
}


/**
 * Portable model message.
 *
 * content is intentionally a ModelValue rather than assuming every
 * provider is text-only.
 */
export interface ModelMessage {
  readonly role:
    ModelMessageRole;

  readonly content:
    ModelValue;

  /**
   * Optional human or structural name associated with the message.
   */
  readonly name?:
    string;

  /**
   * Required when this message reports the result of a proposed tool
   * call.
   */
  readonly toolCallId?:
    string;
}


/**
 * Declared model identity.
 */
export interface ModelIdentity {
  readonly provider:
    string;

  readonly model:
    string;

  readonly version?:
    string;

  /**
   * Optional provider-specific deployment identity.
   */
  readonly deployment?:
    string;
}


/**
 * Optional generation parameters.
 *
 * Omission means provider/default policy controls the value. Numeric
 * values are declarations to the adapter and do not establish equivalent
 * behavior across providers.
 */
export interface ModelGenerationParameters {
  readonly temperature?:
    number;

  readonly topP?:
    number;

  readonly maxOutputTokens?:
    number;

  readonly seed?:
    number;

  readonly stop?:
    readonly string[];
}


/**
 * Tool definition exposed to a model for proposal.
 *
 * Exposure does not authorize the model to invoke the tool.
 */
export interface ModelTool {
  readonly definition:
    ToolDefinition;
}


/**
 * Canonical immutable request.
 */
export interface ModelRequest {
  readonly id:
    ModelRequestId;

  readonly type:
    typeof MODEL_REQUEST_TYPE;

  readonly messages:
    readonly ModelMessage[];

  readonly tools:
    readonly ModelTool[];

  readonly parameters:
    ModelGenerationParameters;

  /**
   * Optional portable output schema requested from the provider.
   *
   * Schema enforcement remains adapter/provider dependent unless a
   * separate validator verifies the returned value.
   */
  readonly outputSchema?:
    Readonly<
      Record<
        string,
        ModelValue
      >
    >;

  readonly attribution:
    ReasoningAttribution;

  readonly requestedAt:
    string;
}


/**
 * Model request construction.
 */
export interface CreateModelRequestInput {
  readonly messages:
    readonly ModelMessage[];

  readonly tools?:
    readonly ModelTool[];

  readonly parameters?:
    ModelGenerationParameters;

  readonly outputSchema?:
    Readonly<
      Record<
        string,
        ModelValue
      >
    >;
}


/**
 * A tool call proposed by a model.
 *
 * This is data only. It is not a ToolInvocation and carries no execution
 * authority.
 */
export interface ModelToolProposal {
  readonly id:
    string;

  readonly toolName:
    string;

  readonly input:
    ModelValue;
}


/**
 * Provider-reported usage.
 *
 * Usage is optional because some adapters may not have this information.
 */
export interface ModelUsage {
  readonly inputTokens?:
    number;

  readonly outputTokens?:
    number;

  readonly totalTokens?:
    number;
}


/**
 * Canonical model result.
 */
export interface ModelResult {
  readonly type:
    typeof MODEL_RESULT_TYPE;

  readonly requestId:
    ModelRequestId;

  readonly adapterId:
    ModelAdapterId;

  readonly model:
    ModelIdentity;

  readonly status:
    ModelResultStatus;

  readonly finishReason?:
    ModelFinishReason;

  readonly output?:
    ModelValue;

  readonly toolProposals:
    readonly ModelToolProposal[];

  readonly usage?:
    ModelUsage;

  /**
   * Provider-specific portable metadata.
   *
   * Nothing in this value becomes canonical merely because a provider
   * returned it.
   */
  readonly providerMetadata?:
    Readonly<
      Record<
        string,
        ModelValue
      >
    >;

  readonly diagnostics:
    readonly ModelDiagnostic[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly attribution:
    ReasoningAttribution;

  readonly startedAt:
    string;

  readonly completedAt:
    string;
}


/**
 * Adapter-declared characteristics.
 */
export interface ModelAdapterCharacteristics {
  readonly capabilities:
    readonly ModelCapability[];

  /**
   * Adapter declares whether multiple equivalent requests are expected
   * to produce equivalent outputs.
   *
   * This remains a declaration, not a guarantee.
   */
  readonly deterministic:
    boolean;

  readonly streaming:
    boolean;
}


/**
 * Provider result before canonical normalization.
 *
 * Provider adapters translate their native SDK responses into this
 * portable shape.
 */
export type ModelAdapterExecutionResult =
  | {
      readonly status:
        "success";

      readonly finishReason:
        ModelFinishReason;

      readonly output?:
        ModelValue;

      readonly toolProposals?:
        readonly ModelToolProposal[];

      readonly usage?:
        ModelUsage;

      readonly providerMetadata?:
        Readonly<
          Record<
            string,
            ModelValue
          >
        >;

      readonly diagnostics?:
        readonly ModelDiagnostic[];

      readonly unknowns?:
        readonly string[];

      readonly conflicts?:
        readonly string[];
    }
  | {
      readonly status:
        "rejected"
        | "failed"
        | "cancelled";

      readonly finishReason?:
        ModelFinishReason;

      readonly diagnostics:
        readonly ModelDiagnostic[];

      readonly providerMetadata?:
        Readonly<
          Record<
            string,
            ModelValue
          >
        >;

      readonly unknowns?:
        readonly string[];

      readonly conflicts?:
        readonly string[];
    };


/**
 * Execution context supplied to an adapter.
 */
export interface ModelAdapterExecutionContext {
  readonly attribution:
    ReasoningAttribution;

  readonly signal?:
    AbortSignal;
}


/**
 * Provider-neutral model adapter.
 */
export interface ModelAdapter {
  readonly id:
    ModelAdapterId;

  readonly model:
    ModelIdentity;

  readonly characteristics:
    ModelAdapterCharacteristics;

  generate(
    request:
      ModelRequest,

    context:
      ModelAdapterExecutionContext,
  ):
    | ModelAdapterExecutionResult
    | Promise<
        ModelAdapterExecutionResult
      >;
}


/**
 * Runtime.
 */
export interface ModelRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Generation options.
 */
export interface GenerateWithModelOptions {
  readonly attribution:
    ReasoningAttribution;

  readonly signal?:
    AbortSignal;

  readonly runtime?:
    Partial<
      ModelRuntime
    >;
}


/**
 * Create a canonical model request.
 */
export function createModelRequest(
  input:
    CreateModelRequestInput,

  attribution:
    ReasoningAttribution,

  runtimeInput?:
    Partial<
      ModelRuntime
    >,
): ModelRequest {
  validateCreateRequestInput(
    input,
  );

  validateAttribution(
    attribution,
  );

  const runtime =
    createRuntime(
      runtimeInput,
    );

  const requestedAt =
    runtime.now();

  validateTimestamp(
    requestedAt,
    "modelRequest.requestedAt",
  );

  const request:
    ModelRequest = {
    id:
      createRuntimeId(
        runtime,
        "model_request",
      ),

    type:
      MODEL_REQUEST_TYPE,

    messages:
      deepFreeze(
        input.messages.map(
          freezeMessage,
        ),
      ),

    tools:
      deepFreeze(
        (
          input.tools
          ?? []
        ).map(
          tool => ({
            definition:
              tool.definition,
          }),
        ),
      ),

    parameters:
      freezeGenerationParameters(
        input.parameters
        ?? {},
      ),

    ...(input.outputSchema
      !== undefined
      ? {
          outputSchema:
            cloneModelObject(
              input.outputSchema,
            ),
        }
      : {}),

    attribution:
      freezeAttribution(
        attribution,
      ),

    requestedAt,
  };

  assertModelRequest(
    request,
  );

  return deepFreeze(
    request,
  );
}


/**
 * Generate through one model adapter.
 *
 * This normalizes provider output but does not interpret it as fact and
 * does not execute model-proposed tools.
 */
export async function generateWithModel(
  adapter:
    ModelAdapter,

  request:
    ModelRequest,

  options:
    GenerateWithModelOptions,
): Promise<
  ModelResult
> {
  assertModelAdapter(
    adapter,
  );

  assertModelRequest(
    request,
  );

  validateGenerateOptions(
    options,
  );

  const runtime =
    createRuntime(
      options.runtime,
    );

  const attribution =
    freezeAttribution(
      options.attribution,
    );

  const startedAt =
    runtime.now();

  validateTimestamp(
    startedAt,
    "modelResult.startedAt",
  );

  if (
    options.signal?.aborted
  ) {
    return finalizeModelResult({
      adapter,

      request,

      status:
        "cancelled",

      finishReason:
        "cancelled",

      diagnostics: [
        {
          code:
            "model-generation-cancelled",

          severity:
            "information",

          message:
            "Model generation was cancelled before execution.",
        },
      ],

      unknowns:
        Object.freeze([]),

      conflicts:
        Object.freeze([]),

      attribution,

      startedAt,

      runtime,
    });
  }

  let execution:
    ModelAdapterExecutionResult;

  try {
    execution =
      await adapter.generate(
        request,

        Object.freeze({
          attribution,

          ...(options.signal
            !== undefined
            ? {
                signal:
                  options.signal,
              }
            : {}),
        }),
      );
  } catch (
    error:
      unknown
  ) {
    if (
      options.signal?.aborted
    ) {
      return finalizeModelResult({
        adapter,

        request,

        status:
          "cancelled",

        finishReason:
          "cancelled",

        diagnostics: [
          {
            code:
              "model-generation-cancelled",

            severity:
              "information",

            message:
              "Model generation was cancelled during execution.",
          },
        ],

        unknowns:
          Object.freeze([]),

        conflicts:
          Object.freeze([]),

        attribution,

        startedAt,

        runtime,
      });
    }

    return finalizeModelResult({
      adapter,

      request,

      status:
        "failed",

      finishReason:
        "provider-error",

      diagnostics: [
        diagnosticFromError(
          error,
        ),
      ],

      unknowns: [
        "Model adapter failed before producing a canonical provider result.",
      ],

      conflicts:
        Object.freeze([]),

      attribution,

      startedAt,

      runtime,
    });
  }

  validateAdapterExecutionResult(
    execution,
  );

  return finalizeModelResult({
    adapter,

    request,

    status:
      execution.status,

    ...(execution.finishReason
      !== undefined
      ? {
          finishReason:
            execution.finishReason,
        }
      : {}),

    ...(
      execution.status === "success"
      && execution.output !== undefined
        ? {
            output:
              execution.output,
          }
        : {}
    ),

    toolProposals:
      execution.status === "success"
        ? execution.toolProposals
          ?? []
        : [],

    ...(
      execution.status === "success"
      && execution.usage !== undefined
        ? {
            usage:
              execution.usage,
          }
        : {}
    ),

    ...(execution.providerMetadata
      !== undefined
      ? {
          providerMetadata:
            execution.providerMetadata,
        }
      : {}),

    diagnostics:
      execution.diagnostics
      ?? Object.freeze([]),

    unknowns:
      execution.unknowns
      ?? Object.freeze([]),

    conflicts:
      execution.conflicts
      ?? Object.freeze([]),

    attribution,

    startedAt,

    runtime,
  });
}


/**
 * Validate a model request crossing transport or persistence boundaries.
 */
export function assertModelRequest(
  value:
    unknown,
): asserts value is ModelRequest {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw modelError(
      "INVALID_MODEL_REQUEST",
      "Model request must be an ordinary object.",
    );
  }

  if (
    value.type !== MODEL_REQUEST_TYPE
  ) {
    throw modelError(
      "INVALID_MODEL_REQUEST_TYPE",
      "Model request has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "modelRequest.id",
  );

  validateMessages(
    value.messages,
  );

  validateTools(
    value.tools,
  );

  validateGenerationParameters(
    value.parameters,
  );

  if (
    value.outputSchema !== undefined
  ) {
    validatePortableObject(
      value.outputSchema,
      "modelRequest.outputSchema",
    );
  }

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.requestedAt,
    "modelRequest.requestedAt",
  );
}


/**
 * Non-throwing request guard.
 */
export function isModelRequest(
  value:
    unknown,
): value is ModelRequest {
  try {
    assertModelRequest(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate canonical model result.
 */
export function assertModelResult(
  value:
    unknown,
): asserts value is ModelResult {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw modelError(
      "INVALID_MODEL_RESULT",
      "Model result must be an ordinary object.",
    );
  }

  if (
    value.type !== MODEL_RESULT_TYPE
  ) {
    throw modelError(
      "INVALID_MODEL_RESULT_TYPE",
      "Model result has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.requestId,
    "modelResult.requestId",
  );

  validateRequiredString(
    value.adapterId,
    "modelResult.adapterId",
  );

  validateModelIdentity(
    value.model,
  );

  if (
    !isModelResultStatus(
      value.status,
    )
  ) {
    throw modelError(
      "INVALID_MODEL_RESULT_STATUS",
      "Model result has an unsupported status.",
    );
  }

  if (
    value.finishReason !== undefined
    && !isModelFinishReason(
      value.finishReason,
    )
  ) {
    throw modelError(
      "INVALID_MODEL_FINISH_REASON",
      "Model result has an unsupported finish reason.",
    );
  }

  if (
    value.output !== undefined
    && !isToolValue(
      value.output,
    )
  ) {
    throw modelError(
      "INVALID_MODEL_OUTPUT",
      "Model output must be portable.",
    );
  }

  validateToolProposals(
    value.toolProposals,
  );

  if (
    value.usage !== undefined
  ) {
    validateUsage(
      value.usage,
    );
  }

  if (
    value.providerMetadata
      !== undefined
  ) {
    validatePortableObject(
      value.providerMetadata,
      "modelResult.providerMetadata",
    );
  }

  validateDiagnostics(
    value.diagnostics,
  );

  validateStringCollection(
    value.unknowns,
    "modelResult.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "modelResult.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.startedAt,
    "modelResult.startedAt",
  );

  validateTimestamp(
    value.completedAt,
    "modelResult.completedAt",
  );

  if (
    Date.parse(
      value.completedAt,
    ) < Date.parse(
      value.startedAt,
    )
  ) {
    throw modelError(
      "INVALID_MODEL_RESULT_TIME",
      "Model result completedAt cannot precede startedAt.",
    );
  }

  if (
    value.status !== "success"
    && (
      value.output !== undefined
      || value.toolProposals.length > 0
    )
  ) {
    throw modelError(
      "UNSUCCESSFUL_MODEL_WITH_OUTPUT",
      "Only successful model results may contain output or tool proposals.",
    );
  }

  if (
    (
      value.status === "failed"
      || value.status === "rejected"
    )
    && value.diagnostics.length === 0
  ) {
    throw modelError(
      "UNSUCCESSFUL_MODEL_WITHOUT_DIAGNOSTIC",
      "Failed or rejected model result requires diagnostics.",
    );
  }

  if (
    value.finishReason
      === "tool-proposal"
    && value.toolProposals.length
      === 0
  ) {
    throw modelError(
      "MODEL_TOOL_FINISH_WITHOUT_PROPOSAL",
      "Tool-proposal finish reason requires at least one proposed tool call.",
    );
  }
}


/**
 * Non-throwing result guard.
 */
export function isModelResult(
  value:
    unknown,
): value is ModelResult {
  try {
    assertModelResult(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate model adapter.
 */
export function assertModelAdapter(
  value:
    unknown,
): asserts value is ModelAdapter {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw modelError(
      "INVALID_MODEL_ADAPTER",
      "Model adapter must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "modelAdapter.id",
  );

  validateModelIdentity(
    value.model,
  );

  validateCharacteristics(
    value.characteristics,
  );

  if (
    typeof value.generate
    !== "function"
  ) {
    throw modelError(
      "INVALID_MODEL_ADAPTER",
      "Model adapter generate operation must be a function.",
    );
  }
}


/**
 * Non-throwing adapter guard.
 */
export function isModelAdapter(
  value:
    unknown,
): value is ModelAdapter {
  try {
    assertModelAdapter(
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
export function isModelMessageRole(
  value:
    unknown,
): value is ModelMessageRole {
  return includesString(
    MODEL_MESSAGE_ROLES,
    value,
  );
}


export function isModelCapability(
  value:
    unknown,
): value is ModelCapability {
  return includesString(
    MODEL_CAPABILITIES,
    value,
  );
}


export function isModelFinishReason(
  value:
    unknown,
): value is ModelFinishReason {
  return includesString(
    MODEL_FINISH_REASONS,
    value,
  );
}


export function isModelResultStatus(
  value:
    unknown,
): value is ModelResultStatus {
  return includesString(
    MODEL_RESULT_STATUSES,
    value,
  );
}


export function isModelDiagnosticSeverity(
  value:
    unknown,
): value is ModelDiagnosticSeverity {
  return includesString(
    MODEL_DIAGNOSTIC_SEVERITIES,
    value,
  );
}


/**
 * Return whether an adapter declares one capability.
 */
export function modelAdapterHasCapability(
  adapter:
    ModelAdapter,

  capability:
    ModelCapability,
): boolean {
  assertModelAdapter(
    adapter,
  );

  if (
    !isModelCapability(
      capability,
    )
  ) {
    throw modelError(
      "INVALID_MODEL_CAPABILITY",
      "Model capability is unsupported.",
    );
  }

  return adapter.characteristics
    .capabilities
    .includes(
      capability,
    );
}


/**
 * Canonical result builder.
 */
function finalizeModelResult(
  input:
    {
      readonly adapter:
        ModelAdapter;

      readonly request:
        ModelRequest;

      readonly status:
        ModelResultStatus;

      readonly finishReason?:
        ModelFinishReason;

      readonly output?:
        ModelValue;

      readonly toolProposals?:
        readonly ModelToolProposal[];

      readonly usage?:
        ModelUsage;

      readonly providerMetadata?:
        Readonly<
          Record<
            string,
            ModelValue
          >
        >;

      readonly diagnostics:
        readonly ModelDiagnostic[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];

      readonly attribution:
        ReasoningAttribution;

      readonly startedAt:
        string;

      readonly runtime:
        ModelRuntime;
    },
): ModelResult {
  const completedAt =
    input.runtime.now();

  validateTimestamp(
    completedAt,
    "modelResult.completedAt",
  );

  const result:
    ModelResult = {
    type:
      MODEL_RESULT_TYPE,

    requestId:
      input.request.id,

    adapterId:
      input.adapter.id,

    model:
      deepFreeze({
        ...input.adapter.model,
      }),

    status:
      input.status,

    ...(input.finishReason
      !== undefined
      ? {
          finishReason:
            input.finishReason,
        }
      : {}),

    ...(input.output !== undefined
      ? {
          output:
            cloneModelValue(
              input.output,
            ),
        }
      : {}),

    toolProposals:
      deepFreeze(
        (
          input.toolProposals
          ?? []
        ).map(
          proposal => ({
            ...proposal,

            input:
              cloneModelValue(
                proposal.input,
              ),
          }),
        ),
      ),

    ...(input.usage !== undefined
      ? {
          usage:
            deepFreeze({
              ...input.usage,
            }),
        }
      : {}),

    ...(input.providerMetadata
      !== undefined
      ? {
          providerMetadata:
            cloneModelObject(
              input.providerMetadata,
            ),
        }
      : {}),

    diagnostics:
      deepFreeze([
        ...input.diagnostics,
      ]),

    unknowns:
      uniqueStrings(
        input.unknowns,
      ),

    conflicts:
      uniqueStrings(
        input.conflicts,
      ),

    attribution:
      input.attribution,

    startedAt:
      input.startedAt,

    completedAt,
  };

  assertModelResult(
    result,
  );

  return deepFreeze(
    result,
  );
}


/**
 * Request validation.
 */
function validateCreateRequestInput(
  value:
    unknown,
): asserts value is CreateModelRequestInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw modelError(
      "INVALID_MODEL_REQUEST_INPUT",
      "Model request input must be an ordinary object.",
    );
  }

  validateMessages(
    value.messages,
  );

  validateTools(
    value.tools
    ?? [],
  );

  validateGenerationParameters(
    value.parameters
    ?? {},
  );

  if (
    value.outputSchema !== undefined
  ) {
    validatePortableObject(
      value.outputSchema,
      "modelRequestInput.outputSchema",
    );
  }
}


/**
 * Message validation.
 */
function validateMessages(
  value:
    unknown,
): asserts value is readonly ModelMessage[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw modelError(
      "INVALID_MODEL_MESSAGES",
      "Model request requires at least one message.",
    );
  }

  for (
    const message
    of value
  ) {
    if (
      !isOrdinaryRecord(
        message,
      )
    ) {
      throw modelError(
        "INVALID_MODEL_MESSAGE",
        "Model message must be an ordinary object.",
      );
    }

    if (
      !isModelMessageRole(
        message.role,
      )
    ) {
      throw modelError(
        "INVALID_MODEL_MESSAGE_ROLE",
        "Model message has an unsupported role.",
      );
    }

    if (
      !isToolValue(
        message.content,
      )
    ) {
      throw modelError(
        "INVALID_MODEL_MESSAGE_CONTENT",
        "Model message content must be portable.",
      );
    }

    if (
      message.name !== undefined
    ) {
      validateRequiredString(
        message.name,
        "modelMessage.name",
      );
    }

    if (
      message.toolCallId !== undefined
    ) {
      validateRequiredString(
        message.toolCallId,
        "modelMessage.toolCallId",
      );
    }

    if (
      message.role === "tool"
      && message.toolCallId
        === undefined
    ) {
      throw modelError(
        "MODEL_TOOL_MESSAGE_WITHOUT_CALL_ID",
        "Tool-role model message requires toolCallId.",
      );
    }

    if (
      message.role !== "tool"
      && message.toolCallId
        !== undefined
    ) {
      throw modelError(
        "MODEL_NONTOOL_MESSAGE_WITH_CALL_ID",
        "Only tool-role model messages may declare toolCallId.",
      );
    }
  }
}


/**
 * Tool-exposure validation.
 */
function validateTools(
  value:
    unknown,
): asserts value is readonly ModelTool[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw modelError(
      "INVALID_MODEL_TOOLS",
      "Model tools must be an array.",
    );
  }

  const ids:
    string[] =
    [];

  const names:
    string[] =
    [];

  for (
    const tool
    of value
  ) {
    if (
      !isOrdinaryRecord(
        tool,
      )
    ) {
      throw modelError(
        "INVALID_MODEL_TOOL",
        "Model tool must be an ordinary object.",
      );
    }

    assertToolDefinition(
      tool.definition,
    );

    ids.push(
      tool.definition.id,
    );

    names.push(
      tool.definition.name,
    );
  }

  assertUniqueStrings(
    ids,
    "modelRequest.tools.ids",
  );

  assertUniqueStrings(
    names,
    "modelRequest.tools.names",
  );
}


/**
 * Tool-proposal validation.
 */
function validateToolProposals(
  value:
    unknown,
): asserts value is readonly ModelToolProposal[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw modelError(
      "INVALID_MODEL_TOOL_PROPOSALS",
      "Model tool proposals must be an array.",
    );
  }

  const ids:
    string[] =
    [];

  for (
    const proposal
    of value
  ) {
    if (
      !isOrdinaryRecord(
        proposal,
      )
    ) {
      throw modelError(
        "INVALID_MODEL_TOOL_PROPOSAL",
        "Model tool proposal must be an ordinary object.",
      );
    }

    validateRequiredString(
      proposal.id,
      "modelToolProposal.id",
    );

    validateToolName(
      proposal.toolName,
    );

    if (
      !isToolValue(
        proposal.input,
      )
    ) {
      throw modelError(
        "INVALID_MODEL_TOOL_PROPOSAL",
        "Model tool proposal input must be portable.",
      );
    }

    ids.push(
      proposal.id,
    );
  }

  assertUniqueStrings(
    ids,
    "modelToolProposals.ids",
  );
}


/**
 * Generation-parameter validation.
 */
function validateGenerationParameters(
  value:
    unknown,
): asserts value is ModelGenerationParameters {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw modelError(
      "INVALID_MODEL_PARAMETERS",
      "Model generation parameters must be an ordinary object.",
    );
  }

  if (
    value.temperature !== undefined
  ) {
    validateFiniteRange(
      value.temperature,
      "modelParameters.temperature",
      0,
      2,
    );
  }

  if (
    value.topP !== undefined
  ) {
    validateFiniteRange(
      value.topP,
      "modelParameters.topP",
      0,
      1,
    );
  }

  if (
    value.maxOutputTokens !== undefined
  ) {
    validatePositiveInteger(
      value.maxOutputTokens,
      "modelParameters.maxOutputTokens",
    );
  }

  if (
    value.seed !== undefined
  ) {
    if (
      typeof value.seed !== "number"
      || !Number.isSafeInteger(
        value.seed,
      )
    ) {
      throw modelError(
        "INVALID_MODEL_NUMBER",
        "Model seed must be a safe integer.",
      );
    }
  }

  validateStringCollection(
    value.stop
    ?? [],
    "modelParameters.stop",
  );
}


function freezeGenerationParameters(
  value:
    ModelGenerationParameters,
): ModelGenerationParameters {
  return deepFreeze({
    ...value,

    ...(value.stop !== undefined
      ? {
          stop:
            Object.freeze([
              ...value.stop,
            ]),
        }
      : {}),
  });
}


/**
 * Identity validation.
 */
function validateModelIdentity(
  value:
    unknown,
): asserts value is ModelIdentity {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw modelError(
      "INVALID_MODEL_IDENTITY",
      "Model identity must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.provider,
    "modelIdentity.provider",
  );

  validateRequiredString(
    value.model,
    "modelIdentity.model",
  );

  if (
    value.version !== undefined
  ) {
    validateRequiredString(
      value.version,
      "modelIdentity.version",
    );
  }

  if (
    value.deployment !== undefined
  ) {
    validateRequiredString(
      value.deployment,
      "modelIdentity.deployment",
    );
  }
}


/**
 * Adapter declaration validation.
 */
function validateCharacteristics(
  value:
    unknown,
): asserts value is ModelAdapterCharacteristics {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw modelError(
      "INVALID_MODEL_CHARACTERISTICS",
      "Model adapter characteristics must be an ordinary object.",
    );
  }

  if (
    !Array.isArray(
      value.capabilities,
    )
    || value.capabilities.length === 0
  ) {
    throw modelError(
      "INVALID_MODEL_CAPABILITIES",
      "Model adapter requires at least one declared capability.",
    );
  }

  for (
    const capability
    of value.capabilities
  ) {
    if (
      !isModelCapability(
        capability,
      )
    ) {
      throw modelError(
        "INVALID_MODEL_CAPABILITY",
        "Model adapter declares an unsupported capability.",
      );
    }
  }

   assertUniqueStrings(
     value.capabilities as readonly string[],
     "modelAdapter.capabilities",
   );

  if (
    typeof value.deterministic
    !== "boolean"
    || typeof value.streaming
      !== "boolean"
  ) {
    throw modelError(
      "INVALID_MODEL_CHARACTERISTICS",
      "Model adapter deterministic and streaming declarations must be boolean.",
    );
  }
}


/**
 * Adapter-result validation.
 */
function validateAdapterExecutionResult(
  value:
    unknown,
): asserts value is ModelAdapterExecutionResult {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.status !== "success"
      && value.status !== "rejected"
      && value.status !== "failed"
      && value.status !== "cancelled"
    )
  ) {
    throw modelError(
      "INVALID_MODEL_ADAPTER_RESULT",
      "Model adapter returned an invalid execution result.",
    );
  }

  if (
    value.status === "success"
  ) {
    if (
      !isModelFinishReason(
        value.finishReason,
      )
    ) {
      throw modelError(
        "INVALID_MODEL_FINISH_REASON",
        "Successful adapter result requires a supported finish reason.",
      );
    }

    if (
      value.output !== undefined
      && !isToolValue(
        value.output,
      )
    ) {
      throw modelError(
        "INVALID_MODEL_OUTPUT",
        "Model adapter output must be portable.",
      );
    }

    validateToolProposals(
      value.toolProposals
      ?? [],
    );

    if (
      value.usage !== undefined
    ) {
      validateUsage(
        value.usage,
      );
    }
  } else {
    validateDiagnostics(
      value.diagnostics,
    );

    if (
      (
        value.status === "failed"
        || value.status === "rejected"
      )
      && value.diagnostics.length === 0
    ) {
      throw modelError(
        "INVALID_MODEL_ADAPTER_RESULT",
        "Failed or rejected adapter result requires diagnostics.",
      );
    }

    if (
      value.finishReason !== undefined
      && !isModelFinishReason(
        value.finishReason,
      )
    ) {
      throw modelError(
        "INVALID_MODEL_FINISH_REASON",
        "Model adapter returned an unsupported finish reason.",
      );
    }
  }

  if (
    value.providerMetadata
      !== undefined
  ) {
    validatePortableObject(
      value.providerMetadata,
      "modelAdapterResult.providerMetadata",
    );
  }

  validateDiagnostics(
    value.diagnostics
    ?? [],
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "modelAdapterResult.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "modelAdapterResult.conflicts",
  );
}


/**
 * Usage validation.
 */
function validateUsage(
  value:
    unknown,
): asserts value is ModelUsage {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw modelError(
      "INVALID_MODEL_USAGE",
      "Model usage must be an ordinary object.",
    );
  }

  for (
    const [
      path,
      item,
    ]
    of [
      [
        "modelUsage.inputTokens",
        value.inputTokens,
      ],
      [
        "modelUsage.outputTokens",
        value.outputTokens,
      ],
      [
        "modelUsage.totalTokens",
        value.totalTokens,
      ],
    ] as const
  ) {
    if (
      item !== undefined
    ) {
      validateNonNegativeInteger(
        item,
        path,
      );
    }
  }
}


/**
 * Diagnostic validation.
 */
function validateDiagnostics(
  value:
    unknown,
): asserts value is readonly ModelDiagnostic[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw modelError(
      "INVALID_MODEL_DIAGNOSTICS",
      "Model diagnostics must be an array.",
    );
  }

  for (
    const diagnostic
    of value
  ) {
    if (
      !isOrdinaryRecord(
        diagnostic,
      )
    ) {
      throw modelError(
        "INVALID_MODEL_DIAGNOSTIC",
        "Model diagnostic must be an ordinary object.",
      );
    }

    validateRequiredString(
      diagnostic.code,
      "modelDiagnostic.code",
    );

    if (
      !isModelDiagnosticSeverity(
        diagnostic.severity,
      )
    ) {
      throw modelError(
        "INVALID_MODEL_DIAGNOSTIC",
        "Model diagnostic has unsupported severity.",
      );
    }

    validateRequiredString(
      diagnostic.message,
      "modelDiagnostic.message",
    );

    if (
      diagnostic.path !== undefined
    ) {
      validateRequiredString(
        diagnostic.path,
        "modelDiagnostic.path",
      );
    }
  }
}


/**
 * Generate-option validation.
 */
function validateGenerateOptions(
  value:
    unknown,
): asserts value is GenerateWithModelOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw modelError(
      "INVALID_MODEL_GENERATION_OPTIONS",
      "Model generation options must be an ordinary object.",
    );
  }

  validateAttribution(
    value.attribution,
  );

  if (
    value.runtime !== undefined
  ) {
    validateRuntimeInput(
      value.runtime,
    );
  }
}


/**
 * Error vocabulary.
 */
export type ModelAdapterErrorCode =
  | "INVALID_MODEL_ADAPTER"
  | "INVALID_MODEL_IDENTITY"
  | "INVALID_MODEL_CHARACTERISTICS"
  | "INVALID_MODEL_CAPABILITIES"
  | "INVALID_MODEL_CAPABILITY"
  | "INVALID_MODEL_REQUEST"
  | "INVALID_MODEL_REQUEST_TYPE"
  | "INVALID_MODEL_REQUEST_INPUT"
  | "INVALID_MODEL_MESSAGES"
  | "INVALID_MODEL_MESSAGE"
  | "INVALID_MODEL_MESSAGE_ROLE"
  | "INVALID_MODEL_MESSAGE_CONTENT"
  | "MODEL_TOOL_MESSAGE_WITHOUT_CALL_ID"
  | "MODEL_NONTOOL_MESSAGE_WITH_CALL_ID"
  | "INVALID_MODEL_TOOLS"
  | "INVALID_MODEL_TOOL"
  | "INVALID_MODEL_PARAMETERS"
  | "INVALID_MODEL_TOOL_PROPOSALS"
  | "INVALID_MODEL_TOOL_PROPOSAL"
  | "INVALID_MODEL_RESULT"
  | "INVALID_MODEL_RESULT_TYPE"
  | "INVALID_MODEL_RESULT_STATUS"
  | "INVALID_MODEL_RESULT_TIME"
  | "INVALID_MODEL_FINISH_REASON"
  | "INVALID_MODEL_OUTPUT"
  | "MODEL_TOOL_FINISH_WITHOUT_PROPOSAL"
  | "UNSUCCESSFUL_MODEL_WITH_OUTPUT"
  | "UNSUCCESSFUL_MODEL_WITHOUT_DIAGNOSTIC"
  | "INVALID_MODEL_USAGE"
  | "INVALID_MODEL_DIAGNOSTICS"
  | "INVALID_MODEL_DIAGNOSTIC"
  | "INVALID_MODEL_ADAPTER_RESULT"
  | "INVALID_MODEL_GENERATION_OPTIONS"
  | "INVALID_MODEL_ATTRIBUTION"
  | "INVALID_MODEL_RUNTIME"
  | "INVALID_MODEL_TIMESTAMP"
  | "INVALID_MODEL_NUMBER"
  | "INVALID_MODEL_FIELD"
  | "DUPLICATE_MODEL_VALUE";


export interface ModelAdapterErrorOptions {
  readonly code:
    ModelAdapterErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical model-adapter structural/runtime failure.
 */
export class ModelAdapterError
  extends Error {

  readonly code:
    ModelAdapterErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      ModelAdapterErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "ModelAdapterError";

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


function modelError(
  code:
    ModelAdapterErrorCode,

  message:
    string,

  path?:
    string,
): ModelAdapterError {
  return new ModelAdapterError({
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
  ModelRuntime
> {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.now !== undefined
      && typeof value.now
        !== "function"
    )
    || (
      value.createId !== undefined
      && typeof value.createId
        !== "function"
    )
  ) {
    throw modelError(
      "INVALID_MODEL_RUNTIME",
      "Model runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      ModelRuntime
    >
    | undefined,
): ModelRuntime {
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
        (prefix: string) =>
          `${prefix}_${crypto.randomUUID()}`
      ),
  });
}


function createRuntimeId(
  runtime:
    ModelRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "modelRuntime.createId",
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
    throw modelError(
      "INVALID_MODEL_ATTRIBUTION",
      "Model attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "modelAttribution.observerContextId",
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
        "modelAttribution",
      );
    }
  }
}


function freezeAttribution(
  value:
    ReasoningAttribution,
): ReasoningAttribution {
  return Object.freeze({
    ...value,
  });
}


/**
 * Portable-value handling.
 */
function cloneModelValue(
  value:
    ModelValue,
): ModelValue {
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
        cloneModelValue,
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
          cloneModelValue(
            item,
          ),
        ],
      ),
    ),
  );
}


function cloneModelObject(
  value:
    Readonly<
      Record<
        string,
        ModelValue
      >
    >,
): Readonly<
  Record<
    string,
    ModelValue
  >
> {
  return cloneModelValue(
    value,
  ) as Readonly<
    Record<
      string,
      ModelValue
    >
  >;
}


function freezeMessage(
  value:
    ModelMessage,
): ModelMessage {
  return deepFreeze({
    ...value,

    content:
      cloneModelValue(
        value.content,
      ),
  });
}


/**
 * Shared structural validation.
 */
function validatePortableObject(
  value:
    unknown,

  path:
    string,
): asserts value is Readonly<
  Record<
    string,
    ModelValue
  >
> {
  if (
    !isOrdinaryRecord(
      value,
    )
    || !isToolValue(
      value,
    )
  ) {
    throw modelError(
      "INVALID_MODEL_FIELD",
      `${path} must be a portable object.`,
      path,
    );
  }
}


function validateToolName(
  value:
    unknown,
): asserts value is string {
  validateRequiredString(
    value,
    "modelToolProposal.toolName",
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw modelError(
      "INVALID_MODEL_FIELD",
      "Proposed tool name contains unsupported characters.",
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
    throw modelError(
      "INVALID_MODEL_FIELD",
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
    throw modelError(
      "INVALID_MODEL_FIELD",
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
    throw modelError(
      "INVALID_MODEL_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


function validateFiniteRange(
  value:
    unknown,

  path:
    string,

  minimum:
    number,

  maximum:
    number,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isFinite(
      value,
    )
    || value < minimum
    || value > maximum
  ) {
    throw modelError(
      "INVALID_MODEL_NUMBER",
      `${path} must be from ${minimum} through ${maximum}.`,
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
    throw modelError(
      "INVALID_MODEL_NUMBER",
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
    throw modelError(
      "INVALID_MODEL_NUMBER",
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
      throw modelError(
        "DUPLICATE_MODEL_VALUE",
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


function diagnosticFromError(
  error:
    unknown,
): ModelDiagnostic {
  if (
    error instanceof Error
  ) {
    return Object.freeze({
      code:
        normalizeDiagnosticCode(
          error.name,
        ),

      severity:
        "error",

      message:
        error.message.trim()
          .length > 0
          ? error.message
          : "Model adapter failed.",
    });
  }

  return Object.freeze({
    code:
      "model-adapter-failed",

    severity:
      "error",

    message:
      typeof error === "string"
      && error.trim().length > 0
        ? error
        : "Model adapter failed with a non-Error value.",
  });
}


function normalizeDiagnosticCode(
  value:
    string,
): string {
  const normalized =
    value
      .trim()
      .replace(
        /([a-z0-9])([A-Z])/g,
        "$1-$2",
      )
      .replace(
        /[^A-Za-z0-9]+/g,
        "-",
      )
      .replace(
        /^-+|-+$/g,
        "",
      )
      .toLowerCase();

  return normalized.length > 0
    ? normalized
    : "model-error";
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
