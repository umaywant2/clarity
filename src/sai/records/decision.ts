/**
 * NIMMS / SAI
 * Canonical structural decision record.
 *
 * A DecisionRecord preserves an attributable disposition over one or
 * more structural candidates.
 *
 * It records:
 *
 *   - the candidates considered;
 *   - the declared decision mode;
 *   - each candidate's disposition;
 *   - selected, recommended, rejected, and preserved candidates;
 *   - retained conflicts, unknowns, and conditions;
 *   - review state and outcome;
 *   - effective and expiration boundaries;
 *   - operation, context, parentage, branch, and supersession lineage;
 *   - when the decision was recorded.
 *
 * It does NOT determine:
 *
 *   - whether the decision is universally correct;
 *   - whether a selected candidate is true;
 *   - whether evidence was sufficient;
 *   - whether review was appropriate;
 *   - whether the decision may be executed;
 *   - whether the decision should be stabilized;
 *   - whether rejected candidates should disappear;
 *   - whether recommendation grants authority.
 *
 * Core invariants:
 *
 *   decided        != universally true
 *   selected       != stabilized
 *   selected       != executed
 *   recommended    != authorized
 *   rejected       != erased
 *   deferred       != failed
 *   reviewed       != infallible
 *   review complete != review approved
 *   decision       != consequence execution
 */

import type {
  SaiEpistemicState,
  SaiRecordType,
} from "../vocabulary";

import {
  isSaiEpistemicState,
  isSaiRecordType,
} from "../vocabulary";


/**
 * Record discriminator.
 */
export const DECISION_RECORD_TYPE =
  "decision" as const;


/**
 * How the decision was reached.
 */
export const DECISION_MODES =
  Object.freeze([
    "select",
    "reconcile",
    "branch",
    "defer",
    "reject",
    "recommend",
  ] as const);


export type DecisionMode =
  typeof DECISION_MODES[number];


/**
 * Decision lifecycle.
 */
export const DECISION_STATUSES =
  Object.freeze([
    "proposed",
    "decided",
    "conditionally-decided",
    "deferred",
    "superseded",
    "revoked",
    "historical",
  ] as const);


export type DecisionStatus =
  typeof DECISION_STATUSES[number];


/**
 * Decisions are not direct observations.
 */
export const DECISION_EPISTEMIC_STATES =
  Object.freeze([
    "declared",
    "inferred",
    "generated",
    "unknown",
  ] as const);


export type DecisionEpistemicStatus =
  Extract<
    SaiEpistemicState,
    | "declared"
    | "inferred"
    | "generated"
    | "unknown"
  >;


/**
 * Candidate-level disposition.
 */
export const DECISION_CANDIDATE_DISPOSITIONS =
  Object.freeze([
    "selected",
    "recommended",
    "reconciled",
    "preserved",
    "branched",
    "rejected",
    "superseded",
    "deferred",
    "unresolved",
  ] as const);


export type DecisionCandidateDisposition =
  typeof DECISION_CANDIDATE_DISPOSITIONS[number];


/**
 * Review lifecycle.
 */
export const DECISION_REVIEW_STATUSES =
  Object.freeze([
    "not-required",
    "required",
    "pending",
    "completed",
    "rejected",
  ] as const);


export type DecisionReviewStatus =
  typeof DECISION_REVIEW_STATUSES[number];


/**
 * Review outcome remains separate from review status.
 */
export const DECISION_REVIEW_OUTCOMES =
  Object.freeze([
    "approved",
    "rejected",
    "changes-requested",
    "recorded",
  ] as const);


export type DecisionReviewOutcome =
  typeof DECISION_REVIEW_OUTCOMES[number];


/**
 * Operation capable of producing a decision record.
 *
 * DECIDE is reserved for a future dedicated decision boundary.
 * RESOLVE is the current canonical kernel path capable of producing a
 * bounded decision.
 */
export const DECISION_ORIGIN_OPERATORS =
  Object.freeze([
    "DECIDE",
    "RESOLVE",
  ] as const);


export type DecisionOriginOperator =
  typeof DECISION_ORIGIN_OPERATORS[number];


/**
 * One candidate considered by the decision.
 */
export interface DecisionCandidateResult {
  readonly candidateId:
    string;

  readonly type?:
    SaiRecordType;

  readonly label?:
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
 * Review retained by the decision.
 */
export interface DecisionReview {
  readonly status:
    DecisionReviewStatus;

  readonly reviewId?:
    string;

  readonly reviewerIds:
    readonly string[];

  readonly completedAt?:
    string;

  readonly outcome?:
    DecisionReviewOutcome;
}


/**
 * Parent relationship retained by decision lineage.
 */
export const DECISION_PARENT_RELATIONS =
  Object.freeze([
    "derived-from",
    "evaluated-from",
    "resolved-from",
    "branches-from",
    "references",
  ] as const);


export type DecisionParentRelation =
  typeof DECISION_PARENT_RELATIONS[number];


export interface DecisionParent {
  readonly id:
    string;

  readonly relation:
    DecisionParentRelation;
}


/**
 * Decision lineage.
 *
 * Candidate lineage remains explicit rather than being inferred from
 * aggregate disposition collections.
 */
export interface DecisionLineage {
  readonly recordId:
    string;

