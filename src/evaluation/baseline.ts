/**
 * NIMMS / Evaluation
 * Canonical baseline comparison.
 *
 * A BaselineComparator compares one EvaluationResult against an explicit
 * baseline EvaluationResult.
 *
 * It preserves:
 *
 *   - stable comparison identity;
 *   - explicit candidate and baseline identities;
 *   - criterion-level alignment;
 *   - score deltas where scores are explicitly available;
 *   - evidence and assumption lineage;
 *   - unknowns and conflicts;
 *   - bounded-result visibility;
 *   - attribution and comparison time.
 *
 * It does NOT:
 *
 *   - re-evaluate either subject;
 *   - invent missing criteria;
 *   - infer that differently identified criteria are equivalent;
 *   - convert outcomes into truth;
 *   - treat a higher score as better without policy;
 *   - establish acceptance;
 *   - establish disqualification;
 *   - establish authorization;
 *   - execute actions;
 *   - invoke an LLM;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   baseline              != truth
 *   baseline              != target
 *   difference            != regression
 *   equality              != equivalence
 *   higher score          != better
 *   lower score           != worse
 *   missing criterion     != failed criterion
 *   changed outcome       != changed reality
 *   comparison complete   != evaluation complete
 *   baseline satisfied    != candidate required to match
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
export const BASELINE_COMPARISON_TYPE =
  "nimms-baseline-comparison" as const;


/**
 * Stable identities.
 */
export type BaselineComparisonId =
  string;


/**
 * Criterion alignment.
 */
export const BASELINE_CRITERION_ALIGNMENTS =
  Object.freeze([
    "matched",
    "candidate-only",
    "baseline-only",
  ] as const);


export type BaselineCriterionAlignment =
  typeof BASELINE_CRITERION_ALIGNMENTS[number];


/**
 * Outcome relationships.
 *
 * `improved` and `regressed` are emitted only through an explicit
 * outcome-order policy. The canonical comparator does not assume an
 * outcome hierarchy.
 */
export const BASELINE_OUTCOME_RELATIONSHIPS =
  Object.freeze([
    "unchanged",
    "changed",
    "improved",
    "regressed",
    "incomparable",
    "unknown",
  ] as const);


export type BaselineOutcomeRelationship =
  typeof BASELINE_OUTCOME_RELATIONSHIPS[number];


/**
 * Score relationships.
 *
 * These values report numeric direction only. They do not claim that a
 * greater score is preferable.
 */
export const BASELINE_SCORE_RELATIONSHIPS =
  Object.freeze([
    "equal",
    "candidate-greater",
    "baseline-greater",
    "unavailable",
  ] as const);


export type BaselineScoreRelationship =
  typeof BASELINE_SCORE_RELATIONSHIPS[number];


/**
 * Criterion-comparison outcomes.
 */
export const BASELINE_CRITERION_COMPARISON_OUTCOMES =
  Object.freeze([
    "compared",
    "unresolved",
    "not-applicable",
  ] as const);


export type BaselineCriterionComparisonOutcome =
  typeof BASELINE_CRITERION_COMPARISON_OUTCOMES[number];


/**
 * Aggregate comparison outcomes.
 */
export const BASELINE_COMPARISON_OUTCOMES =
  Object.freeze([
    "equivalent",
    "different",
    "improved",
    "regressed",
    "mixed",
    "unresolved",
    "not-applicable",
  ] as const);


export type BaselineComparisonOutcome =
  typeof BASELINE_COMPARISON_OUTCOMES[number];


/**
 * Explicit comparison policy.
 *
 * The outcome order is optional. When omitted, differing criterion
 * outcomes are simply `changed`.
 *
 * Earlier entries are lower-ranked than later entries.
 */
export interface BaselineComparisonPolicy {
  readonly requireSameSubjectKind:
    boolean;

  readonly requireSameSubjectId:
    boolean;

  readonly requireCompleteCriterionAlignment:
    boolean;

  readonly unresolvedDifferencePreventsClassification:
    boolean;

  readonly boundedResultPreventsClassification:
    boolean;

  readonly outcomeOrder?:
    readonly EvaluationCriterionOutcome[];
}


/**
 * One aligned criterion comparison.
 */
export interface BaselineCriterionComparison {
  readonly criterionId:
    EvaluationCriterionId;

  readonly alignment:
    BaselineCriterionAlignment;

  readonly outcome:
    BaselineCriterionComparisonOutcome;

  readonly relationship:
    BaselineOutcomeRelationship;

  readonly candidateOutcome?:
    EvaluationCriterionOutcome;

  readonly baselineOutcome?:
    EvaluationCriterionOutcome;

  readonly candidateScore?:
    number;

  readonly baselineScore?:
    number;

  readonly scoreDelta?:
    number;

  readonly scoreRelationship:
    BaselineScoreRelationship;

