/**
 * NIMMS / Reasoning
 * Canonical proposition comparison.
 *
 * A ComparisonAnalyzer evaluates explicit relationships between two
 * reasoning propositions and records the observed relationship without
 * selecting a preferred proposition or changing either side.
 *
 * It preserves:
 *
 *   - stable comparison identity;
 *   - explicit left and right proposition references;
 *   - typed comparison operators;
 *   - proposition state and value snapshots;
 *   - derivation lineage for both sides;
 *   - evidence and assumption lineage;
 *   - unknowns and conflicts;
 *   - explicit comparison outcomes;
 *   - attribution and comparison time.
 *
 * It does NOT:
 *
 *   - parse natural language into comparison rules;
 *   - infer that different statements are comparable;
 *   - rank evidence quality;
 *   - rank source trustworthiness;
 *   - select a winner;
 *   - establish factual truth;
 *   - treat difference as contradiction;
 *   - resolve contradictions;
 *   - mutate propositions;
 *   - optimize alternatives;
 *   - plan actions;
 *   - execute actions;
 *   - invoke an LLM;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   comparison made       != preference established
 *   equal value           != equal meaning
 *   unequal value         != contradiction
 *   greater value         != better option
 *   supported             != true
 *   more evidence         != better evidence
 *   higher confidence     != calibrated probability
 *   similarity            != equivalence
 *   difference            != conflict
 *   incomparable          != invalid
 *   unresolved            != equal
 */

import type {
  ReasoningAttribution,
  ReasoningConfidenceLevel,
  ReasoningProposition,
  ReasoningPropositionId,
  ReasoningResult,
  ReasoningStepId,
  ReasoningValue,
} from "./reasoner";

import {
  assertReasoningResult,
  getReasoningDerivation,
  getReasoningProposition,
  isReasoningConfidenceLevel,
} from "./reasoner";


/**
 * Structural discriminator.
 */
export const COMPARISON_ANALYSIS_TYPE =
  "nimms-comparison-analysis" as const;


/**
 * Stable identities.
 */
export type ReasoningComparisonId =
  string;


export type ComparisonAnalysisId =
  string;


/**
 * Comparison lifecycle.
 */
export const REASONING_COMPARISON_STATUSES =
  Object.freeze([
    "active",
    "inactive",
    "retired",
    "historical",
  ] as const);


export type ReasoningComparisonStatus =
  typeof REASONING_COMPARISON_STATUSES[number];


/**
 * Comparison kinds.
 *
 * Kinds describe the subject of comparison. They do not determine which
 * proposition should be preferred.
 */
export const REASONING_COMPARISON_KINDS =
  Object.freeze([
    "value",
    "state",
    "confidence",
    "evidence-count",
    "assumption-count",
    "derivation-length",
    "structure",
    "custom",
    "unknown",
  ] as const);


export type ReasoningComparisonKind =
  typeof REASONING_COMPARISON_KINDS[number];


/**
 * Comparison operators.
 */
export const REASONING_COMPARISON_OPERATORS =
  Object.freeze([
    "equal",
    "not-equal",
    "greater-than",
    "greater-than-or-equal",
    "less-than",
    "less-than-or-equal",
    "includes",
    "excluded-by",
    "same-state",
    "same-confidence",
    "custom",
  ] as const);


export type ReasoningComparisonOperator =
  typeof REASONING_COMPARISON_OPERATORS[number];


/**
 * Result relationship.
 *
 * These values report the observed relationship. They do not express
 * desirability.
 */
export const REASONING_COMPARISON_RELATIONSHIPS =
  Object.freeze([
    "equal",
    "different",
    "left-greater",
    "right-greater",
    "left-includes-right",
    "right-includes-left",
    "incomparable",
    "unknown",
  ] as const);


export type ReasoningComparisonRelationship =
  typeof REASONING_COMPARISON_RELATIONSHIPS[number];


/**
 * Individual comparison outcomes.
 */
export const REASONING_COMPARISON_OUTCOMES =
  Object.freeze([
    "matched",
    "not-matched",
    "unresolved",
    "not-applicable",
  ] as const);


export type ReasoningComparisonOutcome =
  typeof REASONING_COMPARISON_OUTCOMES[number];


/**
 * Aggregate outcomes.
 */
export const COMPARISON_ANALYSIS_OUTCOMES =
  Object.freeze([
    "completed",
    "mixed",
    "unresolved",
    "not-applicable",
  ] as const);


export type ComparisonAnalysisOutcome =
  typeof COMPARISON_ANALYSIS_OUTCOMES[number];


/**
 * One explicit proposition comparison.
 */
export interface ReasoningComparison {
  readonly id:
    ReasoningComparisonId;

  readonly status:
    ReasoningComparisonStatus;

  readonly kind:
    ReasoningComparisonKind;

  readonly operator:
    ReasoningComparisonOperator;

  /**
   * Required when kind or operator is custom.
   */
  readonly customOperator?:
    string;

  readonly leftPropositionId:
    ReasoningPropositionId;

  readonly rightPropositionId:
    ReasoningPropositionId;

  readonly name:
    string;

  readonly description:
    string;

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
 * Custom comparison evaluator.
 *
 * Custom semantics remain explicit and injected. The canonical analyzer
 * does not interpret custom operator names.
 */
export interface CustomComparisonEvaluator {
  readonly name:
    string;

