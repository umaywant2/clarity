/**
 * NIMMS / OpenLoop GPU
 * Canonical null GPU adapter.
 *
 * NullGPU provides an explicit, deterministic representation of an
 * environment in which GPU execution is unavailable.
 *
 * It preserves:
 *
 *   - the complete GPUAdapter contract;
 *   - explicit adapter identity;
 *   - an empty device inventory;
 *   - normal rejected execution results;
 *   - injectable time and identity generation;
 *   - compatibility with consumers that require a GPUAdapter.
 *
 * It does NOT:
 *
 *   - emulate a GPU;
 *   - execute workloads on the CPU;
 *   - silently fall back to another backend;
 *   - report fabricated devices;
 *   - report fabricated capabilities;
 *   - defer a known absence as uncertainty;
 *   - throw merely because acceleration is unavailable;
 *   - claim that a rejected workload is invalid;
 *
 * Core invariants:
 *
 *   null adapter        != missing adapter
 *   no GPU device       != unknown GPU device
 *   unavailable GPU     != invalid workload
 *   rejected execution != runtime failure
 *   explicit absence   != unresolved capability
 *   CPU fallback       != null GPU behavior
 */

import type {
  GPUAdapter,
  GPUAdapterId,
  GPUAdapterInfo,
  GPUAdapterRuntime,
  GPUExecutionRequest,
  GPUExecutionResult,
} from "./adapter";

import {
  createGPUAdapter,
} from "./adapter";


/**
 * Canonical null-adapter identity.
 */
export const NULL_GPU_ADAPTER_ID =
  "openloop-null-gpu" as const;


/**
 * Canonical null-adapter name.
 */
export const NULL_GPU_ADAPTER_NAME =
  "OpenLoop Null GPU" as const;


/**
 * Canonical null-adapter version.
 *
 * This versions the null implementation contract rather than any
 * hardware driver or runtime.
 */
export const NULL_GPU_ADAPTER_VERSION =
  "1.0.0" as const;


/**
 * Stable reason emitted when the null adapter rejects execution without
 * an explicitly requested device.
 *
 * The canonical GPU adapter produces this reason because an empty device
 * inventory contains no compatible execution target.
 */
export const NULL_GPU_UNAVAILABLE_REASON =
  "no-compatible-gpu-device" as const;


/**
 * Stable reason emitted when a caller explicitly requests a device from
 * the null adapter.
 */
export const NULL_GPU_DEVICE_NOT_FOUND_REASON =
  "requested-gpu-device-not-found" as const;


/**
 * Canonical immutable null-adapter information.
 *
 * An empty device list is deliberate:
 *
 *   - no device exists;
 *   - no capability is fabricated;
 *   - no unknown device is introduced;
 *   - capability selection fails explicitly.
 */
export const NULL_GPU_ADAPTER_INFO:
  GPUAdapterInfo =
  Object.freeze({
    id:
      NULL_GPU_ADAPTER_ID,

    name:
      NULL_GPU_ADAPTER_NAME,

    version:
      NULL_GPU_ADAPTER_VERSION,

    backend:
      "external",

    devices:
      Object.freeze([]),
  });


/**
 * Null-adapter construction options.
 */
export interface CreateNullGPUAdapterOptions {
  /**
   * Optional stable adapter identity.
   *
   * This is useful when several independently attributed null adapters
   * are present in one process or test suite.
   */
  readonly id?:
    GPUAdapterId;

  readonly name?:
    string;

  readonly version?:
    string;

  /**
   * Runtime injection is forwarded to the canonical GPU adapter.
   *
   * This makes rejection IDs and timestamps deterministic in tests.
   */
  readonly runtime?:
    Partial<
      GPUAdapterRuntime
    >;
}


/**
 * Canonical null GPU adapter.
 *
 * The marker makes null-adapter intent inspectable without changing the
 * base GPUAdapter contract.
 */
export interface NullGPUAdapter
  extends GPUAdapter<
    never
  > {

  readonly isNullGPU:
    true;
}


/**
 * Create one canonical null GPU adapter.
 *
 * The implementation delegates request validation, workload validation,
 * device selection, stopped-result construction, time handling, and ID
 * creation to createGPUAdapter().
 *
 * Because the adapter has no devices:
 *
 *   request without deviceId
 *       -> rejected / no-compatible-gpu-device
 *
 *   request with deviceId
 *       -> rejected / requested-gpu-device-not-found
 *
 * The backend execute function is therefore unreachable through the
 * canonical adapter.
 */
