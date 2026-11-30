/**
 * NIMMS / SAI
 * RESOLVE operator.
 *
 * RESOLVE evaluates explicitly admitted candidates against explicitly
 * declared criteria and preserves the resulting bounded disposition as
 * a canonical DecisionRecord.
 *
 * It performs:
 *
 *   candidates
 *       +
 *   resolution mode
 *       +
 *   explicit criteria
 *       +
 *   admitted evidence
 *       +
 *   optional review
 *       ↓
 *   DecisionRecord
 *
 * RESOLVE may:
 *
 *   - select one or more candidates;
 *   - reconcile candidates into a declared resulting candidate;
 *   - preserve multiple branches;
 *   - defer resolution;
 *   - reject candidates;
 *   - recommend candidates;
 *   - retain unresolved candidates, conflicts, and unknowns.
 *
 * It does NOT:
 *
 *   - prove a selected candidate true;
 *   - execute a selected candidate;
 *   - stabilize a decision;
 *   - create branch records implicitly;
 *   - erase rejected candidates;
 *   - invent criteria;
 *   - invent candidate evidence;
 *   - silently collapse unresolved structure;
 *   - grant authority;
 *   - classify OpenRisk;
 *   - persist the resulting record.
 *
 * Core invariants:
 *
 *   resolved        != universally true
 *   selected        != stabilized
 *   selected        != executed
 *   recommended     != authorized
 *   rejected        != erased
 *   deferred        != failed
 *   branched        != unresolved failure
 *   inconclusive    != runtime failure
 *   review complete != review approved
 *   output created  != output persisted
 */

import type {
  CreateDecisionReviewInput,
  DecisionCandidateDisposition,
  DecisionCandidateResult,
  DecisionEpistemicStatus,
  DecisionMode,
  DecisionRecord,
} from "../records/decision";

import {
  createDecisionRecord,
  isDecisionCandidateDisposition,
  isDecisionEpistemicStatus,
  isDecisionMode,
  isDecisionReviewOutcome,
  isDecisionReviewStatus,
} from "../records/decision";

import type {
  SaiRecordType,
} from "../vocabulary";

import {
  isSaiRecordType,
} from "../vocabulary";

import type {
  SaiOperator,
  SaiOperatorRequest,
  SaiOperatorResult,
  SaiOperatorRuntime,
} from "./operator";

import {
  canOperatorConsumeRecord,
  completeOperatorResult,
  createOperatorOutputRecord,
  createSaiOperator,
  findOperatorInputRecord,
  rejectOperatorResult,
} from "./operator";


/**
 * Canonical operator identity.
 */
export const RESOLVE_OPERATOR =
  "RESOLVE" as const;


/**
 * Candidate presented to RESOLVE.
 *
 * Candidate identity and evidence remain explicit. Candidate content is
 * retrieved outside this operator through the request's declared record
 * boundary.
 */
export interface ResolutionCandidate {
  readonly id:
    string;

  readonly type?:
    SaiRecordType;

  readonly label?:
    string;

  readonly branchId?:
    string;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Explicit criterion supplied to RESOLVE.
 *
 * RESOLVE does not invent these criteria.
 */
export interface ResolutionCriterion {
  readonly id:
    string;

  readonly description:
    string;

  readonly required:
    boolean;
}


/**
 * Candidate result returned by the injected evaluator.
 */
export interface ResolutionCandidateResult {
  readonly candidateId:
    string;

  readonly disposition:
    DecisionCandidateDisposition;

  readonly evidenceIds:
    readonly string[];

  readonly criterionIds:
    readonly string[];

  readonly rationale?:
    string;

  readonly branchId?:
    string;
}


/**
 * Evaluation returned by the resolution evaluator.
 *
 * The evaluator owns domain-specific reasoning. The operator validates
 * attribution, declared identifiers, and structural consistency.
 */
export interface ResolutionEvaluation {
  readonly candidates:
    readonly ResolutionCandidateResult[];

  readonly conflicts:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conditions:
    readonly string[];

  readonly resultingCandidateId?:
    string;

  readonly rationale?:
    string;
}


/**
 * Input provided to the domain-specific resolution evaluator.
 */
export interface ResolutionEvaluationInput {
  readonly mode:
    DecisionMode;

  readonly candidates:
    readonly ResolutionCandidate[];

  readonly criteria:
    readonly ResolutionCriterion[];

  readonly evidenceIds:
    readonly string[];

  readonly request:
    ResolveRequest;
}


/**
 * Domain-specific resolution evaluator.
 *
 * The evaluator must not:
 *
 *   - mutate request structures;
 *   - introduce undeclared candidates;
 *   - introduce undeclared criteria;
 *   - consume undeclared evidence;
 *   - create or persist branch records;
 *   - grant authority;
 *   - invoke provider capabilities implicitly.
 */
export interface ResolutionEvaluator {
  evaluate(
    input:
      ResolutionEvaluationInput,
  ):
    | ResolutionEvaluation
    | Promise<ResolutionEvaluation>;
}


/**
 * Review declaration retained by the resulting decision.
 */
export type ResolutionReview =
  CreateDecisionReviewInput;


/**
 * RESOLVE request input.
 */
export interface ResolveInput {
  readonly mode:
    DecisionMode;

  readonly candidates:
    readonly ResolutionCandidate[];

  readonly criteria:
    readonly ResolutionCriterion[];

  /**
   * Evidence available to the evaluator in addition to
   * candidate-specific evidence.
   */
  readonly evidenceIds?:
    readonly string[];

  readonly epistemicStatus:
    DecisionEpistemicStatus;

  readonly review:
    ResolutionReview;

  readonly effectiveAt?:
    string;

  readonly expiresAt?:
    string;

  readonly sourceOperationIds?:
    readonly string[];

  readonly supersedesDecisionIds?:
    readonly string[];

  readonly labels?:
    readonly string[];

  readonly decisionId?:
    string;

  readonly lineageRecordId?:
    string;
}


/**
 * Successful RESOLVE output.
 *
 * Branch identifiers are references only. BranchRecord creation belongs
 * to a separate explicit boundary.
 */
export interface ResolveOutput {
  readonly decision:
    DecisionRecord;

  readonly branchIds:
    readonly string[];

