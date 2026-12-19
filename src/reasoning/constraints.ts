/**
 * NIMMS / Reasoning
 * Canonical constraint evaluation.
 *
 * A ReasoningConstraint declares one bounded condition over explicit
 * reasoning propositions. Constraint evaluation records whether that
 * condition is satisfied, violated, unresolved, or inapplicable.
 *
 * It preserves:
 *
 *   - stable constraint identity;
 *   - explicit proposition references;
 *   - typed operators and expected values;
 *   - severity and applicability;
 *   - per-constraint evaluation results;
 *   - proposition and evidence lineage;
 *   - assumptions, unknowns, and conflicts;
 *   - bounded aggregate status;
 *   - attribution and evaluation time.
 *
 * It does NOT:
 *
 *   - invent propositions;
 *   - retrieve missing values;
 *   - mutate reasoning results;
 *   - resolve contradictions;
 *   - optimize competing constraints;
 *   - establish factual truth;
 *   - establish legal or policy authority;
 *   - plan corrective actions;
 *   - execute corrective actions;
 *   - invoke an LLM;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   constraint declared   != constraint applicable
 *   applicable            != satisfied
 *   satisfied             != true
 *   violated              != false proposition
 *   missing value         != violation
 *   unknown               != violation
 *   severity              != authority
 *   required              != authorized
 *   hard constraint       != physical law
 *   evidence attached     != evidence true
 *   evaluation complete   != world model complete
 */

import type {
  ReasoningAttribution,
  ReasoningProposition,
  ReasoningPropositionId,
  ReasoningResult,
  ReasoningValue,
} from "./reasoner";

import {
  assertReasoningResult,
  getReasoningProposition,
} from "./reasoner";


/**
 * Structural discriminator.
 */
export const CONSTRAINT_EVALUATION_TYPE =
  "nimms-constraint-evaluation" as const;


/**
 * Stable identities.
 */
export type ReasoningConstraintId =
  string;


export type ConstraintEvaluationId =
  string;


/**
 * Constraint lifecycle.
 */
export const REASONING_CONSTRAINT_STATUSES =
  Object.freeze([
    "active",
    "inactive",
    "retired",
    "historical",
  ] as const);


export type ReasoningConstraintStatus =
  typeof REASONING_CONSTRAINT_STATUSES[number];


/**
 * Constraint strength.
 *
 * `hard`
 *     Violation blocks overall satisfaction.
 *
 * `soft`
 *     Violation is retained but does not independently block overall
 *     satisfaction.
 *
 * `advisory`
 *     Informational evaluation only.
 */
export const REASONING_CONSTRAINT_STRENGTHS =
  Object.freeze([
    "hard",
    "soft",
    "advisory",
  ] as const);


export type ReasoningConstraintStrength =
  typeof REASONING_CONSTRAINT_STRENGTHS[number];


/**
 * Constraint severity.
 *
 * Severity is descriptive. It does not establish authority.
 */
export const REASONING_CONSTRAINT_SEVERITIES =
  Object.freeze([
    "information",
    "warning",
    "error",
    "critical",
    "unknown",
  ] as const);


export type ReasoningConstraintSeverity =
  typeof REASONING_CONSTRAINT_SEVERITIES[number];


/**
 * Constraint operators.
 */