  compare(
    input:
      {
        readonly comparison:
          ReasoningComparison;

        readonly left:
          ReasoningProposition;

        readonly right:
          ReasoningProposition;

        readonly leftDerivationStepIds:
          readonly ReasoningStepId[];

        readonly rightDerivationStepIds:
          readonly ReasoningStepId[];
      },
  ):
    | {
        readonly outcome:
          "matched"
          | "not-matched"
          | "unresolved";

        readonly relationship:
          ReasoningComparisonRelationship;

        readonly reason:
          string;

        readonly unknowns?:
          readonly string[];

        readonly conflicts?:
          readonly string[];
      };
}


/**
 * One comparison result.
 */
export interface ReasoningComparisonResult {
  readonly comparisonId:
    ReasoningComparisonId;

  readonly kind:
    ReasoningComparisonKind;

  readonly operator:
    ReasoningComparisonOperator;

  readonly outcome:
    ReasoningComparisonOutcome;

  readonly relationship:
    ReasoningComparisonRelationship;

  readonly leftPropositionId:
    ReasoningPropositionId;

  readonly rightPropositionId:
    ReasoningPropositionId;

  readonly reason:
    string;

  readonly leftState:
    ReasoningProposition["state"];

  readonly rightState:
    ReasoningProposition["state"];

  readonly leftConfidence?:
    ReasoningConfidenceLevel;

  readonly rightConfidence?:
    ReasoningConfidenceLevel;

  readonly leftValue?:
    ReasoningValue;

  readonly rightValue?:
    ReasoningValue;

  readonly leftStepIds:
    readonly ReasoningStepId[];

  readonly rightStepIds:
    readonly ReasoningStepId[];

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
 * Canonical immutable comparison analysis.
 */
export interface ComparisonAnalysis {
  readonly id:
    ComparisonAnalysisId;

  readonly type:
    typeof COMPARISON_ANALYSIS_TYPE;

  readonly reasoningResultId:
    string;

  readonly outcome:
    ComparisonAnalysisOutcome;

  readonly results:
    readonly ReasoningComparisonResult[];

  readonly matchedComparisonIds:
    readonly ReasoningComparisonId[];

  readonly notMatchedComparisonIds:
    readonly ReasoningComparisonId[];

  readonly unresolvedComparisonIds:
    readonly ReasoningComparisonId[];

  readonly notApplicableComparisonIds:
    readonly ReasoningComparisonId[];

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

  readonly comparedAt:
    string;
}


/**
 * Injectable runtime.
 */
export interface ComparisonAnalyzerRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Analyzer construction options.
 */
export interface CreateComparisonAnalyzerOptions {
  readonly attribution:
    ReasoningAttribution;

  readonly customEvaluators?:
    readonly CustomComparisonEvaluator[];

  readonly runtime?:
    Partial<
      ComparisonAnalyzerRuntime
    >;
}


/**
 * Public comparison boundary.
 */
export interface ComparisonAnalyzer {
  analyze(
    reasoning:
      ReasoningResult,

    comparisons:
      readonly ReasoningComparison[],
  ): ComparisonAnalysis;
}


/**
 * Create one canonical comparison analyzer.
 */
export function createComparisonAnalyzer(
  options:
    CreateComparisonAnalyzerOptions,
): ComparisonAnalyzer {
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
      CustomComparisonEvaluator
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
    analyze(
      reasoning:
        ReasoningResult,

      comparisons:
        readonly ReasoningComparison[],
    ): ComparisonAnalysis {
      assertReasoningResult(
        reasoning,
      );

      validateComparisons(
        comparisons,
      );

      const comparedAt =
        runtime.now();

      validateTimestamp(
        comparedAt,
        "comparisonAnalysis.comparedAt",
      );

      const results =
        Object.freeze(
          comparisons.map(
            comparison =>
              comparison.status === "active"
                ? evaluateComparison(
                    reasoning,
                    comparison,
                    customEvaluators,
                  )
                : createInactiveResult(
                    reasoning,
                    comparison,
                  ),
          ),
        );

      const analysis:
        ComparisonAnalysis = {
          id:
            runtime.createId(
              "comparison_analysis",
            ),

          type:
            COMPARISON_ANALYSIS_TYPE,

          reasoningResultId:
            reasoning.id,

          outcome:
            determineAnalysisOutcome(
              results,
            ),

          results,

          matchedComparisonIds:
            selectComparisonIds(
              results,
              "matched",
            ),

          notMatchedComparisonIds:
            selectComparisonIds(
              results,
              "not-matched",
            ),

          unresolvedComparisonIds:
            selectComparisonIds(
              results,
              "unresolved",
            ),

          notApplicableComparisonIds:
            selectComparisonIds(
              results,
              "not-applicable",
            ),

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

          comparedAt,
        };

      assertComparisonAnalysis(
        analysis,
      );

      return deepFreeze(
        analysis,
      );
    },
  });
}


/**
 * Evaluate one standalone comparison.
 */
export function compareReasoningPropositions(
  reasoning:
    ReasoningResult,

  comparison:
    ReasoningComparison,

  customEvaluators:
    readonly CustomComparisonEvaluator[] = [],
): ReasoningComparisonResult {
  assertReasoningResult(
    reasoning,
  );

  validateComparisons([
    comparison,
  ]);

  const evaluators =
    new Map(
      customEvaluators.map(
        evaluator => [
          evaluator.name,
          evaluator,
        ],
      ),
    );

  return comparison.status === "active"
    ? evaluateComparison(
        reasoning,
        comparison,
        evaluators,
      )
    : createInactiveResult(
        reasoning,
        comparison,
      );
}


/**
 * Evaluate one active comparison.
 */
