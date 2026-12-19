/**
 * NIMMS / Models
 * Canonical null-model adapter.
 *
 * The Null Model is a valid ModelAdapter that performs no predictive or
 * generative inference and returns an explicit no-op output.
 *
 * It is useful for:
 *
 *   - deterministic tests;
 *   - model-optional composition;
 *   - structural pipeline validation;
 *   - offline operation;
 *   - explicit no-model execution;
 *   - dependency defaults;
 *   - failure-isolation tests.
 *
 * It does NOT:
 *
 *   - generate natural-language content;
 *   - interpret request messages;
 *   - summarize input;
 *   - propose tool calls;
 *   - estimate token usage;
 *   - contact an external provider;
 *   - perform network access;
 *   - infer facts;
 *   - make decisions;
 *   - stand in silently for an unavailable configured model;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   null model available   != predictive model available
 *   null model executed    != inference performed
 *   successful response    != generated answer
 *   request received       != request interpreted
 *   no tool proposal       != tool use prohibited
 *   deterministic          != semantically useful
 *   model optional         != model failure hidden
 */

import type {
  ModelAdapter,
  ModelAdapterExecutionContext,
  ModelAdapterExecutionResult,
  ModelRequest,
  ModelValue,
} from "./adapter";

import {
  assertModelAdapter,
  assertModelRequest,
} from "./adapter";


/**
 * Stable Null Model identity.
 */
export const NULL_MODEL_ADAPTER_ID =
  "nimms.model.null" as const;


export const NULL_MODEL_PROVIDER =
  "nimms" as const;


export const NULL_MODEL_NAME =
  "null" as const;


export const NULL_MODEL_VERSION =
  "1.0.0" as const;


/**
 * Structural output discriminator.
 */
export const NULL_MODEL_OUTPUT_TYPE =
  "nimms-null-model-output" as const;


/**
 * Canonical Null Model output.
 *
 * The output deliberately contains no generated answer. Request metadata
 * is echoed only for inspection and correlation.
 */
export interface NullModelOutput
  extends Readonly<Record<string, ModelValue>> {
  readonly type:
    typeof NULL_MODEL_OUTPUT_TYPE;

  readonly performed:
    false;

  readonly generated:
    false;

  readonly requestId:
    string;

  readonly messageCount:
    number;

  readonly exposedToolCount:
    number;

  readonly reason:
    string;

  readonly unknowns:
    readonly string[];
}


/**
 * Null Model construction options.
 */
export interface CreateNullModelOptions {
  /**
   * Explanation returned by the adapter.
   */
  readonly reason?:
    string;

  /**
   * Additional explicit unknowns returned with every execution.
   */
  readonly unknowns?:
    readonly string[];
}


/**
 * Shared default Null Model.
 */
export const NULL_MODEL:
  ModelAdapter =
  createNullModel();


/**
 * Create a canonical Null Model adapter.
 */
