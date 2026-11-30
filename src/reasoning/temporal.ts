/**
 * NIMMS / Reasoning
 * Canonical temporal analysis.
 *
 * A TemporalAnalyzer evaluates explicitly declared temporal relationships
 * among reasoning propositions.
 *
 * It preserves:
 *
 *   - stable temporal-relation and analysis identity;
 *   - explicit proposition references;
 *   - instant and interval observations;
 *   - bounded interval semantics;
 *   - relation and tolerance declarations;
 *   - derivation lineage;
 *   - evidence and assumption lineage;
 *   - unknowns and conflicts;
 *   - attribution and analysis time.
 *
 * It does NOT:
 *
 *   - extract dates from natural language;
 *   - infer an event time from proposition prose;
 *   - assume a timezone;
 *   - convert local time without an explicit offset;
 *   - treat ordering as causation;
 *   - treat simultaneity as coordination;
 *   - repair missing timestamps;
 *   - mutate propositions;
 *   - schedule events;
 *   - execute actions;
 *   - invoke an LLM;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   time declared       != time observed
 *   earlier             != cause
 *   later               != effect
 *   simultaneous        != coordinated
 *   overlapping         != equivalent
 *   adjacent            != continuous
 *   date-only value     != timestamp
 *   missing time        != timeless
 *   tolerance applied   != precision improved
 *   timezone explicit   != location known
 *   temporal match      != proposition true
 */

import type {
  ReasoningAttribution,
  ReasoningProposition,
  ReasoningPropositionId,
  ReasoningResult,
  ReasoningStepId,
} from "./reasoner";

import {
  assertReasoningResult,
  getReasoningDerivation,
  getReasoningProposition,
} from "./reasoner";


/**
 * Structural discriminator.
 */
export const TEMPORAL_ANALYSIS_TYPE =
  "nimms-temporal-analysis" as const;


/**
 * Stable identities.
 */
export type ReasoningTemporalRelationId =
  string;


export type TemporalAnalysisId =
  string;


/**
 * Temporal-relation lifecycle.
 */
export const REASONING_TEMPORAL_STATUSES =
  Object.freeze([
    "active",
    "inactive",
    "retired",
    "historical",
  ] as const);


export type ReasoningTemporalStatus =
  typeof REASONING_TEMPORAL_STATUSES[number];


/**
 * Temporal value kinds.
 */
export const REASONING_TEMPORAL_VALUE_KINDS =
  Object.freeze([
    "instant",
    "interval",
    "unknown",
  ] as const);


export type ReasoningTemporalValueKind =
  typeof REASONING_TEMPORAL_VALUE_KINDS[number];


/**
 * Interval boundary inclusion.
 */
export const REASONING_TEMPORAL_BOUNDARIES =
  Object.freeze([
    "inclusive",
    "exclusive",
  ] as const);


export type ReasoningTemporalBoundary =
  typeof REASONING_TEMPORAL_BOUNDARIES[number];


/**
 * Temporal operators.
 *
 * Interval operators follow ordinary interval semantics:
 *
 *   before
 *       left ends before right begins
 *
 *   after
 *       left begins after right ends
 *
 *   meets
 *       left ends where right begins
 *
 *   overlaps
 *       intervals intersect without one containing the other
 *
 *   during
 *       left is contained by right
 *
 *   contains
 *       left contains right
 *
 *   starts
 *       both begin together and left ends first
 *
 *   finishes
 *       both end together and left begins later
 *
 *   equal
 *       both temporal ranges have equal bounds
 */
export const REASONING_TEMPORAL_OPERATORS =
  Object.freeze([
    "before",
    "after",
    "simultaneous",
    "meets",
    "overlaps",
    "during",
    "contains",
    "starts",
    "finishes",
    "equal",
    "custom",
  ] as const);


export type ReasoningTemporalOperator =
  typeof REASONING_TEMPORAL_OPERATORS[number];


/**
 * Observed temporal relationships.
 */
export const REASONING_TEMPORAL_RELATIONSHIPS =
  Object.freeze([
    "before",
    "after",
    "simultaneous",
    "meets",
    "overlaps",
    "during",
    "contains",
    "starts",
    "finishes",
    "equal",
    "disjoint",
    "unknown",
  ] as const);


export type ReasoningTemporalRelationship =
  typeof REASONING_TEMPORAL_RELATIONSHIPS[number];


/**
 * Individual outcomes.
 */
export const REASONING_TEMPORAL_OUTCOMES =
  Object.freeze([
    "satisfied",
    "violated",
    "unresolved",
    "not-applicable",
  ] as const);


export type ReasoningTemporalOutcome =
  typeof REASONING_TEMPORAL_OUTCOMES[number];


/**
 * Aggregate outcomes.
 */
export const TEMPORAL_ANALYSIS_OUTCOMES =
  Object.freeze([
    "satisfied",
    "violated",
    "unresolved",
    "not-applicable",
  ] as const);


export type TemporalAnalysisOutcome =
  typeof TEMPORAL_ANALYSIS_OUTCOMES[number];


/**
 * One instant.
 *
 * The timestamp must include either `Z` or an explicit numeric offset.
 * Offset-free timestamps are rejected rather than interpreted using an
 * ambient runtime timezone.
 */
export interface ReasoningTemporalInstant {
  readonly kind:
    "instant";

  readonly at:
    string;

  readonly precisionMilliseconds?:
    number;
}


/**
 * One temporal interval.
 */
export interface ReasoningTemporalInterval {
  readonly kind:
    "interval";

  readonly start:
    string;

  readonly end:
    string;

  readonly startBoundary:
    ReasoningTemporalBoundary;

  readonly endBoundary:
    ReasoningTemporalBoundary;

  readonly precisionMilliseconds?:
    number;
}