function evaluateComparison(
  reasoning:
    ReasoningResult,

  comparison:
    ReasoningComparison,

  customEvaluators:
    ReadonlyMap<
      string,
      CustomComparisonEvaluator
    >,
): ReasoningComparisonResult {
  const left =
    getReasoningProposition(
      reasoning,
      comparison.leftPropositionId,
    );

  const right =
    getReasoningProposition(
      reasoning,
      comparison.rightPropositionId,
    );

  if (
    left === undefined
    || right === undefined
  ) {
    return createMissingResult(
      reasoning,
      comparison,
      left,
      right,
    );
  }

  if (
    left.state === "unknown"
    || right.state === "unknown"
  ) {
    return createResult(
      reasoning,
      comparison,
      left,
      right,
      "unresolved",
      "unknown",
      "comparison-proposition-unknown",
      [
        ...left.unknowns,
        ...right.unknowns,
      ],
    );
  }

  if (
    left.state === "contradicted"
    || right.state === "contradicted"
  ) {
    return createResult(
      reasoning,
      comparison,
      left,
      right,
      "unresolved",
      "unknown",
      "comparison-proposition-contradicted",
      [
        ...left.unknowns,
        ...right.unknowns,
      ],
      [
        ...left.conflicts,
        ...right.conflicts,
      ],
    );
  }

  switch (
    comparison.operator
  ) {
    case "equal":
      return compareEquality(
        reasoning,
        comparison,
        left,
        right,
        true,
      );

    case "not-equal":
      return compareEquality(
        reasoning,
        comparison,
        left,
        right,
        false,
      );

    case "greater-than":
      return compareNumbers(
        reasoning,
        comparison,
        left,
        right,
        (
          leftValue,
          rightValue,
        ) =>
          leftValue > rightValue,
        "left-greater",
        "left-not-greater",
      );

    case "greater-than-or-equal":
      return compareNumbers(
        reasoning,
        comparison,
        left,
        right,
        (
          leftValue,
          rightValue,
        ) =>
          leftValue >= rightValue,
        "left-at-least-right",
        "left-below-right",
      );

    case "less-than":
      return compareNumbers(
        reasoning,
        comparison,
        left,
        right,
        (
          leftValue,
          rightValue,
        ) =>
          leftValue < rightValue,
        "left-less",
        "left-not-less",
      );

    case "less-than-or-equal":
      return compareNumbers(
        reasoning,
        comparison,
        left,
        right,
        (
          leftValue,
          rightValue,
        ) =>
          leftValue <= rightValue,
        "left-at-most-right",
        "left-above-right",
      );

    case "includes":
      return compareInclusion(
        reasoning,
        comparison,
        left,
        right,
        true,
      );

    case "excluded-by":
      return compareInclusion(
        reasoning,
        comparison,
        left,
        right,
        false,
      );

    case "same-state": {
      const matched =
        left.state === right.state;

      return createResult(
        reasoning,
        comparison,
        left,
        right,
        matched
          ? "matched"
          : "not-matched",
        matched
          ? "equal"
          : "different",
        matched
          ? "proposition-states-equal"
          : "proposition-states-different",
      );
    }

    case "same-confidence": {
      if (
        left.confidence === undefined
        || right.confidence === undefined
      ) {
        return createResult(
          reasoning,
          comparison,
          left,
          right,
          "unresolved",
          "unknown",
          "comparison-confidence-missing",
          [
            "Both propositions require explicit confidence for comparison.",
          ],
        );
      }

      const matched =
        left.confidence
        === right.confidence;

      return createResult(
        reasoning,
        comparison,
        left,
        right,
        matched
          ? "matched"
          : "not-matched",
        matched
          ? "equal"
          : "different",
        matched
          ? "proposition-confidence-equal"
          : "proposition-confidence-different",
      );
    }

    case "custom": {
      const evaluator =
        comparison.customOperator
        !== undefined
          ? customEvaluators.get(
              comparison.customOperator,
            )
          : undefined;

      if (
        evaluator === undefined
      ) {
        return createResult(
          reasoning,
          comparison,
          left,
          right,
          "unresolved",
          "unknown",
          "custom-comparison-evaluator-missing",
          [
            `Custom evaluator ${comparison.customOperator ?? "unknown"} is unavailable.`,
          ],
        );
      }

      const leftStepIds =
        getStepIds(
          reasoning,
          left.id,
        );

      const rightStepIds =
        getStepIds(
          reasoning,
          right.id,
        );

      const result =
        evaluator.compare({
          comparison,
          left,
          right,
          leftDerivationStepIds:
            leftStepIds,
          rightDerivationStepIds:
            rightStepIds,
        });

      validateCustomResult(
        result,
      );

      return createResult(
        reasoning,
        comparison,
        left,
        right,
        result.outcome,
        result.relationship,
        result.reason,
        result.unknowns
          ?? [],
        result.conflicts
          ?? [],
      );
    }
  }
}


/**
 * Compare portable values for equality.
 */
function compareEquality(
  reasoning:
    ReasoningResult,

  comparison:
    ReasoningComparison,

  left:
    ReasoningProposition,

  right:
    ReasoningProposition,

  expectEqual:
    boolean,
): ReasoningComparisonResult {
  if (
    left.value === undefined
    || right.value === undefined
  ) {
    return createResult(
      reasoning,
      comparison,
      left,
      right,
      "unresolved",
      "unknown",
      "comparison-values-missing",
      [
        "Both propositions require explicit values for equality comparison.",
      ],
    );
  }

  const equal =
    valuesEqual(
      left.value,
      right.value,
    );

  const matched =
    expectEqual
      ? equal
      : !equal;

  return createResult(
    reasoning,
    comparison,
    left,
    right,
    matched
      ? "matched"
      : "not-matched",
    equal
      ? "equal"
      : "different",
    expectEqual
      ? (
          equal
            ? "proposition-values-equal"
            : "proposition-values-different"
        )
      : (
          equal
            ? "proposition-values-equal"
            : "proposition-values-not-equal"
        ),
  );
}