  readonly operationId:
    string;

  readonly operator:
    DecisionOriginOperator;

  readonly contextId:
    string;

  readonly parents:
    readonly DecisionParent[];

  readonly sourceOperationIds:
    readonly string[];

  readonly candidateIds:
    readonly string[];

  readonly supersedes:
    readonly string[];

  readonly supersededBy:
    readonly string[];

  readonly preservedBranchIds:
    readonly string[];
}


/**
 * Canonical immutable decision.
 */
export interface DecisionRecord {
  readonly id:
    string;

  readonly type:
    typeof DECISION_RECORD_TYPE;

  readonly status:
    DecisionStatus;

  readonly mode:
    DecisionMode;

  readonly epistemicStatus:
    DecisionEpistemicStatus;

  readonly objectiveId:
    string;

  readonly candidates:
    readonly DecisionCandidateResult[];

  readonly selectedCandidateIds:
    readonly string[];

  readonly recommendedCandidateIds:
    readonly string[];

  readonly rejectedCandidateIds:
    readonly string[];

  readonly preservedCandidateIds:
    readonly string[];

  readonly resultingCandidateId?:
    string;

  readonly conflicts:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conditions:
    readonly string[];

  readonly rationale?:
    string;

  readonly review:
    DecisionReview;

  readonly effectiveAt?:
    string;

  readonly expiresAt?:
    string;

  readonly decidedAt:
    string;

  readonly labels:
    readonly string[];

  readonly lineage:
    DecisionLineage;
}


/**
 * Partial decision review accepted by the factory.
 */
export interface CreateDecisionReviewInput {
  readonly status:
    DecisionReviewStatus;

  readonly reviewId?:
    string;

  readonly reviewerIds?:
    readonly string[];

  readonly completedAt?:
    string;

  readonly outcome?:
    DecisionReviewOutcome;
}


/**
 * Lineage accepted by the factory.
 */
export interface CreateDecisionLineageInput {
  readonly recordId:
    string;

  readonly operationId:
    string;

  readonly operator:
    DecisionOriginOperator;

  readonly contextId:
    string;

  readonly parents?:
    readonly DecisionParent[];

  readonly sourceOperationIds?:
    readonly string[];

  readonly candidateIds:
    readonly string[];

  readonly supersedes?:
    readonly string[];

  readonly supersededBy?:
    readonly string[];

  readonly preservedBranchIds?:
    readonly string[];
}


/**
 * Input used to construct a DecisionRecord.
 */
export interface CreateDecisionRecordInput {
  readonly id:
    string;

  readonly status:
    DecisionStatus;

  readonly mode:
    DecisionMode;

  readonly epistemicStatus:
    DecisionEpistemicStatus;

  readonly objectiveId:
    string;

  readonly candidates:
    readonly DecisionCandidateResult[];

  readonly selectedCandidateIds?:
    readonly string[];

  readonly recommendedCandidateIds?:
    readonly string[];

  readonly rejectedCandidateIds?:
    readonly string[];

  readonly preservedCandidateIds?:
    readonly string[];

  readonly resultingCandidateId?:
    string;

  readonly conflicts?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conditions?:
    readonly string[];

  readonly rationale?:
    string;

  readonly review:
    CreateDecisionReviewInput;

  readonly effectiveAt?:
    string;

  readonly expiresAt?:
    string;

  readonly decidedAt:
    string;

  readonly labels?:
    readonly string[];

