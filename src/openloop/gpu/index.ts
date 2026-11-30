/**
 * NIMMS / OpenLoop GPU
 * Canonical GPU public boundary.
 *
 * OpenLoop GPU exposes two complementary layers:
 *
 *   GPUAdapter
 *       Vendor-neutral capability discovery, workload admission,
 *       device selection, execution, and explicit stopped outcomes.
 *
 *   NullGPUAdapter
 *       Contract-compatible representation of known GPU absence.
 *
 * The public boundary preserves the distinctions:
 *
 *   GPU available
 *       != GPU appropriate
 *
 *   capability declared
 *       != capability verified
 *
 *   workload supported
 *       != execution guaranteed
 *
 *   execution completed
 *       != result correct
 *
 *   determinism requested
 *       != determinism proven
 *
 *   null adapter
 *       != missing adapter
 *
 *   no GPU device
 *       != unknown GPU device
 *
 *   null GPU
 *       != CPU fallback
 *
 *   rejected
 *       != runtime failure
 *
 *   deferred
 *       != rejected
 *
 * This barrel introduces no new device-selection, fallback,
 * computational, numerical-correctness, IAM, OpenRisk, persistence, or
 * interpretation semantics.
 */


/**
 * GPU ADAPTER
 *
 * Canonical vendor-neutral accelerator capability and execution
 * boundary.
 */
export {
  GPU_BACKENDS,
  GPU_DEVICE_KINDS,
  GPU_DATA_TYPES,
  GPU_WORKLOAD_KINDS,
  GPU_EXECUTION_OUTCOMES,
  GPU_DEVICE_STATUSES,

  createGPUAdapter,

  assertGPUAdapterInfo,
  assertGPUDevice,

  isGPUBackend,
  isGPUDeviceKind,
  isGPUDataType,
  isGPUWorkloadKind,
  isGPUExecutionOutcome,
  isGPUDeviceStatus,

  isGPUExecutionCompleted,
  isGPUExecutionRejected,
  isGPUExecutionDeferred,

  hasUnresolvedGPUDevice,
  validateWorkloadAgainstDevice,

  GPUAdapterError,
} from "./adapter";

export type {
  GPUAdapterId,
  GPUDeviceId,
  GPUExecutionId,

  GPUBackend,
  GPUDeviceKind,
  GPUDataType,
  GPUWorkloadKind,
  GPUExecutionOutcome,
  GPUDeviceStatus,

  GPUDeviceMemory,
  GPUDeviceCapabilities,
  GPUDevice,
  GPUAdapterInfo,

  GPUBufferDescriptor,
  GPUResourceRequirements,
  GPUWorkload,

  GPUExecutionRequest,
  GPUExecutionMetrics,

  GPUExecutionCompleted,
  GPUExecutionStopped,
  GPUExecutionResult,

  GPUAdapter,
  GPUAdapterImplementation,

  GPUAdapterRuntime,
  CreateGPUAdapterOptions,

  GPUAdapterErrorCode,
  GPUAdapterErrorOptions,
} from "./adapter";


/**
 * NULL GPU
 *
 * Canonical contract-compatible representation of a known environment
 * without GPU execution capability.
 */
export {
  NULL_GPU_ADAPTER_ID,
  NULL_GPU_ADAPTER_NAME,
  NULL_GPU_ADAPTER_VERSION,

  NULL_GPU_UNAVAILABLE_REASON,
  NULL_GPU_DEVICE_NOT_FOUND_REASON,

  NULL_GPU_ADAPTER_INFO,

  createNullGPUAdapter,

  isNullGPUAdapter,
  isNullGPURejection,
  isNullGPUAdapterInfo,

  NullGPUInvariantError,
} from "./null-gpu";

export type {
  CreateNullGPUAdapterOptions,
  NullGPUAdapter,

  NullGPUInvariantErrorCode,
  NullGPUInvariantErrorOptions,
} from "./null-gpu";
