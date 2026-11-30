/**
 * NIMMS / Evaluation
 * Canonical disqualification-policy boundary.
 *
 * A Disqualifier applies explicit exclusion rules to an existing
 * EvaluationResult.
 *
 * It preserves:
 *
 *   - stable assessment identity;
 *   - explicit evaluation lineage;
 *   - explicit policy identity and version;
 *   - rule-level outcomes;
 *   - criterion and aggregate-result references;
 *   - explicit score boundaries;
 *   - evidence and assumptions;
 *   - unknowns and conflicts;
 *   - attribution and assessment time.
 *
 * It does NOT:
 *
 *   - re-evaluate the subject;
 *   - invent disqualification rules;
 *   - infer disqualification from acceptance rejection;
 *   - infer disqualification from an evaluation violation;
 *   - infer score direction;
 *   - convert disqualification into falsehood;
 *   - determine acceptance;
 *   - authorize actions;
 *   - execute actions;
 *   - invoke an LLM;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   evaluation violated    != disqualified
 *   acceptance rejected    != disqualified
 *   disqualified           != false
 *   not disqualified       != accepted
 *   rule triggered         != subject globally invalid
 *   unresolved             != cleared
 *   score threshold        != preference without policy
 *   bounded evaluation     != automatic disqualification
 *   disqualified           != unauthorized
 */

