/**
 * NIMMS / OpenLoop OpenRisk
 * Canonical risk escalation.
 *
 * A RiskEscalation records an explicit policy-driven change in handling
 * posture for one RiskClassification.
 *
 * Escalation may:
 *
 *   - retain the classified risk level;
 *   - raise the effective risk level;
 *   - require review;
 *   - require immediate intervention;
 *   - defer further handling when information is unresolved.
 *
 * It records:
 *
 *   - the source classification;
 *   - the escalation policy;
 *   - matched escalation rules;
 *   - original and effective risk levels;
 *   - original and effective consequence levels;
 *   - escalation outcome and rationale;
 *   - evidence, assumptions, unknowns, and conflicts;
 *   - attribution and evaluation time.
 *
 * It does NOT:
 *
 *   - rewrite the source classification;
 *   - lower classified risk;
 *   - silently resolve unknown risk;
 *   - propagate risk between subjects;
 *   - perform review;
 *   - evaluate IAM authority;
 *   - make the final execution-gate decision;
 *   - execute an operation;
 *   - invoke SAI;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   classification          != escalation
 *   escalation evaluated    != escalation required
 *   risk escalation         != consequence escalation
 *   effective risk          >= classified risk
 *   effective consequence   >= declared consequence
 *   review required         != review completed
 *   intervention required   != intervention performed
 *   deferred                != denied
 *   escalated               != prohibited
 *   not escalated           != safe
 *   escalation outcome      != execution decision
 */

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
  maximumRiskLevel,
} from "./classification";

import type {
  RiskConsequenceLevel,
} from "./gate";

import {
  compareConsequenceLevels,
  isRiskConsequenceLevel,
  maximumConsequenceLevel,
} from "./gate";


/**
 * Structural discriminator.
 */
export const RISK_ESCALATION_TYPE =
  "openloop-risk-escalation" as const;


/**
 * Stable escalation identity.
 */
export type RiskEscalationId =
  string;


/**
 * Escalation outcomes.
 *
 * `retained`
 *     No stronger handling posture was selected.
 *
 * `escalated`
 *     Risk or consequence was raised by matched policy rules.
 *
 * `review-required`
 *     Escalation policy requires explicit review.
 *
 * `intervention-required`
 *     Escalation policy requires immediate external intervention.
 *
 * `deferred`
 *     Escalation cannot be safely determined from available structure.
 */
export const RISK_ESCALATION_OUTCOMES =
  Object.freeze([
    "retained",
    "escalated",
    "review-required",
    "intervention-required",
    "deferred",
  ] as const);


export type RiskEscalationOutcome =
  typeof RISK_ESCALATION_OUTCOMES[number];


/**
 * Escalation policy lifecycle.
 */
export const RISK_ESCALATION_POLICY_STATUSES =
  Object.freeze([
    "draft",
    "active",
    "expired",
    "superseded",
    "retired",
    "historical",
  ] as const);


export type RiskEscalationPolicyStatus =
  typeof RISK_ESCALATION_POLICY_STATUSES[number];


/**
 * Rule effects.
 *
 * Effects remain explicit and composable. Matching a rule does not
 * itself execute review, intervention, or gating.
 */
export const RISK_ESCALATION_EFFECTS =
  Object.freeze([
    "raise-risk",
    "raise-consequence",
    "require-review",
    "require-intervention",
    "defer",
  ] as const);


export type RiskEscalationEffect =
  typeof RISK_ESCALATION_EFFECTS[number];


/**
 * Unknown-risk handling.
 *
 * Unknown risk can never be silently treated as a known lower level.
 */
export const RISK_ESCALATION_UNKNOWN_POLICIES =
  Object.freeze([
    "defer",
    "require-review",
    "require-intervention",
  ] as const);


export type RiskEscalationUnknownPolicy =
  typeof RISK_ESCALATION_UNKNOWN_POLICIES[number];


/**
 * One escalation rule.
 *
 * All supplied matching criteria must be satisfied.
 *
 * Omitted criteria impose no restriction.
 */
export interface RiskEscalationRule {
  readonly id:
    string;

  readonly minimumRiskLevel?:
    Exclude<
      RiskLevel,
      "unknown"
    >;

  readonly minimumConsequenceLevel?:
    RiskConsequenceLevel;

  readonly domains:
    readonly RiskDomain[];

  /**
   * Match when at least one source-classification unknown contains one
   * of these exact values.
   */
  readonly unknowns:
    readonly string[];

  /**
   * Match when at least one source-classification conflict contains one
   * of these exact values.
   */
  readonly conflicts:
    readonly string[];

  readonly effect:
    RiskEscalationEffect;

  /**
   * Required for raise-risk.
   */
  readonly targetRiskLevel?:
    Exclude<
      RiskLevel,
      "unknown"
    >;

  /**
   * Required for raise-consequence.
   */
  readonly targetConsequenceLevel?:
    RiskConsequenceLevel;

  readonly reason:
    string;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Input accepted for one escalation rule.
 */
export interface CreateRiskEscalationRuleInput {
  readonly id:
    string;

  readonly minimumRiskLevel?:
    Exclude<
      RiskLevel,
      "unknown"
    >;

