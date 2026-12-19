/**
 * NIMMS / Reasoning
 * Canonical uncertainty analysis.
 *
 * An UncertaintyAnalyzer evaluates explicit uncertainty declarations
 * associated with reasoning propositions.
 *
 * It preserves:
 *
 *   - stable assessment and analysis identity;
 *   - explicit proposition references;
 *   - qualitative and quantitative uncertainty forms;
 *   - measurement provenance;
 *   - bounded numeric ranges;
 *   - derivation lineage;
 *   - evidence and assumption lineage;
 *   - unknowns and conflicts;
 *   - attribution and analysis time.
 *
 * It does NOT:
 *
 *   - convert qualitative confidence into probability;
 *   - invent probability values;
 *   - calibrate models;
 *   - combine independent or dependent probabilities automatically;
 *   - treat confidence as truth;
 *   - treat uncertainty as error;
 *   - treat missing information as zero probability;
 *   - resolve contradictions;
 *   - rank evidence quality;
 *   - mutate propositions;
 *   - invoke an LLM;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   confidence             != probability
 *   probability            != truth
 *   uncertainty            != error
 *   unknown                != false
 *   unsupported            != improbable
 *   missing estimate       != zero
 *   interval width         != evidence quality
 *   precise number         != accurate number
 *   provider estimate      != independent measurement
 *   aggregation requested  != independence established
 *   lower uncertainty      != greater truth
 */

