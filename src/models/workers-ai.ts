/**
 * NIMMS / Models
 * Cloudflare Workers AI adapter.
 *
 * A WorkersAIModelAdapter translates the canonical ModelAdapter contract
 * into calls through an injected Cloudflare Workers AI binding.
 *
 * It preserves:
 *
 *   - canonical request identity;
 *   - explicit Workers AI model identity;
 *   - portable message content;
 *   - explicit generation parameters;
 *   - declared model capabilities;
 *   - optional AI Gateway routing;
 *   - provider-response isolation;
 *   - normalized text and structured output;
 *   - normalized tool proposals when returned;
 *   - provider-reported usage when available;
 *   - cancellation and structured diagnostics.
 *
 * It does NOT:
 *
 *   - make Workers AI authoritative;
 *   - treat generated output as fact;
 *   - authorize proposed tool calls;
 *   - execute proposed tool calls;
 *   - infer provider guarantees;
 *   - guarantee deterministic output;
 *   - guarantee identical parameter behavior across models;
 *   - guarantee that every Workers AI model supports every request field;
 *   - silently route through another model;
 *   - expose the binding as canonical state.
 *
 * Core invariants:
 *
 *   binding available       != provider available
 *   request accepted        != request semantically supported
 *   provider response       != canonical truth
 *   tool call returned      != tool call authorized
 *   gateway configured      != gateway request successful
 *   usage reported          != usage independently verified
 *   temperature zero        != deterministic execution
 *   model identifier equal  != model behavior equal
 *   successful inference    != correct inference
 */

import type {
  ModelAdapter,
  ModelAdapterExecutionContext,
  ModelAdapterExecutionResult,
  ModelCapability,
  ModelDiagnostic,
  ModelFinishReason,
  ModelGenerationParameters,
  ModelMessage,
  ModelRequest,
  ModelToolProposal,
  ModelUsage,
  ModelValue,
} from "./adapter";

import {
  assertModelAdapter,
  assertModelRequest,
} from "./adapter";

import {
  isToolValue,
} from "../tools/tool";

/**
 * Stable provider name.
 */
export const WORKERS_AI_PROVIDER =
  "cloudflare-workers-ai" as const;


/**
 * Default adapter version.
 *
 * This identifies the canonical adapter implementation, not the remote
 * model version.
 */
export const WORKERS_AI_ADAPTER_VERSION =
  "1.0.0" as const;


/**
 * Minimal Workers AI binding consumed by this adapter.
 *
 * The generated Cloudflare runtime types may expose a more specific
 * model union and additional methods. Keeping this surface narrow avoids
 * coupling the canonical model layer to generated environment types.
 */
export interface WorkersAIBindingLike {
  run(
    model:
      string,

    input:
      Readonly<
        Record<
          string,
          unknown
        >
      >,

    options?:
      WorkersAIRunOptions,
  ): Promise<
    unknown
  >;
}


/**
 * Optional AI Gateway configuration.
 */
export interface WorkersAIGatewayOptions {
  readonly id:
    string;

  readonly skipCache?:
    boolean;

  readonly cacheTtl?:
    number;

  readonly metadata?:
    Readonly<
      Record<
        string,
        string
      >
    >;
}


/**
 * Options passed as the third Workers AI run() argument.
 */
export interface WorkersAIRunOptions {
  readonly gateway?:
    WorkersAIGatewayOptions;

  readonly signal?:
    AbortSignal;
}


/**
 * Optional custom request translation.
 *
 * Workers AI models do not necessarily share identical input fields.
 * A translator can adapt canonical requests for a particular model while
 * preserving the provider-neutral ModelAdapter boundary.
 */
export interface WorkersAIRequestTranslator {
  translate(
    request:
      ModelRequest,
  ):
    Readonly<
      Record<
        string,
        unknown
      >
    >;
}


/**
 * Optional custom response translation.
 *
 * The default translator recognizes common text, response, result,
 * usage, and tool-call structures. A model-specific translator can be
 * supplied when a model uses another response shape.
 */
export interface WorkersAIResponseTranslator {
  translate(
    response:
      unknown,

    request:
      ModelRequest,
  ):
    WorkersAITranslatedResponse;
}


/**
 * Portable translation result.
 */
export interface WorkersAITranslatedResponse {
  readonly finishReason:
    ModelFinishReason;

  readonly output?:
    ModelValue;

  readonly toolProposals:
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
}


/**
 * Adapter construction.
 */
export interface CreateWorkersAIModelAdapterOptions {
  readonly id?:
    string;

  readonly binding:
    WorkersAIBindingLike;

  /**
   * Workers AI model identifier supplied to binding.run().
   */
  readonly model:
    string;

