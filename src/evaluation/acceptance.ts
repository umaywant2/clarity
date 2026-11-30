/**
 * NIMMS / Evaluation
 * Canonical acceptance-policy boundary.
 *
 * An AcceptanceEvaluator applies an explicit acceptance policy to an
 * existing EvaluationResult.
 *
 * It preserves:
 *
 *   - stable acceptance-decision identity;
 *   - explicit evaluation lineage;
 *   - explicit policy identity and version;
 *   - criterion-level acceptance requirements;
 *   - optional explicit score thresholds;
 *   - evidence and assumption lineage;
 *   - unknowns and conflicts;
 *   - bounded-evaluation visibility;
 *   - attribution and decision time.
 *
 * It does NOT:
 *
 *   - re-evaluate the subject;
 *   - invent acceptance policy;
 *   - invent required criteria;
 *   - invent score thresholds;
 *   - infer acceptance from a score alone;
 *   - convert acceptance into truth;
 *   - resolve evaluation uncertainty;
 *   - compare against an undeclared baseline;
 *   - apply undeclared disqualifiers;
 *   - authorize actions;
 *   - execute actions;
 *   - invoke an LLM;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   evaluated              != accepted
 *   satisfied              != accepted without policy
 *   acceptance             != truth
 *   rejection              != falsehood
 *   deferred               != rejected
 *   unresolved             != rejected
 *   threshold met          != subject true
 *   threshold missed       != subject false
 *   optional violation     != automatic rejection
 *   advisory violation     != automatic rejection
 *   accepted               != authorized
 */

import type {
  EvaluationCriterionId,
  EvaluationCriterionOutcome,
  EvaluationCriterionResult,
  EvaluationResult,
  EvaluationResultId,
} from "./evaluator";

import {
  assertEvaluationResult,
} from "./evaluator";

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";


/**
 * Structural discriminator.
 */
export const ACCEPTANCE_DECISION_TYPE =
  "nimms-acceptance-decision" as const;


/**
 * Stable identities.
 */
export type AcceptancePolicyId =
  string;


export type AcceptanceRequirementId =
  string;


export type AcceptanceDecisionId =
  string;


/**
 * Policy lifecycle.
 */
export const ACCEPTANCE_POLICY_STATUSES =
  Object.freeze([
    "draft",
    "active",
    "inactive",
    "retired",
    "historical",
  ] as const);


export type AcceptancePolicyStatus =
  typeof ACCEPTANCE_POLICY_STATUSES[number];


/**
 * Requirement kinds.
 */
export const ACCEPTANCE_REQUIREMENT_KINDS =
  Object.freeze([
    "criterion",
    "aggregate-outcome",
    "score-threshold",
    "no-bounds",
    "no-unknowns",
    "no-conflicts",
    "custom",
  ] as const);


export type AcceptanceRequirementKind =
  typeof ACCEPTANCE_REQUIREMENT_KINDS[number];


/**
 * Requirement strength.
 *
 * `required`
 *     Failure rejects acceptance.
 *
 * `conditional`
 *     Failure defers acceptance rather than rejecting it.
 *
 * `advisory`
 *     Failure remains visible but does not independently determine the
 *     aggregate acceptance outcome.
 */
export const ACCEPTANCE_REQUIREMENT_STRENGTHS =
  Object.freeze([
    "required",
    "conditional",
    "advisory",
  ] as const);


export type AcceptanceRequirementStrength =
  typeof ACCEPTANCE_REQUIREMENT_STRENGTHS[number];


/**
 * Score-threshold operators.
 *
 * Score direction is explicitly declared by policy. Acceptance never
 * assumes that a higher score is preferable.
 */
export const ACCEPTANCE_SCORE_OPERATORS =
  Object.freeze([
    "greater-than",
    "greater-than-or-equal",
    "less-than",
    "less-than-or-equal",
    "equals",
  ] as const);


export type AcceptanceScoreOperator =
  typeof ACCEPTANCE_SCORE_OPERATORS[number];


/**
 * Individual requirement outcomes.
 */
export const ACCEPTANCE_REQUIREMENT_OUTCOMES =
  Object.freeze([
    "satisfied",
    "violated",
    "unresolved",
    "not-applicable",
  ] as const);


export type AcceptanceRequirementOutcome =
  typeof ACCEPTANCE_REQUIREMENT_OUTCOMES[number];


/**
 * Aggregate acceptance outcomes.
 *
 * `accepted`
 *     Every applicable required and conditional requirement is
 *     satisfied.
 *
 * `rejected`
 *     At least one applicable required requirement is violated.
 *
 * `deferred`
 *     No required requirement rejects the subject, but one or more
 *     conditional requirements are violated.
 *
 * `unresolved`
 *     Acceptance cannot be determined from available structure.
 *
 * `not-applicable`
 *     The policy is inactive or no acceptance requirements apply.
 */
export const ACCEPTANCE_OUTCOMES =
  Object.freeze([
    "accepted",
    "rejected",
    "deferred",
    "unresolved",
    "not-applicable",
  ] as const);


export type AcceptanceOutcome =
  typeof ACCEPTANCE_OUTCOMES[number];


/**
 * Optional applicability rule for one acceptance requirement.
 *
 * This operates on the EvaluationResult itself rather than re-reading the
 * original subject.
 */
export interface AcceptanceApplicability {
  readonly evaluationOutcomes?:
    readonly EvaluationResult["outcome"][];

  readonly subjectKinds?:
    readonly EvaluationResult["subjectKind"][];
}


/**
 * Criterion-based requirement.
 */
export interface AcceptanceCriterionRequirement {
  readonly id:
    AcceptanceRequirementId;

  readonly kind:
    "criterion";

  readonly strength:
    AcceptanceRequirementStrength;

  readonly criterionId:
    EvaluationCriterionId;

  readonly acceptedOutcomes:
    readonly EvaluationCriterionOutcome[];

  readonly applicability?:
    AcceptanceApplicability;

  readonly rationale:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Aggregate EvaluationResult outcome requirement.
 */
export interface AcceptanceAggregateOutcomeRequirement {
  readonly id:
    AcceptanceRequirementId;

  readonly kind:
    "aggregate-outcome";

  readonly strength:
    AcceptanceRequirementStrength;

  readonly acceptedOutcomes:
    readonly EvaluationResult["outcome"][];

  readonly applicability?:
    AcceptanceApplicability;

  readonly rationale:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Explicit score-threshold requirement.
 */
export interface AcceptanceScoreThresholdRequirement {
  readonly id:
    AcceptanceRequirementId;

  readonly kind:
    "score-threshold";

  readonly strength:
    AcceptanceRequirementStrength;

  readonly operator:
    AcceptanceScoreOperator;

  readonly threshold:
    number;

  readonly applicability?:
    AcceptanceApplicability;

  readonly rationale:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Structural evaluation requirement.
 */
export interface AcceptanceStructuralRequirement {
  readonly id:
    AcceptanceRequirementId;

  readonly kind:
    "no-bounds"
    | "no-unknowns"
    | "no-conflicts";

  readonly strength:
    AcceptanceRequirementStrength;

  readonly applicability?:
    AcceptanceApplicability;

  readonly rationale:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Custom acceptance requirement.
 */
export interface AcceptanceCustomRequirement {
  readonly id:
    AcceptanceRequirementId;

  readonly kind:
    "custom";

