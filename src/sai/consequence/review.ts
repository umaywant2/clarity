/**
 * NIMMS / SAI
 * Consequence review requirement.
 *
 * A ReviewRequirement represents an explicit structural requirement for
 * review associated with a consequence.
 *
 * Review answers:
 *
 *   "What review must occur, who or what role may satisfy it, what
 *    evidence must be considered, and what is the current review
 *    lifecycle?"
 *
 * It may reference:
 *
 *   - a Consequence;
 *   - a ConsequenceClassification;
 *   - a ReversibilityAssessment;
 *   - explicit evidence and unresolved structure;
 *   - required reviewer roles or reviewer identifiers;
 *   - one or more attributable review decisions.
 *
 * It does NOT:
 *
 *   - authorize execution;
 *   - deny execution;
 *   - replace OpenRisk;
 *   - determine consequence level;
 *   - determine reversibility;
 *   - infer reviewer authority;
 *   - execute an operation;
 *   - mutate the consequence;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   review required   != review completed
 *   review completed  != review approved
 *   review approved   != execution authorized
 *   reviewer identity != reviewer authority
 *   reviewer role     != authority proof
 *   rejected review   != malformed consequence
 *   waived review     != approved review
 *   pending review    != denied execution
 *   review evidence   != review conclusion
 */

import type {
  Consequence,
  ConsequenceSurface,
} from "./consequence";

import {
  assertConsequence,
  isConsequenceSurface,
} from "./consequence";

import type {
  ConsequenceClassification,
  ConsequenceLevel,
} from "./classification";

import {
  assertConsequenceClassification,
  compareConsequenceLevels,
} from "./classification";

import type {
  ReversibilityAssessment,
  ReversibilityState,
} from "./reversibility";

import {
  assertReversibilityAssessment,
  isReversibilityState,
} from "./reversibility";


/**
 * Review-requirement discriminator.
 */
export const REVIEW_REQUIREMENT_TYPE =
  "review-requirement" as const;


/**
 * Review lifecycle.
 *
 * `not-required`
 *     Policy explicitly determines that no review is required.
 *
 * `required`
 *     Review is required but has not started.
 *
 * `pending`
 *     Review has begun and remains incomplete.
 *
 * `approved`
 *     All required review structure has produced an approval outcome.
 *
 * `rejected`
 *     Review has produced an explicit rejection outcome.
 *
 * `deferred`
 *     Review has been explicitly postponed.
 *
 * `waived`
 *     Review requirement was explicitly waived by an attributable
 *     waiver decision.
 *
 * `canceled`
 *     The review requirement was withdrawn.
 *
 * No status in this vocabulary grants execution authority.
 */
export const REVIEW_STATUSES =
  Object.freeze([
    "not-required",
    "required",
    "pending",
    "approved",
    "rejected",
    "deferred",
    "waived",
    "canceled",
  ] as const);


export type ReviewStatus =
  typeof REVIEW_STATUSES[number];


/**
 * Review priority.
 *
 * Priority controls review ordering or handling expectations only.
 * It does not alter consequence classification.
 */
export const REVIEW_PRIORITIES =
  Object.freeze([
    "routine",
    "elevated",
    "high",
    "critical",
  ] as const);


export type ReviewPriority =
  typeof REVIEW_PRIORITIES[number];


/**
 * One individual review decision.
 *
 * `approve`
 *     Reviewer supports satisfying the review requirement.
 *
 * `reject`
 *     Reviewer does not support satisfying the review requirement.
 *
 * `defer`
 *     Reviewer requests that the review remain unresolved.
 *
 * `abstain`
 *     Reviewer records participation without an approval or rejection.
 */
export const REVIEW_DECISIONS =
  Object.freeze([
    "approve",
    "reject",
    "defer",
    "abstain",
  ] as const);


export type ReviewDecision =
  typeof REVIEW_DECISIONS[number];


/**
 * Requirement aggregation rule.
 *
 * `all`
 *     Every required reviewer slot must approve.
 *
 * `any`
 *     At least one required reviewer slot must approve and none may
 *     reject.
 *
 * `quorum`
 *     A declared number of reviewer slots must approve and none may
 *     reject.
 *
 * Rejection remains explicit and dominant in this implementation.
 */
export const REVIEW_AGGREGATION_MODES =
  Object.freeze([
    "all",
    "any",
    "quorum",
  ] as const);


export type ReviewAggregationMode =
  typeof REVIEW_AGGREGATION_MODES[number];


/**
 * How one review slot may be satisfied.
 *
 * `person`
 *     One explicit reviewer identifier.
 *
 * `role`
 *     One declared reviewer role.
 *
 * `either`
 *     Either the declared reviewer identifier or role may satisfy the
 *     slot.
 *
 * A role or ID names an expected review participant only. This module
 * does not verify authority.
 */
export const REVIEWER_REQUIREMENT_MODES =
  Object.freeze([
    "person",
    "role",
    "either",
  ] as const);


export type ReviewerRequirementMode =
  typeof REVIEWER_REQUIREMENT_MODES[number];


/**
 * One required reviewer slot.
 */
export interface ReviewerRequirement {
  readonly id:
    string;

  readonly mode:
    ReviewerRequirementMode;

  readonly reviewerId?:
    string;

  readonly role?:
    string;

  readonly required:
    boolean;
}


/**
 * Input accepted for one reviewer slot.
 */
export interface CreateReviewerRequirementInput {
  readonly id:
    string;

  readonly mode:
    ReviewerRequirementMode;

  readonly reviewerId?:
    string;

  readonly role?:
    string;

  readonly required?:
    boolean;
}


/**
 * One attributable review decision.
 *
 * This structure records what a reviewer declared. It does not verify
 * that the reviewer had authority to make the declaration.
 */
export interface ReviewDecisionRecord {
  readonly id:
    string;

  readonly reviewerId:
    string;

  readonly reviewerRoles:
    readonly string[];

  readonly decision:
    ReviewDecision;

  readonly rationale?:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly decidedAt:
    string;
}


/**
 * Input accepted for one review decision.
 */
export interface CreateReviewDecisionInput {
  readonly id:
    string;

  readonly reviewerId:
    string;

  readonly reviewerRoles?:
    readonly string[];

  readonly decision:
    ReviewDecision;

  readonly rationale?:
    string;

  readonly evidenceIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly decidedAt:
    string;
}


/**
 * Explicit review policy.
 *
 * The policy determines whether review is structurally required and how
 * an included review is satisfied.
 *
 * It does not determine reviewer authority.
 */
export interface ReviewPolicy {
  readonly id:
    string;

  /**
   * Lowest consequence level requiring review.
   */
  readonly minimumLevel:
    ConsequenceLevel;

  /**
   * Consequence surfaces that require review irrespective of the
   * minimum level.
   */
  readonly requiredSurfaces:
    readonly ConsequenceSurface[];

  /**
   * Reversibility states that require review.
   */
  readonly requiredReversibilityStates:
    readonly ReversibilityState[];

