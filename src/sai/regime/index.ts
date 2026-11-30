/**
 * NIMMS / SAI
 * Canonical regime public boundary.
 *
 * This module is the internal public entry point for SAI regime
 * structure and regime-change analysis.
 *
 * It exposes four deliberately separate concerns:
 *
 *   regime
 *       Complete immutable structural operating conditions.
 *
 *   transition
 *       Explicit immutable history of requested and applied regime
 *       change.
 *
 *   boundary
 *       Deterministic evaluation of declared operating boundaries.
 *
 *   drift
 *       Attributable comparison of current structure with an explicit
 *       baseline regime.
 *
 * Dependency direction:
 *
 *   vocabulary
 *       ↑
 *   regime/regime.ts
 *       ↑
 *   transition.ts / boundary.ts / drift.ts
 *       ↑
 *   regime/index.ts
 *       ↑
 *   SAI composition
 *
 * This barrel does NOT:
 *
 *   - combine boundary and drift into one concept;
 *   - automatically request a transition;
 *   - automatically approve or apply a transition;
 *   - mutate a regime;
 *   - grant authority;
 *   - classify OpenRisk;
 *   - install persistence;
 *   - install providers;
 *   - determine whether a regime is correct or safe.
 *
 * Core invariants:
 *
 *   regime             != transition
 *   drift              != boundary
 *   boundary crossed   != transition required
 *   drift unbounded    != transition required
 *   transition relevant != transition approved
 *   transition approved != transition applied
 *   transition applied != transition persisted
 */


/**
 * REGIME
 *
 * Complete immutable structural operating conditions.
 */
export {
  SAI_REGIME_TYPE,
  SAI_REGIME_STATES,

  createRegime,

  assertRegime,
  isSaiRegime,
  isSaiRegimeState,
  isActiveRegime,

  toKernelRegime,

  getRegimeDimension,
  hasRegimeDimension,
  withRegimeDimension,

  SaiRegimeError,
} from "./regime";

export type {
  SaiRegimeId,
  SaiRegimeState,

  SaiRegimeDimensionValue,
  SaiRegimeDimensions,

  SaiRegime,
  CreateSaiRegimeInput,

  SaiRegimeErrorCode,
  SaiRegimeErrorOptions,
} from "./regime";


/**
 * TRANSITION
 *
 * Explicit immutable regime-change history.
 *
 * Transition lifecycle remains separate from boundary evaluation,
 * drift classification, authority, and persistence.
 */
export {
  REGIME_TRANSITION_TYPE,

  REGIME_TRANSITION_STATUSES,
  REGIME_TRANSITION_REASONS,
  REGIME_TRANSITION_REVIEW_STATUSES,
  REGIME_TRANSITION_LABEL_MODES,

  createRegimeTransition,

  applyRegimeTransition,
  approveRegimeTransition,
  rejectRegimeTransition,
  deferRegimeTransition,
  cancelRegimeTransition,

  assertRegimeTransition,
  isRegimeTransition,

  isRegimeTransitionStatus,
  isRegimeTransitionReason,
  isRegimeTransitionReviewStatus,
  isRegimeTransitionLabelMode,
  isAppliedRegimeTransition,

  RegimeTransitionError,
} from "./transition";

export type {
  RegimeTransitionStatus,
  RegimeTransitionReason,
  RegimeTransitionReviewStatus,
  RegimeTransitionLabelMode,

  RegimeDimensionPatch,
  CreateRegimeDimensionPatchInput,

  RegimeTransitionChanges,
  RegimeTransitionReview,
  RegimeTransitionAttribution,

  RegimeTransitionRequest,

  AppliedRegimeTransitionResult,
  UnappliedRegimeTransitionResult,
  RegimeTransitionResult,

  RegimeTransition,

  CreateRegimeTransitionRequestInput,
  CreateRegimeTransitionInput,

  RegimeTransitionErrorCode,
  RegimeTransitionErrorOptions,
} from "./transition";


/**
 * BOUNDARY
 *
 * Deterministic evaluation of explicit operating boundaries.
 *
 * Boundary crossing may become evidence for a later transition request,
 * but this module does not create or apply that transition.
 */
export {
  REGIME_BOUNDARY_TYPE,
  REGIME_BOUNDARY_RESULT_TYPE,

  REGIME_BOUNDARY_STATUSES,
  REGIME_BOUNDARY_CRITERION_STATUSES,
  REGIME_BOUNDARY_SOURCES,
  REGIME_BOUNDARY_OPERATORS,

  createRegimeBoundary,
  evaluateBoundary,

  deriveBoundaryStatus,

  assertRegimeBoundary,
  assertRegimeBoundaryResult,

  isRegimeBoundary,
  isRegimeBoundaryResult,
  isRegimeBoundaryStatus,
  isRegimeBoundaryCriterionStatus,
  isRegimeBoundarySource,
  isRegimeBoundaryOperator,

  RegimeBoundaryError,
} from "./boundary";

export type {
  RegimeBoundaryStatus,
  RegimeBoundaryCriterionStatus,
  RegimeBoundaryValue,
  RegimeBoundarySource,
  RegimeBoundaryOperator,

  RegimeBoundaryCriterion,
  RegimeBoundaryAttribution,
  RegimeBoundary,

  CreateRegimeBoundaryCriterionInput,
  CreateRegimeBoundaryInput,

  RegimeBoundaryObservations,

  RegimeBoundaryCriterionResult,
  RegimeBoundaryResult,

  EvaluateBoundaryInput,

  RegimeBoundaryErrorCode,
  RegimeBoundaryErrorOptions,
} from "./boundary";


/**
 * DRIFT
 *
 * Attributable structural change relative to an explicit baseline
 * regime.
 *
 * Drift classification remains separate from boundary crossing,
 * transition policy, authority, and safety.
 */
export {
  DRIFT_ASSESSMENT_TYPE,

  DRIFT_CHANGE_STATES,
  DRIFT_SOURCES,
  CATEGORICAL_DRIFT_POLICIES,
  DIMENSION_PRESENCE_POLICIES,

  classifyDrift,
  deriveDriftClassification,

  assertDriftAssessment,
  isDriftAssessment,

  isDriftChangeState,
  isDriftSource,
  isCategoricalDriftPolicy,
  isDimensionPresencePolicy,

  DriftAssessmentError,
} from "./drift";

export type {
  DriftClassification,
  DriftState,

  DriftChangeState,
  DriftSource,

  CategoricalDriftPolicy,
  DimensionPresencePolicy,

  NumericDriftTolerance,

  DimensionDriftPolicy,
  CreateDimensionDriftPolicyInput,

  DriftPolicy,
  CreateDriftPolicyInput,

  DriftObservation,
  DriftAttribution,

  DriftChange,
  DriftAssessment,

  ClassifyDriftInput,

  DriftAssessmentErrorCode,
  DriftAssessmentErrorOptions,
} from "./drift";