  readonly strength:
    AcceptanceRequirementStrength;

  readonly customKind:
    string;

  readonly applicability?:
    AcceptanceApplicability;

  readonly rationale:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Canonical requirement union.
 */
export type AcceptanceRequirement =
  | AcceptanceCriterionRequirement
  | AcceptanceAggregateOutcomeRequirement
  | AcceptanceScoreThresholdRequirement
  | AcceptanceStructuralRequirement
  | AcceptanceCustomRequirement;


/**
 * Explicit acceptance policy.
 */
export interface AcceptancePolicy {
  readonly id:
    AcceptancePolicyId;

  readonly version:
    string;

  readonly status:
    AcceptancePolicyStatus;

  readonly name:
    string;

  readonly description:
    string;

  readonly requirements:
    readonly AcceptanceRequirement[];

  /**
   * When true, an EvaluationResult that is bounded cannot be accepted
   * unless a specific requirement explicitly handles that condition.
   */
  readonly boundedEvaluationPreventsAcceptance:
    boolean;

  /**
   * When true, unresolved required acceptance requirements produce an
   * unresolved decision instead of being silently ignored.
   */
  readonly unresolvedRequiredPreventsAcceptance:
    boolean;

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Result for one acceptance requirement.
 */
export interface AcceptanceRequirementResult {
  readonly requirementId:
    AcceptanceRequirementId;

  readonly kind:
    AcceptanceRequirementKind;

  readonly strength:
    AcceptanceRequirementStrength;

  readonly outcome:
    AcceptanceRequirementOutcome;

  readonly reason:
    string;

  readonly criterionId?:
    EvaluationCriterionId;

  readonly criterionOutcome?:
    EvaluationCriterionOutcome;

  readonly observedScore?:
    number;

  readonly threshold?:
    number;

  readonly scoreOperator?:
    AcceptanceScoreOperator;

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Custom acceptance evaluator.
 */
export interface CustomAcceptanceRequirementEvaluator {
  readonly name:
    string;

  evaluate(
    input:
      {
        readonly evaluation:
          EvaluationResult;

        readonly policy:
          AcceptancePolicy;

        readonly requirement:
          AcceptanceCustomRequirement;
      },
  ):
    | {
        readonly outcome:
          "satisfied"
          | "violated"
          | "unresolved";

        readonly reason:
          string;

        readonly evidenceIds?:
          readonly string[];

        readonly assumptionIds?:
          readonly string[];

        readonly unknowns?:
          readonly string[];

        readonly conflicts?:
          readonly string[];
      };
}


/**
 * Canonical immutable acceptance decision.
 */
export interface AcceptanceDecision {
  readonly id:
    AcceptanceDecisionId;

  readonly type:
    typeof ACCEPTANCE_DECISION_TYPE;

  readonly evaluationResultId:
    EvaluationResultId;

  readonly subjectId:
    string;

  readonly policyId:
    AcceptancePolicyId;

  readonly policyVersion:
    string;

  readonly outcome:
    AcceptanceOutcome;

  readonly requirements:
    readonly AcceptanceRequirementResult[];

  readonly satisfiedRequirementIds:
    readonly AcceptanceRequirementId[];

  readonly violatedRequirementIds:
    readonly AcceptanceRequirementId[];

  readonly unresolvedRequirementIds:
    readonly AcceptanceRequirementId[];

  readonly notApplicableRequirementIds:
    readonly AcceptanceRequirementId[];

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly attribution:
    ReasoningAttribution;

  readonly decidedAt:
    string;
}


/**
 * Injectable runtime.
 */
export interface AcceptanceEvaluatorRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Evaluator construction options.
 */
export interface CreateAcceptanceEvaluatorOptions {
  readonly policy:
    AcceptancePolicy;

  readonly attribution:
    ReasoningAttribution;

  readonly customEvaluators?:
    readonly CustomAcceptanceRequirementEvaluator[];