import type {
  EvaluationCriterionId,
  EvaluationCriterionOutcome,
  EvaluationCriterionResult,
  EvaluationOutcome,
  EvaluationResult,
  EvaluationResultId,
  EvaluationSubjectKind,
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
export const DISQUALIFICATION_ASSESSMENT_TYPE =
  "nimms-disqualification-assessment" as const;


/**
 * Stable identities.
 */
export type DisqualificationPolicyId =
  string;


export type DisqualificationRuleId =
  string;


export type DisqualificationAssessmentId =
  string;


/**
 * Policy lifecycle.
 */
export const DISQUALIFICATION_POLICY_STATUSES =
  Object.freeze([
    "draft",
    "active",
    "inactive",
    "retired",
    "historical",
  ] as const);


export type DisqualificationPolicyStatus =
  typeof DISQUALIFICATION_POLICY_STATUSES[number];


/**
 * Rule kinds.
 */
export const DISQUALIFICATION_RULE_KINDS =
  Object.freeze([
    "criterion-outcome",
    "aggregate-outcome",
    "score-threshold",
    "bounded-evaluation",
    "has-unknowns",
    "has-conflicts",
    "custom",
  ] as const);


export type DisqualificationRuleKind =
  typeof DISQUALIFICATION_RULE_KINDS[number];


/**
 * Rule severity.
 *
 * `absolute`
 *     A triggered rule disqualifies the evaluation.
 *
 * `conditional`
 *     A triggered rule produces a conditional disqualification outcome.
 *
 * `advisory`
 *     A triggered rule remains visible but does not independently
 *     disqualify the evaluation.
 */
export const DISQUALIFICATION_RULE_SEVERITIES =
  Object.freeze([
    "absolute",
    "conditional",
    "advisory",
  ] as const);


export type DisqualificationRuleSeverity =
  typeof DISQUALIFICATION_RULE_SEVERITIES[number];


/**
 * Explicit score operators.
 *
 * Direction is always supplied by policy. The disqualifier does not
 * assume that higher or lower scores are preferable.
 */
export const DISQUALIFICATION_SCORE_OPERATORS =
  Object.freeze([
    "greater-than",
    "greater-than-or-equal",
    "less-than",
    "less-than-or-equal",
    "equals",
    "not-equals",
  ] as const);


export type DisqualificationScoreOperator =
  typeof DISQUALIFICATION_SCORE_OPERATORS[number];


/**
 * Rule-assessment outcomes.
 *
 * `triggered`
 *     The declared disqualification condition is present.
 *
 * `clear`
 *     The declared condition is explicitly absent.
 *
 * `unresolved`
 *     Available evaluation structure cannot determine whether the
 *     condition is present.
 *
 * `not-applicable`
 *     The rule does not apply to this evaluation.
 */
export const DISQUALIFICATION_RULE_OUTCOMES =
  Object.freeze([
    "triggered",
    "clear",
    "unresolved",
    "not-applicable",
  ] as const);


export type DisqualificationRuleOutcome =
  typeof DISQUALIFICATION_RULE_OUTCOMES[number];


/**
 * Aggregate outcomes.
 *
 * `disqualified`
 *     At least one applicable absolute rule is triggered.
 *
 * `conditionally-disqualified`
 *     No absolute rule is triggered, but at least one conditional rule
 *     is triggered.
 *
 * `clear`
 *     Every applicable absolute and conditional rule is explicitly clear.
 *
 * `unresolved`
 *     No rule establishes disqualification, but one or more relevant
 *     rules remain unresolved.
 *
 * `not-applicable`
 *     The policy is inactive or no rules apply.
 */
export const DISQUALIFICATION_OUTCOMES =
  Object.freeze([
    "disqualified",
    "conditionally-disqualified",
    "clear",
    "unresolved",
    "not-applicable",
  ] as const);


export type DisqualificationOutcome =
  typeof DISQUALIFICATION_OUTCOMES[number];


/**
 * Optional rule applicability.
 */
export interface DisqualificationApplicability {
  readonly evaluationOutcomes?:
    readonly EvaluationOutcome[];

  readonly subjectKinds?:
    readonly EvaluationSubjectKind[];
}


/**
 * Common rule fields.
 */
export interface DisqualificationRuleBase {
  readonly id:
    DisqualificationRuleId;

  readonly severity:
    DisqualificationRuleSeverity;

  readonly applicability?:
    DisqualificationApplicability;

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
 * Trigger on an explicit criterion outcome.
 */
export interface CriterionOutcomeDisqualificationRule
  extends DisqualificationRuleBase {

  readonly kind:
    "criterion-outcome";

  readonly criterionId:
    EvaluationCriterionId;

  readonly triggeringOutcomes:
    readonly EvaluationCriterionOutcome[];
}


/**
 * Trigger on the aggregate evaluation outcome.
 */
export interface AggregateOutcomeDisqualificationRule
  extends DisqualificationRuleBase {

  readonly kind:
    "aggregate-outcome";

  readonly triggeringOutcomes:
    readonly EvaluationOutcome[];
}


/**
 * Trigger on an explicit aggregate score boundary.
 */
export interface ScoreThresholdDisqualificationRule
  extends DisqualificationRuleBase {

  readonly kind:
    "score-threshold";

  readonly operator:
    DisqualificationScoreOperator;

  readonly threshold:
    number;
}


/**
 * Trigger when the evaluation is bounded.
 */
export interface BoundedEvaluationDisqualificationRule
  extends DisqualificationRuleBase {

  readonly kind:
    "bounded-evaluation";
}


/**
 * Trigger when explicit unknowns exist.
 */
export interface UnknownsDisqualificationRule
  extends DisqualificationRuleBase {

  readonly kind:
    "has-unknowns";

  /**
   * Minimum number of unknowns required to trigger the rule.
   */
  readonly minimumCount:
    number;
}


/**
 * Trigger when explicit conflicts exist.
 */
export interface ConflictsDisqualificationRule
  extends DisqualificationRuleBase {

  readonly kind:
    "has-conflicts";

  /**
   * Minimum number of conflicts required to trigger the rule.
   */
  readonly minimumCount:
    number;
}


/**
 * Custom rule.
 */
export interface CustomDisqualificationRule
  extends DisqualificationRuleBase {

  readonly kind:
    "custom";

  readonly customKind:
    string;
}


/**
 * Canonical disqualification-rule union.
 */
export type DisqualificationRule =
  | CriterionOutcomeDisqualificationRule
  | AggregateOutcomeDisqualificationRule
  | ScoreThresholdDisqualificationRule
  | BoundedEvaluationDisqualificationRule
  | UnknownsDisqualificationRule
  | ConflictsDisqualificationRule
  | CustomDisqualificationRule;


/**
 * Explicit disqualification policy.
 */
export interface DisqualificationPolicy {
  readonly id:
    DisqualificationPolicyId;

  readonly version:
    string;

  readonly status:
    DisqualificationPolicyStatus;

  readonly name:
    string;

  readonly description:
    string;

  readonly rules:
    readonly DisqualificationRule[];

  /**
   * When true, an unresolved absolute rule prevents a clear assessment.
   */
  readonly unresolvedAbsolutePreventsClearance:
    boolean;

  /**
   * When true, an unresolved conditional rule prevents a clear
   * assessment.
   */
  readonly unresolvedConditionalPreventsClearance:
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
 * Result for one explicit disqualification rule.
 */
export interface DisqualificationRuleResult {
  readonly ruleId:
    DisqualificationRuleId;

  readonly kind:
    DisqualificationRuleKind;

  readonly severity:
    DisqualificationRuleSeverity;

  readonly outcome:
    DisqualificationRuleOutcome;

  readonly reason:
    string;

  readonly criterionId?:
    EvaluationCriterionId;

  readonly criterionOutcome?:
    EvaluationCriterionOutcome;

  readonly evaluationOutcome?:
    EvaluationOutcome;

  readonly observedScore?:
    number;

  readonly threshold?:
    number;

  readonly scoreOperator?:
    DisqualificationScoreOperator;

  readonly observedCount?:
    number;

  readonly minimumCount?:
    number;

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
 * Custom rule evaluator.
 */
export interface CustomDisqualificationRuleEvaluator {
  readonly name:
    string;

  evaluate(
    input:
      {
        readonly evaluation:
          EvaluationResult;

        readonly policy:
          DisqualificationPolicy;

        readonly rule:
          CustomDisqualificationRule;
      },
  ):
    | {
        readonly outcome:
          "triggered"
          | "clear"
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
 * Canonical immutable assessment.
 */
export interface DisqualificationAssessment {
  readonly id:
    DisqualificationAssessmentId;

  readonly type:
    typeof DISQUALIFICATION_ASSESSMENT_TYPE;

  readonly evaluationResultId:
    EvaluationResultId;

  readonly subjectId:
    string;

  readonly policyId:
    DisqualificationPolicyId;

  readonly policyVersion:
    string;

  readonly outcome:
    DisqualificationOutcome;

  readonly rules:
    readonly DisqualificationRuleResult[];

  readonly triggeredRuleIds:
    readonly DisqualificationRuleId[];

  readonly clearRuleIds:
    readonly DisqualificationRuleId[];

  readonly unresolvedRuleIds:
    readonly DisqualificationRuleId[];

  readonly notApplicableRuleIds:
    readonly DisqualificationRuleId[];

  readonly absoluteTriggeredRuleIds:
    readonly DisqualificationRuleId[];

  readonly conditionalTriggeredRuleIds:
    readonly DisqualificationRuleId[];

  readonly advisoryTriggeredRuleIds:
    readonly DisqualificationRuleId[];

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

  readonly assessedAt:
    string;
}


/**
 * Runtime.
 */
export interface DisqualifierRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Construction options.
 */
export interface CreateDisqualifierOptions {
  readonly policy:
    DisqualificationPolicy;

  readonly attribution:
    ReasoningAttribution;

  readonly customEvaluators?:
    readonly CustomDisqualificationRuleEvaluator[];

  readonly runtime?:
    Partial<
      DisqualifierRuntime
    >;
}


/**
 * Public boundary.
 */
export interface Disqualifier {
  assess(
    evaluation:
      EvaluationResult,
  ): DisqualificationAssessment;
}


/**
 * Create the canonical disqualifier.
 */
export function createDisqualifier(
  options:
    CreateDisqualifierOptions,
): Disqualifier {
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
      CustomDisqualificationRuleEvaluator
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
    assess(
      evaluation:
        EvaluationResult,
    ): DisqualificationAssessment {
      assertEvaluationResult(
        evaluation,
      );

      const assessedAt =
        runtime.now();

      validateTimestamp(
        assessedAt,
        "disqualificationAssessment.assessedAt",
      );

      if (
        policy.status !== "active"
      ) {
        const assessment =
          createInactivePolicyAssessment({
            evaluation,
            policy,
            attribution,
            runtime,
            assessedAt,
          });

        assertDisqualificationAssessment(
          assessment,
        );

        return assessment;
      }

      const rules =
        Object.freeze(
          policy.rules.map(
            rule =>
              evaluateRule(
                evaluation,
                policy,
                rule,
                customEvaluators,
              ),
          ),
        );

      const assessment:
        DisqualificationAssessment = {
          id:
            createRuntimeId(
              runtime,
              "disqualification_assessment",
            ),

          type:
            DISQUALIFICATION_ASSESSMENT_TYPE,

          evaluationResultId:
            evaluation.id,

          subjectId:
            evaluation.subjectId,

          policyId:
            policy.id,

          policyVersion:
            policy.version,

          outcome:
            determineOutcome(
              policy,
              rules,
            ),

          rules,

          triggeredRuleIds:
            selectRuleOutcomeIds(
              rules,
              "triggered",
            ),

          clearRuleIds:
            selectRuleOutcomeIds(
              rules,
              "clear",
            ),

          unresolvedRuleIds:
            selectRuleOutcomeIds(
              rules,
              "unresolved",
            ),

          notApplicableRuleIds:
            selectRuleOutcomeIds(
              rules,
              "not-applicable",
            ),

          absoluteTriggeredRuleIds:
            selectTriggeredSeverityIds(
              rules,
              "absolute",
            ),

          conditionalTriggeredRuleIds:
            selectTriggeredSeverityIds(
              rules,
              "conditional",
            ),

          advisoryTriggeredRuleIds:
            selectTriggeredSeverityIds(
              rules,
              "advisory",
            ),

          evidenceIds:
            uniqueStrings([
              ...evaluation.evidenceIds,
              ...policy.evidenceIds,

              ...rules.flatMap(
                rule =>
                  rule.evidenceIds,
              ),
            ]),

          assumptionIds:
            uniqueStrings([
              ...evaluation.assumptionIds,
              ...policy.assumptionIds,

              ...rules.flatMap(
                rule =>
                  rule.assumptionIds,
              ),
            ]),

          unknowns:
            uniqueStrings([
              ...evaluation.unknowns,
              ...policy.unknowns,

              ...rules.flatMap(
                rule =>
                  rule.unknowns,
              ),
            ]),

          conflicts:
            uniqueStrings([
              ...evaluation.conflicts,
              ...policy.conflicts,

              ...rules.flatMap(
                rule =>
                  rule.conflicts,
              ),
            ]),

          attribution,

          assessedAt,
        };

      assertDisqualificationAssessment(
        assessment,
      );

      return deepFreeze(
        assessment,
      );
    },
  });
}


/**
 * Convenience standalone assessment.
 */
export function evaluateDisqualification(
  evaluation:
    EvaluationResult,

  options:
    CreateDisqualifierOptions,
): DisqualificationAssessment {
  return createDisqualifier(
    options,
  ).assess(
    evaluation,
  );
}


/**
 * Evaluate one rule.
 */
function evaluateRule(
  evaluation:
    EvaluationResult,

  policy:
    DisqualificationPolicy,

  rule:
    DisqualificationRule,

  customEvaluators:
    ReadonlyMap<
      string,
      CustomDisqualificationRuleEvaluator
    >,
): DisqualificationRuleResult {
  if (
    !ruleApplies(
      evaluation,
      rule,
    )
  ) {
    return createRuleResult({
      evaluation,
      rule,

      outcome:
        "not-applicable",

      reason:
        "disqualification-rule-not-applicable",
    });
  }

  switch (
    rule.kind
  ) {
    case "criterion-outcome":
      return evaluateCriterionRule(
        evaluation,
        rule,
      );

    case "aggregate-outcome":
      return createRuleResult({
        evaluation,
        rule,

        outcome:
          rule.triggeringOutcomes.includes(
            evaluation.outcome,
          )
            ? "triggered"
            : "clear",

        reason:
          rule.triggeringOutcomes.includes(
            evaluation.outcome,
          )
            ? "aggregate-outcome-triggered"
            : "aggregate-outcome-clear",

        evaluationOutcome:
          evaluation.outcome,
      });

    case "score-threshold":
      return evaluateScoreRule(
        evaluation,
        rule,
      );

    case "bounded-evaluation":
      return createRuleResult({
        evaluation,
        rule,

        outcome:
          evaluation.bounded
            ? "triggered"
            : "clear",

        reason:
          evaluation.bounded
            ? "bounded-evaluation-triggered"
            : "evaluation-not-bounded",
      });

    case "has-unknowns":
      return evaluateCountRule(
        evaluation,
        rule,
        evaluation.unknowns.length,
        "unknown",
      );

    case "has-conflicts":
      return evaluateCountRule(
        evaluation,
        rule,
        evaluation.conflicts.length,
        "conflict",
      );

    case "custom": {
      const evaluator =
        customEvaluators.get(
          rule.customKind,
        );

      if (
        evaluator === undefined
      ) {
        return createRuleResult({
          evaluation,
          rule,

          outcome:
            "unresolved",

          reason:
            "custom-disqualification-evaluator-missing",

          additionalUnknowns: [
            `Custom disqualification evaluator ${rule.customKind} is unavailable.`,
          ],
        });
      }

      const result =
        evaluator.evaluate({
          evaluation,
          policy,
          rule,
        });

      validateCustomResult(
        result,
      );

      return createRuleResult({
        evaluation,
        rule,

        outcome:
          result.outcome,

        reason:
          result.reason,

        additionalEvidenceIds:
          result.evidenceIds
          ?? [],

        additionalAssumptionIds:
          result.assumptionIds
          ?? [],

        additionalUnknowns:
          result.unknowns
          ?? [],

        additionalConflicts:
          result.conflicts
          ?? [],
      });
    }
  }
}


/**
 * Evaluate a criterion-outcome rule.
 */
function evaluateCriterionRule(
  evaluation:
    EvaluationResult,

  rule:
    CriterionOutcomeDisqualificationRule,
): DisqualificationRuleResult {
  const criterion =
    evaluation.criteria.find(
      candidate =>
        candidate.criterionId
        === rule.criterionId,
    );

  if (
    criterion === undefined
  ) {
    return createRuleResult({
      evaluation,
      rule,

      outcome:
        "unresolved",

      reason:
        "disqualification-criterion-missing",

      additionalUnknowns: [
        `Evaluation criterion ${rule.criterionId} is unavailable.`,
      ],
    });
  }

  if (
    criterion.outcome === "unresolved"
  ) {
    return createRuleResult({
      evaluation,
      rule,
      criterion,

      outcome:
        "unresolved",

      reason:
        "disqualification-criterion-unresolved",
    });
  }

  const triggered =
    rule.triggeringOutcomes
      .includes(
        criterion.outcome,
      );

  return createRuleResult({
    evaluation,
    rule,
    criterion,

    outcome:
      triggered
        ? "triggered"
        : "clear",

    reason:
      triggered
        ? "criterion-outcome-triggered"
        : "criterion-outcome-clear",
  });
}


/**
 * Evaluate a score rule.
 */
function evaluateScoreRule(
  evaluation:
    EvaluationResult,

  rule:
    ScoreThresholdDisqualificationRule,
): DisqualificationRuleResult {
  if (
    evaluation.score === undefined
  ) {
    return createRuleResult({
      evaluation,
      rule,

      outcome:
        "unresolved",

      reason:
        "disqualification-score-unavailable",

      additionalUnknowns: [
        "Disqualification score rule cannot be evaluated because no aggregate score is available.",
      ],
    });
  }

  const triggered =
    compareScore(
      evaluation.score,
      rule.operator,
      rule.threshold,
    );

  return createRuleResult({
    evaluation,
    rule,

    outcome:
      triggered
        ? "triggered"
        : "clear",

    reason:
      triggered
        ? "score-threshold-triggered"
        : "score-threshold-clear",

    observedScore:
      evaluation.score,

    threshold:
      rule.threshold,

    scoreOperator:
      rule.operator,
  });
}


/**
 * Evaluate count-based structural rules.
 */
function evaluateCountRule(
  evaluation:
    EvaluationResult,

  rule:
    UnknownsDisqualificationRule
    | ConflictsDisqualificationRule,

  observedCount:
    number,

  noun:
    "unknown"
    | "conflict",
): DisqualificationRuleResult {
  const triggered =
    observedCount
    >= rule.minimumCount;

  return createRuleResult({
    evaluation,
    rule,

    outcome:
      triggered
        ? "triggered"
        : "clear",

    reason:
      triggered
        ? `${noun}-count-triggered`
        : `${noun}-count-clear`,

    observedCount,

    minimumCount:
      rule.minimumCount,
  });
}


/**
 * Check rule applicability.
 */
function ruleApplies(
  evaluation:
    EvaluationResult,

  rule:
    DisqualificationRule,
): boolean {
  const applicability =
    rule.applicability;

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
 * Materialize one immutable rule result.
 */
function createRuleResult(
  input:
    {
      readonly evaluation:
        EvaluationResult;

      readonly rule:
        DisqualificationRule;

      readonly criterion?:
        EvaluationCriterionResult;

      readonly outcome:
        DisqualificationRuleOutcome;

      readonly reason:
        string;

      readonly evaluationOutcome?:
        EvaluationOutcome;

      readonly observedScore?:
        number;

      readonly threshold?:
        number;

      readonly scoreOperator?:
        DisqualificationScoreOperator;

      readonly observedCount?:
        number;

      readonly minimumCount?:
        number;

      readonly additionalEvidenceIds?:
        readonly string[];

      readonly additionalAssumptionIds?:
        readonly string[];

      readonly additionalUnknowns?:
        readonly string[];

      readonly additionalConflicts?:
        readonly string[];
    },
): DisqualificationRuleResult {
  return deepFreeze({
    ruleId:
      input.rule.id,

    kind:
      input.rule.kind,

    severity:
      input.rule.severity,

    outcome:
      input.outcome,

    reason:
      input.reason,

    ...(input.rule.kind
      === "criterion-outcome"
      ? {
          criterionId:
            input.rule.criterionId,
        }
      : {}),

    ...(input.criterion !== undefined
      ? {
          criterionOutcome:
            input.criterion.outcome,
        }
      : {}),

    ...(input.evaluationOutcome
      !== undefined
      ? {
          evaluationOutcome:
            input.evaluationOutcome,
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

    ...(input.observedCount
      !== undefined
      ? {
          observedCount:
            input.observedCount,
        }
      : {}),

    ...(input.minimumCount
      !== undefined
      ? {
          minimumCount:
            input.minimumCount,
        }
      : {}),

    evidenceIds:
      uniqueStrings([
        ...input.evaluation.evidenceIds,
        ...input.rule.evidenceIds,
        ...(input.criterion?.evidenceIds ?? []),
        ...(input.additionalEvidenceIds ?? []),
      ]),

    assumptionIds:
      uniqueStrings([
        ...input.evaluation.assumptionIds,
        ...input.rule.assumptionIds,
        ...(input.criterion?.assumptionIds ?? []),
        ...(input.additionalAssumptionIds ?? []),
      ]),

    unknowns:
      uniqueStrings([
        ...input.evaluation.unknowns,
        ...input.rule.unknowns,
        ...(input.criterion?.unknowns ?? []),
        ...(input.additionalUnknowns ?? []),
      ]),

    conflicts:
      uniqueStrings([
        ...input.evaluation.conflicts,
        ...input.rule.conflicts,
        ...(input.criterion?.conflicts ?? []),
        ...(input.additionalConflicts ?? []),
      ]),
  });
}


/**
 * Determine aggregate outcome.
 */
function determineOutcome(
  policy:
    DisqualificationPolicy,

  rules:
    readonly DisqualificationRuleResult[],
): DisqualificationOutcome {
  const applicable =
    rules.filter(
      rule =>
        rule.outcome
        !== "not-applicable",
    );

  if (
    applicable.length === 0
  ) {
    return "not-applicable";
  }

  if (
    applicable.some(
      rule =>
        rule.severity === "absolute"
        && rule.outcome
          === "triggered",
    )
  ) {
    return "disqualified";
  }

  if (
    applicable.some(
      rule =>
        rule.severity
          === "conditional"
        && rule.outcome
          === "triggered",
    )
  ) {
    return "conditionally-disqualified";
  }

  if (
    (
      policy
        .unresolvedAbsolutePreventsClearance
      && applicable.some(
        rule =>
          rule.severity === "absolute"
          && rule.outcome
            === "unresolved",
      )
    )
    || (
      policy
        .unresolvedConditionalPreventsClearance
      && applicable.some(
        rule =>
          rule.severity
            === "conditional"
          && rule.outcome
            === "unresolved",
      )
    )
  ) {
    return "unresolved";
  }

  return "clear";
}


/**
 * Explicit score comparison.
 */
function compareScore(
  score:
    number,

  operator:
    DisqualificationScoreOperator,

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

    case "not-equals":
      return score !== threshold;
  }
}


/**
 * Create an inactive-policy assessment.
 */
function createInactivePolicyAssessment(
  input:
    {
      readonly evaluation:
        EvaluationResult;

      readonly policy:
        DisqualificationPolicy;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        DisqualifierRuntime;

      readonly assessedAt:
        string;
    },
): DisqualificationAssessment {
  return deepFreeze({
    id:
      createRuntimeId(
        input.runtime,
        "disqualification_assessment",
      ),

    type:
      DISQUALIFICATION_ASSESSMENT_TYPE,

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

    rules:
      Object.freeze([]),

    triggeredRuleIds:
      Object.freeze([]),

    clearRuleIds:
      Object.freeze([]),

    unresolvedRuleIds:
      Object.freeze([]),

    notApplicableRuleIds:
      Object.freeze([]),

    absoluteTriggeredRuleIds:
      Object.freeze([]),

    conditionalTriggeredRuleIds:
      Object.freeze([]),

    advisoryTriggeredRuleIds:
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

    assessedAt:
      input.assessedAt,
  });
}


/**
 * Validate an assessment crossing module, transport, repository, or test
 * boundaries.
 */
export function assertDisqualificationAssessment(
  value:
    unknown,
): asserts value is DisqualificationAssessment {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw disqualificationError(
      "INVALID_DISQUALIFICATION_ASSESSMENT",
      "Disqualification assessment must be an ordinary object.",
    );
  }

  if (
    value.type
    !== DISQUALIFICATION_ASSESSMENT_TYPE
  ) {
    throw disqualificationError(
      "INVALID_DISQUALIFICATION_ASSESSMENT_TYPE",
      "Disqualification assessment has an invalid type discriminator.",
    );
  }

  for (
    const [
      path,
      item,
    ]
    of [
      [
        "disqualificationAssessment.id",
        value.id,
      ],
      [
        "disqualificationAssessment.evaluationResultId",
        value.evaluationResultId,
      ],
      [
        "disqualificationAssessment.subjectId",
        value.subjectId,
      ],
      [
        "disqualificationAssessment.policyId",
        value.policyId,
      ],
      [
        "disqualificationAssessment.policyVersion",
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
    !isDisqualificationOutcome(
      value.outcome,
    )
  ) {
    throw disqualificationError(
      "INVALID_DISQUALIFICATION_OUTCOME",
      "Disqualification assessment has an unsupported outcome.",
    );
  }

  validateRuleResults(
    value.rules,
  );

  for (
    const [
      path,
      collection,
    ]
    of [
      [
        "disqualificationAssessment.triggeredRuleIds",
        value.triggeredRuleIds,
      ],
      [
        "disqualificationAssessment.clearRuleIds",
        value.clearRuleIds,
      ],
      [
        "disqualificationAssessment.unresolvedRuleIds",
        value.unresolvedRuleIds,
      ],
      [
        "disqualificationAssessment.notApplicableRuleIds",
        value.notApplicableRuleIds,
      ],
      [
        "disqualificationAssessment.absoluteTriggeredRuleIds",
        value.absoluteTriggeredRuleIds,
      ],
      [
        "disqualificationAssessment.conditionalTriggeredRuleIds",
        value.conditionalTriggeredRuleIds,
      ],
      [
        "disqualificationAssessment.advisoryTriggeredRuleIds",
        value.advisoryTriggeredRuleIds,
      ],
      [
        "disqualificationAssessment.evidenceIds",
        value.evidenceIds,
      ],
      [
        "disqualificationAssessment.assumptionIds",
        value.assumptionIds,
      ],
      [
        "disqualificationAssessment.unknowns",
        value.unknowns,
      ],
      [
        "disqualificationAssessment.conflicts",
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
    value.assessedAt,
    "disqualificationAssessment.assessedAt",
  );

  validateAssessmentSemantics(
    value as unknown as
      DisqualificationAssessment,
  );
}


/**
 * Non-throwing guard.
 */
export function isDisqualificationAssessment(
  value:
    unknown,
): value is DisqualificationAssessment {
  try {
    assertDisqualificationAssessment(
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
export function isDisqualificationPolicyStatus(
  value:
    unknown,
): value is DisqualificationPolicyStatus {
  return includesString(
    DISQUALIFICATION_POLICY_STATUSES,
    value,
  );
}


export function isDisqualificationRuleKind(
  value:
    unknown,
): value is DisqualificationRuleKind {
  return includesString(
    DISQUALIFICATION_RULE_KINDS,
    value,
  );
}


export function isDisqualificationRuleSeverity(
  value:
    unknown,
): value is DisqualificationRuleSeverity {
  return includesString(
    DISQUALIFICATION_RULE_SEVERITIES,
    value,
  );
}


export function isDisqualificationScoreOperator(
  value:
    unknown,
): value is DisqualificationScoreOperator {
  return includesString(
    DISQUALIFICATION_SCORE_OPERATORS,
    value,
  );
}


export function isDisqualificationRuleOutcome(
  value:
    unknown,
): value is DisqualificationRuleOutcome {
  return includesString(
    DISQUALIFICATION_RULE_OUTCOMES,
    value,
  );
}


export function isDisqualificationOutcome(
  value:
    unknown,
): value is DisqualificationOutcome {
  return includesString(
    DISQUALIFICATION_OUTCOMES,
    value,
  );
}


/**
 * Public helpers.
 */
export function isDisqualified(
  assessment:
    DisqualificationAssessment,
): boolean {
  assertDisqualificationAssessment(
    assessment,
  );

  return assessment.outcome
    === "disqualified";
}


export function isConditionallyDisqualified(
  assessment:
    DisqualificationAssessment,
): boolean {
  assertDisqualificationAssessment(
    assessment,
  );

  return assessment.outcome
    === "conditionally-disqualified";
}


export function isClearOfDisqualification(
  assessment:
    DisqualificationAssessment,
): boolean {
  assertDisqualificationAssessment(
    assessment,
  );

  return assessment.outcome
    === "clear";
}


export function hasUnresolvedDisqualification(
  assessment:
    DisqualificationAssessment,
): boolean {
  assertDisqualificationAssessment(
    assessment,
  );

  return (
    assessment.outcome === "unresolved"
    || assessment.unresolvedRuleIds
      .length > 0
    || assessment.unknowns.length > 0
    || assessment.conflicts.length > 0
  );
}


export function getDisqualificationRuleResult(
  assessment:
    DisqualificationAssessment,

  ruleId:
    DisqualificationRuleId,
): DisqualificationRuleResult
  | undefined {
  assertDisqualificationAssessment(
    assessment,
  );

  validateRequiredString(
    ruleId,
    "ruleId",
  );

  return assessment.rules.find(
    rule =>
      rule.ruleId === ruleId,
  );
}


/**
 * Select IDs by rule outcome.
 */
function selectRuleOutcomeIds(
  rules:
    readonly DisqualificationRuleResult[],

  outcome:
    DisqualificationRuleOutcome,
): readonly DisqualificationRuleId[] {
  return frozenStrings(
    rules
      .filter(
        rule =>
          rule.outcome === outcome,
      )
      .map(
        rule =>
          rule.ruleId,
      ),
  );
}


/**
 * Select triggered IDs by severity.
 */
function selectTriggeredSeverityIds(
  rules:
    readonly DisqualificationRuleResult[],

  severity:
    DisqualificationRuleSeverity,
): readonly DisqualificationRuleId[] {
  return frozenStrings(
    rules
      .filter(
        rule =>
          rule.outcome === "triggered"
          && rule.severity === severity,
      )
      .map(
        rule =>
          rule.ruleId,
      ),
  );
}


/**
 * Validate construction options.
 */
function validateOptions(
  value:
    unknown,
): asserts value is CreateDisqualifierOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw disqualificationError(
      "INVALID_DISQUALIFIER_OPTIONS",
      "Disqualifier options must be an ordinary object.",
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
 * Validate policy.
 */
function validatePolicy(
  value:
    unknown,
): asserts value is DisqualificationPolicy {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw disqualificationError(
      "INVALID_DISQUALIFICATION_POLICY",
      "Disqualification policy must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "disqualificationPolicy.id",
  );

  validateRequiredString(
    value.version,
    "disqualificationPolicy.version",
  );

  if (
    !isDisqualificationPolicyStatus(
      value.status,
    )
  ) {
    throw disqualificationError(
      "INVALID_DISQUALIFICATION_POLICY_STATUS",
      "Disqualification policy has an unsupported status.",
    );
  }

  validateRequiredString(
    value.name,
    "disqualificationPolicy.name",
  );

  validateRequiredString(
    value.description,
    "disqualificationPolicy.description",
  );

  validateRules(
    value.rules,
  );

  if (
    typeof value
      .unresolvedAbsolutePreventsClearance
    !== "boolean"
    || typeof value
      .unresolvedConditionalPreventsClearance
      !== "boolean"
  ) {
    throw disqualificationError(
      "INVALID_DISQUALIFICATION_POLICY",
      "Disqualification policy flags must be boolean.",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "disqualificationPolicy.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "disqualificationPolicy.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "disqualificationPolicy.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "disqualificationPolicy.conflicts",
  );
}


/**
 * Validate rule declarations.
 */
function validateRules(
  value:
    unknown,
): asserts value is readonly DisqualificationRule[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw disqualificationError(
      "INVALID_DISQUALIFICATION_RULES",
      "Disqualification rules must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const rule
    of value
  ) {
    if (
      !isOrdinaryRecord(
        rule,
      )
    ) {
      throw disqualificationError(
        "INVALID_DISQUALIFICATION_RULE",
        "Disqualification rule must be an ordinary object.",
      );
    }

    validateRequiredString(
      rule.id,
      "disqualificationRule.id",
    );

    if (
      !isDisqualificationRuleKind(
        rule.kind,
      )
      || !isDisqualificationRuleSeverity(
        rule.severity,
      )
    ) {
      throw disqualificationError(
        "INVALID_DISQUALIFICATION_RULE",
        "Disqualification rule contains unsupported vocabulary.",
      );
    }

    if (
      rule.applicability !== undefined
    ) {
      validateApplicability(
        rule.applicability,
      );
    }

    validateRequiredString(
      rule.rationale,
      "disqualificationRule.rationale",
    );

    validateStringCollection(
      rule.evidenceIds,
      "disqualificationRule.evidenceIds",
    );

    validateStringCollection(
      rule.assumptionIds,
      "disqualificationRule.assumptionIds",
    );

    validateStringCollection(
      rule.unknowns,
      "disqualificationRule.unknowns",
    );

    validateStringCollection(
      rule.conflicts,
      "disqualificationRule.conflicts",
    );

    switch (
      rule.kind
    ) {
      case "criterion-outcome":
        validateRequiredString(
          rule.criterionId,
          "disqualificationRule.criterionId",
        );

        validateCriterionOutcomes(
          rule.triggeringOutcomes,
        );
        break;

      case "aggregate-outcome":
        validateEvaluationOutcomes(
          rule.triggeringOutcomes,
        );
        break;

      case "score-threshold":
        if (
          !isDisqualificationScoreOperator(
            rule.operator,
          )
        ) {
          throw disqualificationError(
            "INVALID_DISQUALIFICATION_SCORE_OPERATOR",
            "Score rule has an unsupported operator.",
          );
        }

        validateFiniteNumber(
          rule.threshold,
          "disqualificationRule.threshold",
        );
        break;

      case "has-unknowns":
      case "has-conflicts":
        validatePositiveInteger(
          rule.minimumCount,
          "disqualificationRule.minimumCount",
        );
        break;

      case "custom":
        validateStructuralName(
          rule.customKind,
          "disqualificationRule.customKind",
        );
        break;

      case "bounded-evaluation":
        break;
    }

    ids.push(
      rule.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "disqualificationPolicy.rules",
  );
}


/**
 * Validate applicability.
 */
function validateApplicability(
  value:
    unknown,
): asserts value is DisqualificationApplicability {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw disqualificationError(
      "INVALID_DISQUALIFICATION_APPLICABILITY",
      "Disqualification applicability must be an ordinary object.",
    );
  }

  if (
    value.evaluationOutcomes
    !== undefined
  ) {
    validateEvaluationOutcomes(
      value.evaluationOutcomes,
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
        item =>
          item !== "reasoning-result"
          && item !== "artifact"
          && item !== "candidate"
          && item !== "proposal"
          && item !== "plan"
          && item !== "observation"
          && item !== "external"
          && item !== "custom",
      )
    ) {
      throw disqualificationError(
        "INVALID_DISQUALIFICATION_APPLICABILITY",
        "Disqualification applicability contains an unsupported subject kind.",
      );
    }

    assertUniqueStrings(
      value.subjectKinds,
      "disqualificationApplicability.subjectKinds",
    );
  }
}


/**
 * Validate custom evaluators.
 */
function validateCustomEvaluators(
  value:
    unknown,
): asserts value is readonly CustomDisqualificationRuleEvaluator[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw disqualificationError(
      "INVALID_CUSTOM_DISQUALIFICATION_EVALUATORS",
      "Custom disqualification evaluators must be an array.",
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
      throw disqualificationError(
        "INVALID_CUSTOM_DISQUALIFICATION_EVALUATOR",
        "Custom disqualification evaluator is invalid.",
      );
    }

    validateStructuralName(
      evaluator.name,
      "customDisqualificationEvaluator.name",
    );

    names.push(
      evaluator.name,
    );
  }

  assertUniqueStrings(
    names,
    "customDisqualificationEvaluators",
  );
}


/**
 * Validate custom output.
 */
function validateCustomResult(
  value:
    unknown,
): asserts value is {
  readonly outcome:
    "triggered"
    | "clear"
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
      value.outcome !== "triggered"
      && value.outcome !== "clear"
      && value.outcome !== "unresolved"
    )
  ) {
    throw disqualificationError(
      "INVALID_CUSTOM_DISQUALIFICATION_RESULT",
      "Custom disqualification evaluator returned an invalid result.",
    );
  }

  validateRequiredString(
    value.reason,
    "customDisqualificationResult.reason",
  );

  validateStringCollection(
    value.evidenceIds ?? [],
    "customDisqualificationResult.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds ?? [],
    "customDisqualificationResult.assumptionIds",
  );

  validateStringCollection(
    value.unknowns ?? [],
    "customDisqualificationResult.unknowns",
  );

  validateStringCollection(
    value.conflicts ?? [],
    "customDisqualificationResult.conflicts",
  );

  if (
    value.outcome === "unresolved"
    && (value.unknowns ?? []).length === 0
    && (value.conflicts ?? []).length === 0
  ) {
    throw disqualificationError(
      "UNRESOLVED_CUSTOM_DISQUALIFICATION_WITHOUT_STRUCTURE",
      "Unresolved custom disqualification requires an unknown or conflict.",
    );
  }
}


/**
 * Validate rule results.
 */
function validateRuleResults(
  value:
    unknown,
): asserts value is readonly DisqualificationRuleResult[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw disqualificationError(
      "INVALID_DISQUALIFICATION_RULE_RESULTS",
      "Disqualification rule results must be an array.",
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
      throw disqualificationError(
        "INVALID_DISQUALIFICATION_RULE_RESULT",
        "Disqualification rule result must be an ordinary object.",
      );
    }

    validateRequiredString(
      result.ruleId,
      "disqualificationRuleResult.ruleId",
    );

    if (
      !isDisqualificationRuleKind(
        result.kind,
      )
      || !isDisqualificationRuleSeverity(
        result.severity,
      )
      || !isDisqualificationRuleOutcome(
        result.outcome,
      )
    ) {
      throw disqualificationError(
        "INVALID_DISQUALIFICATION_RULE_RESULT",
        "Disqualification result contains unsupported vocabulary.",
      );
    }

    validateRequiredString(
      result.reason,
      "disqualificationRuleResult.reason",
    );

    validateStringCollection(
      result.evidenceIds,
      "disqualificationRuleResult.evidenceIds",
    );

    validateStringCollection(
      result.assumptionIds,
      "disqualificationRuleResult.assumptionIds",
    );

    validateStringCollection(
      result.unknowns,
      "disqualificationRuleResult.unknowns",
    );

    validateStringCollection(
      result.conflicts,
      "disqualificationRuleResult.conflicts",
    );

    if (
      result.outcome === "unresolved"
      && result.unknowns.length === 0
      && result.conflicts.length === 0
    ) {
      throw disqualificationError(
        "UNRESOLVED_DISQUALIFICATION_WITHOUT_STRUCTURE",
        "Unresolved disqualification result requires an unknown or conflict.",
      );
    }

    ids.push(
      result.ruleId as string,
    );
  }

  assertUniqueStrings(
    ids,
    "disqualificationAssessment.rules",
  );
}


/**
 * Validate aggregate semantics.
 */
function validateAssessmentSemantics(
  assessment:
    DisqualificationAssessment,
): void {
  const ids =
    new Set(
      assessment.rules.map(
        rule =>
          rule.ruleId,
      ),
    );

  const partitioned = [
    ...assessment.triggeredRuleIds,
    ...assessment.clearRuleIds,
    ...assessment.unresolvedRuleIds,
    ...assessment.notApplicableRuleIds,
  ];

  if (
    partitioned.length !== ids.size
    || new Set(
      partitioned,
    ).size !== partitioned.length
    || partitioned.some(
      id =>
        !ids.has(
          id,
        ),
    )
  ) {
    throw disqualificationError(
      "INVALID_DISQUALIFICATION_RULE_PARTITION",
      "Rule outcome collections must partition all results exactly once.",
    );
  }

  if (
    assessment.outcome === "disqualified"
    && assessment
      .absoluteTriggeredRuleIds
      .length === 0
  ) {
    throw disqualificationError(
      "DISQUALIFIED_WITHOUT_ABSOLUTE_TRIGGER",
      "Disqualified assessment requires an absolute triggered rule.",
    );
  }

  if (
    assessment.outcome
      === "conditionally-disqualified"
    && assessment
      .conditionalTriggeredRuleIds
      .length === 0
  ) {
    throw disqualificationError(
      "CONDITIONAL_DISQUALIFICATION_WITHOUT_TRIGGER",
      "Conditional disqualification requires a conditional triggered rule.",
    );
  }

  if (
    assessment.outcome === "clear"
    && (
      assessment
        .absoluteTriggeredRuleIds
        .length > 0
      || assessment
        .conditionalTriggeredRuleIds
        .length > 0
    )
  ) {
    throw disqualificationError(
      "CLEAR_DISQUALIFICATION_WITH_BLOCKING_TRIGGER",
      "Clear assessment cannot contain an absolute or conditional trigger.",
    );
  }
}


/**
 * Validate outcome arrays.
 */
function validateEvaluationOutcomes(
  value:
    unknown,
): asserts value is readonly EvaluationOutcome[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
    || value.some(
      item =>
        item !== "satisfied"
        && item !== "violated"
        && item !== "unresolved"
        && item !== "not-applicable"
        && item !== "bounded",
    )
  ) {
    throw disqualificationError(
      "INVALID_DISQUALIFICATION_EVALUATION_OUTCOMES",
      "Evaluation outcome collection is invalid.",
    );
  }

  assertUniqueStrings(
    value,
    "disqualificationRule.triggeringOutcomes",
  );
}


function validateCriterionOutcomes(
  value:
    unknown,
): asserts value is readonly EvaluationCriterionOutcome[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
    || value.some(
      item =>
        item !== "satisfied"
        && item !== "violated"
        && item !== "unresolved"
        && item !== "not-applicable",
    )
  ) {
    throw disqualificationError(
      "INVALID_DISQUALIFICATION_CRITERION_OUTCOMES",
      "Criterion outcome collection is invalid.",
    );
  }

  assertUniqueStrings(
    value,
    "disqualificationRule.triggeringOutcomes",
  );
}


/**
 * Error vocabulary.
 */
export type DisqualificationErrorCode =
  | "INVALID_DISQUALIFIER_OPTIONS"
  | "INVALID_DISQUALIFICATION_POLICY"
  | "INVALID_DISQUALIFICATION_POLICY_STATUS"
  | "INVALID_DISQUALIFICATION_RULES"
  | "INVALID_DISQUALIFICATION_RULE"
  | "INVALID_DISQUALIFICATION_APPLICABILITY"
  | "INVALID_DISQUALIFICATION_SCORE_OPERATOR"
  | "INVALID_DISQUALIFICATION_EVALUATION_OUTCOMES"
  | "INVALID_DISQUALIFICATION_CRITERION_OUTCOMES"
  | "INVALID_CUSTOM_DISQUALIFICATION_EVALUATORS"
  | "INVALID_CUSTOM_DISQUALIFICATION_EVALUATOR"
  | "INVALID_CUSTOM_DISQUALIFICATION_RESULT"
  | "UNRESOLVED_CUSTOM_DISQUALIFICATION_WITHOUT_STRUCTURE"
  | "INVALID_DISQUALIFICATION_ASSESSMENT"
  | "INVALID_DISQUALIFICATION_ASSESSMENT_TYPE"
  | "INVALID_DISQUALIFICATION_OUTCOME"
  | "INVALID_DISQUALIFICATION_RULE_RESULTS"
  | "INVALID_DISQUALIFICATION_RULE_RESULT"
  | "UNRESOLVED_DISQUALIFICATION_WITHOUT_STRUCTURE"
  | "INVALID_DISQUALIFICATION_RULE_PARTITION"
  | "DISQUALIFIED_WITHOUT_ABSOLUTE_TRIGGER"
  | "CONDITIONAL_DISQUALIFICATION_WITHOUT_TRIGGER"
  | "CLEAR_DISQUALIFICATION_WITH_BLOCKING_TRIGGER"
  | "INVALID_DISQUALIFICATION_ATTRIBUTION"
  | "INVALID_DISQUALIFICATION_RUNTIME"
  | "INVALID_DISQUALIFICATION_TIMESTAMP"
  | "INVALID_DISQUALIFICATION_NUMBER"
  | "INVALID_DISQUALIFICATION_FIELD"
  | "DUPLICATE_DISQUALIFICATION_VALUE";


export interface DisqualificationErrorOptions {
  readonly code:
    DisqualificationErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical structural/runtime error.
 */
export class DisqualificationError
  extends Error {

  readonly code:
    DisqualificationErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      DisqualificationErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "DisqualificationError";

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


function disqualificationError(
  code:
    DisqualificationErrorCode,

  message:
    string,

  path?:
    string,
): DisqualificationError {
  return new DisqualificationError({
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
 * Runtime helpers.
 */
function validateRuntimeInput(
  value:
    unknown,
): asserts value is Partial<
  DisqualifierRuntime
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
      && typeof value.createId !== "function"
    )
  ) {
    throw disqualificationError(
      "INVALID_DISQUALIFICATION_RUNTIME",
      "Disqualifier runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      DisqualifierRuntime
    >
    | undefined,
): DisqualifierRuntime {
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
    DisqualifierRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "disqualifier.runtime.createId",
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
    throw disqualificationError(
      "INVALID_DISQUALIFICATION_ATTRIBUTION",
      "Disqualification attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "disqualificationAttribution.observerContextId",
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
        "disqualificationAttribution",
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
    DisqualificationPolicy,
): DisqualificationPolicy {
  return deepFreeze({
    ...value,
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
    throw disqualificationError(
      "INVALID_DISQUALIFICATION_FIELD",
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
    throw disqualificationError(
      "INVALID_DISQUALIFICATION_FIELD",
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
    value,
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
    throw disqualificationError(
      "INVALID_DISQUALIFICATION_FIELD",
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
    throw disqualificationError(
      "INVALID_DISQUALIFICATION_TIMESTAMP",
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
    throw disqualificationError(
      "INVALID_DISQUALIFICATION_NUMBER",
      `${path} must be a finite number.`,
      path,
    );
  }
}


function validatePositiveInteger(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isSafeInteger(
      value,
    )
    || value < 1
  ) {
    throw disqualificationError(
      "INVALID_DISQUALIFICATION_NUMBER",
      `${path} must be a positive safe integer.`,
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
      throw disqualificationError(
        "DUPLICATE_DISQUALIFICATION_VALUE",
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