import type {
  ReasoningAttribution,
  ReasoningConfidenceLevel,
  ReasoningProposition,
  ReasoningPropositionId,
  ReasoningResult,
  ReasoningStepId,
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
export const UNCERTAINTY_ANALYSIS_TYPE =
  "nimms-uncertainty-analysis" as const;


/**
 * Stable identities.
 */
export type ReasoningUncertaintyAssessmentId =
  string;


export type UncertaintyAnalysisId =
  string;


/**
 * Assessment lifecycle.
 */
export const REASONING_UNCERTAINTY_STATUSES =
  Object.freeze([
    "active",
    "inactive",
    "retired",
    "historical",
  ] as const);


export type ReasoningUncertaintyStatus =
  typeof REASONING_UNCERTAINTY_STATUSES[number];


/**
 * Uncertainty representation kinds.
 */
export const REASONING_UNCERTAINTY_KINDS =
  Object.freeze([
    "qualitative",
    "probability",
    "interval",
    "distribution",
    "unknown",
    "custom",
  ] as const);


export type ReasoningUncertaintyKind =
  typeof REASONING_UNCERTAINTY_KINDS[number];


/**
 * Estimate provenance.
 *
 * This distinguishes a value that was measured from one that was
 * declared, calculated, supplied by a provider, or otherwise derived.
 */
export const REASONING_UNCERTAINTY_SOURCE_KINDS =
  Object.freeze([
    "measured",
    "calculated",
    "derived",
    "declared",
    "provider-reported",
    "external",
    "unknown",
  ] as const);


export type ReasoningUncertaintySourceKind =
  typeof REASONING_UNCERTAINTY_SOURCE_KINDS[number];


/**
 * Interval interpretation.
 */
export const REASONING_UNCERTAINTY_INTERVAL_KINDS =
  Object.freeze([
    "probability",
    "confidence",
    "credible",
    "prediction",
    "measurement",
    "bounded-value",
    "unknown",
  ] as const);


export type ReasoningUncertaintyIntervalKind =
  typeof REASONING_UNCERTAINTY_INTERVAL_KINDS[number];


/**
 * Distribution families retained by the portable contract.
 *
 * The analyzer validates declared parameters but does not fit or infer
 * distributions.
 */
export const REASONING_UNCERTAINTY_DISTRIBUTIONS =
  Object.freeze([
    "normal",
    "uniform",
    "bernoulli",
    "beta",
    "categorical",
    "empirical",
    "custom",
    "unknown",
  ] as const);


export type ReasoningUncertaintyDistribution =
  typeof REASONING_UNCERTAINTY_DISTRIBUTIONS[number];


/**
 * Assessment outcomes.
 */
export const REASONING_UNCERTAINTY_OUTCOMES =
  Object.freeze([
    "assessed",
    "unresolved",
    "not-applicable",
  ] as const);


export type ReasoningUncertaintyOutcome =
  typeof REASONING_UNCERTAINTY_OUTCOMES[number];


/**
 * Aggregate outcomes.
 */
export const UNCERTAINTY_ANALYSIS_OUTCOMES =
  Object.freeze([
    "assessed",
    "mixed",
    "unresolved",
    "not-applicable",
  ] as const);


export type UncertaintyAnalysisOutcome =
  typeof UNCERTAINTY_ANALYSIS_OUTCOMES[number];


/**
 * Qualitative uncertainty.
 *
 * This reuses the reasoner's confidence vocabulary without assigning
 * numeric probability semantics to those labels.
 */
export interface ReasoningQualitativeUncertainty {
  readonly kind:
    "qualitative";

  readonly confidence:
    ReasoningConfidenceLevel;
}


/**
 * Point probability estimate.
 */
export interface ReasoningProbabilityUncertainty {
  readonly kind:
    "probability";

  /**
   * Inclusive value in [0, 1].
   */
  readonly probability:
    number;
}


/**
 * Bounded interval.
 *
 * Probability, confidence, and credible intervals are constrained to
 * [0, 1]. Measurement and bounded-value intervals may use any finite
 * numeric bounds.
 */
export interface ReasoningIntervalUncertainty {
  readonly kind:
    "interval";

  readonly intervalKind:
    ReasoningUncertaintyIntervalKind;

  readonly lower:
    number;

  readonly upper:
    number;

  /**
   * Required for confidence and credible intervals.
   *
   * This identifies the declared coverage level and does not establish
   * calibration.
   */
  readonly level?:
    number;

  readonly unit?:
    string;
}


/**
 * Distribution declaration.
 */
export interface ReasoningDistributionUncertainty {
  readonly kind:
    "distribution";

  readonly distribution:
    ReasoningUncertaintyDistribution;

  /**
   * Required when distribution is custom.
   */
  readonly customDistribution?:
    string;

  readonly parameters:
    Readonly<
      Record<
        string,
        number
      >
    >;

  readonly unit?:
    string;
}


/**
 * Explicit unknown uncertainty.
 */
export interface ReasoningUnknownUncertainty {
  readonly kind:
    "unknown";

  readonly unknowns:
    readonly string[];
}


/**
 * Custom uncertainty declaration.
 */
export interface ReasoningCustomUncertainty {
  readonly kind:
    "custom";

  readonly customKind:
    string;

  readonly values:
    Readonly<
      Record<
        string,
        number
        | string
        | boolean
        | null
      >
    >;
}


/**
 * Canonical uncertainty value.
 */
export type ReasoningUncertaintyValue =
  | ReasoningQualitativeUncertainty
  | ReasoningProbabilityUncertainty
  | ReasoningIntervalUncertainty
  | ReasoningDistributionUncertainty
  | ReasoningUnknownUncertainty
  | ReasoningCustomUncertainty;


/**
 * One explicit uncertainty assessment.
 */
export interface ReasoningUncertaintyAssessment {
  readonly id:
    ReasoningUncertaintyAssessmentId;

  readonly status:
    ReasoningUncertaintyStatus;

  readonly propositionId:
    ReasoningPropositionId;

  readonly value:
    ReasoningUncertaintyValue;

  readonly sourceKind:
    ReasoningUncertaintySourceKind;

  readonly name:
    string;

  readonly description:
    string;

  readonly rationale:
    string;

  readonly methodReference?:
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
 * Custom assessment evaluator.
 *
 * The evaluator may validate or normalize a custom uncertainty value.
 * It may not silently change the assessment kind or proposition.
 */
export interface CustomUncertaintyEvaluator {
  readonly name:
    string;

  evaluate(
    input:
      {
        readonly assessment:
          ReasoningUncertaintyAssessment;

        readonly proposition:
          ReasoningProposition;

        readonly value:
          ReasoningCustomUncertainty;
      },
  ):
    | {
        readonly outcome:
          "assessed"
          | "unresolved";

        readonly reason:
          string;

        readonly normalizedValues?:
          Readonly<
            Record<
              string,
              number
              | string
              | boolean
              | null
            >
          >;

        readonly unknowns?:
          readonly string[];

        readonly conflicts?:
          readonly string[];
      };
}


/**
 * One uncertainty result.
 */
export interface ReasoningUncertaintyResult {
  readonly assessmentId:
    ReasoningUncertaintyAssessmentId;

  readonly propositionId:
    ReasoningPropositionId;

  readonly outcome:
    ReasoningUncertaintyOutcome;

  readonly kind:
    ReasoningUncertaintyKind;

  readonly sourceKind:
    ReasoningUncertaintySourceKind;

  readonly propositionState?:
    ReasoningProposition["state"];

  readonly propositionConfidence?:
    ReasoningConfidenceLevel;

  readonly value?:
    ReasoningUncertaintyValue;

  readonly stepIds:
    readonly ReasoningStepId[];

  readonly reason:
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
 * Canonical immutable uncertainty analysis.
 *
 * The analysis aggregates structure and lineage only. It deliberately
 * provides no combined probability because independence, dependence,
 * calibration, and aggregation policy are not implied by the input.
 */
export interface UncertaintyAnalysis {
  readonly id:
    UncertaintyAnalysisId;

  readonly type:
    typeof UNCERTAINTY_ANALYSIS_TYPE;

  readonly reasoningResultId:
    string;

  readonly outcome:
    UncertaintyAnalysisOutcome;

  readonly results:
    readonly ReasoningUncertaintyResult[];

  readonly assessedAssessmentIds:
    readonly ReasoningUncertaintyAssessmentId[];

  readonly unresolvedAssessmentIds:
    readonly ReasoningUncertaintyAssessmentId[];

  readonly notApplicableAssessmentIds:
    readonly ReasoningUncertaintyAssessmentId[];

  readonly propositionIds:
    readonly ReasoningPropositionId[];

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

  readonly analyzedAt:
    string;
}


/**
 * Injectable runtime.
 */
export interface UncertaintyAnalyzerRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Analyzer options.
 */
export interface CreateUncertaintyAnalyzerOptions {
  readonly attribution:
    ReasoningAttribution;

  readonly customEvaluators?:
    readonly CustomUncertaintyEvaluator[];

  readonly runtime?:
    Partial<
      UncertaintyAnalyzerRuntime
    >;
}


/**
 * Public uncertainty-analysis boundary.
 */
export interface UncertaintyAnalyzer {
  analyze(
    reasoning:
      ReasoningResult,

    assessments:
      readonly ReasoningUncertaintyAssessment[],
  ): UncertaintyAnalysis;
}


/**
 * Create one canonical uncertainty analyzer.
 */
export function createUncertaintyAnalyzer(
  options:
    CreateUncertaintyAnalyzerOptions,
): UncertaintyAnalyzer {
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
      CustomUncertaintyEvaluator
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

      assessments:
        readonly ReasoningUncertaintyAssessment[],
    ): UncertaintyAnalysis {
      assertReasoningResult(
        reasoning,
      );

      validateAssessments(
        assessments,
      );

      validateAssessmentAssumptions(
        reasoning,
        assessments,
      );

      const analyzedAt =
        runtime.now();

      validateTimestamp(
        analyzedAt,
        "uncertaintyAnalysis.analyzedAt",
      );

      const results =
        Object.freeze(
          assessments.map(
            assessment =>
              assessment.status === "active"
                ? evaluateAssessment(
                    reasoning,
                    assessment,
                    customEvaluators,
                  )
                : createInactiveResult(
                    reasoning,
                    assessment,
                  ),
          ),
        );

      const analysis:
        UncertaintyAnalysis = {
          id:
            runtime.createId(
              "uncertainty_analysis",
            ),

          type:
            UNCERTAINTY_ANALYSIS_TYPE,

          reasoningResultId:
            reasoning.id,

          outcome:
            determineAnalysisOutcome(
              results,
            ),

          results,

          assessedAssessmentIds:
            selectAssessmentIds(
              results,
              "assessed",
            ),

          unresolvedAssessmentIds:
            selectAssessmentIds(
              results,
              "unresolved",
            ),

          notApplicableAssessmentIds:
            selectAssessmentIds(
              results,
              "not-applicable",
            ),

          propositionIds:
            uniqueStrings(
              results.map(
                result =>
                  result.propositionId,
              ),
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

          analyzedAt,
        };

      assertUncertaintyAnalysis(
        analysis,
      );

      return deepFreeze(
        analysis,
      );
    },
  });
}


/**
 * Evaluate one standalone uncertainty assessment.
 */
export function evaluateReasoningUncertainty(
  reasoning:
    ReasoningResult,

  assessment:
    ReasoningUncertaintyAssessment,

  customEvaluators:
    readonly CustomUncertaintyEvaluator[] = [],
): ReasoningUncertaintyResult {
  assertReasoningResult(
    reasoning,
  );

  validateAssessments([
    assessment,
  ]);

  validateAssessmentAssumptions(
    reasoning,
    [
      assessment,
    ],
  );

  if (
    assessment.status !== "active"
  ) {
    return createInactiveResult(
      reasoning,
      assessment,
    );
  }

  return evaluateAssessment(
    reasoning,
    assessment,
    new Map(
      customEvaluators.map(
        evaluator => [
          evaluator.name,
          evaluator,
        ],
      ),
    ),
  );
}


/**
 * Evaluate one active assessment.
 */
function evaluateAssessment(
  reasoning:
    ReasoningResult,

  assessment:
    ReasoningUncertaintyAssessment,

  customEvaluators:
    ReadonlyMap<
      string,
      CustomUncertaintyEvaluator
    >,
): ReasoningUncertaintyResult {
  const proposition =
    getReasoningProposition(
      reasoning,
      assessment.propositionId,
    );

  if (
    proposition === undefined
  ) {
    return createResult(
      reasoning,
      assessment,
      undefined,
      "unresolved",
      "uncertainty-proposition-missing",
      undefined,
      [
        `Proposition ${assessment.propositionId} is missing.`,
      ],
    );
  }

  if (
    proposition.state === "contradicted"
  ) {
    return createResult(
      reasoning,
      assessment,
      proposition,
      "unresolved",
      "uncertainty-proposition-contradicted",
      undefined,
      proposition.unknowns,
      proposition.conflicts,
    );
  }

  if (
    assessment.value.kind === "unknown"
  ) {
    return createResult(
      reasoning,
      assessment,
      proposition,
      "unresolved",
      "uncertainty-value-unknown",
      assessment.value,
      assessment.value.unknowns,
    );
  }

  if (
    assessment.sourceKind === "unknown"
  ) {
    return createResult(
      reasoning,
      assessment,
      proposition,
      "unresolved",
      "uncertainty-source-unknown",
      assessment.value,
      [
        "The uncertainty estimate source is unresolved.",
      ],
    );
  }

  if (
    assessment.value.kind === "custom"
  ) {
    const evaluator =
      customEvaluators.get(
        assessment.value.customKind,
      );

    if (
      evaluator === undefined
    ) {
      return createResult(
        reasoning,
        assessment,
        proposition,
        "unresolved",
        "custom-uncertainty-evaluator-missing",
        assessment.value,
        [
          `Custom evaluator ${assessment.value.customKind} is unavailable.`,
        ],
      );
    }

    const custom =
      evaluator.evaluate({
        assessment,
        proposition,
        value:
          assessment.value,
      });

    validateCustomResult(
      custom,
    );

    const value:
      ReasoningCustomUncertainty =
      custom.normalizedValues
        !== undefined
        ? {
            kind:
              "custom",

            customKind:
              assessment.value.customKind,

            values:
              Object.freeze({
                ...custom.normalizedValues,
              }),
          }
        : assessment.value;

    return createResult(
      reasoning,
      assessment,
      proposition,
      custom.outcome,
      custom.reason,
      value,
      custom.unknowns
        ?? [],
      custom.conflicts
        ?? [],
    );
  }

  return createResult(
    reasoning,
    assessment,
    proposition,
    "assessed",
    "uncertainty-assessment-recorded",
    assessment.value,
  );
}


/**
 * Create one immutable result.
 */
function createResult(
  reasoning:
    ReasoningResult,

  assessment:
    ReasoningUncertaintyAssessment,

  proposition:
    ReasoningProposition
    | undefined,

  outcome:
    ReasoningUncertaintyOutcome,

  reason:
    string,

  value?:
    ReasoningUncertaintyValue,

  additionalUnknowns:
    readonly string[] = [],

  additionalConflicts:
    readonly string[] = [],
): ReasoningUncertaintyResult {
  return deepFreeze({
    assessmentId:
      assessment.id,

    propositionId:
      assessment.propositionId,

    outcome,

    kind:
      assessment.value.kind,

    sourceKind:
      assessment.sourceKind,

    ...(proposition !== undefined
      ? {
          propositionState:
            proposition.state,

          ...(proposition.confidence
            !== undefined
            ? {
                propositionConfidence:
                  proposition.confidence,
              }
            : {}),
        }
      : {}),

    ...(value !== undefined
      ? {
          value:
            cloneUncertaintyValue(
              value,
            ),
        }
      : {}),

    stepIds:
      proposition !== undefined
        ? frozenStrings(
            getReasoningDerivation(
              reasoning,
              proposition.id,
            ).map(
              step =>
                step.id,
            ),
          )
        : Object.freeze([]),

    reason,

    evidenceIds:
      uniqueStrings([
        ...assessment.evidenceIds,
        ...(proposition
          ?.evidenceIds
          ?? []),
      ]),

    assumptionIds:
      uniqueStrings([
        ...assessment.assumptionIds,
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
        ...assessment.unknowns,
        ...(proposition
          ?.unknowns
          ?? []),
        ...additionalUnknowns,
      ]),

    conflicts:
      uniqueStrings([
        ...assessment.conflicts,
        ...(proposition
          ?.conflicts
          ?? []),
        ...additionalConflicts,
      ]),
  });
}


/**
 * Inactive assessments remain inspectable as not applicable.
 */
function createInactiveResult(
  reasoning:
    ReasoningResult,

  assessment:
    ReasoningUncertaintyAssessment,
): ReasoningUncertaintyResult {
  return createResult(
    reasoning,
    assessment,
    getReasoningProposition(
      reasoning,
      assessment.propositionId,
    ),
    "not-applicable",
    "uncertainty-assessment-not-active",
  );
}


/**
 * Validate aggregate analysis.
 */
export function assertUncertaintyAnalysis(
  value:
    unknown,
): asserts value is UncertaintyAnalysis {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw uncertaintyError(
      "INVALID_UNCERTAINTY_ANALYSIS",
      "Uncertainty analysis must be an ordinary object.",
    );
  }

  if (
    value.type !==
    UNCERTAINTY_ANALYSIS_TYPE
  ) {
    throw uncertaintyError(
      "INVALID_UNCERTAINTY_ANALYSIS_TYPE",
      "Uncertainty analysis has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "uncertaintyAnalysis.id",
  );

  validateRequiredString(
    value.reasoningResultId,
    "uncertaintyAnalysis.reasoningResultId",
  );

  if (
    !isUncertaintyAnalysisOutcome(
      value.outcome,
    )
  ) {
    throw uncertaintyError(
      "INVALID_UNCERTAINTY_ANALYSIS_OUTCOME",
      "Uncertainty analysis has an unsupported outcome.",
    );
  }

  validateResults(
    value.results,
  );

  validateStringCollection(
    value.assessedAssessmentIds,
    "uncertaintyAnalysis.assessedAssessmentIds",
  );

  validateStringCollection(
    value.unresolvedAssessmentIds,
    "uncertaintyAnalysis.unresolvedAssessmentIds",
  );

  validateStringCollection(
    value.notApplicableAssessmentIds,
    "uncertaintyAnalysis.notApplicableAssessmentIds",
  );

  validateStringCollection(
    value.propositionIds,
    "uncertaintyAnalysis.propositionIds",
  );

  validateStringCollection(
    value.evidenceIds,
    "uncertaintyAnalysis.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "uncertaintyAnalysis.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "uncertaintyAnalysis.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "uncertaintyAnalysis.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.analyzedAt,
    "uncertaintyAnalysis.analyzedAt",
  );

  validateAnalysisSemantics(
    value as unknown as
      UncertaintyAnalysis,
  );
}


/**
 * Non-throwing analysis guard.
 */
export function isUncertaintyAnalysis(
  value:
    unknown,
): value is UncertaintyAnalysis {
  try {
    assertUncertaintyAnalysis(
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
export function isReasoningUncertaintyStatus(
  value:
    unknown,
): value is ReasoningUncertaintyStatus {
  return includesString(
    REASONING_UNCERTAINTY_STATUSES,
    value,
  );
}


export function isReasoningUncertaintyKind(
  value:
    unknown,
): value is ReasoningUncertaintyKind {
  return includesString(
    REASONING_UNCERTAINTY_KINDS,
    value,
  );
}


export function isReasoningUncertaintySourceKind(
  value:
    unknown,
): value is ReasoningUncertaintySourceKind {
  return includesString(
    REASONING_UNCERTAINTY_SOURCE_KINDS,
    value,
  );
}


export function isReasoningUncertaintyIntervalKind(
  value:
    unknown,
): value is ReasoningUncertaintyIntervalKind {
  return includesString(
    REASONING_UNCERTAINTY_INTERVAL_KINDS,
    value,
  );
}


export function isReasoningUncertaintyDistribution(
  value:
    unknown,
): value is ReasoningUncertaintyDistribution {
  return includesString(
    REASONING_UNCERTAINTY_DISTRIBUTIONS,
    value,
  );
}


export function isReasoningUncertaintyOutcome(
  value:
    unknown,
): value is ReasoningUncertaintyOutcome {
  return includesString(
    REASONING_UNCERTAINTY_OUTCOMES,
    value,
  );
}


export function isUncertaintyAnalysisOutcome(
  value:
    unknown,
): value is UncertaintyAnalysisOutcome {
  return includesString(
    UNCERTAINTY_ANALYSIS_OUTCOMES,
    value,
  );
}


/**
 * Analysis helpers.
 */
export function hasUnresolvedUncertainty(
  analysis:
    UncertaintyAnalysis,
): boolean {
  assertUncertaintyAnalysis(
    analysis,
  );

  return (
    analysis.outcome === "unresolved"
    || analysis.outcome === "mixed"
    || analysis.unresolvedAssessmentIds
      .length > 0
    || analysis.unknowns.length > 0
    || analysis.conflicts.length > 0
  );
}


export function getUncertaintyResult(
  analysis:
    UncertaintyAnalysis,

  assessmentId:
    ReasoningUncertaintyAssessmentId,
): ReasoningUncertaintyResult
  | undefined {
  assertUncertaintyAnalysis(
    analysis,
  );

  validateRequiredString(
    assessmentId,
    "assessmentId",
  );

  return analysis.results.find(
    result =>
      result.assessmentId
      === assessmentId,
  );
}


/**
 * Return all uncertainty assessments for one proposition.
 */
export function getPropositionUncertainty(
  analysis:
    UncertaintyAnalysis,

  propositionId:
    ReasoningPropositionId,
): readonly ReasoningUncertaintyResult[] {
  assertUncertaintyAnalysis(
    analysis,
  );

  validateRequiredString(
    propositionId,
    "propositionId",
  );

  return Object.freeze(
    analysis.results.filter(
      result =>
        result.propositionId
        === propositionId,
    ),
  );
}


/**
 * Return a probability only when the assessment explicitly contains a
 * point probability.
 *
 * Qualitative confidence, interval estimates, and distributions are not
 * converted.
 */
export function getExplicitProbability(
  result:
    ReasoningUncertaintyResult,
): number
  | undefined {
  return result.value?.kind
    === "probability"
      ? result.value.probability
      : undefined;
}


/**
 * Determine aggregate analysis outcome.
 */
function determineAnalysisOutcome(
  results:
    readonly ReasoningUncertaintyResult[],
): UncertaintyAnalysisOutcome {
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

  if (
    activeOutcomes.size > 1
  ) {
    return "mixed";
  }

  return activeOutcomes.has(
    "unresolved",
  )
    ? "unresolved"
    : "assessed";
}


/**
 * Validate analyzer construction.
 */
function validateOptions(
  options:
    CreateUncertaintyAnalyzerOptions,
): void {
  if (
    !isOrdinaryRecord(
      options,
    )
  ) {
    throw uncertaintyError(
      "INVALID_UNCERTAINTY_ANALYZER_OPTIONS",
      "Uncertainty analyzer options must be an ordinary object.",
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
 * Validate assessment declarations.
 */
function validateAssessments(
  value:
    unknown,
): asserts value is readonly ReasoningUncertaintyAssessment[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw uncertaintyError(
      "INVALID_UNCERTAINTY_ASSESSMENTS",
      "Uncertainty assessments must be an array.",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const assessment
    of value
  ) {
    if (
      !isOrdinaryRecord(
        assessment,
      )
    ) {
      throw uncertaintyError(
        "INVALID_UNCERTAINTY_ASSESSMENT",
        "Uncertainty assessment must be an ordinary object.",
      );
    }

    validateRequiredString(
      assessment.id,
      "uncertaintyAssessment.id",
    );

    if (
      !isReasoningUncertaintyStatus(
        assessment.status,
      )
    ) {
      throw uncertaintyError(
        "INVALID_UNCERTAINTY_STATUS",
        "Uncertainty assessment has an unsupported status.",
      );
    }

    validateRequiredString(
      assessment.propositionId,
      "uncertaintyAssessment.propositionId",
    );

    validateUncertaintyValue(
      assessment.value,
    );

    if (
      !isReasoningUncertaintySourceKind(
        assessment.sourceKind,
      )
    ) {
      throw uncertaintyError(
        "INVALID_UNCERTAINTY_SOURCE_KIND",
        "Uncertainty assessment has an unsupported source kind.",
      );
    }

    validateRequiredString(
      assessment.name,
      "uncertaintyAssessment.name",
    );

    validateRequiredString(
      assessment.description,
      "uncertaintyAssessment.description",
    );

    validateRequiredString(
      assessment.rationale,
      "uncertaintyAssessment.rationale",
    );

    if (
      assessment.methodReference
      !== undefined
    ) {
      validateRequiredString(
        assessment.methodReference,
        "uncertaintyAssessment.methodReference",
      );
    }

    validateStringCollection(
      assessment.evidenceIds,
      "uncertaintyAssessment.evidenceIds",
    );

    validateStringCollection(
      assessment.assumptionIds,
      "uncertaintyAssessment.assumptionIds",
    );

    validateStringCollection(
      assessment.unknowns,
      "uncertaintyAssessment.unknowns",
    );

    validateStringCollection(
      assessment.conflicts,
      "uncertaintyAssessment.conflicts",
    );

    if (
      assessment.sourceKind
      === "unknown"
      && assessment.unknowns.length
        === 0
    ) {
      throw uncertaintyError(
        "UNKNOWN_UNCERTAINTY_SOURCE_WITHOUT_UNKNOWN",
        "Unknown uncertainty source requires an explicit unknown.",
      );
    }

    identifiers.push(
      assessment.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "uncertaintyAssessments",
  );
}


/**
 * Validate one uncertainty value.
 */
function validateUncertaintyValue(
  value:
    unknown,
): asserts value is ReasoningUncertaintyValue {
  if (
    !isOrdinaryRecord(
      value,
    )
    || !isReasoningUncertaintyKind(
      value.kind,
    )
  ) {
    throw uncertaintyError(
      "INVALID_UNCERTAINTY_VALUE",
      "Uncertainty value is invalid.",
    );
  }

  switch (
    value.kind
  ) {
    case "qualitative":
      if (
        !isReasoningConfidenceLevel(
          value.confidence,
        )
      ) {
        throw uncertaintyError(
          "INVALID_QUALITATIVE_UNCERTAINTY",
          "Qualitative uncertainty requires a valid confidence level.",
        );
      }

      return;

    case "probability":
      validateUnitInterval(
        value.probability,
        "uncertaintyValue.probability",
      );

      return;

    case "interval":
      if (
        !isReasoningUncertaintyIntervalKind(
          value.intervalKind,
        )
      ) {
        throw uncertaintyError(
          "INVALID_UNCERTAINTY_INTERVAL_KIND",
          "Uncertainty interval has an unsupported kind.",
        );
      }

      validateFiniteNumber(
        value.lower,
        "uncertaintyValue.lower",
      );

      validateFiniteNumber(
        value.upper,
        "uncertaintyValue.upper",
      );

      if (
        value.lower > value.upper
      ) {
        throw uncertaintyError(
          "INVALID_UNCERTAINTY_INTERVAL",
          "Uncertainty interval lower bound cannot exceed its upper bound.",
        );
      }

      if (
        value.intervalKind
          === "probability"
        || value.intervalKind
          === "confidence"
        || value.intervalKind
          === "credible"
      ) {
        validateUnitInterval(
          value.lower,
          "uncertaintyValue.lower",
        );

        validateUnitInterval(
          value.upper,
          "uncertaintyValue.upper",
        );
      }

      if (
        value.intervalKind
          === "confidence"
        || value.intervalKind
          === "credible"
      ) {
        if (
          value.level === undefined
        ) {
          throw uncertaintyError(
            "UNCERTAINTY_INTERVAL_LEVEL_REQUIRED",
            "Confidence and credible intervals require an explicit level.",
          );
        }
      }

      if (
        value.level !== undefined
      ) {
        validateUnitInterval(
          value.level,
          "uncertaintyValue.level",
        );

        if (
          value.level === 0
        ) {
          throw uncertaintyError(
            "INVALID_UNCERTAINTY_INTERVAL_LEVEL",
            "Uncertainty interval level must be greater than zero.",
          );
        }
      }

      if (
        value.unit !== undefined
      ) {
        validateRequiredString(
          value.unit,
          "uncertaintyValue.unit",
        );
      }

      return;

    case "distribution":
      if (
        !isReasoningUncertaintyDistribution(
          value.distribution,
        )
      ) {
        throw uncertaintyError(
          "INVALID_UNCERTAINTY_DISTRIBUTION",
          "Uncertainty distribution is unsupported.",
        );
      }

      if (
        value.distribution === "custom"
      ) {
        validateStructuralName(
          value.customDistribution,
          "uncertaintyValue.customDistribution",
        );
      } else if (
        value.customDistribution
        !== undefined
      ) {
        throw uncertaintyError(
          "NONCUSTOM_DISTRIBUTION_WITH_CUSTOM_NAME",
          "Only custom distributions may declare customDistribution.",
        );
      }

      validateNumberRecord(
        value.parameters,
        "uncertaintyValue.parameters",
      );

      validateDistributionParameters({
        distribution: value.distribution,
        parameters: value.parameters,
      });

      if (
        value.unit !== undefined
      ) {
        validateRequiredString(
          value.unit,
          "uncertaintyValue.unit",
        );
      }

      return;

    case "unknown":
      validateStringCollection(
        value.unknowns,
        "uncertaintyValue.unknowns",
      );

      if (
        value.unknowns.length === 0
      ) {
        throw uncertaintyError(
          "UNKNOWN_UNCERTAINTY_WITHOUT_UNKNOWN",
          "Unknown uncertainty requires an explicit unknown.",
        );
      }

      return;

    case "custom":
      validateStructuralName(
        value.customKind,
        "uncertaintyValue.customKind",
      );

      if (
        !isOrdinaryRecord(
          value.values,
        )
        || Object.values(
          value.values,
        ).some(
          item =>
            item !== null
            && typeof item
              !== "number"
            && typeof item
              !== "string"
            && typeof item
              !== "boolean",
        )
      ) {
        throw uncertaintyError(
          "INVALID_CUSTOM_UNCERTAINTY_VALUES",
          "Custom uncertainty values must be portable scalar values.",
        );
      }

      for (
        const item
        of Object.values(
          value.values,
        )
      ) {
        if (
          typeof item === "number"
          && !Number.isFinite(
            item,
          )
        ) {
          throw uncertaintyError(
            "INVALID_UNCERTAINTY_NUMBER",
            "Custom uncertainty numbers must be finite.",
          );
        }
      }

      return;
  }
}


/**
 * Validate known distribution parameters.
 *
 * This checks parameter shape only and does not establish that the
 * distribution is a good model of the proposition.
 */
function validateDistributionParameters(
  value: {
    readonly distribution:
      ReasoningUncertaintyDistribution;

    readonly parameters:
      Readonly<Record<string, number>>;
  },
): void {
  switch (
    value.distribution
  ) {
    case "normal":
      requireParameter(
        value.parameters,
        "mean",
      );

      requirePositiveParameter(
        value.parameters,
        "standardDeviation",
      );

      return;

    case "uniform":
      requireParameter(
        value.parameters,
        "lower",
      );

      requireParameter(
        value.parameters,
        "upper",
      );

      const lower = value.parameters.lower;
      const upper = value.parameters.upper;

      if (lower === undefined || upper === undefined) {
        throw uncertaintyError(
          "INVALID_UNCERTAINTY_DISTRIBUTION_PARAMETERS",
          "Uniform distribution requires both bounds.",
        );
      }

if (lower >= upper) {
        throw uncertaintyError(
          "INVALID_UNCERTAINTY_DISTRIBUTION_PARAMETERS",
          "Uniform distribution lower bound must be below its upper bound.",
        );
      }

      return;

    case "bernoulli":
      requireUnitParameter(
        value.parameters,
        "probability",
      );

      return;

    case "beta":
      requirePositiveParameter(
        value.parameters,
        "alpha",
      );

      requirePositiveParameter(
        value.parameters,
        "beta",
      );

      return;

    case "categorical":
    case "empirical":
    case "custom":
    case "unknown":
      return;
  }
}


/**
 * Validate referenced assumptions.
 */
function validateAssessmentAssumptions(
  reasoning:
    ReasoningResult,

  assessments:
    readonly ReasoningUncertaintyAssessment[],
): void {
  const propositionIds =
    new Set(
      reasoning.propositions.map(
        proposition =>
          proposition.id,
      ),
    );

  for (
    const assessment
    of assessments
  ) {
    if (
      assessment.assumptionIds.some(
        assumptionId =>
          !propositionIds.has(
            assumptionId,
          ),
      )
    ) {
      throw uncertaintyError(
        "UNCERTAINTY_REFERENCES_UNKNOWN_ASSUMPTION",
        `Uncertainty assessment ${assessment.id} references an unknown assumption.`,
      );
    }
  }
}


/**
 * Validate custom evaluators.
 */
function validateCustomEvaluators(
  value:
    unknown,
): asserts value is readonly CustomUncertaintyEvaluator[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw uncertaintyError(
      "INVALID_CUSTOM_UNCERTAINTY_EVALUATORS",
      "Custom uncertainty evaluators must be an array.",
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
      throw uncertaintyError(
        "INVALID_CUSTOM_UNCERTAINTY_EVALUATOR",
        "Custom uncertainty evaluator is invalid.",
      );
    }

    validateStructuralName(
      evaluator.name,
      "customUncertaintyEvaluator.name",
    );

    names.push(
      evaluator.name,
    );
  }

  assertUniqueStrings(
    names,
    "customUncertaintyEvaluators",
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
    "assessed"
    | "unresolved";

  readonly reason:
    string;

  readonly normalizedValues?:
    Readonly<
      Record<
        string,
        number
        | string
        | boolean
        | null
      >
    >;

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
      value.outcome !== "assessed"
      && value.outcome !== "unresolved"
    )
  ) {
    throw uncertaintyError(
      "INVALID_CUSTOM_UNCERTAINTY_RESULT",
      "Custom uncertainty evaluator returned an invalid result.",
    );
  }

  validateRequiredString(
    value.reason,
    "customUncertaintyResult.reason",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "customUncertaintyResult.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "customUncertaintyResult.conflicts",
  );

  if (
    value.normalizedValues
    !== undefined
    && !isOrdinaryRecord(
      value.normalizedValues,
    )
  ) {
    throw uncertaintyError(
      "INVALID_CUSTOM_UNCERTAINTY_RESULT",
      "Normalized custom uncertainty values must be an ordinary object.",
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
    throw uncertaintyError(
      "UNRESOLVED_CUSTOM_UNCERTAINTY_WITHOUT_STRUCTURE",
      "Unresolved custom uncertainty requires an unknown or conflict.",
    );
  }
}


/**
 * Validate result collection.
 */
function validateResults(
  value:
    unknown,
): asserts value is readonly ReasoningUncertaintyResult[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw uncertaintyError(
      "INVALID_UNCERTAINTY_RESULTS",
      "Uncertainty results must be an array.",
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
      || !isReasoningUncertaintyOutcome(
        result.outcome,
      )
      || !isReasoningUncertaintyKind(
        result.kind,
      )
      || !isReasoningUncertaintySourceKind(
        result.sourceKind,
      )
    ) {
      throw uncertaintyError(
        "INVALID_UNCERTAINTY_RESULT",
        "Uncertainty result is invalid.",
      );
    }

    validateRequiredString(
      result.assessmentId,
      "uncertaintyResult.assessmentId",
    );

    validateRequiredString(
      result.propositionId,
      "uncertaintyResult.propositionId",
    );

    if (
      result.propositionConfidence
      !== undefined
      && !isReasoningConfidenceLevel(
        result.propositionConfidence,
      )
    ) {
      throw uncertaintyError(
        "INVALID_QUALITATIVE_UNCERTAINTY",
        "Result proposition confidence is invalid.",
      );
    }

    if (
      result.value !== undefined
    ) {
      validateUncertaintyValue(
        result.value,
      );
    }

    validateStringCollection(
      result.stepIds,
      "uncertaintyResult.stepIds",
    );

    validateRequiredString(
      result.reason,
      "uncertaintyResult.reason",
    );

    validateStringCollection(
      result.evidenceIds,
      "uncertaintyResult.evidenceIds",
    );

    validateStringCollection(
      result.assumptionIds,
      "uncertaintyResult.assumptionIds",
    );

    validateStringCollection(
      result.unknowns,
      "uncertaintyResult.unknowns",
    );

    validateStringCollection(
      result.conflicts,
      "uncertaintyResult.conflicts",
    );

    if (
      result.outcome === "unresolved"
      && result.unknowns.length === 0
      && result.conflicts.length === 0
    ) {
      throw uncertaintyError(
        "UNRESOLVED_UNCERTAINTY_WITHOUT_STRUCTURE",
        "Unresolved uncertainty requires an unknown or conflict.",
      );
    }

    identifiers.push(
      result.assessmentId as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "uncertaintyAnalysis.results",
  );
}


/**
 * Validate aggregate semantics.
 */
function validateAnalysisSemantics(
  analysis:
    UncertaintyAnalysis,
): void {
  const resultIds =
    new Set(
      analysis.results.map(
        result =>
          result.assessmentId,
      ),
    );

  const partitioned = [
    ...analysis.assessedAssessmentIds,
    ...analysis.unresolvedAssessmentIds,
    ...analysis.notApplicableAssessmentIds,
  ];

  if (
    partitioned.length
    !== resultIds.size
    || new Set(
      partitioned,
    ).size !== partitioned.length
    || partitioned.some(
      assessmentId =>
        !resultIds.has(
          assessmentId,
        ),
    )
  ) {
    throw uncertaintyError(
      "INVALID_UNCERTAINTY_RESULT_PARTITION",
      "Outcome collections must partition uncertainty results exactly once.",
    );
  }

  if (
    analysis.outcome
    !== determineAnalysisOutcome(
      analysis.results,
    )
  ) {
    throw uncertaintyError(
      "UNCERTAINTY_ANALYSIS_OUTCOME_MISMATCH",
      "Aggregate uncertainty outcome does not match its results.",
    );
  }
}


/**
 * Clone one uncertainty value.
 */
function cloneUncertaintyValue(
  value:
    ReasoningUncertaintyValue,
): ReasoningUncertaintyValue {
  switch (
    value.kind
  ) {
    case "distribution":
      return Object.freeze({
        ...value,

        parameters:
          Object.freeze({
            ...value.parameters,
          }),
      });

    case "unknown":
      return Object.freeze({
        kind:
          "unknown",

        unknowns:
          frozenStrings(
            value.unknowns,
          ),
      });

    case "custom":
      return Object.freeze({
        kind:
          "custom",

        customKind:
          value.customKind,

        values:
          Object.freeze({
            ...value.values,
          }),
      });

    default:
      return Object.freeze({
        ...value,
      });
  }
}


/**
 * Select assessment IDs by outcome.
 */
function selectAssessmentIds(
  results:
    readonly ReasoningUncertaintyResult[],

  outcome:
    ReasoningUncertaintyOutcome,
): readonly ReasoningUncertaintyAssessmentId[] {
  return frozenStrings(
    results
      .filter(
        result =>
          result.outcome === outcome,
      )
      .map(
        result =>
          result.assessmentId,
      ),
  );
}


/**
 * Uncertainty structural/runtime failure vocabulary.
 */
export type UncertaintyErrorCode =
  | "INVALID_UNCERTAINTY_ANALYZER_OPTIONS"
  | "INVALID_UNCERTAINTY_ASSESSMENTS"
  | "INVALID_UNCERTAINTY_ASSESSMENT"
  | "INVALID_UNCERTAINTY_STATUS"
  | "INVALID_UNCERTAINTY_VALUE"
  | "INVALID_UNCERTAINTY_SOURCE_KIND"
  | "UNKNOWN_UNCERTAINTY_SOURCE_WITHOUT_UNKNOWN"
  | "INVALID_QUALITATIVE_UNCERTAINTY"
  | "INVALID_UNCERTAINTY_INTERVAL_KIND"
  | "INVALID_UNCERTAINTY_INTERVAL"
  | "UNCERTAINTY_INTERVAL_LEVEL_REQUIRED"
  | "INVALID_UNCERTAINTY_INTERVAL_LEVEL"
  | "INVALID_UNCERTAINTY_DISTRIBUTION"
  | "NONCUSTOM_DISTRIBUTION_WITH_CUSTOM_NAME"
  | "INVALID_UNCERTAINTY_DISTRIBUTION_PARAMETERS"
  | "UNKNOWN_UNCERTAINTY_WITHOUT_UNKNOWN"
  | "INVALID_CUSTOM_UNCERTAINTY_VALUES"
  | "UNCERTAINTY_REFERENCES_UNKNOWN_ASSUMPTION"
  | "INVALID_CUSTOM_UNCERTAINTY_EVALUATORS"
  | "INVALID_CUSTOM_UNCERTAINTY_EVALUATOR"
  | "INVALID_CUSTOM_UNCERTAINTY_RESULT"
  | "UNRESOLVED_CUSTOM_UNCERTAINTY_WITHOUT_STRUCTURE"
  | "INVALID_UNCERTAINTY_ANALYSIS"
  | "INVALID_UNCERTAINTY_ANALYSIS_TYPE"
  | "INVALID_UNCERTAINTY_ANALYSIS_OUTCOME"
  | "INVALID_UNCERTAINTY_RESULTS"
  | "INVALID_UNCERTAINTY_RESULT"
  | "UNRESOLVED_UNCERTAINTY_WITHOUT_STRUCTURE"
  | "INVALID_UNCERTAINTY_RESULT_PARTITION"
  | "UNCERTAINTY_ANALYSIS_OUTCOME_MISMATCH"
  | "INVALID_UNCERTAINTY_ATTRIBUTION"
  | "INVALID_UNCERTAINTY_TIMESTAMP"
  | "INVALID_UNCERTAINTY_NUMBER"
  | "INVALID_UNCERTAINTY_FIELD"
  | "DUPLICATE_UNCERTAINTY_VALUE";


export interface UncertaintyErrorOptions {
  readonly code:
    UncertaintyErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical uncertainty structural failure.
 */
export class UncertaintyError
  extends Error {

  readonly code:
    UncertaintyErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      UncertaintyErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "UncertaintyError";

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


function uncertaintyError(
  code:
    UncertaintyErrorCode,

  message:
    string,

  path?:
    string,
): UncertaintyError {
  return new UncertaintyError({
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
    throw uncertaintyError(
      "INVALID_UNCERTAINTY_ATTRIBUTION",
      "Uncertainty attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "uncertaintyAttribution.observerContextId",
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
        "uncertaintyAttribution",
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
      UncertaintyAnalyzerRuntime
    >
    | undefined,
): UncertaintyAnalyzerRuntime {
  const runtime:
    UncertaintyAnalyzerRuntime = {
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
    "uncertaintyAnalyzer.runtime.now",
  );

  validateRequiredString(
    runtime.createId(
      "uncertainty_analysis",
    ),
    "uncertaintyAnalyzer.runtime.createId",
  );

  return Object.freeze(
    runtime,
  );
}


function validateNumberRecord(
  value:
    unknown,

  path:
    string,
): asserts value is Readonly<
  Record<
    string,
    number
  >
> {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw uncertaintyError(
      "INVALID_UNCERTAINTY_DISTRIBUTION_PARAMETERS",
      `${path} must be an ordinary numeric object.`,
    );
  }

  for (
    const item
    of Object.values(
      value,
    )
  ) {
    validateFiniteNumber(
      item,
      path,
    );
  }
}


function requireParameter(
  parameters:
    Readonly<
      Record<
        string,
        number
      >
    >,

  name:
    string,
): void {
  if (
    parameters[name] === undefined
  ) {
    throw uncertaintyError(
      "INVALID_UNCERTAINTY_DISTRIBUTION_PARAMETERS",
      `Distribution requires parameter ${name}.`,
    );
  }
}


function requirePositiveParameter(
  parameters:
    Readonly<
      Record<
        string,
        number
      >
    >,

  name:
    string,
): void {
  requireParameter(
    parameters,
    name,
  );

  const parameter = parameters[name];

  if (parameter === undefined) {
    throw uncertaintyError(
      "INVALID_UNCERTAINTY_DISTRIBUTION_PARAMETERS",
      `Distribution requires parameter ${name}.`,
    );
  }

if (parameter <= 0) {
    throw uncertaintyError(
      "INVALID_UNCERTAINTY_DISTRIBUTION_PARAMETERS",
      `Distribution parameter ${name} must be positive.`,
    );
  }
}


function requireUnitParameter(
  parameters:
    Readonly<
      Record<
        string,
        number
      >
    >,

  name:
    string,
): void {
  requireParameter(
    parameters,
    name,
  );

  validateUnitInterval(
    parameters[name],
    `distribution.${name}`,
  );
}


function validateUnitInterval(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  validateFiniteNumber(
    value,
    path,
  );

  if (
    value < 0
    || value > 1
  ) {
    throw uncertaintyError(
      "INVALID_UNCERTAINTY_NUMBER",
      `${path} must be between zero and one inclusive.`,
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
    throw uncertaintyError(
      "INVALID_UNCERTAINTY_NUMBER",
      `${path} must be a finite number.`,
      path,
    );
  }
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
    throw uncertaintyError(
      "INVALID_UNCERTAINTY_FIELD",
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
    throw uncertaintyError(
      "INVALID_UNCERTAINTY_FIELD",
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
    throw uncertaintyError(
      "INVALID_UNCERTAINTY_FIELD",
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
    throw uncertaintyError(
      "INVALID_UNCERTAINTY_TIMESTAMP",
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
      throw uncertaintyError(
        "DUPLICATE_UNCERTAINTY_VALUE",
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