export function createNullGPUAdapter(
  options:
    CreateNullGPUAdapterOptions = {},
): NullGPUAdapter {
  validateOptions(
    options,
  );

  const info:
    GPUAdapterInfo =
    Object.freeze({
      id:
        options.id
        ?? NULL_GPU_ADAPTER_ID,

      name:
        options.name
        ?? NULL_GPU_ADAPTER_NAME,

      version:
        options.version
        ?? NULL_GPU_ADAPTER_VERSION,

      backend:
        "external",

      devices:
        Object.freeze([]),
    });

  const adapter =
    createGPUAdapter<
      never
    >({
      implementation: {
        info,

        refresh():
          GPUAdapterInfo {
          return info;
        },

        execute(
          _request:
            GPUExecutionRequest,
        ): GPUExecutionResult<
          never
        > {
          /*
           * This function is structurally required by
           * GPUAdapterImplementation, but it is unreachable because the
           * canonical adapter cannot select a device from an empty
           * inventory.
           *
           * Throwing here protects the invariant if adapter selection is
           * ever changed in a way that incorrectly invokes a backend
           * without a device.
           */
          throw new NullGPUInvariantError({
            code:
              "NULL_GPU_EXECUTION_REACHED",

            message:
              "Null GPU backend execution is unreachable.",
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

    isNullGPU:
      true,

    refresh():
      ReturnType<
        typeof adapter.refresh
      > {
      return adapter.refresh();
    },

    execute(
      request:
        GPUExecutionRequest,
    ):
      ReturnType<
        typeof adapter.execute
      > {
      return adapter.execute(
        request,
      );
    },
  });
}


/**
 * Return whether an adapter is explicitly a NullGPUAdapter.
 *
 * This checks the null marker and the structural absence of devices. It
 * does not classify every empty adapter as canonical NullGPU.
 */
export function isNullGPUAdapter(
  value:
    unknown,
): value is NullGPUAdapter {
  if (
    !isOrdinaryRecord(
      value,
    )
    || value.isNullGPU !== true
    || typeof value.refresh
      !== "function"
    || typeof value.execute
      !== "function"
    || !isOrdinaryRecord(
      value.info,
    )
    || !Array.isArray(
      value.info.devices,
    )
  ) {
    return false;
  }

  return (
    value.info.backend
      === "external"
    && value.info.devices.length
      === 0
  );
}


/**
 * Return whether a result is the normal rejection produced by a null
 * adapter.
 */
export function isNullGPURejection(
  result:
    GPUExecutionResult,
): boolean {
  return (
    result.outcome === "rejected"
    && (
      result.reason
        === NULL_GPU_UNAVAILABLE_REASON
      || result.reason
        === NULL_GPU_DEVICE_NOT_FOUND_REASON
    )
  );
}


/**
 * Return whether adapter information represents the canonical null
 * capability shape.
 *
 * A custom identity is permitted. The defining capability properties are
 * an external backend and an empty device inventory.
 */
export function isNullGPUAdapterInfo(
  value:
    unknown,
): value is GPUAdapterInfo {
  return (
    isOrdinaryRecord(
      value,
    )
    && typeof value.id === "string"
    && value.id.trim().length > 0
    && typeof value.name === "string"
    && value.name.trim().length > 0
    && typeof value.version === "string"
    && value.version.trim().length > 0
    && value.backend === "external"
    && Array.isArray(
      value.devices,
    )
    && value.devices.length === 0
  );
}


/**
 * Null-adapter invariant failure vocabulary.
 *
 * GPU unavailability is not an error and does not use this vocabulary.
 * These errors describe malformed null-adapter construction or an
 * impossible internal execution path.
 */
export type NullGPUInvariantErrorCode =
  | "INVALID_NULL_GPU_OPTIONS"
  | "INVALID_NULL_GPU_ID"
  | "INVALID_NULL_GPU_NAME"
  | "INVALID_NULL_GPU_VERSION"
  | "INVALID_NULL_GPU_RUNTIME"
  | "NULL_GPU_EXECUTION_REACHED";


export interface NullGPUInvariantErrorOptions {
  readonly code:
    NullGPUInvariantErrorCode;

  readonly message:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical invariant failure for the null implementation.
 */
export class NullGPUInvariantError
  extends Error {

  readonly code:
    NullGPUInvariantErrorCode;

  override readonly cause?:
    unknown;

  constructor(
    options:
      NullGPUInvariantErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "NullGPUInvariantError";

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
    CreateNullGPUAdapterOptions,
): void {
  if (
    !isOrdinaryRecord(
      options,
    )
  ) {
    throw nullGPUError(
      "INVALID_NULL_GPU_OPTIONS",
      "Null GPU options must be an ordinary object.",
    );
  }

  if (
    options.id !== undefined
  ) {
    validateRequiredString(
      options.id,
      "INVALID_NULL_GPU_ID",
      "Null GPU adapter ID cannot be empty.",
    );
  }

  if (
    options.name !== undefined
  ) {
    validateRequiredString(
      options.name,
      "INVALID_NULL_GPU_NAME",
      "Null GPU adapter name cannot be empty.",
    );
  }

  if (
    options.version !== undefined
  ) {
    validateRequiredString(
      options.version,
      "INVALID_NULL_GPU_VERSION",
      "Null GPU adapter version cannot be empty.",
    );
  }

  if (
    options.runtime !== undefined
  ) {
    if (
      !isOrdinaryRecord(
        options.runtime,
      )
    ) {
      throw nullGPUError(
        "INVALID_NULL_GPU_RUNTIME",
        "Null GPU runtime must be an ordinary object.",
      );
    }

    if (
      options.runtime.now
      !== undefined
      && typeof options.runtime.now
      !== "function"
    ) {
      throw nullGPUError(
        "INVALID_NULL_GPU_RUNTIME",
        "Null GPU runtime now must be a function.",
      );
    }

    if (
      options.runtime.createId
      !== undefined
      && typeof options.runtime
        .createId
      !== "function"
    ) {
      throw nullGPUError(
        "INVALID_NULL_GPU_RUNTIME",
        "Null GPU runtime createId must be a function.",
      );
    }
  }
}


/**
 * Validate one optional required string.
 */
function validateRequiredString(
  value:
    unknown,

  code:
    NullGPUInvariantErrorCode,

  message:
    string,
): asserts value is string {
  if (
    typeof value !== "string"
    || value.trim().length === 0
  ) {
    throw nullGPUError(
      code,
      message,
    );
  }
}


/**
 * Construct bounded null-adapter invariant failure.
 */
function nullGPUError(
  code:
    NullGPUInvariantErrorCode,

  message:
    string,
): NullGPUInvariantError {
  return new NullGPUInvariantError({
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