export const REASONING_CONSTRAINT_OPERATORS =
  Object.freeze([
    "exists",
    "not-exists",
    "supported",
    "not-supported",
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


export type ReasoningConstraintOperator =
  typeof REASONING_CONSTRAINT_OPERATORS[number];


/**
 * Individual constraint outcomes.
 */
export const REASONING_CONSTRAINT_OUTCOMES =
  Object.freeze([
    "satisfied",
    "violated",
    "unresolved",
    "not-applicable",
  ] as const);


export type ReasoningConstraintOutcome =
  typeof REASONING_CONSTRAINT_OUTCOMES[number];


/**
 * Aggregate evaluation outcomes.
 */
export const CONSTRAINT_EVALUATION_OUTCOMES =
  Object.freeze([
    "satisfied",
    "violated",
    "unresolved",
    "not-applicable",
  ] as const);


export type ConstraintEvaluationOutcome =
  typeof CONSTRAINT_EVALUATION_OUTCOMES[number];


/**
 * One explicit constraint.
 *
 * `propositionId` identifies the proposition being evaluated.
 *
 * `expected` is required only for operators that compare values.
 *
 * `applicabilityPropositionId`, when present, means the constraint is
 * applicable only when that proposition is supported.
 */
export interface ReasoningConstraint {
  readonly id:
    ReasoningConstraintId;

  readonly status:
    ReasoningConstraintStatus;

  readonly name:
    string;

  readonly description:
    string;

  readonly propositionId:
    ReasoningPropositionId;

  readonly operator:
    ReasoningConstraintOperator;

  /**
   * Required when operator is custom.
   */
  readonly customOperator?:
    string;

  readonly expected?:
    ReasoningValue;

  readonly applicabilityPropositionId?:
    ReasoningPropositionId;

  readonly strength:
    ReasoningConstraintStrength;

  readonly severity:
    ReasoningConstraintSeverity;

  readonly rationale:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly ReasoningPropositionId[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Evaluator for custom constraint operators.
 *
 * Custom behavior remains explicit and injected. The canonical module
 * does not interpret custom operator names by itself.
 */
export interface CustomConstraintEvaluator {
  readonly name:
    string;

  evaluate(
    input:
      {
        readonly constraint:
          ReasoningConstraint;

        readonly proposition:
          ReasoningProposition;

        readonly expected?:
          ReasoningValue;
      },
  ):
    | {
        readonly outcome:
          "satisfied"
          | "violated"
          | "unresolved";

        readonly reason:
          string;

        readonly unknowns?:
          readonly string[];

        readonly conflicts?:
          readonly string[];
      };
}


/**
 * Result for one constraint.
 */
export interface ReasoningConstraintResult {
  readonly constraintId:
    ReasoningConstraintId;

  readonly propositionId:
    ReasoningPropositionId;

  readonly outcome:
    ReasoningConstraintOutcome;

  readonly strength:
    ReasoningConstraintStrength;

  readonly severity:
    ReasoningConstraintSeverity;

  readonly reason:
    string;

  readonly observedState?:
    ReasoningProposition["state"];

  readonly observedValue?:
    ReasoningValue;

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly ReasoningPropositionId[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Canonical immutable aggregate evaluation.
 */
export interface ConstraintEvaluation {
  readonly id:
    ConstraintEvaluationId;

  readonly type:
    typeof CONSTRAINT_EVALUATION_TYPE;

  readonly reasoningResultId:
    string;

  readonly outcome:
    ConstraintEvaluationOutcome;

  readonly results:
    readonly ReasoningConstraintResult[];

  readonly satisfiedConstraintIds:
    readonly ReasoningConstraintId[];

  readonly violatedConstraintIds:
    readonly ReasoningConstraintId[];

  readonly unresolvedConstraintIds:
    readonly ReasoningConstraintId[];

  readonly notApplicableConstraintIds:
    readonly ReasoningConstraintId[];

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly ReasoningPropositionId[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly attribution:
    ReasoningAttribution;

  readonly evaluatedAt:
    string;
}


/**
 * Injectable runtime.
 */
export interface ConstraintEvaluatorRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Constraint-evaluator construction.
 */
export interface CreateConstraintEvaluatorOptions {
  readonly attribution:
    ReasoningAttribution;

  readonly customEvaluators?:
    readonly CustomConstraintEvaluator[];

  readonly runtime?:
    Partial<
      ConstraintEvaluatorRuntime
    >;
}


/**
 * Public evaluator boundary.
 */
export interface ConstraintEvaluator {
  evaluate(
    reasoning:
      ReasoningResult,

    constraints:
      readonly ReasoningConstraint[],
  ): ConstraintEvaluation;
}


/**
 * Create one canonical constraint evaluator.
 */
export function createConstraintEvaluator(
  options:
    CreateConstraintEvaluatorOptions,
): ConstraintEvaluator {
  validateOptions(
    options,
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
      CustomConstraintEvaluator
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
      reasoning:
        ReasoningResult,

      constraints:
        readonly ReasoningConstraint[],
    ): ConstraintEvaluation {
      assertReasoningResult(
        reasoning,
      );

      validateConstraints(
        constraints,
      );

      validateConstraintReferences(
        reasoning,
        constraints,
      );

      const evaluatedAt =
        runtime.now();

      validateTimestamp(
        evaluatedAt,
        "constraintEvaluation.evaluatedAt",
      );

      const results =
        Object.freeze(
          constraints.map(
            constraint =>
              constraint.status === "active"
                ? evaluateConstraint(
                    reasoning,
                    constraint,
                    customEvaluators,
                  )
                : createNotApplicableResult(
                    constraint,
                    "constraint-not-active",
                  ),
          ),
        );

      const satisfiedConstraintIds =
        selectConstraintIds(
          results,
          "satisfied",
        );

      const violatedConstraintIds =
        selectConstraintIds(
          results,
          "violated",
        );

      const unresolvedConstraintIds =
        selectConstraintIds(
          results,
          "unresolved",
        );

      const notApplicableConstraintIds =
        selectConstraintIds(
          results,
          "not-applicable",
        );

      const outcome =
        determineEvaluationOutcome(
          results,
        );

      const evaluation:
        ConstraintEvaluation = {
          id:
            runtime.createId(
              "constraint_evaluation",
            ),

          type:
            CONSTRAINT_EVALUATION_TYPE,

          reasoningResultId:
            reasoning.id,

          outcome,

          results,

          satisfiedConstraintIds,

          violatedConstraintIds,

          unresolvedConstraintIds,

          notApplicableConstraintIds,

          evidenceIds:
            uniqueStrings(
              results.flatMap(
                result =>
                  result.evidenceIds,
              ),
            ),

          assumptionIds:
            uniqueStrings(
              results.flatMap(
                result =>
                  result.assumptionIds,
              ),
            ),

          unknowns:
            uniqueStrings(
              results.flatMap(
                result =>
                  result.unknowns,
              ),
            ),

          conflicts:
            uniqueStrings(
              results.flatMap(
                result =>
                  result.conflicts,
              ),
            ),

          attribution,

          evaluatedAt,
        };

      assertConstraintEvaluation(
        evaluation,
      );

      return deepFreeze(
        evaluation,
      );
    },
  });
}


/**
 * Evaluate one standalone constraint.
 */
export function evaluateReasoningConstraint(
  reasoning:
    ReasoningResult,

  constraint:
    ReasoningConstraint,

  customEvaluators:
    readonly CustomConstraintEvaluator[] = [],
): ReasoningConstraintResult {
  assertReasoningResult(
    reasoning,
  );

  validateConstraints([
    constraint,
  ]);

  validateConstraintReferences(
    reasoning,
    [
      constraint,
    ],
  );

  const evaluators =
    new Map(
      customEvaluators.map(
        evaluator => [
          evaluator.name,
          evaluator,
        ],
      ),
    );

  return constraint.status === "active"
    ? evaluateConstraint(
        reasoning,
        constraint,
        evaluators,
      )
    : createNotApplicableResult(
        constraint,
        "constraint-not-active",
      );
}


/**
 * Validate aggregate evaluation.
 */
export function assertConstraintEvaluation(
  value:
    unknown,
): asserts value is ConstraintEvaluation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw constraintError(
      "INVALID_CONSTRAINT_EVALUATION",
      "Constraint evaluation must be an ordinary object.",
    );
  }

  if (
    value.type
    !== CONSTRAINT_EVALUATION_TYPE
  ) {
    throw constraintError(
      "INVALID_CONSTRAINT_EVALUATION_TYPE",
      "Constraint evaluation has an invalid type discriminator.",
      "constraintEvaluation.type",
    );
  }

  validateRequiredString(
    value.id,
    "constraintEvaluation.id",
  );

  validateRequiredString(
    value.reasoningResultId,
    "constraintEvaluation.reasoningResultId",
  );

  if (
    !isConstraintEvaluationOutcome(
      value.outcome,
    )
  ) {
    throw constraintError(
      "INVALID_CONSTRAINT_EVALUATION_OUTCOME",
      "Constraint evaluation has an unsupported outcome.",
    );
  }

  validateConstraintResults(
    value.results,
  );

  validateStringCollection(
    value.satisfiedConstraintIds,
    "constraintEvaluation.satisfiedConstraintIds",
  );

  validateStringCollection(
    value.violatedConstraintIds,
    "constraintEvaluation.violatedConstraintIds",
  );

  validateStringCollection(
    value.unresolvedConstraintIds,
    "constraintEvaluation.unresolvedConstraintIds",
  );

  validateStringCollection(
    value.notApplicableConstraintIds,
    "constraintEvaluation.notApplicableConstraintIds",
  );

  validateStringCollection(
    value.evidenceIds,
    "constraintEvaluation.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "constraintEvaluation.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "constraintEvaluation.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "constraintEvaluation.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.evaluatedAt,
    "constraintEvaluation.evaluatedAt",
  );

  validateEvaluationSemantics(
    value as unknown as
      ConstraintEvaluation,
  );
}


/**
 * Non-throwing evaluation guard.
 */
export function isConstraintEvaluation(
  value:
    unknown,
): value is ConstraintEvaluation {
  try {
    assertConstraintEvaluation(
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
export function isReasoningConstraintStatus(
  value:
    unknown,
): value is ReasoningConstraintStatus {
  return includesString(
    REASONING_CONSTRAINT_STATUSES,
    value,
  );
}


export function isReasoningConstraintStrength(
  value:
    unknown,
): value is ReasoningConstraintStrength {
  return includesString(
    REASONING_CONSTRAINT_STRENGTHS,
    value,
  );
}


export function isReasoningConstraintSeverity(
  value:
    unknown,
): value is ReasoningConstraintSeverity {
  return includesString(
    REASONING_CONSTRAINT_SEVERITIES,
    value,
  );
}


export function isReasoningConstraintOperator(
  value:
    unknown,
): value is ReasoningConstraintOperator {
  return includesString(
    REASONING_CONSTRAINT_OPERATORS,
    value,
  );
}


export function isReasoningConstraintOutcome(
  value:
    unknown,
): value is ReasoningConstraintOutcome {
  return includesString(
    REASONING_CONSTRAINT_OUTCOMES,
    value,
  );
}


export function isConstraintEvaluationOutcome(
  value:
    unknown,
): value is ConstraintEvaluationOutcome {
  return includesString(
    CONSTRAINT_EVALUATION_OUTCOMES,
    value,
  );
}


/**
 * Outcome helpers.
 */
export function hasConstraintViolation(
  evaluation:
    ConstraintEvaluation,
): boolean {
  assertConstraintEvaluation(
    evaluation,
  );

  return evaluation.violatedConstraintIds
    .length > 0;
}


export function hasHardConstraintViolation(
  evaluation:
    ConstraintEvaluation,
): boolean {
  assertConstraintEvaluation(
    evaluation,
  );

  return evaluation.results.some(
    result =>
      result.outcome === "violated"
      && result.strength === "hard",
  );
}


export function hasUnresolvedConstraints(
  evaluation:
    ConstraintEvaluation,
): boolean {
  assertConstraintEvaluation(
    evaluation,
  );

  return (
    evaluation.outcome === "unresolved"
    || evaluation.unresolvedConstraintIds
      .length > 0
    || evaluation.unknowns.length > 0
    || evaluation.conflicts.length > 0
  );
}


export function getConstraintResult(
  evaluation:
    ConstraintEvaluation,

  constraintId:
    ReasoningConstraintId,
): ReasoningConstraintResult
  | undefined {
  assertConstraintEvaluation(
    evaluation,
  );

  validateRequiredString(
    constraintId,
    "constraintId",
  );

  return evaluation.results.find(
    result =>
      result.constraintId
      === constraintId,
  );
}


/**
 * Evaluate one constraint against a reasoning result.
 */
function evaluateConstraint(
  reasoning:
    ReasoningResult,

  constraint:
    ReasoningConstraint,

  customEvaluators:
    ReadonlyMap<
      string,
      CustomConstraintEvaluator
    >,
): ReasoningConstraintResult {
  if (
    constraint.applicabilityPropositionId
    !== undefined
  ) {
    const applicability =
      getReasoningProposition(
        reasoning,
        constraint
          .applicabilityPropositionId,
      );

    if (
      applicability === undefined
    ) {
      return createUnresolvedResult(
        constraint,
        "applicability-proposition-missing",
        [
          `Applicability proposition ${constraint.applicabilityPropositionId} is missing.`,
        ],
      );
    }

    if (
      applicability.state === "unknown"
    ) {
      return createUnresolvedResult(
        constraint,
        "applicability-proposition-unknown",
        applicability.unknowns,
        applicability.conflicts,
        applicability,
      );
    }

    if (
      applicability.state
      === "contradicted"
    ) {
      return createUnresolvedResult(
        constraint,
        "applicability-proposition-contradicted",
        applicability.unknowns,
        applicability.conflicts,
        applicability,
      );
    }

    if (
      applicability.state
      !== "supported"
    ) {
      return createNotApplicableResult(
        constraint,
        "applicability-not-supported",
        applicability,
      );
    }
  }

  const proposition =
    getReasoningProposition(
      reasoning,
      constraint.propositionId,
    );

  if (
    proposition === undefined
  ) {
    if (
      constraint.operator
      === "not-exists"
    ) {
      return createResult(
        constraint,
        "satisfied",
        "proposition-does-not-exist",
      );
    }

    if (
      constraint.operator
      === "exists"
    ) {
      return createResult(
        constraint,
        "violated",
        "required-proposition-missing",
      );
    }

    return createUnresolvedResult(
      constraint,
      "constraint-proposition-missing",
      [
        `Constraint proposition ${constraint.propositionId} is missing.`,
      ],
    );
  }

  if (
    proposition.state === "unknown"
  ) {
    return createUnresolvedResult(
      constraint,
      "constraint-proposition-unknown",
      proposition.unknowns,
      proposition.conflicts,
      proposition,
    );
  }

  if (
    proposition.state === "contradicted"
  ) {
    return createUnresolvedResult(
      constraint,
      "constraint-proposition-contradicted",
      proposition.unknowns,
      proposition.conflicts,
      proposition,
    );
  }

  switch (
    constraint.operator
  ) {
    case "exists":
      return createResult(
        constraint,
        "satisfied",
        "proposition-exists",
        proposition,
      );

    case "not-exists":
      return createResult(
        constraint,
        "violated",
        "proposition-exists",
        proposition,
      );

    case "supported":
      return createResult(
        constraint,
        proposition.state === "supported"
          ? "satisfied"
          : "violated",
        proposition.state === "supported"
          ? "proposition-supported"
          : "proposition-not-supported",
        proposition,
      );

    case "not-supported":
      return createResult(
        constraint,
        proposition.state !== "supported"
          ? "satisfied"
          : "violated",
        proposition.state !== "supported"
          ? "proposition-not-supported"
          : "proposition-supported",
        proposition,
      );

    case "equals":
      return compareValuesResult(
        constraint,
        proposition,
        valuesEqual(
          proposition.value,
          constraint.expected,
        ),
        "values-equal",
        "values-not-equal",
      );

    case "not-equals":
      return compareValuesResult(
        constraint,
        proposition,
        !valuesEqual(
          proposition.value,
          constraint.expected,
        ),
        "values-not-equal",
        "values-equal",
      );

    case "includes":
      return inclusionResult(
        constraint,
        proposition,
        true,
      );

    case "excludes":
      return inclusionResult(
        constraint,
        proposition,
        false,
      );

    case "greater-than":
      return numericComparisonResult(
        constraint,
        proposition,
        (
          observed,
          expected,
        ) =>
          observed > expected,
        "value-greater-than-expected",
        "value-not-greater-than-expected",
      );

    case "greater-than-or-equal":
      return numericComparisonResult(
        constraint,
        proposition,
        (
          observed,
          expected,
        ) =>
          observed >= expected,
        "value-at-least-expected",
        "value-below-expected",
      );

    case "less-than":
      return numericComparisonResult(
        constraint,
        proposition,
        (
          observed,
          expected,
        ) =>
          observed < expected,
        "value-less-than-expected",
        "value-not-less-than-expected",
      );

    case "less-than-or-equal":
      return numericComparisonResult(
        constraint,
        proposition,
        (
          observed,
          expected,
        ) =>
          observed <= expected,
        "value-at-most-expected",
        "value-above-expected",
      );

    case "matches":
      return patternMatchResult(
        constraint,
        proposition,
      );

    case "custom": {
      const evaluator =
        constraint.customOperator
        !== undefined
          ? customEvaluators.get(
              constraint.customOperator,
            )
          : undefined;

      if (
        evaluator === undefined
      ) {
        return createUnresolvedResult(
          constraint,
          "custom-constraint-evaluator-missing",
          [
            `Custom evaluator ${constraint.customOperator ?? "unknown"} is unavailable.`,
          ],
          [],
          proposition,
        );
      }

      const result =
        evaluator.evaluate({
          constraint,
          proposition,
          ...(constraint.expected
            !== undefined
            ? {
                expected:
                  constraint.expected,
              }
            : {}),
        });

      validateCustomResult(
        result,
      );

      return createResult(
        constraint,
        result.outcome,
        result.reason,
        proposition,
        result.unknowns
          ?? [],
        result.conflicts
          ?? [],
      );
    }
  }
}


/**
 * Compare equality result.
 */
function compareValuesResult(
  constraint:
    ReasoningConstraint,

  proposition:
    ReasoningProposition,

  satisfied:
    boolean,

  satisfiedReason:
    string,

  violatedReason:
    string,
): ReasoningConstraintResult {
  if (
    proposition.value === undefined
    || constraint.expected
      === undefined
  ) {
    return createUnresolvedResult(
      constraint,
      "comparison-value-missing",
      [
        "Constraint comparison requires observed and expected values.",
      ],
      [],
      proposition,
    );
  }

  return createResult(
    constraint,
    satisfied
      ? "satisfied"
      : "violated",
    satisfied
      ? satisfiedReason
      : violatedReason,
    proposition,
  );
}


/**
 * Evaluate collection/string inclusion.
 */
function inclusionResult(
  constraint:
    ReasoningConstraint,

  proposition:
    ReasoningProposition,

  shouldInclude:
    boolean,
): ReasoningConstraintResult {
  if (
    proposition.value === undefined
    || constraint.expected
      === undefined
  ) {
    return createUnresolvedResult(
      constraint,
      "inclusion-value-missing",
      [
        "Inclusion constraint requires observed and expected values.",
      ],
      [],
      proposition,
    );
  }

  let includes:
    boolean
    | undefined;

  if (
    typeof proposition.value
      === "string"
    && typeof constraint.expected
      === "string"
  ) {
    includes =
      proposition.value.includes(
        constraint.expected,
      );
  } else if (
    Array.isArray(
      proposition.value,
    )
  ) {
    includes =
      proposition.value.some(
        item =>
          valuesEqual(
            item,
            constraint.expected,
          ),
      );
  }

  if (
    includes === undefined
  ) {
    return createUnresolvedResult(
      constraint,
      "inclusion-type-unsupported",
      [
        "Inclusion requires a string or array proposition value.",
      ],
      [],
      proposition,
    );
  }

  const satisfied =
    shouldInclude
      ? includes
      : !includes;

  return createResult(
    constraint,
    satisfied
      ? "satisfied"
      : "violated",
    shouldInclude
      ? (
          satisfied
            ? "value-includes-expected"
            : "value-does-not-include-expected"
        )
      : (
          satisfied
            ? "value-excludes-expected"
            : "value-includes-excluded-value"
        ),
    proposition,
  );
}


/**
 * Evaluate numeric comparison.
 */
function numericComparisonResult(
  constraint:
    ReasoningConstraint,

  proposition:
    ReasoningProposition,

  compare:
    (
      observed:
        number,

      expected:
        number,
    ) => boolean,

  satisfiedReason:
    string,

  violatedReason:
    string,
): ReasoningConstraintResult {
  if (
    typeof proposition.value
      !== "number"
    || typeof constraint.expected
      !== "number"
  ) {
    return createUnresolvedResult(
      constraint,
      "numeric-comparison-type-mismatch",
      [
        "Numeric constraint requires numeric observed and expected values.",
      ],
      [],
      proposition,
    );
  }

  const satisfied =
    compare(
      proposition.value,
      constraint.expected,
    );

  return createResult(
    constraint,
    satisfied
      ? "satisfied"
      : "violated",
    satisfied
      ? satisfiedReason
      : violatedReason,
    proposition,
  );
}


/**
 * Evaluate regular-expression matching.
 *
 * The expected value is a regular-expression source string. Flags are
 * intentionally omitted from the canonical representation.
 */
function patternMatchResult(
  constraint:
    ReasoningConstraint,

  proposition:
    ReasoningProposition,
): ReasoningConstraintResult {
  if (
    typeof proposition.value
      !== "string"
    || typeof constraint.expected
      !== "string"
  ) {
    return createUnresolvedResult(
      constraint,
      "pattern-match-type-mismatch",
      [
        "Pattern matching requires string observed and expected values.",
      ],
      [],
      proposition,
    );
  }

  let pattern:
    RegExp;

  try {
    pattern =
      new RegExp(
        constraint.expected,
      );
  } catch {
    return createUnresolvedResult(
      constraint,
      "invalid-constraint-pattern",
      [
        "Constraint pattern is not a valid regular expression.",
      ],
      [],
      proposition,
    );
  }

  const satisfied =
    pattern.test(
      proposition.value,
    );

  return createResult(
    constraint,
    satisfied
      ? "satisfied"
      : "violated",
    satisfied
      ? "value-matches-pattern"
      : "value-does-not-match-pattern",
    proposition,
  );
}


/**
 * Create one result.
 */
function createResult(
  constraint:
    ReasoningConstraint,

  outcome:
    ReasoningConstraintOutcome,

  reason:
    string,

  proposition?:
    ReasoningProposition,

  additionalUnknowns:
    readonly string[] = [],

  additionalConflicts:
    readonly string[] = [],
): ReasoningConstraintResult {
  const result:
    ReasoningConstraintResult = {
      constraintId:
        constraint.id,

      propositionId:
        constraint.propositionId,

      outcome,

      strength:
        constraint.strength,

      severity:
        constraint.severity,

      reason,

      ...(proposition !== undefined
        ? {
            observedState:
              proposition.state,

            ...(proposition.value
              !== undefined
              ? {
                  observedValue:
                    cloneReasoningValue(
                      proposition.value,
                    ),
                }
              : {}),
          }
        : {}),

      evidenceIds:
        uniqueStrings([
          ...constraint.evidenceIds,
          ...(proposition
            ?.evidenceIds
            ?? []),
        ]),

      assumptionIds:
        uniqueStrings([
          ...constraint.assumptionIds,
          ...(proposition
            ?.assumptionIds
            ?? []),
          ...(proposition?.role
            === "assumption"
            ? [
                proposition.id,
              ]
            : []),
        ]),

      unknowns:
        uniqueStrings([
          ...constraint.unknowns,
          ...(proposition
            ?.unknowns
            ?? []),
          ...additionalUnknowns,
        ]),

      conflicts:
        uniqueStrings([
          ...constraint.conflicts,
          ...(proposition
            ?.conflicts
            ?? []),
          ...additionalConflicts,
        ]),
    };

  return deepFreeze(
    result,
  );
}


function createUnresolvedResult(
  constraint:
    ReasoningConstraint,

  reason:
    string,

  unknowns:
    readonly string[],

  conflicts:
    readonly string[] = [],

  proposition?:
    ReasoningProposition,
): ReasoningConstraintResult {
  return createResult(
    constraint,
    "unresolved",
    reason,
    proposition,
    unknowns,
    conflicts,
  );
}


function createNotApplicableResult(
  constraint:
    ReasoningConstraint,

  reason:
    string,

  proposition?:
    ReasoningProposition,
): ReasoningConstraintResult {
  return createResult(
    constraint,
    "not-applicable",
    reason,
    proposition,
  );
}


/**
 * Determine aggregate outcome.
 *
 * Only hard violations make the aggregate violated. Soft and advisory
 * violations remain visible in their individual results.
 */
function determineEvaluationOutcome(
  results:
    readonly ReasoningConstraintResult[],
): ConstraintEvaluationOutcome {
  if (
    results.some(
      result =>
        result.outcome === "violated"
        && result.strength === "hard",
    )
  ) {
    return "violated";
  }

  if (
    results.some(
      result =>
        result.outcome === "unresolved",
    )
  ) {
    return "unresolved";
  }

  if (
    results.length === 0
    || results.every(
      result =>
        result.outcome
        === "not-applicable",
    )
  ) {
    return "not-applicable";
  }

  return "satisfied";
}


/**
 * Validate evaluator construction.
 */
function validateOptions(
  options:
    CreateConstraintEvaluatorOptions,
): void {
  if (
    !isOrdinaryRecord(
      options,
    )
  ) {
    throw constraintError(
      "INVALID_CONSTRAINT_EVALUATOR_OPTIONS",
      "Constraint evaluator options must be an ordinary object.",
    );
  }

  validateAttribution(
    options.attribution,
  );

  if (
    options.customEvaluators
    !== undefined
  ) {
    if (
      !Array.isArray(
        options.customEvaluators,
      )
    ) {
      throw constraintError(
        "INVALID_CUSTOM_CONSTRAINT_EVALUATORS",
        "Custom constraint evaluators must be an array.",
      );
    }

    const names:
      string[] = [];

    for (
      const evaluator
      of options.customEvaluators
    ) {
      if (
        !isOrdinaryRecord(
          evaluator,
        )
        || typeof evaluator.evaluate
          !== "function"
      ) {
        throw constraintError(
          "INVALID_CUSTOM_CONSTRAINT_EVALUATOR",
          "Custom constraint evaluator is invalid.",
        );
      }

      validateStructuralName(
        evaluator.name,
        "customConstraintEvaluator.name",
      );

      names.push(
        evaluator.name,
      );
    }

    assertUniqueStrings(
      names,
      "customConstraintEvaluators",
    );
  }
}


/**
 * Validate constraints.
 */
function validateConstraints(
  value:
    unknown,
): asserts value is readonly ReasoningConstraint[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw constraintError(
      "INVALID_REASONING_CONSTRAINTS",
      "Reasoning constraints must be an array.",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const constraint
    of value
  ) {
    if (
      !isOrdinaryRecord(
        constraint,
      )
    ) {
      throw constraintError(
        "INVALID_REASONING_CONSTRAINT",
        "Reasoning constraint must be an ordinary object.",
      );
    }

    validateRequiredString(
      constraint.id,
      "reasoningConstraint.id",
    );

    if (
      !isReasoningConstraintStatus(
        constraint.status,
      )
    ) {
      throw constraintError(
        "INVALID_REASONING_CONSTRAINT_STATUS",
        "Reasoning constraint has an unsupported status.",
      );
    }

    validateRequiredString(
      constraint.name,
      "reasoningConstraint.name",
    );

    validateRequiredString(
      constraint.description,
      "reasoningConstraint.description",
    );

    validateRequiredString(
      constraint.propositionId,
      "reasoningConstraint.propositionId",
    );

    if (
      !isReasoningConstraintOperator(
        constraint.operator,
      )
    ) {
      throw constraintError(
        "INVALID_REASONING_CONSTRAINT_OPERATOR",
        "Reasoning constraint has an unsupported operator.",
      );
    }

    if (
      constraint.customOperator
      !== undefined
    ) {
      validateStructuralName(
        constraint.customOperator,
        "reasoningConstraint.customOperator",
      );
    }

    if (
      constraint.expected !== undefined
      && !isReasoningValue(
        constraint.expected,
      )
    ) {
      throw constraintError(
        "INVALID_REASONING_CONSTRAINT_VALUE",
        "Constraint expected value must be portable.",
      );
    }

    if (
      constraint
        .applicabilityPropositionId
      !== undefined
    ) {
      validateRequiredString(
        constraint
          .applicabilityPropositionId,
        "reasoningConstraint.applicabilityPropositionId",
      );
    }

    if (
      !isReasoningConstraintStrength(
        constraint.strength,
      )
    ) {
      throw constraintError(
        "INVALID_REASONING_CONSTRAINT_STRENGTH",
        "Reasoning constraint has unsupported strength.",
      );
    }

    if (
      !isReasoningConstraintSeverity(
        constraint.severity,
      )
    ) {
      throw constraintError(
        "INVALID_REASONING_CONSTRAINT_SEVERITY",
        "Reasoning constraint has unsupported severity.",
      );
    }

    validateRequiredString(
      constraint.rationale,
      "reasoningConstraint.rationale",
    );

    validateStringCollection(
      constraint.evidenceIds,
      "reasoningConstraint.evidenceIds",
    );

    validateStringCollection(
      constraint.assumptionIds,
      "reasoningConstraint.assumptionIds",
    );

    validateStringCollection(
      constraint.unknowns,
      "reasoningConstraint.unknowns",
    );

    validateStringCollection(
      constraint.conflicts,
      "reasoningConstraint.conflicts",
    );

    validateConstraintSemantics(
      constraint as unknown as
        ReasoningConstraint,
    );

    identifiers.push(
      constraint.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "reasoningConstraints",
  );
}


/**
 * Validate constraint semantics.
 */
function validateConstraintSemantics(
  constraint:
    ReasoningConstraint,
): void {
  const comparisonOperators:
    readonly ReasoningConstraintOperator[] =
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
      constraint.operator,
    )
    && constraint.expected
      === undefined
  ) {
    throw constraintError(
      "CONSTRAINT_EXPECTED_VALUE_REQUIRED",
      "Comparison constraint requires an expected value.",
    );
  }

  if (
    (
      constraint.operator === "exists"
      || constraint.operator
        === "not-exists"
      || constraint.operator
        === "supported"
      || constraint.operator
        === "not-supported"
    )
    && constraint.expected
      !== undefined
  ) {
    throw constraintError(
      "CONSTRAINT_EXPECTED_VALUE_NOT_ALLOWED",
      "State/existence constraint cannot carry an expected value.",
    );
  }

  if (
    constraint.operator === "custom"
    && constraint.customOperator
      === undefined
  ) {
    throw constraintError(
      "CUSTOM_CONSTRAINT_WITHOUT_OPERATOR",
      "Custom constraint requires a custom operator name.",
    );
  }

  if (
    constraint.operator !== "custom"
    && constraint.customOperator
      !== undefined
  ) {
    throw constraintError(
      "NONCUSTOM_CONSTRAINT_WITH_CUSTOM_OPERATOR",
      "Only custom constraints may declare customOperator.",
    );
  }

  if (
    constraint.severity === "unknown"
    && constraint.unknowns.length
      === 0
  ) {
    throw constraintError(
      "UNKNOWN_CONSTRAINT_SEVERITY_WITHOUT_UNKNOWN",
      "Unknown constraint severity requires an explicit unknown.",
    );
  }
}


/**
 * Validate proposition references.
 *
 * The target proposition may be absent only for exists/not-exists,
 * because absence is the subject of those operators.
 */
function validateConstraintReferences(
  reasoning:
    ReasoningResult,

  constraints:
    readonly ReasoningConstraint[],
): void {
  const propositionIds =
    new Set(
      reasoning.propositions.map(
        proposition =>
          proposition.id,
      ),
    );

  for (
    const constraint
    of constraints
  ) {
    if (
      !propositionIds.has(
        constraint.propositionId,
      )
      && constraint.operator
        !== "exists"
      && constraint.operator
        !== "not-exists"
    ) {
      /*
       * Missing target remains evaluable as unresolved rather than
       * becoming a malformed request.
       */
    }

    if (
      constraint.applicabilityPropositionId
      !== undefined
      && !propositionIds.has(
        constraint
          .applicabilityPropositionId,
      )
    ) {
      /*
       * Missing applicability also remains an explicit unresolved
       * evaluation.
       */
    }

    const unknownAssumptions =
      constraint.assumptionIds.filter(
        assumptionId =>
          !propositionIds.has(
            assumptionId,
          ),
      );

    if (
      unknownAssumptions.length > 0
    ) {
      throw constraintError(
        "CONSTRAINT_REFERENCES_UNKNOWN_ASSUMPTION",
        `Constraint ${constraint.id} references unknown assumptions.`,
      );
    }
  }
}


/**
 * Validate one custom result.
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
    throw constraintError(
      "INVALID_CUSTOM_CONSTRAINT_RESULT",
      "Custom constraint evaluator returned an invalid result.",
    );
  }

  validateRequiredString(
    value.reason,
    "customConstraintResult.reason",
  );

  if (
    value.unknowns !== undefined
  ) {
    validateStringCollection(
      value.unknowns,
      "customConstraintResult.unknowns",
    );
  }

  if (
    value.conflicts !== undefined
  ) {
    validateStringCollection(
      value.conflicts,
      "customConstraintResult.conflicts",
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
    throw constraintError(
      "UNRESOLVED_CUSTOM_CONSTRAINT_WITHOUT_STRUCTURE",
      "Unresolved custom result requires an unknown or conflict.",
    );
  }
}


/**
 * Validate result collection.
 */
function validateConstraintResults(
  value:
    unknown,
): asserts value is readonly ReasoningConstraintResult[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw constraintError(
      "INVALID_REASONING_CONSTRAINT_RESULTS",
      "Constraint results must be an array.",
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
      throw constraintError(
        "INVALID_REASONING_CONSTRAINT_RESULT",
        "Constraint result must be an ordinary object.",
      );
    }

    validateRequiredString(
      result.constraintId,
      "constraintResult.constraintId",
    );

    validateRequiredString(
      result.propositionId,
      "constraintResult.propositionId",
    );

    if (
      !isReasoningConstraintOutcome(
        result.outcome,
      )
    ) {
      throw constraintError(
        "INVALID_REASONING_CONSTRAINT_OUTCOME",
        "Constraint result has an unsupported outcome.",
      );
    }

    if (
      !isReasoningConstraintStrength(
        result.strength,
      )
    ) {
      throw constraintError(
        "INVALID_REASONING_CONSTRAINT_STRENGTH",
        "Constraint result has unsupported strength.",
      );
    }

    if (
      !isReasoningConstraintSeverity(
        result.severity,
      )
    ) {
      throw constraintError(
        "INVALID_REASONING_CONSTRAINT_SEVERITY",
        "Constraint result has unsupported severity.",
      );
    }

    validateRequiredString(
      result.reason,
      "constraintResult.reason",
    );

    if (
      result.observedState
      !== undefined
      && result.observedState
        !== "supported"
      && result.observedState
        !== "unsupported"
      && result.observedState
        !== "contradicted"
      && result.observedState
        !== "unknown"
    ) {
      throw constraintError(
        "INVALID_CONSTRAINT_OBSERVED_STATE",
        "Constraint result has unsupported observed state.",
      );
    }

    if (
      result.observedValue
      !== undefined
      && !isReasoningValue(
        result.observedValue,
      )
    ) {
      throw constraintError(
        "INVALID_REASONING_CONSTRAINT_VALUE",
        "Constraint result contains a nonportable observed value.",
      );
    }

    validateStringCollection(
      result.evidenceIds,
      "constraintResult.evidenceIds",
    );

    validateStringCollection(
      result.assumptionIds,
      "constraintResult.assumptionIds",
    );

    validateStringCollection(
      result.unknowns,
      "constraintResult.unknowns",
    );

    validateStringCollection(
      result.conflicts,
      "constraintResult.conflicts",
    );

    if (
      result.outcome === "unresolved"
      && result.unknowns.length === 0
      && result.conflicts.length === 0
    ) {
      throw constraintError(
        "UNRESOLVED_CONSTRAINT_WITHOUT_STRUCTURE",
        "Unresolved constraint requires an unknown or conflict.",
      );
    }

    identifiers.push(
      result.constraintId as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "constraintEvaluation.results",
  );
}


/**
 * Validate aggregate semantics.
 */
function validateEvaluationSemantics(
  evaluation:
    ConstraintEvaluation,
): void {
  const resultIds =
    new Set(
      evaluation.results.map(
        result =>
          result.constraintId,
      ),
    );

  const partitions =
    [
      evaluation.satisfiedConstraintIds,
      evaluation.violatedConstraintIds,
      evaluation.unresolvedConstraintIds,
      evaluation.notApplicableConstraintIds,
    ];

  const partitioned =
    partitions.flat();

  if (
    partitioned.length
    !== resultIds.size
    || new Set(
      partitioned,
    ).size !== partitioned.length
    || partitioned.some(
      identifier =>
        !resultIds.has(
          identifier,
        ),
    )
  ) {
    throw constraintError(
      "INVALID_CONSTRAINT_RESULT_PARTITION",
      "Constraint outcome collections must partition all results exactly once.",
    );
  }

  for (
    const result
    of evaluation.results
  ) {
    const collection =
      result.outcome === "satisfied"
        ? evaluation
            .satisfiedConstraintIds
        : result.outcome === "violated"
          ? evaluation
              .violatedConstraintIds
          : result.outcome
            === "unresolved"
            ? evaluation
                .unresolvedConstraintIds
            : evaluation
                .notApplicableConstraintIds;

    if (
      !collection.includes(
        result.constraintId,
      )
    ) {
      throw constraintError(
        "INVALID_CONSTRAINT_RESULT_PARTITION",
        "Constraint result is stored in the wrong outcome collection.",
      );
    }
  }

  const expected =
    determineEvaluationOutcome(
      evaluation.results,
    );

  if (
    evaluation.outcome !== expected
  ) {
    throw constraintError(
      "CONSTRAINT_EVALUATION_OUTCOME_MISMATCH",
      "Aggregate constraint outcome does not match individual results.",
    );
  }
}


/**
 * Utilities.
 */
function selectConstraintIds(
  results:
    readonly ReasoningConstraintResult[],

  outcome:
    ReasoningConstraintOutcome,
): readonly ReasoningConstraintId[] {
  return frozenStrings(
    results
      .filter(
        result =>
          result.outcome === outcome,
      )
      .map(
        result =>
          result.constraintId,
      ),
  );
}


function valuesEqual(
  first:
    ReasoningValue
    | undefined,

  second:
    ReasoningValue
    | undefined,
): boolean {
  if (
    first === undefined
    || second === undefined
  ) {
    return first === second;
  }

  return JSON.stringify(
    canonicalizeValue(
      first,
    ),
  ) === JSON.stringify(
    canonicalizeValue(
      second,
    ),
  );
}


/**
 * Canonicalize object-key order for structural equality.
 */
function canonicalizeValue(
  value:
    ReasoningValue,
): ReasoningValue {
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
      canonicalizeValue,
    );
  }

    const record = value as {
      readonly [key: string]: ReasoningValue;
    };

  return Object.fromEntries(
    Object.keys(record)
      .sort()
      .map(key => {
        const entry = record[key];

        if (entry === undefined) {
          throw new TypeError(
            `Missing reasoning value for key: ${key}`,
          );
        }

        return [
          key,
          canonicalizeValue(entry),
        ];
      }),
  );
}

function cloneReasoningValue(
  value:
    ReasoningValue,
): ReasoningValue {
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
        cloneReasoningValue,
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
          cloneReasoningValue(
            item,
          ),
        ],
      ),
    ),
  );
}


