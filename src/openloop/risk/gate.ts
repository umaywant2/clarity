/**
 * NIMMS / OpenLoop OpenRisk
 * Canonical execution-risk gate.
 *
 * A RiskGate evaluates one current RiskClassification against one
 * explicit gate policy and returns:
 *
 *   - allowed;
 *   - denied;
 *   - deferred;
 *   - review-required.
 *
 * The gate records:
 *
 *   - the classification evaluated;
 *   - declared and effective consequence;
 *   - operational-risk threshold;
 *   - affected surfaces;
 *   - reversibility;
 *   - review requirements;
 *   - evidence, unknowns, and conflicts;
 *   - policy and decision attribution;
 *   - decision time.
 *
 * It does NOT:
 *
 *   - classify risk;
 *   - propagate risk;
 *   - escalate risk;
 *   - verify identity or authority;
 *   - perform human review;
 *   - execute an operation;
 *   - invoke SAI;
 *   - persist the decision;
 *   - convert an allowed decision into truth.
 *
 * Core invariants:
 *
 *   classified          != gated
 *   low risk            != automatically allowed
 *   high risk           != automatically denied
 *   review required     != denied
 *   deferred            != denied
 *   allowed             != authorized
 *   allowed             != executed
 *   allowed             != safe
 *   reversible          != harmless
 *   declared consequence != effective consequence
 *   risk admission      != epistemic truth
 */

import type {
  SaiKernelRiskAdmission,
} from "../../sai/kernel";

import type {
  RiskClassification,
  RiskDomain,
  RiskLevel,
} from "./classification";

import {
  assertRiskClassification,
  compareRiskLevels,
  hasUnresolvedRiskClassification,
  isRiskClassificationCurrent,
  isRiskDomain,
  isRiskLevel,
} from "./classification";


/**
 * Structural discriminator.
 */
export const RISK_GATE_DECISION_TYPE =
  "openloop-risk-gate-decision" as const;


/**
 * Stable gate-decision identity.
 */
export type RiskGateDecisionId =
  string;


/**
 * Canonical consequence levels.
 *
 * These mirror the consequence vocabulary accepted by the SAI kernel.
 */
export const RISK_CONSEQUENCE_LEVELS =
  Object.freeze([
    "C0",
    "C1",
    "C2",
    "C3",
    "C4",
    "C5",
    "C6",
  ] as const);


export type RiskConsequenceLevel =
  typeof RISK_CONSEQUENCE_LEVELS[number];


/**
 * Gate outcomes.
 *
 * `allowed`
 *     The supplied classification and operation satisfy the policy.
 *
 * `denied`
 *     The policy explicitly blocks the operation.
 *
 * `deferred`
 *     Available structure is insufficient for a safe decision.
 *
 * `review-required`
 *     The policy requires a separate review before the gate may return
 *     an allowed decision.
 */
export const RISK_GATE_OUTCOMES =
  Object.freeze([
    "allowed",
    "denied",
    "deferred",
    "review-required",
  ] as const);


export type RiskGateOutcome =
  typeof RISK_GATE_OUTCOMES[number];


/**
 * Gate-policy lifecycle.
 */
export const RISK_GATE_POLICY_STATUSES =
  Object.freeze([
    "draft",
    "active",
    "expired",
    "superseded",
    "retired",
    "historical",
  ] as const);


export type RiskGatePolicyStatus =
  typeof RISK_GATE_POLICY_STATUSES[number];


/**
 * Unknown-risk handling.
 *
 * `defer`
 *     Preserve uncertainty and stop pending additional information.
 *
 * `deny`
 *     Fail closed with an explicit denial.
 *
 * `review`
 *     Require explicit review.
 *
 * Unknown risk can never be silently allowed.
 */
export const RISK_GATE_UNKNOWN_POLICIES =
  Object.freeze([
    "defer",
    "deny",
    "review",
  ] as const);


export type RiskGateUnknownPolicy =
  typeof RISK_GATE_UNKNOWN_POLICIES[number];


/**
 * Review evidence supplied to the gate.
 *
 * A review record is explicit input. The gate does not perform review.
 */
export interface RiskGateReview {
  readonly id:
    string;

  readonly status:
    "approved"
    | "rejected"
    | "pending";

  readonly reviewerId:
    string;

  readonly reviewedAt:
    string;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Policy rule requiring review at or above one boundary.
 */
export interface RiskGateReviewRule {
  readonly riskLevel?:
    Exclude<RiskLevel, "unknown">;

  readonly consequenceLevel?:
    RiskConsequenceLevel;

  readonly domains:
    readonly RiskDomain[];
}


/**
 * Gate policy.
 *
 * Operational risk and consequence remain separate dimensions.
 */
export interface RiskGatePolicy {
  readonly id:
    string;

  readonly version:
    string;

