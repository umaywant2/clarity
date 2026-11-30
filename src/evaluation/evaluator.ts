/**
 * NIMMS / Evaluation
 * Canonical structural evaluator boundary.
 *
 * An Evaluator evaluates an explicit subject against an explicit set of
 * evaluation criteria and produces an inspectable evaluation record.
 *
 * It preserves:
 *
 *   - stable evaluation identity;
 *   - explicit subject identity and kind;
 *   - explicit criteria;
 *   - per-criterion outcomes;
 *   - evidence and assumptions;
 *   - unknowns and conflicts;
 *   - bounded evaluation;
 *   - attribution and evaluation time.
 *
 * It does NOT:
 *
 *   - retrieve missing information;
 *   - invent evidence;
 *   - invent criteria;
 *   - infer acceptance policy;
 *   - establish factual truth;
 *   - resolve contradictions;
 *   - compare against an undeclared baseline;
 *   - apply undeclared disqualifiers;
 *   - execute sandboxed work;
 *   - plan actions;
 *   - execute actions;
 *   - grant authority;
 *   - invoke an LLM;
 *   - persist itself.
 *
 * Specialist modules may consume EvaluationResult to implement:
 *
 *   acceptance.ts
 *       acceptance-policy evaluation;
 *
 *   baseline.ts
 *       explicit baseline comparison;
 *
 *   disqualifier.ts
 *       explicit disqualification rules;
 *
 *   sandbox.ts
 *       bounded evaluation isolation.
 *
 * Core invariants:
 *
 *   criterion satisfied    != subject true
 *   criterion violated     != subject false
 *   evidence attached      != evidence true
 *   score                  != truth
 *   score                  != probability
 *   higher score           != better without policy
 *   evaluation complete    != world model complete
 *   evaluated              != accepted
 *   accepted               != authorized
 *   unresolved             != rejected
 */

import type {
  ReasoningAttribution,
  ReasoningResult,
} from "../reasoning/reasoner";

import {
  assertReasoningResult,
} from "../reasoning/reasoner";


/**
 * Structural discriminator.
 */
export const EVALUATION_RESULT_TYPE =
  "nimms-evaluation-result" as const;


/**
 * Stable identifiers.
 */
export type EvaluationResultId =
  string;


export type EvaluationCriterionId =
  string;


/**
 * Evaluation subject kinds.
 *
 * `reasoning-result` is explicitly integrated with the structural
 * reasoner.
 *
 * Other kinds remain opaque references. This evaluator does not inspect
 * their internal semantics.
 */
export const EVALUATION_SUBJECT_KINDS =
  Object.freeze([
    "reasoning-result",
    "artifact",
    "candidate",
    "proposal",
    "plan",
    "observation",
    "external",
    "custom",
  ] as const);


export type EvaluationSubjectKind =
  typeof EVALUATION_SUBJECT_KINDS[number];


/**
 * Criterion requirement strength.
 *
 * `required`
 *     Violation prevents an overall satisfied outcome.
 *
 * `optional`
 *     Result remains visible but does not independently prevent overall
 *     satisfaction.
 *
 * `advisory`
 *     Informational criterion only.
 */
export const EVALUATION_CRITERION_STRENGTHS =
  Object.freeze([
    "required",
    "optional",
    "advisory",
  ] as const);


export type EvaluationCriterionStrength =
  typeof EVALUATION_CRITERION_STRENGTHS[number];


/**
 * Criterion operators.
 *
 * Canonical operators act only on explicitly supplied observations.
 * They do not parse subject prose or retrieve values.
 */
export const EVALUATION_CRITERION_OPERATORS =
  Object.freeze([
    "exists",
    "not-exists",
    "equals",
    "not-equals",
    "includes",
    "excludes",
    "greater-than",
    "greater-than-or-equal",
    "less-than",
    "less-than-or-equal",
    "matches",
    "custom",
  ] as const);


export type EvaluationCriterionOperator =
  typeof EVALUATION_CRITERION_OPERATORS[number];


/**
 * Criterion outcomes.
 */
export const EVALUATION_CRITERION_OUTCOMES =
  Object.freeze([
    "satisfied",
    "violated",
    "unresolved",
    "not-applicable",
  ] as const);


export type EvaluationCriterionOutcome =
  typeof EVALUATION_CRITERION_OUTCOMES[number];


/**
 * Overall evaluation outcomes.
 */
export const EVALUATION_OUTCOMES =
  Object.freeze([
    "satisfied",
    "violated",
    "unresolved",
    "not-applicable",
    "bounded",
  ] as const);


export type EvaluationOutcome =
  typeof EVALUATION_OUTCOMES[number];


/**
 * Portable evaluation value.
 */
export type EvaluationValue =
  | null
  | boolean
  | number
  | string
  | readonly EvaluationValue[]
  | {
      readonly [
        key:
          string
      ]:
        EvaluationValue;
    };


/**
 * Subject under evaluation.
 *
 * The evaluator treats the subject as an explicit identity plus optional
 * portable observations.
 */
export interface EvaluationSubject {
  readonly id:
    string;

  readonly kind:
    EvaluationSubjectKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly name:
    string;

  readonly description:
    string;

  readonly observations:
    Readonly<
      Record<
        string,
        EvaluationValue
      >
    >;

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
 * One explicit evaluation criterion.
 *
 * `observationKey` identifies the subject observation being inspected.
 *
 * `expected` is required only for operators that compare values.
 */
export interface EvaluationCriterion {
  readonly id:
    EvaluationCriterionId;

  readonly name:
    string;

  readonly description:
    string;

  readonly strength:
    EvaluationCriterionStrength;

  readonly operator:
    EvaluationCriterionOperator;

  /**
   * Required when operator is custom.
   */
  readonly customOperator?:
    string;

  readonly observationKey:
    string;

  readonly expected?:
    EvaluationValue;

  /**
   * Optional applicability observation.
   *
   * The criterion is applicable only when the named observation equals
   * the declared applicability value.
   */
  readonly applicability?:
    {
      readonly observationKey:
        string;

      readonly expected:
        EvaluationValue;
    };

  /**
   * Optional normalized score emitted when the criterion is satisfied.
   *
   * A score is descriptive evaluation metadata. It carries no truth,
   * probability, or preference semantics unless another specialist
   * policy explicitly supplies them.
   */
  readonly score?:
    number;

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
 * Custom criterion evaluator.
 */
export interface CustomCriterionEvaluator {
  readonly name:
    string;

  evaluate(
    input:
      {
        readonly subject:
          EvaluationSubject;

        readonly criterion:
          EvaluationCriterion;

        readonly observed?:
          EvaluationValue;

        readonly expected?:
          EvaluationValue;
      },
  ):
    | {
        readonly outcome:
          "satisfied"
          | "violated"
          | "unresolved";

        readonly reason:
          string;

        readonly score?:
          number;

        readonly unknowns?:
          readonly string[];

        readonly conflicts?:
          readonly string[];
      };
}


/**
 * One evaluated criterion.
 */
export interface EvaluationCriterionResult {
  readonly criterionId:
    EvaluationCriterionId;