  readonly reason:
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
 * Canonical immutable baseline comparison.
 */
export interface BaselineComparison {
  readonly id:
    BaselineComparisonId;

  readonly type:
    typeof BASELINE_COMPARISON_TYPE;

  readonly candidateEvaluationId:
    EvaluationResultId;

  readonly baselineEvaluationId:
    EvaluationResultId;

  readonly candidateSubjectId:
    string;

  readonly baselineSubjectId:
    string;

  readonly outcome:
    BaselineComparisonOutcome;

  readonly criteria:
    readonly BaselineCriterionComparison[];

  readonly unchangedCriterionIds:
    readonly EvaluationCriterionId[];

  readonly changedCriterionIds:
    readonly EvaluationCriterionId[];

  readonly improvedCriterionIds:
    readonly EvaluationCriterionId[];

  readonly regressedCriterionIds:
    readonly EvaluationCriterionId[];

  readonly incomparableCriterionIds:
    readonly EvaluationCriterionId[];

  readonly unresolvedCriterionIds:
    readonly EvaluationCriterionId[];

  readonly candidateOnlyCriterionIds:
    readonly EvaluationCriterionId[];

  readonly baselineOnlyCriterionIds:
    readonly EvaluationCriterionId[];

  readonly candidateScore?:
    number;

  readonly baselineScore?:
    number;

  readonly scoreDelta?:
    number;

  readonly scoreRelationship:
    BaselineScoreRelationship;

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

  readonly comparedAt:
    string;
}


/**
 * Injectable runtime.
 */
export interface BaselineComparatorRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Comparator construction options.
 */
export interface CreateBaselineComparatorOptions {
  readonly policy:
    BaselineComparisonPolicy;

  readonly attribution:
    ReasoningAttribution;

  readonly runtime?:
    Partial<
      BaselineComparatorRuntime
    >;
}


/**
 * Public baseline-comparison boundary.
 */
export interface BaselineComparator {
  compare(
    candidate:
      EvaluationResult,

    baseline:
      EvaluationResult,
  ): BaselineComparison;
}


/**
 * Create the canonical baseline comparator.
 */
export function createBaselineComparator(
  options:
    CreateBaselineComparatorOptions,
): BaselineComparator {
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
    compare(
      candidate:
        EvaluationResult,

      baseline:
        EvaluationResult,
    ): BaselineComparison {
      assertEvaluationResult(
        candidate,
      );

      assertEvaluationResult(
        baseline,
      );

      if (
        candidate.id === baseline.id
      ) {
        throw baselineError(
          "SELF_BASELINE_COMPARISON",
          "Candidate and baseline evaluations must have distinct identities.",
        );
      }

      validateCompatibility(
        candidate,
        baseline,
        policy,
      );

      const comparedAt =
        runtime.now();

      validateTimestamp(
        comparedAt,
        "baselineComparison.comparedAt",
      );

      const candidateCriteria =
        new Map(
          candidate.criteria.map(
            criterion => [
              criterion.criterionId,
              criterion,
            ],
          ),
        );

      const baselineCriteria =
        new Map(
          baseline.criteria.map(
            criterion => [
              criterion.criterionId,
              criterion,
            ],
          ),
        );

      const criterionIds =
        uniqueStrings([
          ...candidate.criteria.map(
            criterion =>
              criterion.criterionId,
          ),

          ...baseline.criteria.map(
            criterion =>
              criterion.criterionId,
          ),
        ]);

      const criteria =
        Object.freeze(
          criterionIds.map(
            criterionId =>
              compareCriterion({
                criterionId,

                candidate:
                  candidateCriteria.get(
                    criterionId,
                  ),

                baseline:
                  baselineCriteria.get(
                    criterionId,
                  ),

                policy,
              }),
          ),
        );

      const aggregateScore =
        compareScores(
          candidate.score,
          baseline.score,
        );

      const comparison:
        BaselineComparison = {
          id:
            createRuntimeId(
              runtime,
              "baseline_comparison",
            ),

          type:
            BASELINE_COMPARISON_TYPE,

          candidateEvaluationId:
            candidate.id,

          baselineEvaluationId:
            baseline.id,

          candidateSubjectId:
            candidate.subjectId,

          baselineSubjectId:
            baseline.subjectId,

          outcome:
            determineComparisonOutcome(
              criteria,
            ),

          criteria,

          unchangedCriterionIds:
            selectCriterionIds(
              criteria,
              "unchanged",
            ),

          changedCriterionIds:
            selectCriterionIds(
              criteria,
              "changed",
            ),

          improvedCriterionIds:
            selectCriterionIds(
              criteria,
              "improved",
            ),

          regressedCriterionIds:
            selectCriterionIds(
              criteria,
              "regressed",
            ),

          incomparableCriterionIds:
            selectCriterionIds(
              criteria,
              "incomparable",
            ),

          unresolvedCriterionIds:
            frozenStrings(
              criteria
                .filter(
                  criterion =>
                    criterion.outcome
                    === "unresolved",
                )
                .map(
                  criterion =>
                    criterion.criterionId,
                ),
            ),

          candidateOnlyCriterionIds:
            selectAlignmentIds(
              criteria,
              "candidate-only",
            ),

          baselineOnlyCriterionIds:
            selectAlignmentIds(
              criteria,
              "baseline-only",
            ),

          ...(candidate.score !== undefined
            ? {
                candidateScore:
                  candidate.score,
              }
            : {}),

          ...(baseline.score !== undefined
            ? {
                baselineScore:
                  baseline.score,
              }
            : {}),

          ...(aggregateScore.delta
            !== undefined
            ? {
                scoreDelta:
                  aggregateScore.delta,
              }
            : {}),

          scoreRelationship:
            aggregateScore.relationship,

          evidenceIds:
            uniqueStrings([
              ...candidate.evidenceIds,
              ...baseline.evidenceIds,

              ...criteria.flatMap(
                criterion =>
                  criterion.evidenceIds,
              ),
            ]),

          assumptionIds:
            uniqueStrings([
              ...candidate.assumptionIds,
              ...baseline.assumptionIds,

              ...criteria.flatMap(
                criterion =>
                  criterion.assumptionIds,
              ),
            ]),

          unknowns:
            uniqueStrings([
              ...candidate.unknowns,
              ...baseline.unknowns,

              ...criteria.flatMap(
                criterion =>
                  criterion.unknowns,
              ),
            ]),

          conflicts:
            uniqueStrings([
              ...candidate.conflicts,
              ...baseline.conflicts,

              ...criteria.flatMap(
                criterion =>
                  criterion.conflicts,
              ),
            ]),

          attribution,

          comparedAt,
        };

      assertBaselineComparison(
        comparison,
      );

      return deepFreeze(
        comparison,
      );
    },
  });
}