  readonly status:
    RiskGatePolicyStatus;

  /**
   * Highest operational-risk level admitted without an explicit policy
   * exception or review.
   */
  readonly maximumRiskLevel:
    Exclude<
      RiskLevel,
      "unknown"
    >;

  /**
   * Highest effective consequence admitted by the policy.
   */
  readonly maximumConsequenceLevel:
    RiskConsequenceLevel;

  readonly unknownRisk:
    RiskGateUnknownPolicy;

  /**
   * Domains which always block execution when represented at or above
   * blockedDomainLevel.
   */
  readonly blockedDomains:
    readonly RiskDomain[];

  readonly blockedDomainLevel:
    Exclude<
      RiskLevel,
      "unknown"
    >;

  readonly review:
    RiskGateReviewRule;

  /**
   * If true, irreversible operations require explicit review even when
   * all other thresholds pass.
   */
  readonly reviewIrreversible:
    boolean;

  readonly validFrom:
    string;

  readonly validUntil?:
    string;
}


/**
 * Gate decision attribution.
 */
export interface RiskGateAttribution {
  readonly observerContextId:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;
}


/**
 * Request evaluated by the gate.
 */
export interface RiskGateRequest {
  readonly id:
    string;

  readonly classification:
    RiskClassification;

  readonly declaredConsequence:
    RiskConsequenceLevel;

  /**
   * Effective consequence after any upstream propagation or escalation.
   *
   * The gate requires this value explicitly. It does not derive
   * consequence from operational risk.
   */
  readonly effectiveConsequence:
    RiskConsequenceLevel;

  readonly reversible:
    boolean;

  readonly surfaces:
    readonly string[];

  readonly review?:
    RiskGateReview;

  readonly requestedAt:
    string;
}


/**
 * Canonical immutable gate decision.
 */
export interface RiskGateDecision {
  readonly id:
    RiskGateDecisionId;

  readonly type:
    typeof RISK_GATE_DECISION_TYPE;

  readonly requestId:
    string;

  readonly classificationId:
    string;

  readonly policyId:
    string;

  readonly policyVersion:
    string;

  readonly outcome:
    RiskGateOutcome;

  readonly reason:
    string;

  readonly riskLevel:
    RiskLevel;

  readonly declaredConsequence:
    RiskConsequenceLevel;

  readonly effectiveConsequence:
    RiskConsequenceLevel;

  readonly reversible:
    boolean;

  readonly surfaces:
    readonly string[];

  readonly reviewId?:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly attribution:
    RiskGateAttribution;

  readonly decidedAt:
    string;
}


/**
 * Gate runtime.
 */
export interface RiskGateRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Gate construction options.
 */
export interface CreateRiskGateOptions {
  readonly policy:
    RiskGatePolicy;

  readonly attribution:
    RiskGateAttribution;