  readonly persisted:
    false;
}


/**
 * Structurally rejected RESOLVE output.
 *
 * This represents an explicit resolution rejection, not malformed input
 * or runtime failure.
 */
export interface RejectedResolveOutput {
  readonly decision?:
    DecisionRecord;

  readonly reason:
    string;

  readonly persisted:
    false;
}


/**
 * Specialized request and result.
 */
export type ResolveRequest =
  SaiOperatorRequest<ResolveInput>
  & {
    readonly operator:
      typeof RESOLVE_OPERATOR;
  };


export type ResolveOutputValue =
  | ResolveOutput
  | RejectedResolveOutput;


export type ResolveResult =
  SaiOperatorResult<ResolveOutputValue>;


/**
 * Canonical RESOLVE operator.
 */
export type ResolveOperator =
  SaiOperator<
    typeof RESOLVE_OPERATOR,
    ResolveInput,
    ResolveOutputValue
  >;


/**
 * Operator construction options.
 *
 * An evaluator is required because the kernel cannot invent
 * domain-specific resolution criteria or candidate dispositions.
 */
export interface CreateResolveOperatorOptions {
  readonly evaluator:
    ResolutionEvaluator;
}


/**
 * Create the canonical RESOLVE operator.
 */
export function createResolveOperator(
  options:
    CreateResolveOperatorOptions,
): ResolveOperator {
  validateOptions(
    options,
  );

  return createSaiOperator({
    name:
      RESOLVE_OPERATOR,

    async execute(
      request:
        ResolveRequest,

      runtime:
        SaiOperatorRuntime,
    ): Promise<ResolveResult> {
      validateResolveRequest(
        request,
      );

      const candidates =
        request.input.candidates.map(
          candidate =>
            normalizeCandidate(
              candidate,
              request,
            ),
        );

      const evidenceIds =
        uniqueStrings([
          ...(request.input
            .evidenceIds
          ?? []),

          ...candidates.flatMap(
            candidate =>
              candidate.evidenceIds,
          ),
        ]);

      const consumedRecordIds =
        uniqueStrings([
          ...candidates.map(
            candidate =>
              candidate.id,
          ),

          ...evidenceIds,
        ]);

      for (
        const identifier
        of consumedRecordIds
      ) {
        if (
          !canOperatorConsumeRecord(
            request,
            identifier,
          )
        ) {
          throw resolveError(
            "RESOLVE_INPUT_NOT_AVAILABLE",
            `RESOLVE input "${identifier}" is outside the admitted evidence boundary.`,
            request,
            "input",
            [
              identifier,
            ],
          );
        }
      }

      const evaluation =
        await options.evaluator
          .evaluate(
            Object.freeze({
              mode:
                request.input.mode,

              candidates:
                Object.freeze([
                  ...candidates,
                ]),

              criteria:
                freezeCriteria(
                  request.input.criteria,
                ),

              evidenceIds:
                frozenStrings(
                  evidenceIds,
                ),

              request,
            }),
          );

      const normalizedEvaluation =
        validateAndFreezeEvaluation(
          evaluation,
          request,
          candidates,
          evidenceIds,
        );

      const decisionId =
        request.input.decisionId
        ?? runtime.createId(
          "decision",
        );

      const lineageRecordId =
        request.input.lineageRecordId
        ?? runtime.createId(
          "lineage",
        );

      validateRequiredString(
        decisionId,
        "input.decisionId",
        request,
      );

      validateRequiredString(
        lineageRecordId,
        "input.lineageRecordId",
        request,
      );

      if (
        decisionId
        === lineageRecordId
      ) {
        throw resolveError(
          "RESOLUTION_LINEAGE_ID_COLLISION",
          "Decision and lineage records must have distinct identifiers.",
          request,
          "input.lineageRecordId",
          [
            decisionId,
          ],
        );
      }

      const decidedAt =
        runtime.now();

      validateTimestamp(
        decidedAt,
        "runtime.now()",
        request,
      );

      if (
        Date.parse(
          decidedAt,
        )
        < Date.parse(
          request.requestedAt,
        )
      ) {
        throw resolveError(
          "RESOLVE_COMPLETED_BEFORE_REQUEST",
          "RESOLVE completion cannot precede its request.",
          request,
          "runtime.now()",
        );
      }

      const decisionStatus =
        deriveDecisionStatus(
          request.input.mode,
          normalizedEvaluation,
          request.input.review,
        );

      const selectedCandidateIds =
        candidateIdsWithDisposition(
          normalizedEvaluation.candidates,
          "selected",
        );

      const recommendedCandidateIds =
        candidateIdsWithDisposition(
          normalizedEvaluation.candidates,
          "recommended",
        );

      const rejectedCandidateIds =
        candidateIdsWithDisposition(
          normalizedEvaluation.candidates,
          "rejected",
        );

      const preservedCandidateIds =
        candidateIdsWithDisposition(
          normalizedEvaluation.candidates,
          "preserved",
        );

      const branchIds =
        uniqueStrings(
          normalizedEvaluation
            .candidates
            .map(
              candidate =>
                candidate.branchId,
            )
            .filter(
              (
                branchId,
              ): branchId is string =>
                branchId
                !== undefined,
            ),
        );

      const candidateResults:
        readonly DecisionCandidateResult[] =
        Object.freeze(
          normalizedEvaluation
            .candidates
            .map(
              result => {
                const candidate =
                  candidates.find(
                    item =>
                      item.id
                      === result
                        .candidateId,
                  );

                if (
                  candidate === undefined
                ) {
                  throw resolveError(
                    "UNKNOWN_RESOLUTION_CANDIDATE",
                    `Resolution references unknown candidate "${result.candidateId}".`,
                    request,
                    "evaluation.candidates",
                    [
                      result.candidateId,
                    ],
                  );
                }

                return Object.freeze({
                  candidateId:
                    result.candidateId,

                  ...(candidate.type
                    !== undefined
                    ? {
                        type:
                          candidate.type,
                      }
                    : {}),

                  ...(candidate.label
                    !== undefined
                    ? {
                        label:
                          candidate.label,
                      }
                    : {}),

                  disposition:
                    result.disposition,

                  evidenceIds:
                    result.evidenceIds,

                  criterionIds:
                    result.criterionIds,

                  ...(result.rationale
                    !== undefined
                    ? {
                        rationale:
                          result.rationale,
                      }
                    : {}),

                  ...(result.branchId
                    !== undefined
                    ? {
                        branchId:
                          result.branchId,
                      }
                    : {}),
                });
              },
            ),
        );

      const decision =
        createDecisionRecord({
          id:
            decisionId,

          status:
            decisionStatus,

          mode:
            request.input.mode,

          epistemicStatus:
            request.input
              .epistemicStatus,

          objectiveId:
            request.context
              .objective.id,

          candidates:
            candidateResults,

          selectedCandidateIds,

          recommendedCandidateIds,

          rejectedCandidateIds,

          preservedCandidateIds,

          ...(normalizedEvaluation
            .resultingCandidateId
            !== undefined
            ? {
                resultingCandidateId:
                  normalizedEvaluation
                    .resultingCandidateId,
              }
            : {}),

          conflicts:
            normalizedEvaluation
              .conflicts,

          unknowns:
            normalizedEvaluation
              .unknowns,

          conditions:
            normalizedEvaluation
              .conditions,

          ...(normalizedEvaluation
            .rationale
            !== undefined
            ? {
                rationale:
                  normalizedEvaluation
                    .rationale,
              }
            : {}),

          review:
            request.input.review,

          ...(request.input
            .effectiveAt
            !== undefined
            ? {
                effectiveAt:
                  request.input
                    .effectiveAt,
              }
            : {}),

          ...(request.input
            .expiresAt
            !== undefined
            ? {
                expiresAt:
                  request.input.expiresAt,
              }
            : {}),

          decidedAt,

          labels:
            mergeUniqueStrings(
              request.context.labels,
              request.input.labels
              ?? [],
            ),

          lineage: {
            recordId:
              lineageRecordId,

            operationId:
              request.id,

            operator:
              RESOLVE_OPERATOR,

            contextId:
              request.context.id,

            parents:
              candidates.map(
                candidate =>
                  Object.freeze({
                    id:
                      candidate.id,

                    relation:
                      "resolved-from"
                      as const,
                  }),
              ),

            sourceOperationIds:
              request.input
                .sourceOperationIds
              ?? [],

            candidateIds:
              candidates.map(
                candidate =>
                  candidate.id,
              ),

            supersedes:
              request.input
                .supersedesDecisionIds
              ?? [],

            supersededBy:
              [],

            preservedBranchIds:
              branchIds,
          },
        });

      const outputEvidenceIds =
        uniqueStrings([
          ...evidenceIds,

          ...normalizedEvaluation
            .candidates
            .flatMap(
              candidate =>
                candidate.evidenceIds,
            ),
        ]);

      const outputRecord =
        createOperatorOutputRecord({
          id:
            decision.id,

          type:
            decision.type,

          epistemicStatus:
            decision
              .epistemicStatus,

          content:
            decision,

          parentIds:
            candidates.map(
              candidate =>
                candidate.id,
            ),

          evidenceIds:
            outputEvidenceIds,
        });

      return completeOperatorResult(
        request,
        runtime,
        {
          outcome:
            deriveKernelOutcome(
              request.input.mode,
              decision,
            ),

          output:
            Object.freeze({
              decision,

              branchIds,

              persisted:
                false as const,
            }),

          outputRecords: [
            outputRecord,
          ],

          consumedRecordIds,

          unknowns:
            decision.unknowns,

          conflicts:
            decision.conflicts,
        },
      );
    },
  });
}


/**
 * Produce an explicit rejected RESOLVE result without manufacturing a
 * malformed DecisionRecord.
 *
 * Use this only when rejection occurs before a canonical decision can be
 * created. A normal `mode: "reject"` resolution should still produce a
 * DecisionRecord.
 */
export function rejectResolution(
  request:
    ResolveRequest,

  runtime:
    SaiOperatorRuntime,

  input: {
    readonly reason:
      string;

    readonly consumedRecordIds?:
      readonly string[];

    readonly unknowns?:
      readonly string[];

    readonly conflicts?:
      readonly string[];
  },
): ResolveResult {
  validateRequiredString(
    input.reason,
    "rejection.reason",
    request,
  );

  return rejectOperatorResult(
    request,
    runtime,
    {
      output:
        Object.freeze({
          reason:
            input.reason,

          persisted:
            false as const,
        }),

      consumedRecordIds:
        input.consumedRecordIds
        ?? [],

      unknowns:
        input.unknowns
        ?? [],

      conflicts:
        input.conflicts
        ?? [],
    },
  );
}


/**
 * Derive the canonical decision lifecycle.
 *
 * Deferred mode always produces deferred status.
 *
 * Any retained conflict, unknown, condition, pending review, or required
 * review produces conditionally-decided status.
 *
 * Otherwise the decision is fully decided.
 */
export function deriveDecisionStatus(
  mode:
    DecisionMode,

  evaluation:
    ResolutionEvaluation,

  review:
    ResolutionReview,
):
  | "decided"
  | "conditionally-decided"
  | "deferred" {
  if (
    mode === "defer"
  ) {
    return "deferred";
  }

  if (
    evaluation.conflicts.length > 0
    || evaluation.unknowns.length > 0
    || evaluation.conditions.length > 0
    || review.status === "required"
    || review.status === "pending"
  ) {
    return "conditionally-decided";
  }

  return "decided";
}


/**
 * Runtime guards.
 */
export function isResolutionCandidate(
  value:
    unknown,
): value is ResolutionCandidate {
  try {
    validateCandidateWithoutRequest(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate operator construction.
 */
function validateOptions(
  options:
    CreateResolveOperatorOptions,
): void {
  if (
    !isOrdinaryRecord(
      options,
    )
    || !isOrdinaryRecord(
      options.evaluator,
    )
    || typeof options.evaluator
      .evaluate
    !== "function"
  ) {
    throw new ResolveOperatorError({
      code:
        "INVALID_RESOLUTION_EVALUATOR",

      message:
        "RESOLVE requires an evaluator with evaluate().",
    });
  }
}


/**
 * Validate the RESOLVE request.
 */
function validateResolveRequest(
  request:
    ResolveRequest,
): void {
  if (
    !isOrdinaryRecord(
      request.input,
    )
  ) {
    throw resolveError(
      "INVALID_RESOLVE_INPUT",
      "RESOLVE input must be an ordinary object.",
      request,
      "input",
    );
  }

  if (
    !isDecisionMode(
      request.input.mode,
    )
  ) {
    throw resolveError(
      "INVALID_RESOLUTION_MODE",
      "RESOLVE has an unsupported mode.",
      request,
      "input.mode",
    );
  }

  validateCandidates(
    request.input.candidates,
    request,
  );

  validateCriteria(
    request.input.criteria,
    request,
  );

  validateStringCollection(
    request.input.evidenceIds
    ?? [],
    "input.evidenceIds",
    request,
  );

  validateStringCollection(
    request.input.sourceOperationIds
    ?? [],
    "input.sourceOperationIds",
    request,
  );

  validateStringCollection(
    request.input
      .supersedesDecisionIds
    ?? [],
    "input.supersedesDecisionIds",
    request,
  );

  assertNoOverlap(
    request.input.evidenceIds
    ?? [],
    request.context
      .evidence
      .excluded,
    "RESOLVE evidence cannot be explicitly excluded.",
    request,
    "input.evidenceIds",
  );

  if (
    !isDecisionEpistemicStatus(
      request.input
        .epistemicStatus,
    )
  ) {
    throw resolveError(
      "INVALID_RESOLUTION_EPISTEMIC_STATUS",
      "RESOLVE has an unsupported epistemic status.",
      request,
      "input.epistemicStatus",
    );
  }

  if (
    request.context
      .epistemicStatus
    === "generated"
    && request.input
      .epistemicStatus
    !== "generated"
  ) {
    throw resolveError(
      "GENERATED_RESOLUTION_STATUS_MISMATCH",
      "A generated context must retain generated decision posture.",
      request,
      "input.epistemicStatus",
    );
  }

  if (
    request.context
      .observer.type
    === "model"
    && request.input
      .epistemicStatus
    !== "generated"
  ) {
    throw resolveError(
      "MODEL_RESOLUTION_NOT_GENERATED",
      "Model-produced decisions must retain generated epistemic status.",
      request,
      "input.epistemicStatus",
    );
  }

  validateReview(
    request.input.review,
    request,
  );

  if (
    request.input.effectiveAt
    !== undefined
  ) {
    validateTimestamp(
      request.input.effectiveAt,
      "input.effectiveAt",
      request,
    );
  }

  if (
    request.input.expiresAt
    !== undefined
  ) {
    validateTimestamp(
      request.input.expiresAt,
      "input.expiresAt",
      request,
    );
  }

  if (
    request.input.effectiveAt
    !== undefined
    && request.input.expiresAt
    !== undefined
    && Date.parse(
      request.input.expiresAt,
    )
    <= Date.parse(
      request.input.effectiveAt,
    )
  ) {
    throw resolveError(
      "INVALID_RESOLUTION_EXPIRATION",
      "RESOLVE expiration must follow effective time.",
      request,
      "input.expiresAt",
    );
  }

  validateStringCollection(
    request.input.labels
    ?? [],
    "input.labels",
    request,
  );

  if (
    request.input.decisionId
    !== undefined
  ) {
    validateRequiredString(
      request.input.decisionId,
      "input.decisionId",
      request,
    );
  }

  if (
    request.input.lineageRecordId
    !== undefined
  ) {
    validateRequiredString(
      request.input
        .lineageRecordId,
      "input.lineageRecordId",
      request,
    );
  }
}


/**
 * Validate candidates.
 */
function validateCandidates(
  value:
    unknown,

  request:
    ResolveRequest,
): asserts value is
  readonly ResolutionCandidate[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw resolveError(
      "EMPTY_RESOLUTION_CANDIDATES",
      "RESOLVE requires at least one candidate.",
      request,
      "input.candidates",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const candidate
    of value
  ) {
    if (
      !isOrdinaryRecord(
        candidate,
      )
    ) {
      throw resolveError(
        "INVALID_RESOLUTION_CANDIDATE",
        "Resolution candidate must be an ordinary object.",
        request,
        "input.candidates",
      );
    }

    validateRequiredString(
      candidate.id,
      "input.candidates.id",
      request,
    );

    if (
      candidate.type
      !== undefined
      && !isSaiRecordType(
        candidate.type,
      )
    ) {
      throw resolveError(
        "INVALID_RESOLUTION_CANDIDATE_TYPE",
        "Resolution candidate has an unsupported record type.",
        request,
        "input.candidates.type",
        [
          candidate.id as string,
        ],
      );
    }

    if (
      candidate.label
      !== undefined
    ) {
      validateRequiredString(
        candidate.label,
        "input.candidates.label",
        request,
      );
    }

    if (
      candidate.branchId
      !== undefined
    ) {
      validateRequiredString(
        candidate.branchId,
        "input.candidates.branchId",
        request,
      );
    }

    validateStringCollection(
      candidate.evidenceIds,
      "input.candidates.evidenceIds",
      request,
    );

    assertNoOverlap(
      candidate.evidenceIds
      as readonly string[],
      request.context
        .evidence
        .excluded,
      "Candidate evidence cannot be explicitly excluded.",
      request,
      "input.candidates.evidenceIds",
    );

    identifiers.push(
      candidate.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "input.candidates",
    request,
  );
}


/**
 * Non-request candidate validation used by the public guard.
 */
function validateCandidateWithoutRequest(
  value:
    unknown,
): asserts value is ResolutionCandidate {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw new ResolveOperatorError({
      code:
        "INVALID_RESOLUTION_CANDIDATE",

      message:
        "Resolution candidate must be an ordinary object.",
    });
  }

  if (
    typeof value.id !== "string"
    || value.id.trim().length === 0
  ) {
    throw new ResolveOperatorError({
      code:
        "INVALID_RESOLUTION_VALUE",

      message:
        "Resolution candidate identifier cannot be empty.",
    });
  }

  if (
    value.type !== undefined
    && !isSaiRecordType(
      value.type,
    )
  ) {
    throw new ResolveOperatorError({
      code:
        "INVALID_RESOLUTION_CANDIDATE_TYPE",

      message:
        "Resolution candidate has an unsupported type.",
    });
  }

  if (
    !Array.isArray(
      value.evidenceIds,
    )
    || value.evidenceIds.some(
      item =>
        typeof item !== "string"
        || item.trim().length === 0,
    )
  ) {
    throw new ResolveOperatorError({
      code:
        "INVALID_RESOLUTION_VALUE",

      message:
        "Resolution candidate evidence must be a string array.",
    });
  }
}


/**
 * Normalize candidate type from request.inputRecords.
 */
function normalizeCandidate(
  candidate:
    ResolutionCandidate,

  request:
    ResolveRequest,
): ResolutionCandidate {
  const declared =
    findOperatorInputRecord(
      request,
      candidate.id,
    );

  if (
    candidate.type !== undefined
    && declared !== undefined
    && candidate.type !== declared.type
  ) {
    throw resolveError(
      "RESOLUTION_CANDIDATE_TYPE_MISMATCH",
      `Candidate "${candidate.id}" conflicts with its declared input-record type.`,
      request,
      "input.candidates.type",
      [
        candidate.id,
      ],
    );
  }

  return Object.freeze({
    id:
      candidate.id,

    ...(candidate.type
      !== undefined
      ? {
          type:
            candidate.type,
        }
      : declared !== undefined
        ? {
            type:
              declared.type,
          }
        : {}),

    ...(candidate.label
      !== undefined
      ? {
          label:
            candidate.label,
        }
      : {}),

    ...(candidate.branchId
      !== undefined
      ? {
          branchId:
            candidate.branchId,
        }
      : {}),

    evidenceIds:
      frozenStrings(
        candidate.evidenceIds,
      ),
  });
}


/**
 * Validate criteria.
 */
function validateCriteria(
  value:
    unknown,

  request:
    ResolveRequest,
): asserts value is
  readonly ResolutionCriterion[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw resolveError(
      "EMPTY_RESOLUTION_CRITERIA",
      "RESOLVE requires at least one explicit criterion.",
      request,
      "input.criteria",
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
      throw resolveError(
        "INVALID_RESOLUTION_CRITERION",
        "Resolution criterion must be an ordinary object.",
        request,
        "input.criteria",
      );
    }

    validateStructuralName(
      criterion.id,
      "input.criteria.id",
      request,
    );

    validateRequiredString(
      criterion.description,
      "input.criteria.description",
      request,
    );

    if (
      typeof criterion.required
      !== "boolean"
    ) {
      throw resolveError(
        "INVALID_RESOLUTION_CRITERION",
        "Resolution criterion required flag must be boolean.",
        request,
        "input.criteria.required",
      );
    }

    identifiers.push(
      criterion.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "input.criteria",
    request,
  );
}


/**
 * Validate review input.
 */
function validateReview(
  value:
    unknown,

  request:
    ResolveRequest,
): asserts value is ResolutionReview {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw resolveError(
      "INVALID_RESOLUTION_REVIEW",
      "RESOLVE review must be an ordinary object.",
      request,
      "input.review",
    );
  }

  if (
    !isDecisionReviewStatus(
      value.status,
    )
  ) {
    throw resolveError(
      "INVALID_RESOLUTION_REVIEW_STATUS",
      "RESOLVE review has an unsupported status.",
      request,
      "input.review.status",
    );
  }

  if (
    value.reviewId
    !== undefined
  ) {
    validateRequiredString(
      value.reviewId,
      "input.review.reviewId",
      request,
    );
  }

  validateStringCollection(
    value.reviewerIds
    ?? [],
    "input.review.reviewerIds",
    request,
  );

  if (
    value.completedAt
    !== undefined
  ) {
    validateTimestamp(
      value.completedAt,
      "input.review.completedAt",
      request,
    );
  }

  if (
    value.outcome !== undefined
    && !isDecisionReviewOutcome(
      value.outcome,
    )
  ) {
    throw resolveError(
      "INVALID_RESOLUTION_REVIEW_OUTCOME",
      "RESOLVE review has an unsupported outcome.",
      request,
      "input.review.outcome",
    );
  }
}


/**
 * Validate and freeze evaluator output.
 */
function validateAndFreezeEvaluation(
  value:
    ResolutionEvaluation,

  request:
    ResolveRequest,

  candidates:
    readonly ResolutionCandidate[],

  admittedEvidenceIds:
    readonly string[],
): ResolutionEvaluation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw resolveError(
      "INVALID_RESOLUTION_EVALUATION",
      "Resolution evaluator must return an ordinary object.",
      request,
      "evaluation",
    );
  }

  if (
    !Array.isArray(
      value.candidates,
    )
  ) {
    throw resolveError(
      "INVALID_RESOLUTION_RESULTS",
      "Resolution evaluator candidates must be an array.",
      request,
      "evaluation.candidates",
    );
  }

  const declaredCandidates =
    new Map(
      candidates.map(
        candidate => [
          candidate.id,
          candidate,
        ] as const,
      ),
    );

  const declaredCriteria =
    new Set(
      request.input.criteria.map(
        criterion =>
          criterion.id,
      ),
    );

  const admittedEvidence =
    new Set(
      admittedEvidenceIds,
    );

  const resultIds:
    string[] = [];

  const results =
    value.candidates.map(
      result => {
        if (
          !isOrdinaryRecord(
            result,
          )
        ) {
          throw resolveError(
            "INVALID_RESOLUTION_RESULT",
            "Resolution candidate result must be an ordinary object.",
            request,
            "evaluation.candidates",
          );
        }

        validateRequiredString(
          result.candidateId,
          "evaluation.candidates.candidateId",
          request,
        );

        const declared =
          declaredCandidates.get(
            result.candidateId,
          );

        if (
          declared === undefined
        ) {
          throw resolveError(
            "UNKNOWN_RESOLUTION_CANDIDATE",
            `Resolution evaluator introduced unknown candidate "${result.candidateId}".`,
            request,
            "evaluation.candidates.candidateId",
            [
              result.candidateId,
            ],
          );
        }

        if (
          !isDecisionCandidateDisposition(
            result.disposition,
          )
        ) {
          throw resolveError(
            "INVALID_RESOLUTION_DISPOSITION",
            "Resolution candidate has an unsupported disposition.",
            request,
            "evaluation.candidates.disposition",
          );
        }

        validateStringCollection(
          result.evidenceIds,
          "evaluation.candidates.evidenceIds",
          request,
        );

        validateStringCollection(
          result.criterionIds,
          "evaluation.candidates.criterionIds",
          request,
        );

        for (
          const evidenceId
          of result.evidenceIds
        ) {
          if (
            !admittedEvidence.has(
              evidenceId,
            )
            || !canOperatorConsumeRecord(
              request,
              evidenceId,
            )
          ) {
            throw resolveError(
              "UNDECLARED_RESOLUTION_EVIDENCE",
              `Resolution result references undeclared evidence "${evidenceId}".`,
              request,
              "evaluation.candidates.evidenceIds",
              [
                evidenceId,
              ],
            );
          }
        }

        for (
          const criterionId
          of result.criterionIds
        ) {
          if (
            !declaredCriteria.has(
              criterionId,
            )
          ) {
            throw resolveError(
              "UNDECLARED_RESOLUTION_CRITERION",
              `Resolution result references undeclared criterion "${criterionId}".`,
              request,
              "evaluation.candidates.criterionIds",
              [
                criterionId,
              ],
            );
          }
        }

        if (
          result.rationale
          !== undefined
        ) {
          validateRequiredString(
            result.rationale,
            "evaluation.candidates.rationale",
            request,
          );
        }

        if (
          result.branchId
          !== undefined
        ) {
          validateRequiredString(
            result.branchId,
            "evaluation.candidates.branchId",
            request,
          );
        }

        if (
          result.disposition
          === "branched"
          && result.branchId
          === undefined
        ) {
          throw resolveError(
            "BRANCHED_RESULT_WITHOUT_BRANCH",
            "A branched resolution result must identify its branch.",
            request,
            "evaluation.candidates.branchId",
            [
              result.candidateId,
            ],
          );
        }

        if (
          declared.branchId
          !== undefined
          && result.branchId
          !== undefined
          && declared.branchId
          !== result.branchId
        ) {
          throw resolveError(
            "RESOLUTION_BRANCH_MISMATCH",
            `Resolution result changed candidate "${result.candidateId}" branch identity.`,
            request,
            "evaluation.candidates.branchId",
            [
              result.candidateId,
            ],
          );
        }

        resultIds.push(
          result.candidateId,
        );

        return Object.freeze({
          candidateId:
            result.candidateId,

          disposition:
            result.disposition,

          evidenceIds:
            frozenStrings(
              result.evidenceIds,
            ),

          criterionIds:
            frozenStrings(
              result.criterionIds,
            ),

          ...(result.rationale
            !== undefined
            ? {
                rationale:
                  result.rationale,
              }
            : {}),

          ...(result.branchId
            !== undefined
            ? {
                branchId:
                  result.branchId,
              }
            : declared.branchId
              !== undefined
              ? {
                  branchId:
                    declared.branchId,
                }
              : {}),
        });
      },
    );

  assertUniqueStrings(
    resultIds,
    "evaluation.candidates",
    request,
  );

  assertSameIdentifierSet(
    candidates.map(
      candidate =>
        candidate.id,
    ),
    resultIds,
    "Resolution evaluator must return exactly one result per candidate.",
    request,
    "evaluation.candidates",
  );

  validateStringCollection(
    value.conflicts,
    "evaluation.conflicts",
    request,
  );

  validateStringCollection(
    value.unknowns,
    "evaluation.unknowns",
    request,
  );

  validateStringCollection(
    value.conditions,
    "evaluation.conditions",
    request,
  );

  if (
    value.resultingCandidateId
    !== undefined
  ) {
    validateRequiredString(
      value.resultingCandidateId,
      "evaluation.resultingCandidateId",
      request,
    );

    if (
      !declaredCandidates.has(
        value.resultingCandidateId,
      )
    ) {
      throw resolveError(
        "UNKNOWN_RESULTING_CANDIDATE",
        "Resolution result identifies an undeclared resulting candidate.",
        request,
        "evaluation.resultingCandidateId",
        [
          value.resultingCandidateId,
        ],
      );
    }
  }

  if (
    value.rationale !== undefined
  ) {
    validateRequiredString(
      value.rationale,
      "evaluation.rationale",
      request,
    );
  }

  validateEvaluationSemantics(
    request.input.mode,
    results,
    value.resultingCandidateId,
    request,
  );

  return Object.freeze({
    candidates:
      Object.freeze(
        results,
      ),

    conflicts:
      frozenStrings(
        value.conflicts,
      ),

    unknowns:
      frozenStrings(
        value.unknowns,
      ),

    conditions:
      frozenStrings(
        value.conditions,
      ),

    ...(value.resultingCandidateId
      !== undefined
      ? {
          resultingCandidateId:
            value.resultingCandidateId,
        }
      : {}),

    ...(value.rationale
      !== undefined
      ? {
          rationale:
            value.rationale,
        }
      : {}),
  });
}


/**
 * Enforce mode-specific resolution structure.
 */
function validateEvaluationSemantics(
  mode:
    DecisionMode,

  candidates:
    readonly ResolutionCandidateResult[],

  resultingCandidateId:
    string | undefined,

  request:
    ResolveRequest,
): void {
  const dispositions =
    candidates.map(
      candidate =>
        candidate.disposition,
    );

  switch (mode) {
    case "select":
      if (
        !dispositions.includes(
          "selected",
        )
      ) {
        throw resolveError(
          "SELECTION_WITHOUT_SELECTED_CANDIDATE",
          "Select mode requires at least one selected candidate.",
          request,
          "evaluation.candidates",
        );
      }

      break;

    case "recommend":
      if (
        !dispositions.includes(
          "recommended",
        )
      ) {
        throw resolveError(
          "RECOMMENDATION_WITHOUT_RECOMMENDED_CANDIDATE",
          "Recommend mode requires at least one recommended candidate.",
          request,
          "evaluation.candidates",
        );
      }

      break;

    case "reconcile":
      if (
        resultingCandidateId
        === undefined
      ) {
        throw resolveError(
          "RECONCILIATION_WITHOUT_RESULT",
          "Reconcile mode requires a resulting candidate.",
          request,
          "evaluation.resultingCandidateId",
        );
      }

      if (
        !candidates.some(
          candidate =>
            candidate.candidateId
            === resultingCandidateId
            && (
              candidate.disposition
              === "reconciled"
              || candidate.disposition
              === "selected"
            ),
        )
      ) {
        throw resolveError(
          "RECONCILIATION_RESULT_DISPOSITION_MISMATCH",
          "The resulting candidate must be reconciled or selected.",
          request,
          "evaluation.resultingCandidateId",
          [
            resultingCandidateId,
          ],
        );
      }

      break;

    case "branch":
      if (
        dispositions.filter(
          disposition =>
            disposition === "branched",
        ).length < 2
      ) {
        throw resolveError(
          "BRANCH_RESOLUTION_TOO_SMALL",
          "Branch mode requires at least two branched candidates.",
          request,
          "evaluation.candidates",
        );
      }

      break;

    case "defer":
      if (
        candidates.some(
          candidate =>
            candidate.disposition
            !== "deferred"
            && candidate.disposition
            !== "preserved"
            && candidate.disposition
            !== "unresolved",
        )
      ) {
        throw resolveError(
          "DEFERRED_RESOLUTION_DISPOSITION_MISMATCH",
          "Defer mode permits only deferred, preserved, or unresolved candidates.",
          request,
          "evaluation.candidates",
        );
      }

      break;

    case "reject":
      if (
        !dispositions.includes(
          "rejected",
        )
      ) {
        throw resolveError(
          "REJECTION_WITHOUT_REJECTED_CANDIDATE",
          "Reject mode requires at least one rejected candidate.",
          request,
          "evaluation.candidates",
        );
      }

      break;
  }
}


/**
 * Map the decision to the generic kernel outcome vocabulary.
 */
function deriveKernelOutcome(
  mode:
    DecisionMode,

  decision:
    DecisionRecord,
):
  | "resolved"
  | "partially-resolved"
  | "branched"
  | "deferred"
  | "rejected"
  | "inconclusive" {
  if (
    mode === "branch"
  ) {
    return "branched";
  }

  if (
    mode === "defer"
  ) {
    return "deferred";
  }

  if (
    mode === "reject"
  ) {
    return "rejected";
  }

  if (
    decision.unknowns.length > 0
    && decision.selectedCandidateIds
      .length === 0
    && decision.recommendedCandidateIds
      .length === 0
    && decision.resultingCandidateId
      === undefined
  ) {
    return "inconclusive";
  }

  if (
    decision.status
    === "conditionally-decided"
  ) {
    return "partially-resolved";
  }

  return "resolved";
}


/**
 * Return IDs carrying a specific disposition.
 */
function candidateIdsWithDisposition(
  candidates:
    readonly ResolutionCandidateResult[],

  disposition:
    DecisionCandidateDisposition,
): readonly string[] {
  return Object.freeze(
    candidates
      .filter(
        candidate =>
          candidate.disposition
          === disposition,
      )
      .map(
        candidate =>
          candidate.candidateId,
      ),
  );
}


/**
 * Freeze explicit criteria.
 */
function freezeCriteria(
  criteria:
    readonly ResolutionCriterion[],
): readonly ResolutionCriterion[] {
  return Object.freeze(
    criteria.map(
      criterion =>
        Object.freeze({
          id:
            criterion.id,

          description:
            criterion.description,

          required:
            criterion.required,
        }),
    ),
  );
}


/**
 * RESOLVE error vocabulary.
 *
 * These errors represent malformed operator input, invalid evaluator
 * output, or violated attribution and evidence boundaries.
 *
 * They do not mean:
 *
 *   - the resolution is false;
 *   - a candidate legitimately lost;
 *   - a decision was deferred;
 *   - a branch remains open;
 *   - review rejected the decision;
 *   - authority was denied;
 *   - OpenRisk gated execution.
 */
export type ResolveOperatorErrorCode =
  | "INVALID_RESOLUTION_EVALUATOR"
  | "INVALID_RESOLVE_INPUT"
  | "INVALID_RESOLUTION_MODE"
  | "EMPTY_RESOLUTION_CANDIDATES"
  | "INVALID_RESOLUTION_CANDIDATE"
  | "INVALID_RESOLUTION_CANDIDATE_TYPE"
  | "RESOLUTION_CANDIDATE_TYPE_MISMATCH"
  | "EMPTY_RESOLUTION_CRITERIA"
  | "INVALID_RESOLUTION_CRITERION"
  | "INVALID_RESOLUTION_EPISTEMIC_STATUS"
  | "GENERATED_RESOLUTION_STATUS_MISMATCH"
  | "MODEL_RESOLUTION_NOT_GENERATED"
  | "INVALID_RESOLUTION_REVIEW"
  | "INVALID_RESOLUTION_REVIEW_STATUS"
  | "INVALID_RESOLUTION_REVIEW_OUTCOME"
  | "INVALID_RESOLUTION_EXPIRATION"
  | "RESOLVE_INPUT_NOT_AVAILABLE"
  | "INVALID_RESOLUTION_EVALUATION"
  | "INVALID_RESOLUTION_RESULTS"
  | "INVALID_RESOLUTION_RESULT"
  | "UNKNOWN_RESOLUTION_CANDIDATE"
  | "INVALID_RESOLUTION_DISPOSITION"
  | "UNDECLARED_RESOLUTION_EVIDENCE"
  | "UNDECLARED_RESOLUTION_CRITERION"
  | "BRANCHED_RESULT_WITHOUT_BRANCH"
  | "RESOLUTION_BRANCH_MISMATCH"
  | "UNKNOWN_RESULTING_CANDIDATE"
  | "RESOLUTION_RESULT_SET_MISMATCH"
  | "SELECTION_WITHOUT_SELECTED_CANDIDATE"
  | "RECOMMENDATION_WITHOUT_RECOMMENDED_CANDIDATE"
  | "RECONCILIATION_WITHOUT_RESULT"
  | "RECONCILIATION_RESULT_DISPOSITION_MISMATCH"
  | "BRANCH_RESOLUTION_TOO_SMALL"
  | "DEFERRED_RESOLUTION_DISPOSITION_MISMATCH"
  | "REJECTION_WITHOUT_REJECTED_CANDIDATE"
  | "RESOLUTION_LINEAGE_ID_COLLISION"
  | "RESOLVE_COMPLETED_BEFORE_REQUEST"
  | "INVALID_RESOLUTION_TIMESTAMP"
  | "INVALID_RESOLUTION_VALUE"
  | "DUPLICATE_RESOLUTION_VALUE"
  | "OVERLAPPING_RESOLUTION_VALUES";


export interface ResolveOperatorErrorOptions {
  readonly code:
    ResolveOperatorErrorCode;

