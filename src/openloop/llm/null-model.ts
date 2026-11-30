/**
 * NIMMS / OpenLoop LLM
 * Canonical null language-model adapter.
 *
 * NullModel provides an explicit, deterministic representation of an
 * environment in which language-model generation is unavailable.
 *
 * It preserves:
 *
 *   - the complete LLMAdapter contract;
 *   - explicit adapter identity;
 *   - the canonical "null" backend;
 *   - an empty model inventory;
 *   - normal rejected generation results;
 *   - injectable time and identity generation;
 *   - compatibility with consumers requiring an LLMAdapter.
 *
 * It does NOT:
 *
 *   - emulate a language model;
 *   - generate placeholder assistant responses;
 *   - silently select another model;
 *   - silently select another provider;
 *   - fabricate model capabilities;
 *   - fabricate observations;
 *   - fabricate manifests;
 *   - execute tools;
 *   - retrieve information;
 *   - treat absence as uncertainty;
 *   - throw merely because model generation is unavailable.
 *
 * Core invariants:
 *
 *   null adapter         != missing adapter
 *   no model             != unknown model
 *   unavailable model    != invalid request
 *   rejected generation  != provider failure
 *   explicit absence     != unresolved capability
 *   null model           != fallback model
 *   rejected             != deferred
 *   no generation        != empty generation
 */

import type {
  LLMAdapter,
  LLMAdapterId,
  LLMAdapterInfo,
  LLMAdapterRuntime,
  LLMGenerationRequest,
  LLMGenerationResult,
} from "./adapter";

import {
  createLLMAdapter,
} from "./adapter";


/**
 * Canonical null-adapter identity.
 */
export const NULL_LLM_ADAPTER_ID =
  "openloop-null-llm" as const;


/**
 * Canonical null-adapter name.
 */
export const NULL_LLM_ADAPTER_NAME =
  "OpenLoop Null LLM" as const;


/**
 * Canonical null-adapter version.
 *
 * This versions the null implementation contract, not a model.
 */
export const NULL_LLM_ADAPTER_VERSION =
  "1.0.0" as const;


/**
 * Normal rejection emitted when no model is explicitly requested.
 *
 * This reason is produced by the canonical adapter because the null
 * adapter has an intentionally empty model inventory.
 */
export const NULL_LLM_UNAVAILABLE_REASON =
  "no-compatible-llm-model" as const;


/**
 * Normal rejection emitted when a caller explicitly requests a model.
 */
export const NULL_LLM_MODEL_NOT_FOUND_REASON =
  "requested-llm-model-not-found" as const;


/**
 * Canonical immutable null-adapter information.
 *
 * An empty model inventory is intentional. NullModel does not invent an
 * unavailable or unknown model merely to satisfy structure.
 */
export const NULL_LLM_ADAPTER_INFO:
  LLMAdapterInfo =
  Object.freeze({
    id:
      NULL_LLM_ADAPTER_ID,

    name:
      NULL_LLM_ADAPTER_NAME,

    version:
      NULL_LLM_ADAPTER_VERSION,

    backend:
      "null",

    models:
      Object.freeze([]),
  });


/**
 * Null-adapter construction options.
 */
export interface CreateNullLLMAdapterOptions {
  /**
   * Optional stable identity for independently attributable null
   * adapters.
   */
  readonly id?:
    LLMAdapterId;

  readonly name?:
    string;

  readonly version?:
    string;

  /**
   * Runtime injection is forwarded to createLLMAdapter().
   *
   * This permits deterministic generation-result IDs and timestamps in
   * tests without changing null-model semantics.
   */
  readonly runtime?:
    Partial<
      LLMAdapterRuntime
    >;
}


/**
 * Canonical null LLM adapter.
 *
 * The marker makes null intent inspectable while retaining complete
 * compatibility with LLMAdapter.
 */
export interface NullLLMAdapter
  extends LLMAdapter {

  readonly isNullLLM:
    true;
}


/**
 * Create one canonical null language-model adapter.
 *
 * The implementation delegates:
 *
 *   - request validation;
 *   - model selection;
 *   - stopped-result construction;
 *   - timestamp creation;
 *   - generation-result identity;
 *
 * to createLLMAdapter().
 *
 * Because the adapter contains no models:
 *
 *   request without modelId
 *       -> rejected / no-compatible-llm-model
 *
 *   request with modelId
 *       -> rejected / requested-llm-model-not-found
 *
 * The provider generate function is therefore unreachable through the
 * canonical adapter.
 */