/**
 * Explicit unresolved temporal value.
 */
export interface ReasoningUnknownTemporalValue {
  readonly kind:
    "unknown";

  readonly unknowns:
    readonly string[];
}


/**
 * Canonical temporal value.
 */
export type ReasoningTemporalValue =
  | ReasoningTemporalInstant
  | ReasoningTemporalInterval
  | ReasoningUnknownTemporalValue;


/**
 * One explicit temporal relation.
 */
export interface ReasoningTemporalRelation {
  readonly id:
    ReasoningTemporalRelationId;

  readonly status:
    ReasoningTemporalStatus;

  readonly operator:
    ReasoningTemporalOperator;

  /**
   * Required when operator is custom.
   */
  readonly customOperator?:
    string;

  readonly leftPropositionId:
    ReasoningPropositionId;

  readonly rightPropositionId:
    ReasoningPropositionId;

  readonly left:
    ReasoningTemporalValue;

  readonly right:
    ReasoningTemporalValue;

  /**
   * Symmetric tolerance applied to temporal comparisons.
   *
   * Tolerance weakens the comparison boundary. It does not improve the
   * precision of either temporal value.
   */
  readonly toleranceMilliseconds:
    number;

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
 * Custom temporal evaluator.
 */
export interface CustomTemporalEvaluator {
  readonly name:
    string;

  evaluate(
    input:
      {
        readonly relation:
          ReasoningTemporalRelation;

        readonly leftProposition:
          ReasoningProposition;

        readonly rightProposition:
          ReasoningProposition;

        readonly leftRange:
          TemporalRange;

        readonly rightRange:
          TemporalRange;
      },
  ):
    | {
        readonly outcome:
          "satisfied"
          | "violated"
          | "unresolved";

        readonly relationship:
          ReasoningTemporalRelationship;

        readonly reason:
          string;

        readonly unknowns?:
          readonly string[];

        readonly conflicts?:
          readonly string[];
      };
}


/**
 * Normalized closed range used internally and exposed to custom
 * evaluators.
 *
 * Boundary inclusion remains separately available on the declaration.
 */
export interface TemporalRange {
  readonly startMilliseconds:
    number;

  readonly endMilliseconds:
    number;

  readonly precisionMilliseconds:
    number;
}


/**
 * One temporal result.
 */
export interface ReasoningTemporalResult {
  readonly relationId:
    ReasoningTemporalRelationId;

  readonly operator:
    ReasoningTemporalOperator;

  readonly outcome:
    ReasoningTemporalOutcome;

  readonly relationship:
    ReasoningTemporalRelationship;

  readonly leftPropositionId:
    ReasoningPropositionId;

  readonly rightPropositionId:
    ReasoningPropositionId;

  readonly leftRange?:
    TemporalRange;

  readonly rightRange?:
    TemporalRange;

  readonly toleranceMilliseconds:
    number;

  readonly leftStepIds:
    readonly ReasoningStepId[];

  readonly rightStepIds:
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
 * Canonical immutable temporal analysis.
 */
export interface TemporalAnalysis {
  readonly id:
    TemporalAnalysisId;

  readonly type:
    typeof TEMPORAL_ANALYSIS_TYPE;

  readonly reasoningResultId:
    string;

  readonly outcome:
    TemporalAnalysisOutcome;

  readonly results:
    readonly ReasoningTemporalResult[];

  readonly satisfiedRelationIds:
    readonly ReasoningTemporalRelationId[];

  readonly violatedRelationIds:
    readonly ReasoningTemporalRelationId[];

  readonly unresolvedRelationIds:
    readonly ReasoningTemporalRelationId[];

  readonly notApplicableRelationIds:
    readonly ReasoningTemporalRelationId[];

  readonly earliestMilliseconds?:
    number;

  readonly latestMilliseconds?:
    number;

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
export interface TemporalAnalyzerRuntime {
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
export interface CreateTemporalAnalyzerOptions {
  readonly attribution:
    ReasoningAttribution;

  readonly customEvaluators?:
    readonly CustomTemporalEvaluator[];