  readonly strength:
    EvaluationCriterionStrength;

  readonly operator:
    EvaluationCriterionOperator;

  readonly observationKey:
    string;

  readonly outcome:
    EvaluationCriterionOutcome;

  readonly reason:
    string;

  readonly observed?:
    EvaluationValue;

  readonly expected?:
    EvaluationValue;

  readonly score?:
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
 * Evaluation policy.
 */
export interface EvaluationPolicy {
  /**
   * Maximum number of criteria evaluated in one invocation.
   *
   * Zero permits subject-only evaluation.
   */
  readonly maximumCriteria:
    number;

  /**
   * If true, any unresolved required criterion prevents an otherwise
   * satisfied evaluation.
   */
  readonly unresolvedRequiredPreventsSatisfaction:
    boolean;

  /**
   * If true, explicit subject conflicts prevent an otherwise satisfied
   * evaluation.
   */
  readonly subjectConflictsPreventSatisfaction:
    boolean;
}


/**
 * Evaluation request.
 */
export interface EvaluationRequest {
  readonly id:
    string;

  readonly subject:
    EvaluationSubject;

  readonly criteria:
    readonly EvaluationCriterion[];

  readonly requestedAt:
    string;
}


/**
 * Canonical immutable evaluation result.
 */
export interface EvaluationResult {
  readonly id:
    EvaluationResultId;

  readonly type:
    typeof EVALUATION_RESULT_TYPE;

  readonly requestId:
    string;

  readonly subjectId:
    string;

  readonly subjectKind:
    EvaluationSubjectKind;

  readonly outcome:
    EvaluationOutcome;

  readonly criteria:
    readonly EvaluationCriterionResult[];

  readonly satisfiedCriterionIds:
    readonly EvaluationCriterionId[];

  readonly violatedCriterionIds:
    readonly EvaluationCriterionId[];

  readonly unresolvedCriterionIds:
    readonly EvaluationCriterionId[];

  readonly notApplicableCriterionIds:
    readonly EvaluationCriterionId[];

  /**
   * Sum of explicitly declared criterion scores.
   *
   * The aggregate is provided only when at least one criterion result has
   * an explicit numeric score.
   */
  readonly score?:
    number;

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly bounded:
    boolean;

  readonly boundingReasons:
    readonly string[];

  readonly attribution:
    ReasoningAttribution;

  readonly evaluatedAt:
    string;
}


/**
 * Injectable runtime.
 */
export interface EvaluatorRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Evaluator construction.
 */
export interface CreateEvaluatorOptions {
  readonly policy:
    EvaluationPolicy;

  readonly attribution:
    ReasoningAttribution;

  readonly customEvaluators?:
    readonly CustomCriterionEvaluator[];