  /**
   * Optional model or deployment version recorded in canonical identity.
   */
  readonly modelVersion?:
    string;

  readonly deployment?:
    string;

  readonly capabilities?:
    readonly ModelCapability[];

  readonly deterministic?:
    boolean;

  readonly gateway?:
    WorkersAIGatewayOptions;

  readonly requestTranslator?:
    WorkersAIRequestTranslator;

  readonly responseTranslator?:
    WorkersAIResponseTranslator;
}


/**
 * Create a Cloudflare Workers AI model adapter.
 */
export function createWorkersAIModelAdapter(
  options:
    CreateWorkersAIModelAdapterOptions,
): ModelAdapter {
  validateOptions(
    options,
  );

  const capabilities =
    Object.freeze([
      ...(options.capabilities
        ?? [
          "text-generation",
        ]),
    ]);

  const requestTranslator =
    options.requestTranslator
    ?? DEFAULT_WORKERS_AI_REQUEST_TRANSLATOR;

  const responseTranslator =
    options.responseTranslator
    ?? DEFAULT_WORKERS_AI_RESPONSE_TRANSLATOR;

  const adapter:
    ModelAdapter = {
    id:
      options.id
      ?? createAdapterId(
        options.model,
      ),

    model: {
      provider:
        WORKERS_AI_PROVIDER,

      model:
        options.model,

      ...(options.modelVersion
        !== undefined
        ? {
            version:
              options.modelVersion,
          }
        : {}),

      ...(options.deployment
        !== undefined
        ? {
            deployment:
              options.deployment,
          }
        : {}),
    },

    characteristics: {
      capabilities,

      deterministic:
        options.deterministic
        ?? false,

      streaming:
        false,
    },

    async generate(
      request:
        ModelRequest,

      context:
        ModelAdapterExecutionContext,
    ): Promise<
      ModelAdapterExecutionResult
    > {
      assertModelRequest(
        request,
      );

      validateExecutionContext(
        context,
      );

      if (
        context.signal?.aborted
      ) {
        return cancelledResult(
          "Workers AI generation was cancelled before the provider call.",
        );
      }

      let providerInput:
        Readonly<
          Record<
            string,
            unknown
          >
        >;

      try {
        providerInput =
          requestTranslator.translate(
            request,
          );

        validateProviderInput(
          providerInput,
        );
      } catch (
        error:
          unknown
      ) {
        return failedResult(
          "workers-ai-request-translation-failed",
          errorMessage(
            error,
            "Workers AI request translation failed.",
          ),
        );
      }

      let response:
        unknown;

      try {
        response =
          await options.binding.run(
            options.model,
            providerInput,

            buildRunOptions(
              options.gateway,
              context.signal,
            ),
          );
      } catch (
        error:
          unknown
      ) {
        if (
          context.signal?.aborted
          || isAbortError(
            error,
          )
        ) {
          return cancelledResult(
            "Workers AI generation was cancelled during the provider call.",
          );
        }

        return failedResult(
          "workers-ai-provider-error",
          errorMessage(
            error,
            "Workers AI provider call failed.",
          ),
        );
      }

      let translated:
        WorkersAITranslatedResponse;

      try {
        translated =
          responseTranslator.translate(
            response,
            request,
          );

        validateTranslatedResponse(
          translated,
        );
      } catch (
        error:
          unknown
      ) {
        return failedResult(
          "workers-ai-response-translation-failed",
          errorMessage(
            error,
            "Workers AI response translation failed.",
          ),
        );
      }

      return deepFreeze({
        status:
          "success",

        finishReason:
          translated.finishReason,

        ...(translated.output
          !== undefined
          ? {
              output:
                clonePortableValue(
                  translated.output,
                ),
            }
          : {}),

        toolProposals:
          translated.toolProposals.map(
            proposal => ({
              ...proposal,

              input:
                clonePortableValue(
                  proposal.input,
                ),
            }),
          ),

        ...(translated.usage
          !== undefined
          ? {
              usage:
                deepFreeze({
                  ...translated.usage,
                }),
            }
          : {}),

        ...(translated.providerMetadata
          !== undefined
          ? {
              providerMetadata:
                clonePortableObject(
                  translated.providerMetadata,
                ),
            }
          : {}),

        diagnostics:
          deepFreeze([
            ...translated.diagnostics,
          ]),

        unknowns:
          uniqueStrings(
            translated.unknowns,
          ),

        conflicts:
          uniqueStrings(
            translated.conflicts,
          ),
      });
    },
  };

  assertModelAdapter(
    adapter,
  );

  return deepFreeze(
    adapter,
  );
}