/**
 * Constraint failure vocabulary.
 *
 * Satisfied, violated, unresolved, and not-applicable are ordinary
 * evaluation outcomes rather than exceptions.
 */
export type ConstraintErrorCode =
  | "INVALID_CONSTRAINT_EVALUATOR_OPTIONS"
  | "INVALID_CUSTOM_CONSTRAINT_EVALUATORS"
  | "INVALID_CUSTOM_CONSTRAINT_EVALUATOR"
  | "INVALID_CUSTOM_CONSTRAINT_RESULT"
  | "UNRESOLVED_CUSTOM_CONSTRAINT_WITHOUT_STRUCTURE"
  | "INVALID_REASONING_CONSTRAINTS"
  | "INVALID_REASONING_CONSTRAINT"
  | "INVALID_REASONING_CONSTRAINT_STATUS"
  | "INVALID_REASONING_CONSTRAINT_STRENGTH"
  | "INVALID_REASONING_CONSTRAINT_SEVERITY"
  | "INVALID_REASONING_CONSTRAINT_OPERATOR"
  | "INVALID_REASONING_CONSTRAINT_VALUE"
  | "CONSTRAINT_EXPECTED_VALUE_REQUIRED"
  | "CONSTRAINT_EXPECTED_VALUE_NOT_ALLOWED"
  | "CUSTOM_CONSTRAINT_WITHOUT_OPERATOR"
  | "NONCUSTOM_CONSTRAINT_WITH_CUSTOM_OPERATOR"
  | "UNKNOWN_CONSTRAINT_SEVERITY_WITHOUT_UNKNOWN"
  | "CONSTRAINT_REFERENCES_UNKNOWN_ASSUMPTION"
  | "INVALID_CONSTRAINT_EVALUATION"
  | "INVALID_CONSTRAINT_EVALUATION_TYPE"
  | "INVALID_CONSTRAINT_EVALUATION_OUTCOME"
  | "INVALID_REASONING_CONSTRAINT_RESULTS"
  | "INVALID_REASONING_CONSTRAINT_RESULT"
  | "INVALID_REASONING_CONSTRAINT_OUTCOME"
  | "INVALID_CONSTRAINT_OBSERVED_STATE"
  | "UNRESOLVED_CONSTRAINT_WITHOUT_STRUCTURE"
  | "INVALID_CONSTRAINT_RESULT_PARTITION"
  | "CONSTRAINT_EVALUATION_OUTCOME_MISMATCH"
  | "INVALID_CONSTRAINT_ATTRIBUTION"
  | "INVALID_CONSTRAINT_TIMESTAMP"
  | "INVALID_CONSTRAINT_FIELD"
  | "DUPLICATE_CONSTRAINT_VALUE";