  readonly runtime?:
    Partial<
      TemporalAnalyzerRuntime
    >;
}


/**
 * Public temporal boundary.
 */
export interface TemporalAnalyzer {
  analyze(
    reasoning:
      ReasoningResult,

    relations:
      readonly ReasoningTemporalRelation[],
  ): TemporalAnalysis;
}


/**
 * Create one canonical temporal analyzer.
 */
export function createTemporalAnalyzer(
  options:
    CreateTemporalAnalyzerOptions,
): TemporalAnalyzer {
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
      CustomTemporalEvaluator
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

      relations:
        readonly ReasoningTemporalRelation[],
    ): TemporalAnalysis {
      assertReasoningResult(
        reasoning,
      );

      validateRelations(
        relations,
      );

      validateRelationAssumptions(
        reasoning,
        relations,
      );

      const analyzedAt =
        runtime.now();

      validateTimestamp(
        analyzedAt,
        "temporalAnalysis.analyzedAt",
        false,
      );

      const results =
        Object.freeze(
          relations.map(
            relation =>
              relation.status === "active"
                ? evaluateRelation(
                    reasoning,
                    relation,
                    customEvaluators,
                  )
                : createInactiveResult(
                    reasoning,
                    relation,
                  ),
          ),
        );

      const ranges =
        results.flatMap(
          result => [
            result.leftRange,
            result.rightRange,
          ],
        ).filter(
          (
            range,
          ): range is TemporalRange =>
            range !== undefined,
        );

      const analysis:
        TemporalAnalysis = {
          id:
            runtime.createId(
              "temporal_analysis",
            ),

          type:
            TEMPORAL_ANALYSIS_TYPE,

          reasoningResultId:
            reasoning.id,

          outcome:
            determineAnalysisOutcome(
              results,
            ),

          results,

          satisfiedRelationIds:
            selectRelationIds(
              results,
              "satisfied",
            ),

          violatedRelationIds:
            selectRelationIds(
              results,
              "violated",
            ),

          unresolvedRelationIds:
            selectRelationIds(
              results,
              "unresolved",
            ),

          notApplicableRelationIds:
            selectRelationIds(
              results,
              "not-applicable",
            ),

          ...(ranges.length > 0
            ? {
                earliestMilliseconds:
                  Math.min(
                    ...ranges.map(
                      range =>
                        range
                          .startMilliseconds,
                    ),
                  ),

                latestMilliseconds:
                  Math.max(
                    ...ranges.map(
                      range =>
                        range
                          .endMilliseconds,
                    ),
                  ),
              }
            : {}),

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

      assertTemporalAnalysis(
        analysis,
      );

      return deepFreeze(
        analysis,
      );
    },
  });
}


/**
 * Evaluate one standalone temporal relation.
 */
export function evaluateReasoningTemporalRelation(
  reasoning:
    ReasoningResult,

  relation:
    ReasoningTemporalRelation,

  customEvaluators:
    readonly CustomTemporalEvaluator[] = [],
): ReasoningTemporalResult {
  assertReasoningResult(
    reasoning,
  );

  validateRelations([
    relation,
  ]);

  validateRelationAssumptions(
    reasoning,
    [
      relation,
    ],
  );

  if (
    relation.status !== "active"
  ) {
    return createInactiveResult(
      reasoning,
      relation,
    );
  }

  return evaluateRelation(
    reasoning,
    relation,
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
 * Evaluate one active temporal relation.
 */
function evaluateRelation(
  reasoning:
    ReasoningResult,

  relation:
    ReasoningTemporalRelation,

  customEvaluators:
    ReadonlyMap<
      string,
      CustomTemporalEvaluator
    >,
): ReasoningTemporalResult {
  const leftProposition =
    getReasoningProposition(
      reasoning,
      relation.leftPropositionId,
    );

  const rightProposition =
    getReasoningProposition(
      reasoning,
      relation.rightPropositionId,
    );

  if (
    leftProposition === undefined
    || rightProposition === undefined
  ) {
    return createMissingResult(
      reasoning,
      relation,
      leftProposition,
      rightProposition,
    );
  }

  if (
    leftProposition.state === "unknown"
    || rightProposition.state === "unknown"
    || leftProposition.state
      === "contradicted"
    || rightProposition.state
      === "contradicted"
  ) {
    return createResult(
      reasoning,
      relation,
      leftProposition,
      rightProposition,
      "unresolved",
      "unknown",
      "temporal-proposition-unresolved",
      undefined,
      undefined,
      [
        ...leftProposition.unknowns,
        ...rightProposition.unknowns,
      ],
      [
        ...leftProposition.conflicts,
        ...rightProposition.conflicts,
      ],
    );
  }

  if (
    relation.left.kind === "unknown"
    || relation.right.kind
      === "unknown"
  ) {
    return createResult(
      reasoning,
      relation,
      leftProposition,
      rightProposition,
      "unresolved",
      "unknown",
      "temporal-value-unknown",
      undefined,
      undefined,
      [
        ...(relation.left.kind
          === "unknown"
          ? relation.left.unknowns
          : []),

        ...(relation.right.kind
          === "unknown"
          ? relation.right.unknowns
          : []),
      ],
    );
  }

  const leftRange =
    normalizeTemporalValue(
      relation.left,
    );

  const rightRange =
    normalizeTemporalValue(
      relation.right,
    );

  if (
    relation.operator === "custom"
  ) {
    const evaluator =
      relation.customOperator
      !== undefined
        ? customEvaluators.get(
            relation.customOperator,
          )
        : undefined;

    if (
      evaluator === undefined
    ) {
      return createResult(
        reasoning,
        relation,
        leftProposition,
        rightProposition,
        "unresolved",
        "unknown",
        "custom-temporal-evaluator-missing",
        leftRange,
        rightRange,
        [
          `Custom evaluator ${relation.customOperator ?? "unknown"} is unavailable.`,
        ],
      );
    }

    const custom =
      evaluator.evaluate({
        relation,
        leftProposition,
        rightProposition,
        leftRange,
        rightRange,
      });

    validateCustomResult(
      custom,
    );

    return createResult(
      reasoning,
      relation,
      leftProposition,
      rightProposition,
      custom.outcome,
      custom.relationship,
      custom.reason,
      leftRange,
      rightRange,
      custom.unknowns
        ?? [],
      custom.conflicts
        ?? [],
    );
  }

  const relationship =
    determineRelationship(
      leftRange,
      rightRange,
      relation.toleranceMilliseconds,
    );

  const satisfied =
    operatorMatches(
      relation.operator,
      relationship,
    );

  return createResult(
    reasoning,
    relation,
    leftProposition,
    rightProposition,
    satisfied
      ? "satisfied"
      : "violated",
    relationship,
    satisfied
      ? "temporal-relation-satisfied"
      : "temporal-relation-violated",
    leftRange,
    rightRange,
  );
}


/**
 * Determine the observed temporal relationship.
 *
 * Precision from both values and the declared relation tolerance are
 * combined conservatively into one comparison tolerance.
 */
function determineRelationship(
  left:
    TemporalRange,

  right:
    TemporalRange,

  declaredTolerance:
    number,
): ReasoningTemporalRelationship {
  const tolerance =
    Math.max(
      declaredTolerance,
      left.precisionMilliseconds,
      right.precisionMilliseconds,
    );

  const sameStart =
    approximatelyEqual(
      left.startMilliseconds,
      right.startMilliseconds,
      tolerance,
    );

  const sameEnd =
    approximatelyEqual(
      left.endMilliseconds,
      right.endMilliseconds,
      tolerance,
    );

  if (
    sameStart
    && sameEnd
  ) {
    return left.startMilliseconds
      === left.endMilliseconds
      && right.startMilliseconds
        === right.endMilliseconds
        ? "simultaneous"
        : "equal";
  }

  if (
    approximatelyEqual(
      left.endMilliseconds,
      right.startMilliseconds,
      tolerance,
    )
  ) {
    return "meets";
  }

  if (
    left.endMilliseconds
    < right.startMilliseconds
      - tolerance
  ) {
    return "before";
  }

  if (
    left.startMilliseconds
    > right.endMilliseconds
      + tolerance
  ) {
    return "after";
  }

  if (
    sameStart
    && left.endMilliseconds
      < right.endMilliseconds
  ) {
    return "starts";
  }

  if (
    sameEnd
    && left.startMilliseconds
      > right.startMilliseconds
  ) {
    return "finishes";
  }

  if (
    left.startMilliseconds
      >= right.startMilliseconds
    && left.endMilliseconds
      <= right.endMilliseconds
  ) {
    return "during";
  }

  if (
    left.startMilliseconds
      <= right.startMilliseconds
    && left.endMilliseconds
      >= right.endMilliseconds
  ) {
    return "contains";
  }

  if (
    left.startMilliseconds
      <= right.endMilliseconds
    && right.startMilliseconds
      <= left.endMilliseconds
  ) {
    return "overlaps";
  }

  return "disjoint";
}


/**
 * Match a declared operator to the observed relationship.
 */
function operatorMatches(
  operator:
    Exclude<
      ReasoningTemporalOperator,
      "custom"
    >,

  relationship:
    ReasoningTemporalRelationship,
): boolean {
  if (
    operator === "simultaneous"
  ) {
    return relationship
      === "simultaneous";
  }

  return operator
    === relationship;
}


/**
 * Normalize an instant or interval.
 */
function normalizeTemporalValue(
  value:
    ReasoningTemporalInstant
    | ReasoningTemporalInterval,
): TemporalRange {
  if (
    value.kind === "instant"
  ) {
    const at =
      Date.parse(
        value.at,
      );

    return Object.freeze({
      startMilliseconds:
        at,

      endMilliseconds:
        at,

      precisionMilliseconds:
        value.precisionMilliseconds
        ?? 0,
    });
  }

  return Object.freeze({
    startMilliseconds:
      Date.parse(
        value.start,
      ),

    endMilliseconds:
      Date.parse(
        value.end,
      ),

    precisionMilliseconds:
      value.precisionMilliseconds
      ?? 0,
  });
}


/**
 * Create one immutable result.
 */
function createResult(
  reasoning:
    ReasoningResult,

  relation:
    ReasoningTemporalRelation,

  leftProposition:
    ReasoningProposition,

  rightProposition:
    ReasoningProposition,

  outcome:
    ReasoningTemporalOutcome,

  relationship:
    ReasoningTemporalRelationship,

  reason:
    string,

  leftRange?:
    TemporalRange,

  rightRange?:
    TemporalRange,

  additionalUnknowns:
    readonly string[] = [],

  additionalConflicts:
    readonly string[] = [],
): ReasoningTemporalResult {
  return deepFreeze({
    relationId:
      relation.id,

    operator:
      relation.operator,

    outcome,

    relationship,

    leftPropositionId:
      relation.leftPropositionId,

    rightPropositionId:
      relation.rightPropositionId,

    ...(leftRange !== undefined
      ? {
          leftRange,
        }
      : {}),

    ...(rightRange !== undefined
      ? {
          rightRange,
        }
      : {}),

    toleranceMilliseconds:
      relation.toleranceMilliseconds,

    leftStepIds:
      getStepIds(
        reasoning,
        leftProposition.id,
      ),

    rightStepIds:
      getStepIds(
        reasoning,
        rightProposition.id,
      ),

    reason,

    evidenceIds:
      uniqueStrings([
        ...relation.evidenceIds,
        ...leftProposition.evidenceIds,
        ...rightProposition.evidenceIds,
      ]),

    assumptionIds:
      uniqueStrings([
        ...relation.assumptionIds,
        ...leftProposition.assumptionIds,
        ...rightProposition.assumptionIds,

        ...(leftProposition.role
          === "assumption"
          ? [
              leftProposition.id,
            ]
          : []),

        ...(rightProposition.role
          === "assumption"
          ? [
              rightProposition.id,
            ]
          : []),
      ]),

    unknowns:
      uniqueStrings([
        ...relation.unknowns,
        ...leftProposition.unknowns,
        ...rightProposition.unknowns,
        ...additionalUnknowns,
      ]),

    conflicts:
      uniqueStrings([
        ...relation.conflicts,
        ...leftProposition.conflicts,
        ...rightProposition.conflicts,
        ...additionalConflicts,
      ]),
  });
}


/**
 * Missing proposition references remain unresolved.
 */
function createMissingResult(
  reasoning:
    ReasoningResult,

  relation:
    ReasoningTemporalRelation,

  left:
    ReasoningProposition
    | undefined,

  right:
    ReasoningProposition
    | undefined,
): ReasoningTemporalResult {
  const leftValue =
    left
    ?? createUnavailableProposition(
      relation.leftPropositionId,
    );

  const rightValue =
    right
    ?? createUnavailableProposition(
      relation.rightPropositionId,
    );

  return createResult(
    reasoning,
    relation,
    leftValue,
    rightValue,
    "unresolved",
    "unknown",
    "temporal-proposition-missing",
    undefined,
    undefined,
    [
      ...(left === undefined
        ? [
            `Proposition ${relation.leftPropositionId} is missing.`,
          ]
        : []),

      ...(right === undefined
        ? [
            `Proposition ${relation.rightPropositionId} is missing.`,
          ]
        : []),
    ],
  );
}


/**
 * Inactive relations remain inspectable as not applicable.
 */
function createInactiveResult(
  reasoning:
    ReasoningResult,

  relation:
    ReasoningTemporalRelation,
): ReasoningTemporalResult {
  const left =
    getReasoningProposition(
      reasoning,
      relation.leftPropositionId,
    )
    ?? createUnavailableProposition(
      relation.leftPropositionId,
    );

  const right =
    getReasoningProposition(
      reasoning,
      relation.rightPropositionId,
    )
    ?? createUnavailableProposition(
      relation.rightPropositionId,
    );

  return createResult(
    reasoning,
    relation,
    left,
    right,
    "not-applicable",
    "unknown",
    "temporal-relation-not-active",
  );
}


/**
 * Explicit unavailable-proposition placeholder.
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
 * Validate aggregate temporal analysis.
 */
export function assertTemporalAnalysis(
  value:
    unknown,
): asserts value is TemporalAnalysis {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw temporalError(
      "INVALID_TEMPORAL_ANALYSIS",
      "Temporal analysis must be an ordinary object.",
    );
  }

  if (
    value.type !==
    TEMPORAL_ANALYSIS_TYPE
  ) {
    throw temporalError(
      "INVALID_TEMPORAL_ANALYSIS_TYPE",
      "Temporal analysis has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "temporalAnalysis.id",
  );

  validateRequiredString(
    value.reasoningResultId,
    "temporalAnalysis.reasoningResultId",
  );

  if (
    !isTemporalAnalysisOutcome(
      value.outcome,
    )
  ) {
    throw temporalError(
      "INVALID_TEMPORAL_ANALYSIS_OUTCOME",
      "Temporal analysis has an unsupported outcome.",
    );
  }

  validateResults(
    value.results,
  );

  validateStringCollection(
    value.satisfiedRelationIds,
    "temporalAnalysis.satisfiedRelationIds",
  );

  validateStringCollection(
    value.violatedRelationIds,
    "temporalAnalysis.violatedRelationIds",
  );

  validateStringCollection(
    value.unresolvedRelationIds,
    "temporalAnalysis.unresolvedRelationIds",
  );

  validateStringCollection(
    value.notApplicableRelationIds,
    "temporalAnalysis.notApplicableRelationIds",
  );

  for (
    const bound
    of [
      value.earliestMilliseconds,
      value.latestMilliseconds,
    ]
  ) {
    if (
      bound !== undefined
      && (
        typeof bound !== "number"
        || !Number.isFinite(
          bound,
        )
      )
    ) {
      throw temporalError(
        "INVALID_TEMPORAL_NUMBER",
        "Temporal analysis bounds must be finite numbers.",
      );
    }
  }

  if (
    value.earliestMilliseconds
    !== undefined
    && value.latestMilliseconds
      !== undefined
    && value.earliestMilliseconds
      > value.latestMilliseconds
  ) {
    throw temporalError(
      "INVALID_TEMPORAL_ANALYSIS_BOUNDS",
      "Temporal analysis earliest bound cannot exceed its latest bound.",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "temporalAnalysis.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "temporalAnalysis.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "temporalAnalysis.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "temporalAnalysis.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.analyzedAt,
    "temporalAnalysis.analyzedAt",
    false,
  );

  validateAnalysisSemantics(
    value as unknown as
      TemporalAnalysis,
  );
}


/**
 * Non-throwing analysis guard.
 */
export function isTemporalAnalysis(
  value:
    unknown,
): value is TemporalAnalysis {
  try {
    assertTemporalAnalysis(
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
export function isReasoningTemporalStatus(
  value:
    unknown,
): value is ReasoningTemporalStatus {
  return includesString(
    REASONING_TEMPORAL_STATUSES,
    value,
  );
}


export function isReasoningTemporalValueKind(
  value:
    unknown,
): value is ReasoningTemporalValueKind {
  return includesString(
    REASONING_TEMPORAL_VALUE_KINDS,
    value,
  );
}


export function isReasoningTemporalBoundary(
  value:
    unknown,
): value is ReasoningTemporalBoundary {
  return includesString(
    REASONING_TEMPORAL_BOUNDARIES,
    value,
  );
}


export function isReasoningTemporalOperator(
  value:
    unknown,
): value is ReasoningTemporalOperator {
  return includesString(
    REASONING_TEMPORAL_OPERATORS,
    value,
  );
}


export function isReasoningTemporalRelationship(
  value:
    unknown,
): value is ReasoningTemporalRelationship {
  return includesString(
    REASONING_TEMPORAL_RELATIONSHIPS,
    value,
  );
}


export function isReasoningTemporalOutcome(
  value:
    unknown,
): value is ReasoningTemporalOutcome {
  return includesString(
    REASONING_TEMPORAL_OUTCOMES,
    value,
  );
}


export function isTemporalAnalysisOutcome(
  value:
    unknown,
): value is TemporalAnalysisOutcome {
  return includesString(
    TEMPORAL_ANALYSIS_OUTCOMES,
    value,
  );
}


/**
 * Analysis helpers.
 */
export function hasTemporalViolation(
  analysis:
    TemporalAnalysis,
): boolean {
  assertTemporalAnalysis(
    analysis,
  );

  return analysis.violatedRelationIds
    .length > 0;
}


export function hasUnresolvedTemporalRelations(
  analysis:
    TemporalAnalysis,
): boolean {
  assertTemporalAnalysis(
    analysis,
  );

  return (
    analysis.outcome === "unresolved"
    || analysis.unresolvedRelationIds
      .length > 0
    || analysis.unknowns.length > 0
    || analysis.conflicts.length > 0
  );
}


export function getTemporalResult(
  analysis:
    TemporalAnalysis,

  relationId:
    ReasoningTemporalRelationId,
): ReasoningTemporalResult
  | undefined {
  assertTemporalAnalysis(
    analysis,
  );

  validateRequiredString(
    relationId,
    "relationId",
  );

  return analysis.results.find(
    result =>
      result.relationId
      === relationId,
  );
}


/**
 * Determine aggregate outcome.
 */
function determineAnalysisOutcome(
  results:
    readonly ReasoningTemporalResult[],
): TemporalAnalysisOutcome {
  if (
    results.some(
      result =>
        result.outcome === "violated",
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
 * Validate construction.
 */
function validateOptions(
  options:
    CreateTemporalAnalyzerOptions,
): void {
  if (
    !isOrdinaryRecord(
      options,
    )
  ) {
    throw temporalError(
      "INVALID_TEMPORAL_ANALYZER_OPTIONS",
      "Temporal analyzer options must be an ordinary object.",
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
      throw temporalError(
        "INVALID_CUSTOM_TEMPORAL_EVALUATORS",
        "Custom temporal evaluators must be an array.",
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
        throw temporalError(
          "INVALID_CUSTOM_TEMPORAL_EVALUATOR",
          "Custom temporal evaluator is invalid.",
        );
      }

      validateStructuralName(
        evaluator.name,
        "customTemporalEvaluator.name",
      );

      names.push(
        evaluator.name,
      );
    }

    assertUniqueStrings(
      names,
      "customTemporalEvaluators",
    );
  }
}


/**
 * Validate relation declarations.
 */
function validateRelations(
  value:
    unknown,
): asserts value is readonly ReasoningTemporalRelation[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw temporalError(
      "INVALID_TEMPORAL_RELATIONS",
      "Temporal relations must be an array.",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const relation
    of value
  ) {
    if (
      !isOrdinaryRecord(
        relation,
      )
    ) {
      throw temporalError(
        "INVALID_TEMPORAL_RELATION",
        "Temporal relation must be an ordinary object.",
      );
    }

    validateRequiredString(
      relation.id,
      "temporalRelation.id",
    );

    if (
      !isReasoningTemporalStatus(
        relation.status,
      )
      || !isReasoningTemporalOperator(
        relation.operator,
      )
    ) {
      throw temporalError(
        "INVALID_TEMPORAL_RELATION",
        "Temporal relation contains unsupported vocabulary.",
      );
    }

    validateRequiredString(
      relation.leftPropositionId,
      "temporalRelation.leftPropositionId",
    );

    validateRequiredString(
      relation.rightPropositionId,
      "temporalRelation.rightPropositionId",
    );

    validateTemporalValue(
      relation.left,
      "temporalRelation.left",
    );

    validateTemporalValue(
      relation.right,
      "temporalRelation.right",
    );

    validateNonNegativeInteger(
      relation.toleranceMilliseconds,
      "temporalRelation.toleranceMilliseconds",
    );

    validateRequiredString(
      relation.name,
      "temporalRelation.name",
    );

    validateRequiredString(
      relation.description,
      "temporalRelation.description",
    );

    validateRequiredString(
      relation.rationale,
      "temporalRelation.rationale",
    );

    validateStringCollection(
      relation.evidenceIds,
      "temporalRelation.evidenceIds",
    );

    validateStringCollection(
      relation.assumptionIds,
      "temporalRelation.assumptionIds",
    );

    validateStringCollection(
      relation.unknowns,
      "temporalRelation.unknowns",
    );

    validateStringCollection(
      relation.conflicts,
      "temporalRelation.conflicts",
    );

    validateRelationSemantics(
      relation as unknown as
        ReasoningTemporalRelation,
    );

    identifiers.push(
      relation.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "temporalRelations",
  );
}


/**
 * Validate temporal values.
 */
function validateTemporalValue(
  value:
    unknown,

  path:
    string,
): asserts value is ReasoningTemporalValue {
  if (
    !isOrdinaryRecord(
      value,
    )
    || !isReasoningTemporalValueKind(
      value.kind,
    )
  ) {
    throw temporalError(
      "INVALID_TEMPORAL_VALUE",
      `${path} must be a temporal value.`,
    );
  }

  if (
    value.kind === "unknown"
  ) {
    validateStringCollection(
      value.unknowns,
      `${path}.unknowns`,
    );

    if (
      value.unknowns.length === 0
    ) {
      throw temporalError(
        "UNKNOWN_TEMPORAL_VALUE_WITHOUT_UNKNOWN",
        "Unknown temporal value requires an explicit unknown.",
      );
    }

    return;
  }

  if (
    value.precisionMilliseconds
    !== undefined
  ) {
    validateNonNegativeInteger(
      value.precisionMilliseconds,
      `${path}.precisionMilliseconds`,
    );
  }

  if (
    value.kind === "instant"
  ) {
    validateTimestamp(
      value.at,
      `${path}.at`,
      true,
    );

    return;
  }

  validateTimestamp(
    value.start,
    `${path}.start`,
    true,
  );

  validateTimestamp(
    value.end,
    `${path}.end`,
    true,
  );

  if (
    !isReasoningTemporalBoundary(
      value.startBoundary,
    )
    || !isReasoningTemporalBoundary(
      value.endBoundary,
    )
  ) {
    throw temporalError(
      "INVALID_TEMPORAL_BOUNDARY",
      "Temporal interval has an unsupported boundary.",
    );
  }

  if (
    Date.parse(
      value.start,
    ) > Date.parse(
      value.end,
    )
  ) {
    throw temporalError(
      "INVALID_TEMPORAL_INTERVAL",
      "Temporal interval start cannot exceed its end.",
    );
  }

  if (
    Date.parse(
      value.start,
    ) === Date.parse(
      value.end,
    )
    && (
      value.startBoundary
        === "exclusive"
      || value.endBoundary
        === "exclusive"
    )
  ) {
    throw temporalError(
      "EMPTY_TEMPORAL_INTERVAL",
      "Zero-length interval requires inclusive boundaries.",
    );
  }
}


/**
 * Validate relation semantics.
 */
function validateRelationSemantics(
  relation:
    ReasoningTemporalRelation,
): void {
  if (
    relation.leftPropositionId
    === relation.rightPropositionId
  ) {
    throw temporalError(
      "SELF_TEMPORAL_RELATION",
      "Temporal relation requires two distinct proposition identities.",
    );
  }

  if (
    relation.operator === "custom"
    && relation.customOperator
      === undefined
  ) {
    throw temporalError(
      "CUSTOM_TEMPORAL_RELATION_WITHOUT_OPERATOR",
      "Custom temporal relation requires a custom operator name.",
    );
  }

  if (
    relation.operator !== "custom"
    && relation.customOperator
      !== undefined
  ) {
    throw temporalError(
      "NONCUSTOM_TEMPORAL_RELATION_WITH_CUSTOM_OPERATOR",
      "Only custom temporal relations may declare customOperator.",
    );
  }

  if (
    relation.customOperator !== undefined
  ) {
    validateStructuralName(
      relation.customOperator,
      "temporalRelation.customOperator",
    );
  }
}


/**
 * Validate assumption references.
 */
function validateRelationAssumptions(
  reasoning:
    ReasoningResult,

  relations:
    readonly ReasoningTemporalRelation[],
): void {
  const propositionIds =
    new Set(
      reasoning.propositions.map(
        proposition =>
          proposition.id,
      ),
    );

  for (
    const relation
    of relations
  ) {
    if (
      relation.assumptionIds.some(
        assumptionId =>
          !propositionIds.has(
            assumptionId,
          ),
      )
    ) {
      throw temporalError(
        "TEMPORAL_RELATION_REFERENCES_UNKNOWN_ASSUMPTION",
        `Temporal relation ${relation.id} references an unknown assumption.`,
      );
    }
  }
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

  readonly relationship:
    ReasoningTemporalRelationship;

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
    || !isReasoningTemporalRelationship(
      value.relationship,
    )
  ) {
    throw temporalError(
      "INVALID_CUSTOM_TEMPORAL_RESULT",
      "Custom temporal evaluator returned an invalid result.",
    );
  }

  validateRequiredString(
    value.reason,
    "customTemporalResult.reason",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "customTemporalResult.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "customTemporalResult.conflicts",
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
    throw temporalError(
      "UNRESOLVED_CUSTOM_TEMPORAL_RESULT_WITHOUT_STRUCTURE",
      "Unresolved custom temporal result requires an unknown or conflict.",
    );
  }
}


/**
 * Validate temporal results.
 */
function validateResults(
  value:
    unknown,
): asserts value is readonly ReasoningTemporalResult[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw temporalError(
      "INVALID_TEMPORAL_RESULTS",
      "Temporal results must be an array.",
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
      || !isReasoningTemporalOperator(
        result.operator,
      )
      || !isReasoningTemporalOutcome(
        result.outcome,
      )
      || !isReasoningTemporalRelationship(
        result.relationship,
      )
    ) {
      throw temporalError(
        "INVALID_TEMPORAL_RESULT",
        "Temporal result is invalid.",
      );
    }

    validateRequiredString(
      result.relationId,
      "temporalResult.relationId",
    );

    validateRequiredString(
      result.leftPropositionId,
      "temporalResult.leftPropositionId",
    );

    validateRequiredString(
      result.rightPropositionId,
      "temporalResult.rightPropositionId",
    );

    validateNonNegativeInteger(
      result.toleranceMilliseconds,
      "temporalResult.toleranceMilliseconds",
    );

    validateStringCollection(
      result.leftStepIds,
      "temporalResult.leftStepIds",
    );

    validateStringCollection(
      result.rightStepIds,
      "temporalResult.rightStepIds",
    );

    validateRequiredString(
      result.reason,
      "temporalResult.reason",
    );

    validateStringCollection(
      result.evidenceIds,
      "temporalResult.evidenceIds",
    );

    validateStringCollection(
      result.assumptionIds,
      "temporalResult.assumptionIds",
    );

    validateStringCollection(
      result.unknowns,
      "temporalResult.unknowns",
    );

    validateStringCollection(
      result.conflicts,
      "temporalResult.conflicts",
    );

    if (
      result.outcome === "unresolved"
      && result.unknowns.length === 0
      && result.conflicts.length === 0
    ) {
      throw temporalError(
        "UNRESOLVED_TEMPORAL_RESULT_WITHOUT_STRUCTURE",
        "Unresolved temporal result requires an unknown or conflict.",
      );
    }

    identifiers.push(
      result.relationId as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "temporalAnalysis.results",
  );
}


/**
 * Validate aggregate semantics.
 */
function validateAnalysisSemantics(
  analysis:
    TemporalAnalysis,
): void {
  const resultIds =
    new Set(
      analysis.results.map(
        result =>
          result.relationId,
      ),
    );

  const partitioned = [
    ...analysis.satisfiedRelationIds,
    ...analysis.violatedRelationIds,
    ...analysis.unresolvedRelationIds,
    ...analysis.notApplicableRelationIds,
  ];

  if (
    partitioned.length
    !== resultIds.size
    || new Set(
      partitioned,
    ).size !== partitioned.length
    || partitioned.some(
      relationId =>
        !resultIds.has(
          relationId,
        ),
    )
  ) {
    throw temporalError(
      "INVALID_TEMPORAL_RESULT_PARTITION",
      "Outcome collections must partition temporal results exactly once.",
    );
  }

  if (
    analysis.outcome
    !== determineAnalysisOutcome(
      analysis.results,
    )
  ) {
    throw temporalError(
      "TEMPORAL_ANALYSIS_OUTCOME_MISMATCH",
      "Aggregate temporal outcome does not match its results.",
    );
  }
}


/**
 * Select relation IDs by outcome.
 */
function selectRelationIds(
  results:
    readonly ReasoningTemporalResult[],

  outcome:
    ReasoningTemporalOutcome,
): readonly ReasoningTemporalRelationId[] {
  return frozenStrings(
    results
      .filter(
        result =>
          result.outcome === outcome,
      )
      .map(
        result =>
          result.relationId,
      ),
  );
}


/**
 * Derivation-step identities.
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
 * Temporal structural/runtime failure vocabulary.
 */
export type TemporalErrorCode =
  | "INVALID_TEMPORAL_ANALYZER_OPTIONS"
  | "INVALID_CUSTOM_TEMPORAL_EVALUATORS"
  | "INVALID_CUSTOM_TEMPORAL_EVALUATOR"
  | "INVALID_CUSTOM_TEMPORAL_RESULT"
  | "UNRESOLVED_CUSTOM_TEMPORAL_RESULT_WITHOUT_STRUCTURE"
  | "INVALID_TEMPORAL_RELATIONS"
  | "INVALID_TEMPORAL_RELATION"
  | "SELF_TEMPORAL_RELATION"
  | "CUSTOM_TEMPORAL_RELATION_WITHOUT_OPERATOR"
  | "NONCUSTOM_TEMPORAL_RELATION_WITH_CUSTOM_OPERATOR"
  | "TEMPORAL_RELATION_REFERENCES_UNKNOWN_ASSUMPTION"
  | "INVALID_TEMPORAL_VALUE"
  | "UNKNOWN_TEMPORAL_VALUE_WITHOUT_UNKNOWN"
  | "INVALID_TEMPORAL_BOUNDARY"
  | "INVALID_TEMPORAL_INTERVAL"
  | "EMPTY_TEMPORAL_INTERVAL"
  | "INVALID_TEMPORAL_ANALYSIS"
  | "INVALID_TEMPORAL_ANALYSIS_TYPE"
  | "INVALID_TEMPORAL_ANALYSIS_OUTCOME"
  | "INVALID_TEMPORAL_ANALYSIS_BOUNDS"
  | "INVALID_TEMPORAL_RESULTS"
  | "INVALID_TEMPORAL_RESULT"
  | "UNRESOLVED_TEMPORAL_RESULT_WITHOUT_STRUCTURE"
  | "INVALID_TEMPORAL_RESULT_PARTITION"
  | "TEMPORAL_ANALYSIS_OUTCOME_MISMATCH"
  | "INVALID_TEMPORAL_ATTRIBUTION"
  | "INVALID_TEMPORAL_TIMESTAMP"
  | "AMBIGUOUS_TEMPORAL_TIMESTAMP"
  | "INVALID_TEMPORAL_NUMBER"
  | "INVALID_TEMPORAL_FIELD"
  | "DUPLICATE_TEMPORAL_VALUE";


export interface TemporalErrorOptions {
  readonly code:
    TemporalErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical temporal structural failure.
 */
export class TemporalError
  extends Error {

  readonly code:
    TemporalErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      TemporalErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "TemporalError";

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


function temporalError(
  code:
    TemporalErrorCode,

  message:
    string,

  path?:
    string,
): TemporalError {
  return new TemporalError({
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
 * Shared helpers.
 */
function approximatelyEqual(
  left:
    number,

  right:
    number,

  tolerance:
    number,
): boolean {
  return Math.abs(
    left - right,
  ) <= tolerance;
}


function validateAttribution(
  value:
    unknown,
): asserts value is ReasoningAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw temporalError(
      "INVALID_TEMPORAL_ATTRIBUTION",
      "Temporal attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "temporalAttribution.observerContextId",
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
        "temporalAttribution",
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
      TemporalAnalyzerRuntime
    >
    | undefined,
): TemporalAnalyzerRuntime {
  const runtime:
    TemporalAnalyzerRuntime = {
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
    "temporalAnalyzer.runtime.now",
    false,
  );

  validateRequiredString(
    runtime.createId(
      "temporal_analysis",
    ),
    "temporalAnalyzer.runtime.createId",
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
    throw temporalError(
      "INVALID_TEMPORAL_FIELD",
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
    throw temporalError(
      "INVALID_TEMPORAL_FIELD",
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
    throw temporalError(
      "INVALID_TEMPORAL_FIELD",
      `${path} cannot be empty.`,
      path,
    );
  }
}


/**
 * Validate a timestamp.
 *
 * Temporal relation values require an explicit `Z` or numeric offset.
 * Runtime audit timestamps may be valid ISO-like timestamps without this
 * stricter relation-value requirement.
 */
function validateTimestamp(
  value:
    unknown,

  path:
    string,

  requireOffset:
    boolean,
): asserts value is string {
  if (
    typeof value !== "string"
    || Number.isNaN(
      Date.parse(
        value,
      ),
    )
  ) {
    throw temporalError(
      "INVALID_TEMPORAL_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }

  if (
    requireOffset
    && !/(?:Z|[+-][0-9]{2}:[0-9]{2})$/i.test(
      value,
    )
  ) {
    throw temporalError(
      "AMBIGUOUS_TEMPORAL_TIMESTAMP",
      `${path} requires an explicit UTC or numeric offset.`,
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
    throw temporalError(
      "INVALID_TEMPORAL_NUMBER",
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
      throw temporalError(
        "DUPLICATE_TEMPORAL_VALUE",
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