export function createNullModel(
  options:
    CreateNullModelOptions = {},
): ModelAdapter {
  validateOptions(
    options,
  );

  const reason =
    options.reason
    ?? "No predictive or generative model operation was performed.";

  const unknowns =
    uniqueStrings([
      ...(options.unknowns
        ?? []),

      "Null Model execution does not produce a generated answer.",

      "Null Model execution does not establish that the request was semantically interpreted.",
    ]);

  const adapter:
    ModelAdapter = {
    id:
      NULL_MODEL_ADAPTER_ID,

    model: {
      provider:
        NULL_MODEL_PROVIDER,

      model:
        NULL_MODEL_NAME,

      version:
        NULL_MODEL_VERSION,
    },

    characteristics: {
      capabilities: [
        "text-generation",
      ],

      deterministic:
        true,

      streaming:
        false,
    },

    generate(
      request:
        ModelRequest,

      context:
        ModelAdapterExecutionContext,
    ): ModelAdapterExecutionResult {
      assertModelRequest(
        request,
      );

      validateExecutionContext(
        context,
      );

      if (
        context.signal?.aborted
      ) {
        return deepFreeze({
          status:
            "cancelled",

          finishReason:
            "cancelled",

          diagnostics: [
            {
              code:
                "null-model-cancelled",

              severity:
                "information",

              message:
                "Null Model execution was cancelled before producing its no-op output.",
            },
          ],

          providerMetadata: {
            nullModel:
              true,

            performed:
              false,
          },

          unknowns:
            Object.freeze([]),

          conflicts:
            Object.freeze([]),
        });
      }

      const output:
        NullModelOutput = {
        type:
          NULL_MODEL_OUTPUT_TYPE,

        performed:
          false,

        generated:
          false,

        requestId:
          request.id,

        messageCount:
          request.messages.length,

        exposedToolCount:
          request.tools.length,

        reason,

        unknowns,
      };

      assertNullModelOutput(
        output,
      );

      return deepFreeze({
        status:
          "success",

        finishReason:
          "completed",

        output:
          output as ModelValue,

        toolProposals:
          Object.freeze([]),

        providerMetadata: {
          nullModel:
            true,

          performed:
            false,

          generated:
            false,
        },

        diagnostics: [
          {
            code:
              "null-model-no-operation",

            severity:
              "information",

            message:
              reason,
          },
        ],

        unknowns,

        conflicts:
          Object.freeze([]),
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
 * Return whether an adapter is the canonical Null Model.
 *
 * Identity is checked using adapter ID plus declared provider and model
 * names.
 */
export function isNullModel(
  value:
    ModelAdapter,
): boolean {
  assertModelAdapter(
    value,
  );

  return (
    value.id
      === NULL_MODEL_ADAPTER_ID
    && value.model.provider
      === NULL_MODEL_PROVIDER
    && value.model.model
      === NULL_MODEL_NAME
  );
}


/**
 * Validate one Null Model output.
 */
export function assertNullModelOutput(
  value:
    unknown,
): asserts value is NullModelOutput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw nullModelError(
      "INVALID_NULL_MODEL_OUTPUT",
      "Null Model output must be an ordinary object.",
    );
  }

  if (
    value.type !== NULL_MODEL_OUTPUT_TYPE
  ) {
    throw nullModelError(
      "INVALID_NULL_MODEL_OUTPUT_TYPE",
      "Null Model output has an invalid type discriminator.",
    );
  }

  if (
    value.performed !== false
  ) {
    throw nullModelError(
      "INVALID_NULL_MODEL_PERFORMED_STATE",
      "Null Model output must explicitly report performed as false.",
    );
  }

  if (
    value.generated !== false
  ) {
    throw nullModelError(
      "INVALID_NULL_MODEL_GENERATED_STATE",
      "Null Model output must explicitly report generated as false.",
    );
  }

  validateRequiredString(
    value.requestId,
    "nullModelOutput.requestId",
  );

  validateNonNegativeInteger(
    value.messageCount,
    "nullModelOutput.messageCount",
  );

  validateNonNegativeInteger(
    value.exposedToolCount,
    "nullModelOutput.exposedToolCount",
  );

  validateRequiredString(
    value.reason,
    "nullModelOutput.reason",
  );

  validateStringCollection(
    value.unknowns,
    "nullModelOutput.unknowns",
  );
}


/**
 * Non-throwing output guard.
 */
export function isNullModelOutput(
  value:
    unknown,
): value is NullModelOutput {
  try {
    assertNullModelOutput(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Error vocabulary.
 */
export type NullModelErrorCode =
  | "INVALID_NULL_MODEL_OPTIONS"
  | "INVALID_NULL_MODEL_OUTPUT"
  | "INVALID_NULL_MODEL_OUTPUT_TYPE"
  | "INVALID_NULL_MODEL_PERFORMED_STATE"
  | "INVALID_NULL_MODEL_GENERATED_STATE"
  | "INVALID_NULL_MODEL_EXECUTION_CONTEXT"
  | "INVALID_NULL_MODEL_ATTRIBUTION"
  | "INVALID_NULL_MODEL_NUMBER"
  | "INVALID_NULL_MODEL_FIELD"
  | "DUPLICATE_NULL_MODEL_VALUE";


export interface NullModelErrorOptions {
  readonly code:
    NullModelErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical Null Model structural/runtime failure.
 */
export class NullModelError
  extends Error {

  readonly code:
    NullModelErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      NullModelErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "NullModelError";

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


function nullModelError(
  code:
    NullModelErrorCode,

  message:
    string,

  path?:
    string,
): NullModelError {
  return new NullModelError({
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
 * Construction validation.
 */
function validateOptions(
  value:
    unknown,
): asserts value is CreateNullModelOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw nullModelError(
      "INVALID_NULL_MODEL_OPTIONS",
      "Null Model options must be an ordinary object.",
    );
  }

  if (
    value.reason !== undefined
  ) {
    validateRequiredString(
      value.reason,
      "nullModel.reason",
    );
  }

  if (
    value.unknowns !== undefined
  ) {
    validateStringCollection(
      value.unknowns,
      "nullModel.unknowns",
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
    throw nullModelError(
      "INVALID_NULL_MODEL_EXECUTION_CONTEXT",
      "Null Model execution context must be an ordinary object.",
    );
  }

  validateAttribution(
    value.attribution,
  );
}


/**
 * Attribution validation.
 */
function validateAttribution(
  value:
    unknown,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw nullModelError(
      "INVALID_NULL_MODEL_ATTRIBUTION",
      "Null Model attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "nullModelAttribution.observerContextId",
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
        "nullModelAttribution",
      );
    }
  }
}


/**
 * Shared structural helpers.
 */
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
    throw nullModelError(
      "INVALID_NULL_MODEL_FIELD",
      `${path} must be an array.`,
      path,
    );
  }

  const seen =
    new Set<string>();

  for (
    const item
    of value
  ) {
    validateRequiredString(
      item,
      path,
    );

    if (
      seen.has(
        item,
      )
    ) {
      throw nullModelError(
        "DUPLICATE_NULL_MODEL_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      item,
    );
  }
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
    throw nullModelError(
      "INVALID_NULL_MODEL_FIELD",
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
    throw nullModelError(
      "INVALID_NULL_MODEL_NUMBER",
      `${path} must be a non-negative safe integer.`,
      path,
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