/**
 * Convenience standalone comparison.
 */
export function compareEvaluationToBaseline(
  candidate:
    EvaluationResult,

  baseline:
    EvaluationResult,

  options:
    CreateBaselineComparatorOptions,
): BaselineComparison {
  return createBaselineComparator(
    options,
  ).compare(
    candidate,
    baseline,
  );
}


/**
 * Compare one criterion identity.
 */
function compareCriterion(
  input:
    {
      readonly criterionId:
        EvaluationCriterionId;

      readonly candidate?:
        EvaluationCriterionResult;

      readonly baseline?:
        EvaluationCriterionResult;

      readonly policy:
        BaselineComparisonPolicy;
    },
): BaselineCriterionComparison {
  const {
    criterionId,
    candidate,
    baseline,
    policy,
  } = input;

  if (
    candidate === undefined
    || baseline === undefined
  ) {
    const alignment:
      BaselineCriterionAlignment =
      candidate !== undefined
        ? "candidate-only"
        : "baseline-only";

    const unresolved =
      policy
        .requireCompleteCriterionAlignment;

    const available =
      candidate
      ?? baseline;

    return deepFreeze({
      criterionId,

      alignment,

      outcome:
        unresolved
          ? "unresolved"
          : "not-applicable",

      relationship:
        unresolved
          ? "unknown"
          : "incomparable",

      ...(candidate !== undefined
        ? {
            candidateOutcome:
              candidate.outcome,

            ...(candidate.score
              !== undefined
              ? {
                  candidateScore:
                    candidate.score,
                }
              : {}),
          }
        : {}),

      ...(baseline !== undefined
        ? {
            baselineOutcome:
              baseline.outcome,

            ...(baseline.score
              !== undefined
              ? {
                  baselineScore:
                    baseline.score,
                }
              : {}),
          }
        : {}),

      scoreRelationship:
        "unavailable",

      reason:
        unresolved
          ? "criterion-alignment-required"
          : "criterion-present-on-one-side-only",

      evidenceIds:
        frozenStrings(
          available
            ?.evidenceIds
          ?? [],
        ),

      assumptionIds:
        frozenStrings(
          available
            ?.assumptionIds
          ?? [],
        ),

      unknowns:
        uniqueStrings([
          ...(available
            ?.unknowns
            ?? []),

          ...(unresolved
            ? [
                `Criterion ${criterionId} is absent from one evaluation.`,
              ]
            : []),
        ]),

      conflicts:
        frozenStrings(
          available
            ?.conflicts
          ?? [],
        ),
    });
  }

  const score =
    compareScores(
      candidate.score,
      baseline.score,
    );

  if (
    candidate.outcome === "unresolved"
    || baseline.outcome === "unresolved"
  ) {
    return createMatchedCriterion({
      criterionId,
      candidate,
      baseline,
      outcome:
        policy
          .unresolvedDifferencePreventsClassification
          ? "unresolved"
          : "compared",

      relationship:
        policy
          .unresolvedDifferencePreventsClassification
          ? "unknown"
          : candidate.outcome
            === baseline.outcome
              ? "unchanged"
              : "changed",

      reason:
        "criterion-outcome-unresolved",

      score,
    });
  }

  if (
    candidate.outcome
    === baseline.outcome
  ) {
    return createMatchedCriterion({
      criterionId,
      candidate,
      baseline,
      outcome:
        "compared",

      relationship:
        "unchanged",

      reason:
        "criterion-outcome-unchanged",

      score,
    });
  }

  const orderedRelationship =
    compareOrderedOutcomes(
      candidate.outcome,
      baseline.outcome,
      policy.outcomeOrder,
    );

  return createMatchedCriterion({
    criterionId,
    candidate,
    baseline,
    outcome:
      orderedRelationship === "unknown"
        ? "unresolved"
        : "compared",

    relationship:
      orderedRelationship === "unknown"
        ? "changed"
        : orderedRelationship,

    reason:
      orderedRelationship
      === "improved"
        ? "candidate-outcome-ranked-above-baseline"
        : orderedRelationship
          === "regressed"
            ? "candidate-outcome-ranked-below-baseline"
            : "criterion-outcome-changed",

    score,
  });
}