export function createNullLLMAdapter(
  options:
    CreateNullLLMAdapterOptions = {},
): NullLLMAdapter {
  validateOptions(
    options,
  );

  const info:
    LLMAdapterInfo =
    Object.freeze({
      id:
        options.id
        ?? NULL_LLM_ADAPTER_ID,

      name:
        options.name
        ?? NULL_LLM_ADAPTER_NAME,

      version:
        options.version
        ?? NULL_LLM_ADAPTER_VERSION,

      backend:
        "null",

      models:
        Object.freeze([]),
    });

  const adapter =
    createLLMAdapter({
      implementation: {
        info,

        refresh():
          LLMAdapterInfo {
          return info;
        },

        generate(
          _request:
            LLMGenerationRequest,
        ): LLMGenerationResult {
          /*
           * Structurally required by LLMAdapterImplementation.
           *
           * This path is unreachable because createLLMAdapter() cannot
           * select a model from an empty inventory.
           *
           * Throwing here protects that invariant if adapter selection is
           * later changed incorrectly.
           */
          throw new NullLLMInvariantError({
            code:
              "NULL_LLM_GENERATION_REACHED",

            message:
              "Null LLM provider generation is unreachable.",
          });
        },
      },

      ...(options.runtime !== undefined
        ? {
            runtime:
              options.runtime,
          }
        : {}),
    });

  return Object.freeze({
    get info() {
      return adapter.info;
    },

    isNullLLM:
      true,

    refresh():
      ReturnType<
        typeof adapter.refresh
      > {
      return adapter.refresh();
    },

    generate(
      request:
        LLMGenerationRequest,
    ):
      ReturnType<
        typeof adapter.generate
      > {
      return adapter.generate(
        request,
      );
    },
  });
}


/**
 * Alias emphasizing the model-facing concept.
 *
 * The actual runtime contract remains an LLMAdapter because generation
 * occurs through adapters rather than standalone model objects.
 */
export const createNullModel =
  createNullLLMAdapter;


/**
 * Return whether a value is explicitly a NullLLMAdapter.
 *
 * This checks both the marker and canonical null capability shape. It
 * does not classify every adapter having no models as NullModel.
 */
export function isNullLLMAdapter(
  value:
    unknown,
): value is NullLLMAdapter {
  if (
    !isOrdinaryRecord(
      value,
    )
    || value.isNullLLM !== true
    || typeof value.refresh
      !== "function"
    || typeof value.generate
      !== "function"
    || !isOrdinaryRecord(
      value.info,
    )
    || !Array.isArray(
      value.info.models,
    )
  ) {
    return false;
  }

  return (
    value.info.backend === "null"
    && value.info.models.length === 0
  );
}


/**
 * Model-facing alias.
 */
export const isNullModel =
  isNullLLMAdapter;


/**
 * Return whether adapter information has canonical null-model capability
 * shape.
 *
 * Custom adapter identity is permitted. The defining runtime properties
 * are:
 *
 *   backend === "null"
 *   models.length === 0
 */
export function isNullLLMAdapterInfo(
  value:
    unknown,
): value is LLMAdapterInfo {
  return (
    isOrdinaryRecord(
      value,
    )
    && typeof value.id === "string"
    && value.id.trim().length > 0
    && typeof value.name === "string"
    && value.name.trim().length > 0
    && typeof value.version === "string"
    && isSemanticVersion(
      value.version,
    )
    && value.backend === "null"
    && Array.isArray(
      value.models,
    )
    && value.models.length === 0
  );
}


/**
 * Return whether a generation result is the normal rejection produced
 * by the null adapter.
 *
 * This helper intentionally recognizes only the canonical no-model
 * rejection reasons.
 */
export function isNullLLMRejection(
  result:
    LLMGenerationResult,
): boolean {
  return (
    result.outcome === "rejected"
    && (
      result.reason
      === NULL_LLM_UNAVAILABLE_REASON
      || result.reason
      === NULL_LLM_MODEL_NOT_FOUND_REASON
    )
  );
}