  readonly message:
    string;

  readonly requestId?:
    string;

  readonly contextId?:
    string;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  readonly cause?:
    unknown;
}


/**
 * Canonical RESOLVE-specific failure.
 */
export class ResolveOperatorError
  extends Error {

  readonly code:
    ResolveOperatorErrorCode;

  readonly operator =
    RESOLVE_OPERATOR;

  readonly requestId?:
    string;

  readonly contextId?:
    string;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      ResolveOperatorErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "ResolveOperatorError";

    this.code =
      options.code;

    if (
      options.requestId
      !== undefined
    ) {
      this.requestId =
        options.requestId;
    }

    if (
      options.contextId
      !== undefined
    ) {
      this.contextId =
        options.contextId;
    }

    if (
      options.path
      !== undefined
    ) {
      this.path =
        options.path;
    }

    if (
      options.identifiers
      !== undefined
    ) {
      this.identifiers =
        Object.freeze([
          ...options.identifiers,
        ]);
    }

    if (
      options.cause
      !== undefined
    ) {
      this.cause =
        options.cause;
    }
  }
}


/**
 * Construct a request-attributed RESOLVE error.
 */
function resolveError(
  code:
    ResolveOperatorErrorCode,

  message:
    string,

  request:
    ResolveRequest,

  path?:
    string,

  identifiers?:
    readonly string[],
): ResolveOperatorError {
  return new ResolveOperatorError({
    code,
    message,

    requestId:
      request.id,

    contextId:
      request.context.id,

    ...(path !== undefined
      ? {
          path,
        }
      : {}),

    ...(identifiers !== undefined
      ? {
          identifiers:
            Object.freeze([
              ...identifiers,
            ]),
        }
      : {}),
  });
}