  readonly runtime?:
    Partial<
      EvaluatorRuntime
    >;
}


/**
 * Public evaluator boundary.
 */
export interface Evaluator {
  evaluate(
    request:
      EvaluationRequest,
  ): EvaluationResult;
}


/**
 * Create the canonical structural evaluator.
 */
export function createEvaluator(
  options:
    CreateEvaluatorOptions,
): Evaluator {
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
      CustomCriterionEvaluator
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
    evaluate(
      request:
        EvaluationRequest,
    ): EvaluationResult {
      validateRequest(
        request,
      );

      const evaluatedAt =
        runtime.now();

      validateTimestamp(
        evaluatedAt,
        "evaluationResult.evaluatedAt",
      );

      const boundingReasons:
        string[] = [];

      const admittedCriteria =
        request.criteria.slice(
          0,
          policy.maximumCriteria,
        );

      if (
        request.criteria.length
        > admittedCriteria.length
      ) {
        boundingReasons.push(
          "maximum-criteria-reached",
        );
      }

      const bounded =
        boundingReasons.length > 0;

      const criteria =
        Object.freeze(
          admittedCriteria.map(
            criterion =>
              evaluateCriterion(
                request.subject,
                criterion,
                customEvaluators,
              ),
          ),
        );

      const satisfiedCriterionIds =
        selectCriterionIds(
          criteria,
          "satisfied",
        );

      const violatedCriterionIds =
        selectCriterionIds(
          criteria,
          "violated",
        );

      const unresolvedCriterionIds =
        selectCriterionIds(
          criteria,
          "unresolved",
        );

      const notApplicableCriterionIds =
        selectCriterionIds(
          criteria,
          "not-applicable",
        );

      const scores =
        criteria
          .map(
            criterion =>
              criterion.score,
          )
          .filter(
            (
              score,
            ): score is number =>
              score !== undefined,
          );

      const evidenceIds =
        uniqueStrings([
          ...request.subject.evidenceIds,

          ...criteria.flatMap(
            criterion =>
              criterion.evidenceIds,
          ),
        ]);

      const assumptionIds =
        uniqueStrings([
          ...request.subject.assumptionIds,

          ...criteria.flatMap(
            criterion =>
              criterion.assumptionIds,
          ),
        ]);

      const unknowns =
        uniqueStrings([
          ...request.subject.unknowns,

          ...criteria.flatMap(
            criterion =>
              criterion.unknowns,
          ),
        ]);

      const conflicts =
        uniqueStrings([
          ...request.subject.conflicts,

          ...criteria.flatMap(
            criterion =>
              criterion.conflicts,
          ),
        ]);

      const outcome =
        determineOutcome({
          criteria,
          bounded,
          subjectConflicts:
            request.subject.conflicts,
          policy,
        });

      const result:
        EvaluationResult = {
          id:
            runtime.createId(
              "evaluation_result",
            ),

          type:
            EVALUATION_RESULT_TYPE,

          requestId:
            request.id,

          subjectId:
            request.subject.id,

          subjectKind:
            request.subject.kind,

          outcome,

          criteria,

          satisfiedCriterionIds,

          violatedCriterionIds,

          unresolvedCriterionIds,

          notApplicableCriterionIds,

          ...(scores.length > 0
            ? {
                score:
                  scores.reduce(
                    (
                      total,
                      score,
                    ) =>
                      total + score,
                    0,
                  ),
              }
            : {}),

          evidenceIds,

          assumptionIds,

          unknowns,

          conflicts,

          bounded,

          boundingReasons:
            uniqueStrings(
              boundingReasons,
            ),

          attribution,

          evaluatedAt,
        };

      assertEvaluationResult(
        result,
      );

      return deepFreeze(
        result,
      );
    },
  });
}


/**
 * Adapt one ReasoningResult into an EvaluationSubject.
 *
 * The adapter preserves explicit reasoning structure. It does not infer
 * new observations from proposition prose.
 */
export function evaluationSubjectFromReasoningResult(
  reasoning:
    ReasoningResult,
): EvaluationSubject {
  assertReasoningResult(
    reasoning,
  );

  return deepFreeze({
    id:
      reasoning.id,

    kind:
      "reasoning-result",

    name:
      `Reasoning result ${reasoning.id}`,

    description:
      "Canonical reasoning result evaluation subject.",

    observations: {
      outcome:
        reasoning.outcome,

      bounded:
        reasoning.bounded,

      propositionCount:
        reasoning.propositions.length,

      stepCount:
        reasoning.steps.length,

      goalCount:
        reasoning.goals.length,

      reachedGoalCount:
        reasoning.goals.filter(
          goal =>
            goal.reached,
        ).length,

      unknownCount:
        reasoning.unknowns.length,

      conflictCount:
        reasoning.conflicts.length,
    },

    evidenceIds:
      frozenStrings(
        reasoning.evidenceIds,
      ),

    assumptionIds:
      frozenStrings(
        reasoning.assumptionIds,
      ),

    unknowns:
      frozenStrings(
        reasoning.unknowns,
      ),

    conflicts:
      frozenStrings(
        reasoning.conflicts,
      ),
  });
}


/**
 * Evaluate one criterion.
 */
function evaluateCriterion(
  subject:
    EvaluationSubject,

  criterion:
    EvaluationCriterion,

  customEvaluators:
    ReadonlyMap<
      string,
      CustomCriterionEvaluator
    >,
): EvaluationCriterionResult {
  if (
    criterion.applicability
    !== undefined
  ) {
    const applicabilityObserved =
      subject.observations[
        criterion
          .applicability
          .observationKey
      ];

    if (
      applicabilityObserved
      === undefined
    ) {
      return createCriterionResult(
        subject,
        criterion,
        "unresolved",
        "criterion-applicability-observation-missing",
        undefined,
        undefined,
        [
          `Applicability observation ${criterion.applicability.observationKey} is unavailable.`,
        ],
      );
    }

    if (
      !evaluationValuesEqual(
        applicabilityObserved,
        criterion
          .applicability
          .expected,
      )
    ) {
      return createCriterionResult(
        subject,
        criterion,
        "not-applicable",
        "criterion-not-applicable",
      );
    }
  }

  const observed =
    subject.observations[
      criterion.observationKey
    ];

  if (
    criterion.operator
    === "exists"
  ) {
    return createCriterionResult(
      subject,
      criterion,
      observed !== undefined
        ? "satisfied"
        : "violated",
      observed !== undefined
        ? "observation-exists"
        : "observation-missing",
      observed,
    );
  }

  if (
    criterion.operator
    === "not-exists"
  ) {
    return createCriterionResult(
      subject,
      criterion,
      observed === undefined
        ? "satisfied"
        : "violated",
      observed === undefined
        ? "observation-absent"
        : "observation-exists",
      observed,
    );
  }

  if (
    observed === undefined
  ) {
    return createCriterionResult(
      subject,
      criterion,
      "unresolved",
      "criterion-observation-missing",
      undefined,
      criterion.expected,
      [
        `Observation ${criterion.observationKey} is unavailable.`,
      ],
    );
  }

  switch (
    criterion.operator
  ) {
    case "equals":
      return comparisonResult(
        subject,
        criterion,
        observed,
        evaluationValuesEqual(
          observed,
          criterion.expected,
        ),
        "observation-equals-expected",
        "observation-does-not-equal-expected",
      );

    case "not-equals":
      return comparisonResult(
        subject,
        criterion,
        observed,
        !evaluationValuesEqual(
          observed,
          criterion.expected,
        ),
        "observation-does-not-equal-expected",
        "observation-equals-expected",
      );

    case "includes":
      return inclusionResult(
        subject,
        criterion,
        observed,
        true,
      );

    case "excludes":
      return inclusionResult(
        subject,
        criterion,
        observed,
        false,
      );

    case "greater-than":
      return numericResult(
        subject,
        criterion,
        observed,
        (
          left,
          right,
        ) =>
          left > right,
        "observation-greater-than-expected",
        "observation-not-greater-than-expected",
      );

    case "greater-than-or-equal":
      return numericResult(
        subject,
        criterion,
        observed,
        (
          left,
          right,
        ) =>
          left >= right,
        "observation-at-least-expected",
        "observation-below-expected",
      );

    case "less-than":
      return numericResult(
        subject,
        criterion,
        observed,
        (
          left,
          right,
        ) =>
          left < right,
        "observation-less-than-expected",
        "observation-not-less-than-expected",
      );

    case "less-than-or-equal":
      return numericResult(
        subject,
        criterion,
        observed,
        (
          left,
          right,
        ) =>
          left <= right,
        "observation-at-most-expected",
        "observation-above-expected",
      );

    case "matches":
      return patternResult(
        subject,
        criterion,
        observed,
      );

    case "custom": {
      const evaluator =
        criterion.customOperator
        !== undefined
          ? customEvaluators.get(
              criterion.customOperator,
            )
          : undefined;

      if (
        evaluator === undefined
      ) {
        return createCriterionResult(
          subject,
          criterion,
          "unresolved",
          "custom-criterion-evaluator-missing",
          observed,
          criterion.expected,
          [
            `Custom criterion evaluator ${criterion.customOperator ?? "unknown"} is unavailable.`,
          ],
        );
      }

      const custom =
        evaluator.evaluate({
          subject,
          criterion,
          observed,

          ...(criterion.expected
            !== undefined
            ? {
                expected:
                  criterion.expected,
              }
            : {}),
        });

      validateCustomResult(
        custom,
      );

      return createCriterionResult(
        subject,
        criterion,
        custom.outcome,
        custom.reason,
        observed,
        criterion.expected,
        custom.unknowns
          ?? [],
        custom.conflicts
          ?? [],
        custom.score,
      );
    }

    case "exists":
    case "not-exists":
      return unreachableCriterionOperator(
        criterion.operator,
      );
  }
}


/**
 * Create comparison result.
 */
function comparisonResult(
  subject:
    EvaluationSubject,

  criterion:
    EvaluationCriterion,

  observed:
    EvaluationValue,

  satisfied:
    boolean,

  satisfiedReason:
    string,

  violatedReason:
    string,
): EvaluationCriterionResult {
  if (
    criterion.expected === undefined
  ) {
    return createCriterionResult(
      subject,
      criterion,
      "unresolved",
      "criterion-expected-value-missing",
      observed,
      undefined,
      [
        "Comparison criterion requires an expected value.",
      ],
    );
  }

  return createCriterionResult(
    subject,
    criterion,
    satisfied
      ? "satisfied"
      : "violated",
    satisfied
      ? satisfiedReason
      : violatedReason,
    observed,
    criterion.expected,
  );
}


/**
 * String/array inclusion.
 */
function inclusionResult(
  subject:
    EvaluationSubject,

  criterion:
    EvaluationCriterion,

  observed:
    EvaluationValue,

  expectedInclusion:
    boolean,
): EvaluationCriterionResult {
  const expected =
    criterion.expected;

  if (
    expected === undefined
  ) {
    return createCriterionResult(
      subject,
      criterion,
      "unresolved",
      "criterion-expected-value-missing",
      observed,
      undefined,
      [
        "Inclusion criterion requires an expected value.",
      ],
    );
  }

  let includes:
    boolean
    | undefined;

  if (
    typeof observed === "string"
    && typeof expected === "string"
  ) {
    includes =
      observed.includes(
        expected,
      );
  } else if (
    Array.isArray(
      observed,
    )
  ) {
    includes =
      observed.some(
        item =>
          evaluationValuesEqual(
            item,
            expected,
          ),
      );
  }

  if (
    includes === undefined
  ) {
    return createCriterionResult(
      subject,
      criterion,
      "unresolved",
      "criterion-inclusion-type-mismatch",
      observed,
      expected,
      [
        "Inclusion criterion requires a string or array observation.",
      ],
    );
  }

  const satisfied =
    expectedInclusion
      ? includes
      : !includes;

  return createCriterionResult(
    subject,
    criterion,
    satisfied
      ? "satisfied"
      : "violated",
    expectedInclusion
      ? (
          satisfied
            ? "observation-includes-expected"
            : "observation-does-not-include-expected"
        )
      : (
          satisfied
            ? "observation-excludes-expected"
            : "observation-includes-excluded-value"
        ),
    observed,
    expected,
  );
}


/**
 * Numeric comparison.
 */
function numericResult(
  subject:
    EvaluationSubject,

  criterion:
    EvaluationCriterion,

  observed:
    EvaluationValue,

  compare:
    (
      observedValue:
        number,

      expectedValue:
        number,
    ) => boolean,

  satisfiedReason:
    string,

  violatedReason:
    string,
): EvaluationCriterionResult {
  if (
    typeof observed !== "number"
    || typeof criterion.expected
      !== "number"
  ) {
    return createCriterionResult(
      subject,
      criterion,
      "unresolved",
      "criterion-numeric-type-mismatch",
      observed,
      criterion.expected,
      [
        "Numeric criterion requires numeric observed and expected values.",
      ],
    );
  }

  const satisfied =
    compare(
      observed,
      criterion.expected,
    );

  return createCriterionResult(
    subject,
    criterion,
    satisfied
      ? "satisfied"
      : "violated",
    satisfied
      ? satisfiedReason
      : violatedReason,
    observed,
    criterion.expected,
  );
}


/**
 * Pattern comparison.
 *
 * The expected value is an explicit regular-expression source string.
 */
function patternResult(
  subject:
    EvaluationSubject,

  criterion:
    EvaluationCriterion,

  observed:
    EvaluationValue,
): EvaluationCriterionResult {
  if (
    typeof observed !== "string"
    || typeof criterion.expected
      !== "string"
  ) {
    return createCriterionResult(
      subject,
      criterion,
      "unresolved",
      "criterion-pattern-type-mismatch",
      observed,
      criterion.expected,
      [
        "Pattern criterion requires string observed and expected values.",
      ],
    );
  }

  let pattern:
    RegExp;

  try {
    pattern =
      new RegExp(
        criterion.expected,
      );
  } catch {
    return createCriterionResult(
      subject,
      criterion,
      "unresolved",
      "criterion-pattern-invalid",
      observed,
      criterion.expected,
      [
        "Criterion pattern is not a valid regular expression.",
      ],
    );
  }

  const satisfied =
    pattern.test(
      observed,
    );

  return createCriterionResult(
    subject,
    criterion,
    satisfied
      ? "satisfied"
      : "violated",
    satisfied
      ? "observation-matches-pattern"
      : "observation-does-not-match-pattern",
    observed,
    criterion.expected,
  );
}


/**
 * Materialize one immutable criterion result.
 */
function createCriterionResult(
  subject:
    EvaluationSubject,

  criterion:
    EvaluationCriterion,

  outcome:
    EvaluationCriterionOutcome,

  reason:
    string,

  observed?:
    EvaluationValue,

  expected?:
    EvaluationValue,

  additionalUnknowns:
    readonly string[] = [],

  additionalConflicts:
    readonly string[] = [],

  customScore?:
    number,
): EvaluationCriterionResult {
  const score =
    customScore
    ?? (
      outcome === "satisfied"
        ? criterion.score
        : undefined
    );

  return deepFreeze({
    criterionId:
      criterion.id,

    strength:
      criterion.strength,

    operator:
      criterion.operator,

    observationKey:
      criterion.observationKey,

    outcome,

    reason,

    ...(observed !== undefined
      ? {
          observed:
            cloneEvaluationValue(
              observed,
            ),
        }
      : {}),

    ...(expected !== undefined
      ? {
          expected:
            cloneEvaluationValue(
              expected,
            ),
        }
      : {}),

    ...(score !== undefined
      ? {
          score,
        }
      : {}),

    evidenceIds:
      uniqueStrings([
        ...subject.evidenceIds,
        ...criterion.evidenceIds,
      ]),

    assumptionIds:
      uniqueStrings([
        ...subject.assumptionIds,
        ...criterion.assumptionIds,
      ]),

    unknowns:
      uniqueStrings([
        ...subject.unknowns,
        ...criterion.unknowns,
        ...additionalUnknowns,
      ]),

    conflicts:
      uniqueStrings([
        ...subject.conflicts,
        ...criterion.conflicts,
        ...additionalConflicts,
      ]),
  });
}


/**
 * Determine aggregate evaluation outcome.
 */
function determineOutcome(
  input:
    {
      readonly criteria:
        readonly EvaluationCriterionResult[];

      readonly bounded:
        boolean;

      readonly subjectConflicts:
        readonly string[];

      readonly policy:
        EvaluationPolicy;
    },
): EvaluationOutcome {
  if (
    input.bounded
  ) {
    return "bounded";
  }

  if (
    input.policy
      .subjectConflictsPreventSatisfaction
    && input.subjectConflicts.length > 0
  ) {
    return "unresolved";
  }

  if (
    input.criteria.some(
      criterion =>
        criterion.strength
          === "required"
        && criterion.outcome
          === "violated",
    )
  ) {
    return "violated";
  }

  if (
    input.policy
      .unresolvedRequiredPreventsSatisfaction
    && input.criteria.some(
      criterion =>
        criterion.strength
          === "required"
        && criterion.outcome
          === "unresolved",
    )
  ) {
    return "unresolved";
  }

  if (
    input.criteria.length === 0
    || input.criteria.every(
      criterion =>
        criterion.outcome
          === "not-applicable",
    )
  ) {
    return "not-applicable";
  }

  return "satisfied";
}


/**
 * Validate an evaluation result crossing module, transport, repository,
 * or test boundaries.
 */
export function assertEvaluationResult(
  value:
    unknown,
): asserts value is EvaluationResult {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw evaluationError(
      "INVALID_EVALUATION_RESULT",
      "Evaluation result must be an ordinary object.",
    );
  }