/**
 * Materialize a matched criterion comparison.
 */
function createMatchedCriterion(
  input:
    {
      readonly criterionId:
        EvaluationCriterionId;

      readonly candidate:
        EvaluationCriterionResult;

      readonly baseline:
        EvaluationCriterionResult;

      readonly outcome:
        BaselineCriterionComparisonOutcome;

      readonly relationship:
        BaselineOutcomeRelationship;

      readonly reason:
        string;

      readonly score:
        {
          readonly relationship:
            BaselineScoreRelationship;

          readonly delta?:
            number;
        };
    },
): BaselineCriterionComparison {
  return deepFreeze({
    criterionId:
      input.criterionId,

    alignment:
      "matched",

    outcome:
      input.outcome,

    relationship:
      input.relationship,

    candidateOutcome:
      input.candidate.outcome,

    baselineOutcome:
      input.baseline.outcome,

    ...(input.candidate.score
      !== undefined
      ? {
          candidateScore:
            input.candidate.score,
        }
      : {}),

    ...(input.baseline.score
      !== undefined
      ? {
          baselineScore:
            input.baseline.score,
        }
      : {}),

    ...(input.score.delta
      !== undefined
      ? {
          scoreDelta:
            input.score.delta,
        }
      : {}),

    scoreRelationship:
      input.score.relationship,

    reason:
      input.reason,

    evidenceIds:
      uniqueStrings([
        ...input.candidate.evidenceIds,
        ...input.baseline.evidenceIds,
      ]),

    assumptionIds:
      uniqueStrings([
        ...input.candidate.assumptionIds,
        ...input.baseline.assumptionIds,
      ]),

    unknowns:
      uniqueStrings([
        ...input.candidate.unknowns,
        ...input.baseline.unknowns,
      ]),

    conflicts:
      uniqueStrings([
        ...input.candidate.conflicts,
        ...input.baseline.conflicts,
      ]),
  });
}


/**
 * Compare explicitly supplied scores.
 */
function compareScores(
  candidate:
    number
    | undefined,

  baseline:
    number
    | undefined,
): {
  readonly relationship:
    BaselineScoreRelationship;

  readonly delta?:
    number;
} {
  if (
    candidate === undefined
    || baseline === undefined
  ) {
    return {
      relationship:
        "unavailable",
    };
  }

  const delta =
    candidate - baseline;

  return {
    relationship:
      delta === 0
        ? "equal"
        : delta > 0
          ? "candidate-greater"
          : "baseline-greater",

    delta,
  };
}


/**
 * Apply an explicit outcome order.
 *
 * Without an order, difference remains difference.
 */
function compareOrderedOutcomes(
  candidate:
    EvaluationCriterionOutcome,

  baseline:
    EvaluationCriterionOutcome,

  order:
    readonly EvaluationCriterionOutcome[]
    | undefined,
): BaselineOutcomeRelationship {
  if (
    order === undefined
  ) {
    return "changed";
  }

  const candidateIndex =
    order.indexOf(
      candidate,
    );

  const baselineIndex =
    order.indexOf(
      baseline,
    );

  if (
    candidateIndex < 0
    || baselineIndex < 0
  ) {
    return "unknown";
  }

  return candidateIndex
    === baselineIndex
      ? "unchanged"
      : candidateIndex
        > baselineIndex
          ? "improved"
          : "regressed";
}


/**
 * Determine aggregate comparison outcome.
 */