  /**
   * Whether crossing the consequence's declared affected-scope boundary
   * requires review.
   */
  readonly requireForBoundaryCrossing:
    boolean;

  /**
   * Whether unresolved consequence, classification, or reversibility
   * structure requires review.
   */
  readonly requireForUnknowns:
    boolean;

  readonly requireForConflicts:
    boolean;

  readonly aggregation:
    ReviewAggregationMode;

  /**
   * Required only when aggregation is quorum.
   */
  readonly quorum?:
    number;

  readonly reviewers:
    readonly ReviewerRequirement[];
}


/**
 * Partial policy accepted by createReviewRequirement().
 */
export interface CreateReviewPolicyInput {
  readonly id:
    string;

  readonly minimumLevel?:
    ConsequenceLevel;

  readonly requiredSurfaces?:
    readonly ConsequenceSurface[];

  readonly requiredReversibilityStates?:
    readonly ReversibilityState[];

  readonly requireForBoundaryCrossing?:
    boolean;

  readonly requireForUnknowns?:
    boolean;

  readonly requireForConflicts?:
    boolean;

  readonly aggregation?:
    ReviewAggregationMode;

  readonly quorum?:
    number;

  readonly reviewers?:
    readonly CreateReviewerRequirementInput[];
}


/**
 * Attributable reasons that caused review to be required.
 */
export interface ReviewReason {
  readonly id:
    string;

  readonly description:
    string;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Review attribution.
 *
 * Observer identity remains attribution rather than authority.
 */
export interface ReviewAttribution {
  readonly observerContextId:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;
}


/**
 * Explicit waiver.
 *
 * A waiver is not equivalent to approval and does not authorize
 * execution.
 */
export interface ReviewWaiver {
  readonly id:
    string;

  readonly waivedBy:
    string;

  readonly rationale:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly waivedAt:
    string;
}


/**
 * Input accepted for one waiver.
 */
export interface CreateReviewWaiverInput {
  readonly id:
    string;

  readonly waivedBy:
    string;

  readonly rationale:
    string;

  readonly evidenceIds?:
    readonly string[];

  readonly waivedAt:
    string;
}


/**
 * Canonical immutable review requirement.
 */
export interface ReviewRequirement {
  readonly id:
    string;

  readonly type:
    typeof REVIEW_REQUIREMENT_TYPE;

  readonly consequenceId:
    string;

  readonly classificationId?:
    string;

  readonly reversibilityAssessmentId?:
    string;

  readonly policyId:
    string;

  readonly status:
    ReviewStatus;

  readonly priority:
    ReviewPriority;

  readonly required:
    boolean;

  readonly reasons:
    readonly ReviewReason[];

  readonly reviewers:
    readonly ReviewerRequirement[];

  readonly aggregation:
    ReviewAggregationMode;

  readonly quorum?:
    number;

  readonly decisions:
    readonly ReviewDecisionRecord[];

  readonly waiver?:
    ReviewWaiver;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  /**
   * Review structure by itself never grants execution authority.
   */
  readonly authorizesExecution:
    false;

  readonly createdAt:
    string;

  readonly resolvedAt?:
    string;

  readonly attribution:
    ReviewAttribution;
}


/**
 * Input accepted by createReviewRequirement().
 */
export interface CreateReviewRequirementInput {
  readonly id:
    string;

  readonly consequence:
    Consequence;

  readonly classification?:
    ConsequenceClassification;

  readonly reversibility?:
    ReversibilityAssessment;

  readonly policy:
    CreateReviewPolicyInput;

  readonly priority?:
    ReviewPriority;

  readonly decisions?:
    readonly CreateReviewDecisionInput[];

  readonly waiver?:
    CreateReviewWaiverInput;

  readonly evidenceIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly createdAt:
    string;