  if (
    value.type
    !== EVALUATION_RESULT_TYPE
  ) {
    throw evaluationError(
      "INVALID_EVALUATION_RESULT_TYPE",
      "Evaluation result has an invalid type discriminator.",
      "evaluationResult.type",
    );
  }

  validateRequiredString(
    value.id,
    "evaluationResult.id",
  );

  validateRequiredString(
    value.requestId,
    "evaluationResult.requestId",
  );

  validateRequiredString(
    value.subjectId,
    "evaluationResult.subjectId",
  );

  if (
    !isEvaluationSubjectKind(
      value.subjectKind,
    )
  ) {
    throw evaluationError(
      "INVALID_EVALUATION_SUBJECT_KIND",
      "Evaluation result has an unsupported subject kind.",
    );
  }

  if (
    !isEvaluationOutcome(
      value.outcome,
    )
  ) {
    throw evaluationError(
      "INVALID_EVALUATION_OUTCOME",
      "Evaluation result has an unsupported outcome.",
    );
  }

  validateCriterionResults(
    value.criteria,
  );

  validateStringCollection(
    value.satisfiedCriterionIds,
    "evaluationResult.satisfiedCriterionIds",
  );

  validateStringCollection(
    value.violatedCriterionIds,
    "evaluationResult.violatedCriterionIds",
  );