/**
 * Default request translator.
 *
 * Canonical messages are translated to the common Workers AI
 * messages-based input shape. Generation parameters are included only
 * when explicitly supplied.
 *
 * Tool definitions are exposed as portable function declarations.
 * Exposure permits proposal only; it does not authorize execution.
 */
export const DEFAULT_WORKERS_AI_REQUEST_TRANSLATOR:
  WorkersAIRequestTranslator =
  Object.freeze({
    translate(
      request:
        ModelRequest,
    ): Readonly<
      Record<
        string,
        unknown
      >
    > {
      assertModelRequest(
        request,
      );

      const parameters =
        translateParameters(
          request.parameters,
        );

      const tools =
        request.tools.map(
          tool => ({
            type:
              "function",

            function: {
              name:
                tool.definition.name,

              description:
                tool.definition.description,

              parameters:
                tool.definition.inputSchema,
            },
          }),
        );

      return deepFreeze({
        messages:
          request.messages.map(
            translateMessage,
          ),

        ...parameters,

        ...(tools.length > 0
          ? {
              tools,
            }
          : {}),

        ...(request.outputSchema
          !== undefined
          ? {
              response_format: {
                type:
                  "json_schema",

                json_schema: {
                  name:
                    "nimms_model_output",

                  schema:
                    request.outputSchema,
                },
              },
            }
          : {}),
      });
    },
  });


/**
 * Default response translator.
 *
 * This recognizes several common response forms:
 *
 *   - a plain string;
 *   - { response: string };
 *   - { text: string };
 *   - { result: portableValue };
 *   - { output: portableValue };
 *   - OpenAI-style choices[0].message;
 *   - top-level tool_calls or toolCalls;
 *
 * Unrecognized portable responses remain available as output rather than
 * being interpreted further.
 */
export const DEFAULT_WORKERS_AI_RESPONSE_TRANSLATOR:
  WorkersAIResponseTranslator =
  Object.freeze({
    translate(
      response:
        unknown,

      _request:
        ModelRequest,
    ): WorkersAITranslatedResponse {
      const normalized =
        normalizeWorkersAIResponse(
          response,
        );

      return deepFreeze({
        finishReason:
          normalized.toolProposals
            .length > 0
            ? "tool-proposal"
            : normalized.finishReason,

        ...(normalized.output
          !== undefined
          ? {
              output:
                normalized.output,
            }
          : {}),

        toolProposals:
          normalized.toolProposals,

        ...(normalized.usage
          !== undefined
          ? {
              usage:
                normalized.usage,
            }
          : {}),

        ...(normalized.providerMetadata
          !== undefined
          ? {
              providerMetadata:
                normalized.providerMetadata,
            }
          : {}),

        diagnostics:
          normalized.diagnostics,

        unknowns:
          normalized.unknowns,

        conflicts:
          normalized.conflicts,
      });
    },
  });


/**
 * Return whether an adapter declares the Workers AI provider.
 */
export function isWorkersAIModelAdapter(
  value:
    ModelAdapter,
): boolean {
  assertModelAdapter(
    value,
  );

  return value.model.provider
    === WORKERS_AI_PROVIDER;
}


/**
 * Default response normalization.
 */
function normalizeWorkersAIResponse(
  response:
    unknown,
): WorkersAITranslatedResponse {
  if (
    typeof response === "string"
  ) {
    return successfulTranslation(
      response,
    );
  }

  if (
    isReadableStream(
      response,
    )
  ) {
    throw workersAIError(
      "WORKERS_AI_STREAM_NOT_SUPPORTED",
      "Streaming Workers AI responses require a streaming model boundary.",
    );
  }

  if (
    !isOrdinaryRecord(
      response,
    )
  ) {
    if (
      isToolValue(
        response,
      )
    ) {
      return successfulTranslation(
        response,
      );
    }

    throw workersAIError(
      "INVALID_WORKERS_AI_RESPONSE",
      "Workers AI returned a non-portable response.",
    );
  }

  const choiceMessage =
    getFirstChoiceMessage(
      response,
    );

  const toolCalls =
    choiceMessage !== undefined
      ? (
          choiceMessage.tool_calls
          ?? choiceMessage.toolCalls
        )
      : (
          response.tool_calls
          ?? response.toolCalls
        );

  const toolProposals =
    normalizeToolProposals(
      toolCalls,
    );

  const outputCandidate =
    choiceMessage?.content
    ?? response.response
    ?? response.text
    ?? response.result
    ?? response.output;

  const output =
    outputCandidate !== undefined
    && isToolValue(
      outputCandidate,
    )
      ? clonePortableValue(
          outputCandidate,
        )
      : outputCandidate === undefined
        && isToolValue(
          response,
        )
        ? clonePortableValue(
            response,
          )
        : undefined;

  const finishReason =
    normalizeFinishReason(
      getFirstChoice(
        response,
      )?.finish_reason
      ?? response.finish_reason
      ?? response.finishReason,
    );

  const usage =
    normalizeUsage(
      response.usage,
    );

  const providerMetadata =
    createProviderMetadata(
      response,
    );

  const unknowns:
    string[] =
    [];

  if (
    outputCandidate !== undefined
    && output === undefined
  ) {
    unknowns.push(
      "Workers AI returned an output value that was not portable.",
    );
  }

  return deepFreeze({
    finishReason:
      toolProposals.length > 0
        ? "tool-proposal"
        : finishReason,

    ...(output !== undefined
      ? {
          output,
        }
      : {}),

    toolProposals,

    ...(usage !== undefined
      ? {
          usage,
        }
      : {}),

    ...(providerMetadata !== undefined
      ? {
          providerMetadata,
        }
      : {}),

    diagnostics:
      Object.freeze([]),

    unknowns:
      Object.freeze(
        unknowns,
      ),

    conflicts:
      Object.freeze([]),
  });
}