  readonly attribution:
    ReviewAttribution;
}


/**
 * Create one canonical immutable review requirement.
 *
 * The function:
 *
 *   1. validates consequence and optional assessments;
 *   2. evaluates explicit review policy;
 *   3. creates attributable review reasons;
 *   4. validates reviewer decisions against declared reviewer slots;
 *   5. derives the current review lifecycle.
 *
 * It does not verify reviewer authority and does not authorize execution.
 */
export function createReviewRequirement(
  input:
    CreateReviewRequirementInput,
): ReviewRequirement {
  validateCreateInput(
    input,
  );

  const policy =
    normalizePolicy(
      input.policy,
    );

  const reasons =
    deriveReviewReasons(
      input.consequence,
      input.classification,
      input.reversibility,
      policy,
    );

  const required =
    reasons.length > 0;

  const decisions =
    Object.freeze(
      (
        input.decisions
        ?? []
      ).map(
        decision =>
          freezeDecision(
            decision,
          ),
      ),
    );

  validateDecisionsAgainstReviewers(
    decisions,
    policy.reviewers,
  );

  const waiver =
    input.waiver
    !== undefined
      ? freezeWaiver(
          input.waiver,
        )
      : undefined;

  if (
    waiver !== undefined
    && !required
  ) {
    throw reviewError(
      "WAIVER_WITHOUT_REVIEW_REQUIREMENT",
      "A review that is not required cannot be waived.",
      "review.waiver",
    );
  }

  const status =
    deriveReviewStatus(
      required,
      decisions,
      policy,
      waiver,
    );

  const resolvedAt =
    deriveResolvedAt(
      status,
      decisions,
      waiver,
    );

  const requirement:
    ReviewRequirement = {
      id:
        input.id,

      type:
        REVIEW_REQUIREMENT_TYPE,

      consequenceId:
        input.consequence.id,

      ...(input.classification
        !== undefined
        ? {
            classificationId:
              input.classification.id,
          }
        : {}),

      ...(input.reversibility
        !== undefined
        ? {
            reversibilityAssessmentId:
              input.reversibility.id,
          }
        : {}),

      policyId:
        policy.id,

      status,

      priority:
        input.priority
        ?? deriveReviewPriority(
          input.consequence,
          input.classification,
        ),

      required,

      reasons,

      reviewers:
        policy.reviewers,

      aggregation:
        policy.aggregation,

      ...(policy.quorum
        !== undefined
        ? {
            quorum:
              policy.quorum,
          }
        : {}),

      decisions,

      ...(waiver !== undefined
        ? {
            waiver,
          }
        : {}),

      evidenceIds:
        uniqueStrings([
          ...(input.evidenceIds
            ?? []),

          ...input.consequence
            .evidenceIds,

          ...(
            input.classification
              ?.evidenceIds
            ?? []
          ),

          ...(
            input.reversibility
              ?.evidenceIds
            ?? []
          ),

          ...reasons.flatMap(
            reason =>
              reason.evidenceIds,
          ),

          ...decisions.flatMap(
            decision =>
              decision.evidenceIds,
          ),

          ...(
            waiver?.evidenceIds
            ?? []
          ),
        ]),

      unknowns:
        uniqueStrings([
          ...(input.unknowns
            ?? []),

          ...input.consequence
            .unknowns,

          ...(
            input.classification
              ?.unknowns
            ?? []
          ),

          ...(
            input.reversibility
              ?.unknowns
            ?? []
          ),

          ...decisions.flatMap(
            decision =>
              decision.unknowns,
          ),
        ]),

      conflicts:
        uniqueStrings([
          ...(input.conflicts
            ?? []),

          ...input.consequence
            .conflicts,

          ...(
            input.classification
              ?.conflicts
            ?? []
          ),

          ...(
            input.reversibility
              ?.conflicts
            ?? []
          ),

          ...decisions.flatMap(
            decision =>
              decision.conflicts,
          ),
        ]),

      authorizesExecution:
        false as const,

      createdAt:
        input.createdAt,

      ...(resolvedAt !== undefined
        ? {
            resolvedAt,
          }
        : {}),

      attribution:
        freezeAttribution(
          input.attribution,
        ),
    };

  assertReviewRequirement(
    requirement,
  );

  return deepFreeze(
    requirement,
  );
}


/**
 * Derive whether review policy is triggered.
 *
 * Review requirement is based only on explicit policy and explicit
 * structural inputs.
 */
export function deriveReviewReasons(
  consequence:
    Consequence,

  classification:
    ConsequenceClassification
    | undefined,

  reversibility:
    ReversibilityAssessment
    | undefined,

  policy:
    ReviewPolicy,
): readonly ReviewReason[] {
  assertConsequence(
    consequence,
  );

  if (
    classification !== undefined
  ) {
    assertConsequenceClassification(
      classification,
    );

    if (
      classification.consequenceId
      !== consequence.id
    ) {
      throw reviewError(
        "REVIEW_CLASSIFICATION_MISMATCH",
        "Classification does not belong to the supplied consequence.",
        "review.classification",
      );
    }
  }

  if (
    reversibility !== undefined
  ) {
    assertReversibilityAssessment(
      reversibility,
    );

    if (
      reversibility.consequenceId
      !== consequence.id
    ) {
      throw reviewError(
        "REVIEW_REVERSIBILITY_MISMATCH",
        "Reversibility assessment does not belong to the supplied consequence.",
        "review.reversibility",
      );
    }
  }

  const reasons:
    ReviewReason[] = [];

  const effectiveLevel =
    classification?.level
    ?? consequence.level;

  if (
    compareConsequenceLevels(
      effectiveLevel,
      policy.minimumLevel,
    ) >= 0
  ) {
    reasons.push(
      createReason(
        "level",
        `Consequence level ${effectiveLevel} meets or exceeds review threshold ${policy.minimumLevel}.`,
        classification
          ?.evidenceIds
        ?? consequence.evidenceIds,
      ),
    );
  }

  const matchedSurfaces =
    consequence.surfaces.filter(
      surface =>
        policy.requiredSurfaces
          .includes(
            surface,
          ),
    );

  for (
    const surface
    of matchedSurfaces
  ) {
    reasons.push(
      createReason(
        `surface:${surface}`,
        `Consequence surface "${surface}" requires review.`,
        consequence.effects
          .filter(
            effect =>
              effect.surface
              === surface,
          )
          .flatMap(
            effect =>
              effect.evidenceIds,
          ),
      ),
    );
  }

  if (
    policy.requireForBoundaryCrossing
    && consequence
      .affectedScope
      .crossesBoundary
  ) {
    reasons.push(
      createReason(
        "boundary-crossing",
        "Consequence crosses its declared affected-scope boundary.",
        consequence.evidenceIds,
      ),
    );
  }

  if (
    reversibility !== undefined
    && policy
      .requiredReversibilityStates
      .includes(
        reversibility.state,
      )
  ) {
    reasons.push(
      createReason(
        `reversibility:${reversibility.state}`,
        `Reversibility state "${reversibility.state}" requires review.`,
        reversibility.evidenceIds,
      ),
    );
  }

  const unknowns =
    uniqueStrings([
      ...consequence.unknowns,

      ...(
        classification?.unknowns
        ?? []
      ),

      ...(
        reversibility?.unknowns
        ?? []
      ),
    ]);

  if (
    policy.requireForUnknowns
    && unknowns.length > 0
  ) {
    reasons.push(
      createReason(
        "unknowns",
        "Unresolved consequence structure requires review.",
        [],
      ),
    );
  }

  const conflicts =
    uniqueStrings([
      ...consequence.conflicts,

      ...(
        classification?.conflicts
        ?? []
      ),

      ...(
        reversibility?.conflicts
        ?? []
      ),
    ]);

  if (
    policy.requireForConflicts
    && conflicts.length > 0
  ) {
    reasons.push(
      createReason(
        "conflicts",
        "Conflicting consequence structure requires review.",
        conflicts,
      ),
    );
  }

  return Object.freeze(
    reasons,
  );
}


/**
 * Derive review lifecycle from requirement, decisions, policy, and
 * optional waiver.
 *
 * Approval means only that the review requirement was satisfied.
 * It does not authorize execution.
 */
export function deriveReviewStatus(
  required:
    boolean,

  decisions:
    readonly ReviewDecisionRecord[],

  policy:
    ReviewPolicy,

  waiver?:
    ReviewWaiver,
): ReviewStatus {
  if (
    !required
  ) {
    return "not-required";
  }

  if (
    waiver !== undefined
  ) {
    return "waived";
  }

  if (
    decisions.length === 0
  ) {
    return "required";
  }

  if (
    decisions.some(
      decision =>
        decision.decision
        === "reject",
    )
  ) {
    return "rejected";
  }

  if (
    decisions.some(
      decision =>
        decision.decision
        === "defer",
    )
  ) {
    return "deferred";
  }

  const satisfiedSlots =
    policy.reviewers.filter(
      reviewer =>
        reviewer.required
        && decisions.some(
          decision =>
            decision.decision
            === "approve"
            && decisionSatisfiesReviewer(
              decision,
              reviewer,
            ),
        ),
    );

  const requiredSlots =
    policy.reviewers.filter(
      reviewer =>
        reviewer.required,
    );

  switch (
    policy.aggregation
  ) {
    case "all":
      if (
        requiredSlots.length > 0
        && satisfiedSlots.length
        === requiredSlots.length
      ) {
        return "approved";
      }

      break;

    case "any":
      if (
        satisfiedSlots.length > 0
      ) {
        return "approved";
      }

      break;

    case "quorum":
      if (
        satisfiedSlots.length
        >= (
          policy.quorum
          ?? 0
        )
      ) {
        return "approved";
      }

      break;
  }

  return "pending";
}


/**
 * Validate a review requirement crossing repository, serialization,
 * composition, or test boundaries.
 */
export function assertReviewRequirement(
  value:
    unknown,
): asserts value is ReviewRequirement {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw reviewError(
      "INVALID_REVIEW_REQUIREMENT",
      "Review requirement must be an ordinary object.",
    );
  }