  readonly minimumConsequenceLevel?:
    RiskConsequenceLevel;

  readonly domains?:
    readonly RiskDomain[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly effect:
    RiskEscalationEffect;

  readonly targetRiskLevel?:
    Exclude<
      RiskLevel,
      "unknown"
    >;

  readonly targetConsequenceLevel?:
    RiskConsequenceLevel;

  readonly reason:
    string;

  readonly evidenceIds?:
    readonly string[];
}


/**
 * Canonical escalation policy.
 */
export interface RiskEscalationPolicy {
  readonly id:
    string;

  readonly version:
    string;

  readonly status:
    RiskEscalationPolicyStatus;

  readonly unknownRisk:
    RiskEscalationUnknownPolicy;

  readonly rules:
    readonly RiskEscalationRule[];

  readonly validFrom:
    string;

  readonly validUntil?:
    string;
}


/**
 * Escalation attribution.
 */
export interface RiskEscalationAttribution {
  readonly observerContextId:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;
}


/**
 * Escalation request.
 *
 * Declared consequence remains independent from operational risk.
 */
export interface RiskEscalationRequest {
  readonly id:
    string;

  readonly classification:
    RiskClassification;

  readonly declaredConsequence:
    RiskConsequenceLevel;

  /**
   * Optional upstream effective consequence, such as a consequence
   * produced by propagation.
   *
   * It may equal or exceed declared consequence but may never lower it.
   */
  readonly currentEffectiveConsequence?:
    RiskConsequenceLevel;

  readonly requestedAt:
    string;
}


/**
 * One matched-rule record.
 */
export interface RiskEscalationMatch {
  readonly ruleId:
    string;

  readonly effect:
    RiskEscalationEffect;

  readonly reason:
    string;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Canonical immutable escalation result.
 */
export interface RiskEscalation {
  readonly id:
    RiskEscalationId;

  readonly type:
    typeof RISK_ESCALATION_TYPE;

  readonly requestId:
    string;

  readonly classificationId:
    string;

  readonly policyId:
    string;

  readonly policyVersion:
    string;

  readonly outcome:
    RiskEscalationOutcome;

  readonly originalRiskLevel:
    RiskLevel;

  readonly effectiveRiskLevel:
    RiskLevel;

  readonly declaredConsequence:
    RiskConsequenceLevel;

  readonly effectiveConsequence:
    RiskConsequenceLevel;

  readonly matches:
    readonly RiskEscalationMatch[];

  readonly reasons:
    readonly string[];

  readonly evidenceIds:
    readonly string[];

  readonly assumptions:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly attribution:
    RiskEscalationAttribution;

  readonly escalatedAt:
    string;
}


/**
 * Escalation runtime.
 */
export interface RiskEscalationRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Escalator construction options.
 */
export interface CreateRiskEscalatorOptions {
  readonly policy:
    RiskEscalationPolicy;

  readonly attribution:
    RiskEscalationAttribution;

