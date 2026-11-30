/**
 * NIMMS / SAI
 * Canonical consequence public boundary.
 *
 * This module is the internal public entry point for structural
 * consequence reasoning.
 *
 * It exposes four deliberately separate concerns:
 *
 *   consequence
 *       Describes attributable structural effects.
 *
 *   classification
 *       Classifies those effects under an explicit C0-C6 policy.
 *
 *   reversibility
 *       Assesses whether effects can be restored, compensated, or
 *       otherwise structurally reversed.
 *
 *   review
 *       Represents explicit review requirements and their lifecycle.
 *
 * This barrel does NOT:
 *
 *   - authorize execution;
 *   - deny execution;
 *   - replace OpenRisk;
 *   - execute recovery;
 *   - verify reviewer authority;
 *   - persist consequence structures;
 *   - collapse classification, reversibility, and review into one
 *     decision;
 *   - treat structural consequence as probability or truth.
 *
 * Dependency direction:
 *
 *   vocabulary
 *       ↑
 *   consequence/consequence.ts
 *       ↑
 *   classification.ts
 *   reversibility.ts
 *       ↑
 *   review.ts
 *       ↑
 *   consequence/index.ts
 *       ↑
 *   SAI composition
 *
 * Core invariants:
 *
 *   consequence       != classification
 *   classification    != probability
 *   classification    != permission
 *   reversibility     != harmlessness
 *   review required   != review approved
 *   review approved   != execution authorized
 *   structural effect != OpenRisk decision
 */


/**
 * CONSEQUENCE
 *
 * Describes attributable structural effects without deciding whether
 * execution is permitted.
 */
export {
  CONSEQUENCE_TYPE,

  CONSEQUENCE_STATUSES,
  CONSEQUENCE_SURFACES,
  CONSEQUENCE_DIRECTIONS,
  CONSEQUENCE_REALIZATION_STATES,
  CONSEQUENCE_DURATIONS,

  createConsequence,

  assertConsequence,
  isConsequence,

  isConsequenceStatus,
  isConsequenceSurface,
  isConsequenceDirection,
  isConsequenceRealizationState,
  isConsequenceDuration,

  affectsConsequenceSurface,
  getConsequenceEffects,
  hasUnresolvedConsequence,

  ConsequenceError,
} from "./consequence";

export type {
  ConsequenceStatus,
  ConsequenceSurface,
  ConsequenceDirection,
  ConsequenceRealizationState,
  ConsequenceDuration,

  ConsequenceSubject,

  ConsequenceAffectedScope,
  CreateConsequenceAffectedScopeInput,

  ConsequenceEffect,
  CreateConsequenceEffectInput,

  ConsequenceAttribution,
  ConsequenceLineage,

  Consequence,
  CreateConsequenceInput,

  ConsequenceErrorCode,
  ConsequenceErrorOptions,
} from "./consequence";


/**
 * CLASSIFICATION
 *
 * Converts explicit consequence structure into a deterministic,
 * policy-attributable C0-C6 classification.
 *
 * Classification remains structural description rather than execution
 * permission.
 */
export {
  CONSEQUENCE_CLASSIFICATION_TYPE,

  CONSEQUENCE_CLASSIFICATION_STATUSES,
  CONSEQUENCE_RULE_ACTIONS,
  CONSEQUENCE_RULE_QUANTIFIERS,

  classifyConsequence,

  maxConsequenceLevel,
  maximumConsequenceLevel,
  raiseConsequenceLevel,
  compareConsequenceLevels,

  assertConsequenceClassification,
  isConsequenceClassification,

  isConsequenceClassificationStatus,
  isConsequenceRuleAction,
  isConsequenceRuleQuantifier,

  ConsequenceClassificationError,
} from "./classification";

export type {
  ConsequenceLevel,

  ConsequenceClassificationStatus,

  ConsequenceRuleAction,
  ConsequenceRuleQuantifier,

  ConsequenceEffectMatcher,
  ConsequenceScopeMatcher,

  ConsequenceClassificationRule,
  CreateConsequenceClassificationRuleInput,

  ConsequenceClassificationPolicy,
  CreateConsequenceClassificationPolicyInput,

  ConsequenceEffectClassification,
  ConsequenceClassificationMatch,

  ConsequenceClassificationAttribution,
  ConsequenceClassification,

  ClassifyConsequenceInput,

  ConsequenceClassificationErrorCode,
  ConsequenceClassificationErrorOptions,
} from "./classification";


/**
 * REVERSIBILITY
 *
 * Assesses restoration, compensation, containment, or irreversible
 * structure independently of consequence classification.
 *
 * Reversibility does not itself execute recovery or authorize the
 * original operation.
 */
export {
  REVERSIBILITY_ASSESSMENT_TYPE,

  REVERSIBILITY_STATES,
  EFFECT_REVERSIBILITY_STATES,
  REVERSIBILITY_MECHANISMS,
  REVERSIBILITY_VERIFICATION_STATES,

  assessReversibility,
  deriveReversibilityState,

  assertReversibilityAssessment,
  isReversibilityAssessment,

  isReversibilityState,
  isEffectReversibilityState,
  isReversibilityMechanism,
  isReversibilityVerificationState,

  ReversibilityAssessmentError,
} from "./reversibility";

export type {
  ReversibilityState,

  EffectReversibilityState,
  ReversibilityMechanism,
  ReversibilityVerificationState,

  EffectReversibilityInput,
  CreateEffectReversibilityInput,

  ReversibilityPolicy,
  CreateReversibilityPolicyInput,

  EffectReversibilityAssessment,

  ReversibilityAttribution,
  ReversibilityAssessment,

  AssessReversibilityInput,

  ReversibilityAssessmentErrorCode,
  ReversibilityAssessmentErrorOptions,
} from "./reversibility";


/**
 * REVIEW
 *
 * Represents an explicit structural review requirement and its
 * attributable lifecycle.
 *
 * Approval means only that the declared review requirement was
 * satisfied. It does not grant execution authority.
 */
export {
  REVIEW_REQUIREMENT_TYPE,

  REVIEW_STATUSES,
  REVIEW_PRIORITIES,
  REVIEW_DECISIONS,
  REVIEW_AGGREGATION_MODES,
  REVIEWER_REQUIREMENT_MODES,

  createReviewRequirement,

  deriveReviewReasons,
  deriveReviewStatus,

  assertReviewRequirement,
  isReviewRequirement,

  isReviewStatus,
  isReviewPriority,
  isReviewDecision,
  isReviewAggregationMode,
  isReviewerRequirementMode,

  isReviewResolved,

  ReviewRequirementError,
} from "./review";

export type {
  ReviewStatus,
  ReviewPriority,
  ReviewDecision,
  ReviewAggregationMode,
  ReviewerRequirementMode,

  ReviewerRequirement,
  CreateReviewerRequirementInput,

  ReviewDecisionRecord,
  CreateReviewDecisionInput,

  ReviewPolicy,
  CreateReviewPolicyInput,

  ReviewReason,

  ReviewAttribution,

  ReviewWaiver,
  CreateReviewWaiverInput,

  ReviewRequirement,
  CreateReviewRequirementInput,

  ReviewRequirementErrorCode,
  ReviewRequirementErrorOptions,
} from "./review";