/**
 * Construct a simple successful translation.
 */
function successfulTranslation(
  output:
    ModelValue,
): WorkersAITranslatedResponse {
  return deepFreeze({
    finishReason:
      "completed",

    output:
      clonePortableValue(
        output,
      ),

    toolProposals:
      Object.freeze([]),

    diagnostics:
      Object.freeze([]),

    unknowns:
      Object.freeze([]),

    conflicts:
      Object.freeze([]),
  });
}


/**
 * Message translation.
 */
function translateMessage(
  message:
    ModelMessage,
): Readonly<
  Record<
    string,
    unknown
  >
> {
  const role =
    message.role === "developer"
      ? "system"
      : message.role;

  return deepFreeze({
    role,

    content:
      clonePortableValue(
        message.content,
      ),

    ...(message.name !== undefined
      ? {
          name:
            message.name,
        }
      : {}),

    ...(message.toolCallId
      !== undefined
      ? {
          tool_call_id:
            message.toolCallId,
        }
      : {}),
  });
}


/**
 * Parameter translation.
 */
function translateParameters(
  parameters:
    ModelGenerationParameters,
): Readonly<
  Record<
    string,
    unknown
  >
> {
  return deepFreeze({
    ...(parameters.temperature
      !== undefined
      ? {
          temperature:
            parameters.temperature,
        }
      : {}),

    ...(parameters.topP !== undefined
      ? {
          top_p:
            parameters.topP,
        }
      : {}),

    ...(parameters.maxOutputTokens
      !== undefined
      ? {
          max_tokens:
            parameters.maxOutputTokens,
        }
      : {}),

    ...(parameters.seed !== undefined
      ? {
          seed:
            parameters.seed,
        }
      : {}),

    ...(parameters.stop !== undefined
      ? {
          stop:
            [...parameters.stop],
        }
      : {}),
  });
}


/**
 * Normalize tool calls.
 */
function normalizeToolProposals(
  value:
    unknown,
): readonly ModelToolProposal[] {
  if (
    value === undefined
  ) {
    return Object.freeze([]);
  }

  if (
    !Array.isArray(
      value,
    )
  ) {
    throw workersAIError(
      "INVALID_WORKERS_AI_TOOL_CALLS",
      "Workers AI tool calls must be an array.",
    );
  }

  const proposals =
    value.map(
      (
        item:
          unknown,

        index:
          number,
      ): ModelToolProposal => {
        if (
          !isOrdinaryRecord(
            item,
          )
        ) {
          throw workersAIError(
            "INVALID_WORKERS_AI_TOOL_CALL",
            "Workers AI returned an invalid tool call.",
          );
        }

        const functionRecord =
          isOrdinaryRecord(
            item.function,
          )
            ? item.function
            : item;

        const toolName =
          functionRecord.name
          ?? item.name;

        validateToolName(
          toolName,
        );

        const proposalId =
          typeof item.id === "string"
          && item.id.trim().length > 0
            ? item.id
            : `workers_ai_tool_call_${index}`;

        const rawInput =
          functionRecord.arguments
          ?? functionRecord.input
          ?? item.arguments
          ?? item.input
          ?? {};

        const parsedInput =
          parseToolInput(
            rawInput,
          );

        return deepFreeze({
          id:
            proposalId,

          toolName,

          input:
            parsedInput,
        });
      },
    );

  assertUniqueStrings(
    proposals.map(
      proposal =>
        proposal.id,
    ),
    "workersAI.toolProposals",
  );

  return Object.freeze(
    proposals,
  );
}


/**
 * Parse a provider tool argument value.
 */