/**
 * Model-facing alias.
 */
export const isNullModelRejection =
  isNullLLMRejection;


/**
 * Null-model invariant failure vocabulary.
 *
 * Model unavailability is an ordinary rejected generation outcome and
 * does not use this error vocabulary.
 */
export type NullLLMInvariantErrorCode =
  | "INVALID_NULL_LLM_OPTIONS"
  | "INVALID_NULL_LLM_ID"
  | "INVALID_NULL_LLM_NAME"
  | "INVALID_NULL_LLM_VERSION"
  | "INVALID_NULL_LLM_RUNTIME"
  | "NULL_LLM_GENERATION_REACHED";


export interface NullLLMInvariantErrorOptions {
  readonly code:
    NullLLMInvariantErrorCode;

  readonly message:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical invariant failure for the null implementation.
 */
export class NullLLMInvariantError
  extends Error {

  readonly code:
    NullLLMInvariantErrorCode;

  override readonly cause?:
    unknown;

  constructor(
    options:
      NullLLMInvariantErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "NullLLMInvariantError";

    this.code =
      options.code;

    if (
      options.cause !== undefined
    ) {
      this.cause =
        options.cause;
    }
  }
}


/**
 * Validate construction options.
 */
function validateOptions(
  options:
    CreateNullLLMAdapterOptions,
): void {
  if (
    !isOrdinaryRecord(
      options,
    )
  ) {
    throw nullLLMError(
      "INVALID_NULL_LLM_OPTIONS",
      "Null LLM options must be an ordinary object.",
    );
  }

  if (
    options.id !== undefined
  ) {
    validateRequiredString(
      options.id,
      "INVALID_NULL_LLM_ID",
      "Null LLM adapter ID cannot be empty.",
    );
  }

  if (
    options.name !== undefined
  ) {
    validateRequiredString(
      options.name,
      "INVALID_NULL_LLM_NAME",
      "Null LLM adapter name cannot be empty.",
    );
  }

  if (
    options.version !== undefined
  ) {
    if (
      typeof options.version
      !== "string"
      || !isSemanticVersion(
        options.version,
      )
    ) {
      throw nullLLMError(
        "INVALID_NULL_LLM_VERSION",
        "Null LLM adapter version must use semantic version structure.",
      );
    }
  }

  if (
    options.runtime !== undefined
  ) {
    validateRuntime(
      options.runtime,
    );
  }
}


/**
 * Validate runtime injection.
 */
function validateRuntime(
  runtime:
    Partial<
      LLMAdapterRuntime
    >,
): void {
  if (
    !isOrdinaryRecord(
      runtime,
    )
  ) {
    throw nullLLMError(
      "INVALID_NULL_LLM_RUNTIME",
      "Null LLM runtime must be an ordinary object.",
    );
  }

  if (
    runtime.now !== undefined
    && typeof runtime.now
      !== "function"
  ) {
    throw nullLLMError(
      "INVALID_NULL_LLM_RUNTIME",
      "Null LLM runtime now must be a function.",
    );
  }

  if (
    runtime.createId !== undefined
    && typeof runtime.createId
      !== "function"
  ) {
    throw nullLLMError(
      "INVALID_NULL_LLM_RUNTIME",
      "Null LLM runtime createId must be a function.",
    );
  }
}


/**
 * Validate one optional required string.
 */
function validateRequiredString(
  value:
    unknown,

  code:
    NullLLMInvariantErrorCode,

  message:
    string,
): asserts value is string {
  if (
    typeof value !== "string"
    || value.trim().length === 0
  ) {
    throw nullLLMError(
      code,
      message,
    );
  }
}


/**
 * Semantic-version structural check.
 *
 * This mirrors the adapter's public adapter-info constraint so custom
 * NullModel versions cannot pass local construction and fail only when
 * createLLMAdapter() validates the resulting info.
 */
function isSemanticVersion(
  value:
    string,
): boolean {
  return /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(
    value,
  );
}


/**
 * Construct bounded null-model invariant failure.
 */
function nullLLMError(
  code:
    NullLLMInvariantErrorCode,

  message:
    string,
): NullLLMInvariantError {
  return new NullLLMInvariantError({
    code,
    message,
  });
}


/**
 * Ordinary-object guard.
 */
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