  if (
    value.type
    !== REVIEW_REQUIREMENT_TYPE
  ) {
    throw reviewError(
      "INVALID_REVIEW_REQUIREMENT_TYPE",
      "Review requirement has an invalid type discriminator.",
      "review.type",
    );
  }

  validateRequiredString(
    value.id,
    "review.id",
  );

  validateRequiredString(
    value.consequenceId,
    "review.consequenceId",
  );

  if (
    value.classificationId
    !== undefined
  ) {
    validateRequiredString(
      value.classificationId,
      "review.classificationId",
    );
  }

  if (
    value.reversibilityAssessmentId
    !== undefined
  ) {
    validateRequiredString(
      value.reversibilityAssessmentId,
      "review.reversibilityAssessmentId",
    );
  }

  validateRequiredString(
    value.policyId,
    "review.policyId",
  );

  if (
    !isReviewStatus(
      value.status,
    )
  ) {
    throw reviewError(
      "INVALID_REVIEW_STATUS",
      "Review requirement has an unsupported status.",
      "review.status",
    );
  }

  if (
    !isReviewPriority(
      value.priority,
    )
  ) {
    throw reviewError(
      "INVALID_REVIEW_PRIORITY",
      "Review requirement has an unsupported priority.",
      "review.priority",
    );
  }

  if (
    typeof value.required
    !== "boolean"
  ) {
    throw reviewError(
      "INVALID_REVIEW_REQUIRED_FLAG",
      "Review required flag must be boolean.",
      "review.required",
    );
  }

  validateReasons(
    value.reasons,
  );

  validateReviewers(
    value.reviewers,
  );

  if (
    !isReviewAggregationMode(
      value.aggregation,
    )
  ) {
    throw reviewError(
      "INVALID_REVIEW_AGGREGATION",
      "Review requirement has an unsupported aggregation mode.",
      "review.aggregation",
    );
  }

  if (
    value.quorum !== undefined
  ) {
    validatePositiveInteger(
      value.quorum,
      "review.quorum",
    );
  }

  if (
    !Array.isArray(
      value.decisions,
    )
  ) {
    throw reviewError(
      "INVALID_REVIEW_DECISIONS",
      "Review decisions must be an array.",
      "review.decisions",
    );
  }

  const decisionIds:
    string[] = [];

  for (
    const decision
    of value.decisions
  ) {
    validateDecision(
      decision,
    );

    decisionIds.push(
      decision.id,
    );
  }

  assertUniqueStrings(
    decisionIds,
    "review.decisions",
  );

