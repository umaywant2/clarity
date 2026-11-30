/**
 * NIMMS / SAI
 * Structural Assisted Intelligence public boundary.
 *
 * This module is the canonical public entry point for the SAI kernel.
 *
 * SAI owns structural meaning and lawful structural transformation.
 *
 * It does NOT own:
 *
 *   - HTTP routing;
 *   - Cloudflare bindings;
 *   - OAuth;
 *   - MCP transport;
 *   - persistence implementations;
 *   - queue implementations;
 *   - model providers;
 *   - tool providers;
 *   - deployment configuration;
 *   - telemetry providers.
 *
 * Dependency direction:
 *
 *   application
 *       ↓
 *   OpenLoop
 *       ↓
 *   SAI
 *
 * Optional capabilities:
 *
 *   persistence
 *   tools
 *   models
 *   external services
 *
 * are supplied through contracts outside the kernel.
 *
 * Core invariant:
 *
 *   SAI may be imported by infrastructure.
 *   SAI must not import infrastructure.
 */


/**
 * Kernel
 *
 * The kernel coordinates lawful operator execution against explicit
 * context and contracts.
 */
export {
  createKernel,
  SaiKernelError,
} from "./kernel";

export type {
  SaiKernel,
  SaiKernelOptions,
  SaiKernelRequest,
  SaiKernelResult,
} from "./kernel";


/**
 * Kernel invariants
 *
 * These invariants define properties that must remain true regardless
 * of transport, persistence provider, model provider, or deployment
 * environment.
 */
export {
  assertSaiInvariants,
  SaiInvariantError,
} from "./invariants";

export type {
  SaiInvariant,
  SaiInvariantCheck,
  SaiInvariantResult,
} from "./invariants";


/**
 * Canonical SAI vocabulary.
 *
 * Vocabulary establishes names and classifications only.
 * It does not execute policy.
 */
export {
  SAI_OPERATORS,
  SAI_EPISTEMIC_STATES,
  SAI_CONSEQUENCE_LEVELS,
  SAI_RECORD_TYPES,
} from "./vocabulary";

export type {
  SaiOperatorName,
  SaiEpistemicState,
  SaiConsequenceLevel,
  SaiRecordType,
} from "./vocabulary";


/**
 * Records
 *
 * Canonical immutable structural records.
 */
export type {
  ObservationRecord,
} from "./records/observation";

export type {
  RelationRecord,
} from "./records/relation";

export type {
  StateRecord,
} from "./records/state";

export type {
  DecisionRecord,
} from "./records/decision";

export type {
  OperationRecord,
} from "./records/operation";

export type {
  BranchRecord,
} from "./records/branch";

export type {
  SaiRecord,
  SaiRecordId,
} from "./records";


/**
 * Observer boundary
 *
 * ObserverContext describes who or what contributed structural
 * material and under which evidence scope.
 *
 * Observer identity does not imply authority.
 */
export {
  createObserverContext,
} from "./observer/observer-context";

export type {
  ObserverContext,
  ObserverIdentity,
  ObserverKind,
} from "./observer/observer-context";


export {
  createEvidenceScope,
} from "./observer/evidence-scope";

export type {
  EvidenceScope,
  EvidenceDomain,
  EvidenceReference,
} from "./observer/evidence-scope";


export {
  createCounterstate,
} from "./observer/counterstate";

export type {
  Counterstate,
  CounterstateStatus,
} from "./observer/counterstate";


/**
 * Operators
 *
 * Operators perform explicit structural transformations.
 *
 * They do not receive authority merely because they exist.
 */
export type {
  SaiOperator,
  SaiOperatorContext,
  SaiOperatorRequest,
  SaiOperatorResult,
} from "./operators/operator";


export {
  createObserveOperator,
} from "./operators/observe";

export type {
  ObserveOperator,
} from "./operators/observe";


export {
  createRelateOperator,
} from "./operators/relate";

export type {
  RelateOperator,
} from "./operators/relate";


export {
  createAlignOperator,
} from "./operators/align";

export type {
  AlignOperator,
} from "./operators/align";


export {
  createDifferentiateOperator,
} from "./operators/differentiate";

export type {
  DifferentiateOperator,
} from "./operators/differentiate";


export {
  createResolveOperator,
} from "./operators/resolve";

export type {
  ResolveOperator,
} from "./operators/resolve";


export {
  createStabilizeOperator,
} from "./operators/stabilize";

export type {
  StabilizeOperator,
} from "./operators/stabilize";


export {
  createRecallOperator,
} from "./operators/recall";