  readonly runtime?:
    Partial<
      RiskGateRuntime
    >;
}


/**
 * Public gate boundary.
 */
export interface RiskGate {
  evaluate(
    request:
      RiskGateRequest,
  ): RiskGateDecision;
}


/**
 * Create one deterministic OpenRisk gate.
 *
 * The gate is policy-driven and fail-closed:
 *
 *   - unresolved classifications cannot be silently allowed;
 *   - stale classifications are deferred;
 *   - policy thresholds are explicit;
 *   - required review must be supplied and approved;
 *   - effective consequence cannot be lower than declared consequence.
 */
export function createRiskGate(
  options:
    CreateRiskGateOptions,
): RiskGate {
  validateOptions(
    options,
  );

  const runtime =
    createRuntime(
      options.runtime,
    );

  const policy =
    freezePolicy(
      options.policy,
    );

  const attribution =
    freezeAttribution(
      options.attribution,
    );

  return Object.freeze({
    evaluate(
      request:
        RiskGateRequest,
    ): RiskGateDecision {
      validateRequest(
        request,
      );

      const decidedAt =
        runtime.now();

      validateTimestamp(
        decidedAt,
        "riskGate.decidedAt",
      );

      const base = {
        id:
          runtime.createId(
            "risk_gate",
          ),

        type:
          RISK_GATE_DECISION_TYPE,

        requestId:
          request.id,

        classificationId:
          request.classification.id,

        policyId:
          policy.id,

        policyVersion:
          policy.version,

        riskLevel:
          request.classification.level,

        declaredConsequence:
          request.declaredConsequence,

        effectiveConsequence:
          request.effectiveConsequence,

        reversible:
          request.reversible,

        surfaces:
          frozenStrings(
            request.surfaces,
          ),

        evidenceIds:
          uniqueStrings([
            ...request.classification
              .evidenceIds,

            ...(
              request.review
                ?.evidenceIds
              ?? []
            ),
          ]),

        unknowns:
          request.classification
            .unknowns,

        conflicts:
          request.classification
            .conflicts,

        attribution,

        decidedAt,
      } as const;

      if (
        !isPolicyCurrent(
          policy,
          decidedAt,
        )
      ) {
        return freezeDecision({
          ...base,

          outcome:
            "deferred",

          reason:
            "risk-gate-policy-not-current",
        });
      }

      if (
        !isRiskClassificationCurrent(
          request.classification,
          decidedAt,
        )
      ) {
        return freezeDecision({
          ...base,

          outcome:
            "deferred",

          reason:
            "risk-classification-not-current",
        });
      }

      if (
        compareConsequenceLevels(
          request.effectiveConsequence,
          request.declaredConsequence,
        ) < 0
      ) {
        throw gateError(
          "EFFECTIVE_CONSEQUENCE_BELOW_DECLARED",
          "Effective consequence cannot be lower than declared consequence.",
          "riskGateRequest.effectiveConsequence",
        );
      }

      if (
        hasUnresolvedRiskClassification(
          request.classification,
        )
      ) {
        return unresolvedDecision(
          base,
          policy,
          request.review,
        );
      }

      const blockedDomains =
        request.classification
          .domains
          .filter(
            assessment =>
              policy.blockedDomains
                .includes(
                  assessment.domain,
                )
              && isAtOrAboveRiskLevel(
                assessment.level,
                policy.blockedDomainLevel,
              ),
          )
          .map(
            assessment =>
              assessment.domain,
          );

      if (
        blockedDomains.length > 0
      ) {
        return freezeDecision({
          ...base,

          outcome:
            "denied",

          reason:
            `blocked-risk-domain:${blockedDomains.join(
              ",",
            )}`,
        });
      }

      if (
        compareRiskLevels(
          request.classification.level,
          policy.maximumRiskLevel,
        ) === 1
      ) {
        return freezeDecision({
          ...base,

          outcome:
            "denied",

          reason:
            "risk-level-exceeds-policy",
        });
      }

      if (
        compareConsequenceLevels(
          request.effectiveConsequence,
          policy.maximumConsequenceLevel,
        ) > 0
      ) {
        return freezeDecision({
          ...base,

          outcome:
            "denied",

          reason:
            "consequence-level-exceeds-policy",
        });
      }

      const reviewRequired =
        requiresReview(
          request,
          policy,
        );

      if (
        reviewRequired
      ) {
        if (
          request.review === undefined
          || request.review.status
          === "pending"
        ) {
          return freezeDecision({
            ...base,

            outcome:
              "review-required",

            reason:
              "risk-policy-requires-review",

            ...(request.review
              !== undefined
              ? {
                  reviewId:
                    request.review.id,
                }
              : {}),
          });
        }

        if (
          request.review.status
          === "rejected"
        ) {
          return freezeDecision({
            ...base,

            outcome:
              "denied",

            reason:
              "risk-review-rejected",

            reviewId:
              request.review.id,
          });
        }

        return freezeDecision({
          ...base,

          outcome:
            "allowed",

          reason:
            "risk-gate-allowed-after-review",

          reviewId:
            request.review.id,
        });
      }

      if (
        request.review?.status
        === "rejected"
      ) {
        return freezeDecision({
          ...base,

          outcome:
            "denied",

          reason:
            "supplied-risk-review-rejected",

          reviewId:
            request.review.id,
        });
      }

      return freezeDecision({
        ...base,

        outcome:
          "allowed",

        reason:
          "risk-gate-allowed",

        ...(request.review
          ?.status === "approved"
          ? {
              reviewId:
                request.review.id,
            }
          : {}),
      });
    },
  });
}


/**
 * Convert an allowed gate decision into the exact admission required by
 * the SAI kernel.
 *
 * Non-allowed decisions cannot cross this boundary.
 */
export function toSaiKernelRiskAdmission(
  decision:
    RiskGateDecision,
): SaiKernelRiskAdmission {
  assertRiskGateDecision(
    decision,
  );

  if (
    decision.outcome !== "allowed"
  ) {
    throw gateError(
      "RISK_GATE_NOT_ALLOWED",
      "Only an allowed risk-gate decision may become a kernel admission.",
      "riskGateDecision.outcome",
    );
  }

  return Object.freeze({
    status:
      "allowed",

    declared:
      decision.declaredConsequence,

    effective:
      decision.effectiveConsequence,

    reversible:
      decision.reversible,

    surfaces:
      decision.surfaces,

    classifier:
      decision.policyId,

    classifiedAt:
      decision.decidedAt,

    ...(decision.reviewId
      !== undefined
      ? {
          reviewId:
            decision.reviewId,
        }
      : {}),
  });
}


/**
 * Validate a gate decision crossing service, transport, repository,
 * OpenLoop, or test boundaries.
 */
export function assertRiskGateDecision(
  value:
    unknown,
): asserts value is RiskGateDecision {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw gateError(
      "INVALID_RISK_GATE_DECISION",
      "Risk-gate decision must be an ordinary object.",
    );
  }