  if (
    value.waiver !== undefined
  ) {
    validateWaiver(
      value.waiver,
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "review.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "review.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "review.conflicts",
  );

  if (
    value.authorizesExecution
    !== false
  ) {
    throw reviewError(
      "REVIEW_CLAIMS_AUTHORITY",
      "Review requirement cannot authorize execution.",
      "review.authorizesExecution",
    );
  }

  validateTimestamp(
    value.createdAt,
    "review.createdAt",
  );

  if (
    value.resolvedAt !== undefined
  ) {
    validateTimestamp(
      value.resolvedAt,
      "review.resolvedAt",
    );
  }

  validateAttribution(
    value.attribution,
  );

  validateRequirementSemantics(
    value as unknown as
      ReviewRequirement,
  );
}


/**
 * Non-throwing requirement guard.
 */
export function isReviewRequirement(
  value:
    unknown,
): value is ReviewRequirement {
  try {
    assertReviewRequirement(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Runtime vocabulary guards.
 */
export function isReviewStatus(
  value:
    unknown,
): value is ReviewStatus {
  return includesString(
    REVIEW_STATUSES,
    value,
  );
}


export function isReviewPriority(
  value:
    unknown,
): value is ReviewPriority {
  return includesString(
    REVIEW_PRIORITIES,
    value,
  );
}


export function isReviewDecision(
  value:
    unknown,
): value is ReviewDecision {
  return includesString(
    REVIEW_DECISIONS,
    value,
  );
}


export function isReviewAggregationMode(
  value:
    unknown,
): value is ReviewAggregationMode {
  return includesString(
    REVIEW_AGGREGATION_MODES,
    value,
  );
}


export function isReviewerRequirementMode(
  value:
    unknown,
): value is ReviewerRequirementMode {
  return includesString(
    REVIEWER_REQUIREMENT_MODES,
    value,
  );
}


/**
 * Return whether a review requirement has reached a terminal review
 * lifecycle.
 *
 * "approved" remains only a terminal review status. It is not an
 * execution authorization.
 */
export function isReviewResolved(
  review:
    ReviewRequirement,
): boolean {
  assertReviewRequirement(
    review,
  );

  return [
    "not-required",
    "approved",
    "rejected",
    "deferred",
    "waived",
    "canceled",
  ].includes(
    review.status,
  );
}


/**
 * Normalize review policy.
 */
function normalizePolicy(
  input:
    CreateReviewPolicyInput,
): ReviewPolicy {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw reviewError(
      "INVALID_REVIEW_POLICY",
      "Review policy must be an ordinary object.",
      "review.policy",
    );
  }

  const reviewers =
    Object.freeze(
      (
        input.reviewers
        ?? []
      ).map(
        reviewer =>
          Object.freeze({
            id:
              reviewer.id,

            mode:
              reviewer.mode,

            ...(reviewer.reviewerId
              !== undefined
              ? {
                  reviewerId:
                    reviewer.reviewerId,
                }
              : {}),

            ...(reviewer.role
              !== undefined
              ? {
                  role:
                    reviewer.role,
                }
              : {}),

            required:
              reviewer.required
              ?? true,
          }),
      ),
    );

  const policy:
    ReviewPolicy = {
      id:
        input.id,

      minimumLevel:
        input.minimumLevel
        ?? "C2",

      requiredSurfaces:
        Object.freeze([
          ...(input.requiredSurfaces
            ?? []),
        ]),

      requiredReversibilityStates:
        Object.freeze([
          ...(input
            .requiredReversibilityStates
            ?? []),
        ]),

      requireForBoundaryCrossing:
        input.requireForBoundaryCrossing
        ?? true,

      requireForUnknowns:
        input.requireForUnknowns
        ?? true,

      requireForConflicts:
        input.requireForConflicts
        ?? true,

      aggregation:
        input.aggregation
        ?? "all",

      ...(input.quorum !== undefined
        ? {
            quorum:
              input.quorum,
          }
        : {}),

      reviewers,
    };

  validatePolicy(
    policy,
  );

  return deepFreeze(
    policy,
  );
}


/**
 * Validate policy.
 */
function validatePolicy(
  policy:
    ReviewPolicy,
): void {
  validateRequiredString(
    policy.id,
    "review.policy.id",
  );

  /*
   * compareConsequenceLevels supplies canonical consequence-level
   * validation without duplicating its vocabulary.
   */
  compareConsequenceLevels(
    policy.minimumLevel,
    policy.minimumLevel,
  );

  if (
    !Array.isArray(
      policy.requiredSurfaces,
    )
  ) {
    throw reviewError(
      "INVALID_REVIEW_POLICY",
      "requiredSurfaces must be an array.",
      "review.policy.requiredSurfaces",
    );
  }

  for (
    const surface
    of policy.requiredSurfaces
  ) {
    if (
      !isConsequenceSurface(
        surface,
      )
    ) {
      throw reviewError(
        "INVALID_REVIEW_SURFACE",
        "Review policy contains an unsupported consequence surface.",
        "review.policy.requiredSurfaces",
      );
    }
  }

  assertUniqueStrings(
    policy.requiredSurfaces,
    "review.policy.requiredSurfaces",
  );

  if (
    !Array.isArray(
      policy
        .requiredReversibilityStates,
    )
  ) {
    throw reviewError(
      "INVALID_REVIEW_POLICY",
      "requiredReversibilityStates must be an array.",
      "review.policy.requiredReversibilityStates",
    );
  }

  for (
    const state
    of policy
      .requiredReversibilityStates
  ) {
    if (
      !isReversibilityState(
        state,
      )
    ) {
      throw reviewError(
        "INVALID_REVIEW_REVERSIBILITY_STATE",
        "Review policy contains an unsupported reversibility state.",
        "review.policy.requiredReversibilityStates",
      );
    }
  }

  assertUniqueStrings(
    policy
      .requiredReversibilityStates,
    "review.policy.requiredReversibilityStates",
  );

  for (
    const [
      name,
      flag,
    ]
    of [
      [
        "requireForBoundaryCrossing",
        policy
          .requireForBoundaryCrossing,
      ],
      [
        "requireForUnknowns",
        policy.requireForUnknowns,
      ],
      [
        "requireForConflicts",
        policy.requireForConflicts,
      ],
    ] as const
  ) {
    if (
      typeof flag !== "boolean"
    ) {
      throw reviewError(
        "INVALID_REVIEW_POLICY",
        `${name} must be boolean.`,
        `review.policy.${name}`,
      );
    }
  }

  if (
    !isReviewAggregationMode(
      policy.aggregation,
    )
  ) {
    throw reviewError(
      "INVALID_REVIEW_AGGREGATION",
      "Review policy contains an unsupported aggregation mode.",
      "review.policy.aggregation",
    );
  }

  validateReviewers(
    policy.reviewers,
  );

  const requiredReviewerCount =
    policy.reviewers.filter(
      reviewer =>
        reviewer.required,
    ).length;

  if (
    policy.aggregation === "quorum"
  ) {
    if (
      policy.quorum === undefined
    ) {
      throw reviewError(
        "REVIEW_QUORUM_REQUIRED",
        "Quorum aggregation requires an explicit quorum.",
        "review.policy.quorum",
      );
    }

    validatePositiveInteger(
      policy.quorum,
      "review.policy.quorum",
    );

    if (
      policy.quorum
      > requiredReviewerCount
    ) {
      throw reviewError(
        "REVIEW_QUORUM_EXCEEDS_REVIEWERS",
        "Review quorum cannot exceed the number of required reviewer slots.",
        "review.policy.quorum",
      );
    }
  } else if (
    policy.quorum !== undefined
  ) {
    throw reviewError(
      "UNEXPECTED_REVIEW_QUORUM",
      "Only quorum aggregation may declare a quorum.",
      "review.policy.quorum",
    );
  }

  if (
    requiredReviewerCount === 0
  ) {
    throw reviewError(
      "REVIEW_POLICY_WITHOUT_REQUIRED_REVIEWER",
      "Review policy requires at least one required reviewer slot.",
      "review.policy.reviewers",
    );
  }
}


/**
 * Validate createReviewRequirement() input.
 */
function validateCreateInput(
  input:
    CreateReviewRequirementInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw reviewError(
      "INVALID_REVIEW_INPUT",
      "Review requirement input must be an ordinary object.",
    );
  }

  validateRequiredString(
    input.id,
    "review.id",
  );

  assertConsequence(
    input.consequence,
  );

  if (
    input.consequence.status
    === "expired"
    || input.consequence.status
    === "historical"
    || input.consequence.status
    === "superseded"
  ) {
    throw reviewError(
      "NONCURRENT_CONSEQUENCE_REVIEWED",
      "Current review requires a declared, assessed, or observed consequence.",
      "review.consequence.status",
      [
        input.consequence.id,
      ],
    );
  }

  if (
    input.classification
    !== undefined
  ) {
    assertConsequenceClassification(
      input.classification,
    );

    if (
      input.classification
        .consequenceId
      !== input.consequence.id
    ) {
      throw reviewError(
        "REVIEW_CLASSIFICATION_MISMATCH",
        "Classification does not belong to the supplied consequence.",
        "review.classification",
      );
    }
  }

  if (
    input.reversibility
    !== undefined
  ) {
    assertReversibilityAssessment(
      input.reversibility,
    );

    if (
      input.reversibility
        .consequenceId
      !== input.consequence.id
    ) {
      throw reviewError(
        "REVIEW_REVERSIBILITY_MISMATCH",
        "Reversibility assessment does not belong to the supplied consequence.",
        "review.reversibility",
      );
    }
  }

  if (
    input.priority !== undefined
    && !isReviewPriority(
      input.priority,
    )
  ) {
    throw reviewError(
      "INVALID_REVIEW_PRIORITY",
      "Review input has an unsupported priority.",
      "review.priority",
    );
  }

  if (
    input.decisions !== undefined
  ) {
    if (
      !Array.isArray(
        input.decisions,
      )
    ) {
      throw reviewError(
        "INVALID_REVIEW_DECISIONS",
        "Review decisions must be an array.",
        "review.decisions",
      );
    }

    const ids:
      string[] = [];

    for (
      const decision
      of input.decisions
    ) {
      validateDecisionInput(
        decision,
      );

      ids.push(
        decision.id,
      );
    }

    assertUniqueStrings(
      ids,
      "review.decisions",
    );
  }

  if (
    input.waiver !== undefined
  ) {
    validateWaiverInput(
      input.waiver,
    );
  }

  validateStringCollection(
    input.evidenceIds
    ?? [],
    "review.evidenceIds",
  );

  validateStringCollection(
    input.unknowns
    ?? [],
    "review.unknowns",
  );

  validateStringCollection(
    input.conflicts
    ?? [],
    "review.conflicts",
  );

  validateTimestamp(
    input.createdAt,
    "review.createdAt",
  );

  if (
    Date.parse(
      input.createdAt,
    )
    < Date.parse(
      input.consequence.createdAt,
    )
  ) {
    throw reviewError(
      "REVIEW_BEFORE_CONSEQUENCE",
      "Review requirement cannot precede consequence creation.",
      "review.createdAt",
    );
  }

  if (
    input.classification
    !== undefined
    && Date.parse(
      input.createdAt,
    )
    < Date.parse(
      input.classification
        .classifiedAt,
    )
  ) {
    throw reviewError(
      "REVIEW_BEFORE_CLASSIFICATION",
      "Review requirement cannot precede its referenced classification.",
      "review.createdAt",
    );
  }

  if (
    input.reversibility
    !== undefined
    && Date.parse(
      input.createdAt,
    )
    < Date.parse(
      input.reversibility
        .assessedAt,
    )
  ) {
    throw reviewError(
      "REVIEW_BEFORE_REVERSIBILITY",
      "Review requirement cannot precede its referenced reversibility assessment.",
      "review.createdAt",
    );
  }

  validateAttribution(
    input.attribution,
  );
}


/**
 * Derive default priority from explicit consequence level.
 *
 * Priority is intentionally coarse. It does not authorize or deny any
 * operation.
 */
function deriveReviewPriority(
  consequence:
    Consequence,

  classification:
    ConsequenceClassification
    | undefined,
): ReviewPriority {
  const level =
    classification?.level
    ?? consequence.level;

  if (
    compareConsequenceLevels(
      level,
      "C6",
    ) >= 0
  ) {
    return "critical";
  }

  if (
    compareConsequenceLevels(
      level,
      "C4",
    ) >= 0
  ) {
    return "high";
  }

  if (
    compareConsequenceLevels(
      level,
      "C2",
    ) >= 0
  ) {
    return "elevated";
  }

  return "routine";
}


/**
 * Validate reviewer requirements.
 */
function validateReviewers(
  value:
    unknown,
): asserts value is readonly ReviewerRequirement[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw reviewError(
      "INVALID_REVIEWERS",
      "Review reviewers must be an array.",
      "review.reviewers",
    );
  }

  const ids:
    string[] = [];

  for (
    const reviewer
    of value
  ) {
    if (
      !isOrdinaryRecord(
        reviewer,
      )
    ) {
      throw reviewError(
        "INVALID_REVIEWER_REQUIREMENT",
        "Reviewer requirement must be an ordinary object.",
        "review.reviewers",
      );
    }

    validateRequiredString(
      reviewer.id,
      "review.reviewers.id",
    );

    if (
      !isReviewerRequirementMode(
        reviewer.mode,
      )
    ) {
      throw reviewError(
        "INVALID_REVIEWER_MODE",
        "Reviewer requirement has an unsupported mode.",
        "review.reviewers.mode",
      );
    }

    if (
      reviewer.reviewerId
      !== undefined
    ) {
      validateRequiredString(
        reviewer.reviewerId,
        "review.reviewers.reviewerId",
      );
    }

    if (
      reviewer.role !== undefined
    ) {
      validateRequiredString(
        reviewer.role,
        "review.reviewers.role",
      );
    }

    if (
      typeof reviewer.required
      !== "boolean"
    ) {
      throw reviewError(
        "INVALID_REVIEWER_REQUIREMENT",
        "Reviewer requirement required flag must be boolean.",
        "review.reviewers.required",
      );
    }

    validateReviewerModeSemantics(
      reviewer as unknown as
        ReviewerRequirement,
    );

    ids.push(
      reviewer.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "review.reviewers",
  );
}


/**
 * Validate reviewer-mode structure.
 */
function validateReviewerModeSemantics(
  reviewer:
    ReviewerRequirement,
): void {
  switch (
    reviewer.mode
  ) {
    case "person":
      if (
        reviewer.reviewerId
        === undefined
        || reviewer.role
        !== undefined
      ) {
        throw reviewError(
          "INVALID_REVIEWER_MODE_STRUCTURE",
          "Person reviewer requirement requires reviewerId and no role.",
          "review.reviewers",
          [
            reviewer.id,
          ],
        );
      }

      break;

    case "role":
      if (
        reviewer.role === undefined
        || reviewer.reviewerId
        !== undefined
      ) {
        throw reviewError(
          "INVALID_REVIEWER_MODE_STRUCTURE",
          "Role reviewer requirement requires role and no reviewerId.",
          "review.reviewers",
          [
            reviewer.id,
          ],
        );
      }

      break;

    case "either":
      if (
        reviewer.role === undefined
        || reviewer.reviewerId
        === undefined
      ) {
        throw reviewError(
          "INVALID_REVIEWER_MODE_STRUCTURE",
          "Either reviewer requirement requires both reviewerId and role.",
          "review.reviewers",
          [
            reviewer.id,
          ],
        );
      }

      break;
  }
}


/**
 * Validate raw decision input.
 */
function validateDecisionInput(
  value:
    unknown,
): asserts value is CreateReviewDecisionInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw reviewError(
      "INVALID_REVIEW_DECISION",
      "Review decision must be an ordinary object.",
      "review.decisions",
    );
  }