  readonly lineage:
    CreateDecisionLineageInput;
}


/**
 * Create and validate one canonical immutable decision record.
 */
export function createDecisionRecord(
  input:
    CreateDecisionRecordInput,
): DecisionRecord {
  validateDecisionInput(
    input,
  );

  const candidates =
    Object.freeze(
      input.candidates.map(
        candidate =>
          Object.freeze({
            candidateId:
              candidate.candidateId,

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
              candidate.disposition,

            evidenceIds:
              frozenStrings(
                candidate.evidenceIds,
              ),

            criterionIds:
              frozenStrings(
                candidate.criterionIds,
              ),

            ...(candidate.rationale
              !== undefined
              ? {
                  rationale:
                    candidate.rationale,
                }
              : {}),

            ...(candidate.branchId
              !== undefined
              ? {
                  branchId:
                    candidate.branchId,
                }
              : {}),
          }),
      ),
    );

  const review:
    DecisionReview =
    Object.freeze({
      status:
        input.review.status,

      ...(input.review.reviewId
        !== undefined
        ? {
            reviewId:
              input.review.reviewId,
          }
        : {}),

      reviewerIds:
        frozenStrings(
          input.review.reviewerIds
          ?? [],
        ),

      ...(input.review.completedAt
        !== undefined
        ? {
            completedAt:
              input.review.completedAt,
          }
        : {}),

      ...(input.review.outcome
        !== undefined
        ? {
            outcome:
              input.review.outcome,
          }
        : {}),
    });

  const lineage:
    DecisionLineage =
    Object.freeze({
      recordId:
        input.lineage.recordId,

      operationId:
        input.lineage.operationId,

      operator:
        input.lineage.operator,

      contextId:
        input.lineage.contextId,

      parents:
        Object.freeze(
          (
            input.lineage.parents
            ?? []
          ).map(
            parent =>
              Object.freeze({
                id:
                  parent.id,

                relation:
                  parent.relation,
              }),
          ),
        ),

      sourceOperationIds:
        frozenStrings(
          input.lineage
            .sourceOperationIds
          ?? [],
        ),

      candidateIds:
        frozenStrings(
          input.lineage.candidateIds,
        ),

      supersedes:
        frozenStrings(
          input.lineage.supersedes
          ?? [],
        ),

      supersededBy:
        frozenStrings(
          input.lineage.supersededBy
          ?? [],
        ),

      preservedBranchIds:
        frozenStrings(
          input.lineage
            .preservedBranchIds
          ?? [],
        ),
    });

  const record:
    DecisionRecord = {
      id:
        input.id,

      type:
        DECISION_RECORD_TYPE,

      status:
        input.status,

      mode:
        input.mode,

      epistemicStatus:
        input.epistemicStatus,

      objectiveId:
        input.objectiveId,

      candidates,

      selectedCandidateIds:
        frozenStrings(
          input.selectedCandidateIds
          ?? [],
        ),

      recommendedCandidateIds:
        frozenStrings(
          input.recommendedCandidateIds
          ?? [],
        ),

      rejectedCandidateIds:
        frozenStrings(
          input.rejectedCandidateIds
          ?? [],
        ),

      preservedCandidateIds:
        frozenStrings(
          input.preservedCandidateIds
          ?? [],
        ),

      ...(input.resultingCandidateId
        !== undefined
        ? {
            resultingCandidateId:
              input.resultingCandidateId,
          }
        : {}),

      conflicts:
        frozenStrings(
          input.conflicts
          ?? [],
        ),

      unknowns:
        frozenStrings(
          input.unknowns
          ?? [],
        ),

      conditions:
        frozenStrings(
          input.conditions
          ?? [],
        ),

      ...(input.rationale
        !== undefined
        ? {
            rationale:
              input.rationale,
          }
        : {}),

      review,

      ...(input.effectiveAt
        !== undefined
        ? {
            effectiveAt:
              input.effectiveAt,
          }
        : {}),

      ...(input.expiresAt
        !== undefined
        ? {
            expiresAt:
              input.expiresAt,
          }
        : {}),

      decidedAt:
        input.decidedAt,

      labels:
        frozenStrings(
          input.labels
          ?? [],
        ),

      lineage,
    };

  return deepFreeze(
    record,
  );
}


/**
 * Validate an existing decision record.
 */
export function assertDecisionRecord(
  value:
    unknown,
): asserts value is DecisionRecord {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_RECORD",
      "Decision record must be an ordinary object.",
    );
  }

  if (
    value.type !== DECISION_RECORD_TYPE
  ) {
    throw decisionError(
      "INVALID_DECISION_TYPE",
      "Decision record has an invalid type discriminator.",
      "decision.type",
    );
  }

  validateRequiredString(
    value.id,
    "decision.id",
  );

  if (
    !isDecisionStatus(
      value.status,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_STATUS",
      "Decision record has an unsupported lifecycle status.",
      "decision.status",
    );
  }

  if (
    !isDecisionMode(
      value.mode,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_MODE",
      "Decision record has an unsupported mode.",
      "decision.mode",
    );
  }

  if (
    !isDecisionEpistemicStatus(
      value.epistemicStatus,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_EPISTEMIC_STATUS",
      "Decision record has an unsupported epistemic status.",
      "decision.epistemicStatus",
    );
  }

  validateRequiredString(
    value.objectiveId,
    "decision.objectiveId",
  );

  validateCandidates(
    value.candidates,
  );

  validateStringCollection(
    value.selectedCandidateIds,
    "decision.selectedCandidateIds",
  );

  validateStringCollection(
    value.recommendedCandidateIds,
    "decision.recommendedCandidateIds",
  );

  validateStringCollection(
    value.rejectedCandidateIds,
    "decision.rejectedCandidateIds",
  );

  validateStringCollection(
    value.preservedCandidateIds,
    "decision.preservedCandidateIds",
  );

  if (
    value.resultingCandidateId
    !== undefined
  ) {
    validateRequiredString(
      value.resultingCandidateId,
      "decision.resultingCandidateId",
    );
  }

  validateStringCollection(
    value.conflicts,
    "decision.conflicts",
  );

  validateStringCollection(
    value.unknowns,
    "decision.unknowns",
  );

  validateStringCollection(
    value.conditions,
    "decision.conditions",
  );

  if (
    value.rationale !== undefined
  ) {
    validateRequiredString(
      value.rationale,
      "decision.rationale",
    );
  }

  validateReview(
    value.review,
  );

  if (
    value.effectiveAt !== undefined
  ) {
    validateTimestamp(
      value.effectiveAt,
      "decision.effectiveAt",
    );
  }

  if (
    value.expiresAt !== undefined
  ) {
    validateTimestamp(
      value.expiresAt,
      "decision.expiresAt",
    );
  }

  validateTimestamp(
    value.decidedAt,
    "decision.decidedAt",
  );

  validateStringCollection(
    value.labels,
    "decision.labels",
  );

  validateLineage(
    value.lineage,
    value.id as string,
  );

  validateDecisionSemantics(
    value as unknown as
      DecisionRecord,
  );
}


