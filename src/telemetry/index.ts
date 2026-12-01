/**
 * NIMMS / Telemetry
 * Public telemetry boundary.
 *
 * The telemetry subsystem exposes:
 *
 *   - immutable telemetry-event artifacts;
 *   - explicit audit/accountability records;
 *   - metric definitions, observations, and deterministic aggregation;
 *   - explicit trace contexts and immutable span lifecycles.
 *
 * Telemetry remains observational infrastructure around the canonical
 * architecture. Recording an event, audit artifact, measurement, trace,
 * or span does not promote the recorded information into verified fact,
 * authorization, causal proof, or confirmed external effect.
 *
 * Core invariants:
 *
 *   telemetry recorded     != telemetry exported
 *   event observed         != event verified
 *   audit recorded         != action verified
 *   actor identified       != actor authenticated
 *   metric observed        != measurement verified
 *   value recorded         != value accurate
 *   trace correlation      != causal proof
 *   parent span recorded   != causation proven
 *   span completed         != external effect confirmed
 *   error recorded         != root cause established
 *   success recorded       != output true
 *   telemetry enabled      != tracking consent
 *
 * This barrel introduces no collection, export, persistence, retention,
 * analysis, authorization, interpretation, tracking, or tracing
 * semantics of its own.
 */


/**
 * EVENTS
 *
 * Canonical immutable telemetry events, producer and subject references,
 * correlation and causation identifiers, trace references, portable
 * attributes, timestamps, and provenance metadata.
 */
export * from "./events";


/**
 * AUDIT
 *
 * Explicit accountability artifacts describing recorded actors, actions,
 * targets, outcomes, source telemetry events, lineage, and retention
 * intent.
 */
export * from "./audit";


/**
 * METRICS
 *
 * Metric definitions, immutable observations, scalar dimensions,
 * counter/gauge/histogram semantics, and deterministic aggregation
 * snapshots.
 */
export * from "./metrics";


/**
 * TRACING
 *
 * Trace contexts, explicit parent-child relationships, span links,
 * immutable span events, and deterministic active-to-completed span
 * lifecycle transitions.
 */
export * from "./tracing";