  validateRequiredString(
    value.id,
    "review.decisions.id",
  );

  validateRequiredString(
    value.reviewerId,
    "review.decisions.reviewerId",
  );

  validateStringCollection(
    value.reviewerRoles
    ?? [],
    "review.decisions.reviewerRoles",
  );

  if (
    !isReviewDecision(
      value.decision,
    )
  ) {
    throw reviewError(
      "INVALID_REVIEW_DECISION_VALUE",
      "Review decision has an unsupported value.",
      "review.decisions.decision",
    );
  }

  if (
    value.rationale !== undefined
  ) {
    validateRequiredString(
      value.rationale,
      "review.decisions.rationale",
    );
  }

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "review.decisions.evidenceIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "review.decisions.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "review.decisions.conflicts",
  );

  validateTimestamp(
    value.decidedAt,
    "review.decisions.decidedAt",
  );
}


/**
 * Validate normalized decision.
 */
function validateDecision(
  value:
    unknown,
): asserts value is ReviewDecisionRecord {
  validateDecisionInput(
    value,
  );
}


/**
 * Freeze review decision.
 */
function freezeDecision(
  value:
    CreateReviewDecisionInput,
): ReviewDecisionRecord {
  return Object.freeze({
    id:
      value.id,

    reviewerId:
      value.reviewerId,

    reviewerRoles:
      frozenStrings(
        value.reviewerRoles
        ?? [],
      ),

    decision:
      value.decision,

    ...(value.rationale
      !== undefined
      ? {
          rationale:
            value.rationale,
        }
      : {}),

    evidenceIds:
      frozenStrings(
        value.evidenceIds
        ?? [],
      ),

    unknowns:
      frozenStrings(
        value.unknowns
        ?? [],
      ),

    conflicts:
      frozenStrings(
        value.conflicts
        ?? [],
      ),

    decidedAt:
      value.decidedAt,
  });
}


/**
 * Validate decisions against declared reviewer slots.
 *
 * This checks declared structure only. It does not prove authority.
 */