function parseToolInput(
  value:
    unknown,
): ModelValue {
  if (
    typeof value === "string"
  ) {
    try {
      const parsed:
        unknown =
        JSON.parse(
          value,
        );

      if (
        isToolValue(
          parsed,
        )
      ) {
        return clonePortableValue(
          parsed,
        );
      }
    } catch {
      return value;
    }

    return value;
  }

  if (
    !isToolValue(
      value,
    )
  ) {
    throw workersAIError(
      "INVALID_WORKERS_AI_TOOL_INPUT",
      "Workers AI returned non-portable tool-call input.",
    );
  }

  return clonePortableValue(
    value,
  );
}


/**
 * Normalize usage metadata.
 */
function normalizeUsage(
  value:
    unknown,
): ModelUsage
  | undefined {
  if (
    value === undefined
  ) {
    return undefined;
  }

  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    return undefined;
  }

  const inputTokens =
    firstNonNegativeInteger(
      value.input_tokens,
      value.prompt_tokens,
      value.inputTokens,
    );

  const outputTokens =
    firstNonNegativeInteger(
      value.output_tokens,
      value.completion_tokens,
      value.outputTokens,
    );

  const totalTokens =
    firstNonNegativeInteger(
      value.total_tokens,
      value.totalTokens,
    );

  if (
    inputTokens === undefined
    && outputTokens === undefined
    && totalTokens === undefined
  ) {
    return undefined;
  }

  return deepFreeze({
    ...(inputTokens !== undefined
      ? {
          inputTokens,
        }
      : {}),

    ...(outputTokens !== undefined
      ? {
          outputTokens,
        }
      : {}),

    ...(totalTokens !== undefined
      ? {
          totalTokens,
        }
      : {}),
  });
}


/**
 * Normalize provider finish reasons.
 */
function normalizeFinishReason(
  value:
    unknown,
): ModelFinishReason {
  if (
    typeof value !== "string"
  ) {
    return "completed";
  }

  switch (
    value
      .trim()
      .toLowerCase()
  ) {
    case "stop":
    case "completed":
    case "complete":
      return "completed";

    case "length":
    case "max_tokens":
    case "max-tokens":
      return "length";

    case "tool_calls":
    case "tool-call":
    case "tool-proposal":
      return "tool-proposal";

    case "content_filter":
    case "content-filter":
      return "content-filter";

    case "cancelled":
    case "canceled":
      return "cancelled";

    case "error":
    case "provider-error":
      return "provider-error";

    default:
      return "unknown";
  }
}


/**
 * Extract an OpenAI-style first choice.
 */
function getFirstChoice(
  response:
    Record<
      string,
      any
    >,
): Record<
  string,
  any
>
  | undefined {
  if (
    !Array.isArray(
      response.choices,
    )
  ) {
    return undefined;
  }

  const choice =
    response.choices[0];

  return isOrdinaryRecord(
    choice,
  )
    ? choice
    : undefined;
}


function getFirstChoiceMessage(
  response:
    Record<
      string,
      any
    >,
): Record<
  string,
  any
>
  | undefined {
  const choice =
    getFirstChoice(
      response,
    );

  return choice !== undefined
  && isOrdinaryRecord(
    choice.message,
  )
    ? choice.message
    : undefined;
}


/**
 * Retain selected portable provider metadata.
 *
 * The complete provider response is not duplicated as metadata because
 * it may already be the canonical output and may contain large values.
 */
function createProviderMetadata(
  response:
    Record<
      string,
      any
    >,
): Readonly<
  Record<
    string,
    ModelValue
  >
>
  | undefined {
  const metadata:
    Record<
      string,
      ModelValue
    > =
    {};

  for (
    const [
      outputName,
      providerName,
    ]
    of [
      [
        "requestId",
        "request_id",
      ],
      [
        "responseId",
        "id",
      ],
      [
        "model",
        "model",
      ],
    ] as const
  ) {
    const value =
      response[
        providerName
      ];

    if (
      isToolValue(
        value,
      )
    ) {
      metadata[
        outputName
      ] =
        clonePortableValue(
          value,
        );
    }
  }

  return Object.keys(
    metadata,
  ).length === 0
    ? undefined
    : deepFreeze(
        metadata,
      );
}


/**
 * Build binding options.
 */
function buildRunOptions(
  gateway:
    WorkersAIGatewayOptions
    | undefined,

  signal:
    AbortSignal
    | undefined,
): WorkersAIRunOptions
  | undefined {
  if (
    gateway === undefined
    && signal === undefined
  ) {
    return undefined;
  }

  return deepFreeze({
    ...(gateway !== undefined
      ? {
          gateway:
            deepFreeze({
              ...gateway,

              ...(gateway.metadata
                !== undefined
                ? {
                    metadata:
                      Object.freeze({
                        ...gateway.metadata,
                      }),
                  }
                : {}),
            }),
        }
      : {}),

    ...(signal !== undefined
      ? {
          signal,
        }
      : {}),
  });
}


