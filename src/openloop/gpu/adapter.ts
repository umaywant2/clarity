/**
 * NIMMS / OpenLoop GPU
 * Canonical GPU adapter boundary.
 *
 * A GPUAdapter exposes accelerator capability and execution through a
 * vendor-neutral OpenLoop contract.
 *
 * It preserves:
 *
 *   - stable adapter and device identity;
 *   - backend and device capabilities;
 *   - explicit workload requirements;
 *   - bounded resource requests;
 *   - execution provenance;
 *   - evidence, unknowns, and conflicts;
 *   - deterministic rejection/defer semantics.
 *
 * It does NOT:
 *
 *   - choose whether GPU execution is semantically appropriate;
 *   - compile arbitrary source code;
 *   - invent unsupported capabilities;
 *   - silently fall back to another backend;
 *   - evaluate IAM or OpenRisk;
 *   - establish numerical correctness;
 *   - establish deterministic output;
 *   - persist application state;
 *   - interpret computation results.
 *
 * Core invariants:
 *
 *   GPU available       != GPU appropriate
 *   capability declared != capability verified
 *   workload accepted   != workload correct
 *   execution completed != result correct
 *   deterministic flag != determinism proven
 *   precision supported != precision sufficient
 *   memory available    != allocation guaranteed
 *   rejected            != runtime failure
 *   deferred            != rejected
 */


/**
 * Stable adapter identity.
 */
export type GPUAdapterId =
  string;


/**
 * Stable device identity.
 */
export type GPUDeviceId =
  string;


/**
 * Stable GPU execution identity.
 */
export type GPUExecutionId =
  string;


/**
 * Accelerator backends.
 *
 * The canonical boundary remains implementation-neutral.
 */
export const GPU_BACKENDS =
  Object.freeze([
    "webgpu",
    "cuda",
    "rocm",
    "metal",
    "vulkan",
    "opencl",
    "directml",
    "cpu",
    "external",
    "unknown",
  ] as const);


export type GPUBackend =
  typeof GPU_BACKENDS[number];


/**
 * Device classes.
 */
export const GPU_DEVICE_KINDS =
  Object.freeze([
    "integrated-gpu",
    "discrete-gpu",
    "accelerator",
    "virtual",
    "cpu",
    "external",
    "unknown",
  ] as const);


export type GPUDeviceKind =
  typeof GPU_DEVICE_KINDS[number];


/**
 * Numeric data types admitted by the universal adapter.
 */
export const GPU_DATA_TYPES =
  Object.freeze([
    "float16",
    "float32",
    "float64",
    "int8",
    "int16",
    "int32",
    "int64",
    "uint8",
    "uint16",
    "uint32",
    "uint64",
    "boolean",
    "unknown",
  ] as const);


export type GPUDataType =
  typeof GPU_DATA_TYPES[number];


/**
 * Generic workload classes.
 *
 * These categories describe computational structure rather than
 * application semantics.
 */
export const GPU_WORKLOAD_KINDS =
  Object.freeze([
    "elementwise",
    "reduction",
    "matrix",
    "tensor",
    "transform",
    "simulation",
    "inference",
    "custom",
    "external",
    "unknown",
  ] as const);


export type GPUWorkloadKind =
  typeof GPU_WORKLOAD_KINDS[number];


/**
 * Adapter execution outcomes.
 */
export const GPU_EXECUTION_OUTCOMES =
  Object.freeze([
    "completed",
    "rejected",
    "deferred",
  ] as const);


export type GPUExecutionOutcome =
  typeof GPU_EXECUTION_OUTCOMES[number];


/**
 * Device lifecycle.
 */
export const GPU_DEVICE_STATUSES =
  Object.freeze([
    "available",
    "busy",
    "unavailable",
    "degraded",
    "unknown",
  ] as const);


export type GPUDeviceStatus =
  typeof GPU_DEVICE_STATUSES[number];


/**
 * Device-memory description.
 *
 * `totalBytes` and `availableBytes` are observations, not allocation
 * promises.
 */
export interface GPUDeviceMemory {
  readonly totalBytes?:
    number;

  readonly availableBytes?:
    number;

  readonly shared:
    boolean;
}


/**
 * GPU device capabilities.
 */
export interface GPUDeviceCapabilities {
  readonly supportedDataTypes:
    readonly GPUDataType[];

  readonly maximumBufferBytes?:
    number;

  readonly maximumWorkgroupSize?:
    number;

  readonly maximumWorkgroups?:
    number;

  readonly supportsCompute:
    boolean;

  readonly supportsAsyncExecution:
    boolean;

  readonly supportsTimestamps:
    boolean;

  readonly features:
    readonly string[];

  readonly limitations:
    readonly string[];
}


/**
 * Canonical GPU-device description.
 */
export interface GPUDevice {
  readonly id:
    GPUDeviceId;

  readonly name:
    string;

  readonly kind:
    GPUDeviceKind;

  readonly backend:
    GPUBackend;

  readonly status:
    GPUDeviceStatus;

  readonly vendor?:
    string;

  readonly architecture?:
    string;

  readonly driverVersion?:
    string;

  readonly runtimeVersion?:
    string;

  readonly memory:
    GPUDeviceMemory;

  readonly capabilities:
    GPUDeviceCapabilities;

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
export interface GPUAdapterInfo {
  readonly id:
    GPUAdapterId;

  readonly name:
    string;

  readonly version:
    string;

  readonly backend:
    GPUBackend;

  readonly devices:
    readonly GPUDevice[];
}


/**
 * One logical input/output buffer.
 *
 * The adapter boundary describes buffers without requiring a particular
 * host representation.
 */
export interface GPUBufferDescriptor {
  readonly id:
    string;

