/**
 * NIMMS / Reasoning
 * Canonical contradiction analysis.
 *
 * A ContradictionAnalyzer examines explicit reasoning propositions and
 * declared contradiction relations. It records conflicting support
 * without selecting a winner or mutating the reasoning result.
 *
 * It preserves:
 *
 *   - stable analysis and contradiction identity;
 *   - explicit proposition references;
 *   - contradiction kind and severity;
 *   - direct and declared contradiction lineage;
 *   - evidence and assumptions from both sides;
 *   - unknowns and conflicts;
 *   - bounded aggregate status;
 *   - attribution and analysis time.
 *
 * It does NOT:
 *
 *   - infer negation from natural language;
 *   - invent opposing propositions;
 *   - treat disagreement as contradiction;
 *   - resolve contradictions;
 *   - rank truth claims;
 *   - discard either side;
 *   - mutate propositions;
 *   - establish factual truth;
 *   - establish which source is trustworthy;
 *   - plan corrective action;
 *   - execute corrective action;
 *   - invoke an LLM;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   disagreement          != contradiction
 *   different value       != contradiction
 *   explicit negation     != falsehood
 *   contradiction found   != contradiction resolved
 *   stronger evidence     != truth established
 *   more evidence         != better evidence
 *   source conflict       != source deception
 *   unresolved            != false
 *   conflict retained     != conflict endorsed
 *   evidence attached     != evidence true
 */


/**
 * The reasoner remains the authoritative source for proposition,
 * derivation, evidence, assumption, and attribution contracts.
 */
import type {
  ReasoningAttribution,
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
} from "./reasoner";


/**
 * Structural discriminator.
 */
export const CONTRADICTION_ANALYSIS_TYPE =
  "nimms-contradiction-analysis" as const;


/**
 * Stable identities.
 */
export type ReasoningContradictionId =
  string;


export type ContradictionAnalysisId =
  string;


/**
 * Declared contradiction-relation lifecycle.
 */
export const REASONING_CONTRADICTION_RELATION_STATUSES =
  Object.freeze([
    "active",
    "inactive",
    "retired",
    "historical",
  ] as const);


export type ReasoningContradictionRelationStatus =
  typeof REASONING_CONTRADICTION_RELATION_STATUSES[number];


/**
 * Contradiction kinds.
 *
 * `state`
 *     One or both propositions already contain explicit contradicted
 *     state.
 *
 * `value`
 *     A declared relation requires equal values but the values differ,
 *     or requires unequal values but the values are equal.
 *
 * `negation`
 *     The relation explicitly declares one proposition as the negation
 *     of another.
 *
 * `exclusion`
 *     The relation declares that both propositions cannot be supported
 *     simultaneously.
 *
 * `source`
 *     Sources explicitly report incompatible claims.
 *
 * `derivation`
 *     Incompatible results arise through distinct derivation paths.
 *
 * `custom`
 *     Detection is delegated to an injected evaluator.
 *
 * `unknown`
 *     The conflict is explicit, but its structural kind is unresolved.
 */
export const REASONING_CONTRADICTION_KINDS =
  Object.freeze([
    "state",
    "value",
    "negation",
    "exclusion",
    "source",
    "derivation",
    "custom",
    "unknown",
  ] as const);


export type ReasoningContradictionKind =
  typeof REASONING_CONTRADICTION_KINDS[number];


/**
 * Relation operators.
 *
 * These operators are declarations. The analyzer does not derive them
 * from proposition prose.
 */
export const REASONING_CONTRADICTION_OPERATORS =
  Object.freeze([
    "mutually-exclusive",
    "must-equal",
    "must-not-equal",
    "negates",
    "custom",
  ] as const);


export type ReasoningContradictionOperator =
  typeof REASONING_CONTRADICTION_OPERATORS[number];


/**
 * Contradiction severity.
 *
 * Severity is descriptive and does not establish authority or truth.
 */
export const REASONING_CONTRADICTION_SEVERITIES =
  Object.freeze([
    "information",
    "warning",
    "error",
    "critical",
    "unknown",
  ] as const);


export type ReasoningContradictionSeverity =
  typeof REASONING_CONTRADICTION_SEVERITIES[number];


/**
 * Individual detection outcomes.
 */
export const REASONING_CONTRADICTION_OUTCOMES =
  Object.freeze([
    "detected",
    "not-detected",
    "unresolved",
    "not-applicable",
  ] as const);


export type ReasoningContradictionOutcome =
  typeof REASONING_CONTRADICTION_OUTCOMES[number];


/**
 * Aggregate analysis outcomes.
 */
export const CONTRADICTION_ANALYSIS_OUTCOMES =
  Object.freeze([
    "consistent",
    "contradicted",
    "unresolved",
    "not-applicable",
  ] as const);


export type ContradictionAnalysisOutcome =
  typeof CONTRADICTION_ANALYSIS_OUTCOMES[number];


/**
 * One explicit contradiction relation.
 *
 * The relation does not claim either proposition is true. It states only
 * how the two proposition records should be compared.
 */
export interface ReasoningContradictionRelation {
  readonly id:
    ReasoningContradictionId;

  readonly status:
    ReasoningContradictionRelationStatus;