function validateDecisionsAgainstReviewers(
  decisions:
    readonly ReviewDecisionRecord[],

  reviewers:
    readonly ReviewerRequirement[],
): void {
  for (
    const decision
    of decisions
  ) {
    if (
      !reviewers.some(
        reviewer =>
          decisionSatisfiesReviewer(
            decision,
            reviewer,
          ),
      )
    ) {
      throw reviewError(
        "UNDECLARED_REVIEWER_DECISION",
        `Decision "${decision.id}" does not satisfy any declared reviewer slot.`,
        "review.decisions",
        [
          decision.id,
        ],
      );
    }
  }
}


/**
 * Determine whether one declared decision satisfies one reviewer slot.
 *
 * This is identity/role matching only, not authority verification.
 */
function decisionSatisfiesReviewer(
  decision:
    ReviewDecisionRecord,

  reviewer:
    ReviewerRequirement,
): boolean {
  switch (
    reviewer.mode
  ) {
    case "person":
      return decision.reviewerId
        === reviewer.reviewerId;

    case "role":
      return reviewer.role
        !== undefined
        && decision.reviewerRoles
          .includes(
            reviewer.role,
          );

    case "either":
      return (
        decision.reviewerId
        === reviewer.reviewerId
        || (
          reviewer.role !== undefined
          && decision.reviewerRoles
            .includes(
              reviewer.role,
            )
        )
      );
  }
}


/**
 * Validate raw waiver input.
 */
function validateWaiverInput(
  value:
    unknown,
): asserts value is CreateReviewWaiverInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw reviewError(
      "INVALID_REVIEW_WAIVER",
      "Review waiver must be an ordinary object.",
      "review.waiver",
    );
  }

  validateRequiredString(
    value.id,
    "review.waiver.id",
  );

  validateRequiredString(
    value.waivedBy,
    "review.waiver.waivedBy",
  );

  validateRequiredString(
    value.rationale,
    "review.waiver.rationale",
  );

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "review.waiver.evidenceIds",
  );

  validateTimestamp(
    value.waivedAt,
    "review.waiver.waivedAt",
  );
}


/**
 * Validate normalized waiver.
 */
function validateWaiver(
  value:
    unknown,
): asserts value is ReviewWaiver {
  validateWaiverInput(
    value,
  );
}


/**
 * Freeze waiver.
 */
function freezeWaiver(
  value:
    CreateReviewWaiverInput,
): ReviewWaiver {
  return Object.freeze({
    id:
      value.id,

    waivedBy:
      value.waivedBy,

    rationale:
      value.rationale,

    evidenceIds:
      frozenStrings(
        value.evidenceIds
        ?? [],
      ),

    waivedAt:
      value.waivedAt,
  });
}


/**
 * Validate review reasons.
 */
function validateReasons(
  value:
    unknown,
): asserts value is readonly ReviewReason[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw reviewError(
      "INVALID_REVIEW_REASONS",
      "Review reasons must be an array.",
      "review.reasons",
    );
  }

  const ids:
    string[] = [];

  for (
    const reason
    of value
  ) {
    if (
      !isOrdinaryRecord(
        reason,
      )
    ) {
      throw reviewError(
        "INVALID_REVIEW_REASON",
        "Review reason must be an ordinary object.",
        "review.reasons",
      );
    }

    validateRequiredString(
      reason.id,
      "review.reasons.id",
    );

    validateRequiredString(
      reason.description,
      "review.reasons.description",
    );

    validateStringCollection(
      reason.evidenceIds,
      "review.reasons.evidenceIds",
    );

    ids.push(
      reason.id,
    );
  }

  assertUniqueStrings(
    ids,
    "review.reasons",
  );
}


/**
 * Build one review reason.
 */
function createReason(
  id:
    string,

  description:
    string,

  evidenceIds:
    readonly string[],
): ReviewReason {
  return Object.freeze({
    id,
    description,
    evidenceIds:
      uniqueStrings(
        evidenceIds,
      ),
  });
}


/**
 * Validate waiver/decision/result semantics.
 */
function validateRequirementSemantics(
  review:
    ReviewRequirement,
): void {
  if (
    review.required
    !== (
      review.reasons.length > 0
    )
  ) {
    throw reviewError(
      "REVIEW_REQUIRED_REASON_MISMATCH",
      "Review required flag must correspond to the presence of review reasons.",
      "review.required",
    );
  }

  if (
    !review.required
    && review.status
    !== "not-required"
  ) {
    throw reviewError(
      "UNREQUIRED_REVIEW_HAS_STATUS",
      "A review that is not required must have not-required status.",
      "review.status",
    );
  }

  if (
    review.required
    && review.status
    === "not-required"
  ) {
    throw reviewError(
      "REQUIRED_REVIEW_MARKED_NOT_REQUIRED",
      "A required review cannot have not-required status.",
      "review.status",
    );
  }

  if (
    review.status === "waived"
    && review.waiver === undefined
  ) {
    throw reviewError(
      "WAIVED_REVIEW_WITHOUT_WAIVER",
      "Waived review requires an explicit waiver.",
      "review.waiver",
    );
  }

  if (
    review.status !== "waived"
    && review.waiver !== undefined
  ) {
    throw reviewError(
      "WAIVER_WITHOUT_WAIVED_STATUS",
      "A review carrying a waiver must have waived status.",
      "review.status",
    );
  }

  const resolved =
    [
      "not-required",
      "approved",
      "rejected",
      "deferred",
      "waived",
      "canceled",
    ].includes(
      review.status,
    );

  if (
    resolved
    && review.resolvedAt
    === undefined
  ) {
    /*
     * not-required is resolved at creation even without a separate
     * decision timestamp.
     */
    if (
      review.status
      !== "not-required"
    ) {
      throw reviewError(
        "RESOLVED_REVIEW_WITHOUT_TIMESTAMP",
        "Resolved review requires a resolution timestamp.",
        "review.resolvedAt",
      );
    }
  }

  if (
    !resolved
    && review.resolvedAt
    !== undefined
  ) {
    throw reviewError(
      "UNRESOLVED_REVIEW_WITH_TIMESTAMP",
      "Required or pending review cannot carry a resolution timestamp.",
      "review.resolvedAt",
    );
  }

  if (
    review.resolvedAt
    !== undefined
    && Date.parse(
      review.resolvedAt,
    )
    < Date.parse(
      review.createdAt,
    )
  ) {
    throw reviewError(
      "REVIEW_RESOLVED_BEFORE_CREATION",
      "Review cannot resolve before it was created.",
      "review.resolvedAt",
    );
  }

  for (
    const decision
    of review.decisions
  ) {
    if (
      Date.parse(
        decision.decidedAt,
      )
      < Date.parse(
        review.createdAt,
      )
    ) {
      throw reviewError(
        "REVIEW_DECISION_BEFORE_CREATION",
        "Review decision cannot precede review creation.",
        "review.decisions.decidedAt",
        [
          decision.id,
        ],
      );
    }
  }

  if (
    review.waiver !== undefined
    && Date.parse(
      review.waiver.waivedAt,
    )
    < Date.parse(
      review.createdAt,
    )
  ) {
    throw reviewError(
      "REVIEW_WAIVED_BEFORE_CREATION",
      "Review waiver cannot precede review creation.",
      "review.waiver.waivedAt",
    );
  }
}