function determineComparisonOutcome(
  criteria:
    readonly BaselineCriterionComparison[],
): BaselineComparisonOutcome {
  if (
    criteria.length === 0
    || criteria.every(
      criterion =>
        criterion.outcome
        === "not-applicable",
    )
  ) {
    return "not-applicable";
  }

  if (
    criteria.some(
      criterion =>
        criterion.outcome
        === "unresolved",
    )
  ) {
    return "unresolved";
  }

  const relationships =
    new Set(
      criteria
        .filter(
          criterion =>
            criterion.outcome
            === "compared",
        )
        .map(
          criterion =>
            criterion.relationship,
        ),
    );

  if (
    relationships.size === 1
    && relationships.has(
      "unchanged",
    )
  ) {
    return "equivalent";
  }

  const hasImproved =
    relationships.has(
      "improved",
    );

  const hasRegressed =
    relationships.has(
      "regressed",
    );

  const hasOtherDifference =
    relationships.has(
      "changed",
    )
    || relationships.has(
      "incomparable",
    );

  if (
    hasImproved
    && !hasRegressed
    && !hasOtherDifference
  ) {
    return "improved";
  }

  if (
    hasRegressed
    && !hasImproved
    && !hasOtherDifference
  ) {
    return "regressed";
  }

  if (
    hasImproved
    || hasRegressed
  ) {
    return "mixed";
  }

  return "different";
}


/**
 * Validate candidate/baseline compatibility.
 */
function validateCompatibility(
  candidate:
    EvaluationResult,

  baseline:
    EvaluationResult,

  policy:
    BaselineComparisonPolicy,
): void {
  if (
    policy.requireSameSubjectKind
    && candidate.subjectKind
      !== baseline.subjectKind
  ) {
    throw baselineError(
      "BASELINE_SUBJECT_KIND_MISMATCH",
      "Candidate and baseline subject kinds do not match.",
    );
  }

  if (
    policy.requireSameSubjectId
    && candidate.subjectId
      !== baseline.subjectId
  ) {
    throw baselineError(
      "BASELINE_SUBJECT_ID_MISMATCH",
      "Candidate and baseline subject identities do not match.",
    );
  }

  if (
    policy.boundedResultPreventsClassification
    && (
      candidate.bounded
      || baseline.bounded
    )
  ) {
    throw baselineError(
      "BOUNDED_EVALUATION_NOT_COMPARABLE",
      "Policy does not admit bounded evaluations for baseline comparison.",
    );
  }
}


/**
 * Validate a baseline comparison crossing module, transport, repository,
 * or test boundaries.
 */
export function assertBaselineComparison(
  value:
    unknown,
): asserts value is BaselineComparison {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw baselineError(
      "INVALID_BASELINE_COMPARISON",
      "Baseline comparison must be an ordinary object.",
    );
  }

  if (
    value.type !==
    BASELINE_COMPARISON_TYPE
  ) {
    throw baselineError(
      "INVALID_BASELINE_COMPARISON_TYPE",
      "Baseline comparison has an invalid type discriminator.",
    );
  }

  for (
    const [
      path,
      item,
    ]
    of [
      [
        "baselineComparison.id",
        value.id,
      ],
      [
        "baselineComparison.candidateEvaluationId",
        value.candidateEvaluationId,
      ],
      [
        "baselineComparison.baselineEvaluationId",
        value.baselineEvaluationId,
      ],
      [
        "baselineComparison.candidateSubjectId",
        value.candidateSubjectId,
      ],
      [
        "baselineComparison.baselineSubjectId",
        value.baselineSubjectId,
      ],
    ] as const
  ) {
    validateRequiredString(
      item,
      path,
    );
  }

  if (
    !isBaselineComparisonOutcome(
      value.outcome,
    )
  ) {
    throw baselineError(
      "INVALID_BASELINE_COMPARISON_OUTCOME",
      "Baseline comparison has an unsupported outcome.",
    );
  }

  validateCriterionComparisons(
    value.criteria,
  );

  for (
    const [
      path,
      collection,
    ]
    of [
      [
        "baselineComparison.unchangedCriterionIds",
        value.unchangedCriterionIds,
      ],
      [
        "baselineComparison.changedCriterionIds",
        value.changedCriterionIds,
      ],
      [
        "baselineComparison.improvedCriterionIds",
        value.improvedCriterionIds,
      ],
      [
        "baselineComparison.regressedCriterionIds",
        value.regressedCriterionIds,
      ],
      [
        "baselineComparison.incomparableCriterionIds",
        value.incomparableCriterionIds,
      ],
      [
        "baselineComparison.unresolvedCriterionIds",
        value.unresolvedCriterionIds,
      ],
      [
        "baselineComparison.candidateOnlyCriterionIds",
        value.candidateOnlyCriterionIds,
      ],
      [
        "baselineComparison.baselineOnlyCriterionIds",
        value.baselineOnlyCriterionIds,
      ],
      [
        "baselineComparison.evidenceIds",
        value.evidenceIds,
      ],
      [
        "baselineComparison.assumptionIds",
        value.assumptionIds,
      ],
      [
        "baselineComparison.unknowns",
        value.unknowns,
      ],
      [
        "baselineComparison.conflicts",
        value.conflicts,
      ],
    ] as const
  ) {
    validateStringCollection(
      collection,
      path,
    );
  }

  for (
    const [
      path,
      number,
    ]
    of [
      [
        "baselineComparison.candidateScore",
        value.candidateScore,
      ],
      [
        "baselineComparison.baselineScore",
        value.baselineScore,
      ],
      [
        "baselineComparison.scoreDelta",
        value.scoreDelta,
      ],
    ] as const
  ) {
    if (
      number !== undefined
    ) {
      validateFiniteNumber(
        number,
        path,
      );
    }
  }

  if (
    !isBaselineScoreRelationship(
      value.scoreRelationship,
    )
  ) {
    throw baselineError(
      "INVALID_BASELINE_SCORE_RELATIONSHIP",
      "Baseline comparison has an unsupported score relationship.",
    );
  }

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.comparedAt,
    "baselineComparison.comparedAt",
  );

  validateComparisonSemantics(
    value as unknown as
      BaselineComparison,
  );
}