/**
 * Compare numeric proposition values.
 */
function compareNumbers(
  reasoning:
    ReasoningResult,

  comparison:
    ReasoningComparison,

  left:
    ReasoningProposition,

  right:
    ReasoningProposition,

  predicate:
    (
      leftValue:
        number,

      rightValue:
        number,
    ) => boolean,

  matchedReason:
    string,

  unmatchedReason:
    string,
): ReasoningComparisonResult {
  if (
    typeof left.value !== "number"
    || typeof right.value !== "number"
  ) {
    return createResult(
      reasoning,
      comparison,
      left,
      right,
      "unresolved",
      "incomparable",
      "numeric-comparison-type-mismatch",
      [
        "Numeric comparison requires numeric values on both propositions.",
      ],
    );
  }

  const matched =
    predicate(
      left.value,
      right.value,
    );

  const relationship:
    ReasoningComparisonRelationship =
    left.value === right.value
      ? "equal"
      : left.value > right.value
        ? "left-greater"
        : "right-greater";

  return createResult(
    reasoning,
    comparison,
    left,
    right,
    matched
      ? "matched"
      : "not-matched",
    relationship,
    matched
      ? matchedReason
      : unmatchedReason,
  );
}


/**
 * Compare string or array inclusion.
 */
function compareInclusion(
  reasoning:
    ReasoningResult,

  comparison:
    ReasoningComparison,

  left:
    ReasoningProposition,

  right:
    ReasoningProposition,

  expectInclusion:
    boolean,
): ReasoningComparisonResult {
  if (
    left.value === undefined
    || right.value === undefined
  ) {
    return createResult(
      reasoning,
      comparison,
      left,
      right,
      "unresolved",
      "unknown",
      "inclusion-comparison-value-missing",
      [
        "Inclusion comparison requires values on both propositions.",
      ],
    );
  }

  let includes:
    boolean
    | undefined;

  if (
    typeof left.value === "string"
    && typeof right.value === "string"
  ) {
    includes =
      left.value.includes(
        right.value,
      );
  } else if (
    Array.isArray(
      left.value,
    )
  ) {
    includes =
      left.value.some(
        item =>
          valuesEqual(
            item,
            right.value as ReasoningValue,
          ),
      );
  }

  if (
    includes === undefined
  ) {
    return createResult(
      reasoning,
      comparison,
      left,
      right,
      "unresolved",
      "incomparable",
      "inclusion-comparison-type-mismatch",
      [
        "Inclusion comparison requires a string or array on the left.",
      ],
    );
  }

  const matched =
    expectInclusion
      ? includes
      : !includes;

  return createResult(
    reasoning,
    comparison,
    left,
    right,
    matched
      ? "matched"
      : "not-matched",
    includes
      ? "left-includes-right"
      : "different",
    expectInclusion
      ? (
          includes
            ? "left-includes-right"
            : "left-does-not-include-right"
        )
      : (
          includes
            ? "left-includes-excluded-right"
            : "left-excludes-right"
        ),
  );
}


/**
 * Create one immutable result.
 */
function createResult(
  reasoning:
    ReasoningResult,

  comparison:
    ReasoningComparison,

  left:
    ReasoningProposition,

  right:
    ReasoningProposition,

  outcome:
    ReasoningComparisonOutcome,

  relationship:
    ReasoningComparisonRelationship,

  reason:
    string,

  additionalUnknowns:
    readonly string[] = [],

  additionalConflicts:
    readonly string[] = [],
): ReasoningComparisonResult {
  return deepFreeze({
    comparisonId:
      comparison.id,

    kind:
      comparison.kind,

    operator:
      comparison.operator,

    outcome,

    relationship,

    leftPropositionId:
      left.id,

    rightPropositionId:
      right.id,

    reason,

    leftState:
      left.state,

    rightState:
      right.state,

    ...(left.confidence !== undefined
      ? {
          leftConfidence:
            left.confidence,
        }
      : {}),

    ...(right.confidence !== undefined
      ? {
          rightConfidence:
            right.confidence,
        }
      : {}),

    ...(left.value !== undefined
      ? {
          leftValue:
            cloneReasoningValue(
              left.value,
            ),
        }
      : {}),

    ...(right.value !== undefined
      ? {
          rightValue:
            cloneReasoningValue(
              right.value,
            ),
        }
      : {}),

    leftStepIds:
      getStepIds(
        reasoning,
        left.id,
      ),

    rightStepIds:
      getStepIds(
        reasoning,
        right.id,
      ),

    evidenceIds:
      uniqueStrings([
        ...comparison.evidenceIds,
        ...left.evidenceIds,
        ...right.evidenceIds,
      ]),

    assumptionIds:
      uniqueStrings([
        ...comparison.assumptionIds,
        ...left.assumptionIds,
        ...right.assumptionIds,

        ...(left.role === "assumption"
          ? [
              left.id,
            ]
          : []),

        ...(right.role === "assumption"
          ? [
              right.id,
            ]
          : []),
      ]),

    unknowns:
      uniqueStrings([
        ...comparison.unknowns,
        ...left.unknowns,
        ...right.unknowns,
        ...additionalUnknowns,
      ]),

    conflicts:
      uniqueStrings([
        ...comparison.conflicts,
        ...left.conflicts,
        ...right.conflicts,
        ...additionalConflicts,
      ]),
  });
}


/**
 * Missing propositions produce unresolved comparison structure.
 */