  readonly kind:
    ReasoningContradictionKind;

  readonly operator:
    ReasoningContradictionOperator;

  /**
   * Required when kind or operator is custom.
   */
  readonly customOperator?:
    string;

  readonly leftPropositionId:
    ReasoningPropositionId;

  readonly rightPropositionId:
    ReasoningPropositionId;

  readonly severity:
    ReasoningContradictionSeverity;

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
 * Custom contradiction evaluator.
 *
 * Custom semantics remain explicit and injected. The canonical analyzer
 * does not interpret custom operator names.
 */
export interface CustomContradictionEvaluator {
  readonly name:
    string;

  evaluate(
    input:
      {
        readonly relation:
          ReasoningContradictionRelation;

        readonly left:
          ReasoningProposition;

        readonly right:
          ReasoningProposition;
      },
  ):
    | {
        readonly outcome:
          "detected"
          | "not-detected"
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
 * One contradiction finding.
 */
export interface ReasoningContradictionFinding {
  readonly id:
    ReasoningContradictionId;

  readonly relationId?:
    ReasoningContradictionId;

  readonly kind:
    ReasoningContradictionKind;

  readonly operator:
    ReasoningContradictionOperator;

  readonly severity:
    ReasoningContradictionSeverity;

  readonly outcome:
    ReasoningContradictionOutcome;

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
 * Canonical immutable contradiction analysis.
 */
export interface ContradictionAnalysis {
  readonly id:
    ContradictionAnalysisId;

  readonly type:
    typeof CONTRADICTION_ANALYSIS_TYPE;

  readonly reasoningResultId:
    string;

  readonly outcome:
    ContradictionAnalysisOutcome;

  readonly findings:
    readonly ReasoningContradictionFinding[];

  readonly detectedContradictionIds:
    readonly ReasoningContradictionId[];

  readonly unresolvedContradictionIds:
    readonly ReasoningContradictionId[];

  readonly notDetectedContradictionIds:
    readonly ReasoningContradictionId[];

  readonly notApplicableContradictionIds:
    readonly ReasoningContradictionId[];

  readonly affectedPropositionIds:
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
export interface ContradictionAnalyzerRuntime {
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
export interface CreateContradictionAnalyzerOptions {
  readonly attribution:
    ReasoningAttribution;

  /**
   * When true, propositions already marked `contradicted` produce
   * intrinsic state findings even when no relation was supplied.
   */
  readonly includeIntrinsicContradictions?:
    boolean;

  readonly customEvaluators?:
    readonly CustomContradictionEvaluator[];

  readonly runtime?:
    Partial<
      ContradictionAnalyzerRuntime
    >;
}


/**
 * Public contradiction-analyzer boundary.
 */
export interface ContradictionAnalyzer {
  analyze(
    reasoning:
      ReasoningResult,

    relations?:
      readonly ReasoningContradictionRelation[],
  ): ContradictionAnalysis;
}


/**
 * Create one canonical contradiction analyzer.
 */
export function createContradictionAnalyzer(
  options:
    CreateContradictionAnalyzerOptions,
): ContradictionAnalyzer {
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

  const includeIntrinsic =
    options.includeIntrinsicContradictions
    ?? true;

  const customEvaluators =
    new Map<
      string,
      CustomContradictionEvaluator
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
        readonly ReasoningContradictionRelation[] = [],
    ): ContradictionAnalysis {
      assertReasoningResult(
        reasoning,
      );

      validateRelations(
        relations,
      );

      const analyzedAt =
        runtime.now();

      validateTimestamp(
        analyzedAt,
        "contradictionAnalysis.analyzedAt",
      );

      const findings:
        ReasoningContradictionFinding[] = [];

      if (
        includeIntrinsic
      ) {
        for (
          const proposition
          of reasoning.propositions
        ) {
          if (
            proposition.state
            === "contradicted"
          ) {
            findings.push(
              createIntrinsicFinding(
                reasoning,
                proposition,
                runtime,
              ),
            );
          }
        }
      }

      for (
        const relation
        of relations
      ) {
        findings.push(
          relation.status === "active"
            ? evaluateRelation(
                reasoning,
                relation,
                customEvaluators,
              )
            : createInactiveFinding(
                reasoning,
                relation,
              ),
        );
      }

      const frozenFindings =
        Object.freeze([
          ...findings,
        ]);

      const detectedContradictionIds =
        selectFindingIds(
          frozenFindings,
          "detected",
        );

      const unresolvedContradictionIds =
        selectFindingIds(
          frozenFindings,
          "unresolved",
        );

      const notDetectedContradictionIds =
        selectFindingIds(
          frozenFindings,
          "not-detected",
        );

      const notApplicableContradictionIds =
        selectFindingIds(
          frozenFindings,
          "not-applicable",
        );

      const analysis:
        ContradictionAnalysis = {
          id:
            runtime.createId(
              "contradiction_analysis",
            ),

          type:
            CONTRADICTION_ANALYSIS_TYPE,

          reasoningResultId:
            reasoning.id,

          outcome:
            determineAnalysisOutcome(
              frozenFindings,
            ),

          findings:
            frozenFindings,

          detectedContradictionIds,

          unresolvedContradictionIds,

          notDetectedContradictionIds,

          notApplicableContradictionIds,

          affectedPropositionIds:
            uniqueStrings(
              frozenFindings
                .filter(
                  finding =>
                    finding.outcome
                    === "detected",
                )
                .flatMap(
                  finding => [
                    finding.leftPropositionId,
                    finding.rightPropositionId,
                  ],
                ),
            ),

          evidenceIds:
            uniqueStrings(
              frozenFindings.flatMap(
                finding =>
                  finding.evidenceIds,
              ),
            ),

          assumptionIds:
            uniqueStrings(
              frozenFindings.flatMap(
                finding =>
                  finding.assumptionIds,
              ),
            ),

          unknowns:
            uniqueStrings(
              frozenFindings.flatMap(
                finding =>
                  finding.unknowns,
              ),
            ),

          conflicts:
            uniqueStrings(
              frozenFindings.flatMap(
                finding =>
                  finding.conflicts,
              ),
            ),

          attribution,

          analyzedAt,
        };

      assertContradictionAnalysis(
        analysis,
      );

      return deepFreeze(
        analysis,
      );
    },
  });
}


/**
 * Evaluate one standalone declared relation.
 */
export function evaluateReasoningContradiction(
  reasoning:
    ReasoningResult,

  relation:
    ReasoningContradictionRelation,

  customEvaluators:
    readonly CustomContradictionEvaluator[] = [],
): ReasoningContradictionFinding {
  assertReasoningResult(
    reasoning,
  );

  validateRelations([
    relation,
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

  return relation.status === "active"
    ? evaluateRelation(
        reasoning,
        relation,
        evaluators,
      )
    : createInactiveFinding(
        reasoning,
        relation,
      );
}


/**
 * Construct one intrinsic finding from a proposition already marked as
 * contradicted by the reasoner.
 *
 * Both sides use the same proposition identity because the reasoner
 * retains the conflict on that proposition without necessarily retaining
 * a separately modeled opposing proposition.
 */
function createIntrinsicFinding(
  reasoning:
    ReasoningResult,

  proposition:
    ReasoningProposition,

  runtime:
    ContradictionAnalyzerRuntime,
): ReasoningContradictionFinding {
  const stepIds =
    frozenStrings(
      getReasoningDerivation(
        reasoning,
        proposition.id,
      ).map(
        step =>
          step.id,
      ),
    );

  return deepFreeze({
    id:
      runtime.createId(
        "contradiction",
      ),

    kind:
      "state",

    operator:
      "mutually-exclusive",

    severity:
      "error",

    outcome:
      "detected",

    leftPropositionId:
      proposition.id,

    rightPropositionId:
      proposition.id,

    reason:
      "proposition-state-contradicted",

    leftState:
      proposition.state,

    rightState:
      proposition.state,

    ...(proposition.value !== undefined
      ? {
          leftValue:
            cloneReasoningValue(
              proposition.value,
            ),

          rightValue:
            cloneReasoningValue(
              proposition.value,
            ),
        }
      : {}),

    leftStepIds:
      stepIds,

    rightStepIds:
      stepIds,

    evidenceIds:
      proposition.evidenceIds,

    assumptionIds:
      uniqueStrings([
        ...proposition.assumptionIds,

        ...(proposition.role
          === "assumption"
          ? [
              proposition.id,
            ]
          : []),
      ]),

    unknowns:
      proposition.unknowns,

    conflicts:
      proposition.conflicts,
  });
}


/**
 * Evaluate one declared contradiction relation.
 */
function evaluateRelation(
  reasoning:
    ReasoningResult,

  relation:
    ReasoningContradictionRelation,

  customEvaluators:
    ReadonlyMap<
      string,
      CustomContradictionEvaluator
    >,
): ReasoningContradictionFinding {
  const left =
    getReasoningProposition(
      reasoning,
      relation.leftPropositionId,
    );

  const right =
    getReasoningProposition(
      reasoning,
      relation.rightPropositionId,
    );

  if (
    left === undefined
    || right === undefined
  ) {
    return createMissingPropositionFinding(
      reasoning,
      relation,
      left,
      right,
    );
  }

  if (
    left.state === "unknown"
    || right.state === "unknown"
  ) {
    return createFinding(
      reasoning,
      relation,
      left,
      right,
      "unresolved",
      "contradiction-proposition-unknown",
      [
        ...left.unknowns,
        ...right.unknowns,
      ],
    );
  }

  switch (
    relation.operator
  ) {
    case "mutually-exclusive":
      return createFinding(
        reasoning,
        relation,
        left,
        right,
        left.state === "supported"
          && right.state === "supported"
          ? "detected"
          : "not-detected",
        left.state === "supported"
          && right.state === "supported"
          ? "mutually-exclusive-propositions-supported"
          : "mutual-exclusion-not-observed",
      );

    case "must-equal":
      if (
        left.value === undefined
        || right.value === undefined
      ) {
        return createFinding(
          reasoning,
          relation,
          left,
          right,
          "unresolved",
          "equality-values-missing",
          [
            "Both propositions require explicit values for equality comparison.",
          ],
        );
      }

      return createFinding(
        reasoning,
        relation,
        left,
        right,
        valuesEqual(
          left.value,
          right.value,
        )
          ? "not-detected"
          : "detected",
        valuesEqual(
          left.value,
          right.value,
        )
          ? "required-values-equal"
          : "required-values-not-equal",
      );

    case "must-not-equal":
      if (
        left.value === undefined
        || right.value === undefined
      ) {
        return createFinding(
          reasoning,
          relation,
          left,
          right,
          "unresolved",
          "inequality-values-missing",
          [
            "Both propositions require explicit values for inequality comparison.",
          ],
        );
      }

      return createFinding(
        reasoning,
        relation,
        left,
        right,
        valuesEqual(
          left.value,
          right.value,
        )
          ? "detected"
          : "not-detected",
        valuesEqual(
          left.value,
          right.value,
        )
          ? "required-values-equal"
          : "required-values-not-equal",
      );

    case "negates":
      return createFinding(
        reasoning,
        relation,
        left,
        right,
        left.state === "supported"
          && right.state === "supported"
          ? "detected"
          : "not-detected",
        left.state === "supported"
          && right.state === "supported"
          ? "declared-negations-supported"
          : "declared-negation-not jointly-supported",
      );

    case "custom": {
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
        return createFinding(
          reasoning,
          relation,
          left,
          right,
          "unresolved",
          "custom-contradiction-evaluator-missing",
          [
            `Custom evaluator ${relation.customOperator ?? "unknown"} is unavailable.`,
          ],
        );
      }

      const result =
        evaluator.evaluate({
          relation,
          left,
          right,
        });

      validateCustomResult(
        result,
      );

      return createFinding(
        reasoning,
        relation,
        left,
        right,
        result.outcome,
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
 * Create one relation-based finding.
 */
function createFinding(
  reasoning:
    ReasoningResult,

  relation:
    ReasoningContradictionRelation,

  left:
    ReasoningProposition,

  right:
    ReasoningProposition,

  outcome:
    ReasoningContradictionOutcome,

  reason:
    string,

  additionalUnknowns:
    readonly string[] = [],

  additionalConflicts:
    readonly string[] = [],
): ReasoningContradictionFinding {
  return deepFreeze({
    id:
      relation.id,

    relationId:
      relation.id,

    kind:
      relation.kind,

    operator:
      relation.operator,

    severity:
      relation.severity,

    outcome,

    leftPropositionId:
      left.id,

    rightPropositionId:
      right.id,

    reason,

    leftState:
      left.state,

    rightState:
      right.state,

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
      frozenStrings(
        getReasoningDerivation(
          reasoning,
          left.id,
        ).map(
          step =>
            step.id,
        ),
      ),

    rightStepIds:
      frozenStrings(
        getReasoningDerivation(
          reasoning,
          right.id,
        ).map(
          step =>
            step.id,
        ),
      ),

    evidenceIds:
      uniqueStrings([
        ...relation.evidenceIds,
        ...left.evidenceIds,
        ...right.evidenceIds,
      ]),

    assumptionIds:
      uniqueStrings([
        ...relation.assumptionIds,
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
        ...relation.unknowns,
        ...left.unknowns,
        ...right.unknowns,
        ...additionalUnknowns,
      ]),

    conflicts:
      uniqueStrings([
        ...relation.conflicts,
        ...left.conflicts,
        ...right.conflicts,
        ...additionalConflicts,
      ]),
  });
}


/**
 * Missing proposition references remain unresolved rather than becoming
 * proof that no contradiction exists.
 */
function createMissingPropositionFinding(
  reasoning:
    ReasoningResult,

  relation:
    ReasoningContradictionRelation,

  left:
    ReasoningProposition
    | undefined,

  right:
    ReasoningProposition
    | undefined,
): ReasoningContradictionFinding {
  const placeholder:
    ReasoningProposition = {
      id:
        left?.id
        ?? right?.id
        ?? relation.leftPropositionId,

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
    };

  return createFinding(
    reasoning,
    relation,
    left
      ?? placeholder,
    right
      ?? {
        ...placeholder,
        id:
          relation.rightPropositionId,
      },
    "unresolved",
    "contradiction-proposition-missing",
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
 * Inactive relations are retained as not applicable.
 */
function createInactiveFinding(
  reasoning:
    ReasoningResult,

  relation:
    ReasoningContradictionRelation,
): ReasoningContradictionFinding {
  const left =
    getReasoningProposition(
      reasoning,
      relation.leftPropositionId,
    );

  const right =
    getReasoningProposition(
      reasoning,
      relation.rightPropositionId,
    );

  if (
    left === undefined
    || right === undefined
  ) {
    return createMissingPropositionFinding(
      reasoning,
      relation,
      left,
      right,
    );
  }

  return createFinding(
    reasoning,
    relation,
    left,
    right,
    "not-applicable",
    "contradiction-relation-not-active",
  );
}


/**
 * Validate aggregate analysis.
 */
export function assertContradictionAnalysis(
  value:
    unknown,
): asserts value is ContradictionAnalysis {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw contradictionError(
      "INVALID_CONTRADICTION_ANALYSIS",
      "Contradiction analysis must be an ordinary object.",
    );
  }

  if (
    value.type
    !== CONTRADICTION_ANALYSIS_TYPE
  ) {
    throw contradictionError(
      "INVALID_CONTRADICTION_ANALYSIS_TYPE",
      "Contradiction analysis has an invalid type discriminator.",
      "contradictionAnalysis.type",
    );
  }

  validateRequiredString(
    value.id,
    "contradictionAnalysis.id",
  );

  validateRequiredString(
    value.reasoningResultId,
    "contradictionAnalysis.reasoningResultId",
  );

  if (
    !isContradictionAnalysisOutcome(
      value.outcome,
    )
  ) {
    throw contradictionError(
      "INVALID_CONTRADICTION_ANALYSIS_OUTCOME",
      "Contradiction analysis has an unsupported outcome.",
    );
  }

  validateFindings(
    value.findings,
  );

  validateStringCollection(
    value.detectedContradictionIds,
    "contradictionAnalysis.detectedContradictionIds",
  );

  validateStringCollection(
    value.unresolvedContradictionIds,
    "contradictionAnalysis.unresolvedContradictionIds",
  );

  validateStringCollection(
    value.notDetectedContradictionIds,
    "contradictionAnalysis.notDetectedContradictionIds",
  );

  validateStringCollection(
    value.notApplicableContradictionIds,
    "contradictionAnalysis.notApplicableContradictionIds",
  );

  validateStringCollection(
    value.affectedPropositionIds,
    "contradictionAnalysis.affectedPropositionIds",
  );

  validateStringCollection(
    value.evidenceIds,
    "contradictionAnalysis.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "contradictionAnalysis.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "contradictionAnalysis.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "contradictionAnalysis.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.analyzedAt,
    "contradictionAnalysis.analyzedAt",
  );

  validateAnalysisSemantics(
    value as unknown as
      ContradictionAnalysis,
  );
}


/**
 * Non-throwing analysis guard.
 */
export function isContradictionAnalysis(
  value:
    unknown,
): value is ContradictionAnalysis {
  try {
    assertContradictionAnalysis(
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
export function isReasoningContradictionRelationStatus(
  value:
    unknown,
): value is ReasoningContradictionRelationStatus {
  return includesString(
    REASONING_CONTRADICTION_RELATION_STATUSES,
    value,
  );
}


export function isReasoningContradictionKind(
  value:
    unknown,
): value is ReasoningContradictionKind {
  return includesString(
    REASONING_CONTRADICTION_KINDS,
    value,
  );
}


export function isReasoningContradictionOperator(
  value:
    unknown,
): value is ReasoningContradictionOperator {
  return includesString(
    REASONING_CONTRADICTION_OPERATORS,
    value,
  );
}


export function isReasoningContradictionSeverity(
  value:
    unknown,
): value is ReasoningContradictionSeverity {
  return includesString(
    REASONING_CONTRADICTION_SEVERITIES,
    value,
  );
}


export function isReasoningContradictionOutcome(
  value:
    unknown,
): value is ReasoningContradictionOutcome {
  return includesString(
    REASONING_CONTRADICTION_OUTCOMES,
    value,
  );
}


export function isContradictionAnalysisOutcome(
  value:
    unknown,
): value is ContradictionAnalysisOutcome {
  return includesString(
    CONTRADICTION_ANALYSIS_OUTCOMES,
    value,
  );
}


/**
 * Analysis helpers.
 */
export function hasDetectedContradiction(
  analysis:
    ContradictionAnalysis,
): boolean {
  assertContradictionAnalysis(
    analysis,
  );

  return analysis.detectedContradictionIds
    .length > 0;
}


export function hasCriticalContradiction(
  analysis:
    ContradictionAnalysis,
): boolean {
  assertContradictionAnalysis(
    analysis,
  );

  return analysis.findings.some(
    finding =>
      finding.outcome === "detected"
      && finding.severity
        === "critical",
  );
}


export function hasUnresolvedContradiction(
  analysis:
    ContradictionAnalysis,
): boolean {
  assertContradictionAnalysis(
    analysis,
  );

  return (
    analysis.outcome === "unresolved"
    || analysis.unresolvedContradictionIds
      .length > 0
    || analysis.unknowns.length > 0
  );
}


export function getContradictionFinding(
  analysis:
    ContradictionAnalysis,

  contradictionId:
    ReasoningContradictionId,
): ReasoningContradictionFinding
  | undefined {
  assertContradictionAnalysis(
    analysis,
  );

  validateRequiredString(
    contradictionId,
    "contradictionId",
  );

  return analysis.findings.find(
    finding =>
      finding.id
      === contradictionId,
  );
}


/**
 * Return all detected findings affecting a proposition.
 */
export function getPropositionContradictions(
  analysis:
    ContradictionAnalysis,

  propositionId:
    ReasoningPropositionId,
): readonly ReasoningContradictionFinding[] {
  assertContradictionAnalysis(
    analysis,
  );

  validateRequiredString(
    propositionId,
    "propositionId",
  );

  return Object.freeze(
    analysis.findings.filter(
      finding =>
        finding.outcome === "detected"
        && (
          finding.leftPropositionId
            === propositionId
          || finding.rightPropositionId
            === propositionId
        ),
    ),
  );
}


/**
 * Determine aggregate analysis outcome.
 */
function determineAnalysisOutcome(
  findings:
    readonly ReasoningContradictionFinding[],
): ContradictionAnalysisOutcome {
  if (
    findings.some(
      finding =>
        finding.outcome
        === "detected",
    )
  ) {
    return "contradicted";
  }

  if (
    findings.some(
      finding =>
        finding.outcome
        === "unresolved",
    )
  ) {
    return "unresolved";
  }

  if (
    findings.length === 0
    || findings.every(
      finding =>
        finding.outcome
        === "not-applicable",
    )
  ) {
    return "not-applicable";
  }

  return "consistent";
}


/**
 * Validate analyzer options.
 */
function validateOptions(
  options:
    CreateContradictionAnalyzerOptions,
): void {
  if (
    !isOrdinaryRecord(
      options,
    )
  ) {
    throw contradictionError(
      "INVALID_CONTRADICTION_ANALYZER_OPTIONS",
      "Contradiction analyzer options must be an ordinary object.",
    );
  }

  validateAttribution(
    options.attribution,
  );

  if (
    options.includeIntrinsicContradictions
    !== undefined
    && typeof options
      .includeIntrinsicContradictions
    !== "boolean"
  ) {
    throw contradictionError(
      "INVALID_CONTRADICTION_FIELD",
      "includeIntrinsicContradictions must be boolean.",
    );
  }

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
 * Validate contradiction relations.
 */
function validateRelations(
  value:
    unknown,
): asserts value is readonly ReasoningContradictionRelation[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw contradictionError(
      "INVALID_REASONING_CONTRADICTIONS",
      "Contradiction relations must be an array.",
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
      throw contradictionError(
        "INVALID_REASONING_CONTRADICTION",
        "Contradiction relation must be an ordinary object.",
      );
    }

    validateRequiredString(
      relation.id,
      "reasoningContradiction.id",
    );

    if (
      !isReasoningContradictionRelationStatus(
        relation.status,
      )
    ) {
      throw contradictionError(
        "INVALID_REASONING_CONTRADICTION_STATUS",
        "Contradiction relation has an unsupported status.",
      );
    }

    if (
      !isReasoningContradictionKind(
        relation.kind,
      )
    ) {
      throw contradictionError(
        "INVALID_REASONING_CONTRADICTION_KIND",
        "Contradiction relation has an unsupported kind.",
      );
    }

    if (
      !isReasoningContradictionOperator(
        relation.operator,
      )
    ) {
      throw contradictionError(
        "INVALID_REASONING_CONTRADICTION_OPERATOR",
        "Contradiction relation has an unsupported operator.",
      );
    }

    if (
      relation.customOperator
      !== undefined
    ) {
      validateStructuralName(
        relation.customOperator,
        "reasoningContradiction.customOperator",
      );
    }

    validateRequiredString(
      relation.leftPropositionId,
      "reasoningContradiction.leftPropositionId",
    );

    validateRequiredString(
      relation.rightPropositionId,
      "reasoningContradiction.rightPropositionId",
    );

    if (
      !isReasoningContradictionSeverity(
        relation.severity,
      )
    ) {
      throw contradictionError(
        "INVALID_REASONING_CONTRADICTION_SEVERITY",
        "Contradiction relation has unsupported severity.",
      );
    }

    validateRequiredString(
      relation.description,
      "reasoningContradiction.description",
    );

    validateRequiredString(
      relation.rationale,
      "reasoningContradiction.rationale",
    );

    validateStringCollection(
      relation.evidenceIds,
      "reasoningContradiction.evidenceIds",
    );

    validateStringCollection(
      relation.assumptionIds,
      "reasoningContradiction.assumptionIds",
    );

    validateStringCollection(
      relation.unknowns,
      "reasoningContradiction.unknowns",
    );

    validateStringCollection(
      relation.conflicts,
      "reasoningContradiction.conflicts",
    );

    validateRelationSemantics(
      relation as unknown as
        ReasoningContradictionRelation,
    );

    identifiers.push(
      relation.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "reasoningContradictions",
  );
}


/**
 * Validate relation semantics.
 */
function validateRelationSemantics(
  relation:
    ReasoningContradictionRelation,
): void {
  if (
    relation.leftPropositionId
    === relation.rightPropositionId
  ) {
    throw contradictionError(
      "SELF_CONTRADICTION_RELATION",
      "Declared contradiction relation requires two distinct propositions.",
    );
  }

  const custom =
    relation.kind === "custom"
    || relation.operator === "custom";

  if (
    custom
    && relation.customOperator
      === undefined
  ) {
    throw contradictionError(
      "CUSTOM_CONTRADICTION_WITHOUT_OPERATOR",
      "Custom contradiction requires a custom operator name.",
    );
  }

  if (
    !custom
    && relation.customOperator
      !== undefined
  ) {
    throw contradictionError(
      "NONCUSTOM_CONTRADICTION_WITH_CUSTOM_OPERATOR",
      "Only custom contradictions may declare customOperator.",
    );
  }

  if (
    relation.kind === "unknown"
    && relation.unknowns.length
      === 0
  ) {
    throw contradictionError(
      "UNKNOWN_CONTRADICTION_WITHOUT_UNKNOWN",
      "Unknown contradiction kind requires an explicit unknown.",
    );
  }

  if (
    relation.severity === "unknown"
    && relation.unknowns.length
      === 0
  ) {
    throw contradictionError(
      "UNKNOWN_CONTRADICTION_SEVERITY_WITHOUT_UNKNOWN",
      "Unknown contradiction severity requires an explicit unknown.",
    );
  }
}


/**
 * Validate custom evaluators.
 */
function validateCustomEvaluators(
  value:
    unknown,
): asserts value is readonly CustomContradictionEvaluator[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw contradictionError(
      "INVALID_CUSTOM_CONTRADICTION_EVALUATORS",
      "Custom contradiction evaluators must be an array.",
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
      throw contradictionError(
        "INVALID_CUSTOM_CONTRADICTION_EVALUATOR",
        "Custom contradiction evaluator is invalid.",
      );
    }

    validateStructuralName(
      evaluator.name,
      "customContradictionEvaluator.name",
    );

    names.push(
      evaluator.name,
    );
  }

  assertUniqueStrings(
    names,
    "customContradictionEvaluators",
  );
}


/**
 * Validate a custom result.
 */
function validateCustomResult(
  value:
    unknown,
): asserts value is {
  readonly outcome:
    "detected"
    | "not-detected"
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
      value.outcome !== "detected"
      && value.outcome !== "not-detected"
      && value.outcome !== "unresolved"
    )
  ) {
    throw contradictionError(
      "INVALID_CUSTOM_CONTRADICTION_RESULT",
      "Custom contradiction evaluator returned an invalid result.",
    );
  }

  validateRequiredString(
    value.reason,
    "customContradictionResult.reason",
  );

  if (
    value.unknowns !== undefined
  ) {
    validateStringCollection(
      value.unknowns,
      "customContradictionResult.unknowns",
    );
  }

  if (
    value.conflicts !== undefined
  ) {
    validateStringCollection(
      value.conflicts,
      "customContradictionResult.conflicts",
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
    throw contradictionError(
      "UNRESOLVED_CUSTOM_CONTRADICTION_WITHOUT_STRUCTURE",
      "Unresolved custom contradiction requires an unknown or conflict.",
    );
  }
}


/**
 * Validate finding collection.
 */
function validateFindings(
  value:
    unknown,
): asserts value is readonly ReasoningContradictionFinding[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw contradictionError(
      "INVALID_CONTRADICTION_FINDINGS",
      "Contradiction findings must be an array.",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const finding
    of value
  ) {
    if (
      !isOrdinaryRecord(
        finding,
      )
    ) {
      throw contradictionError(
        "INVALID_CONTRADICTION_FINDING",
        "Contradiction finding must be an ordinary object.",
      );
    }

    validateRequiredString(
      finding.id,
      "contradictionFinding.id",
    );

    if (
      finding.relationId
      !== undefined
    ) {
      validateRequiredString(
        finding.relationId,
        "contradictionFinding.relationId",
      );
    }

    if (
      !isReasoningContradictionKind(
        finding.kind,
      )
      || !isReasoningContradictionOperator(
        finding.operator,
      )
      || !isReasoningContradictionSeverity(
        finding.severity,
      )
      || !isReasoningContradictionOutcome(
        finding.outcome,
      )
    ) {
      throw contradictionError(
        "INVALID_CONTRADICTION_FINDING",
        "Contradiction finding contains unsupported vocabulary.",
      );
    }

    validateRequiredString(
      finding.leftPropositionId,
      "contradictionFinding.leftPropositionId",
    );

    validateRequiredString(
      finding.rightPropositionId,
      "contradictionFinding.rightPropositionId",
    );

    validateRequiredString(
      finding.reason,
      "contradictionFinding.reason",
    );

    validateStringCollection(
      finding.leftStepIds,
      "contradictionFinding.leftStepIds",
    );

    validateStringCollection(
      finding.rightStepIds,
      "contradictionFinding.rightStepIds",
    );

    validateStringCollection(
      finding.evidenceIds,
      "contradictionFinding.evidenceIds",
    );

    validateStringCollection(
      finding.assumptionIds,
      "contradictionFinding.assumptionIds",
    );

    validateStringCollection(
      finding.unknowns,
      "contradictionFinding.unknowns",
    );

    validateStringCollection(
      finding.conflicts,
      "contradictionFinding.conflicts",
    );

    if (
      finding.outcome === "unresolved"
      && finding.unknowns.length === 0
      && finding.conflicts.length === 0
    ) {
      throw contradictionError(
        "UNRESOLVED_CONTRADICTION_WITHOUT_STRUCTURE",
        "Unresolved contradiction requires an unknown or conflict.",
      );
    }

    identifiers.push(
      finding.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "contradictionAnalysis.findings",
  );
}


/**
 * Validate aggregate semantics.
 */
function validateAnalysisSemantics(
  analysis:
    ContradictionAnalysis,
): void {
  const findingIds =
    new Set(
      analysis.findings.map(
        finding =>
          finding.id,
      ),
    );

  const partitioned =
    [
      ...analysis
        .detectedContradictionIds,
      ...analysis
        .unresolvedContradictionIds,
      ...analysis
        .notDetectedContradictionIds,
      ...analysis
        .notApplicableContradictionIds,
    ];

  if (
    partitioned.length
    !== findingIds.size
    || new Set(
      partitioned,
    ).size !== partitioned.length
    || partitioned.some(
      identifier =>
        !findingIds.has(
          identifier,
        ),
    )
  ) {
    throw contradictionError(
      "INVALID_CONTRADICTION_FINDING_PARTITION",
      "Outcome collections must partition all contradiction findings exactly once.",
    );
  }

  const expected =
    determineAnalysisOutcome(
      analysis.findings,
    );

  if (
    analysis.outcome !== expected
  ) {
    throw contradictionError(
      "CONTRADICTION_ANALYSIS_OUTCOME_MISMATCH",
      "Aggregate contradiction outcome does not match its findings.",
    );
  }
}


/**
 * Select finding identifiers by outcome.
 */
function selectFindingIds(
  findings:
    readonly ReasoningContradictionFinding[],

  outcome:
    ReasoningContradictionOutcome,
): readonly ReasoningContradictionId[] {
  return frozenStrings(
    findings
      .filter(
        finding =>
          finding.outcome === outcome,
      )
      .map(
        finding =>
          finding.id,
      ),
  );
}


/**
 * Structural value comparison.
 */
function valuesEqual(
  first:
    ReasoningValue,

  second:
    ReasoningValue,
): boolean {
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
 * Contradiction structural failure vocabulary.
 *
 * Detected, not-detected, unresolved, and not-applicable are ordinary
 * analysis outcomes rather than exceptions.
 */
export type ContradictionErrorCode =
  | "INVALID_CONTRADICTION_ANALYZER_OPTIONS"
  | "INVALID_CUSTOM_CONTRADICTION_EVALUATORS"
  | "INVALID_CUSTOM_CONTRADICTION_EVALUATOR"
  | "INVALID_CUSTOM_CONTRADICTION_RESULT"
  | "UNRESOLVED_CUSTOM_CONTRADICTION_WITHOUT_STRUCTURE"
  | "INVALID_REASONING_CONTRADICTIONS"
  | "INVALID_REASONING_CONTRADICTION"
  | "INVALID_REASONING_CONTRADICTION_STATUS"
  | "INVALID_REASONING_CONTRADICTION_KIND"
  | "INVALID_REASONING_CONTRADICTION_OPERATOR"
  | "INVALID_REASONING_CONTRADICTION_SEVERITY"
  | "SELF_CONTRADICTION_RELATION"
  | "CUSTOM_CONTRADICTION_WITHOUT_OPERATOR"
  | "NONCUSTOM_CONTRADICTION_WITH_CUSTOM_OPERATOR"
  | "UNKNOWN_CONTRADICTION_WITHOUT_UNKNOWN"
  | "UNKNOWN_CONTRADICTION_SEVERITY_WITHOUT_UNKNOWN"
  | "INVALID_CONTRADICTION_ANALYSIS"
  | "INVALID_CONTRADICTION_ANALYSIS_TYPE"
  | "INVALID_CONTRADICTION_ANALYSIS_OUTCOME"
  | "INVALID_CONTRADICTION_FINDINGS"
  | "INVALID_CONTRADICTION_FINDING"
  | "UNRESOLVED_CONTRADICTION_WITHOUT_STRUCTURE"
  | "INVALID_CONTRADICTION_FINDING_PARTITION"
  | "CONTRADICTION_ANALYSIS_OUTCOME_MISMATCH"
  | "INVALID_CONTRADICTION_ATTRIBUTION"
  | "INVALID_CONTRADICTION_TIMESTAMP"
  | "INVALID_CONTRADICTION_FIELD"
  | "DUPLICATE_CONTRADICTION_VALUE";


export interface ContradictionErrorOptions {
  readonly code:
    ContradictionErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical structural contradiction failure.
 */
export class ContradictionError
  extends Error {

  readonly code:
    ContradictionErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      ContradictionErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "ContradictionError";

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


function contradictionError(
  code:
    ContradictionErrorCode,

  message:
    string,

  path?:
    string,
): ContradictionError {
  return new ContradictionError({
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
    throw contradictionError(
      "INVALID_CONTRADICTION_ATTRIBUTION",
      "Contradiction attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "contradictionAttribution.observerContextId",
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
        "contradictionAttribution",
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
      ContradictionAnalyzerRuntime
    >
    | undefined,
): ContradictionAnalyzerRuntime {
  const runtime:
    ContradictionAnalyzerRuntime = {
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
    "contradictionAnalyzer.runtime.now",
  );

  validateRequiredString(
    runtime.createId(
      "contradiction_analysis",
    ),
    "contradictionAnalyzer.runtime.createId",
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
    throw contradictionError(
      "INVALID_CONTRADICTION_FIELD",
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
    throw contradictionError(
      "INVALID_CONTRADICTION_FIELD",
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
    throw contradictionError(
      "INVALID_CONTRADICTION_FIELD",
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
    throw contradictionError(
      "INVALID_CONTRADICTION_TIMESTAMP",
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
      throw contradictionError(
        "DUPLICATE_CONTRADICTION_VALUE",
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