/**
 * Non-throwing comparison guard.
 */
export function isBaselineComparison(
  value:
    unknown,
): value is BaselineComparison {
  try {
    assertBaselineComparison(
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
export function isBaselineCriterionAlignment(
  value:
    unknown,
): value is BaselineCriterionAlignment {
  return includesString(
    BASELINE_CRITERION_ALIGNMENTS,
    value,
  );
}


export function isBaselineOutcomeRelationship(
  value:
    unknown,
): value is BaselineOutcomeRelationship {
  return includesString(
    BASELINE_OUTCOME_RELATIONSHIPS,
    value,
  );
}


export function isBaselineScoreRelationship(
  value:
    unknown,
): value is BaselineScoreRelationship {
  return includesString(
    BASELINE_SCORE_RELATIONSHIPS,
    value,
  );
}


export function isBaselineCriterionComparisonOutcome(
  value:
    unknown,
): value is BaselineCriterionComparisonOutcome {
  return includesString(
    BASELINE_CRITERION_COMPARISON_OUTCOMES,
    value,
  );
}


export function isBaselineComparisonOutcome(
  value:
    unknown,
): value is BaselineComparisonOutcome {
  return includesString(
    BASELINE_COMPARISON_OUTCOMES,
    value,
  );
}


/**
 * Public helpers.
 */
export function getBaselineCriterionComparison(
  comparison:
    BaselineComparison,

  criterionId:
    EvaluationCriterionId,
): BaselineCriterionComparison
  | undefined {
  assertBaselineComparison(
    comparison,
  );

  validateRequiredString(
    criterionId,
    "criterionId",
  );

  return comparison.criteria.find(
    criterion =>
      criterion.criterionId
      === criterionId,
  );
}


export function hasBaselineRegression(
  comparison:
    BaselineComparison,
): boolean {
  assertBaselineComparison(
    comparison,
  );

  return comparison.regressedCriterionIds
    .length > 0;
}


export function hasUnresolvedBaselineComparison(
  comparison:
    BaselineComparison,
): boolean {
  assertBaselineComparison(
    comparison,
  );

  return (
    comparison.outcome === "unresolved"
    || comparison.unresolvedCriterionIds
      .length > 0
    || comparison.unknowns.length > 0
    || comparison.conflicts.length > 0
  );
}


/**
 * Validate comparator construction.
 */
function validateOptions(
  value:
    unknown,
): asserts value is CreateBaselineComparatorOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw baselineError(
      "INVALID_BASELINE_COMPARATOR_OPTIONS",
      "Baseline comparator options must be an ordinary object.",
    );
  }

  validatePolicy(
    value.policy,
  );

  validateAttribution(
    value.attribution,
  );

  if (
    value.runtime !== undefined
  ) {
    validateRuntimeInput(
      value.runtime,
    );
  }
}


/**
 * Validate comparison policy.
 */
function validatePolicy(
  value:
    unknown,
): asserts value is BaselineComparisonPolicy {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw baselineError(
      "INVALID_BASELINE_COMPARISON_POLICY",
      "Baseline comparison policy must be an ordinary object.",
    );
  }

  for (
    const flag
    of [
      value.requireSameSubjectKind,
      value.requireSameSubjectId,
      value.requireCompleteCriterionAlignment,
      value.unresolvedDifferencePreventsClassification,
      value.boundedResultPreventsClassification,
    ]
  ) {
    if (
      typeof flag !== "boolean"
    ) {
      throw baselineError(
        "INVALID_BASELINE_COMPARISON_POLICY",
        "Baseline comparison policy flags must be boolean.",
      );
    }
  }

  if (
    value.outcomeOrder !== undefined
  ) {
    if (
      !Array.isArray(
        value.outcomeOrder,
      )
      || value.outcomeOrder.some(
        item =>
          item !== "satisfied"
          && item !== "violated"
          && item !== "unresolved"
          && item !== "not-applicable",
      )
    ) {
      throw baselineError(
        "INVALID_BASELINE_OUTCOME_ORDER",
        "Baseline outcome order contains unsupported values.",
      );
    }

    assertUniqueStrings(
      value.outcomeOrder,
      "baselineComparisonPolicy.outcomeOrder",
    );
  }
}