/**
 * Derive resolution time from the terminal event.
 */
function deriveResolvedAt(
  status:
    ReviewStatus,

  decisions:
    readonly ReviewDecisionRecord[],

  waiver:
    ReviewWaiver
    | undefined,
): string
  | undefined {
  if (
    status === "waived"
  ) {
    return waiver?.waivedAt;
  }

  if (
    status === "approved"
    || status === "rejected"
    || status === "deferred"
  ) {
    const relevant =
      decisions.filter(
        decision => {
          switch (
            status
          ) {
            case "approved":
              return decision.decision
                === "approve";

            case "rejected":
              return decision.decision
                === "reject";

            case "deferred":
              return decision.decision
                === "defer";

            default:
              return false;
          }
        },
      );

    if (
      relevant.length === 0
    ) {
      return undefined;
    }

    return relevant
      .map(
        decision =>
          decision.decidedAt,
      )
      .sort(
        (
          first,
          second,
        ) =>
          Date.parse(
            first,
          )
          - Date.parse(
            second,
          ),
      )
      .at(-1);
  }

  return undefined;
}


/**
 * Validate attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is ReviewAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw reviewError(
      "INVALID_REVIEW_ATTRIBUTION",
      "Review attribution must be an ordinary object.",
      "review.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "review.attribution.observerContextId",
  );

  if (
    value.operationId !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "review.attribution.operationId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "review.attribution.contextId",
    );
  }
}


/**
 * Freeze attribution.
 */
function freezeAttribution(
  value:
    ReviewAttribution,
): ReviewAttribution {
  return Object.freeze({
    observerContextId:
      value.observerContextId,

    ...(value.operationId
      !== undefined
      ? {
          operationId:
            value.operationId,
        }
      : {}),

    ...(value.contextId
      !== undefined
      ? {
          contextId:
            value.contextId,
        }
      : {}),
  });
}


/**
 * Review structural failure vocabulary.
 *
 * These failures indicate malformed review structure.
 *
 * They do not mean:
 *
 *   - execution is denied;
 *   - OpenRisk rejected an operation;
 *   - consequence is unacceptable;
 *   - reviewer authority was denied;
 *   - review rejection proves the consequence false.
 */
export type ReviewRequirementErrorCode =
  | "INVALID_REVIEW_INPUT"
  | "NONCURRENT_CONSEQUENCE_REVIEWED"
  | "REVIEW_CLASSIFICATION_MISMATCH"
  | "REVIEW_REVERSIBILITY_MISMATCH"
  | "REVIEW_BEFORE_CONSEQUENCE"
  | "REVIEW_BEFORE_CLASSIFICATION"
  | "REVIEW_BEFORE_REVERSIBILITY"
  | "INVALID_REVIEW_POLICY"
  | "INVALID_REVIEW_SURFACE"
  | "INVALID_REVIEW_REVERSIBILITY_STATE"
  | "INVALID_REVIEW_AGGREGATION"
  | "REVIEW_QUORUM_REQUIRED"
  | "REVIEW_QUORUM_EXCEEDS_REVIEWERS"
  | "UNEXPECTED_REVIEW_QUORUM"
  | "REVIEW_POLICY_WITHOUT_REQUIRED_REVIEWER"
  | "INVALID_REVIEWERS"
  | "INVALID_REVIEWER_REQUIREMENT"
  | "INVALID_REVIEWER_MODE"
  | "INVALID_REVIEWER_MODE_STRUCTURE"
  | "INVALID_REVIEW_DECISIONS"
  | "INVALID_REVIEW_DECISION"
  | "INVALID_REVIEW_DECISION_VALUE"
  | "UNDECLARED_REVIEWER_DECISION"
  | "INVALID_REVIEW_WAIVER"
  | "WAIVER_WITHOUT_REVIEW_REQUIREMENT"
  | "INVALID_REVIEW_REQUIREMENT"
  | "INVALID_REVIEW_REQUIREMENT_TYPE"
  | "INVALID_REVIEW_STATUS"
  | "INVALID_REVIEW_PRIORITY"
  | "INVALID_REVIEW_REQUIRED_FLAG"
  | "INVALID_REVIEW_REASONS"
  | "INVALID_REVIEW_REASON"
  | "REVIEW_REQUIRED_REASON_MISMATCH"
  | "UNREQUIRED_REVIEW_HAS_STATUS"
  | "REQUIRED_REVIEW_MARKED_NOT_REQUIRED"
  | "WAIVED_REVIEW_WITHOUT_WAIVER"
  | "WAIVER_WITHOUT_WAIVED_STATUS"
  | "RESOLVED_REVIEW_WITHOUT_TIMESTAMP"
  | "UNRESOLVED_REVIEW_WITH_TIMESTAMP"
  | "REVIEW_RESOLVED_BEFORE_CREATION"
  | "REVIEW_DECISION_BEFORE_CREATION"
  | "REVIEW_WAIVED_BEFORE_CREATION"
  | "REVIEW_CLAIMS_AUTHORITY"
  | "INVALID_REVIEW_QUORUM"
  | "INVALID_REVIEW_ATTRIBUTION"
  | "INVALID_REVIEW_TIMESTAMP"
  | "INVALID_REVIEW_VALUE"
  | "DUPLICATE_REVIEW_VALUE";


export interface ReviewRequirementErrorOptions {
  readonly code:
    ReviewRequirementErrorCode;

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
 * Canonical review structural failure.
 */
export class ReviewRequirementError
  extends Error {

  readonly code:
    ReviewRequirementErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      ReviewRequirementErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "ReviewRequirementError";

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
 * Construct a bounded review error.
 */
function reviewError(
  code:
    ReviewRequirementErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): ReviewRequirementError {
  return new ReviewRequirementError({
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
 * Validate positive safe integer.
 */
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
    throw reviewError(
      "INVALID_REVIEW_QUORUM",
      `${path} must be a positive safe integer.`,
      path,
    );
  }
}


/**
 * Validate string collection.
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
    throw reviewError(
      "INVALID_REVIEW_VALUE",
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
 * Validate required string.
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
    throw reviewError(
      "INVALID_REVIEW_VALUE",
      `${path} cannot be empty.`,
      path,
    );
  }
}


/**
 * Validate timestamp.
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
    throw reviewError(
      "INVALID_REVIEW_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


/**
 * Ensure string values are unique.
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
    throw reviewError(
      "DUPLICATE_REVIEW_VALUE",
      `${path} contains duplicate values.`,
      path,
      duplicates,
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
 * Immutable de-duplicated string collection.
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
 * Copy and freeze validated strings.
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
 * Generic tuple-membership guard.
 */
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
      vocabulary as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Ordinary structural-object guard.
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
 * Freeze ordinary review-owned values.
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