/**
 * Canonical failure results.
 */
function failedResult(
  code:
    string,

  message:
    string,
): ModelAdapterExecutionResult {
  return deepFreeze({
    status:
      "failed",

    finishReason:
      "provider-error",

    diagnostics: [
      {
        code,

        severity:
          "error",

        message,
      },
    ],

    unknowns:
      Object.freeze([]),

    conflicts:
      Object.freeze([]),
  });
}


function cancelledResult(
  message:
    string,
): ModelAdapterExecutionResult {
  return deepFreeze({
    status:
      "cancelled",

    finishReason:
      "cancelled",

    diagnostics: [
      {
        code:
          "workers-ai-cancelled",

        severity:
          "information",

        message,
      },
    ],

    unknowns:
      Object.freeze([]),

    conflicts:
      Object.freeze([]),
  });
}


/**
 * Construction validation.
 */
function validateOptions(
  value:
    unknown,
): asserts value is CreateWorkersAIModelAdapterOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw workersAIError(
      "INVALID_WORKERS_AI_OPTIONS",
      "Workers AI adapter options must be an ordinary object.",
    );
  }

  if (
    value.id !== undefined
  ) {
    validateRequiredString(
      value.id,
      "workersAI.id",
    );
  }

  validateBinding(
    value.binding,
  );

  validateRequiredString(
    value.model,
    "workersAI.model",
  );

  if (
    value.modelVersion !== undefined
  ) {
    validateRequiredString(
      value.modelVersion,
      "workersAI.modelVersion",
    );
  }

  if (
    value.deployment !== undefined
  ) {
    validateRequiredString(
      value.deployment,
      "workersAI.deployment",
    );
  }

  if (
    value.capabilities !== undefined
  ) {
    validateCapabilities(
      value.capabilities,
    );
  }

  if (
    value.deterministic !== undefined
    && typeof value.deterministic
      !== "boolean"
  ) {
    throw workersAIError(
      "INVALID_WORKERS_AI_FIELD",
      "Workers AI deterministic declaration must be boolean.",
    );
  }

  if (
    value.gateway !== undefined
  ) {
    validateGateway(
      value.gateway,
    );
  }

  if (
    value.requestTranslator
    !== undefined
    && (
      !isOrdinaryRecord(
        value.requestTranslator,
      )
      || typeof value
        .requestTranslator
        .translate !== "function"
    )
  ) {
    throw workersAIError(
      "INVALID_WORKERS_AI_REQUEST_TRANSLATOR",
      "Workers AI request translator is invalid.",
    );
  }

  if (
    value.responseTranslator
    !== undefined
    && (
      !isOrdinaryRecord(
        value.responseTranslator,
      )
      || typeof value
        .responseTranslator
        .translate !== "function"
    )
  ) {
    throw workersAIError(
      "INVALID_WORKERS_AI_RESPONSE_TRANSLATOR",
      "Workers AI response translator is invalid.",
    );
  }
}


/**
 * Execution-context validation.
 */
function validateExecutionContext(
  value:
    unknown,
): asserts value is ModelAdapterExecutionContext {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw workersAIError(
      "INVALID_WORKERS_AI_EXECUTION_CONTEXT",
      "Workers AI execution context must be an ordinary object.",
    );
  }

  if (
    !isOrdinaryRecord(
      value.attribution,
    )
    || typeof value.attribution
      .observerContextId !== "string"
    || value.attribution
      .observerContextId
      .trim()
      .length === 0
  ) {
    throw workersAIError(
      "INVALID_WORKERS_AI_EXECUTION_CONTEXT",
      "Workers AI execution attribution is invalid.",
    );
  }
}


/**
 * Translation validation.
 */