export type {
  RecallOperator,
} from "./operators/recall";


/**
 * Regime
 *
 * Regimes describe structural operating conditions.
 *
 * Regime declaration does not prove that a regime is correct or safe.
 */
export {
  createRegime,
} from "./regime/regime";

export type {
  SaiRegime,
  SaiRegimeId,
  SaiRegimeState,
} from "./regime/regime";


export {
  createRegimeTransition,
} from "./regime/transition";

export type {
  RegimeTransition,
  RegimeTransitionRequest,
  RegimeTransitionResult,
} from "./regime/transition";


export {
  evaluateBoundary,
} from "./regime/boundary";

export type {
  RegimeBoundary,
  RegimeBoundaryResult,
  RegimeBoundaryStatus,
} from "./regime/boundary";


export {
  classifyDrift,
} from "./regime/drift";

export type {
  DriftClassification,
  DriftState,
  DriftAssessment,
} from "./regime/drift";


/**
 * Consequence
 *
 * Consequence structures describe structural effect and reversibility.
 *
 * They do not replace OpenRisk.
 *
 * SAI describes the structural consequence.
 * OpenRisk decides whether execution may cross that boundary.
 */
export {
  classifyConsequence,
} from "./consequence/classification";

export type {
  ConsequenceClassification,
  ConsequenceLevel,
} from "./consequence/classification";


export {
  assessReversibility,
} from "./consequence/reversibility";

export type {
  ReversibilityAssessment,
  ReversibilityState,
} from "./consequence/reversibility";


export {
  createConsequence,
} from "./consequence/consequence";

export type {
  Consequence,
  ConsequenceSurface,
} from "./consequence/consequence";


export {
  createReviewRequirement,
} from "./consequence/review";

export type {
  ReviewRequirement,
  ReviewStatus,
} from "./consequence/review";


/**
 * Lineage
 *
 * Structural history is append-only.
 *
 * Historical records are never rewritten to make the current state
 * appear inevitable.
 */
export {
  createLineageRecord,
} from "./lineage/lineage";

export type {
  LineageRecord,
  LineageRecordId,
  LineageReference,
} from "./lineage/lineage";


export {
  createTransitionRecord,
} from "./lineage/transition-record";

export type {
  TransitionRecord,
} from "./lineage/transition-record";


export {
  createBranchRecord,
} from "./lineage/branch-record";

export type {
  LineageBranchRecord,
} from "./lineage/branch-record";


export {
  createSupersession,
} from "./lineage/supersession";

export type {
  Supersession,
  SupersessionReason,
} from "./lineage/supersession";


/**
 * Contracts
 *
 * Contracts define inputs and outputs crossing SAI boundaries.
 *
 * They contain no provider-specific implementation.
 */
export type {
  OperatorRequest,
} from "./contracts/operator-request";

export type {
  OperatorResult,
} from "./contracts/operator-result";

export type {
  EvaluationContract,
  EvaluationCriterion,
  EvaluationDisqualifier,
} from "./contracts/evaluation-contract";

export type {
  Candidate,
  CandidateId,
  CandidateStatus,
} from "./contracts/candidate";


/**
 * SAI version.
 *
 * This identifies the kernel contract version, not the deployment,
 * model, API, or TriadicFrameworks canon version.
 */
export const SAI_VERSION =
  "0.1.0" as const;


/**
 * Kernel identity.
 *
 * Useful for health reporting, lineage manifests, tests, and adapter
 * metadata without requiring infrastructure to invent an identifier.
 */
export const SAI_KERNEL =
  Object.freeze({
    name:
      "sai" as const,

    version:
      SAI_VERSION,

    modelRequired:
      false as const,
  });


/**
 * Architectural capabilities guaranteed by the kernel contract.
 *
 * These declarations describe properties of SAI itself.
 *
 * They do not indicate whether the corresponding application service,
 * persistence provider, authority verifier, or external capability is
 * installed in a particular runtime.
 */
export const SAI_CAPABILITIES =
  Object.freeze({
    operators:
      Object.freeze([
        "OBSERVE",
        "RELATE",
        "ALIGN",
        "DIFFERENTIATE",
        "RESOLVE",
        "STABILIZE",
        "RECALL",
      ] as const),

    immutableRecords:
      true as const,

    branchableFuture:
      true as const,

    unresolvedState:
      true as const,

    explicitRegime:
      true as const,

    explicitLineage:
      true as const,

    explicitConsequence:
      true as const,

    modelIndependent:
      true as const,
  });