  if (
    value.type
    !== RISK_GATE_DECISION_TYPE
  ) {
    throw gateError(
      "INVALID_RISK_GATE_DECISION_TYPE",
      "Risk-gate decision has an invalid type discriminator.",
      "riskGateDecision.type",
    );
  }

  validateRequiredString(
    value.id,
    "riskGateDecision.id",
  );

  validateRequiredString(
    value.requestId,
    "riskGateDecision.requestId",
  );

  validateRequiredString(
    value.classificationId,
    "riskGateDecision.classificationId",
  );

  validateRequiredString(
    value.policyId,
    "riskGateDecision.policyId",
  );

  validateVersion(
    value.policyVersion,
    "riskGateDecision.policyVersion",
  );

  if (
    !isRiskGateOutcome(
      value.outcome,
    )
  ) {
    throw gateError(
      "INVALID_RISK_GATE_OUTCOME",
      "Risk-gate decision has an unsupported outcome.",
      "riskGateDecision.outcome",
    );
  }

  validateRequiredString(
    value.reason,
    "riskGateDecision.reason",
  );

  if (
    !isRiskLevel(
      value.riskLevel,
    )
  ) {
    throw gateError(
      "INVALID_RISK_GATE_LEVEL",
      "Risk-gate decision has an unsupported risk level.",
      "riskGateDecision.riskLevel",
    );
  }

  if (
    !isRiskConsequenceLevel(
      value.declaredConsequence,
    )
    || !isRiskConsequenceLevel(
      value.effectiveConsequence,
    )
  ) {
    throw gateError(
      "INVALID_RISK_CONSEQUENCE",
      "Risk-gate decision has an unsupported consequence level.",
      "riskGateDecision",
    );
  }

  if (
    compareConsequenceLevels(
      value.effectiveConsequence,
      value.declaredConsequence,
    ) < 0
  ) {
    throw gateError(
      "EFFECTIVE_CONSEQUENCE_BELOW_DECLARED",
      "Effective consequence cannot be lower than declared consequence.",
      "riskGateDecision.effectiveConsequence",
    );
  }

  if (
    typeof value.reversible
    !== "boolean"
  ) {
    throw gateError(
      "INVALID_RISK_GATE_VALUE",
      "Risk-gate reversibility must be boolean.",
      "riskGateDecision.reversible",
    );
  }

  validateStringCollection(
    value.surfaces,
    "riskGateDecision.surfaces",
  );