export interface ConstraintErrorOptions {
  readonly code:
    ConstraintErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical structural constraint failure.
 */
export class ConstraintError
  extends Error {

  readonly code:
    ConstraintErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      ConstraintErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "ConstraintError";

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


function constraintError(
  code:
    ConstraintErrorCode,

  message:
    string,

  path?:
    string,
): ConstraintError {
  return new ConstraintError({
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
 * Shared validation helpers.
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
    throw constraintError(
      "INVALID_CONSTRAINT_ATTRIBUTION",
      "Constraint attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "constraintAttribution.observerContextId",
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
        "constraintAttribution",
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


function createRuntime(
  input:
    Partial<
      ConstraintEvaluatorRuntime
    >
    | undefined,
): ConstraintEvaluatorRuntime {
  const runtime:
    ConstraintEvaluatorRuntime = {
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
    "constraintEvaluator.runtime.now",
  );

  validateRequiredString(
    runtime.createId(
      "constraint_evaluation",
    ),
    "constraintEvaluator.runtime.createId",
  );

  return Object.freeze(
    runtime,
  );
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
    throw constraintError(
      "INVALID_CONSTRAINT_FIELD",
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
    throw constraintError(
      "INVALID_CONSTRAINT_FIELD",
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
    throw constraintError(
      "INVALID_CONSTRAINT_FIELD",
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
    throw constraintError(
      "INVALID_CONSTRAINT_TIMESTAMP",
      `${path} is not a valid timestamp.`,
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
      throw constraintError(
        "DUPLICATE_CONSTRAINT_VALUE",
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


function isReasoningValue(
  value:
    unknown,
): value is ReasoningValue {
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
      isReasoningValue,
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
    isReasoningValue,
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