/**
 * Non-throwing decision guard.
 */
export function isDecisionRecord(
  value:
    unknown,
): value is DecisionRecord {
  try {
    assertDecisionRecord(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Decision-mode guard.
 */
export function isDecisionMode(
  value:
    unknown,
): value is DecisionMode {
  return (
    typeof value === "string"
    && (
      DECISION_MODES as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Decision-status guard.
 */
export function isDecisionStatus(
  value:
    unknown,
): value is DecisionStatus {
  return (
    typeof value === "string"
    && (
      DECISION_STATUSES as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Decision epistemic-status guard.
 */
export function isDecisionEpistemicStatus(
  value:
    unknown,
): value is DecisionEpistemicStatus {
  return (
    isSaiEpistemicState(
      value,
    )
    && (
      DECISION_EPISTEMIC_STATES as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Candidate-disposition guard.
 */
export function isDecisionCandidateDisposition(
  value:
    unknown,
): value is DecisionCandidateDisposition {
  return (
    typeof value === "string"
    && (
      DECISION_CANDIDATE_DISPOSITIONS as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Review-status guard.
 */
export function isDecisionReviewStatus(
  value:
    unknown,
): value is DecisionReviewStatus {
  return (
    typeof value === "string"
    && (
      DECISION_REVIEW_STATUSES as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Review-outcome guard.
 */
export function isDecisionReviewOutcome(
  value:
    unknown,
): value is DecisionReviewOutcome {
  return (
    typeof value === "string"
    && (
      DECISION_REVIEW_OUTCOMES as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Origin-operator guard.
 */
export function isDecisionOriginOperator(
  value:
    unknown,
): value is DecisionOriginOperator {
  return (
    typeof value === "string"
    && (
      DECISION_ORIGIN_OPERATORS as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Parent-relation guard.
 */
export function isDecisionParentRelation(
  value:
    unknown,
): value is DecisionParentRelation {
  return (
    typeof value === "string"
    && (
      DECISION_PARENT_RELATIONS as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Validate factory input.
 */
function validateDecisionInput(
  input:
    CreateDecisionRecordInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_INPUT",
      "Decision input must be an ordinary object.",
    );
  }

  const candidateIds =
    input.candidates.map(
      candidate =>
        candidate.candidateId,
    );

  const record:
    DecisionRecord = {
      id:
        input.id,

      type:
        DECISION_RECORD_TYPE,

      status:
        input.status,

      mode:
        input.mode,

      epistemicStatus:
        input.epistemicStatus,

      objectiveId:
        input.objectiveId,

      candidates:
        input.candidates,

      selectedCandidateIds:
        input.selectedCandidateIds
        ?? [],

      recommendedCandidateIds:
        input.recommendedCandidateIds
        ?? [],

      rejectedCandidateIds:
        input.rejectedCandidateIds
        ?? [],

      preservedCandidateIds:
        input.preservedCandidateIds
        ?? [],

      ...(input.resultingCandidateId
        !== undefined
        ? {
            resultingCandidateId:
              input.resultingCandidateId,
          }
        : {}),

      conflicts:
        input.conflicts
        ?? [],

      unknowns:
        input.unknowns
        ?? [],

      conditions:
        input.conditions
        ?? [],

      ...(input.rationale
        !== undefined
        ? {
            rationale:
              input.rationale,
          }
        : {}),

      review: {
        status:
          input.review.status,

        ...(input.review.reviewId
          !== undefined
          ? {
              reviewId:
                input.review.reviewId,
            }
          : {}),

        reviewerIds:
          input.review.reviewerIds
          ?? [],

        ...(input.review.completedAt
          !== undefined
          ? {
              completedAt:
                input.review.completedAt,
            }
          : {}),

        ...(input.review.outcome
          !== undefined
          ? {
              outcome:
                input.review.outcome,
            }
          : {}),
      },

      ...(input.effectiveAt
        !== undefined
        ? {
            effectiveAt:
              input.effectiveAt,
          }
        : {}),

      ...(input.expiresAt
        !== undefined
        ? {
            expiresAt:
              input.expiresAt,
          }
        : {}),

      decidedAt:
        input.decidedAt,

      labels:
        input.labels
        ?? [],

      lineage: {
        recordId:
          input.lineage.recordId,

        operationId:
          input.lineage.operationId,

        operator:
          input.lineage.operator,

        contextId:
          input.lineage.contextId,

        parents:
          input.lineage.parents
          ?? [],

        sourceOperationIds:
          input.lineage
            .sourceOperationIds
          ?? [],

        candidateIds:
          input.lineage.candidateIds
          ?? candidateIds,

        supersedes:
          input.lineage.supersedes
          ?? [],

        supersededBy:
          input.lineage.supersededBy
          ?? [],

        preservedBranchIds:
          input.lineage
            .preservedBranchIds
          ?? [],
      },
    };

  assertDecisionRecord(
    record,
  );
}


/**
 * Validate candidate results.
 */
function validateCandidates(
  value:
    unknown,
): asserts value is readonly DecisionCandidateResult[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw decisionError(
      "EMPTY_DECISION_CANDIDATES",
      "A decision requires at least one candidate result.",
      "decision.candidates",
    );
  }

  const candidateIds:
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
      throw decisionError(
        "INVALID_DECISION_CANDIDATE",
        "Decision candidate result must be an ordinary object.",
        "decision.candidates",
      );
    }

    validateRequiredString(
      candidate.candidateId,
      "decision.candidates.candidateId",
    );

    if (
      candidate.type !== undefined
      && !isSaiRecordType(
        candidate.type,
      )
    ) {
      throw decisionError(
        "INVALID_DECISION_CANDIDATE_TYPE",
        "Decision candidate has an unsupported record type.",
        "decision.candidates.type",
      );
    }

    if (
      candidate.label !== undefined
    ) {
      validateRequiredString(
        candidate.label,
        "decision.candidates.label",
      );
    }

    if (
      !isDecisionCandidateDisposition(
        candidate.disposition,
      )
    ) {
      throw decisionError(
        "INVALID_CANDIDATE_DISPOSITION",
        "Decision candidate has an unsupported disposition.",
        "decision.candidates.disposition",
      );
    }

    validateStringCollection(
      candidate.evidenceIds,
      "decision.candidates.evidenceIds",
    );

    validateStringCollection(
      candidate.criterionIds,
      "decision.candidates.criterionIds",
    );

    if (
      candidate.rationale !== undefined
    ) {
      validateRequiredString(
        candidate.rationale,
        "decision.candidates.rationale",
      );
    }

    if (
      candidate.branchId !== undefined
    ) {
      validateRequiredString(
        candidate.branchId,
        "decision.candidates.branchId",
      );
    }

    if (
      candidate.disposition === "branched"
      && candidate.branchId === undefined
    ) {
      throw decisionError(
        "BRANCHED_CANDIDATE_WITHOUT_BRANCH",
        "A branched candidate must identify its resulting branch.",
        "decision.candidates.branchId",
      );
    }

    candidateIds.push(
      candidate.candidateId,
    );
  }

  assertUniqueStrings(
    candidateIds,
    "decision.candidates",
  );
}


/**
 * Validate review structure.
 */
function validateReview(
  value:
    unknown,
): asserts value is DecisionReview {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_REVIEW",
      "Decision review must be an ordinary object.",
      "decision.review",
    );
  }

  if (
    !isDecisionReviewStatus(
      value.status,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_REVIEW_STATUS",
      "Decision review has an unsupported status.",
      "decision.review.status",
    );
  }

  if (
    value.reviewId !== undefined
  ) {
    validateRequiredString(
      value.reviewId,
      "decision.review.reviewId",
    );
  }

  validateStringCollection(
    value.reviewerIds,
    "decision.review.reviewerIds",
  );

  if (
    value.completedAt !== undefined
  ) {
    validateTimestamp(
      value.completedAt,
      "decision.review.completedAt",
    );
  }

  if (
    value.outcome !== undefined
    && !isDecisionReviewOutcome(
      value.outcome,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_REVIEW_OUTCOME",
      "Decision review has an unsupported outcome.",
      "decision.review.outcome",
    );
  }

  if (
    value.status === "not-required"
    && (
      value.reviewId !== undefined
      || (
        value.reviewerIds as
          readonly string[]
      ).length > 0
      || value.completedAt !== undefined
      || value.outcome !== undefined
    )
  ) {
    throw decisionError(
      "UNREQUESTED_REVIEW_METADATA",
      "A non-required review cannot carry review metadata.",
      "decision.review",
    );
  }

  if (
    value.status !== "not-required"
    && value.reviewId === undefined
  ) {
    throw decisionError(
      "REVIEW_IDENTIFIER_REQUIRED",
      "The declared review state requires a review identifier.",
      "decision.review.reviewId",
    );
  }

  if (
    value.status === "completed"
    && (
      value.completedAt === undefined
      || value.outcome === undefined
    )
  ) {
    throw decisionError(
      "INCOMPLETE_REVIEW_COMPLETION",
      "A completed review requires a timestamp and explicit outcome.",
      "decision.review",
    );
  }

  if (
    value.status === "rejected"
    && value.outcome !== "rejected"
  ) {
    throw decisionError(
      "REJECTED_REVIEW_MISMATCH",
      "A rejected review status must retain rejected outcome.",
      "decision.review.outcome",
    );
  }
}


/**
 * Validate decision lineage.
 */
function validateLineage(
  value:
    unknown,

  decisionId:
    string,
): asserts value is DecisionLineage {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_LINEAGE",
      "Decision lineage must be an ordinary object.",
      "decision.lineage",
    );
  }

  validateRequiredString(
    value.recordId,
    "decision.lineage.recordId",
  );

  validateRequiredString(
    value.operationId,
    "decision.lineage.operationId",
  );

  if (
    !isDecisionOriginOperator(
      value.operator,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_OPERATOR",
      "Decision lineage has an unsupported producing operator.",
      "decision.lineage.operator",
    );
  }

  validateRequiredString(
    value.contextId,
    "decision.lineage.contextId",
  );

  if (
    !Array.isArray(
      value.parents,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_PARENTS",
      "Decision lineage parents must be an array.",
      "decision.lineage.parents",
    );
  }

  const parentIds:
    string[] = [];

  for (
    const parent
    of value.parents
  ) {
    if (
      !isOrdinaryRecord(
        parent,
      )
    ) {
      throw decisionError(
        "INVALID_DECISION_PARENT",
        "Decision parent must be an ordinary object.",
        "decision.lineage.parents",
      );
    }

    validateRequiredString(
      parent.id,
      "decision.lineage.parent.id",
    );

    if (
      !isDecisionParentRelation(
        parent.relation,
      )
    ) {
      throw decisionError(
        "INVALID_DECISION_PARENT_RELATION",
        "Decision parent has an unsupported relationship.",
        "decision.lineage.parent.relation",
      );
    }

    if (
      parent.id === decisionId
    ) {
      throw decisionError(
        "SELF_PARENT_DECISION",
        "A decision cannot be its own parent.",
        "decision.lineage.parents",
      );
    }

    parentIds.push(
      parent.id,
    );
  }

  assertUniqueStrings(
    parentIds,
    "decision.lineage.parents",
  );

  validateStringCollection(
    value.sourceOperationIds,
    "decision.lineage.sourceOperationIds",
  );

  validateStringCollection(
    value.candidateIds,
    "decision.lineage.candidateIds",
  );

  validateStringCollection(
    value.supersedes,
    "decision.lineage.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "decision.lineage.supersededBy",
  );

  validateStringCollection(
    value.preservedBranchIds,
    "decision.lineage.preservedBranchIds",
  );
}


/**
 * Validate cross-field decision semantics.
 */
function validateDecisionSemantics(
  value:
    DecisionRecord,
): void {
  const candidateIds =
    value.candidates.map(
      candidate =>
        candidate.candidateId,
    );

  const knownCandidates =
    new Set(
      candidateIds,
    );

  const classifications = [
    {
      name:
        "selected",

      values:
        value.selectedCandidateIds,
    },
    {
      name:
        "recommended",

      values:
        value.recommendedCandidateIds,
    },
    {
      name:
        "rejected",

      values:
        value.rejectedCandidateIds,
    },
    {
      name:
        "preserved",

      values:
        value.preservedCandidateIds,
    },
  ] as const;

  const ownership =
    new Map<
      string,
      string
    >();

  for (
    const classification
    of classifications
  ) {
    for (
      const candidateId
      of classification.values
    ) {
      if (
        !knownCandidates.has(
          candidateId,
        )
      ) {
        throw decisionError(
          "UNKNOWN_DECISION_CANDIDATE",
          `Decision classification references unknown candidate "${candidateId}".`,
          `decision.${classification.name}CandidateIds`,
          [
            candidateId,
          ],
        );
      }

      const existing =
        ownership.get(
          candidateId,
        );

      if (
        existing !== undefined
      ) {
        throw decisionError(
          "OVERLAPPING_CANDIDATE_CLASSIFICATIONS",
          `Candidate "${candidateId}" appears in both ${existing} and ${classification.name}.`,
          "decision.candidates",
          [
            candidateId,
          ],
        );
      }

      ownership.set(
        candidateId,
        classification.name,
      );
    }
  }

  for (
    const candidate
    of value.candidates
  ) {
    const expected =
      aggregateDisposition(
        candidate.disposition,
      );

    if (
      expected !== undefined
      && ownership.get(
        candidate.candidateId,
      ) !== expected
    ) {
      throw decisionError(
        "CANDIDATE_DISPOSITION_MISMATCH",
        `Candidate "${candidate.candidateId}" disposition does not match its aggregate classification.`,
        "decision.candidates",
        [
          candidate.candidateId,
        ],
      );
    }
  }

  if (
    value.resultingCandidateId
    !== undefined
    && !knownCandidates.has(
      value.resultingCandidateId,
    )
  ) {
    throw decisionError(
      "UNKNOWN_RESULTING_CANDIDATE",
      "The resulting candidate is absent from the decision candidates.",
      "decision.resultingCandidateId",
      [
        value.resultingCandidateId,
      ],
    );
  }

  if (
    value.mode === "select"
    && isFinalDecisionStatus(
      value.status,
    )
    && value.selectedCandidateIds
      .length === 0
  ) {
    throw decisionError(
      "SELECTION_WITHOUT_CANDIDATE",
      "A completed selection requires at least one selected candidate.",
      "decision.selectedCandidateIds",
    );
  }

  if (
    value.mode === "recommend"
    && isFinalDecisionStatus(
      value.status,
    )
    && value.recommendedCandidateIds
      .length === 0
  ) {
    throw decisionError(
      "RECOMMENDATION_WITHOUT_CANDIDATE",
      "A completed recommendation requires at least one recommended candidate.",
      "decision.recommendedCandidateIds",
    );
  }

  if (
    value.mode === "reconcile"
    && isFinalDecisionStatus(
      value.status,
    )
    && value.resultingCandidateId
      === undefined
  ) {
    throw decisionError(
      "RECONCILIATION_WITHOUT_RESULT",
      "A completed reconciliation requires a resulting candidate.",
      "decision.resultingCandidateId",
    );
  }

  if (
    value.mode === "branch"
    && value.candidates.filter(
      candidate =>
        candidate.disposition
        === "branched",
    ).length < 2
  ) {
    throw decisionError(
      "BRANCH_DECISION_TOO_SMALL",
      "A branch decision requires at least two branched candidates.",
      "decision.candidates",
    );
  }

  if (
    value.mode === "defer"
    && value.status !== "deferred"
    && value.status
    !== "conditionally-decided"
  ) {
    throw decisionError(
      "DEFERRED_MODE_STATUS_MISMATCH",
      "Deferred mode requires deferred or conditionally-decided status.",
      "decision.status",
    );
  }

  if (
    value.mode === "reject"
    && isFinalDecisionStatus(
      value.status,
    )
    && value.rejectedCandidateIds
      .length === 0
  ) {
    throw decisionError(
      "REJECTION_WITHOUT_CANDIDATE",
      "A completed rejection requires at least one rejected candidate.",
      "decision.rejectedCandidateIds",
    );
  }

  if (
    value.status === "decided"
    && (
      value.conflicts.length > 0
      || value.unknowns.length > 0
      || value.conditions.length > 0
      || value.review.status
        === "required"
      || value.review.status
        === "pending"
    )
  ) {
    throw decisionError(
      "UNBOUNDED_DECIDED_STATUS",
      "A decision retaining conflicts, unknowns, conditions, or pending review must be conditionally decided.",
      "decision.status",
    );
  }

  if (
    value.effectiveAt !== undefined
    && value.expiresAt !== undefined
    && Date.parse(
      value.expiresAt,
    )
    <= Date.parse(
      value.effectiveAt,
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_EXPIRATION",
      "Decision expiration must occur after its effective time.",
      "decision.expiresAt",
    );
  }

  if (
    value.review.completedAt !== undefined
    && Date.parse(
      value.review.completedAt,
    )
    > Date.parse(
      value.decidedAt,
    )
  ) {
    throw decisionError(
      "REVIEW_AFTER_DECISION",
      "The review retained by a decision cannot complete after the decision was recorded.",
      "decision.review.completedAt",
    );
  }

  if (
    value.lineage.supersedes
      .includes(
        value.id,
      )
    || value.lineage.supersededBy
      .includes(
        value.id,
      )
  ) {
    throw decisionError(
      "SELF_SUPERSESSION",
      "A decision cannot supersede itself.",
      "decision.lineage",
    );
  }

  assertNoOverlap(
    value.lineage.supersedes,
    value.lineage.supersededBy,
    "A decision cannot both supersede and be superseded by the same decision.",
    "decision.lineage",
  );

  if (
    value.status === "superseded"
    && value.lineage
      .supersededBy.length === 0
  ) {
    throw decisionError(
      "SUPERSEDED_WITHOUT_SUCCESSOR",
      "A superseded decision must identify at least one superseding decision.",
      "decision.lineage.supersededBy",
    );
  }

  if (
    value.status !== "superseded"
    && value.lineage
      .supersededBy.length > 0
  ) {
    throw decisionError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "A decision with superseding records must retain superseded status.",
      "decision.status",
    );
  }

  assertSameIdentifierSet(
    candidateIds,
    value.lineage.candidateIds,
    "Decision lineage candidates must exactly match the decision candidates.",
    "decision.lineage.candidateIds",
  );

  const candidateBranches =
    value.candidates
      .map(
        candidate =>
          candidate.branchId,
      )
      .filter(
        (
          branchId,
        ): branchId is string =>
          branchId !== undefined,
      );

  for (
    const branchId
    of value.lineage
      .preservedBranchIds
  ) {
    if (
      !candidateBranches.includes(
        branchId,
      )
    ) {
      throw decisionError(
        "UNKNOWN_PRESERVED_BRANCH",
        `Preserved branch "${branchId}" is absent from the decision candidates.`,
        "decision.lineage.preservedBranchIds",
        [
          branchId,
        ],
      );
    }
  }
}


/**
 * Map candidate dispositions to aggregate collections.
 */
function aggregateDisposition(
  value:
    DecisionCandidateDisposition,
):
  | "selected"
  | "recommended"
  | "rejected"
  | "preserved"
  | undefined {
  switch (value) {
    case "selected":
      return "selected";

    case "recommended":
      return "recommended";

    case "rejected":
      return "rejected";

    case "preserved":
      return "preserved";

    default:
      return undefined;
  }
}


/**
 * Whether a lifecycle state represents a completed disposition.
 */
function isFinalDecisionStatus(
  value:
    DecisionStatus,
): boolean {
  return (
    value === "decided"
    || value
    === "conditionally-decided"
  );
}


/**
 * Decision-record error vocabulary.
 *
 * These errors represent malformed records or broken construction.
 *
 * They do not represent:
 *
 *   - a poor decision;
 *   - a rejected candidate;
 *   - a deferred decision;
 *   - disagreement with the decision;
 *   - an expired historical decision;
 *   - an OpenRisk gate;
 *   - authority denial.
 */
export type DecisionRecordErrorCode =
  | "INVALID_DECISION_INPUT"
  | "INVALID_DECISION_RECORD"
  | "INVALID_DECISION_TYPE"
  | "INVALID_DECISION_STATUS"
  | "INVALID_DECISION_MODE"
  | "INVALID_DECISION_EPISTEMIC_STATUS"
  | "EMPTY_DECISION_CANDIDATES"
  | "INVALID_DECISION_CANDIDATE"
  | "INVALID_DECISION_CANDIDATE_TYPE"
  | "INVALID_CANDIDATE_DISPOSITION"
  | "BRANCHED_CANDIDATE_WITHOUT_BRANCH"
  | "INVALID_DECISION_REVIEW"
  | "INVALID_DECISION_REVIEW_STATUS"
  | "INVALID_DECISION_REVIEW_OUTCOME"
  | "UNREQUESTED_REVIEW_METADATA"
  | "REVIEW_IDENTIFIER_REQUIRED"
  | "INCOMPLETE_REVIEW_COMPLETION"
  | "REJECTED_REVIEW_MISMATCH"
  | "INVALID_DECISION_LINEAGE"
  | "INVALID_DECISION_OPERATOR"
  | "INVALID_DECISION_PARENTS"
  | "INVALID_DECISION_PARENT"
  | "INVALID_DECISION_PARENT_RELATION"
  | "SELF_PARENT_DECISION"
  | "UNKNOWN_DECISION_CANDIDATE"
  | "OVERLAPPING_CANDIDATE_CLASSIFICATIONS"
  | "CANDIDATE_DISPOSITION_MISMATCH"
  | "UNKNOWN_RESULTING_CANDIDATE"
  | "SELECTION_WITHOUT_CANDIDATE"
  | "RECOMMENDATION_WITHOUT_CANDIDATE"
  | "RECONCILIATION_WITHOUT_RESULT"
  | "BRANCH_DECISION_TOO_SMALL"
  | "DEFERRED_MODE_STATUS_MISMATCH"
  | "REJECTION_WITHOUT_CANDIDATE"
  | "UNBOUNDED_DECIDED_STATUS"
  | "INVALID_DECISION_EXPIRATION"
  | "REVIEW_AFTER_DECISION"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "DECISION_CANDIDATE_SET_MISMATCH"
  | "UNKNOWN_PRESERVED_BRANCH"
  | "DUPLICATE_DECISION_VALUE"
  | "OVERLAPPING_DECISION_VALUES"
  | "INVALID_DECISION_TIMESTAMP"
  | "INVALID_DECISION_VALUE";


export interface DecisionRecordErrorOptions {
  readonly code:
    DecisionRecordErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  readonly cause?:
    unknown;
}


/**
 * Canonical decision-record failure.
 */
export class DecisionRecordError
  extends Error {

  readonly code:
    DecisionRecordErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      DecisionRecordErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "DecisionRecordError";

    this.code =
      options.code;

    if (
      options.path !== undefined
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
      options.cause !== undefined
    ) {
      this.cause =
        options.cause;
    }
  }
}


/**
 * Construct a bounded decision-record error.
 */
function decisionError(
  code:
    DecisionRecordErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): DecisionRecordError {
  return new DecisionRecordError({
    code,
    message,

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
 * Validate a string collection.
 */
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
    throw decisionError(
      "INVALID_DECISION_VALUE",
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


/**
 * Validate a required string.
 */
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
    throw decisionError(
      "INVALID_DECISION_VALUE",
      `${path} cannot be empty.`,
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
): asserts value is string {
  if (
    typeof value !== "string"
    || Number.isNaN(
      Date.parse(
        value,
      ),
    )
  ) {
    throw decisionError(
      "INVALID_DECISION_TIMESTAMP",
      `${path} is not a valid timestamp.`,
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
): void {
  const duplicates =
    duplicateValues(
      values,
    );

  if (
    duplicates.length > 0
  ) {
    throw decisionError(
      "DUPLICATE_DECISION_VALUE",
      `${path} contains duplicate values.`,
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
          value =>
            secondSet.has(
              value,
            ),
        ),
      ),
    ];

  if (
    overlap.length > 0
  ) {
    throw decisionError(
      "OVERLAPPING_DECISION_VALUES",
      message,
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

  path:
    string,
): void {
  assertUniqueStrings(
    first,
    path,
  );

  assertUniqueStrings(
    second,
    path,
  );

  const firstSet =
    new Set(
      first,
    );

  if (
    first.length !== second.length
    || second.some(
      value =>
        !firstSet.has(
          value,
        ),
    )
  ) {
    throw decisionError(
      "DECISION_CANDIDATE_SET_MISMATCH",
      message,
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
 * Copy and freeze a validated string collection.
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
 * Test for an ordinary record.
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


/**
 * Freeze ordinary decision-owned values.
 */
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