  if (
    value.reviewId !== undefined
  ) {
    validateRequiredString(
      value.reviewId,
      "riskGateDecision.reviewId",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "riskGateDecision.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "riskGateDecision.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "riskGateDecision.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.decidedAt,
    "riskGateDecision.decidedAt",
  );

  if (
    value.outcome === "allowed"
    && (
      value.riskLevel === "unknown"
      || value.unknowns.length > 0
      || value.conflicts.length > 0
    )
  ) {
    throw gateError(
      "ALLOWED_GATE_WITH_UNRESOLVED_RISK",
      "Allowed risk-gate decision cannot retain unresolved risk.",
      "riskGateDecision",
    );
  }
}


/**
 * Non-throwing decision guard.
 */
export function isRiskGateDecision(
  value:
    unknown,
): value is RiskGateDecision {
  try {
    assertRiskGateDecision(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Runtime vocabulary guards.
 */
export function isRiskGateOutcome(
  value:
    unknown,
): value is RiskGateOutcome {
  return includesString(
    RISK_GATE_OUTCOMES,
    value,
  );
}


export function isRiskGatePolicyStatus(
  value:
    unknown,
): value is RiskGatePolicyStatus {
  return includesString(
    RISK_GATE_POLICY_STATUSES,
    value,
  );
}


export function isRiskGateUnknownPolicy(
  value:
    unknown,
): value is RiskGateUnknownPolicy {
  return includesString(
    RISK_GATE_UNKNOWN_POLICIES,
    value,
  );
}


export function isRiskConsequenceLevel(
  value:
    unknown,
): value is RiskConsequenceLevel {
  return includesString(
    RISK_CONSEQUENCE_LEVELS,
    value,
  );
}


/**
 * Decision helpers.
 */
export function isRiskGateAllowed(
  decision:
    RiskGateDecision,
): boolean {
  assertRiskGateDecision(
    decision,
  );

  return decision.outcome
    === "allowed";
}


export function isRiskGateDenied(
  decision:
    RiskGateDecision,
): boolean {
  assertRiskGateDecision(
    decision,
  );

  return decision.outcome
    === "denied";
}


export function isRiskGateDeferred(
  decision:
    RiskGateDecision,
): boolean {
  assertRiskGateDecision(
    decision,
  );

  return decision.outcome
    === "deferred";
}


export function isRiskGateReviewRequired(
  decision:
    RiskGateDecision,
): boolean {
  assertRiskGateDecision(
    decision,
  );

  return decision.outcome
    === "review-required";
}


/**
 * Compare consequence levels.
 */
export function compareConsequenceLevels(
  first:
    RiskConsequenceLevel,

  second:
    RiskConsequenceLevel,
):
  | -1
  | 0
  | 1 {
  if (
    !isRiskConsequenceLevel(
      first,
    )
    || !isRiskConsequenceLevel(
      second,
    )
  ) {
    throw gateError(
      "INVALID_RISK_CONSEQUENCE",
      "Cannot compare unsupported consequence levels.",
    );
  }

  const left =
    RISK_CONSEQUENCE_LEVELS
      .indexOf(
        first,
      );

  const right =
    RISK_CONSEQUENCE_LEVELS
      .indexOf(
        second,
      );

  if (
    left === right
  ) {
    return 0;
  }

  return left > right
    ? 1
    : -1;
}


/**
 * Return the greater consequence level.
 */
export function maximumConsequenceLevel(
  first:
    RiskConsequenceLevel,

  second:
    RiskConsequenceLevel,
): RiskConsequenceLevel {
  return compareConsequenceLevels(
    first,
    second,
  ) >= 0
    ? first
    : second;
}


/**
 * Handle unresolved classification according to explicit policy.
 */
function unresolvedDecision(
  base:
    Omit<
      RiskGateDecision,
      | "outcome"
      | "reason"
      | "reviewId"
    >,

  policy:
    RiskGatePolicy,

  review:
    RiskGateReview
    | undefined,
): RiskGateDecision {
  if (
    policy.unknownRisk === "deny"
  ) {
    return freezeDecision({
      ...base,

      outcome:
        "denied",

      reason:
        "unresolved-risk-denied-by-policy",
    });
  }

  if (
    policy.unknownRisk === "review"
  ) {
    if (
      review?.status === "rejected"
    ) {
      return freezeDecision({
        ...base,

        outcome:
          "denied",

        reason:
          "unresolved-risk-review-rejected",

        reviewId:
          review.id,
      });
    }

    /*
     * Approval does not erase unresolved risk. A future policy may define
     * an explicit reviewed-unknown allowance, but this canonical gate
     * remains fail-closed.
     */
    return freezeDecision({
      ...base,

      outcome:
        "review-required",

      reason:
        review?.status === "approved"
          ? "unresolved-risk-remains-after-review"
          : "unresolved-risk-requires-review",

      ...(review !== undefined
        ? {
            reviewId:
              review.id,
          }
        : {}),
    });
  }

  return freezeDecision({
    ...base,

    outcome:
      "deferred",

    reason:
      "unresolved-risk-deferred",
  });
}


/**
 * Return whether explicit review is required.
 */
function requiresReview(
  request:
    RiskGateRequest,

  policy:
    RiskGatePolicy,
): boolean {
  if (
    policy.reviewIrreversible
    && !request.reversible
  ) {
    return true;
  }

  if (
    policy.review.riskLevel
    !== undefined
    && isAtOrAboveRiskLevel(
      request.classification.level,
      policy.review.riskLevel,
    )
  ) {
    return true;
  }

  if (
    policy.review.consequenceLevel
    !== undefined
    && compareConsequenceLevels(
      request.effectiveConsequence,
      policy.review
        .consequenceLevel,
    ) >= 0
  ) {
    return true;
  }

  return policy.review.domains
    .some(
      domain =>
        request.classification
          .domains
          .some(
            assessment =>
              assessment.domain
              === domain,
          ),
    );
}


/**
 * Compare one known risk level against a known threshold.
 */
function isAtOrAboveRiskLevel(
  level:
    RiskLevel,

  threshold:
    Exclude<
      RiskLevel,
      "unknown"
    >,
): boolean {
  if (
    level === "unknown"
  ) {
    return false;
  }

  const comparison =
    compareRiskLevels(
      level,
      threshold,
    );

  return comparison !== undefined
    && comparison >= 0;
}


/**
 * Validate construction.
 */
function validateOptions(
  options:
    CreateRiskGateOptions,
): void {
  if (
    !isOrdinaryRecord(
      options,
    )
  ) {
    throw gateError(
      "INVALID_RISK_GATE_OPTIONS",
      "Risk-gate options must be an ordinary object.",
    );
  }

  validatePolicy(
    options.policy,
  );

  validateAttribution(
    options.attribution,
  );
}


/**
 * Validate gate request.
 */
function validateRequest(
  request:
    RiskGateRequest,
): void {
  if (
    !isOrdinaryRecord(
      request,
    )
  ) {
    throw gateError(
      "INVALID_RISK_GATE_REQUEST",
      "Risk-gate request must be an ordinary object.",
    );
  }

  validateRequiredString(
    request.id,
    "riskGateRequest.id",
  );

  assertRiskClassification(
    request.classification,
  );

  if (
    !isRiskConsequenceLevel(
      request.declaredConsequence,
    )
    || !isRiskConsequenceLevel(
      request.effectiveConsequence,
    )
  ) {
    throw gateError(
      "INVALID_RISK_CONSEQUENCE",
      "Risk-gate request has an unsupported consequence level.",
      "riskGateRequest",
    );
  }

  if (
    typeof request.reversible
    !== "boolean"
  ) {
    throw gateError(
      "INVALID_RISK_GATE_VALUE",
      "Risk-gate reversibility must be boolean.",
      "riskGateRequest.reversible",
    );
  }

  validateStringCollection(
    request.surfaces,
    "riskGateRequest.surfaces",
  );

  if (
    request.surfaces.length === 0
  ) {
    throw gateError(
      "EMPTY_RISK_SURFACES",
      "Risk-gate request requires at least one consequence surface.",
      "riskGateRequest.surfaces",
    );
  }

  if (
    request.review !== undefined
  ) {
    validateReview(
      request.review,
    );
  }

  validateTimestamp(
    request.requestedAt,
    "riskGateRequest.requestedAt",
  );

  if (
    Date.parse(
      request.classification
        .classifiedAt,
    ) > Date.parse(
      request.requestedAt,
    )
  ) {
    throw gateError(
      "CLASSIFICATION_AFTER_GATE_REQUEST",
      "Risk classification cannot occur after its gate request.",
      "riskGateRequest.classification",
    );
  }
}


/**
 * Validate gate policy.
 */
function validatePolicy(
  policy:
    RiskGatePolicy,
): void {
  if (
    !isOrdinaryRecord(
      policy,
    )
  ) {
    throw gateError(
      "INVALID_RISK_GATE_POLICY",
      "Risk-gate policy must be an ordinary object.",
    );
  }

  validateRequiredString(
    policy.id,
    "riskGatePolicy.id",
  );

  validateVersion(
    policy.version,
    "riskGatePolicy.version",
  );

  if (
    !isRiskGatePolicyStatus(
      policy.status,
    )
  ) {
    throw gateError(
      "INVALID_RISK_GATE_POLICY_STATUS",
      "Risk-gate policy has an unsupported status.",
      "riskGatePolicy.status",
    );
  }

  if (
    !isRiskLevel(
      policy.maximumRiskLevel,
    )
    || (policy.maximumRiskLevel as string)
    === "unknown"
  ) {
    throw gateError(
      "INVALID_RISK_GATE_LEVEL",
      "Risk-gate maximum level must be a known risk level.",
      "riskGatePolicy.maximumRiskLevel",
    );
  }

  if (
    !isRiskConsequenceLevel(
      policy.maximumConsequenceLevel,
    )
  ) {
    throw gateError(
      "INVALID_RISK_CONSEQUENCE",
      "Risk-gate policy has an unsupported consequence boundary.",
      "riskGatePolicy.maximumConsequenceLevel",
    );
  }

  if (
    !isRiskGateUnknownPolicy(
      policy.unknownRisk,
    )
  ) {
    throw gateError(
      "INVALID_RISK_GATE_UNKNOWN_POLICY",
      "Risk-gate policy has unsupported unknown-risk handling.",
      "riskGatePolicy.unknownRisk",
    );
  }

  validateRiskDomains(
    policy.blockedDomains,
    "riskGatePolicy.blockedDomains",
  );

  if (
    !isRiskLevel(
      policy.blockedDomainLevel,
    )
    || (policy.blockedDomainLevel as string)
    === "unknown"
  ) {
    throw gateError(
      "INVALID_RISK_GATE_LEVEL",
      "Blocked-domain threshold must be a known risk level.",
      "riskGatePolicy.blockedDomainLevel",
    );
  }

  validateReviewRule(
    policy.review,
  );

  if (
    typeof policy.reviewIrreversible
    !== "boolean"
  ) {
    throw gateError(
      "INVALID_RISK_GATE_VALUE",
      "reviewIrreversible must be boolean.",
      "riskGatePolicy.reviewIrreversible",
    );
  }

  validateTimestamp(
    policy.validFrom,
    "riskGatePolicy.validFrom",
  );

  if (
    policy.validUntil !== undefined
  ) {
    validateTimestamp(
      policy.validUntil,
      "riskGatePolicy.validUntil",
    );

    if (
      Date.parse(
        policy.validUntil,
      ) <= Date.parse(
        policy.validFrom,
      )
    ) {
      throw gateError(
        "INVALID_RISK_GATE_POLICY_VALIDITY",
        "Risk-gate policy validity must extend beyond validFrom.",
        "riskGatePolicy.validUntil",
      );
    }
  }
}


/**
 * Validate review rule.
 */
function validateReviewRule(
  value:
    unknown,
): asserts value is RiskGateReviewRule {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw gateError(
      "INVALID_RISK_GATE_REVIEW_RULE",
      "Risk-gate review rule must be an ordinary object.",
    );
  }

  if (
    value.riskLevel !== undefined
    && (
      !isRiskLevel(
        value.riskLevel,
      )
      || value.riskLevel
      === "unknown"
    )
  ) {
    throw gateError(
      "INVALID_RISK_GATE_LEVEL",
      "Review risk threshold must be a known risk level.",
      "riskGatePolicy.review.riskLevel",
    );
  }

  if (
    value.consequenceLevel
    !== undefined
    && !isRiskConsequenceLevel(
      value.consequenceLevel,
    )
  ) {
    throw gateError(
      "INVALID_RISK_CONSEQUENCE",
      "Review consequence threshold is unsupported.",
      "riskGatePolicy.review.consequenceLevel",
    );
  }

  validateRiskDomains(
    value.domains,
    "riskGatePolicy.review.domains",
  );
}


/**
 * Validate review evidence.
 */
function validateReview(
  review:
    RiskGateReview,
): void {
  if (
    !isOrdinaryRecord(
      review,
    )
  ) {
    throw gateError(
      "INVALID_RISK_GATE_REVIEW",
      "Risk-gate review must be an ordinary object.",
    );
  }

  validateRequiredString(
    review.id,
    "riskGateReview.id",
  );

  if (
    review.status !== "approved"
    && review.status !== "rejected"
    && review.status !== "pending"
  ) {
    throw gateError(
      "INVALID_RISK_GATE_REVIEW_STATUS",
      "Risk-gate review has an unsupported status.",
      "riskGateReview.status",
    );
  }

  validateRequiredString(
    review.reviewerId,
    "riskGateReview.reviewerId",
  );

  validateTimestamp(
    review.reviewedAt,
    "riskGateReview.reviewedAt",
  );

  validateStringCollection(
    review.evidenceIds,
    "riskGateReview.evidenceIds",
  );

  if (
    review.status !== "pending"
    && review.evidenceIds.length
    === 0
  ) {
    throw gateError(
      "COMPLETED_REVIEW_WITHOUT_EVIDENCE",
      "Completed risk review requires attributable evidence.",
      "riskGateReview.evidenceIds",
    );
  }
}


/**
 * Validate attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is RiskGateAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw gateError(
      "INVALID_RISK_GATE_ATTRIBUTION",
      "Risk-gate attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "riskGateAttribution.observerContextId",
  );

  if (
    value.operationId !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "riskGateAttribution.operationId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "riskGateAttribution.contextId",
    );
  }
}


/**
 * Return whether policy is current.
 */
function isPolicyCurrent(
  policy:
    RiskGatePolicy,

  at:
    string,
): boolean {
  if (
    policy.status !== "active"
  ) {
    return false;
  }

  const time =
    Date.parse(
      at,
    );

  return (
    time >= Date.parse(
      policy.validFrom,
    )
    && (
      policy.validUntil
      === undefined
      || time < Date.parse(
        policy.validUntil,
      )
    )
  );
}


/**
 * Freeze a gate decision.
 */
function freezeDecision(
  value:
    RiskGateDecision,
): RiskGateDecision {
  assertRiskGateDecision(
    value,
  );

  return deepFreeze({
    ...value,

    surfaces:
      frozenStrings(
        value.surfaces,
      ),

    evidenceIds:
      frozenStrings(
        value.evidenceIds,
      ),

    unknowns:
      frozenStrings(
        value.unknowns,
      ),

    conflicts:
      frozenStrings(
        value.conflicts,
      ),
  });
}


/**
 * Freeze policy.
 */
function freezePolicy(
  policy:
    RiskGatePolicy,
): RiskGatePolicy {
  return deepFreeze({
    ...policy,

    blockedDomains:
      Object.freeze([
        ...policy.blockedDomains,
      ]),

    review:
      Object.freeze({
        ...policy.review,

        domains:
          Object.freeze([
            ...policy.review.domains,
          ]),
      }),
  });
}


/**
 * Freeze attribution.
 */
function freezeAttribution(
  value:
    RiskGateAttribution,
): RiskGateAttribution {
  return Object.freeze({
    observerContextId:
      value.observerContextId,

    ...(value.operationId
      !== undefined
      ? {
          operationId:
            value.operationId,
        }
      : {}),

    ...(value.contextId
      !== undefined
      ? {
          contextId:
            value.contextId,
        }
      : {}),
  });
}


/**
 * Create runtime.
 */
function createRuntime(
  input:
    Partial<
      RiskGateRuntime
    >
    | undefined,
): RiskGateRuntime {
  const runtime:
    RiskGateRuntime = {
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
    "riskGate.runtime.now",
  );

  validateRequiredString(
    runtime.createId(
      "risk_gate",
    ),
    "riskGate.runtime.createId",
  );

  return Object.freeze(
    runtime,
  );
}


/**
 * Gate structural failure vocabulary.
 *
 * Denied, deferred, and review-required outcomes are not errors.
 */
export type RiskGateErrorCode =
  | "INVALID_RISK_GATE_OPTIONS"
  | "INVALID_RISK_GATE_REQUEST"
  | "INVALID_RISK_GATE_POLICY"
  | "INVALID_RISK_GATE_POLICY_STATUS"
  | "INVALID_RISK_GATE_UNKNOWN_POLICY"
  | "INVALID_RISK_GATE_REVIEW_RULE"
  | "INVALID_RISK_GATE_REVIEW"
  | "INVALID_RISK_GATE_REVIEW_STATUS"
  | "COMPLETED_REVIEW_WITHOUT_EVIDENCE"
  | "INVALID_RISK_GATE_DECISION"
  | "INVALID_RISK_GATE_DECISION_TYPE"
  | "INVALID_RISK_GATE_OUTCOME"
  | "INVALID_RISK_GATE_LEVEL"
  | "INVALID_RISK_CONSEQUENCE"
  | "EFFECTIVE_CONSEQUENCE_BELOW_DECLARED"
  | "EMPTY_RISK_SURFACES"
  | "CLASSIFICATION_AFTER_GATE_REQUEST"
  | "ALLOWED_GATE_WITH_UNRESOLVED_RISK"
  | "RISK_GATE_NOT_ALLOWED"
  | "INVALID_RISK_GATE_ATTRIBUTION"
  | "INVALID_RISK_GATE_POLICY_VALIDITY"
  | "INVALID_RISK_GATE_VERSION"
  | "INVALID_RISK_GATE_TIMESTAMP"
  | "INVALID_RISK_GATE_VALUE"
  | "DUPLICATE_RISK_GATE_VALUE";


export interface RiskGateErrorOptions {
  readonly code:
    RiskGateErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical gate structural failure.
 */
export class RiskGateError
  extends Error {

  readonly code:
    RiskGateErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      RiskGateErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "RiskGateError";

    this.code =
      options.code;

    if (
      options.path !== undefined
    ) {
      this.path =
        options.path;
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
 * Construct bounded gate error.
 */
function gateError(
  code:
    RiskGateErrorCode,

  message:
    string,

  path?:
    string,
): RiskGateError {
  return new RiskGateError({
    code,
    message,

    ...(path !== undefined
      ? {
          path,
        }
      : {}),
  });
}


/**
 * Validate risk-domain collection.
 */
function validateRiskDomains(
  value:
    unknown,

  path:
    string,
): asserts value is readonly RiskDomain[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw gateError(
      "INVALID_RISK_GATE_VALUE",
      `${path} must be an array.`,
      path,
    );
  }

  for (
    const domain
    of value
  ) {
    if (
      !isRiskDomain(
        domain,
      )
    ) {
      throw gateError(
        "INVALID_RISK_GATE_VALUE",
        `${path} contains an unsupported risk domain.`,
        path,
      );
    }
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
  );
}


/**
 * Validate semantic version.
 */
function validateVersion(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  if (
    typeof value !== "string"
    || !/^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(
      value,
    )
  ) {
    throw gateError(
      "INVALID_RISK_GATE_VERSION",
      `${path} must use semantic version structure.`,
      path,
    );
  }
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
    throw gateError(
      "INVALID_RISK_GATE_VALUE",
      `${path} must be an array.`,
      path,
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
    throw gateError(
      "INVALID_RISK_GATE_VALUE",
      `${path} cannot be empty.`,
      path,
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
    throw gateError(
      "INVALID_RISK_GATE_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


/**
 * Ensure values are unique.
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
    validateRequiredString(
      value,
      path,
    );

    if (
      seen.has(
        value,
      )
    ) {
      throw gateError(
        "DUPLICATE_RISK_GATE_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
    );
  }
}


/**
 * Immutable de-duplicated strings.
 */
function uniqueStrings(
  values:
    readonly string[],
): readonly string[] {
  return Object.freeze([
    ...new Set(
      values,
    ),
  ]);
}


/**
 * Copy and freeze strings.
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
  vocabulary:
    T,

  value:
    unknown,
): value is T[number] {
  return (
    typeof value === "string"
    && (
      vocabulary as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Ordinary-object guard.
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
 * Freeze ordinary gate-owned values.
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