  readonly dataType:
    GPUDataType;

  readonly elementCount:
    number;

  readonly byteLength:
    number;

  readonly usage:
    readonly (
      | "input"
      | "output"
      | "read"
      | "write"
      | "storage"
      | "uniform"
    )[];
}


/**
 * Resource requirements for one workload.
 */
export interface GPUResourceRequirements {
  readonly minimumMemoryBytes?:
    number;

  readonly maximumMemoryBytes?:
    number;

  readonly requiredDataTypes:
    readonly GPUDataType[];

  readonly requiredFeatures:
    readonly string[];

  readonly preferredDeviceIds:
    readonly GPUDeviceId[];
}


/**
 * Declarative GPU work description.
 *
 * `program` is an opaque adapter-specific identifier/reference. This
 * canonical boundary does not interpret, compile, or execute arbitrary
 * source text itself.
 */
export interface GPUWorkload {
  readonly id:
    string;

  readonly kind:
    GPUWorkloadKind;

  /**
   * Required when kind is custom.
   */
  readonly name?:
    string;

  readonly program:
    string;

  readonly inputs:
    readonly GPUBufferDescriptor[];

  readonly outputs:
    readonly GPUBufferDescriptor[];

  readonly requirements:
    GPUResourceRequirements;

  /**
   * Caller declaration that deterministic execution is required.
   *
   * The adapter must reject or defer if it cannot satisfy this
   * requirement. The flag is not proof that hardware execution is
   * actually deterministic.
   */
  readonly requiresDeterminism:
    boolean;
}


/**
 * Execution request.
 */
export interface GPUExecutionRequest {
  readonly id:
    string;

  readonly workload:
    GPUWorkload;

  readonly deviceId?:
    GPUDeviceId;

  readonly contextId?:
    string;

  readonly operationId?:
    string;

  readonly requestedAt:
    string;
}


/**
 * Execution metric.
 *
 * Metrics are observations reported by the adapter.
 */
export interface GPUExecutionMetrics {
  readonly queueDurationMs?:
    number;

  readonly executionDurationMs?:
    number;

  readonly totalDurationMs?:
    number;