  readonly runtime?:
    Partial<
      AcceptanceEvaluatorRuntime
    >;
}


/**
 * Public acceptance boundary.
 */
export interface AcceptanceEvaluator {
  decide(
    evaluation:
      EvaluationResult,
  ): AcceptanceDecision;
}


/**
 * Create one canonical acceptance evaluator.
 */
export function createAcceptanceEvaluator(
  options:
    CreateAcceptanceEvaluatorOptions,
): AcceptanceEvaluator {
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

  const customEvaluators =
    new Map<
      string,
      CustomAcceptanceRequirementEvaluator
    >();

  for (
    const evaluator
    of options.customEvaluators
      ?? []
  ) {
    customEvaluators.set(
      evaluator.name,
      evaluator,
    );
  }

  return Object.freeze({
    decide(
      evaluation:
        EvaluationResult,
    ): AcceptanceDecision {
      assertEvaluationResult(
        evaluation,
      );

      const decidedAt =
        runtime.now();

      validateTimestamp(
        decidedAt,
        "acceptanceDecision.decidedAt",
      );

      if (
        policy.status !== "active"
      ) {
        const decision =
          createInactivePolicyDecision({
            evaluation,
            policy,
            attribution,
            runtime,
            decidedAt,
          });

        assertAcceptanceDecision(
          decision,
        );

        return decision;
      }

      const requirementResults =
        Object.freeze(
          policy.requirements.map(
            requirement =>
              evaluateRequirement(
                evaluation,
                policy,
                requirement,
                customEvaluators,
              ),
          ),
        );

      const unknowns =
        uniqueStrings([
          ...evaluation.unknowns,
          ...policy.unknowns,

          ...requirementResults.flatMap(
            requirement =>
              requirement.unknowns,
          ),

          ...(
            policy
              .boundedEvaluationPreventsAcceptance
            && evaluation.bounded
              ? [
                  "Evaluation is bounded and policy prevents acceptance of bounded evaluations.",
                ]
              : []
          ),
        ]);

      const conflicts =
        uniqueStrings([
          ...evaluation.conflicts,
          ...policy.conflicts,

          ...requirementResults.flatMap(
            requirement =>
              requirement.conflicts,
          ),
        ]);

      const outcome =
        determineAcceptanceOutcome({
          evaluation,
          policy,
          requirements:
            requirementResults,
        });

      const decision:
        AcceptanceDecision = {
          id:
            createRuntimeId(
              runtime,
              "acceptance_decision",
            ),

          type:
            ACCEPTANCE_DECISION_TYPE,

          evaluationResultId:
            evaluation.id,

          subjectId:
            evaluation.subjectId,

          policyId:
            policy.id,

          policyVersion:
            policy.version,

          outcome,

          requirements:
            requirementResults,

          satisfiedRequirementIds:
            selectRequirementIds(
              requirementResults,
              "satisfied",
            ),

          violatedRequirementIds:
            selectRequirementIds(
              requirementResults,
              "violated",
            ),

          unresolvedRequirementIds:
            selectRequirementIds(
              requirementResults,
              "unresolved",
            ),

          notApplicableRequirementIds:
            selectRequirementIds(
              requirementResults,
              "not-applicable",
            ),

          evidenceIds:
            uniqueStrings([
              ...evaluation.evidenceIds,
              ...policy.evidenceIds,

              ...requirementResults.flatMap(
                requirement =>
                  requirement
                    .evidenceIds,
              ),
            ]),

          assumptionIds:
            uniqueStrings([
              ...evaluation.assumptionIds,
              ...policy.assumptionIds,

              ...requirementResults.flatMap(
                requirement =>
                  requirement
                    .assumptionIds,
              ),
            ]),

          unknowns,

          conflicts,

          attribution,

          decidedAt,
        };

      assertAcceptanceDecision(
        decision,
      );

      return deepFreeze(
        decision,
      );
    },
  });
}


/**
 * Convenience standalone decision.
 */
export function evaluateAcceptance(
  evaluation:
    EvaluationResult,

  options:
    CreateAcceptanceEvaluatorOptions,
): AcceptanceDecision {
  return createAcceptanceEvaluator(
    options,
  ).decide(
    evaluation,
  );
}


/**
 * Evaluate one explicit acceptance requirement.
 */
function evaluateRequirement(
  evaluation:
    EvaluationResult,

  policy:
    AcceptancePolicy,

  requirement:
    AcceptanceRequirement,

  customEvaluators:
    ReadonlyMap<
      string,
      CustomAcceptanceRequirementEvaluator
    >,
): AcceptanceRequirementResult {
  if (
    !requirementApplies(
      evaluation,
      requirement,
    )
  ) {
    return createRequirementResult({
      evaluation,
      requirement,

      outcome:
        "not-applicable",

      reason:
        "acceptance-requirement-not-applicable",
    });
  }

  switch (
    requirement.kind
  ) {
    case "criterion":
      return evaluateCriterionRequirement(
        evaluation,
        requirement,
      );

    case "aggregate-outcome":
      return evaluateAggregateOutcomeRequirement(
        evaluation,
        requirement,
      );

    case "score-threshold":
      return evaluateScoreRequirement(
        evaluation,
        requirement,
      );

    case "no-bounds":
      return createRequirementResult({
        evaluation,
        requirement,

        outcome:
          evaluation.bounded
            ? "violated"
            : "satisfied",

        reason:
          evaluation.bounded
            ? "evaluation-is-bounded"
            : "evaluation-is-not-bounded",
      });

    case "no-unknowns":
      return createRequirementResult({
        evaluation,
        requirement,

        outcome:
          evaluation.unknowns.length
          === 0
            ? "satisfied"
            : "violated",

        reason:
          evaluation.unknowns.length
          === 0
            ? "evaluation-has-no-unknowns"
            : "evaluation-has-unknowns",
      });

    case "no-conflicts":
      return createRequirementResult({
        evaluation,
        requirement,

        outcome:
          evaluation.conflicts.length
          === 0
            ? "satisfied"
            : "violated",

        reason:
          evaluation.conflicts.length
          === 0
            ? "evaluation-has-no-conflicts"
            : "evaluation-has-conflicts",
      });

    case "custom": {
      const evaluator =
        customEvaluators.get(
          requirement.customKind,
        );

      if (
        evaluator === undefined
      ) {
        return createRequirementResult({
          evaluation,
          requirement,

          outcome:
            "unresolved",

          reason:
            "custom-acceptance-evaluator-missing",

          additionalUnknowns: [
            `Custom acceptance evaluator ${requirement.customKind} is unavailable.`,
          ],
        });
      }

      const custom =
        evaluator.evaluate({
          evaluation,
          policy,
          requirement,
        });

      validateCustomResult(
        custom,
      );

      return createRequirementResult({
        evaluation,
        requirement,

        outcome:
          custom.outcome,

        reason:
          custom.reason,

        additionalEvidenceIds:
          custom.evidenceIds
          ?? [],

        additionalAssumptionIds:
          custom.assumptionIds
          ?? [],

        additionalUnknowns:
          custom.unknowns
          ?? [],

        additionalConflicts:
          custom.conflicts
          ?? [],
      });
    }
  }
}


/**
 * Evaluate one criterion requirement.
 */
function evaluateCriterionRequirement(
  evaluation:
    EvaluationResult,

  requirement:
    AcceptanceCriterionRequirement,
): AcceptanceRequirementResult {
  const criterion =
    evaluation.criteria.find(
      candidate =>
        candidate.criterionId
        === requirement.criterionId,
    );

  if (
    criterion === undefined
  ) {
    return createRequirementResult({
      evaluation,
      requirement,

      outcome:
        "unresolved",

      reason:
        "required-evaluation-criterion-missing",

      additionalUnknowns: [
        `Evaluation criterion ${requirement.criterionId} is unavailable.`,
      ],
    });
  }

  if (
    criterion.outcome
    === "unresolved"
  ) {
    return createRequirementResult({
      evaluation,
      requirement,

      criterion,

      outcome:
        "unresolved",

      reason:
        "evaluation-criterion-unresolved",
    });
  }

  const accepted =
    requirement.acceptedOutcomes
      .includes(
        criterion.outcome,
      );

  return createRequirementResult({
    evaluation,
    requirement,

    criterion,

    outcome:
      accepted
        ? "satisfied"
        : "violated",

    reason:
      accepted
        ? "evaluation-criterion-outcome-accepted"
        : "evaluation-criterion-outcome-not-accepted",
  });
}


/**
 * Evaluate aggregate EvaluationResult outcome.
 */
function evaluateAggregateOutcomeRequirement(
  evaluation:
    EvaluationResult,

  requirement:
    AcceptanceAggregateOutcomeRequirement,
): AcceptanceRequirementResult {
  if (
    evaluation.outcome === "unresolved"
  ) {
    return createRequirementResult({
      evaluation,
      requirement,

      outcome:
        "unresolved",

      reason:
        "evaluation-outcome-unresolved",
    });
  }

  const accepted =
    requirement.acceptedOutcomes
      .includes(
        evaluation.outcome,
      );

  return createRequirementResult({
    evaluation,
    requirement,

    outcome:
      accepted
        ? "satisfied"
        : "violated",

    reason:
      accepted
        ? "evaluation-outcome-accepted"
        : "evaluation-outcome-not-accepted",
  });
}


/**
 * Evaluate explicit score policy.
 */
function evaluateScoreRequirement(
  evaluation:
    EvaluationResult,

  requirement:
    AcceptanceScoreThresholdRequirement,
): AcceptanceRequirementResult {
  if (
    evaluation.score === undefined
  ) {
    return createRequirementResult({
      evaluation,
      requirement,

      outcome:
        "unresolved",

      reason:
        "evaluation-score-unavailable",

      additionalUnknowns: [
        "Acceptance score requirement cannot be evaluated because no aggregate evaluation score is available.",
      ],
    });
  }

  const satisfied =
    compareScore(
      evaluation.score,
      requirement.operator,
      requirement.threshold,
    );

  return createRequirementResult({
    evaluation,
    requirement,

    outcome:
      satisfied
        ? "satisfied"
        : "violated",

    reason:
      satisfied
        ? "evaluation-score-threshold-satisfied"
        : "evaluation-score-threshold-violated",

    observedScore:
      evaluation.score,

    threshold:
      requirement.threshold,

    scoreOperator:
      requirement.operator,
  });
}


/**
 * Check explicit applicability.
 */
function requirementApplies(
  evaluation:
    EvaluationResult,

  requirement:
    AcceptanceRequirement,
): boolean {
  const applicability =
    requirement.applicability;

  if (
    applicability === undefined
  ) {
    return true;
  }

  if (
    applicability.evaluationOutcomes
    !== undefined
    && !applicability
      .evaluationOutcomes
      .includes(
        evaluation.outcome,
      )
  ) {
    return false;
  }

  if (
    applicability.subjectKinds
    !== undefined
    && !applicability
      .subjectKinds
      .includes(
        evaluation.subjectKind,
      )
  ) {
    return false;
  }

  return true;
}


/**
 * Materialize one immutable requirement result.
 */
function createRequirementResult(
  input:
    {
      readonly evaluation:
        EvaluationResult;

      readonly requirement:
        AcceptanceRequirement;

      readonly criterion?:
        EvaluationCriterionResult;

      readonly outcome:
        AcceptanceRequirementOutcome;

      readonly reason:
        string;

      readonly observedScore?:
        number;

      readonly threshold?:
        number;

      readonly scoreOperator?:
        AcceptanceScoreOperator;

      readonly additionalEvidenceIds?:
        readonly string[];

      readonly additionalAssumptionIds?:
        readonly string[];

      readonly additionalUnknowns?:
        readonly string[];

      readonly additionalConflicts?:
        readonly string[];
    },
): AcceptanceRequirementResult {
  const criterion =
    input.criterion;

  return deepFreeze({
    requirementId:
      input.requirement.id,

    kind:
      input.requirement.kind,

    strength:
      input.requirement.strength,

    outcome:
      input.outcome,

    reason:
      input.reason,

    ...(input.requirement.kind
      === "criterion"
      ? {
          criterionId:
            input.requirement
              .criterionId,
        }
      : {}),

    ...(criterion !== undefined
      ? {
          criterionOutcome:
            criterion.outcome,
        }
      : {}),

    ...(input.observedScore
      !== undefined
      ? {
          observedScore:
            input.observedScore,
        }
      : {}),

    ...(input.threshold
      !== undefined
      ? {
          threshold:
            input.threshold,
        }
      : {}),

    ...(input.scoreOperator
      !== undefined
      ? {
          scoreOperator:
            input.scoreOperator,
        }
      : {}),

    evidenceIds:
      uniqueStrings([
        ...input.evaluation
          .evidenceIds,

        ...input.requirement
          .evidenceIds,

        ...(criterion
          ?.evidenceIds
          ?? []),

        ...(input
          .additionalEvidenceIds
          ?? []),
      ]),

    assumptionIds:
      uniqueStrings([
        ...input.evaluation
          .assumptionIds,

        ...input.requirement
          .assumptionIds,

        ...(criterion
          ?.assumptionIds
          ?? []),

        ...(input
          .additionalAssumptionIds
          ?? []),
      ]),

    unknowns:
      uniqueStrings([
        ...input.evaluation
          .unknowns,

        ...input.requirement
          .unknowns,

        ...(criterion
          ?.unknowns
          ?? []),

        ...(input
          .additionalUnknowns
          ?? []),
      ]),

    conflicts:
      uniqueStrings([
        ...input.evaluation
          .conflicts,

        ...input.requirement
          .conflicts,

        ...(criterion
          ?.conflicts
          ?? []),

        ...(input
          .additionalConflicts
          ?? []),
      ]),
  });
}


/**
 * Determine aggregate acceptance outcome.
 */
function determineAcceptanceOutcome(
  input:
    {
      readonly evaluation:
        EvaluationResult;

      readonly policy:
        AcceptancePolicy;

      readonly requirements:
        readonly AcceptanceRequirementResult[];
    },
): AcceptanceOutcome {
  if (
    input.policy.status
    !== "active"
  ) {
    return "not-applicable";
  }

  if (
    input.policy
      .boundedEvaluationPreventsAcceptance
    && input.evaluation.bounded
  ) {
    return "unresolved";
  }

  const applicable =
    input.requirements.filter(
      requirement =>
        requirement.outcome
        !== "not-applicable",
    );

  if (
    applicable.length === 0
  ) {
    return "not-applicable";
  }

  if (
    applicable.some(
      requirement =>
        requirement.strength
        === "required"
        && requirement.outcome
          === "violated",
    )
  ) {
    return "rejected";
  }

  if (
    input.policy
      .unresolvedRequiredPreventsAcceptance
    && applicable.some(
      requirement =>
        requirement.strength
        === "required"
        && requirement.outcome
          === "unresolved",
    )
  ) {
    return "unresolved";
  }

  if (
    applicable.some(
      requirement =>
        requirement.strength
        === "conditional"
        && requirement.outcome
          === "unresolved",
    )
  ) {
    return "unresolved";
  }

  if (
    applicable.some(
      requirement =>
        requirement.strength
        === "conditional"
        && requirement.outcome
          === "violated",
    )
  ) {
    return "deferred";
  }

  return "accepted";
}


/**
 * Create the decision produced by an inactive policy.
 */
function createInactivePolicyDecision(
  input:
    {
      readonly evaluation:
        EvaluationResult;

      readonly policy:
        AcceptancePolicy;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        AcceptanceEvaluatorRuntime;

      readonly decidedAt:
        string;
    },
): AcceptanceDecision {
  return deepFreeze({
    id:
      createRuntimeId(
        input.runtime,
        "acceptance_decision",
      ),

    type:
      ACCEPTANCE_DECISION_TYPE,

    evaluationResultId:
      input.evaluation.id,

    subjectId:
      input.evaluation.subjectId,

    policyId:
      input.policy.id,

    policyVersion:
      input.policy.version,

    outcome:
      "not-applicable",

    requirements:
      Object.freeze([]),

    satisfiedRequirementIds:
      Object.freeze([]),

    violatedRequirementIds:
      Object.freeze([]),

    unresolvedRequirementIds:
      Object.freeze([]),

    notApplicableRequirementIds:
      Object.freeze([]),

    evidenceIds:
      uniqueStrings([
        ...input.evaluation.evidenceIds,
        ...input.policy.evidenceIds,
      ]),

    assumptionIds:
      uniqueStrings([
        ...input.evaluation.assumptionIds,
        ...input.policy.assumptionIds,
      ]),

    unknowns:
      uniqueStrings([
        ...input.evaluation.unknowns,
        ...input.policy.unknowns,
      ]),

    conflicts:
      uniqueStrings([
        ...input.evaluation.conflicts,
        ...input.policy.conflicts,
      ]),

    attribution:
      input.attribution,

    decidedAt:
      input.decidedAt,
  });
}


/**
 * Explicit numeric score comparison.
 */
function compareScore(
  score:
    number,

  operator:
    AcceptanceScoreOperator,

  threshold:
    number,
): boolean {
  switch (
    operator
  ) {
    case "greater-than":
      return score > threshold;

    case "greater-than-or-equal":
      return score >= threshold;

    case "less-than":
      return score < threshold;

    case "less-than-or-equal":
      return score <= threshold;

    case "equals":
      return score === threshold;
  }
}


/**
 * Validate a decision crossing module, transport, repository, or test
 * boundaries.
 */
export function assertAcceptanceDecision(
  value:
    unknown,
): asserts value is AcceptanceDecision {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw acceptanceError(
      "INVALID_ACCEPTANCE_DECISION",
      "Acceptance decision must be an ordinary object.",
    );
  }