  readonly runtime?:
    Partial<
      RiskEscalationRuntime
    >;
}


/**
 * Public escalation boundary.
 */
export interface RiskEscalator {
  evaluate(
    request:
      RiskEscalationRequest,
  ): RiskEscalation;
}


/**
 * Create one deterministic risk escalator.
 *
 * Rule combination is monotonic:
 *
 *   - risk levels may only rise;
 *   - consequence levels may only rise;
 *   - defer outranks ordinary escalation;
 *   - intervention outranks review;
 *   - review outranks ordinary escalation.
 */
export function createRiskEscalator(
  options:
    CreateRiskEscalatorOptions,
): RiskEscalator {
  validateOptions(
    options,
  );

  const policy =
    freezePolicy(
      options.policy,
    );

  const attribution =
    freezeAttribution(
      options.attribution,
    );

  const runtime =
    createRuntime(
      options.runtime,
    );

  return Object.freeze({
    evaluate(
      request:
        RiskEscalationRequest,
    ): RiskEscalation {
      validateRequest(
        request,
      );

      const escalatedAt =
        runtime.now();

      validateTimestamp(
        escalatedAt,
        "riskEscalation.escalatedAt",
      );

      const baseConsequence =
        request.currentEffectiveConsequence
        ?? request.declaredConsequence;

      if (
        compareConsequenceLevels(
          baseConsequence,
          request.declaredConsequence,
        ) < 0
      ) {
        throw escalationError(
          "EFFECTIVE_CONSEQUENCE_BELOW_DECLARED",
          "Current effective consequence cannot be lower than declared consequence.",
          "riskEscalationRequest.currentEffectiveConsequence",
        );
      }

      if (
        !isPolicyCurrent(
          policy,
          escalatedAt,
        )
      ) {
        return freezeEscalation({
          id:
            runtime.createId(
              "risk_escalation",
            ),

          type:
            RISK_ESCALATION_TYPE,

          requestId:
            request.id,

          classificationId:
            request.classification.id,

          policyId:
            policy.id,

          policyVersion:
            policy.version,

          outcome:
            "deferred",

          originalRiskLevel:
            request.classification.level,

          effectiveRiskLevel:
            request.classification.level,

          declaredConsequence:
            request.declaredConsequence,

          effectiveConsequence:
            baseConsequence,

          matches:
            Object.freeze([]),

          reasons:
            Object.freeze([
              "risk-escalation-policy-not-current",
            ]),

          evidenceIds:
            request.classification
              .evidenceIds,

          assumptions:
            request.classification
              .assumptions,

          unknowns:
            uniqueStrings([
              ...request.classification
                .unknowns,
              "Risk escalation policy is not current.",
            ]),

          conflicts:
            request.classification
              .conflicts,

          attribution,

          escalatedAt,
        });
      }

      if (
        !isRiskClassificationCurrent(
          request.classification,
          escalatedAt,
        )
      ) {
        return freezeEscalation({
          id:
            runtime.createId(
              "risk_escalation",
            ),

          type:
            RISK_ESCALATION_TYPE,

          requestId:
            request.id,

          classificationId:
            request.classification.id,

          policyId:
            policy.id,

          policyVersion:
            policy.version,

          outcome:
            "deferred",

          originalRiskLevel:
            request.classification.level,

          effectiveRiskLevel:
            request.classification.level,

          declaredConsequence:
            request.declaredConsequence,

          effectiveConsequence:
            baseConsequence,

          matches:
            Object.freeze([]),

          reasons:
            Object.freeze([
              "risk-classification-not-current",
            ]),

          evidenceIds:
            request.classification
              .evidenceIds,

          assumptions:
            request.classification
              .assumptions,

          unknowns:
            uniqueStrings([
              ...request.classification
                .unknowns,
              "Risk classification is not current.",
            ]),

          conflicts:
            request.classification
              .conflicts,

          attribution,

          escalatedAt,
        });
      }

      if (
        hasUnresolvedRiskClassification(
          request.classification,
        )
      ) {
        return unresolvedEscalation({
          request,
          policy,
          attribution,
          runtime,
          escalatedAt,
          baseConsequence,
        });
      }

      const matchedRules =
        policy.rules.filter(
          rule =>
            matchesRule(
              rule,
              request,
              baseConsequence,
            ),
        );

      let effectiveRisk =
        request.classification.level;

      let effectiveConsequence =
        baseConsequence;

      for (
        const rule
        of matchedRules
      ) {
        if (
          rule.effect === "raise-risk"
        ) {
          effectiveRisk =
            maximumRiskLevel(
              effectiveRisk,
              rule.targetRiskLevel
              as Exclude<
                RiskLevel,
                "unknown"
              >,
            );
        }

        if (
          rule.effect
          === "raise-consequence"
        ) {
          effectiveConsequence =
            maximumConsequenceLevel(
              effectiveConsequence,
              rule.targetConsequenceLevel
              as RiskConsequenceLevel,
            );
        }
      }

      const effects =
        new Set(
          matchedRules.map(
            rule =>
              rule.effect,
          ),
        );

      const outcome:
        RiskEscalationOutcome =
        effects.has(
          "defer",
        )
          ? "deferred"
          : effects.has(
              "require-intervention",
            )
            ? "intervention-required"
            : effects.has(
                "require-review",
              )
              ? "review-required"
              : (
                  compareKnownRiskLevels(
                    effectiveRisk,
                    request.classification
                      .level,
                  ) > 0
                  || compareConsequenceLevels(
                    effectiveConsequence,
                    baseConsequence,
                  ) > 0
                )
                ? "escalated"
                : "retained";

      const matches =
        Object.freeze(
          matchedRules.map(
            rule =>
              Object.freeze({
                ruleId:
                  rule.id,

                effect:
                  rule.effect,

                reason:
                  rule.reason,

                evidenceIds:
                  rule.evidenceIds,
              }),
          ),
        );

      return freezeEscalation({
        id:
          runtime.createId(
            "risk_escalation",
          ),

        type:
          RISK_ESCALATION_TYPE,

        requestId:
          request.id,

        classificationId:
          request.classification.id,

        policyId:
          policy.id,

        policyVersion:
          policy.version,

        outcome,

        originalRiskLevel:
          request.classification.level,

        effectiveRiskLevel:
          effectiveRisk,

        declaredConsequence:
          request.declaredConsequence,

        effectiveConsequence,

        matches,

        reasons:
          matchedRules.length > 0
            ? uniqueStrings(
                matchedRules.map(
                  rule =>
                    rule.reason,
                ),
              )
            : Object.freeze([
                "no-escalation-rule-matched",
              ]),

        evidenceIds:
          uniqueStrings([
            ...request.classification
              .evidenceIds,

            ...matchedRules.flatMap(
              rule =>
                rule.evidenceIds,
            ),
          ]),

        assumptions:
          request.classification
            .assumptions,

        unknowns:
          request.classification
            .unknowns,

        conflicts:
          request.classification
            .conflicts,

        attribution,

        escalatedAt,
      });
    },
  });
}


/**
 * Validate an escalation crossing service, repository, transport,
 * OpenLoop, or test boundaries.
 */
export function assertRiskEscalation(
  value:
    unknown,
): asserts value is RiskEscalation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw escalationError(
      "INVALID_RISK_ESCALATION",
      "Risk escalation must be an ordinary object.",
    );
  }