  validateStringCollection(
    value.unresolvedCriterionIds,
    "evaluationResult.unresolvedCriterionIds",
  );

  validateStringCollection(
    value.notApplicableCriterionIds,
    "evaluationResult.notApplicableCriterionIds",
  );

  if (
    value.score !== undefined
  ) {
    validateFiniteNumber(
      value.score,
      "evaluationResult.score",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "evaluationResult.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "evaluationResult.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "evaluationResult.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "evaluationResult.conflicts",
  );

  if (
    typeof value.bounded !== "boolean"
  ) {
    throw evaluationError(
      "INVALID_EVALUATION_FIELD",
      "Evaluation bounded flag must be boolean.",
    );
  }

  validateStringCollection(
    value.boundingReasons,
    "evaluationResult.boundingReasons",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.evaluatedAt,
    "evaluationResult.evaluatedAt",
  );

  validateResultSemantics(
    value as unknown as
      EvaluationResult,
  );
}


/**
 * Non-throwing result guard.
 */
export function isEvaluationResult(
  value:
    unknown,
): value is EvaluationResult {
  try {
    assertEvaluationResult(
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
export function isEvaluationSubjectKind(
  value:
    unknown,
): value is EvaluationSubjectKind {
  return includesString(
    EVALUATION_SUBJECT_KINDS,
    value,
  );
}


export function isEvaluationCriterionStrength(
  value:
    unknown,
): value is EvaluationCriterionStrength {
  return includesString(
    EVALUATION_CRITERION_STRENGTHS,
    value,
  );
}


export function isEvaluationCriterionOperator(
  value:
    unknown,
): value is EvaluationCriterionOperator {
  return includesString(
    EVALUATION_CRITERION_OPERATORS,
    value,
  );
}


export function isEvaluationCriterionOutcome(
  value:
    unknown,
): value is EvaluationCriterionOutcome {
  return includesString(
    EVALUATION_CRITERION_OUTCOMES,
    value,
  );
}


export function isEvaluationOutcome(
  value:
    unknown,
): value is EvaluationOutcome {
  return includesString(
    EVALUATION_OUTCOMES,
    value,
  );
}


/**
 * Result helpers.
 */
export function hasEvaluationViolation(
  result:
    EvaluationResult,
): boolean {
  assertEvaluationResult(
    result,
  );

  return result.violatedCriterionIds
    .length > 0;
}


export function hasRequiredEvaluationViolation(
  result:
    EvaluationResult,
): boolean {
  assertEvaluationResult(
    result,
  );

  return result.criteria.some(
    criterion =>
      criterion.strength === "required"
      && criterion.outcome
        === "violated",
  );
}


export function hasUnresolvedEvaluation(
  result:
    EvaluationResult,
): boolean {
  assertEvaluationResult(
    result,
  );

  return (
    result.outcome === "unresolved"
    || result.outcome === "bounded"
    || result.unresolvedCriterionIds
      .length > 0
    || result.unknowns.length > 0
    || result.conflicts.length > 0
  );
}


export function getEvaluationCriterionResult(
  result:
    EvaluationResult,

  criterionId:
    EvaluationCriterionId,
): EvaluationCriterionResult
  | undefined {
  assertEvaluationResult(
    result,
  );

  validateRequiredString(
    criterionId,
    "criterionId",
  );

  return result.criteria.find(
    criterion =>
      criterion.criterionId
      === criterionId,
  );
}


/**
 * Validate evaluator options.
 */
function validateOptions(
  options:
    CreateEvaluatorOptions,
): void {
  if (
    !isOrdinaryRecord(
      options,
    )
  ) {
    throw evaluationError(
      "INVALID_EVALUATOR_OPTIONS",
      "Evaluator options must be an ordinary object.",
    );
  }

  validatePolicy(
    options.policy,
  );

  validateAttribution(
    options.attribution,
  );

  if (
    options.customEvaluators
    !== undefined
  ) {
    validateCustomEvaluators(
      options.customEvaluators,
    );
  }

  if (
    options.runtime !== undefined
  ) {
    validateRuntimeInput(
      options.runtime,
    );
  }
}


/**
 * Validate evaluation policy.
 */
function validatePolicy(
  value:
    unknown,
): asserts value is EvaluationPolicy {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw evaluationError(
      "INVALID_EVALUATION_POLICY",
      "Evaluation policy must be an ordinary object.",
    );
  }

  validateNonNegativeInteger(
    value.maximumCriteria,
    "evaluationPolicy.maximumCriteria",
  );

  if (
    typeof value
      .unresolvedRequiredPreventsSatisfaction
    !== "boolean"
    || typeof value
      .subjectConflictsPreventSatisfaction
    !== "boolean"
  ) {
    throw evaluationError(
      "INVALID_EVALUATION_POLICY",
      "Evaluation policy flags must be boolean.",
    );
  }
}


/**
 * Validate one request.
 */
function validateRequest(
  value:
    unknown,
): asserts value is EvaluationRequest {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw evaluationError(
      "INVALID_EVALUATION_REQUEST",
      "Evaluation request must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "evaluationRequest.id",
  );

  validateSubject(
    value.subject,
  );

  validateCriteria(
    value.criteria,
  );

  validateTimestamp(
    value.requestedAt,
    "evaluationRequest.requestedAt",
  );
}


/**
 * Validate subject.
 */
function validateSubject(
  value:
    unknown,
): asserts value is EvaluationSubject {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw evaluationError(
      "INVALID_EVALUATION_SUBJECT",
      "Evaluation subject must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "evaluationSubject.id",
  );

  if (
    !isEvaluationSubjectKind(
      value.kind,
    )
  ) {
    throw evaluationError(
      "INVALID_EVALUATION_SUBJECT_KIND",
      "Evaluation subject has an unsupported kind.",
    );
  }

  if (
    value.customKind !== undefined
  ) {
    validateStructuralName(
      value.customKind,
      "evaluationSubject.customKind",
    );
  }

  if (
    value.kind === "custom"
    && value.customKind === undefined
  ) {
    throw evaluationError(
      "CUSTOM_EVALUATION_SUBJECT_WITHOUT_KIND",
      "Custom evaluation subject requires customKind.",
    );
  }

  if (
    value.kind !== "custom"
    && value.customKind !== undefined
  ) {
    throw evaluationError(
      "NONCUSTOM_EVALUATION_SUBJECT_WITH_CUSTOM_KIND",
      "Only custom evaluation subjects may declare customKind.",
    );
  }

  validateRequiredString(
    value.name,
    "evaluationSubject.name",
  );

  validateRequiredString(
    value.description,
    "evaluationSubject.description",
  );

  if (
    !isOrdinaryRecord(
      value.observations,
    )
    || Object.values(
      value.observations,
    ).some(
      observation =>
        !isEvaluationValue(
          observation,
        ),
    )
  ) {
    throw evaluationError(
      "INVALID_EVALUATION_OBSERVATIONS",
      "Evaluation subject observations must be portable values.",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "evaluationSubject.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "evaluationSubject.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "evaluationSubject.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "evaluationSubject.conflicts",
  );
}


/**
 * Validate criterion declarations.
 */
function validateCriteria(
  value:
    unknown,
): asserts value is readonly EvaluationCriterion[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw evaluationError(
      "INVALID_EVALUATION_CRITERIA",
      "Evaluation criteria must be an array.",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const criterion
    of value
  ) {
    if (
      !isOrdinaryRecord(
        criterion,
      )
    ) {
      throw evaluationError(
        "INVALID_EVALUATION_CRITERION",
        "Evaluation criterion must be an ordinary object.",
      );
    }

    validateRequiredString(
      criterion.id,
      "evaluationCriterion.id",
    );

    validateRequiredString(
      criterion.name,
      "evaluationCriterion.name",
    );

    validateRequiredString(
      criterion.description,
      "evaluationCriterion.description",
    );

    if (
      !isEvaluationCriterionStrength(
        criterion.strength,
      )
    ) {
      throw evaluationError(
        "INVALID_EVALUATION_CRITERION_STRENGTH",
        "Evaluation criterion has unsupported strength.",
      );
    }

    if (
      !isEvaluationCriterionOperator(
        criterion.operator,
      )
    ) {
      throw evaluationError(
        "INVALID_EVALUATION_CRITERION_OPERATOR",
        "Evaluation criterion has unsupported operator.",
      );
    }

    validateRequiredString(
      criterion.observationKey,
      "evaluationCriterion.observationKey",
    );

    if (
      criterion.expected !== undefined
      && !isEvaluationValue(
        criterion.expected,
      )
    ) {
      throw evaluationError(
        "INVALID_EVALUATION_VALUE",
        "Criterion expected value must be portable.",
      );
    }

    if (
      criterion.applicability
      !== undefined
    ) {
      if (
        !isOrdinaryRecord(
          criterion.applicability,
        )
      ) {
        throw evaluationError(
          "INVALID_EVALUATION_APPLICABILITY",
          "Criterion applicability must be an ordinary object.",
        );
      }

      validateRequiredString(
        criterion
          .applicability
          .observationKey,
        "evaluationCriterion.applicability.observationKey",
      );

      if (
        !isEvaluationValue(
          criterion
            .applicability
            .expected,
        )
      ) {
        throw evaluationError(
          "INVALID_EVALUATION_APPLICABILITY",
          "Criterion applicability expected value must be portable.",
        );
      }
    }

    if (
      criterion.score !== undefined
    ) {
      validateFiniteNumber(
        criterion.score,
        "evaluationCriterion.score",
      );
    }

    validateRequiredString(
      criterion.rationale,
      "evaluationCriterion.rationale",
    );

    validateStringCollection(
      criterion.evidenceIds,
      "evaluationCriterion.evidenceIds",
    );

    validateStringCollection(
      criterion.assumptionIds,
      "evaluationCriterion.assumptionIds",
    );

    validateStringCollection(
      criterion.unknowns,
      "evaluationCriterion.unknowns",
    );

    validateStringCollection(
      criterion.conflicts,
      "evaluationCriterion.conflicts",
    );

    validateCriterionSemantics(
      criterion as unknown as
        EvaluationCriterion,
    );

    identifiers.push(
      criterion.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "evaluationRequest.criteria",
  );
}


/**
 * Validate criterion semantics.
 */
function validateCriterionSemantics(
  criterion:
    EvaluationCriterion,
): void {
  const comparisonOperators:
    readonly EvaluationCriterionOperator[] =
    [
      "equals",
      "not-equals",
      "includes",
      "excludes",
      "greater-than",
      "greater-than-or-equal",
      "less-than",
      "less-than-or-equal",
      "matches",
    ];

  if (
    comparisonOperators.includes(
      criterion.operator,
    )
    && criterion.expected
      === undefined
  ) {
    throw evaluationError(
      "CRITERION_EXPECTED_VALUE_REQUIRED",
      "Comparison criterion requires an expected value.",
    );
  }

  if (
    (
      criterion.operator === "exists"
      || criterion.operator
        === "not-exists"
    )
    && criterion.expected
      !== undefined
  ) {
    throw evaluationError(
      "CRITERION_EXPECTED_VALUE_NOT_ALLOWED",
      "Existence criterion cannot carry an expected value.",
    );
  }

  if (
    criterion.operator === "custom"
    && criterion.customOperator
      === undefined
  ) {
    throw evaluationError(
      "CUSTOM_CRITERION_WITHOUT_OPERATOR",
      "Custom criterion requires customOperator.",
    );
  }

  if (
    criterion.operator !== "custom"
    && criterion.customOperator
      !== undefined
  ) {
    throw evaluationError(
      "NONCUSTOM_CRITERION_WITH_CUSTOM_OPERATOR",
      "Only custom criteria may declare customOperator.",
    );
  }

  if (
    criterion.customOperator
    !== undefined
  ) {
    validateStructuralName(
      criterion.customOperator,
      "evaluationCriterion.customOperator",
    );
  }
}


/**
 * Validate custom evaluators.
 */
function validateCustomEvaluators(
  value:
    unknown,
): asserts value is readonly CustomCriterionEvaluator[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw evaluationError(
      "INVALID_CUSTOM_CRITERION_EVALUATORS",
      "Custom criterion evaluators must be an array.",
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
      throw evaluationError(
        "INVALID_CUSTOM_CRITERION_EVALUATOR",
        "Custom criterion evaluator is invalid.",
      );
    }

    validateStructuralName(
      evaluator.name,
      "customCriterionEvaluator.name",
    );

    names.push(
      evaluator.name,
    );
  }

  assertUniqueStrings(
    names,
    "customCriterionEvaluators",
  );
}


/**
 * Validate custom evaluator output.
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

  readonly score?:
    number;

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
    throw evaluationError(
      "INVALID_CUSTOM_CRITERION_RESULT",
      "Custom criterion evaluator returned an invalid result.",
    );
  }

  validateRequiredString(
    value.reason,
    "customCriterionResult.reason",
  );

  if (
    value.score !== undefined
  ) {
    validateFiniteNumber(
      value.score,
      "customCriterionResult.score",
    );
  }

  validateStringCollection(
    value.unknowns
    ?? [],
    "customCriterionResult.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "customCriterionResult.conflicts",
  );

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
    throw evaluationError(
      "UNRESOLVED_CUSTOM_CRITERION_WITHOUT_STRUCTURE",
      "Unresolved custom criterion requires an unknown or conflict.",
    );
  }
}


/**
 * Validate criterion results.
 */
function validateCriterionResults(
  value:
    unknown,
): asserts value is readonly EvaluationCriterionResult[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw evaluationError(
      "INVALID_EVALUATION_CRITERION_RESULTS",
      "Evaluation criterion results must be an array.",
    );
  }

  const identifiers:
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
      throw evaluationError(
        "INVALID_EVALUATION_CRITERION_RESULT",
        "Evaluation criterion result must be an ordinary object.",
      );
    }

    validateRequiredString(
      result.criterionId,
      "evaluationCriterionResult.criterionId",
    );

    if (
      !isEvaluationCriterionStrength(
        result.strength,
      )
      || !isEvaluationCriterionOperator(
        result.operator,
      )
      || !isEvaluationCriterionOutcome(
        result.outcome,
      )
    ) {
      throw evaluationError(
        "INVALID_EVALUATION_CRITERION_RESULT",
        "Evaluation criterion result contains unsupported vocabulary.",
      );
    }

    validateRequiredString(
      result.observationKey,
      "evaluationCriterionResult.observationKey",
    );

    validateRequiredString(
      result.reason,
      "evaluationCriterionResult.reason",
    );

    if (
      result.observed !== undefined
      && !isEvaluationValue(
        result.observed,
      )
    ) {
      throw evaluationError(
        "INVALID_EVALUATION_VALUE",
        "Observed criterion value must be portable.",
      );
    }

    if (
      result.expected !== undefined
      && !isEvaluationValue(
        result.expected,
      )
    ) {
      throw evaluationError(
        "INVALID_EVALUATION_VALUE",
        "Expected criterion value must be portable.",
      );
    }

    if (
      result.score !== undefined
    ) {
      validateFiniteNumber(
        result.score,
        "evaluationCriterionResult.score",
      );
    }

    validateStringCollection(
      result.evidenceIds,
      "evaluationCriterionResult.evidenceIds",
    );

    validateStringCollection(
      result.assumptionIds,
      "evaluationCriterionResult.assumptionIds",
    );

    validateStringCollection(
      result.unknowns,
      "evaluationCriterionResult.unknowns",
    );

    validateStringCollection(
      result.conflicts,
      "evaluationCriterionResult.conflicts",
    );

    if (
      result.outcome === "unresolved"
      && result.unknowns.length === 0
      && result.conflicts.length === 0
    ) {
      throw evaluationError(
        "UNRESOLVED_CRITERION_WITHOUT_STRUCTURE",
        "Unresolved evaluation criterion requires an unknown or conflict.",
      );
    }

    identifiers.push(
      result.criterionId as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "evaluationResult.criteria",
  );
}


/**
 * Validate aggregate result semantics.
 */
function validateResultSemantics(
  result:
    EvaluationResult,
): void {
  if (
    result.bounded
    !== (
      result.boundingReasons.length > 0
    )
  ) {
    throw evaluationError(
      "INVALID_EVALUATION_BOUNDARY",
      "Evaluation bounded flag and reasons disagree.",
    );
  }

  if (
    result.outcome === "bounded"
    && !result.bounded
  ) {
    throw evaluationError(
      "BOUNDED_EVALUATION_WITHOUT_BOUNDARY",
      "Bounded evaluation outcome requires explicit bounding structure.",
    );
  }

  const criterionIds =
    new Set(
      result.criteria.map(
        criterion =>
          criterion.criterionId,
      ),
    );

  const partitioned = [
    ...result.satisfiedCriterionIds,
    ...result.violatedCriterionIds,
    ...result.unresolvedCriterionIds,
    ...result.notApplicableCriterionIds,
  ];

  if (
    partitioned.length
    !== criterionIds.size
    || new Set(
      partitioned,
    ).size !== partitioned.length
    || partitioned.some(
      criterionId =>
        !criterionIds.has(
          criterionId,
        ),
    )
  ) {
    throw evaluationError(
      "INVALID_EVALUATION_RESULT_PARTITION",
      "Criterion outcome collections must partition evaluated criteria exactly once.",
    );
  }
}


/**
 * Select criterion IDs by outcome.
 */
function selectCriterionIds(
  criteria:
    readonly EvaluationCriterionResult[],

  outcome:
    EvaluationCriterionOutcome,
): readonly EvaluationCriterionId[] {
  return frozenStrings(
    criteria
      .filter(
        criterion =>
          criterion.outcome === outcome,
      )
      .map(
        criterion =>
          criterion.criterionId,
      ),
  );
}


/**
 * Structural value equality with canonical object-key ordering.
 */
function evaluationValuesEqual(
  first:
    EvaluationValue
    | undefined,

  second:
    EvaluationValue
    | undefined,
): boolean {
  if (
    first === undefined
    || second === undefined
  ) {
    return first === second;
  }

  return JSON.stringify(
    canonicalizeEvaluationValue(
      first,
    ),
  ) === JSON.stringify(
    canonicalizeEvaluationValue(
      second,
    ),
  );
}


function canonicalizeEvaluationValue(
  value:
    EvaluationValue,
): EvaluationValue {
  if (
    value === null
    || typeof value !== "object"
  ) {
    return value;
  }

  if (
    Array.isArray(
      value,
    )
  ) {
    return value.map(
      canonicalizeEvaluationValue,
    );
  }

  return Object.fromEntries(
    Object.keys(
      value,
    )
      .sort()
      .map(
        key => [
          key,
          canonicalizeEvaluationValue(
            value[key],
          ),
        ],
      ),
  );
}


/**
 * Evaluation structural/runtime failure vocabulary.
 *
 * Violated, unresolved, not-applicable, and bounded evaluations are
 * ordinary outcomes rather than exceptions.
 */
export type EvaluationErrorCode =
  | "INVALID_EVALUATOR_OPTIONS"
  | "INVALID_EVALUATION_POLICY"
  | "INVALID_EVALUATION_REQUEST"
  | "INVALID_EVALUATION_SUBJECT"
  | "INVALID_EVALUATION_SUBJECT_KIND"
  | "CUSTOM_EVALUATION_SUBJECT_WITHOUT_KIND"
  | "NONCUSTOM_EVALUATION_SUBJECT_WITH_CUSTOM_KIND"
  | "INVALID_EVALUATION_OBSERVATIONS"
  | "INVALID_EVALUATION_CRITERIA"
  | "INVALID_EVALUATION_CRITERION"
  | "INVALID_EVALUATION_CRITERION_STRENGTH"
  | "INVALID_EVALUATION_CRITERION_OPERATOR"
  | "INVALID_EVALUATION_APPLICABILITY"
  | "CRITERION_EXPECTED_VALUE_REQUIRED"
  | "CRITERION_EXPECTED_VALUE_NOT_ALLOWED"
  | "CUSTOM_CRITERION_WITHOUT_OPERATOR"
  | "NONCUSTOM_CRITERION_WITH_CUSTOM_OPERATOR"
  | "INVALID_CUSTOM_CRITERION_EVALUATORS"
  | "INVALID_CUSTOM_CRITERION_EVALUATOR"
  | "INVALID_CUSTOM_CRITERION_RESULT"
  | "UNRESOLVED_CUSTOM_CRITERION_WITHOUT_STRUCTURE"
  | "INVALID_EVALUATION_RESULT"
  | "INVALID_EVALUATION_RESULT_TYPE"
  | "INVALID_EVALUATION_OUTCOME"
  | "INVALID_EVALUATION_CRITERION_RESULTS"
  | "INVALID_EVALUATION_CRITERION_RESULT"
  | "UNRESOLVED_CRITERION_WITHOUT_STRUCTURE"
  | "INVALID_EVALUATION_RESULT_PARTITION"
  | "INVALID_EVALUATION_BOUNDARY"
  | "BOUNDED_EVALUATION_WITHOUT_BOUNDARY"
  | "INVALID_EVALUATION_ATTRIBUTION"
  | "INVALID_EVALUATION_TIMESTAMP"
  | "INVALID_EVALUATION_VALUE"
  | "INVALID_EVALUATION_FIELD"
  | "INVALID_EVALUATION_NUMBER"
  | "DUPLICATE_EVALUATION_VALUE"
  | "INVALID_EVALUATOR_RUNTIME";


export interface EvaluationErrorOptions {
  readonly code:
    EvaluationErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical structural/runtime evaluation failure.
 */
export class EvaluationError
  extends Error {

  readonly code:
    EvaluationErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      EvaluationErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "EvaluationError";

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


function evaluationError(
  code:
    EvaluationErrorCode,

  message:
    string,

  path?:
    string,
): EvaluationError {
  return new EvaluationError({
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
 * Runtime validation.
 */
function validateRuntimeInput(
  value:
    unknown,
): asserts value is Partial<
  EvaluatorRuntime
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
    throw evaluationError(
      "INVALID_EVALUATOR_RUNTIME",
      "Evaluator runtime is invalid.",
    );
  }
}


/**
 * Runtime construction.
 *
 * Runtime functions are validated when their returned values are
 * actually consumed rather than consuming an ID merely during setup.
 */
function createRuntime(
  input:
    Partial<
      EvaluatorRuntime
    >
    | undefined,
): EvaluatorRuntime {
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


/**
 * Freeze policy.
 */
function freezePolicy(
  value:
    EvaluationPolicy,
): EvaluationPolicy {
  return Object.freeze({
    ...value,
  });
}


/**
 * Attribution deliberately reuses the reasoner's structural attribution
 * grammar so reasoning and evaluation can retain common observer,
 * operation, and context lineage.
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
    throw evaluationError(
      "INVALID_EVALUATION_ATTRIBUTION",
      "Evaluation attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "evaluationAttribution.observerContextId",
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
        "evaluationAttribution",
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


/**
 * Portable evaluation-value guard.
 */
function isEvaluationValue(
  value:
    unknown,
): value is EvaluationValue {
  if (
    value === null
    || typeof value === "string"
    || typeof value === "boolean"
  ) {
    return true;
  }

  if (
    typeof value === "number"
  ) {
    return Number.isFinite(
      value,
    );
  }

  if (
    Array.isArray(
      value,
    )
  ) {
    return value.every(
      isEvaluationValue,
    );
  }

  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    return false;
  }

  return Object.values(
    value,
  ).every(
    isEvaluationValue,
  );
}


/**
 * Clone portable evaluation value.
 */
function cloneEvaluationValue(
  value:
    EvaluationValue,
): EvaluationValue {
  if (
    value === null
    || typeof value !== "object"
  ) {
    return value;
  }

  if (
    Array.isArray(
      value,
    )
  ) {
    return Object.freeze(
      value.map(
        cloneEvaluationValue,
      ),
    );
  }

  return Object.freeze(
    Object.fromEntries(
      Object.entries(
        value,
      ).map(
        (
          [
            key,
            item,
          ],
        ) => [
          key,
          cloneEvaluationValue(
            item,
          ),
        ],
      ),
    ),
  );
}


/**
 * Exhaustiveness helper.
 */
function unreachableCriterionOperator(
  value:
    never,
): never {
  throw evaluationError(
    "INVALID_EVALUATION_CRITERION_OPERATOR",
    `Unsupported criterion operator ${String(
      value,
    )}.`,
  );
}


/**
 * Shared validation helpers.
 */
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
    throw evaluationError(
      "INVALID_EVALUATION_FIELD",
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
    throw evaluationError(
      "INVALID_EVALUATION_FIELD",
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
    throw evaluationError(
      "INVALID_EVALUATION_FIELD",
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
    throw evaluationError(
      "INVALID_EVALUATION_TIMESTAMP",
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
    throw evaluationError(
      "INVALID_EVALUATION_NUMBER",
      `${path} must be a finite number.`,
      path,
    );
  }
}


function validateNonNegativeInteger(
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
    || value < 0
  ) {
    throw evaluationError(
      "INVALID_EVALUATION_NUMBER",
      `${path} must be a non-negative safe integer.`,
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
      throw evaluationError(
        "DUPLICATE_EVALUATION_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
    );
  }
}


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


function frozenStrings(
  values:
    readonly string[],
): readonly string[] {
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
