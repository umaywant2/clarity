/**
 * NIMMS / OpenLoop
 * Canonical OpenLoop public boundary.
 *
 * OpenLoop is the application-facing orchestration layer surrounding the
 * SAI kernel.
 *
 * Architectural position:
 *
 *   execution substrate
 *          ↓
 *   application layer
 *          ↓
 *   OpenLoop lifecycle
 *          ↓
 *      SAI kernel
 *
 * OpenLoop coordinates external capabilities and infrastructure around
 * structural reasoning while preserving the kernel's independence from
 * those implementations.
 *
 * The OpenLoop boundary currently contains:
 *
 *   cycle
 *       Lifecycle coordination for one OpenLoop execution cycle.
 *
 *   signature
 *       Structural identity and compatibility metadata for OpenLoop
 *       components.
 *
 *   sibling-metadata
 *       Metadata describing sibling capability modules.
 *
 *   data
 *       Data ingestion, validation, annotation, indexing, and service
 *       integration.
 *
 *   geo
 *       Geographic, contextual, and temporal anchoring.
 *
 *   gpu
 *       Optional GPU adapter boundary and null implementation.
 *
 *   iam
 *       Identity, authority, delegation, revocation, and verification.
 *
 *   llm
 *       Optional language-model adapter boundary, model manifests,
 *       model observations, and null-model behavior.
 *
 *   risk
 *       OpenRisk classification, propagation, escalation, gating, and
 *       service integration.
 *
 * OpenLoop MAY:
 *
 *   - coordinate application lifecycle;
 *   - call into SAI through explicit contracts;
 *   - resolve external capability adapters;
 *   - validate identity and authority through IAM services;
 *   - evaluate execution boundaries through OpenRisk;
 *   - obtain model observations through explicit LLM adapters;
 *   - obtain data through explicit data services;
 *   - obtain geographic or temporal anchoring;
 *   - obtain optional GPU acceleration;
 *   - return attributable orchestration results.
 *
 * OpenLoop MUST NOT:
 *
 *   - become a second SAI kernel;
 *   - redefine SAI operators;
 *   - redefine canonical SAI records;
 *   - hide model calls inside structural operators;
 *   - hide tool calls inside structural operators;
 *   - treat model output as truth;
 *   - treat successful IAM verification as consequence approval;
 *   - treat risk classification as structural reasoning;
 *   - let infrastructure-specific bindings leak into the SAI kernel;
 *   - rewrite lineage to hide earlier states;
 *   - silently persist kernel outputs.
 *
 * Core invariants:
 *
 *   orchestration       != reasoning
 *   adapter             != authority
 *   identity verified   != operation authorized
 *   authority present   != consequence acceptable
 *   model observation   != truth
 *   data retrieved      != data true
 *   risk classified     != structural conclusion
 *   risk gate passed    != operator result true
 *   GPU available       != GPU required
 *   sibling installed   != sibling permitted
 *   lifecycle complete  != outputs persisted
 */


/**
 * OPENLOOP CORE
 *
 * These modules define OpenLoop itself rather than one optional sibling
 * capability.
 *
 * Their public APIs remain owned by their individual modules.
 */
export * from "./cycle";
export * from "./signature";
export * from "./sibling-metadata";


/**
 * DATA
 *
 * Data ingestion, validation, annotation, indexing, and data-service
 * integration.
 *
 * Data remains evidence/input infrastructure. Retrieving or validating
 * data does not promote that data into truth.
 */
export * from "./data";


/**
 * GEO
 *
 * Geographic, contextual, and temporal anchoring.
 *
 * Anchoring describes context. It does not independently establish
 * causation, relevance, or authority.
 */
export * from "./geo";


/**
 * GPU
 *
 * Optional acceleration boundary.
 *
 * The null GPU implementation keeps GPU capability optional rather than
 * making hardware acceleration a kernel dependency.
 */
export * from "./gpu";


/**
 * IAM
 *
 * Identity and authority infrastructure.
 *
 * IAM may establish attributable identity, authority, delegation, and
 * revocation state. It does not determine structural truth or
 * consequence acceptability.
 */
export * from "./iam";


/**
 * LLM
 *
 * Optional model-provider boundary.
 *
 * Model outputs enter OpenLoop as attributable observations. They do not
 * become implicit SAI reasoning steps or privileged truth.
 */
export * from "./llm";


/**
 * RISK
 *
 * OpenRisk execution-boundary infrastructure.
 *
 * Risk classification, propagation, escalation, and gating remain
 * outside the SAI structural reasoning kernel.
 */
export * from "./risk";