  if (
    value.type
    !== ACCEPTANCE_DECISION_TYPE
  ) {
    throw acceptanceError(
      "INVALID_ACCEPTANCE_DECISION_TYPE",
      "Acceptance decision has an invalid type discriminator.",
    );
  }

  for (
    const [
      path,
      item,
    ]
    of [
      [
        "acceptanceDecision.id",
        value.id,
      ],
      [
        "acceptanceDecision.evaluationResultId",
        value.evaluationResultId,
      ],
      [
        "acceptanceDecision.subjectId",
        value.subjectId,
      ],
      [
        "acceptanceDecision.policyId",
        value.policyId,
      ],
      [
        "acceptanceDecision.policyVersion",
        value.policyVersion,
      ],
    ] as const
  ) {
    validateRequiredString(
      item,
      path,
    );
  }

  if (
    !isAcceptanceOutcome(
      value.outcome,
    )
  ) {
    throw acceptanceError(
      "INVALID_ACCEPTANCE_OUTCOME",
      "Acceptance decision has an unsupported outcome.",
    );
  }

  validateRequirementResults(
    value.requirements,
  );

  for (
    const [
      path,
      collection,
    ]
    of [
      [
        "acceptanceDecision.satisfiedRequirementIds",
        value.satisfiedRequirementIds,
      ],
      [
        "acceptanceDecision.violatedRequirementIds",
        value.violatedRequirementIds,
      ],
      [
        "acceptanceDecision.unresolvedRequirementIds",
        value.unresolvedRequirementIds,
      ],
      [
        "acceptanceDecision.notApplicableRequirementIds",
        value.notApplicableRequirementIds,
      ],
      [
        "acceptanceDecision.evidenceIds",
        value.evidenceIds,
      ],
      [
        "acceptanceDecision.assumptionIds",
        value.assumptionIds,
      ],
      [
        "acceptanceDecision.unknowns",
        value.unknowns,
      ],
      [
        "acceptanceDecision.conflicts",
        value.conflicts,
      ],
    ] as const
  ) {
    validateStringCollection(
      collection,
      path,
    );
  }

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.decidedAt,
    "acceptanceDecision.decidedAt",
  );

