/**
 * NIMMS / Models
 * Public model-system boundary.
 *
 * The models subsystem exposes:
 *
 *   - provider-neutral model adapters;
 *   - canonical model requests and normalized results;
 *   - explicit no-inference Null Model behavior;
 *   - deterministic structural model routing;
 *   - explicit model quarantine records;
 *   - Cloudflare Workers AI integration.
 *
 * Models remain optional participants in the architecture. Structural
 * reasoning, tool authorization, persistence, provenance, and canonical
 * state do not become model responsibilities merely because a model
 * adapter is present.
 *
 * Core invariants:
 *
 *   model                  != reasoning kernel
 *   model output           != fact
 *   model confidence       != truth probability
 *   tool proposal          != tool authorization
 *   tool proposal          != tool execution
 *   provider metadata      != canonical state
 *   route selected         != generation succeeded
 *   generation succeeded   != output true
 *   quarantined            != proven unsafe
 *   null model             != unavailable model
 *   adapter failure        != fallback authorized
 *
 * This barrel introduces no routing, inference, quarantine, provider, or
 * fallback semantics of its own.
 */


/**
 * MODEL ADAPTER
 *
 * Provider-neutral model contract, canonical requests, normalized
 * results, declared capabilities, provider metadata isolation, usage,
 * diagnostics, and optional tool proposals.
 */
export * from "./adapter";


/**
 * NULL MODEL
 *
 * Explicit deterministic no-inference adapter for testing, offline
 * composition, and deliberately model-free execution.
 */
export * from "./null-model";


/**
 * MODEL ROUTER
 *
 * Deterministic structural adapter registration, capability matching,
 * exact targeting, priority routing, and normalized generation.
 */
export * from "./router";


/**
 * MODEL QUARANTINE
 *
 * Explicit temporary exclusion records, review metadata, evidence
 * references, release, expiration, and quarantine inspection.
 */
export * from "./quarantine";


/**
 * WORKERS AI
 *
 * Cloudflare Workers AI adapter, including provider request/response
 * translation and optional gateway configuration.
 */
export * from "./workers-ai";
