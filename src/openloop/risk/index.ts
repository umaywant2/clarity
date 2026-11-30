/**
 * NIMMS / OpenLoop OpenRisk
 * Canonical OpenRisk public boundary.
 *
 * This module exposes the implemented OpenRisk layers:
 *
 *   classification
 *       Represents bounded operational-risk assessment.
 *
 *   propagation
 *       Extends risk and consequence across explicitly declared
 *       subject relationships.
 *
 *   escalation
 *       Applies policy-driven stronger handling to classified risk
 *       and effective consequence.
 *
 *   gate
 *       Produces the final OpenRisk execution-admission decision.
 *
 * OpenRisk keeps these concerns structurally distinct:
 *
 *   classification
 *       != propagation
 *
 *   propagation
 *       != escalation
 *
 *   escalation
 *       != gating
 *
 *   operational risk
 *       != consequence
 *
 *   allowed
 *       != authorized
 *
 *   allowed
 *       != executed
 *
 *   allowed
 *       != safe
 *
 *   risk admission
 *       != epistemic truth
 *
 * service.ts is intentionally not exported here until its public
 * composition contract is implemented.
 */


/**
 * CLASSIFICATION
 *
 * Canonical representation of bounded operational risk.
 */
export {
  RISK_CLASSIFICATION_TYPE,

  RISK_CLASSIFICATION_STATUSES,
  RISK_LEVELS,
  RISK_LIKELIHOOD_BANDS,
  RISK_IMPACT_BANDS,
  RISK_FACTOR_DIRECTIONS,
  RISK_DOMAINS,
  RISK_SUBJECT_KINDS,

  createRiskClassification,

  assertRiskClassification,
  isRiskClassification,

  isRiskClassificationStatus,
  isRiskLevel,
  isRiskLikelihoodBand,
  isRiskImpactBand,
  isRiskFactorDirection,
  isRiskDomain,
  isRiskSubjectKind,

  isRiskClassificationCurrent,

  getRiskDomainAssessment,
  getRiskFactorsForDomain,

  hasUnresolvedRiskClassification,

  compareRiskLevels,
  maximumRiskLevel,

  RiskClassificationError,
} from "./classification";

export type {
  RiskClassificationId,
  RiskClassificationStatus,

  RiskLevel,
  RiskLikelihoodBand,
  RiskImpactBand,
  RiskFactorDirection,

  RiskDomain,
  RiskSubjectKind,

  RiskSubject,

  RiskDomainAssessment,
  CreateRiskDomainAssessmentInput,

  RiskFactor,
  CreateRiskFactorInput,

  RiskClassificationPolicy,
  RiskClassificationAttribution,

  RiskClassification,
  CreateRiskClassificationInput,

  RiskClassificationErrorCode,
  RiskClassificationErrorOptions,
} from "./classification";


/**
 * GATE
 *
 * Canonical consequence vocabulary and final OpenRisk admission
 * boundary.
 *
 * gate.ts is exported before propagation and escalation conceptually
 * because those layers reuse its canonical consequence vocabulary.
 * The declarations themselves remain ordinary barrel exports.
 */
export {
  RISK_GATE_DECISION_TYPE,

  RISK_CONSEQUENCE_LEVELS,
  RISK_GATE_OUTCOMES,
  RISK_GATE_POLICY_STATUSES,
  RISK_GATE_UNKNOWN_POLICIES,

  createRiskGate,

  assertRiskGateDecision,
  isRiskGateDecision,

  isRiskGateOutcome,
  isRiskGatePolicyStatus,
  isRiskGateUnknownPolicy,
  isRiskConsequenceLevel,

  isRiskGateAllowed,
  isRiskGateDenied,
  isRiskGateDeferred,
  isRiskGateReviewRequired,

  compareConsequenceLevels,
  maximumConsequenceLevel,

  toSaiKernelRiskAdmission,

  RiskGateError,
} from "./gate";