  validateDecisionSemantics(
    value as unknown as
      AcceptanceDecision,
  );
}


/**
 * Non-throwing decision guard.
 */
export function isAcceptanceDecision(
  value:
    unknown,
): value is AcceptanceDecision {
  try {
    assertAcceptanceDecision(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Vocabulary guards.
 */
export function isAcceptancePolicyStatus(
  value:
    unknown,
): value is AcceptancePolicyStatus {
  return includesString(
    ACCEPTANCE_POLICY_STATUSES,
    value,
  );
}


export function isAcceptanceRequirementKind(
  value:
    unknown,
): value is AcceptanceRequirementKind {
  return includesString(
    ACCEPTANCE_REQUIREMENT_KINDS,
    value,
  );
}


export function isAcceptanceRequirementStrength(
  value:
    unknown,
): value is AcceptanceRequirementStrength {
  return includesString(
    ACCEPTANCE_REQUIREMENT_STRENGTHS,
    value,
  );
}


export function isAcceptanceScoreOperator(
  value:
    unknown,
): value is AcceptanceScoreOperator {
  return includesString(
    ACCEPTANCE_SCORE_OPERATORS,
    value,
  );
}


export function isAcceptanceRequirementOutcome(
  value:
    unknown,
): value is AcceptanceRequirementOutcome {
  return includesString(
    ACCEPTANCE_REQUIREMENT_OUTCOMES,
    value,
  );
}


export function isAcceptanceOutcome(
  value:
    unknown,
): value is AcceptanceOutcome {
  return includesString(
    ACCEPTANCE_OUTCOMES,
    value,
  );
}


/**
 * Decision helpers.
 */
export function isAccepted(
  decision:
    AcceptanceDecision,
): boolean {
  assertAcceptanceDecision(
    decision,
  );

  return decision.outcome
    === "accepted";
}


export function isRejected(
  decision:
    AcceptanceDecision,
): boolean {
  assertAcceptanceDecision(
    decision,
  );

  return decision.outcome
    === "rejected";
}


export function isAcceptanceDeferred(
  decision:
    AcceptanceDecision,
): boolean {
  assertAcceptanceDecision(
    decision,
  );

  return decision.outcome
    === "deferred";
}


export function hasUnresolvedAcceptance(
  decision:
    AcceptanceDecision,
): boolean {
  assertAcceptanceDecision(
    decision,
  );

  return (
    decision.outcome
    === "unresolved"
    || decision
      .unresolvedRequirementIds
      .length > 0
    || decision.unknowns.length > 0
    || decision.conflicts.length > 0
  );
}


export function getAcceptanceRequirementResult(
  decision:
    AcceptanceDecision,

  requirementId:
    AcceptanceRequirementId,
): AcceptanceRequirementResult
  | undefined {
  assertAcceptanceDecision(
    decision,
  );

  validateRequiredString(
    requirementId,
    "requirementId",
  );

  return decision.requirements.find(
    requirement =>
      requirement.requirementId
      === requirementId,
  );
}


/**
 * Validate construction options.
 */
function validateOptions(
  value:
    unknown,
): asserts value is CreateAcceptanceEvaluatorOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw acceptanceError(
      "INVALID_ACCEPTANCE_EVALUATOR_OPTIONS",
      "Acceptance evaluator options must be an ordinary object.",
    );
  }

  validatePolicy(
    value.policy,
  );

  validateAttribution(
    value.attribution,
  );

  if (
    value.customEvaluators
    !== undefined
  ) {
    validateCustomEvaluators(
      value.customEvaluators,
    );
  }

  if (
    value.runtime !== undefined
  ) {
    validateRuntimeInput(
      value.runtime,
    );
  }
}


/**
 * Validate acceptance policy.
 */
function validatePolicy(
  value:
    unknown,
): asserts value is AcceptancePolicy {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw acceptanceError(
      "INVALID_ACCEPTANCE_POLICY",
      "Acceptance policy must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "acceptancePolicy.id",
  );

  validateRequiredString(
    value.version,
    "acceptancePolicy.version",
  );

  if (
    !isAcceptancePolicyStatus(
      value.status,
    )
  ) {
    throw acceptanceError(
      "INVALID_ACCEPTANCE_POLICY_STATUS",
      "Acceptance policy has an unsupported status.",
    );
  }

  validateRequiredString(
    value.name,
    "acceptancePolicy.name",
  );

  validateRequiredString(
    value.description,
    "acceptancePolicy.description",
  );

  validateRequirements(
    value.requirements,
  );

  if (
    typeof value
      .boundedEvaluationPreventsAcceptance
    !== "boolean"
    || typeof value
      .unresolvedRequiredPreventsAcceptance
      !== "boolean"
  ) {
    throw acceptanceError(
      "INVALID_ACCEPTANCE_POLICY",
      "Acceptance policy flags must be boolean.",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "acceptancePolicy.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "acceptancePolicy.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "acceptancePolicy.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "acceptancePolicy.conflicts",
  );
}


/**
 * Validate acceptance requirements.
 */
function validateRequirements(
  value:
    unknown,
): asserts value is readonly AcceptanceRequirement[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw acceptanceError(
      "INVALID_ACCEPTANCE_REQUIREMENTS",
      "Acceptance requirements must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const requirement
    of value
  ) {
    if (
      !isOrdinaryRecord(
        requirement,
      )
    ) {
      throw acceptanceError(
        "INVALID_ACCEPTANCE_REQUIREMENT",
        "Acceptance requirement must be an ordinary object.",
      );
    }

    validateRequiredString(
      requirement.id,
      "acceptanceRequirement.id",
    );

    if (
      !isAcceptanceRequirementKind(
        requirement.kind,
      )
      || !isAcceptanceRequirementStrength(
        requirement.strength,
      )
    ) {
      throw acceptanceError(
        "INVALID_ACCEPTANCE_REQUIREMENT",
        "Acceptance requirement contains unsupported vocabulary.",
      );
    }

    if (
      requirement.applicability
      !== undefined
    ) {
      validateApplicability(
        requirement.applicability,
      );
    }

    validateRequiredString(
      requirement.rationale,
      "acceptanceRequirement.rationale",
    );

    validateStringCollection(
      requirement.evidenceIds,
      "acceptanceRequirement.evidenceIds",
    );

    validateStringCollection(
      requirement.assumptionIds,
      "acceptanceRequirement.assumptionIds",
    );

    validateStringCollection(
      requirement.unknowns,
      "acceptanceRequirement.unknowns",
    );

    validateStringCollection(
      requirement.conflicts,
      "acceptanceRequirement.conflicts",
    );

    switch (
      requirement.kind
    ) {
      case "criterion":
        validateRequiredString(
          requirement.criterionId,
          "acceptanceRequirement.criterionId",
        );

        validateCriterionOutcomes(
          requirement.acceptedOutcomes,
          "acceptanceRequirement.acceptedOutcomes",
        );

        if (
          requirement.acceptedOutcomes
            .length === 0
        ) {
          throw acceptanceError(
            "EMPTY_ACCEPTANCE_OUTCOME_SET",
            "Criterion acceptance requirement requires at least one accepted outcome.",
          );
        }

        break;

      case "aggregate-outcome":
        validateEvaluationOutcomes(
          requirement.acceptedOutcomes,
          "acceptanceRequirement.acceptedOutcomes",
        );

        if (
          requirement.acceptedOutcomes
            .length === 0
        ) {
          throw acceptanceError(
            "EMPTY_ACCEPTANCE_OUTCOME_SET",
            "Aggregate acceptance requirement requires at least one accepted outcome.",
          );
        }

        break;

      case "score-threshold":
        if (
          !isAcceptanceScoreOperator(
            requirement.operator,
          )
        ) {
          throw acceptanceError(
            "INVALID_ACCEPTANCE_SCORE_OPERATOR",
            "Score requirement has an unsupported operator.",
          );
        }

        validateFiniteNumber(
          requirement.threshold,
          "acceptanceRequirement.threshold",
        );

        break;

      case "custom":
        validateStructuralName(
          requirement.customKind,
          "acceptanceRequirement.customKind",
        );

        break;

      case "no-bounds":
      case "no-unknowns":
      case "no-conflicts":
        break;
    }

    ids.push(
      requirement.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "acceptancePolicy.requirements",
  );
}


/**
 * Validate requirement applicability.
 */
function validateApplicability(
  value:
    unknown,
): asserts value is AcceptanceApplicability {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw acceptanceError(
      "INVALID_ACCEPTANCE_APPLICABILITY",
      "Acceptance applicability must be an ordinary object.",
    );
  }

  if (
    value.evaluationOutcomes
    !== undefined
  ) {
    validateEvaluationOutcomes(
      value.evaluationOutcomes,
      "acceptanceApplicability.evaluationOutcomes",
    );
  }

  if (
    value.subjectKinds !== undefined
  ) {
    if (
      !Array.isArray(
        value.subjectKinds,
      )
      || value.subjectKinds.some(
        subjectKind =>
          subjectKind
            !== "reasoning-result"
          && subjectKind !== "artifact"
          && subjectKind !== "candidate"
          && subjectKind !== "proposal"
          && subjectKind !== "plan"
          && subjectKind !== "observation"
          && subjectKind !== "external"
          && subjectKind !== "custom",
      )
    ) {
      throw acceptanceError(
        "INVALID_ACCEPTANCE_APPLICABILITY",
        "Acceptance applicability contains an unsupported subject kind.",
      );
    }

    assertUniqueStrings(
      value.subjectKinds,
      "acceptanceApplicability.subjectKinds",
    );
  }
}


/**
 * Validate custom evaluator collection.
 */
function validateCustomEvaluators(
  value:
    unknown,
): asserts value is readonly CustomAcceptanceRequirementEvaluator[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw acceptanceError(
      "INVALID_CUSTOM_ACCEPTANCE_EVALUATORS",
      "Custom acceptance evaluators must be an array.",
    );
  }

  const names:
    string[] = [];

  for (
    const evaluator
    of value
  ) {
    if (
      !isOrdinaryRecord(
        evaluator,
      )
      || typeof evaluator.evaluate
        !== "function"
    ) {
      throw acceptanceError(
        "INVALID_CUSTOM_ACCEPTANCE_EVALUATOR",
        "Custom acceptance evaluator is invalid.",
      );
    }

    validateStructuralName(
      evaluator.name,
      "customAcceptanceEvaluator.name",
    );

    names.push(
      evaluator.name,
    );
  }

  assertUniqueStrings(
    names,
    "customAcceptanceEvaluators",
  );
}


/**
 * Validate custom result.
 */
function validateCustomResult(
  value:
    unknown,
): asserts value is {
  readonly outcome:
    "satisfied"
    | "violated"
    | "unresolved";

  readonly reason:
    string;

  readonly evidenceIds?:
    readonly string[];

  readonly assumptionIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];
} {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.outcome !== "satisfied"
      && value.outcome !== "violated"
      && value.outcome !== "unresolved"
    )
  ) {
    throw acceptanceError(
      "INVALID_CUSTOM_ACCEPTANCE_RESULT",
      "Custom acceptance evaluator returned an invalid result.",
    );
  }

