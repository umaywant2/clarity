/**
 * NIMMS / Tools
 * Public tool-system boundary.
 *
 * The tools subsystem exposes:
 *
 *   - canonical tool definitions and execution;
 *   - deterministic tool registration and discovery;
 *   - pre-execution tool requests;
 *   - request-level handling results;
 *   - request resolution, policy, confirmation, and execution boundary;
 *   - an explicit Null Tool for deliberate no-op execution.
 *
 * Core invariants:
 *
 *   tool declared          != tool authorized
 *   tool registered        != tool appropriate
 *   tool requested         != tool invoked
 *   tool resolved          != tool permitted
 *   policy allowed         != confirmation granted
 *   confirmation granted   != execution succeeded
 *   execution succeeded    != output true
 *   null execution         != requested action performed
 *
 * This barrel introduces no tool-selection, authorization, execution, or
 * policy semantics of its own.
 */


/**
 * TOOL
 *
 * Canonical tool definition, portable schemas, execution context,
 * invocation artifacts, execution results, and primitive invocation.
 */
export * from "./tool";


/**
 * REGISTRY
 *
 * Deterministic registration, exact lookup, structural discovery,
 * enable/disable state, and immutable registry snapshots.
 */
export * from "./registry";


/**
 * REQUEST
 *
 * Immutable pre-resolution request describing an exact tool target or
 * structural discovery criteria, portable input, purpose, timing, and
 * confirmation preference.
 */
export * from "./request";


/**
 * RESULT
 *
 * Request-level handling result covering resolution, policy,
 * confirmation, execution, ambiguity, unavailability, cancellation,
 * expiration, and failure.
 */
export * from "./result";


/**
 * BOUNDARY
 *
 * Coordination boundary joining request timing, registry resolution,
 * injected policy, explicit confirmation, and canonical execution.
 */
export * from "./boundary";


/**
 * NULL TOOL
 *
 * Explicit non-mutating no-op implementation for testing, deliberate
 * no-op execution, and dry composition.
 */
export * from "./null-tool";