export type {
  RiskGateDecisionId,

  RiskConsequenceLevel,

  RiskGateOutcome,
  RiskGatePolicyStatus,
  RiskGateUnknownPolicy,

  RiskGateReview,
  RiskGateReviewRule,

  RiskGatePolicy,
  RiskGateAttribution,

  RiskGateRequest,
  RiskGateDecision,

  RiskGateRuntime,
  CreateRiskGateOptions,

  RiskGate,

  RiskGateErrorCode,
  RiskGateErrorOptions,
} from "./gate";


/**
 * PROPAGATION
 *
 * Canonical graph-bounded propagation of risk and consequence across
 * explicitly supplied relationships.
 */
export {
  RISK_PROPAGATION_TYPE,

  RISK_PROPAGATION_OUTCOMES,
  RISK_PROPAGATION_POLICY_STATUSES,
  RISK_PROPAGATION_UNKNOWN_POLICIES,
  RISK_PROPAGATION_DIRECTIONS,
  RISK_RELATIONSHIP_KINDS,

  createRiskPropagator,

  assertRiskPropagation,
  isRiskPropagation,

  isRiskPropagationOutcome,
  isRiskPropagationPolicyStatus,
  isRiskPropagationUnknownPolicy,
  isRiskPropagationDirection,
  isRiskRelationshipKind,

  didRiskPropagate,

  getPropagatedRiskSubject,
  getRiskPropagationPaths,

  hasUnresolvedRiskPropagation,

  RiskPropagationError,
} from "./propagation";

export type {
  RiskPropagationId,

  RiskPropagationOutcome,
  RiskPropagationPolicyStatus,
  RiskPropagationUnknownPolicy,
  RiskPropagationDirection,
  RiskRelationshipKind,

  RiskPropagationRelationship,
  CreateRiskPropagationRelationshipInput,

  RiskPropagationRule,
  CreateRiskPropagationRuleInput,

  RiskPropagationPolicy,
  RiskPropagationAttribution,

  RiskPropagationRequest,
  RiskPropagationPath,
  PropagatedRiskSubject,

  RiskPropagation,

  RiskPropagationRuntime,
  CreateRiskPropagatorOptions,

  RiskPropagator,

  RiskPropagationErrorCode,
  RiskPropagationErrorOptions,
} from "./propagation";


/**
 * ESCALATION
 *
 * Canonical policy-driven escalation of risk, consequence, review, or
 * intervention handling.
 */
export {
  RISK_ESCALATION_TYPE,

  RISK_ESCALATION_OUTCOMES,
  RISK_ESCALATION_POLICY_STATUSES,
  RISK_ESCALATION_EFFECTS,
  RISK_ESCALATION_UNKNOWN_POLICIES,

  createRiskEscalator,

  assertRiskEscalation,
  isRiskEscalation,

  isRiskEscalationOutcome,
  isRiskEscalationPolicyStatus,
  isRiskEscalationEffect,
  isRiskEscalationUnknownPolicy,

  isRiskEscalated,
  isRiskEscalationReviewRequired,
  isRiskInterventionRequired,
  isRiskEscalationDeferred,

  didRiskBoundaryIncrease,

  RiskEscalationError,
} from "./escalation";

export type {
  RiskEscalationId,

  RiskEscalationOutcome,
  RiskEscalationPolicyStatus,
  RiskEscalationEffect,
  RiskEscalationUnknownPolicy,

  RiskEscalationRule,
  CreateRiskEscalationRuleInput,

  RiskEscalationPolicy,
  RiskEscalationAttribution,

  RiskEscalationRequest,
  RiskEscalationMatch,

  RiskEscalation,

  RiskEscalationRuntime,
  CreateRiskEscalatorOptions,

  RiskEscalator,

  RiskEscalationErrorCode,
  RiskEscalationErrorOptions,
} from "./escalation";