function createMissingResult(
  reasoning:
    ReasoningResult,

  comparison:
    ReasoningComparison,

  left:
    ReasoningProposition
    | undefined,

  right:
    ReasoningProposition
    | undefined,
): ReasoningComparisonResult {
  const leftValue =
    left
    ?? createUnavailableProposition(
      comparison.leftPropositionId,
    );

  const rightValue =
    right
    ?? createUnavailableProposition(
      comparison.rightPropositionId,
    );

  return createResult(
    reasoning,
    comparison,
    leftValue,
    rightValue,
    "unresolved",
    "unknown",
    "comparison-proposition-missing",
    [
      ...(left === undefined
        ? [
            `Proposition ${comparison.leftPropositionId} is missing.`,
          ]
        : []),

      ...(right === undefined
        ? [
            `Proposition ${comparison.rightPropositionId} is missing.`,
          ]
        : []),
    ],
  );
}


/**
 * Inactive comparisons remain inspectable as not applicable.
 */
function createInactiveResult(
  reasoning:
    ReasoningResult,

  comparison:
    ReasoningComparison,
): ReasoningComparisonResult {
  const left =
    getReasoningProposition(
      reasoning,
      comparison.leftPropositionId,
    )
    ?? createUnavailableProposition(
      comparison.leftPropositionId,
    );

  const right =
    getReasoningProposition(
      reasoning,
      comparison.rightPropositionId,
    )
    ?? createUnavailableProposition(
      comparison.rightPropositionId,
    );

  return createResult(
    reasoning,
    comparison,
    left,
    right,
    "not-applicable",
    "unknown",
    "comparison-not-active",
  );
}


/**
 * Create an explicit unavailable proposition placeholder.
 */
function createUnavailableProposition(
  id:
    ReasoningPropositionId,
): ReasoningProposition {
  return Object.freeze({
    id,

    role:
      "premise",

    statement:
      "Unavailable proposition",

    state:
      "unknown",

    evidenceIds:
      Object.freeze([]),

    assumptionIds:
      Object.freeze([]),

    unknowns:
      Object.freeze([
        "Referenced proposition is unavailable.",
      ]),

    conflicts:
      Object.freeze([]),
  });
}


/**
 * Validate aggregate analysis.
 */
export function assertComparisonAnalysis(
  value:
    unknown,
): asserts value is ComparisonAnalysis {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw comparisonError(
      "INVALID_COMPARISON_ANALYSIS",
      "Comparison analysis must be an ordinary object.",
    );
  }

  if (
    value.type
    !== COMPARISON_ANALYSIS_TYPE
  ) {
    throw comparisonError(
      "INVALID_COMPARISON_ANALYSIS_TYPE",
      "Comparison analysis has an invalid type discriminator.",
      "comparisonAnalysis.type",
    );
  }

  validateRequiredString(
    value.id,
    "comparisonAnalysis.id",
  );

  validateRequiredString(
    value.reasoningResultId,
    "comparisonAnalysis.reasoningResultId",
  );

  if (
    !isComparisonAnalysisOutcome(
      value.outcome,
    )
  ) {
    throw comparisonError(
      "INVALID_COMPARISON_ANALYSIS_OUTCOME",
      "Comparison analysis has an unsupported outcome.",
    );
  }

  validateResults(
    value.results,
  );

  validateStringCollection(
    value.matchedComparisonIds,
    "comparisonAnalysis.matchedComparisonIds",
  );

  validateStringCollection(
    value.notMatchedComparisonIds,
    "comparisonAnalysis.notMatchedComparisonIds",
  );

  validateStringCollection(
    value.unresolvedComparisonIds,
    "comparisonAnalysis.unresolvedComparisonIds",
  );

  validateStringCollection(
    value.notApplicableComparisonIds,
    "comparisonAnalysis.notApplicableComparisonIds",
  );

  validateStringCollection(
    value.evidenceIds,
    "comparisonAnalysis.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "comparisonAnalysis.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "comparisonAnalysis.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "comparisonAnalysis.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.comparedAt,
    "comparisonAnalysis.comparedAt",
  );

  validateAnalysisSemantics(
    value as unknown as
      ComparisonAnalysis,
  );
}


/**
 * Non-throwing analysis guard.
 */