function validateTranslatedResponse(
  value:
    unknown,
): asserts value is WorkersAITranslatedResponse {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw workersAIError(
      "INVALID_WORKERS_AI_TRANSLATED_RESPONSE",
      "Workers AI translated response must be an ordinary object.",
    );
  }

  if (
    ![
      "completed",
      "length",
      "tool-proposal",
      "content-filter",
      "cancelled",
      "provider-error",
      "unknown",
    ].includes(
      value.finishReason,
    )
  ) {
    throw workersAIError(
      "INVALID_WORKERS_AI_FINISH_REASON",
      "Workers AI translated response has an invalid finish reason.",
    );
  }

  if (
    value.output !== undefined
    && !isToolValue(
      value.output,
    )
  ) {
    throw workersAIError(
      "INVALID_WORKERS_AI_RESPONSE",
      "Workers AI translated output must be portable.",
    );
  }

  if (
    !Array.isArray(
      value.toolProposals,
    )
  ) {
    throw workersAIError(
      "INVALID_WORKERS_AI_TOOL_CALLS",
      "Workers AI translated tool proposals must be an array.",
    );
  }

  for (
    const proposal
    of value.toolProposals
  ) {
    if (
      !isOrdinaryRecord(
        proposal,
      )
    ) {
      throw workersAIError(
        "INVALID_WORKERS_AI_TOOL_CALL",
        "Workers AI translated tool proposal must be an ordinary object.",
      );
    }

    validateRequiredString(
      proposal.id,
      "workersAI.toolProposal.id",
    );

    validateToolName(
      proposal.toolName,
    );

    if (
      !isToolValue(
        proposal.input,
      )
    ) {
      throw workersAIError(
        "INVALID_WORKERS_AI_TOOL_INPUT",
        "Workers AI translated tool input must be portable.",
      );
    }
  }

  validateDiagnostics(
    value.diagnostics,
  );

  validateStringCollection(
    value.unknowns,
    "workersAI.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "workersAI.conflicts",
  );
}


/**
 * Binding validation.
 */
function validateBinding(
  value:
    unknown,
): asserts value is WorkersAIBindingLike {
  if (
    !isOrdinaryRecord(
      value,
    )
    || typeof value.run
      !== "function"
  ) {
    throw workersAIError(
      "INVALID_WORKERS_AI_BINDING",
      "Workers AI binding must expose a run function.",
    );
  }
}


/**
 * Gateway validation.
 */
function validateGateway(
  value:
    unknown,
): asserts value is WorkersAIGatewayOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw workersAIError(
      "INVALID_WORKERS_AI_GATEWAY",
      "Workers AI gateway options must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "workersAI.gateway.id",
  );

  if (
    value.skipCache !== undefined
    && typeof value.skipCache
      !== "boolean"
  ) {
    throw workersAIError(
      "INVALID_WORKERS_AI_GATEWAY",
      "Workers AI gateway skipCache must be boolean.",
    );
  }

  if (
    value.cacheTtl !== undefined
  ) {
    validateNonNegativeInteger(
      value.cacheTtl,
      "workersAI.gateway.cacheTtl",
    );
  }

  if (
    value.metadata !== undefined
  ) {
    if (
      !isOrdinaryRecord(
        value.metadata,
      )
    ) {
      throw workersAIError(
        "INVALID_WORKERS_AI_GATEWAY",
        "Workers AI gateway metadata must be an ordinary object.",
      );
    }

    for (
      const [
        key,
        item,
      ]
      of Object.entries(
        value.metadata,
      )
    ) {
      validateRequiredString(
        key,
        "workersAI.gateway.metadata.key",
      );

      validateRequiredString(
        item,
        "workersAI.gateway.metadata.value",
      );
    }
  }
}


/**
 * Capability validation.
 */
function validateCapabilities(
  value:
    unknown,
): asserts value is readonly ModelCapability[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw workersAIError(
      "INVALID_WORKERS_AI_CAPABILITIES",
      "Workers AI adapter requires at least one capability.",
    );
  }

  const supported =
    new Set([
      "text-generation",
      "structured-output",
      "tool-proposal",
      "vision-input",
      "audio-input",
      "audio-output",
      "streaming",
      "custom",
      "unknown",
    ]);

  for (
    const capability
    of value
  ) {
    if (
      typeof capability !== "string"
      || !supported.has(
        capability,
      )
    ) {
      throw workersAIError(
        "INVALID_WORKERS_AI_CAPABILITIES",
        "Workers AI adapter contains an unsupported capability.",
      );
    }
  }

  assertUniqueStrings(
    value,
    "workersAI.capabilities",
  );

  if (
    value.includes(
      "streaming",
    )
  ) {
    throw workersAIError(
      "WORKERS_AI_STREAM_NOT_SUPPORTED",
      "This canonical Workers AI adapter does not expose streaming generation.",
    );
  }
}


/**
 * Diagnostics validation.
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
    throw workersAIError(
      "INVALID_WORKERS_AI_DIAGNOSTICS",
      "Workers AI diagnostics must be an array.",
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
      throw workersAIError(
        "INVALID_WORKERS_AI_DIAGNOSTIC",
        "Workers AI diagnostic must be an ordinary object.",
      );
    }

    validateRequiredString(
      diagnostic.code,
      "workersAI.diagnostic.code",
    );

    validateRequiredString(
      diagnostic.message,
      "workersAI.diagnostic.message",
    );

    if (
      diagnostic.severity
        !== "information"
      && diagnostic.severity
        !== "warning"
      && diagnostic.severity
        !== "error"
    ) {
      throw workersAIError(
        "INVALID_WORKERS_AI_DIAGNOSTIC",
        "Workers AI diagnostic has an invalid severity.",
      );
    }
  }
}


/**
 * Provider-input validation.
 */