/**
 * Validate criterion comparisons.
 */
function validateCriterionComparisons(
  value:
    unknown,
): asserts value is readonly BaselineCriterionComparison[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw baselineError(
      "INVALID_BASELINE_CRITERION_COMPARISONS",
      "Baseline criterion comparisons must be an array.",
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
      throw baselineError(
        "INVALID_BASELINE_CRITERION_COMPARISON",
        "Baseline criterion comparison must be an ordinary object.",
      );
    }

    validateRequiredString(
      comparison.criterionId,
      "baselineCriterionComparison.criterionId",
    );

    if (
      !isBaselineCriterionAlignment(
        comparison.alignment,
      )
      || !isBaselineCriterionComparisonOutcome(
        comparison.outcome,
      )
      || !isBaselineOutcomeRelationship(
        comparison.relationship,
      )
      || !isBaselineScoreRelationship(
        comparison.scoreRelationship,
      )
    ) {
      throw baselineError(
        "INVALID_BASELINE_CRITERION_COMPARISON",
        "Baseline criterion comparison contains unsupported vocabulary.",
      );
    }

    for (
      const outcome
      of [
        comparison.candidateOutcome,
        comparison.baselineOutcome,
      ]
    ) {
      if (
        outcome !== undefined
        && outcome !== "satisfied"
        && outcome !== "violated"
        && outcome !== "unresolved"
        && outcome !== "not-applicable"
      ) {
        throw baselineError(
          "INVALID_BASELINE_CRITERION_OUTCOME",
          "Baseline criterion contains an unsupported evaluation outcome.",
        );
      }
    }

    for (
      const number
      of [
        comparison.candidateScore,
        comparison.baselineScore,
        comparison.scoreDelta,
      ]
    ) {
      if (
        number !== undefined
      ) {
        validateFiniteNumber(
          number,
          "baselineCriterionComparison.score",
        );
      }
    }

    validateRequiredString(
      comparison.reason,
      "baselineCriterionComparison.reason",
    );

    validateStringCollection(
      comparison.evidenceIds,
      "baselineCriterionComparison.evidenceIds",
    );

    validateStringCollection(
      comparison.assumptionIds,
      "baselineCriterionComparison.assumptionIds",
    );

    validateStringCollection(
      comparison.unknowns,
      "baselineCriterionComparison.unknowns",
    );

    validateStringCollection(
      comparison.conflicts,
      "baselineCriterionComparison.conflicts",
    );

    if (
      comparison.outcome === "unresolved"
      && comparison.unknowns.length === 0
      && comparison.conflicts.length === 0
    ) {
      throw baselineError(
        "UNRESOLVED_BASELINE_COMPARISON_WITHOUT_STRUCTURE",
        "Unresolved baseline criterion requires an unknown or conflict.",
      );
    }

    ids.push(
      comparison.criterionId,
    );
  }

  assertUniqueStrings(
    ids,
    "baselineComparison.criteria",
  );
}


/**
 * Validate aggregate comparison semantics.
 */
function validateComparisonSemantics(
  comparison:
    BaselineComparison,
): void {
  const criterionIds =
    new Set(
      comparison.criteria.map(
        criterion =>
          criterion.criterionId,
      ),
    );

  for (
    const collection
    of [
      comparison.unchangedCriterionIds,
      comparison.changedCriterionIds,
      comparison.improvedCriterionIds,
      comparison.regressedCriterionIds,
      comparison.incomparableCriterionIds,
      comparison.unresolvedCriterionIds,
      comparison.candidateOnlyCriterionIds,
      comparison.baselineOnlyCriterionIds,
    ]
  ) {
    if (
      collection.some(
        criterionId =>
          !criterionIds.has(
            criterionId,
          ),
      )
    ) {
      throw baselineError(
        "BASELINE_COMPARISON_REFERENCES_UNKNOWN_CRITERION",
        "Baseline summary references an unknown criterion comparison.",
      );
    }
  }

  if (
    comparison.outcome
    !== determineComparisonOutcome(
      comparison.criteria,
    )
  ) {
    throw baselineError(
      "BASELINE_COMPARISON_OUTCOME_MISMATCH",
      "Aggregate baseline outcome does not match criterion comparisons.",
    );
  }

  const score =
    compareScores(
      comparison.candidateScore,
      comparison.baselineScore,
    );

  if (
    score.relationship
    !== comparison.scoreRelationship
    || score.delta
      !== comparison.scoreDelta
  ) {
    throw baselineError(
      "BASELINE_SCORE_SUMMARY_MISMATCH",
      "Aggregate baseline score summary is inconsistent.",
    );
  }
}