  readonly allocatedBytes?:
    number;
}


/**
 * Common successful GPU execution structure.
 *
 * TOutput is backend/application owned.
 */
export interface GPUExecutionCompleted<
  TOutput = unknown,
> {
  readonly id:
    GPUExecutionId;

  readonly outcome:
    "completed";

  readonly requestId:
    string;

  readonly workloadId:
    string;

  readonly adapterId:
    GPUAdapterId;

  readonly deviceId:
    GPUDeviceId;

  readonly output:
    TOutput;

  readonly metrics:
    GPUExecutionMetrics;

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
 * Normal stopped execution.
 */
export interface GPUExecutionStopped {
  readonly id:
    GPUExecutionId;

  readonly outcome:
    "rejected"
    | "deferred";

  readonly requestId:
    string;

  readonly workloadId:
    string;

  readonly adapterId:
    GPUAdapterId;

  readonly deviceId?:
    GPUDeviceId;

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
 * Canonical execution result.
 */
export type GPUExecutionResult<
  TOutput = unknown,
> =
  | GPUExecutionCompleted<
      TOutput
    >
  | GPUExecutionStopped;


/**
 * Adapter boundary implemented by WebGPU/CUDA/etc. providers.
 */
export interface GPUAdapter<
  TOutput = unknown,
> {
  readonly info:
    GPUAdapterInfo;

  refresh():
    | GPUAdapterInfo
    | Promise<
        GPUAdapterInfo
      >;

  execute(
    request:
      GPUExecutionRequest,
  ):
    | GPUExecutionResult<
        TOutput
      >
    | Promise<
        GPUExecutionResult<
          TOutput
        >
      >;
}


/**
 * Adapter implementation supplied by a concrete backend.
 */
export interface GPUAdapterImplementation<
  TOutput,
> {
  readonly info:
    GPUAdapterInfo;

  refresh?():
    | GPUAdapterInfo
    | Promise<
        GPUAdapterInfo
      >;

  execute(
    request:
      GPUExecutionRequest,

    device:
      GPUDevice,
  ):
    | GPUExecutionResult<
        TOutput
      >
    | Promise<
        GPUExecutionResult<
          TOutput
        >
      >;
}


/**
 * Runtime boundary for deterministic tests.
 */
export interface GPUAdapterRuntime {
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
export interface CreateGPUAdapterOptions<
  TOutput,
> {
  readonly implementation:
    GPUAdapterImplementation<
      TOutput
    >;

  readonly runtime?:
    Partial<
      GPUAdapterRuntime
    >;
}


/**
 * Create one canonical guarded GPU adapter.
 *
 * The wrapper:
 *
 *   - validates backend capability declarations;
 *   - selects only explicitly capable devices;
 *   - rejects impossible requirements;
 *   - preserves provider results;
 *   - converts unexpected provider failures into GPUAdapterError.
 *
 * It never silently falls back to a different backend.
 */
export function createGPUAdapter<
  TOutput = unknown,
>(
  options:
    CreateGPUAdapterOptions<
      TOutput
    >,
): GPUAdapter<
  TOutput
> {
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
        GPUAdapterInfo
      > {
      if (
        options.implementation
          .refresh
        === undefined
      ) {
        return info;
      }

      const refreshed =
        await options.implementation
          .refresh();

      assertGPUAdapterInfo(
        refreshed,
      );

      if (
        refreshed.id !== info.id
      ) {
        throw adapterError(
          "GPU_ADAPTER_ID_CHANGED",
          "GPU adapter refresh cannot change adapter identity.",
        );
      }

      info =
        freezeAdapterInfo(
          refreshed,
        );

      return info;
    },

    async execute(
      request:
        GPUExecutionRequest,
    ): Promise<
      GPUExecutionResult<
        TOutput
      >
    > {
      validateExecutionRequest(
        request,
      );

      const selected =
        selectDevice(
          info,
          request,
        );

      if (
        selected.status === "deferred"
      ) {
        return stoppedResult({
          runtime,
          info,

          request,

          outcome:
            "deferred",

          reason:
            selected.reason,

          unknowns:
            selected.unknowns,

          conflicts:
            selected.conflicts,
        });
      }

      if (
        selected.status === "rejected"
      ) {
        return stoppedResult({
          runtime,
          info,

          request,

          outcome:
            "rejected",

          reason:
            selected.reason,

          unknowns:
            [],

          conflicts:
            [],
        });
      }

      const capability =
        validateWorkloadAgainstDevice(
          request.workload,
          selected.device,
        );

      if (
        capability.status
        !== "supported"
      ) {
        return stoppedResult({
          runtime,
          info,

          request,

          device:
            selected.device,

          outcome:
            capability.status
            === "unknown"
              ? "deferred"
              : "rejected",

          reason:
            capability.reason,

          unknowns:
            capability.status
            === "unknown"
              ? [
                  capability.reason,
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
            .execute(
              request,
              selected.device,
            );

        validateExecutionResult(
          result,
        );

        if (
          result.requestId
          !== request.id
        ) {
          throw adapterError(
            "GPU_EXECUTION_REQUEST_MISMATCH",
            "GPU execution result belongs to another request.",
          );
        }

        if (
          result.workloadId
          !== request.workload.id
        ) {
          throw adapterError(
            "GPU_EXECUTION_WORKLOAD_MISMATCH",
            "GPU execution result belongs to another workload.",
          );
        }

        if (
          result.adapterId
          !== info.id
        ) {
          throw adapterError(
            "GPU_EXECUTION_ADAPTER_MISMATCH",
            "GPU execution result belongs to another adapter.",
          );
        }

        if (
          result.deviceId !== undefined
          && result.deviceId
          !== selected.device.id
        ) {
          throw adapterError(
            "GPU_EXECUTION_DEVICE_MISMATCH",
            "GPU execution result belongs to another device.",
          );
        }

        return deepFreeze(
          result,
        );
      } catch (
        error:
          unknown
      ) {
        if (
          error instanceof
          GPUAdapterError
        ) {
          throw error;
        }

        throw new GPUAdapterError({
          code:
            "GPU_PROVIDER_FAILED",

          message:
            "GPU adapter implementation failed unexpectedly.",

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
export function assertGPUAdapterInfo(
  value:
    unknown,
): asserts value is GPUAdapterInfo {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw adapterError(
      "INVALID_GPU_ADAPTER_INFO",
      "GPU adapter info must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "gpuAdapter.id",
  );

  validateRequiredString(
    value.name,
    "gpuAdapter.name",
  );

  validateRequiredString(
    value.version,
    "gpuAdapter.version",
  );

  if (
    !isGPUBackend(
      value.backend,
    )
  ) {
    throw adapterError(
      "INVALID_GPU_BACKEND",
      "GPU adapter has an unsupported backend.",
    );
  }

  if (
    !Array.isArray(
      value.devices,
    )
  ) {
    throw adapterError(
      "INVALID_GPU_DEVICES",
      "GPU adapter devices must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const device
    of value.devices
  ) {
    assertGPUDevice(
      device,
    );

    if (
      device.backend !== value.backend
    ) {
      throw adapterError(
        "GPU_DEVICE_BACKEND_MISMATCH",
        "GPU device backend does not match its adapter.",
      );
    }

    ids.push(
      device.id,
    );
  }

  assertUniqueStrings(
    ids,
    "gpuAdapter.devices",
  );
}


/**
 * Validate one device declaration.
 */
export function assertGPUDevice(
  value:
    unknown,
): asserts value is GPUDevice {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw adapterError(
      "INVALID_GPU_DEVICE",
      "GPU device must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "gpuDevice.id",
  );

  validateRequiredString(
    value.name,
    "gpuDevice.name",
  );

  if (
    !isGPUDeviceKind(
      value.kind,
    )
  ) {
    throw adapterError(
      "INVALID_GPU_DEVICE_KIND",
      "GPU device has an unsupported kind.",
    );
  }

  if (
    !isGPUBackend(
      value.backend,
    )
  ) {
    throw adapterError(
      "INVALID_GPU_BACKEND",
      "GPU device has an unsupported backend.",
    );
  }

  if (
    !isGPUDeviceStatus(
      value.status,
    )
  ) {
    throw adapterError(
      "INVALID_GPU_DEVICE_STATUS",
      "GPU device has an unsupported status.",
    );
  }

  for (
    const item
    of [
      value.vendor,
      value.architecture,
      value.driverVersion,
      value.runtimeVersion,
    ]
  ) {
    if (
      item !== undefined
    ) {
      validateRequiredString(
        item,
        "gpuDevice metadata",
      );
    }
  }

  validateMemory(
    value.memory,
  );

  validateCapabilities(
    value.capabilities,
  );

  validateStringCollection(
    value.evidenceIds,
    "gpuDevice.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "gpuDevice.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "gpuDevice.conflicts",
  );

  if (
    (
      value.kind === "unknown"
      || value.backend === "unknown"
      || value.status === "unknown"
    )
    && value.unknowns.length === 0
  ) {
    throw adapterError(
      "UNKNOWN_GPU_DEVICE_WITHOUT_UNKNOWN",
      "Unknown GPU device structure requires an explicit unknown.",
    );
  }
}


/**
 * Runtime vocabulary guards.
 */
export function isGPUBackend(
  value:
    unknown,
): value is GPUBackend {
  return includesString(
    GPU_BACKENDS,
    value,
  );
}


export function isGPUDeviceKind(
  value:
    unknown,
): value is GPUDeviceKind {
  return includesString(
    GPU_DEVICE_KINDS,
    value,
  );
}


export function isGPUDataType(
  value:
    unknown,
): value is GPUDataType {
  return includesString(
    GPU_DATA_TYPES,
    value,
  );
}


export function isGPUWorkloadKind(
  value:
    unknown,
): value is GPUWorkloadKind {
  return includesString(
    GPU_WORKLOAD_KINDS,
    value,
  );
}


export function isGPUExecutionOutcome(
  value:
    unknown,
): value is GPUExecutionOutcome {
  return includesString(
    GPU_EXECUTION_OUTCOMES,
    value,
  );
}


export function isGPUDeviceStatus(
  value:
    unknown,
): value is GPUDeviceStatus {
  return includesString(
    GPU_DEVICE_STATUSES,
    value,
  );
}


/**
 * Result helpers.
 */
export function isGPUExecutionCompleted<
  TOutput,
>(
  result:
    GPUExecutionResult<
      TOutput
    >,
): result is GPUExecutionCompleted<
  TOutput
> {
  return result.outcome === "completed";
}


export function isGPUExecutionRejected(
  result:
    GPUExecutionResult,
): boolean {
  return result.outcome === "rejected";
}


export function isGPUExecutionDeferred(
  result:
    GPUExecutionResult,
): boolean {
  return result.outcome === "deferred";
}


/**
 * Return whether device metadata retains unresolved structure.
 */
export function hasUnresolvedGPUDevice(
  device:
    GPUDevice,
): boolean {
  assertGPUDevice(
    device,
  );

  return (
    device.kind === "unknown"
    || device.backend === "unknown"
    || device.status === "unknown"
    || device.capabilities
      .supportedDataTypes
      .includes(
        "unknown",
      )
    || device.unknowns.length > 0
    || device.conflicts.length > 0
  );
}


/**
 * Validate workload against one declared device.
 *
 * This evaluates declared capability only. It does not reserve memory or
 * prove execution will succeed.
 */
export function validateWorkloadAgainstDevice(
  workload:
    GPUWorkload,

  device:
    GPUDevice,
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
  validateWorkload(
    workload,
  );

  assertGPUDevice(
    device,
  );

  if (
    hasUnresolvedGPUDevice(
      device,
    )
  ) {
    return Object.freeze({
      status:
        "unknown",

      reason:
        "gpu-device-capability-unresolved",
    });
  }

  if (
    device.status !== "available"
    && device.status !== "busy"
  ) {
    return Object.freeze({
      status:
        "unsupported",

      reason:
        "gpu-device-unavailable",
    });
  }

  if (
    !device.capabilities
      .supportsCompute
  ) {
    return Object.freeze({
      status:
        "unsupported",

      reason:
        "gpu-device-compute-not-supported",
    });
  }

  const missingTypes =
    workload.requirements
      .requiredDataTypes
      .filter(
        dataType =>
          !device.capabilities
            .supportedDataTypes
            .includes(
              dataType,
            ),
      );

  if (
    missingTypes.length > 0
  ) {
    return Object.freeze({
      status:
        "unsupported",

      reason:
        `gpu-data-type-not-supported:${missingTypes.join(
          ",",
        )}`,
    });
  }

  const features =
    new Set(
      device.capabilities
        .features,
    );

  const missingFeatures =
    workload.requirements
      .requiredFeatures
      .filter(
        feature =>
          !features.has(
            feature,
          ),
      );

  if (
    missingFeatures.length > 0
  ) {
    return Object.freeze({
      status:
        "unsupported",

      reason:
        `gpu-feature-not-supported:${missingFeatures.join(
          ",",
        )}`,
    });
  }

  if (
    workload.requirements
      .minimumMemoryBytes
    !== undefined
    && device.memory
      .availableBytes
    !== undefined
    && device.memory.availableBytes
    < workload.requirements
      .minimumMemoryBytes
  ) {
    return Object.freeze({
      status:
        "unsupported",

      reason:
        "gpu-insufficient-declared-memory",
    });
  }

  if (
    workload.requirements
      .minimumMemoryBytes
    !== undefined
    && device.memory
      .availableBytes
    === undefined
  ) {
    return Object.freeze({
      status:
        "unknown",

      reason:
        "gpu-available-memory-unknown",
    });
  }

  if (
    workload.requirements
      .maximumMemoryBytes
    !== undefined
  ) {
    const requestedBytes =
      [
        ...workload.inputs,
        ...workload.outputs,
      ].reduce(
        (
          total,
          buffer,
        ) =>
          total
          + buffer.byteLength,
        0,
      );

    if (
      requestedBytes
      > workload.requirements
        .maximumMemoryBytes
    ) {
      return Object.freeze({
        status:
          "unsupported",

        reason:
          "gpu-workload-memory-bound-exceeded",
      });
    }
  }

  if (
    device.capabilities
      .maximumBufferBytes
    !== undefined
    && [
      ...workload.inputs,
      ...workload.outputs,
    ].some(
      buffer =>
        buffer.byteLength
        > (
          device.capabilities
            .maximumBufferBytes
          as number
        ),
    )
  ) {
    return Object.freeze({
      status:
        "unsupported",

      reason:
        "gpu-buffer-size-exceeds-device-limit",
    });
  }

  if (
    workload.requiresDeterminism
    && !device.capabilities
      .features
      .includes(
        "deterministic-compute",
      )
  ) {
    return Object.freeze({
      status:
        "unsupported",

      reason:
        "gpu-determinism-not-declared",
    });
  }

  return Object.freeze({
    status:
      "supported",
  });
}


/**
 * Device-selection result.
 */
type GPUDeviceSelection =
  | {
      readonly status:
        "selected";

      readonly device:
        GPUDevice;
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


/**
 * Select a device without silently switching backends.
 */
function selectDevice(
  info:
    GPUAdapterInfo,

  request:
    GPUExecutionRequest,
): GPUDeviceSelection {
  if (
    request.deviceId !== undefined
  ) {
    const requested =
      info.devices.find(
        device =>
          device.id
          === request.deviceId,
      );

    if (
      requested === undefined
    ) {
      return Object.freeze({
        status:
          "rejected",

        reason:
          "requested-gpu-device-not-found",
      });
    }

    if (
      requested.status === "unknown"
      || requested.unknowns.length > 0
      || requested.conflicts.length > 0
    ) {
      return Object.freeze({
        status:
          "deferred",

        reason:
          "requested-gpu-device-unresolved",

        unknowns:
          requested.unknowns,

        conflicts:
          requested.conflicts,
      });
    }

    return Object.freeze({
      status:
        "selected",

      device:
        requested,
    });
  }

  const preferred =
    request.workload
      .requirements
      .preferredDeviceIds;

  const candidates =
    preferred.length > 0
      ? preferred
          .map(
            id =>
              info.devices.find(
                device =>
                  device.id === id,
              ),
          )
          .filter(
            (
              device,
            ): device is GPUDevice =>
              device !== undefined,
          )
      : info.devices;

  let unresolved = false;

  for (
    const device
    of candidates
  ) {
    const support =
      validateWorkloadAgainstDevice(
        request.workload,
        device,
      );

    if (
      support.status === "supported"
      && device.status
      === "available"
    ) {
      return Object.freeze({
        status:
          "selected",

        device,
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
        "gpu-device-selection-unresolved",

      unknowns:
        Object.freeze([
          "One or more candidate GPU capabilities are unresolved.",
        ]),

      conflicts:
        Object.freeze([]),
    });
  }

  return Object.freeze({
    status:
      "rejected",

    reason:
      "no-compatible-gpu-device",
  });
}


/**
 * Validate adapter construction.
 */
function validateOptions(
  options:
    CreateGPUAdapterOptions<
      unknown
    >,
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
      "INVALID_GPU_ADAPTER_OPTIONS",
      "GPU adapter options require an implementation.",
    );
  }

  assertGPUAdapterInfo(
    options.implementation
      .info,
  );

  if (
    typeof options.implementation
      .execute
    !== "function"
  ) {
    throw adapterError(
      "INVALID_GPU_ADAPTER_IMPLEMENTATION",
      "GPU adapter implementation requires execute().",
    );
  }

  if (
    options.implementation
      .refresh
    !== undefined
    && typeof options
      .implementation
      .refresh
    !== "function"
  ) {
    throw adapterError(
      "INVALID_GPU_ADAPTER_IMPLEMENTATION",
      "GPU adapter refresh must be a function.",
    );
  }
}


/**
 * Validate execution request.
 */
function validateExecutionRequest(
  request:
    GPUExecutionRequest,
): void {
  if (
    !isOrdinaryRecord(
      request,
    )
  ) {
    throw adapterError(
      "INVALID_GPU_EXECUTION_REQUEST",
      "GPU execution request must be an ordinary object.",
    );
  }

  validateRequiredString(
    request.id,
    "gpuExecutionRequest.id",
  );

  validateWorkload(
    request.workload,
  );

  if (
    request.deviceId !== undefined
  ) {
    validateRequiredString(
      request.deviceId,
      "gpuExecutionRequest.deviceId",
    );
  }

  if (
    request.contextId !== undefined
  ) {
    validateRequiredString(
      request.contextId,
      "gpuExecutionRequest.contextId",
    );
  }

  if (
    request.operationId !== undefined
  ) {
    validateRequiredString(
      request.operationId,
      "gpuExecutionRequest.operationId",
    );
  }

  validateTimestamp(
    request.requestedAt,
    "gpuExecutionRequest.requestedAt",
  );
}


/**
 * Validate workload.
 */
function validateWorkload(
  workload:
    GPUWorkload,
): void {
  if (
    !isOrdinaryRecord(
      workload,
    )
  ) {
    throw adapterError(
      "INVALID_GPU_WORKLOAD",
      "GPU workload must be an ordinary object.",
    );
  }

  validateRequiredString(
    workload.id,
    "gpuWorkload.id",
  );

  if (
    !isGPUWorkloadKind(
      workload.kind,
    )
  ) {
    throw adapterError(
      "INVALID_GPU_WORKLOAD_KIND",
      "GPU workload has an unsupported kind.",
    );
  }

  if (
    workload.kind === "custom"
  ) {
    validateRequiredString(
      workload.name,
      "gpuWorkload.name",
    );
  } else if (
    workload.name !== undefined
  ) {
    throw adapterError(
      "NAMED_NONCUSTOM_GPU_WORKLOAD",
      "Only custom GPU workloads may declare a custom name.",
    );
  }

  validateRequiredString(
    workload.program,
    "gpuWorkload.program",
  );

  validateBuffers(
    workload.inputs,
    "gpuWorkload.inputs",
  );

  validateBuffers(
    workload.outputs,
    "gpuWorkload.outputs",
  );

  const allIds =
    [
      ...workload.inputs,
      ...workload.outputs,
    ].map(
      buffer =>
        buffer.id,
    );

  assertUniqueStrings(
    allIds,
    "gpuWorkload buffers",
  );

  validateRequirements(
    workload.requirements,
  );

  if (
    typeof workload
      .requiresDeterminism
    !== "boolean"
  ) {
    throw adapterError(
      "INVALID_GPU_WORKLOAD_VALUE",
      "GPU workload requiresDeterminism must be boolean.",
    );
  }
}


/**
 * Validate buffer collection.
 */
function validateBuffers(
  value:
    unknown,

  path:
    string,
): asserts value is readonly GPUBufferDescriptor[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw adapterError(
      "INVALID_GPU_BUFFERS",
      `${path} must be an array.`,
    );
  }

  const ids:
    string[] = [];

  for (
    const buffer
    of value
  ) {
    if (
      !isOrdinaryRecord(
        buffer,
      )
    ) {
      throw adapterError(
        "INVALID_GPU_BUFFER",
        "GPU buffer must be an ordinary object.",
      );
    }

    validateRequiredString(
      buffer.id,
      `${path}.id`,
    );

    if (
      !isGPUDataType(
        buffer.dataType,
      )
      || buffer.dataType
      === "unknown"
    ) {
      throw adapterError(
        "INVALID_GPU_DATA_TYPE",
        "GPU buffer requires a known data type.",
      );
    }

    validatePositiveInteger(
      buffer.elementCount,
      `${path}.elementCount`,
    );

    validatePositiveInteger(
      buffer.byteLength,
      `${path}.byteLength`,
    );

    if (
      !Array.isArray(
        buffer.usage,
      )
      || buffer.usage.length === 0
    ) {
      throw adapterError(
        "INVALID_GPU_BUFFER_USAGE",
        "GPU buffer requires at least one usage.",
      );
    }

    for (
      const usage
      of buffer.usage
    ) {
      if (
        usage !== "input"
        && usage !== "output"
        && usage !== "read"
        && usage !== "write"
        && usage !== "storage"
        && usage !== "uniform"
      ) {
        throw adapterError(
          "INVALID_GPU_BUFFER_USAGE",
          "GPU buffer contains unsupported usage.",
        );
      }
    }

    assertUniqueStrings(
      buffer.usage,
      `${path}.usage`,
    );

    ids.push(
      buffer.id,
    );
  }

  assertUniqueStrings(
    ids,
    path,
  );
}


/**
 * Validate workload resource requirements.
 */
function validateRequirements(
  value:
    unknown,
): asserts value is GPUResourceRequirements {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw adapterError(
      "INVALID_GPU_RESOURCE_REQUIREMENTS",
      "GPU resource requirements must be an ordinary object.",
    );
  }

  if (
    value.minimumMemoryBytes
    !== undefined
  ) {
    validateNonNegativeInteger(
      value.minimumMemoryBytes,
      "gpuRequirements.minimumMemoryBytes",
    );
  }

  if (
    value.maximumMemoryBytes
    !== undefined
  ) {
    validateNonNegativeInteger(
      value.maximumMemoryBytes,
      "gpuRequirements.maximumMemoryBytes",
    );
  }

  if (
    value.minimumMemoryBytes
    !== undefined
    && value.maximumMemoryBytes
    !== undefined
    && value.minimumMemoryBytes
    > value.maximumMemoryBytes
  ) {
    throw adapterError(
      "INVALID_GPU_MEMORY_RANGE",
      "Minimum GPU memory cannot exceed maximum GPU memory.",
    );
  }

  validateDataTypes(
    value.requiredDataTypes,
  );

  validateStringCollection(
    value.requiredFeatures,
    "gpuRequirements.requiredFeatures",
  );

  validateStringCollection(
    value.preferredDeviceIds,
    "gpuRequirements.preferredDeviceIds",
  );
}


/**
 * Validate device memory.
 */
function validateMemory(
  value:
    unknown,
): asserts value is GPUDeviceMemory {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw adapterError(
      "INVALID_GPU_MEMORY",
      "GPU device memory must be an ordinary object.",
    );
  }

  if (
    value.totalBytes !== undefined
  ) {
    validateNonNegativeInteger(
      value.totalBytes,
      "gpuDevice.memory.totalBytes",
    );
  }

  if (
    value.availableBytes
    !== undefined
  ) {
    validateNonNegativeInteger(
      value.availableBytes,
      "gpuDevice.memory.availableBytes",
    );
  }

  if (
    value.totalBytes !== undefined
    && value.availableBytes
    !== undefined
    && value.availableBytes
    > value.totalBytes
  ) {
    throw adapterError(
      "INVALID_GPU_MEMORY",
      "Available GPU memory cannot exceed total memory.",
    );
  }

  if (
    typeof value.shared
    !== "boolean"
  ) {
    throw adapterError(
      "INVALID_GPU_MEMORY",
      "GPU memory shared flag must be boolean.",
    );
  }
}


/**
 * Validate device capabilities.
 */
function validateCapabilities(
  value:
    unknown,
): asserts value is GPUDeviceCapabilities {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw adapterError(
      "INVALID_GPU_CAPABILITIES",
      "GPU capabilities must be an ordinary object.",
    );
  }

  validateDataTypes(
    value.supportedDataTypes,
  );

  if (
    value.maximumBufferBytes
    !== undefined
  ) {
    validatePositiveInteger(
      value.maximumBufferBytes,
      "gpuCapabilities.maximumBufferBytes",
    );
  }

  if (
    value.maximumWorkgroupSize
    !== undefined
  ) {
    validatePositiveInteger(
      value.maximumWorkgroupSize,
      "gpuCapabilities.maximumWorkgroupSize",
    );
  }

  if (
    value.maximumWorkgroups
    !== undefined
  ) {
    validatePositiveInteger(
      value.maximumWorkgroups,
      "gpuCapabilities.maximumWorkgroups",
    );
  }

  for (
    const flag
    of [
      value.supportsCompute,
      value.supportsAsyncExecution,
      value.supportsTimestamps,
    ]
  ) {
    if (
      typeof flag !== "boolean"
    ) {
      throw adapterError(
        "INVALID_GPU_CAPABILITIES",
        "GPU capability flags must be boolean.",
      );
    }
  }

  validateStringCollection(
    value.features,
    "gpuCapabilities.features",
  );

  validateStringCollection(
    value.limitations,
    "gpuCapabilities.limitations",
  );
}


/**
 * Validate execution result.
 */
function validateExecutionResult<
  TOutput,
>(
  value:
    GPUExecutionResult<
      TOutput
    >,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw adapterError(
      "INVALID_GPU_EXECUTION_RESULT",
      "GPU execution result must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "gpuExecutionResult.id",
  );

  if (
    !isGPUExecutionOutcome(
      value.outcome,
    )
  ) {
    throw adapterError(
      "INVALID_GPU_EXECUTION_OUTCOME",
      "GPU execution result has an unsupported outcome.",
    );
  }

  validateRequiredString(
    value.requestId,
    "gpuExecutionResult.requestId",
  );

  validateRequiredString(
    value.workloadId,
    "gpuExecutionResult.workloadId",
  );

  validateRequiredString(
    value.adapterId,
    "gpuExecutionResult.adapterId",
  );

  if (
    value.deviceId !== undefined
  ) {
    validateRequiredString(
      value.deviceId,
      "gpuExecutionResult.deviceId",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "gpuExecutionResult.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "gpuExecutionResult.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "gpuExecutionResult.conflicts",
  );

  validateTimestamp(
    value.completedAt,
    "gpuExecutionResult.completedAt",
  );

  if (
    value.outcome === "completed"
  ) {
    if (
      value.deviceId === undefined
    ) {
      throw adapterError(
        "COMPLETED_GPU_EXECUTION_WITHOUT_DEVICE",
        "Completed GPU execution requires a device.",
      );
    }

    if (
      !Object.prototype
        .hasOwnProperty
        .call(
          value,
          "output",
        )
    ) {
      throw adapterError(
        "COMPLETED_GPU_EXECUTION_WITHOUT_OUTPUT",
        "Completed GPU execution requires explicit output.",
      );
    }

    validateMetrics(
      value.metrics,
    );

    return;
  }

  validateRequiredString(
    value.reason,
    "gpuExecutionResult.reason",
  );

  if (
    value.outcome === "deferred"
    && value.unknowns.length === 0
    && value.conflicts.length === 0
  ) {
    throw adapterError(
      "DEFERRED_GPU_EXECUTION_WITHOUT_UNRESOLVED_STRUCTURE",
      "Deferred GPU execution requires an unknown or conflict.",
    );
  }
}


/**
 * Validate metrics.
 */
function validateMetrics(
  value:
    unknown,
): asserts value is GPUExecutionMetrics {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw adapterError(
      "INVALID_GPU_EXECUTION_METRICS",
      "GPU execution metrics must be an ordinary object.",
    );
  }

  for (
    const item
    of [
      value.queueDurationMs,
      value.executionDurationMs,
      value.totalDurationMs,
      value.allocatedBytes,
    ]
  ) {
    if (
      item !== undefined
    ) {
      validateNonNegativeNumber(
        item,
        "gpuExecution metrics",
      );
    }
  }
}


/**
 * Create normal stopped result.
 */
function stoppedResult(
  input:
    {
      readonly runtime:
        GPUAdapterRuntime;

      readonly info:
        GPUAdapterInfo;

      readonly request:
        GPUExecutionRequest;

      readonly device?:
        GPUDevice;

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
): GPUExecutionStopped {
  const completedAt =
    input.runtime.now();

  validateTimestamp(
    completedAt,
    "gpuExecutionResult.completedAt",
  );

  return deepFreeze({
    id:
      input.runtime.createId(
        "gpu_execution",
      ),

    outcome:
      input.outcome,

    requestId:
      input.request.id,

    workloadId:
      input.request.workload.id,

    adapterId:
      input.info.id,

    ...(input.device !== undefined
      ? {
          deviceId:
            input.device.id,
        }
      : {}),

    reason:
      input.reason,

    evidenceIds:
      input.device?.evidenceIds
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
 * Freeze adapter information.
 */
function freezeAdapterInfo(
  value:
    GPUAdapterInfo,
): GPUAdapterInfo {
  assertGPUAdapterInfo(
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

    devices:
      value.devices.map(
        device => ({
          ...device,

          memory: {
            ...device.memory,
          },

          capabilities: {
            ...device.capabilities,

            supportedDataTypes:
              [
                ...device.capabilities
                  .supportedDataTypes,
              ],

            features:
              [
                ...device.capabilities
                  .features,
              ],

            limitations:
              [
                ...device.capabilities
                  .limitations,
              ],
          },

          evidenceIds:
            [
              ...device.evidenceIds,
            ],

          unknowns:
            [
              ...device.unknowns,
            ],

          conflicts:
            [
              ...device.conflicts,
            ],
        }),
      ),
  });
}


/**
 * Runtime construction.
 */
function createRuntime(
  input:
    Partial<
      GPUAdapterRuntime
    >
    | undefined,
): GPUAdapterRuntime {
  const runtime:
    GPUAdapterRuntime = {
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
    "gpuAdapter.runtime.now",
  );

  validateRequiredString(
    runtime.createId(
      "gpu_execution",
    ),
    "gpuAdapter.runtime.createId",
  );

  return Object.freeze(
    runtime,
  );
}


/**
 * GPU adapter structural/runtime failure vocabulary.
 *
 * Rejection and deferral are normal execution outcomes.
 */
export type GPUAdapterErrorCode =
  | "INVALID_GPU_ADAPTER_OPTIONS"
  | "INVALID_GPU_ADAPTER_IMPLEMENTATION"
  | "INVALID_GPU_ADAPTER_INFO"
  | "INVALID_GPU_BACKEND"
  | "INVALID_GPU_DEVICES"
  | "GPU_ADAPTER_ID_CHANGED"
  | "INVALID_GPU_DEVICE"
  | "INVALID_GPU_DEVICE_KIND"
  | "INVALID_GPU_DEVICE_STATUS"
  | "GPU_DEVICE_BACKEND_MISMATCH"
  | "UNKNOWN_GPU_DEVICE_WITHOUT_UNKNOWN"
  | "INVALID_GPU_MEMORY"
  | "INVALID_GPU_CAPABILITIES"
  | "INVALID_GPU_DATA_TYPE"
  | "INVALID_GPU_EXECUTION_REQUEST"
  | "INVALID_GPU_WORKLOAD"
  | "INVALID_GPU_WORKLOAD_KIND"
  | "NAMED_NONCUSTOM_GPU_WORKLOAD"
  | "INVALID_GPU_WORKLOAD_VALUE"
  | "INVALID_GPU_BUFFERS"
  | "INVALID_GPU_BUFFER"
  | "INVALID_GPU_BUFFER_USAGE"
  | "INVALID_GPU_RESOURCE_REQUIREMENTS"
  | "INVALID_GPU_MEMORY_RANGE"
  | "INVALID_GPU_EXECUTION_RESULT"
  | "INVALID_GPU_EXECUTION_OUTCOME"
  | "GPU_EXECUTION_REQUEST_MISMATCH"
  | "GPU_EXECUTION_WORKLOAD_MISMATCH"
  | "GPU_EXECUTION_ADAPTER_MISMATCH"
  | "GPU_EXECUTION_DEVICE_MISMATCH"
  | "COMPLETED_GPU_EXECUTION_WITHOUT_DEVICE"
  | "COMPLETED_GPU_EXECUTION_WITHOUT_OUTPUT"
  | "DEFERRED_GPU_EXECUTION_WITHOUT_UNRESOLVED_STRUCTURE"
  | "INVALID_GPU_EXECUTION_METRICS"
  | "GPU_PROVIDER_FAILED"
  | "INVALID_GPU_TIMESTAMP"
  | "INVALID_GPU_VALUE"
  | "INVALID_GPU_COUNT"
  | "DUPLICATE_GPU_VALUE";


export interface GPUAdapterErrorOptions {
  readonly code:
    GPUAdapterErrorCode;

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
export class GPUAdapterError
  extends Error {

  readonly code:
    GPUAdapterErrorCode;

  readonly requestId?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      GPUAdapterErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "GPUAdapterError";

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
    GPUAdapterErrorCode,

  message:
    string,
): GPUAdapterError {
  return new GPUAdapterError({
    code,
    message,
  });
}


/**
 * Validate data-type collection.
 */
function validateDataTypes(
  value:
    unknown,
): asserts value is readonly GPUDataType[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw adapterError(
      "INVALID_GPU_VALUE",
      "GPU data types must be an array.",
    );
  }

  for (
    const dataType
    of value
  ) {
    if (
      !isGPUDataType(
        dataType,
      )
    ) {
      throw adapterError(
        "INVALID_GPU_DATA_TYPE",
        "GPU data-type collection contains an unsupported value.",
      );
    }
  }

  assertUniqueStrings(
    value as readonly string[],
    "GPU data types",
  );
}


/**
 * Validate string collection.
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
    throw adapterError(
      "INVALID_GPU_VALUE",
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


/**
 * Validate required string.
 */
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
      "INVALID_GPU_VALUE",
      `${path} cannot be empty.`,
    );
  }
}


/**
 * Validate timestamp.
 */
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
      "INVALID_GPU_TIMESTAMP",
      `${path} is not a valid timestamp.`,
    );
  }
}


/**
 * Validate positive safe integer.
 */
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
      "INVALID_GPU_COUNT",
      `${path} must be a positive safe integer.`,
    );
  }
}


/**
 * Validate non-negative safe integer.
 */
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
      "INVALID_GPU_COUNT",
      `${path} must be a non-negative safe integer.`,
    );
  }
}


/**
 * Validate non-negative finite number.
 */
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
      "INVALID_GPU_VALUE",
      `${path} must be a non-negative finite number.`,
    );
  }
}


/**
 * Ensure strings are unique.
 */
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
        "DUPLICATE_GPU_VALUE",
        `${path} contains duplicate values.`,
      );
    }

    seen.add(
      value,
    );
  }
}


/**
 * Freeze strings.
 */
function frozenStrings(
  values:
    readonly string[],
): readonly string[] {
  return Object.freeze([
    ...values,
  ]);
}


/**
 * Generic tuple-membership guard.
 */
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


/**
 * Ordinary object guard.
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


/**
 * Freeze adapter-owned ordinary structure.
 *
 * Non-ordinary provider-owned output values remain untouched.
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