  validateRequiredString(
    value.reason,
    "customAcceptanceResult.reason",
  );

  for (
    const [
      path,
      collection,
    ]
    of [
      [
        "customAcceptanceResult.evidenceIds",
        value.evidenceIds
        ?? [],
      ],
      [
        "customAcceptanceResult.assumptionIds",
        value.assumptionIds
        ?? [],
      ],
      [
        "customAcceptanceResult.unknowns",
        value.unknowns
        ?? [],
      ],
      [
        "customAcceptanceResult.conflicts",
        value.conflicts
        ?? [],
      ],
    ] as const
  ) {
    validateStringCollection(
      collection,
      path,
    );
  }

  if (
    value.outcome === "unresolved"
    && (
      value.unknowns
      ?? []
    ).length === 0
    && (
      value.conflicts
      ?? []
    ).length === 0
  ) {
    throw acceptanceError(
      "UNRESOLVED_CUSTOM_ACCEPTANCE_WITHOUT_STRUCTURE",
      "Unresolved custom acceptance result requires an unknown or conflict.",
    );
  }
}


/**
 * Validate requirement results.
 */
function validateRequirementResults(
  value:
    unknown,
): asserts value is readonly AcceptanceRequirementResult[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw acceptanceError(
      "INVALID_ACCEPTANCE_REQUIREMENT_RESULTS",
      "Acceptance requirement results must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const result
    of value
  ) {
    if (
      !isOrdinaryRecord(
        result,
      )
    ) {
      throw acceptanceError(
        "INVALID_ACCEPTANCE_REQUIREMENT_RESULT",
        "Acceptance requirement result must be an ordinary object.",
      );
    }

    validateRequiredString(
      result.requirementId,
      "acceptanceRequirementResult.requirementId",
    );

    if (
      !isAcceptanceRequirementKind(
        result.kind,
      )
      || !isAcceptanceRequirementStrength(
        result.strength,
      )
      || !isAcceptanceRequirementOutcome(
        result.outcome,
      )
    ) {
      throw acceptanceError(
        "INVALID_ACCEPTANCE_REQUIREMENT_RESULT",
        "Acceptance requirement result contains unsupported vocabulary.",
      );
    }

    validateRequiredString(
      result.reason,
      "acceptanceRequirementResult.reason",
    );

    if (
      result.criterionId
      !== undefined
    ) {
      validateRequiredString(
        result.criterionId,
        "acceptanceRequirementResult.criterionId",
      );
    }

    if (
      result.criterionOutcome
      !== undefined
      && result.criterionOutcome
      !== "satisfied"
      && result.criterionOutcome
      !== "violated"
      && result.criterionOutcome
      !== "unresolved"
      && result.criterionOutcome
      !== "not-applicable"
    ) {
      throw acceptanceError(
        "INVALID_ACCEPTANCE_REQUIREMENT_RESULT",
        "Acceptance criterion result contains an unsupported outcome.",
      );
    }

    for (
      const number
      of [
        result.observedScore,
        result.threshold,
      ]
    ) {
      if (
        number !== undefined
      ) {
        validateFiniteNumber(
          number,
          "acceptanceRequirementResult.score",
        );
      }
    }

    if (
      result.scoreOperator
      !== undefined
      && !isAcceptanceScoreOperator(
        result.scoreOperator,
      )
    ) {
      throw acceptanceError(
        "INVALID_ACCEPTANCE_SCORE_OPERATOR",
        "Acceptance result contains an unsupported score operator.",
      );
    }

    validateStringCollection(
      result.evidenceIds,
      "acceptanceRequirementResult.evidenceIds",
    );

    validateStringCollection(
      result.assumptionIds,
      "acceptanceRequirementResult.assumptionIds",
    );

    validateStringCollection(
      result.unknowns,
      "acceptanceRequirementResult.unknowns",
    );

    validateStringCollection(
      result.conflicts,
      "acceptanceRequirementResult.conflicts",
    );

    if (
      result.outcome === "unresolved"
      && result.unknowns.length === 0
      && result.conflicts.length === 0
    ) {
      throw acceptanceError(
        "UNRESOLVED_ACCEPTANCE_WITHOUT_STRUCTURE",
        "Unresolved acceptance requirement requires an unknown or conflict.",
      );
    }

    ids.push(
      result.requirementId as string,
    );
  }

  assertUniqueStrings(
    ids,
    "acceptanceDecision.requirements",
  );
}


/**
 * Validate aggregate decision semantics.
 *
 * The policy itself is not embedded in the decision, so this validator
 * verifies structural partitioning and outcome consistency that can be
 * derived solely from the recorded requirement results.
 */
function validateDecisionSemantics(
  decision:
    AcceptanceDecision,
): void {
  const ids =
    new Set(
      decision.requirements.map(
        requirement =>
          requirement.requirementId,
      ),
    );

  const partitioned = [
    ...decision.satisfiedRequirementIds,
    ...decision.violatedRequirementIds,
    ...decision.unresolvedRequirementIds,
    ...decision.notApplicableRequirementIds,
  ];

  if (
    partitioned.length !== ids.size
    || new Set(
      partitioned,
    ).size !== partitioned.length
    || partitioned.some(
      requirementId =>
        !ids.has(
          requirementId,
        ),
    )
  ) {
    throw acceptanceError(
      "INVALID_ACCEPTANCE_REQUIREMENT_PARTITION",
      "Acceptance requirement collections must partition all results exactly once.",
    );
  }

  for (
    const requirement
    of decision.requirements
  ) {
    const collection =
      requirement.outcome
      === "satisfied"
        ? decision
          .satisfiedRequirementIds
        : requirement.outcome
          === "violated"
          ? decision
            .violatedRequirementIds
          : requirement.outcome
            === "unresolved"
            ? decision
              .unresolvedRequirementIds
            : decision
              .notApplicableRequirementIds;

    if (
      !collection.includes(
        requirement.requirementId,
      )
    ) {
      throw acceptanceError(
        "INVALID_ACCEPTANCE_REQUIREMENT_PARTITION",
        `Acceptance requirement ${requirement.requirementId} appears in the wrong outcome collection.`,
      );
    }
  }

  if (
    decision.outcome === "rejected"
    && !decision.requirements.some(
      requirement =>
        requirement.strength
        === "required"
        && requirement.outcome
          === "violated",
    )
  ) {
    throw acceptanceError(
      "REJECTED_ACCEPTANCE_WITHOUT_REQUIRED_VIOLATION",
      "Rejected acceptance requires a violated required requirement.",
    );
  }

  if (
    decision.outcome === "deferred"
    && !decision.requirements.some(
      requirement =>
        requirement.strength
        === "conditional"
        && requirement.outcome
          === "violated",
    )
  ) {
    throw acceptanceError(
      "DEFERRED_ACCEPTANCE_WITHOUT_CONDITIONAL_VIOLATION",
      "Deferred acceptance requires a violated conditional requirement.",
    );
  }

  if (
    decision.outcome === "accepted"
    && decision.requirements.some(
      requirement =>
        (
          requirement.strength
          === "required"
          || requirement.strength
            === "conditional"
        )
        && requirement.outcome
          !== "satisfied"
        && requirement.outcome
          !== "not-applicable",
    )
  ) {
    throw acceptanceError(
      "ACCEPTED_WITH_UNSATISFIED_REQUIREMENT",
      "Accepted decision cannot retain an unsatisfied required or conditional requirement.",
    );
  }
}


/**
 * Select requirement IDs by outcome.
 */
function selectRequirementIds(
  results:
    readonly AcceptanceRequirementResult[],

  outcome:
    AcceptanceRequirementOutcome,
): readonly AcceptanceRequirementId[] {
  return frozenStrings(
    results
      .filter(
        result =>
          result.outcome === outcome,
      )
      .map(
        result =>
          result.requirementId,
      ),
  );
}


/**
 * Validate evaluation-result outcome collections.
 */
function validateEvaluationOutcomes(
  value:
    unknown,

  path:
    string,
): asserts value is readonly EvaluationResult["outcome"][] {
  if (
    !Array.isArray(
      value,
    )
    || value.some(
      outcome =>
        outcome !== "satisfied"
        && outcome !== "violated"
        && outcome !== "unresolved"
        && outcome !== "not-applicable"
        && outcome !== "bounded",
    )
  ) {
    throw acceptanceError(
      "INVALID_ACCEPTANCE_EVALUATION_OUTCOME",
      `${path} contains an unsupported evaluation outcome.`,
      path,
    );
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
  );
}


/**
 * Validate criterion outcome collections.
 */
function validateCriterionOutcomes(
  value:
    unknown,

  path:
    string,
): asserts value is readonly EvaluationCriterionOutcome[] {
  if (
    !Array.isArray(
      value,
    )
    || value.some(
      outcome =>
        outcome !== "satisfied"
        && outcome !== "violated"
        && outcome !== "unresolved"
        && outcome !== "not-applicable",
    )
  ) {
    throw acceptanceError(
      "INVALID_ACCEPTANCE_CRITERION_OUTCOME",
      `${path} contains an unsupported criterion outcome.`,
      path,
    );
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
  );
}


/**
 * Acceptance structural/runtime failure vocabulary.
 *
 * Accepted, rejected, deferred, unresolved, and not-applicable are
 * ordinary policy outcomes rather than exceptions.
 */
export type AcceptanceErrorCode =
  | "INVALID_ACCEPTANCE_EVALUATOR_OPTIONS"
  | "INVALID_ACCEPTANCE_POLICY"
  | "INVALID_ACCEPTANCE_POLICY_STATUS"
  | "INVALID_ACCEPTANCE_REQUIREMENTS"
  | "INVALID_ACCEPTANCE_REQUIREMENT"
  | "INVALID_ACCEPTANCE_APPLICABILITY"
  | "INVALID_ACCEPTANCE_EVALUATION_OUTCOME"
  | "INVALID_ACCEPTANCE_CRITERION_OUTCOME"
  | "EMPTY_ACCEPTANCE_OUTCOME_SET"
  | "INVALID_ACCEPTANCE_SCORE_OPERATOR"
  | "INVALID_CUSTOM_ACCEPTANCE_EVALUATORS"
  | "INVALID_CUSTOM_ACCEPTANCE_EVALUATOR"
  | "INVALID_CUSTOM_ACCEPTANCE_RESULT"
  | "UNRESOLVED_CUSTOM_ACCEPTANCE_WITHOUT_STRUCTURE"
  | "INVALID_ACCEPTANCE_DECISION"
  | "INVALID_ACCEPTANCE_DECISION_TYPE"
  | "INVALID_ACCEPTANCE_OUTCOME"
  | "INVALID_ACCEPTANCE_REQUIREMENT_RESULTS"
  | "INVALID_ACCEPTANCE_REQUIREMENT_RESULT"
  | "UNRESOLVED_ACCEPTANCE_WITHOUT_STRUCTURE"
  | "INVALID_ACCEPTANCE_REQUIREMENT_PARTITION"
  | "REJECTED_ACCEPTANCE_WITHOUT_REQUIRED_VIOLATION"
  | "DEFERRED_ACCEPTANCE_WITHOUT_CONDITIONAL_VIOLATION"
  | "ACCEPTED_WITH_UNSATISFIED_REQUIREMENT"
  | "INVALID_ACCEPTANCE_ATTRIBUTION"
  | "INVALID_ACCEPTANCE_RUNTIME"
  | "INVALID_ACCEPTANCE_TIMESTAMP"
  | "INVALID_ACCEPTANCE_NUMBER"
  | "INVALID_ACCEPTANCE_FIELD"
  | "DUPLICATE_ACCEPTANCE_VALUE";


export interface AcceptanceErrorOptions {
  readonly code:
    AcceptanceErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical structural/runtime acceptance failure.
 */
export class AcceptanceError
  extends Error {

  readonly code:
    AcceptanceErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      AcceptanceErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "AcceptanceError";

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


function acceptanceError(
  code:
    AcceptanceErrorCode,

  message:
    string,

  path?:
    string,
): AcceptanceError {
  return new AcceptanceError({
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
 * Runtime handling.
 */
function validateRuntimeInput(
  value:
    unknown,
): asserts value is Partial<
  AcceptanceEvaluatorRuntime
> {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.now !== undefined
      && typeof value.now !== "function"
    )
    || (
      value.createId !== undefined
      && typeof value.createId
        !== "function"
    )
  ) {
    throw acceptanceError(
      "INVALID_ACCEPTANCE_RUNTIME",
      "Acceptance evaluator runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      AcceptanceEvaluatorRuntime
    >
    | undefined,
): AcceptanceEvaluatorRuntime {
  return Object.freeze({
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
  });
}


function createRuntimeId(
  runtime:
    AcceptanceEvaluatorRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "acceptanceEvaluator.runtime.createId",
  );

  return id;
}


/**
 * Shared structural helpers.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is ReasoningAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw acceptanceError(
      "INVALID_ACCEPTANCE_ATTRIBUTION",
      "Acceptance attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "acceptanceAttribution.observerContextId",
  );

  for (
    const item
    of [
      value.operationId,
      value.contextId,
      value.reasonerId,
      value.reasonerVersion,
    ]
  ) {
    if (
      item !== undefined
    ) {
      validateRequiredString(
        item,
        "acceptanceAttribution",
      );
    }
  }
}


function freezeAttribution(
  value:
    ReasoningAttribution,
): ReasoningAttribution {
  return Object.freeze({
    ...value,
  });
}


function freezePolicy(
  value:
    AcceptancePolicy,
): AcceptancePolicy {
  return deepFreeze({
    ...value,

    requirements:
      value.requirements.map(
        requirement => ({
          ...requirement,

          ...(requirement.applicability
            !== undefined
            ? {
                applicability: {
                  ...requirement
                    .applicability,

                  ...(requirement
                    .applicability
                    .evaluationOutcomes
                    !== undefined
                    ? {
                        evaluationOutcomes:
                          frozenStrings(
                            requirement
                              .applicability
                              .evaluationOutcomes,
                          ),
                      }
                    : {}),

                  ...(requirement
                    .applicability
                    .subjectKinds
                    !== undefined
                    ? {
                        subjectKinds:
                          frozenStrings(
                            requirement
                              .applicability
                              .subjectKinds,
                          ),
                      }
                    : {}),
                },
              }
            : {}),

          evidenceIds:
            frozenStrings(
              requirement.evidenceIds,
            ),

          assumptionIds:
            frozenStrings(
              requirement.assumptionIds,
            ),

          unknowns:
            frozenStrings(
              requirement.unknowns,
            ),

          conflicts:
            frozenStrings(
              requirement.conflicts,
            ),
        }),
      ),

    evidenceIds:
      frozenStrings(
        value.evidenceIds,
      ),

    assumptionIds:
      frozenStrings(
        value.assumptionIds,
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


function validateStructuralName(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  validateRequiredString(
    value,
    path,
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw acceptanceError(
      "INVALID_ACCEPTANCE_FIELD",
      `${path} contains unsupported characters.`,
      path,
    );
  }
}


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
    throw acceptanceError(
      "INVALID_ACCEPTANCE_FIELD",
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
    throw acceptanceError(
      "INVALID_ACCEPTANCE_FIELD",
      `${path} cannot be empty.`,
      path,
    );
  }
}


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
    throw acceptanceError(
      "INVALID_ACCEPTANCE_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


function validateFiniteNumber(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isFinite(
      value,
    )
  ) {
    throw acceptanceError(
      "INVALID_ACCEPTANCE_NUMBER",
      `${path} must be a finite number.`,
      path,
    );
  }
}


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
      throw acceptanceError(
        "DUPLICATE_ACCEPTANCE_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
    );
  }
}


function uniqueStrings<
  T extends string,
>(
  values:
    readonly T[],
): readonly T[] {
  return Object.freeze([
    ...new Set(
      values,
    ),
  ]);
}


function frozenStrings<
  T extends string,
>(
  values:
    readonly T[],
): readonly T[] {
  return Object.freeze([
    ...values,
  ]);
}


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
      vocabulary as readonly string[]
    ).includes(
      value,
    )
  );
}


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