  if (
    value.type !== RISK_ESCALATION_TYPE
  ) {
    throw escalationError(
      "INVALID_RISK_ESCALATION_TYPE",
      "Risk escalation has an invalid type discriminator.",
      "riskEscalation.type",
    );
  }

  validateRequiredString(
    value.id,
    "riskEscalation.id",
  );

  validateRequiredString(
    value.requestId,
    "riskEscalation.requestId",
  );

  validateRequiredString(
    value.classificationId,
    "riskEscalation.classificationId",
  );

  validateRequiredString(
    value.policyId,
    "riskEscalation.policyId",
  );

  validateVersion(
    value.policyVersion,
    "riskEscalation.policyVersion",
  );

  if (
    !isRiskEscalationOutcome(
      value.outcome,
    )
  ) {
    throw escalationError(
      "INVALID_RISK_ESCALATION_OUTCOME",
      "Risk escalation has an unsupported outcome.",
      "riskEscalation.outcome",
    );
  }

  if (
    !isRiskLevel(
      value.originalRiskLevel,
    )
    || !isRiskLevel(
      value.effectiveRiskLevel,
    )
  ) {
    throw escalationError(
      "INVALID_RISK_ESCALATION_LEVEL",
      "Risk escalation contains an unsupported risk level.",
      "riskEscalation",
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
    throw escalationError(
      "INVALID_RISK_ESCALATION_CONSEQUENCE",
      "Risk escalation contains an unsupported consequence level.",
      "riskEscalation",
    );
  }

  validateMatches(
    value.matches,
  );

  validateStringCollection(
    value.reasons,
    "riskEscalation.reasons",
  );

  if (
    value.reasons.length === 0
  ) {
    throw escalationError(
      "RISK_ESCALATION_WITHOUT_REASON",
      "Risk escalation requires at least one reason.",
      "riskEscalation.reasons",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "riskEscalation.evidenceIds",
  );

  validateStringCollection(
    value.assumptions,
    "riskEscalation.assumptions",
  );

  validateStringCollection(
    value.unknowns,
    "riskEscalation.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "riskEscalation.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.escalatedAt,
    "riskEscalation.escalatedAt",
  );

  validateEscalationSemantics(
    value as unknown as
      RiskEscalation,
  );
}


/**
 * Non-throwing escalation guard.
 */
export function isRiskEscalation(
  value:
    unknown,
): value is RiskEscalation {
  try {
    assertRiskEscalation(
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
export function isRiskEscalationOutcome(
  value:
    unknown,
): value is RiskEscalationOutcome {
  return includesString(
    RISK_ESCALATION_OUTCOMES,
    value,
  );
}


export function isRiskEscalationPolicyStatus(
  value:
    unknown,
): value is RiskEscalationPolicyStatus {
  return includesString(
    RISK_ESCALATION_POLICY_STATUSES,
    value,
  );
}


export function isRiskEscalationEffect(
  value:
    unknown,
): value is RiskEscalationEffect {
  return includesString(
    RISK_ESCALATION_EFFECTS,
    value,
  );
}


export function isRiskEscalationUnknownPolicy(
  value:
    unknown,
): value is RiskEscalationUnknownPolicy {
  return includesString(
    RISK_ESCALATION_UNKNOWN_POLICIES,
    value,
  );
}


/**
 * Escalation outcome helpers.
 */
export function isRiskEscalated(
  escalation:
    RiskEscalation,
): boolean {
  assertRiskEscalation(
    escalation,
  );

  return escalation.outcome
    === "escalated";
}


export function isRiskEscalationReviewRequired(
  escalation:
    RiskEscalation,
): boolean {
  assertRiskEscalation(
    escalation,
  );

  return escalation.outcome
    === "review-required";
}


export function isRiskInterventionRequired(
  escalation:
    RiskEscalation,
): boolean {
  assertRiskEscalation(
    escalation,
  );

  return escalation.outcome
    === "intervention-required";
}


export function isRiskEscalationDeferred(
  escalation:
    RiskEscalation,
): boolean {
  assertRiskEscalation(
    escalation,
  );

  return escalation.outcome
    === "deferred";
}


/**
 * Return whether escalation changed either effective boundary.
 */
export function didRiskBoundaryIncrease(
  escalation:
    RiskEscalation,
): boolean {
  assertRiskEscalation(
    escalation,
  );

  return (
    compareKnownRiskLevels(
      escalation.effectiveRiskLevel,
      escalation.originalRiskLevel,
    ) > 0
    || compareConsequenceLevels(
      escalation.effectiveConsequence,
      escalation.declaredConsequence,
    ) > 0
  );
}


/**
 * Handle unresolved classifications according to policy.
 */
function unresolvedEscalation(
  input:
    {
      readonly request:
        RiskEscalationRequest;

      readonly policy:
        RiskEscalationPolicy;

      readonly attribution:
        RiskEscalationAttribution;

      readonly runtime:
        RiskEscalationRuntime;

      readonly escalatedAt:
        string;

      readonly baseConsequence:
        RiskConsequenceLevel;
    },
): RiskEscalation {
  const outcome:
    RiskEscalationOutcome =
    input.policy.unknownRisk
    === "require-intervention"
      ? "intervention-required"
      : input.policy.unknownRisk
        === "require-review"
        ? "review-required"
        : "deferred";

  return freezeEscalation({
    id:
      input.runtime.createId(
        "risk_escalation",
      ),

    type:
      RISK_ESCALATION_TYPE,

    requestId:
      input.request.id,

    classificationId:
      input.request.classification.id,

    policyId:
      input.policy.id,

    policyVersion:
      input.policy.version,

    outcome,

    originalRiskLevel:
      input.request.classification
        .level,

    effectiveRiskLevel:
      "unknown",

    declaredConsequence:
      input.request.declaredConsequence,

    effectiveConsequence:
      input.baseConsequence,

    matches:
      Object.freeze([]),

    reasons:
      Object.freeze([
        `unresolved-risk:${input.policy.unknownRisk}`,
      ]),

    evidenceIds:
      input.request.classification
        .evidenceIds,

    assumptions:
      input.request.classification
        .assumptions,

    unknowns:
      uniqueStrings([
        ...input.request.classification
          .unknowns,
        "Risk classification contains unresolved structure.",
      ]),

    conflicts:
      input.request.classification
        .conflicts,

    attribution:
      input.attribution,

    escalatedAt:
      input.escalatedAt,
  });
}


/**
 * Return whether one rule matches.
 */
function matchesRule(
  rule:
    RiskEscalationRule,

  request:
    RiskEscalationRequest,

  effectiveConsequence:
    RiskConsequenceLevel,
): boolean {
  if (
    rule.minimumRiskLevel
    !== undefined
  ) {
    const comparison =
      compareRiskLevels(
        request.classification.level,
        rule.minimumRiskLevel,
      );

    if (
      comparison === undefined
      || comparison < 0
    ) {
      return false;
    }
  }

  if (
    rule.minimumConsequenceLevel
    !== undefined
    && compareConsequenceLevels(
      effectiveConsequence,
      rule.minimumConsequenceLevel,
    ) < 0
  ) {
    return false;
  }

  if (
    rule.domains.length > 0
    && !rule.domains.some(
      domain =>
        request.classification
          .domains
          .some(
            assessment =>
              assessment.domain
              === domain,
          ),
    )
  ) {
    return false;
  }

  if (
    rule.unknowns.length > 0
    && !rule.unknowns.some(
      unknown =>
        request.classification
          .unknowns
          .includes(
            unknown,
          ),
    )
  ) {
    return false;
  }

  if (
    rule.conflicts.length > 0
    && !rule.conflicts.some(
      conflict =>
        request.classification
          .conflicts
          .includes(
            conflict,
          ),
    )
  ) {
    return false;
  }

  return true;
}


/**
 * Validate construction.
 */
function validateOptions(
  options:
    CreateRiskEscalatorOptions,
): void {
  if (
    !isOrdinaryRecord(
      options,
    )
  ) {
    throw escalationError(
      "INVALID_RISK_ESCALATOR_OPTIONS",
      "Risk-escalator options must be an ordinary object.",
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
 * Validate request.
 */
function validateRequest(
  request:
    RiskEscalationRequest,
): void {
  if (
    !isOrdinaryRecord(
      request,
    )
  ) {
    throw escalationError(
      "INVALID_RISK_ESCALATION_REQUEST",
      "Risk-escalation request must be an ordinary object.",
    );
  }

  validateRequiredString(
    request.id,
    "riskEscalationRequest.id",
  );

  assertRiskClassification(
    request.classification,
  );

  if (
    !isRiskConsequenceLevel(
      request.declaredConsequence,
    )
  ) {
    throw escalationError(
      "INVALID_RISK_ESCALATION_CONSEQUENCE",
      "Risk-escalation request has an unsupported declared consequence.",
      "riskEscalationRequest.declaredConsequence",
    );
  }

  if (
    request.currentEffectiveConsequence
    !== undefined
    && !isRiskConsequenceLevel(
      request.currentEffectiveConsequence,
    )
  ) {
    throw escalationError(
      "INVALID_RISK_ESCALATION_CONSEQUENCE",
      "Risk-escalation request has an unsupported effective consequence.",
      "riskEscalationRequest.currentEffectiveConsequence",
    );
  }

  validateTimestamp(
    request.requestedAt,
    "riskEscalationRequest.requestedAt",
  );

  if (
    Date.parse(
      request.classification.classifiedAt,
    ) > Date.parse(
      request.requestedAt,
    )
  ) {
    throw escalationError(
      "CLASSIFICATION_AFTER_ESCALATION_REQUEST",
      "Risk classification cannot occur after its escalation request.",
      "riskEscalationRequest.classification",
    );
  }
}


/**
 * Validate policy.
 */
function validatePolicy(
  policy:
    RiskEscalationPolicy,
): void {
  if (
    !isOrdinaryRecord(
      policy,
    )
  ) {
    throw escalationError(
      "INVALID_RISK_ESCALATION_POLICY",
      "Risk-escalation policy must be an ordinary object.",
    );
  }

  validateRequiredString(
    policy.id,
    "riskEscalationPolicy.id",
  );

  validateVersion(
    policy.version,
    "riskEscalationPolicy.version",
  );

  if (
    !isRiskEscalationPolicyStatus(
      policy.status,
    )
  ) {
    throw escalationError(
      "INVALID_RISK_ESCALATION_POLICY_STATUS",
      "Risk-escalation policy has an unsupported status.",
      "riskEscalationPolicy.status",
    );
  }

  if (
    !isRiskEscalationUnknownPolicy(
      policy.unknownRisk,
    )
  ) {
    throw escalationError(
      "INVALID_RISK_ESCALATION_UNKNOWN_POLICY",
      "Risk-escalation policy has unsupported unknown-risk handling.",
      "riskEscalationPolicy.unknownRisk",
    );
  }

  if (
    !Array.isArray(
      policy.rules,
    )
  ) {
    throw escalationError(
      "INVALID_RISK_ESCALATION_RULES",
      "Risk-escalation rules must be an array.",
      "riskEscalationPolicy.rules",
    );
  }

  const ruleIds:
    string[] = [];

  for (
    const rule
    of policy.rules
  ) {
    validateRule(
      rule,
    );

    ruleIds.push(
      rule.id,
    );
  }

  assertUniqueStrings(
    ruleIds,
    "riskEscalationPolicy.rules",
  );

  validateTimestamp(
    policy.validFrom,
    "riskEscalationPolicy.validFrom",
  );

  if (
    policy.validUntil !== undefined
  ) {
    validateTimestamp(
      policy.validUntil,
      "riskEscalationPolicy.validUntil",
    );

    if (
      Date.parse(
        policy.validUntil,
      ) <= Date.parse(
        policy.validFrom,
      )
    ) {
      throw escalationError(
        "INVALID_RISK_ESCALATION_POLICY_VALIDITY",
        "Risk-escalation policy validity must extend beyond validFrom.",
        "riskEscalationPolicy.validUntil",
      );
    }
  }
}


/**
 * Validate one rule.
 */
function validateRule(
  rule:
    RiskEscalationRule,
): void {
  if (
    !isOrdinaryRecord(
      rule,
    )
  ) {
    throw escalationError(
      "INVALID_RISK_ESCALATION_RULE",
      "Risk-escalation rule must be an ordinary object.",
    );
  }

  validateRequiredString(
    rule.id,
    "riskEscalationRule.id",
  );

  if (
    rule.minimumRiskLevel
    !== undefined
    && (
      !isRiskLevel(
        rule.minimumRiskLevel,
      )
      || rule.minimumRiskLevel
      === "unknown"
    )
  ) {
    throw escalationError(
      "INVALID_RISK_ESCALATION_LEVEL",
      "Rule minimum risk level must be known.",
      "riskEscalationRule.minimumRiskLevel",
    );
  }

  if (
    rule.minimumConsequenceLevel
    !== undefined
    && !isRiskConsequenceLevel(
      rule.minimumConsequenceLevel,
    )
  ) {
    throw escalationError(
      "INVALID_RISK_ESCALATION_CONSEQUENCE",
      "Rule minimum consequence is unsupported.",
      "riskEscalationRule.minimumConsequenceLevel",
    );
  }

  validateRiskDomains(
    rule.domains,
    "riskEscalationRule.domains",
  );

  validateStringCollection(
    rule.unknowns,
    "riskEscalationRule.unknowns",
  );

  validateStringCollection(
    rule.conflicts,
    "riskEscalationRule.conflicts",
  );

  if (
    !isRiskEscalationEffect(
      rule.effect,
    )
  ) {
    throw escalationError(
      "INVALID_RISK_ESCALATION_EFFECT",
      "Risk-escalation rule has an unsupported effect.",
      "riskEscalationRule.effect",
    );
  }

  if (
    rule.effect === "raise-risk"
  ) {
    if (
      rule.targetRiskLevel
      === undefined
      || !isRiskLevel(
        rule.targetRiskLevel,
      )
      || rule.targetRiskLevel
      === "unknown"
    ) {
      throw escalationError(
        "RAISE_RISK_WITHOUT_TARGET",
        "Raise-risk rule requires a known target risk level.",
        "riskEscalationRule.targetRiskLevel",
      );
    }
  } else if (
    rule.targetRiskLevel !== undefined
  ) {
    throw escalationError(
      "UNUSED_RISK_ESCALATION_TARGET",
      "Only raise-risk rules may declare targetRiskLevel.",
      "riskEscalationRule.targetRiskLevel",
    );
  }

  if (
    rule.effect === "raise-consequence"
  ) {
    if (
      rule.targetConsequenceLevel
      === undefined
      || !isRiskConsequenceLevel(
        rule.targetConsequenceLevel,
      )
    ) {
      throw escalationError(
        "RAISE_CONSEQUENCE_WITHOUT_TARGET",
        "Raise-consequence rule requires a target consequence level.",
        "riskEscalationRule.targetConsequenceLevel",
      );
    }
  } else if (
    rule.targetConsequenceLevel
    !== undefined
  ) {
    throw escalationError(
      "UNUSED_CONSEQUENCE_ESCALATION_TARGET",
      "Only raise-consequence rules may declare targetConsequenceLevel.",
      "riskEscalationRule.targetConsequenceLevel",
    );
  }

  validateRequiredString(
    rule.reason,
    "riskEscalationRule.reason",
  );

  validateStringCollection(
    rule.evidenceIds,
    "riskEscalationRule.evidenceIds",
  );
}


/**
 * Validate matched-rule collection.
 */
function validateMatches(
  value:
    unknown,
): asserts value is readonly RiskEscalationMatch[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw escalationError(
      "INVALID_RISK_ESCALATION_MATCHES",
      "Risk-escalation matches must be an array.",
    );
  }

  const ruleIds:
    string[] = [];

  for (
    const match
    of value
  ) {
    if (
      !isOrdinaryRecord(
        match,
      )
    ) {
      throw escalationError(
        "INVALID_RISK_ESCALATION_MATCH",
        "Risk-escalation match must be an ordinary object.",
      );
    }

    validateRequiredString(
      match.ruleId,
      "riskEscalation.matches.ruleId",
    );

    if (
      !isRiskEscalationEffect(
        match.effect,
      )
    ) {
      throw escalationError(
        "INVALID_RISK_ESCALATION_EFFECT",
        "Risk-escalation match has an unsupported effect.",
      );
    }

    validateRequiredString(
      match.reason,
      "riskEscalation.matches.reason",
    );

    validateStringCollection(
      match.evidenceIds,
      "riskEscalation.matches.evidenceIds",
    );

    ruleIds.push(
      match.ruleId,
    );
  }

  assertUniqueStrings(
    ruleIds,
    "riskEscalation.matches",
  );
}


/**
 * Validate escalation semantics.
 */
function validateEscalationSemantics(
  escalation:
    RiskEscalation,
): void {
  if (
    escalation.originalRiskLevel
    !== "unknown"
    && escalation.effectiveRiskLevel
    !== "unknown"
    && compareKnownRiskLevels(
      escalation.effectiveRiskLevel,
      escalation.originalRiskLevel,
    ) < 0
  ) {
    throw escalationError(
      "RISK_ESCALATION_LOWERED_RISK",
      "Risk escalation cannot lower the classified risk level.",
      "riskEscalation.effectiveRiskLevel",
    );
  }

  if (
    compareConsequenceLevels(
      escalation.effectiveConsequence,
      escalation.declaredConsequence,
    ) < 0
  ) {
    throw escalationError(
      "EFFECTIVE_CONSEQUENCE_BELOW_DECLARED",
      "Risk escalation cannot lower declared consequence.",
      "riskEscalation.effectiveConsequence",
    );
  }

  if (
    escalation.outcome === "escalated"
    && !didBoundaryIncreaseUnchecked(
      escalation,
    )
  ) {
    throw escalationError(
      "ESCALATED_WITHOUT_BOUNDARY_INCREASE",
      "Escalated outcome requires a higher risk or consequence boundary.",
      "riskEscalation.outcome",
    );
  }

  if (
    escalation.outcome === "retained"
    && didBoundaryIncreaseUnchecked(
      escalation,
    )
  ) {
    throw escalationError(
      "RETAINED_WITH_BOUNDARY_INCREASE",
      "Retained outcome cannot increase risk or consequence.",
      "riskEscalation.outcome",
    );
  }

  if (
    escalation.outcome === "deferred"
    && escalation.unknowns.length === 0
    && !escalation.matches.some(
      match =>
        match.effect === "defer",
    )
  ) {
    throw escalationError(
      "DEFERRED_ESCALATION_WITHOUT_BASIS",
      "Deferred escalation requires an unknown or defer rule.",
      "riskEscalation",
    );
  }
}


/**
 * Compare two known risk levels.
 */
function compareKnownRiskLevels(
  first:
    RiskLevel,

  second:
    RiskLevel,
): -1 | 0 | 1 {
  const comparison =
    compareRiskLevels(
      first,
      second,
    );

  if (
    comparison === undefined
  ) {
    return 0;
  }

  return comparison;
}


/**
 * Check boundary increase without revalidating the record.
 */
function didBoundaryIncreaseUnchecked(
  escalation:
    RiskEscalation,
): boolean {
  return (
    compareKnownRiskLevels(
      escalation.effectiveRiskLevel,
      escalation.originalRiskLevel,
    ) > 0
    || compareConsequenceLevels(
      escalation.effectiveConsequence,
      escalation.declaredConsequence,
    ) > 0
  );
}


/**
 * Return whether policy is current.
 */
function isPolicyCurrent(
  policy:
    RiskEscalationPolicy,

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
 * Freeze escalation policy.
 */
function freezePolicy(
  policy:
    RiskEscalationPolicy,
): RiskEscalationPolicy {
  return deepFreeze({
    ...policy,

    rules:
      Object.freeze(
        policy.rules.map(
          rule =>
            Object.freeze({
              ...rule,

              domains:
                frozenStrings(
                  rule.domains,
                ) as readonly RiskDomain[],

              unknowns:
                frozenStrings(
                  rule.unknowns,
                ),

              conflicts:
                frozenStrings(
                  rule.conflicts,
                ),

              evidenceIds:
                frozenStrings(
                  rule.evidenceIds,
                ),
            }),
        ),
      ),
  });
}


/**
 * Freeze escalation result.
 */
function freezeEscalation(
  escalation:
    RiskEscalation,
): RiskEscalation {
  assertRiskEscalation(
    escalation,
  );

  return deepFreeze({
    ...escalation,

    matches:
      Object.freeze([
        ...escalation.matches,
      ]),

    reasons:
      frozenStrings(
        escalation.reasons,
      ),

    evidenceIds:
      frozenStrings(
        escalation.evidenceIds,
      ),

    assumptions:
      frozenStrings(
        escalation.assumptions,
      ),

    unknowns:
      frozenStrings(
        escalation.unknowns,
      ),

    conflicts:
      frozenStrings(
        escalation.conflicts,
      ),
  });
}


/**
 * Validate attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is RiskEscalationAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw escalationError(
      "INVALID_RISK_ESCALATION_ATTRIBUTION",
      "Risk-escalation attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "riskEscalationAttribution.observerContextId",
  );

  if (
    value.operationId !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "riskEscalationAttribution.operationId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "riskEscalationAttribution.contextId",
    );
  }
}


/**
 * Freeze attribution.
 */
function freezeAttribution(
  value:
    RiskEscalationAttribution,
): RiskEscalationAttribution {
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
      RiskEscalationRuntime
    >
    | undefined,
): RiskEscalationRuntime {
  const runtime:
    RiskEscalationRuntime = {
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
    "riskEscalation.runtime.now",
  );

  validateRequiredString(
    runtime.createId(
      "risk_escalation",
    ),
    "riskEscalation.runtime.createId",
  );

  return Object.freeze(
    runtime,
  );
}


/**
 * Escalation structural failure vocabulary.
 *
 * Retained, escalated, review-required, intervention-required, and
 * deferred are ordinary outcomes rather than exceptions.
 */
export type RiskEscalationErrorCode =
  | "INVALID_RISK_ESCALATOR_OPTIONS"
  | "INVALID_RISK_ESCALATION_REQUEST"
  | "INVALID_RISK_ESCALATION"
  | "INVALID_RISK_ESCALATION_TYPE"
  | "INVALID_RISK_ESCALATION_OUTCOME"
  | "INVALID_RISK_ESCALATION_LEVEL"
  | "INVALID_RISK_ESCALATION_CONSEQUENCE"
  | "INVALID_RISK_ESCALATION_POLICY"
  | "INVALID_RISK_ESCALATION_POLICY_STATUS"
  | "INVALID_RISK_ESCALATION_UNKNOWN_POLICY"
  | "INVALID_RISK_ESCALATION_POLICY_VALIDITY"
  | "INVALID_RISK_ESCALATION_RULES"
  | "INVALID_RISK_ESCALATION_RULE"
  | "INVALID_RISK_ESCALATION_EFFECT"
  | "RAISE_RISK_WITHOUT_TARGET"
  | "RAISE_CONSEQUENCE_WITHOUT_TARGET"
  | "UNUSED_RISK_ESCALATION_TARGET"
  | "UNUSED_CONSEQUENCE_ESCALATION_TARGET"
  | "INVALID_RISK_ESCALATION_MATCHES"
  | "INVALID_RISK_ESCALATION_MATCH"
  | "RISK_ESCALATION_WITHOUT_REASON"
  | "CLASSIFICATION_AFTER_ESCALATION_REQUEST"
  | "EFFECTIVE_CONSEQUENCE_BELOW_DECLARED"
  | "RISK_ESCALATION_LOWERED_RISK"
  | "ESCALATED_WITHOUT_BOUNDARY_INCREASE"
  | "RETAINED_WITH_BOUNDARY_INCREASE"
  | "DEFERRED_ESCALATION_WITHOUT_BASIS"
  | "INVALID_RISK_ESCALATION_ATTRIBUTION"
  | "INVALID_RISK_ESCALATION_VERSION"
  | "INVALID_RISK_ESCALATION_TIMESTAMP"
  | "INVALID_RISK_ESCALATION_VALUE"
  | "DUPLICATE_RISK_ESCALATION_VALUE";


export interface RiskEscalationErrorOptions {
  readonly code:
    RiskEscalationErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical escalation structural failure.
 */
export class RiskEscalationError
  extends Error {

  readonly code:
    RiskEscalationErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      RiskEscalationErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "RiskEscalationError";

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
 * Construct bounded escalation error.
 */
function escalationError(
  code:
    RiskEscalationErrorCode,

  message:
    string,

  path?:
    string,
): RiskEscalationError {
  return new RiskEscalationError({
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
    throw escalationError(
      "INVALID_RISK_ESCALATION_VALUE",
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
      throw escalationError(
        "INVALID_RISK_ESCALATION_VALUE",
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
    throw escalationError(
      "INVALID_RISK_ESCALATION_VERSION",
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
    throw escalationError(
      "INVALID_RISK_ESCALATION_VALUE",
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
    throw escalationError(
      "INVALID_RISK_ESCALATION_VALUE",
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
    throw escalationError(
      "INVALID_RISK_ESCALATION_TIMESTAMP",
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
    if (
      seen.has(
        value,
      )
    ) {
      throw escalationError(
        "DUPLICATE_RISK_ESCALATION_VALUE",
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
 * Return immutable de-duplicated strings.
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
  unknown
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
 * Freeze ordinary escalation-owned values.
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