export function isComparisonAnalysis(
  value:
    unknown,
): value is ComparisonAnalysis {
  try {
    assertComparisonAnalysis(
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
export function isReasoningComparisonStatus(
  value:
    unknown,
): value is ReasoningComparisonStatus {
  return includesString(
    REASONING_COMPARISON_STATUSES,
    value,
  );
}


export function isReasoningComparisonKind(
  value:
    unknown,
): value is ReasoningComparisonKind {
  return includesString(
    REASONING_COMPARISON_KINDS,
    value,
  );
}


export function isReasoningComparisonOperator(
  value:
    unknown,
): value is ReasoningComparisonOperator {
  return includesString(
    REASONING_COMPARISON_OPERATORS,
    value,
  );
}


export function isReasoningComparisonRelationship(
  value:
    unknown,
): value is ReasoningComparisonRelationship {
  return includesString(
    REASONING_COMPARISON_RELATIONSHIPS,
    value,
  );
}


export function isReasoningComparisonOutcome(
  value:
    unknown,
): value is ReasoningComparisonOutcome {
  return includesString(
    REASONING_COMPARISON_OUTCOMES,
    value,
  );
}


export function isComparisonAnalysisOutcome(
  value:
    unknown,
): value is ComparisonAnalysisOutcome {
  return includesString(
    COMPARISON_ANALYSIS_OUTCOMES,
    value,
  );
}


/**
 * Analysis helpers.
 */
export function hasUnresolvedComparison(
  analysis:
    ComparisonAnalysis,
): boolean {
  assertComparisonAnalysis(
    analysis,
  );

  return (
    analysis.outcome === "unresolved"
    || analysis.unresolvedComparisonIds
      .length > 0
    || analysis.unknowns.length > 0
    || analysis.conflicts.length > 0
  );
}


export function getComparisonResult(
  analysis:
    ComparisonAnalysis,

  comparisonId:
    ReasoningComparisonId,
): ReasoningComparisonResult
  | undefined {
  assertComparisonAnalysis(
    analysis,
  );

  validateRequiredString(
    comparisonId,
    "comparisonId",
  );

  return analysis.results.find(
    result =>
      result.comparisonId
      === comparisonId,
  );
}


/**
 * Return all comparisons involving one proposition.
 */
export function getPropositionComparisons(
  analysis:
    ComparisonAnalysis,

  propositionId:
    ReasoningPropositionId,
): readonly ReasoningComparisonResult[] {
  assertComparisonAnalysis(
    analysis,
  );

  validateRequiredString(
    propositionId,
    "propositionId",
  );

  return Object.freeze(
    analysis.results.filter(
      result =>
        result.leftPropositionId
          === propositionId
        || result.rightPropositionId
          === propositionId,
    ),
  );
}


/**
 * Determine aggregate outcome.
 */
function determineAnalysisOutcome(
  results:
    readonly ReasoningComparisonResult[],
): ComparisonAnalysisOutcome {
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

  const activeOutcomes =
    new Set(
      results
        .filter(
          result =>
            result.outcome
            !== "not-applicable",
        )
        .map(
          result =>
            result.outcome,
        ),
    );

  return activeOutcomes.size > 1
    ? "mixed"
    : "completed";
}


/**
 * Validate construction options.
 */
function validateOptions(
  options:
    CreateComparisonAnalyzerOptions,
): void {
  if (
    !isOrdinaryRecord(
      options,
    )
  ) {
    throw comparisonError(
      "INVALID_COMPARISON_ANALYZER_OPTIONS",
      "Comparison analyzer options must be an ordinary object.",
    );
  }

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
}


/**
 * Validate comparisons.
 */
function validateComparisons(
  value:
    unknown,
): asserts value is readonly ReasoningComparison[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw comparisonError(
      "INVALID_REASONING_COMPARISONS",
      "Reasoning comparisons must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const comparison
    of value
  ) {
    if (
      !isOrdinaryRecord(
        comparison,
      )
    ) {
      throw comparisonError(
        "INVALID_REASONING_COMPARISON",
        "Reasoning comparison must be an ordinary object.",
      );
    }

    validateRequiredString(
      comparison.id,
      "reasoningComparison.id",
    );

    if (
      !isReasoningComparisonStatus(
        comparison.status,
      )
    ) {
      throw comparisonError(
        "INVALID_REASONING_COMPARISON_STATUS",
        "Reasoning comparison has an unsupported status.",
      );
    }

    if (
      !isReasoningComparisonKind(
        comparison.kind,
      )
    ) {
      throw comparisonError(
        "INVALID_REASONING_COMPARISON_KIND",
        "Reasoning comparison has an unsupported kind.",
      );
    }

    if (
      !isReasoningComparisonOperator(
        comparison.operator,
      )
    ) {
      throw comparisonError(
        "INVALID_REASONING_COMPARISON_OPERATOR",
        "Reasoning comparison has an unsupported operator.",
      );
    }

    if (
      comparison.customOperator
      !== undefined
    ) {
      validateStructuralName(
        comparison.customOperator,
        "reasoningComparison.customOperator",
      );
    }

    validateRequiredString(
      comparison.leftPropositionId,
      "reasoningComparison.leftPropositionId",
    );

    validateRequiredString(
      comparison.rightPropositionId,
      "reasoningComparison.rightPropositionId",
    );

    validateRequiredString(
      comparison.name,
      "reasoningComparison.name",
    );

    validateRequiredString(
      comparison.description,
      "reasoningComparison.description",
    );

    validateRequiredString(
      comparison.rationale,
      "reasoningComparison.rationale",
    );

    validateStringCollection(
      comparison.evidenceIds,
      "reasoningComparison.evidenceIds",
    );

    validateStringCollection(
      comparison.assumptionIds,
      "reasoningComparison.assumptionIds",
    );

    validateStringCollection(
      comparison.unknowns,
      "reasoningComparison.unknowns",
    );

    validateStringCollection(
      comparison.conflicts,
      "reasoningComparison.conflicts",
    );

    validateComparisonSemantics(
      comparison as unknown as
        ReasoningComparison,
    );

    ids.push(
      comparison.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "reasoningComparisons",
  );
}


/**
 * Validate comparison semantics.
 */
function validateComparisonSemantics(
  comparison:
    ReasoningComparison,
): void {
  if (
    comparison.leftPropositionId
    === comparison.rightPropositionId
  ) {
    throw comparisonError(
      "SELF_COMPARISON",
      "Reasoning comparison requires two distinct proposition identities.",
    );
  }

  const custom =
    comparison.kind === "custom"
    || comparison.operator
      === "custom";

  if (
    custom
    && comparison.customOperator
      === undefined
  ) {
    throw comparisonError(
      "CUSTOM_COMPARISON_WITHOUT_OPERATOR",
      "Custom comparison requires a custom operator name.",
    );
  }

  if (
    !custom
    && comparison.customOperator
      !== undefined
  ) {
    throw comparisonError(
      "NONCUSTOM_COMPARISON_WITH_CUSTOM_OPERATOR",
      "Only custom comparisons may declare customOperator.",
    );
  }

  if (
    comparison.kind === "unknown"
    && comparison.unknowns.length
      === 0
  ) {
    throw comparisonError(
      "UNKNOWN_COMPARISON_WITHOUT_UNKNOWN",
      "Unknown comparison kind requires an explicit unknown.",
    );
  }
}


/**
 * Validate custom evaluators.
 */
function validateCustomEvaluators(
  value:
    unknown,
): asserts value is readonly CustomComparisonEvaluator[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw comparisonError(
      "INVALID_CUSTOM_COMPARISON_EVALUATORS",
      "Custom comparison evaluators must be an array.",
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
      || typeof evaluator.compare
        !== "function"
    ) {
      throw comparisonError(
        "INVALID_CUSTOM_COMPARISON_EVALUATOR",
        "Custom comparison evaluator is invalid.",
      );
    }

    validateStructuralName(
      evaluator.name,
      "customComparisonEvaluator.name",
    );

    names.push(
      evaluator.name,
    );
  }

  assertUniqueStrings(
    names,
    "customComparisonEvaluators",
  );
}


/**
 * Validate one custom result.
 */
function validateCustomResult(
  value:
    unknown,
): asserts value is {
  readonly outcome:
    "matched"
    | "not-matched"
    | "unresolved";

  readonly relationship:
    ReasoningComparisonRelationship;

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
      value.outcome !== "matched"
      && value.outcome !== "not-matched"
      && value.outcome !== "unresolved"
    )
    || !isReasoningComparisonRelationship(
      value.relationship,
    )
  ) {
    throw comparisonError(
      "INVALID_CUSTOM_COMPARISON_RESULT",
      "Custom comparison evaluator returned an invalid result.",
    );
  }

  validateRequiredString(
    value.reason,
    "customComparisonResult.reason",
  );

  if (
    value.unknowns !== undefined
  ) {
    validateStringCollection(
      value.unknowns,
      "customComparisonResult.unknowns",
    );
  }

  if (
    value.conflicts !== undefined
  ) {
    validateStringCollection(
      value.conflicts,
      "customComparisonResult.conflicts",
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
    throw comparisonError(
      "UNRESOLVED_CUSTOM_COMPARISON_WITHOUT_STRUCTURE",
      "Unresolved custom comparison requires an unknown or conflict.",
    );
  }
}


/**
 * Validate comparison results.
 */
function validateResults(
  value:
    unknown,
): asserts value is readonly ReasoningComparisonResult[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw comparisonError(
      "INVALID_COMPARISON_RESULTS",
      "Comparison results must be an array.",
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
      throw comparisonError(
        "INVALID_COMPARISON_RESULT",
        "Comparison result must be an ordinary object.",
      );
    }

    validateRequiredString(
      result.comparisonId,
      "comparisonResult.comparisonId",
    );

    if (
      !isReasoningComparisonKind(
        result.kind,
      )
      || !isReasoningComparisonOperator(
        result.operator,
      )
      || !isReasoningComparisonOutcome(
        result.outcome,
      )
      || !isReasoningComparisonRelationship(
        result.relationship,
      )
    ) {
      throw comparisonError(
        "INVALID_COMPARISON_RESULT",
        "Comparison result contains unsupported vocabulary.",
      );
    }

    validateRequiredString(
      result.leftPropositionId,
      "comparisonResult.leftPropositionId",
    );

    validateRequiredString(
      result.rightPropositionId,
      "comparisonResult.rightPropositionId",
    );

    validateRequiredString(
      result.reason,
      "comparisonResult.reason",
    );

    if (
      result.leftConfidence !== undefined
      && !isReasoningConfidenceLevel(
        result.leftConfidence,
      )
    ) {
      throw comparisonError(
        "INVALID_COMPARISON_CONFIDENCE",
        "Left comparison confidence is invalid.",
      );
    }

    if (
      result.rightConfidence !== undefined
      && !isReasoningConfidenceLevel(
        result.rightConfidence,
      )
    ) {
      throw comparisonError(
        "INVALID_COMPARISON_CONFIDENCE",
        "Right comparison confidence is invalid.",
      );
    }

    if (
      result.leftValue !== undefined
      && !isReasoningValue(
        result.leftValue,
      )
    ) {
      throw comparisonError(
        "INVALID_COMPARISON_VALUE",
        "Left comparison value is not portable.",
      );
    }

    if (
      result.rightValue !== undefined
      && !isReasoningValue(
        result.rightValue,
      )
    ) {
      throw comparisonError(
        "INVALID_COMPARISON_VALUE",
        "Right comparison value is not portable.",
      );
    }

    validateStringCollection(
      result.leftStepIds,
      "comparisonResult.leftStepIds",
    );

    validateStringCollection(
      result.rightStepIds,
      "comparisonResult.rightStepIds",
    );

    validateStringCollection(
      result.evidenceIds,
      "comparisonResult.evidenceIds",
    );

    validateStringCollection(
      result.assumptionIds,
      "comparisonResult.assumptionIds",
    );

    validateStringCollection(
      result.unknowns,
      "comparisonResult.unknowns",
    );

    validateStringCollection(
      result.conflicts,
      "comparisonResult.conflicts",
    );

    if (
      result.outcome === "unresolved"
      && result.unknowns.length === 0
      && result.conflicts.length === 0
    ) {
      throw comparisonError(
        "UNRESOLVED_COMPARISON_WITHOUT_STRUCTURE",
        "Unresolved comparison requires an unknown or conflict.",
      );
    }

    ids.push(
      result.comparisonId as string,
    );
  }

  assertUniqueStrings(
    ids,
    "comparisonAnalysis.results",
  );
}


/**
 * Validate aggregate semantics.
 */
function validateAnalysisSemantics(
  analysis:
    ComparisonAnalysis,
): void {
  const resultIds =
    new Set(
      analysis.results.map(
        result =>
          result.comparisonId,
      ),
    );

  const partitioned =
    [
      ...analysis.matchedComparisonIds,
      ...analysis.notMatchedComparisonIds,
      ...analysis.unresolvedComparisonIds,
      ...analysis.notApplicableComparisonIds,
    ];

  if (
    partitioned.length
    !== resultIds.size
    || new Set(
      partitioned,
    ).size !== partitioned.length
    || partitioned.some(
      id =>
        !resultIds.has(
          id,
        ),
    )
  ) {
    throw comparisonError(
      "INVALID_COMPARISON_RESULT_PARTITION",
      "Outcome collections must partition comparison results exactly once.",
    );
  }

  if (
    analysis.outcome
    !== determineAnalysisOutcome(
      analysis.results,
    )
  ) {
    throw comparisonError(
      "COMPARISON_ANALYSIS_OUTCOME_MISMATCH",
      "Aggregate comparison outcome does not match its results.",
    );
  }
}


/**
 * Select comparison IDs by outcome.
 */
function selectComparisonIds(
  results:
    readonly ReasoningComparisonResult[],

  outcome:
    ReasoningComparisonOutcome,
): readonly ReasoningComparisonId[] {
  return frozenStrings(
    results
      .filter(
        result =>
          result.outcome === outcome,
      )
      .map(
        result =>
          result.comparisonId,
      ),
  );
}


/**
 * Return derivation-step identities for one proposition.
 */
function getStepIds(
  reasoning:
    ReasoningResult,

  propositionId:
    ReasoningPropositionId,
): readonly ReasoningStepId[] {
  return frozenStrings(
    getReasoningDerivation(
      reasoning,
      propositionId,
    ).map(
      step =>
        step.id,
    ),
  );
}


/**
 * Structural value equality with canonical object-key ordering.
 */
function valuesEqual(
  left:
    ReasoningValue,

  right:
    ReasoningValue,
): boolean {
  return JSON.stringify(
    canonicalizeValue(
      left,
    ),
  ) === JSON.stringify(
    canonicalizeValue(
      right,
    ),
  );
}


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

const record: {
  readonly [key: string]: ReasoningValue;
} = value as {
  readonly [key: string]: ReasoningValue;
};

  return Object.fromEntries(
    Object.keys(
      value,
    )
      .sort()
      .map(
        key => {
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
  },
),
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
 * Comparison structural/runtime failure vocabulary.
 *
 * Matched, not-matched, unresolved, and not-applicable are ordinary
 * comparison outcomes rather than exceptions.
 */
export type ComparisonErrorCode =
  | "INVALID_COMPARISON_ANALYZER_OPTIONS"
  | "INVALID_REASONING_COMPARISONS"
  | "INVALID_REASONING_COMPARISON"
  | "INVALID_REASONING_COMPARISON_STATUS"
  | "INVALID_REASONING_COMPARISON_KIND"
  | "INVALID_REASONING_COMPARISON_OPERATOR"
  | "SELF_COMPARISON"
  | "CUSTOM_COMPARISON_WITHOUT_OPERATOR"
  | "NONCUSTOM_COMPARISON_WITH_CUSTOM_OPERATOR"
  | "UNKNOWN_COMPARISON_WITHOUT_UNKNOWN"
  | "INVALID_CUSTOM_COMPARISON_EVALUATORS"
  | "INVALID_CUSTOM_COMPARISON_EVALUATOR"
  | "INVALID_CUSTOM_COMPARISON_RESULT"
  | "UNRESOLVED_CUSTOM_COMPARISON_WITHOUT_STRUCTURE"
  | "INVALID_COMPARISON_ANALYSIS"
  | "INVALID_COMPARISON_ANALYSIS_TYPE"
  | "INVALID_COMPARISON_ANALYSIS_OUTCOME"
  | "INVALID_COMPARISON_RESULTS"
  | "INVALID_COMPARISON_RESULT"
  | "INVALID_COMPARISON_CONFIDENCE"
  | "INVALID_COMPARISON_VALUE"
  | "UNRESOLVED_COMPARISON_WITHOUT_STRUCTURE"
  | "INVALID_COMPARISON_RESULT_PARTITION"
  | "COMPARISON_ANALYSIS_OUTCOME_MISMATCH"
  | "INVALID_COMPARISON_ATTRIBUTION"
  | "INVALID_COMPARISON_TIMESTAMP"
  | "INVALID_COMPARISON_FIELD"
  | "DUPLICATE_COMPARISON_VALUE";


export interface ComparisonErrorOptions {
  readonly code:
    ComparisonErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical structural comparison failure.
 */
export class ComparisonError
  extends Error {

  readonly code:
    ComparisonErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      ComparisonErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "ComparisonError";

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


function comparisonError(
  code:
    ComparisonErrorCode,

  message:
    string,

  path?:
    string,
): ComparisonError {
  return new ComparisonError({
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
    throw comparisonError(
      "INVALID_COMPARISON_ATTRIBUTION",
      "Comparison attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "comparisonAttribution.observerContextId",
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
        "comparisonAttribution",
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
      ComparisonAnalyzerRuntime
    >
    | undefined,
): ComparisonAnalyzerRuntime {
  const runtime:
    ComparisonAnalyzerRuntime = {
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
    "comparisonAnalyzer.runtime.now",
  );

  validateRequiredString(
    runtime.createId(
      "comparison_analysis",
    ),
    "comparisonAnalyzer.runtime.createId",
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
    throw comparisonError(
      "INVALID_COMPARISON_FIELD",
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
    throw comparisonError(
      "INVALID_COMPARISON_FIELD",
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
    throw comparisonError(
      "INVALID_COMPARISON_FIELD",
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
    throw comparisonError(
      "INVALID_COMPARISON_TIMESTAMP",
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
      throw comparisonError(
        "DUPLICATE_COMPARISON_VALUE",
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