/**
 * Validate structural-name syntax.
 */
function validateStructuralName(
  value:
    unknown,

  path:
    string,

  request:
    ResolveRequest,
): asserts value is string {
  validateRequiredString(
    value,
    path,
    request,
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw resolveError(
      "INVALID_RESOLUTION_VALUE",
      `${path} contains unsupported characters.`,
      request,
      path,
    );
  }
}


/**
 * Validate a string collection.
 */
function validateStringCollection(
  value:
    unknown,

  path:
    string,

  request:
    ResolveRequest,
): asserts value is readonly string[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw resolveError(
      "INVALID_RESOLUTION_VALUE",
      `${path} must be an array.`,
      request,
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
      request,
    );
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
    request,
  );
}


/**
 * Validate a required string.
 */
function validateRequiredString(
  value:
    unknown,

  path:
    string,

  request:
    ResolveRequest,
): asserts value is string {
  if (
    typeof value !== "string"
    || value.trim().length === 0
  ) {
    throw resolveError(
      "INVALID_RESOLUTION_VALUE",
      `${path} cannot be empty.`,
      request,
      path,
    );
  }
}


/**
 * Validate a timestamp.
 */
function validateTimestamp(
  value:
    unknown,

  path:
    string,

  request:
    ResolveRequest,
): asserts value is string {
  if (
    typeof value !== "string"
    || Number.isNaN(
      Date.parse(
        value,
      ),
    )
  ) {
    throw resolveError(
      "INVALID_RESOLUTION_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      request,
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

  request:
    ResolveRequest,
): void {
  const duplicates =
    duplicateValues(
      values,
    );

  if (
    duplicates.length > 0
  ) {
    throw resolveError(
      "DUPLICATE_RESOLUTION_VALUE",
      `${path} contains duplicate values.`,
      request,
      path,
      duplicates,
    );
  }
}


/**
 * Ensure two structural collections do not overlap.
 */
function assertNoOverlap(
  first:
    readonly string[],

  second:
    readonly string[],

  message:
    string,

  request:
    ResolveRequest,

  path:
    string,
): void {
  const secondSet =
    new Set(
      second,
    );

  const overlap =
    [
      ...new Set(
        first.filter(
          identifier =>
            secondSet.has(
              identifier,
            ),
        ),
      ),
    ];

  if (
    overlap.length > 0
  ) {
    throw resolveError(
      "OVERLAPPING_RESOLUTION_VALUES",
      message,
      request,
      path,
      overlap,
    );
  }
}


/**
 * Ensure two collections describe the same identifier set.
 */
function assertSameIdentifierSet(
  first:
    readonly string[],

  second:
    readonly string[],

  message:
    string,

  request:
    ResolveRequest,

  path:
    string,
): void {
  const firstSet =
    new Set(
      first,
    );

  if (
    first.length !== second.length
    || second.some(
      identifier =>
        !firstSet.has(
          identifier,
        ),
    )
  ) {
    throw resolveError(
      "RESOLUTION_RESULT_SET_MISMATCH",
      message,
      request,
      path,
    );
  }
}


/**
 * Return duplicate values while preserving first duplicate order.
 */
function duplicateValues(
  values:
    readonly string[],
): readonly string[] {
  const seen =
    new Set<string>();

  const duplicates:
    string[] = [];

  for (
    const value
    of values
  ) {
    if (
      seen.has(
        value,
      )
      && !duplicates.includes(
        value,
      )
    ) {
      duplicates.push(
        value,
      );
    }

    seen.add(
      value,
    );
  }

  return duplicates;
}


/**
 * Return one immutable, de-duplicated collection.
 *
 * De-duplication is intentional where a candidate record may also serve
 * as evidence.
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
 * Copy and freeze a validated collection.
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
 * Merge context and request labels.
 */
function mergeUniqueStrings(
  first:
    readonly string[],

  second:
    readonly string[],
): readonly string[] {
  return uniqueStrings([
    ...first,
    ...second,
  ]);
}


/**
 * Test for an ordinary structural object.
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