function validateProviderInput(
  value:
    unknown,
): asserts value is Readonly<
  Record<
    string,
    unknown
  >
> {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw workersAIError(
      "INVALID_WORKERS_AI_PROVIDER_INPUT",
      "Workers AI provider input must be an ordinary object.",
    );
  }
}


/**
 * Adapter identity.
 */
function createAdapterId(
  model:
    string,
): string {
  const normalized =
    model
      .trim()
      .replace(
        /[^A-Za-z0-9_.:-]+/g,
        "_",
      )
      .replace(
        /^_+|_+$/g,
        "");

  return `workers_ai_${normalized}`;
}


/**
 * Error vocabulary.
 */
export type WorkersAIErrorCode =
  | "INVALID_WORKERS_AI_OPTIONS"
  | "INVALID_WORKERS_AI_BINDING"
  | "INVALID_WORKERS_AI_GATEWAY"
  | "INVALID_WORKERS_AI_CAPABILITIES"
  | "INVALID_WORKERS_AI_REQUEST_TRANSLATOR"
  | "INVALID_WORKERS_AI_RESPONSE_TRANSLATOR"
  | "INVALID_WORKERS_AI_EXECUTION_CONTEXT"
  | "INVALID_WORKERS_AI_PROVIDER_INPUT"
  | "INVALID_WORKERS_AI_RESPONSE"
  | "INVALID_WORKERS_AI_TRANSLATED_RESPONSE"
  | "INVALID_WORKERS_AI_FINISH_REASON"
  | "INVALID_WORKERS_AI_TOOL_CALLS"
  | "INVALID_WORKERS_AI_TOOL_CALL"
  | "INVALID_WORKERS_AI_TOOL_INPUT"
  | "INVALID_WORKERS_AI_DIAGNOSTICS"
  | "INVALID_WORKERS_AI_DIAGNOSTIC"
  | "WORKERS_AI_STREAM_NOT_SUPPORTED"
  | "INVALID_WORKERS_AI_NUMBER"
  | "INVALID_WORKERS_AI_FIELD"
  | "DUPLICATE_WORKERS_AI_VALUE";


export interface WorkersAIErrorOptions {
  readonly code:
    WorkersAIErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical Workers AI structural/runtime error.
 */
export class WorkersAIError
  extends Error {

  readonly code:
    WorkersAIErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      WorkersAIErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "WorkersAIError";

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


function workersAIError(
  code:
    WorkersAIErrorCode,

  message:
    string,

  path?:
    string,
): WorkersAIError {
  return new WorkersAIError({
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
 * Shared helpers.
 */
function firstNonNegativeInteger(
  ...values:
    readonly unknown[]
): number
  | undefined {
  for (
    const value
    of values
  ) {
    if (
      typeof value === "number"
      && Number.isSafeInteger(
        value,
      )
      && value >= 0
    ) {
      return value;
    }
  }

  return undefined;
}


function isAbortError(
  value:
    unknown,
): boolean {
  return (
    value instanceof Error
    && (
      value.name === "AbortError"
      || value.message
        .toLowerCase()
        .includes(
          "abort",
        )
    )
  );
}


function errorMessage(
  value:
    unknown,

  fallback:
    string,
): string {
  if (
    value instanceof Error
    && value.message.trim().length > 0
  ) {
    return value.message;
  }

  if (
    typeof value === "string"
    && value.trim().length > 0
  ) {
    return value;
  }

  return fallback;
}


function validateToolName(
  value:
    unknown,
): asserts value is string {
  validateRequiredString(
    value,
    "workersAI.toolName",
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw workersAIError(
      "INVALID_WORKERS_AI_FIELD",
      "Workers AI tool name contains unsupported characters.",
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
    throw workersAIError(
      "INVALID_WORKERS_AI_FIELD",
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
    value,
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
    throw workersAIError(
      "INVALID_WORKERS_AI_FIELD",
      `${path} cannot be empty.`,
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
    throw workersAIError(
      "INVALID_WORKERS_AI_NUMBER",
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
      throw workersAIError(
        "DUPLICATE_WORKERS_AI_VALUE",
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


function clonePortableObject(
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
  return clonePortableValue(
    value,
  ) as Readonly<
    Record<
      string,
      ModelValue
    >
  >;
}


function clonePortableValue(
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


function isReadableStream(
  value:
    unknown,
): value is ReadableStream<
  Uint8Array
> {
  return (
    typeof ReadableStream
      !== "undefined"
    && value
      instanceof ReadableStream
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