/**
 * Select criterion identities by relationship.
 */
function selectCriterionIds(
  criteria:
    readonly BaselineCriterionComparison[],

  relationship:
    BaselineOutcomeRelationship,
): readonly EvaluationCriterionId[] {
  return frozenStrings(
    criteria
      .filter(
        criterion =>
          criterion.relationship
          === relationship,
      )
      .map(
        criterion =>
          criterion.criterionId,
      ),
  );
}


/**
 * Select criterion identities by alignment.
 */
function selectAlignmentIds(
  criteria:
    readonly BaselineCriterionComparison[],

  alignment:
    BaselineCriterionAlignment,
): readonly EvaluationCriterionId[] {
  return frozenStrings(
    criteria
      .filter(
        criterion =>
          criterion.alignment
          === alignment,
      )
      .map(
        criterion =>
          criterion.criterionId,
      ),
  );
}


/**
 * Baseline structural/runtime failure vocabulary.
 */
export type BaselineErrorCode =
  | "INVALID_BASELINE_COMPARATOR_OPTIONS"
  | "INVALID_BASELINE_COMPARISON_POLICY"
  | "INVALID_BASELINE_OUTCOME_ORDER"
  | "SELF_BASELINE_COMPARISON"
  | "BASELINE_SUBJECT_KIND_MISMATCH"
  | "BASELINE_SUBJECT_ID_MISMATCH"
  | "BOUNDED_EVALUATION_NOT_COMPARABLE"
  | "INVALID_BASELINE_COMPARISON"
  | "INVALID_BASELINE_COMPARISON_TYPE"
  | "INVALID_BASELINE_COMPARISON_OUTCOME"
  | "INVALID_BASELINE_CRITERION_COMPARISONS"
  | "INVALID_BASELINE_CRITERION_COMPARISON"
  | "INVALID_BASELINE_CRITERION_OUTCOME"
  | "INVALID_BASELINE_SCORE_RELATIONSHIP"
  | "UNRESOLVED_BASELINE_COMPARISON_WITHOUT_STRUCTURE"
  | "BASELINE_COMPARISON_REFERENCES_UNKNOWN_CRITERION"
  | "BASELINE_COMPARISON_OUTCOME_MISMATCH"
  | "BASELINE_SCORE_SUMMARY_MISMATCH"
  | "INVALID_BASELINE_ATTRIBUTION"
  | "INVALID_BASELINE_RUNTIME"
  | "INVALID_BASELINE_TIMESTAMP"
  | "INVALID_BASELINE_NUMBER"
  | "INVALID_BASELINE_FIELD"
  | "DUPLICATE_BASELINE_VALUE";


export interface BaselineErrorOptions {
  readonly code:
    BaselineErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical baseline structural/runtime failure.
 */
export class BaselineError
  extends Error {

  readonly code:
    BaselineErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      BaselineErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "BaselineError";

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


function baselineError(
  code:
    BaselineErrorCode,

  message:
    string,

  path?:
    string,
): BaselineError {
  return new BaselineError({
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
  BaselineComparatorRuntime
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
    throw baselineError(
      "INVALID_BASELINE_RUNTIME",
      "Baseline comparator runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      BaselineComparatorRuntime
    >
    | undefined,
): BaselineComparatorRuntime {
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
    BaselineComparatorRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "baselineComparator.runtime.createId",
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
    throw baselineError(
      "INVALID_BASELINE_ATTRIBUTION",
      "Baseline attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "baselineAttribution.observerContextId",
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
        "baselineAttribution",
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
    BaselineComparisonPolicy,
): BaselineComparisonPolicy {
  return deepFreeze({
    ...value,

    ...(value.outcomeOrder
      !== undefined
      ? {
          outcomeOrder:
            frozenStrings(
              value.outcomeOrder,
            ),
        }
      : {}),
  });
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
    throw baselineError(
      "INVALID_BASELINE_FIELD",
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
    throw baselineError(
      "INVALID_BASELINE_FIELD",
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
    throw baselineError(
      "INVALID_BASELINE_TIMESTAMP",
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
    throw baselineError(
      "INVALID_BASELINE_NUMBER",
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
      throw baselineError(
        "DUPLICATE_BASELINE_VALUE",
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
