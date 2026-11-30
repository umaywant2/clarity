/**
 * NIMMS / SAI
 * Canonical regime transition.
 *
 * A RegimeTransition preserves an explicit request to move from one
 * complete structural regime to another.
 *
 * It records:
 *
 *   - the source regime;
 *   - the requested changes;
 *   - the reason and evidence for transition;
 *   - the transition lifecycle;
 *   - the complete resulting regime when applied;
 *   - the superseded source regime when applied;
 *   - rejection, deferral, or cancellation details;
 *   - observer, operation, context, review, and temporal attribution.
 *
 * A transition may:
 *
 *   - change RTT declaration;
 *   - change coherence posture;
 *   - change drift posture;
 *   - change paradox posture;
 *   - set or remove scalar dimensions;
 *   - preserve, replace, or add labels;
 *   - produce a new active regime identity;
 *   - supersede the source regime without mutating it.
 *
 * It does NOT:
 *
 *   - determine whether the requested regime is correct;
 *   - determine whether the requested regime is safe;
 *   - calculate drift;
 *   - evaluate regime boundaries;
 *   - grant authority;
 *   - approve OpenRisk;
 *   - mutate an existing regime;
 *   - persist either regime;
 *   - rewrite historical regime identity;
 *   - treat requested change as applied change.
 *
 * Core invariants:
 *
 *   requested transition != applied transition
 *   approved transition  != persisted transition
 *   new regime           != mutated old regime
 *   superseded           != erased
 *   rejected             != invalid request
 *   deferred             != failed
 *   dimension removal    != unknown dimension
 *   review completed     != review approved
 *   transition evidence  != transition proof
 */

import type {
  SaiCoherenceState,
  SaiDriftState,
  SaiParadoxState,
} from "../vocabulary";

import {
  isSaiCoherenceState,
  isSaiDriftState,
  isSaiParadoxState,
} from "../vocabulary";

import type {
  SaiRegime,
  SaiRegimeDimensionValue,
  SaiRegimeDimensions,
  SaiRegimeId,
} from "./regime";

import {
  assertRegime,
  createRegime,
} from "./regime";


/**
 * Transition discriminator.
 *
 * RegimeTransition is structural context rather than a canonical
 * SaiRecord.
 */
export const REGIME_TRANSITION_TYPE =
  "regime-transition" as const;


/**
 * Transition lifecycle.
 *
 * `requested`
 *     A structurally valid change has been requested.
 *
 * `approved`
 *     The request was approved but has not yet been applied.
 *
 * `applied`
 *     A new active regime and superseded source regime were produced.
 *
 * `deferred`
 *     The request remains attributable but is not currently applied.
 *
 * `rejected`
 *     The request was explicitly rejected.
 *
 * `canceled`
 *     The request was intentionally withdrawn.
 */
export const REGIME_TRANSITION_STATUSES =
  Object.freeze([
    "requested",
    "approved",
    "applied",
    "deferred",
    "rejected",
    "canceled",
  ] as const);


export type RegimeTransitionStatus =
  typeof REGIME_TRANSITION_STATUSES[number];


/**
 * High-level transition reason.
 *
 * These values classify why a transition was requested. They do not
 * determine whether it should be approved.
 */
export const REGIME_TRANSITION_REASONS =
  Object.freeze([
    "boundary-crossed",
    "drift-change",
    "coherence-change",
    "paradox-change",
    "objective-change",
    "evidence-change",
    "policy-change",
    "manual",
    "correction",
    "scheduled",
  ] as const);


export type RegimeTransitionReason =
  typeof REGIME_TRANSITION_REASONS[number];


/**
 * Review lifecycle retained by the transition.
 */
export const REGIME_TRANSITION_REVIEW_STATUSES =
  Object.freeze([
    "not-required",
    "required",
    "pending",
    "approved",
    "rejected",
  ] as const);


export type RegimeTransitionReviewStatus =
  typeof REGIME_TRANSITION_REVIEW_STATUSES[number];


/**
 * Label application mode.
 *
 * `preserve`
 *     Keep source labels and append requested labels.
 *
 * `replace`
 *     Replace source labels with requested labels.
 */
export const REGIME_TRANSITION_LABEL_MODES =
  Object.freeze([
    "preserve",
    "replace",
  ] as const);


export type RegimeTransitionLabelMode =
  typeof REGIME_TRANSITION_LABEL_MODES[number];


/**
 * Dimension patch.
 *
 * `set`
 *     Adds or replaces named scalar dimensions.
 *
 * `remove`
 *     Removes named dimensions from the resulting regime.
 *
 * The same dimension may not appear in both collections.
 */
export interface RegimeDimensionPatch {
  readonly set:
    SaiRegimeDimensions;

  readonly remove:
    readonly string[];
}


/**
 * Partial dimension patch accepted by the request factory.
 */
export interface CreateRegimeDimensionPatchInput {
  readonly set?:
    SaiRegimeDimensions;

  readonly remove?:
    readonly string[];
}


/**
 * Requested regime changes.
 *
 * Absence means "preserve the source value".
 *
 * This is intentionally patch-shaped. SaiRegime itself remains complete.
 */
export interface RegimeTransitionChanges {
  readonly rtt?:
    boolean;

  readonly coherence?:
    SaiCoherenceState;

  readonly drift?:
    SaiDriftState;

  readonly paradox?:
    SaiParadoxState;

  readonly dimensions:
    RegimeDimensionPatch;

  readonly labels:
    readonly string[];

  readonly labelMode:
    RegimeTransitionLabelMode;
}


/**
 * Transition review.
 *
 * Review attribution remains separate from transition lifecycle.
 */
export interface RegimeTransitionReview {
  readonly status:
    RegimeTransitionReviewStatus;

  readonly reviewId?:
    string;

  readonly reviewerIds:
    readonly string[];

  readonly completedAt?:
    string;
}


/**
 * Transition attribution.
 *
 * Observer identity does not grant authority.
 */
export interface RegimeTransitionAttribution {
  readonly observerContextId:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;
}


/**
 * Canonical transition request.
 *
 * The source regime is retained as a complete immutable structure so the
 * transition remains inspectable without reconstructing prior state.
 */
export interface RegimeTransitionRequest {
  readonly id:
    string;

  readonly source:
    SaiRegime;

  readonly targetRegimeId:
    SaiRegimeId;

  readonly reason:
    RegimeTransitionReason;

  readonly rationale?:
    string;

  readonly changes:
    RegimeTransitionChanges;

  readonly evidenceIds:
    readonly string[];

  readonly boundaryResultIds:
    readonly string[];

  readonly driftAssessmentIds:
    readonly string[];

  readonly attribution:
    RegimeTransitionAttribution;

  readonly review:
    RegimeTransitionReview;

  readonly requestedAt:
    string;

  /**
   * Earliest time at which the resulting regime may become effective.
   *
   * This module records the boundary but performs no scheduling.
   */
  readonly effectiveAt?:
    string;
}


/**
 * Result of an applied transition.
 *
 * Both regime versions are newly constructed immutable values:
 *
 *   previous
 *       source regime represented as superseded;
 *
 *   current
 *       complete new active regime.
 *
 * The original source object remains untouched.
 */
export interface AppliedRegimeTransitionResult {
  readonly status:
    "applied";

  readonly previous:
    SaiRegime;

  readonly current:
    SaiRegime;

  readonly appliedAt:
    string;
}


/**
 * Result of an unapplied transition.
 */
export interface UnappliedRegimeTransitionResult {
  readonly status:
    Exclude<
      RegimeTransitionStatus,
      "applied"
    >;

  readonly reason?:
    string;

  readonly decidedAt?:
    string;
}


/**
 * Canonical transition result.
 */
export type RegimeTransitionResult =
  | AppliedRegimeTransitionResult
  | UnappliedRegimeTransitionResult;


/**
 * Canonical immutable regime transition.
 */
export interface RegimeTransition {
  readonly id:
    string;

  readonly type:
    typeof REGIME_TRANSITION_TYPE;

  readonly request:
    RegimeTransitionRequest;

  readonly result:
    RegimeTransitionResult;
}


/**
 * Input used to construct a transition request.
 */
export interface CreateRegimeTransitionRequestInput {
  readonly id:
    string;

  readonly source:
    SaiRegime;

  readonly targetRegimeId:
    SaiRegimeId;

  readonly reason:
    RegimeTransitionReason;

  readonly rationale?:
    string;

  readonly changes:
    {
      readonly rtt?:
        boolean;

      readonly coherence?:
        SaiCoherenceState;

      readonly drift?:
        SaiDriftState;

      readonly paradox?:
        SaiParadoxState;

      readonly dimensions?:
        CreateRegimeDimensionPatchInput;

      readonly labels?:
        readonly string[];

      readonly labelMode?:
        RegimeTransitionLabelMode;
    };

  readonly evidenceIds?:
    readonly string[];

  readonly boundaryResultIds?:
    readonly string[];

  readonly driftAssessmentIds?:
    readonly string[];

  readonly attribution:
    RegimeTransitionAttribution;

  readonly review:
    {
      readonly status:
        RegimeTransitionReviewStatus;

      readonly reviewId?:
        string;

      readonly reviewerIds?:
        readonly string[];

      readonly completedAt?:
        string;
    };

  readonly requestedAt:
    string;

  readonly effectiveAt?:
    string;
}


/**
 * Input accepted by createRegimeTransition().
 *
 * The transition may be created in any valid lifecycle state.
 *
 * Applying a transition requires `appliedAt`.
 * Rejected/deferred/canceled transitions may carry a reason.
 */
export interface CreateRegimeTransitionInput
  extends CreateRegimeTransitionRequestInput {

  readonly status?:
    RegimeTransitionStatus;

  readonly resultReason?:
    string;

  readonly decidedAt?:
    string;

  readonly appliedAt?:
    string;
}


/**
 * Create one canonical immutable regime transition.
 *
 * An applied transition creates:
 *
 *   - a new active regime;
 *   - a new superseded representation of the source regime;
 *   - an immutable transition connecting them.
 *
 * It never mutates the supplied source regime.
 */
export function createRegimeTransition(
  input:
    CreateRegimeTransitionInput,
): RegimeTransition {
  const request =
    createTransitionRequest(
      input,
    );

  const status =
    input.status
    ?? "requested";

  const result =
    createTransitionResult(
      request,
      status,
      input,
    );

  const transition:
    RegimeTransition = {
      id:
        request.id,

      type:
        REGIME_TRANSITION_TYPE,

      request,

      result,
    };

  assertRegimeTransition(
    transition,
  );

  return deepFreeze(
    transition,
  );
}


/**
 * Apply an existing requested or approved transition without mutating it.
 *
 * The returned transition retains the same request identity and replaces
 * only the immutable result envelope.
 */
export function applyRegimeTransition(
  transition:
    RegimeTransition,

  appliedAt:
    string,
): RegimeTransition {
  assertRegimeTransition(
    transition,
  );

  validateTimestamp(
    appliedAt,
    "transition.result.appliedAt",
  );

  if (
    transition.result.status
    !== "requested"
    && transition.result.status
    !== "approved"
  ) {
    throw transitionError(
      "TRANSITION_NOT_APPLICABLE",
      "Only a requested or approved transition may be applied.",
      "transition.result.status",
      [
        transition.id,
      ],
    );
  }

  return createRegimeTransition({
    ...copyRequestInput(
      transition.request,
    ),

    status:
      "applied",

    appliedAt,
  });
}


/**
 * Approve a requested transition.
 *
 * Approval does not apply the transition and creates no new regime.
 */
export function approveRegimeTransition(
  transition:
    RegimeTransition,

  decidedAt:
    string,
): RegimeTransition {
  assertRegimeTransition(
    transition,
  );

  validateTimestamp(
    decidedAt,
    "transition.result.decidedAt",
  );

  if (
    transition.result.status
    !== "requested"
  ) {
    throw transitionError(
      "TRANSITION_NOT_APPROVABLE",
      "Only a requested transition may be approved.",
      "transition.result.status",
      [
        transition.id,
      ],
    );
  }

  if (
    transition.request.review.status
    === "required"
    || transition.request.review.status
    === "pending"
    || transition.request.review.status
    === "rejected"
  ) {
    throw transitionError(
      "TRANSITION_REVIEW_NOT_APPROVED",
      "A transition with unresolved or rejected review cannot be approved.",
      "transition.request.review.status",
      [
        transition.id,
      ],
    );
  }

  return createRegimeTransition({
    ...copyRequestInput(
      transition.request,
    ),

    status:
      "approved",

    decidedAt,
  });
}


/**
 * Reject a requested or approved transition.
 *
 * Rejection preserves the source regime and creates no target regime.
 */
export function rejectRegimeTransition(
  transition:
    RegimeTransition,

  reason:
    string,

  decidedAt:
    string,
): RegimeTransition {
  return completeUnappliedTransition(
    transition,
    "rejected",
    reason,
    decidedAt,
  );
}


/**
 * Defer a requested or approved transition.
 */
export function deferRegimeTransition(
  transition:
    RegimeTransition,

  reason:
    string,

  decidedAt:
    string,
): RegimeTransition {
  return completeUnappliedTransition(
    transition,
    "deferred",
    reason,
    decidedAt,
  );
}


/**
 * Cancel a requested or approved transition.
 */
export function cancelRegimeTransition(
  transition:
    RegimeTransition,

  reason:
    string,

  decidedAt:
    string,
): RegimeTransition {
  return completeUnappliedTransition(
    transition,
    "canceled",
    reason,
    decidedAt,
  );
}


/**
 * Validate a transition crossing serialization, repository, composition,
 * or test boundaries.
 */
export function assertRegimeTransition(
  value:
    unknown,
): asserts value is RegimeTransition {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw transitionError(
      "INVALID_REGIME_TRANSITION",
      "Regime transition must be an ordinary object.",
    );
  }

  if (
    value.type
    !== REGIME_TRANSITION_TYPE
  ) {
    throw transitionError(
      "INVALID_REGIME_TRANSITION_TYPE",
      "Regime transition has an invalid type discriminator.",
      "transition.type",
    );
  }

  validateRequiredString(
    value.id,
    "transition.id",
  );

  validateTransitionRequest(
    value.request,
  );

  validateTransitionResult(
    value.result,
  );

  const transition =
    value as unknown as
      RegimeTransition;

  if (
    transition.id
    !== transition.request.id
  ) {
    throw transitionError(
      "TRANSITION_REQUEST_ID_MISMATCH",
      "Transition and request identities must match.",
      "transition.request.id",
    );
  }

  validateTransitionSemantics(
    transition,
  );
}


/**
 * Non-throwing transition guard.
 */
export function isRegimeTransition(
  value:
    unknown,
): value is RegimeTransition {
  try {
    assertRegimeTransition(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Lifecycle guard.
 */
export function isRegimeTransitionStatus(
  value:
    unknown,
): value is RegimeTransitionStatus {
  return includesString(
    REGIME_TRANSITION_STATUSES,
    value,
  );
}


/**
 * Reason guard.
 */
export function isRegimeTransitionReason(
  value:
    unknown,
): value is RegimeTransitionReason {
  return includesString(
    REGIME_TRANSITION_REASONS,
    value,
  );
}


/**
 * Review-status guard.
 */
export function isRegimeTransitionReviewStatus(
  value:
    unknown,
): value is RegimeTransitionReviewStatus {
  return includesString(
    REGIME_TRANSITION_REVIEW_STATUSES,
    value,
  );
}


/**
 * Label-mode guard.
 */
export function isRegimeTransitionLabelMode(
  value:
    unknown,
): value is RegimeTransitionLabelMode {
  return includesString(
    REGIME_TRANSITION_LABEL_MODES,
    value,
  );
}


/**
 * Whether the transition produced a new active regime.
 */
export function isAppliedRegimeTransition(
  transition:
    RegimeTransition,
): transition is
  RegimeTransition
  & {
    readonly result:
      AppliedRegimeTransitionResult;
  } {
  assertRegimeTransition(
    transition,
  );

  return transition.result.status
    === "applied";
}


/**
 * Create the normalized immutable request.
 */
function createTransitionRequest(
  input:
    CreateRegimeTransitionRequestInput,
): RegimeTransitionRequest {
  const request:
    RegimeTransitionRequest = {
      id:
        input.id,

      source:
        input.source,

      targetRegimeId:
        input.targetRegimeId,

      reason:
        input.reason,

      ...(input.rationale
        !== undefined
        ? {
            rationale:
              input.rationale,
          }
        : {}),

      changes:
        Object.freeze({
          ...(input.changes.rtt
            !== undefined
            ? {
                rtt:
                  input.changes.rtt,
              }
            : {}),

          ...(input.changes
            .coherence
            !== undefined
            ? {
                coherence:
                  input.changes
                    .coherence,
              }
            : {}),

          ...(input.changes.drift
            !== undefined
            ? {
                drift:
                  input.changes.drift,
              }
            : {}),

          ...(input.changes.paradox
            !== undefined
            ? {
                paradox:
                  input.changes
                    .paradox,
              }
            : {}),

          dimensions:
            Object.freeze({
              set:
                freezeDimensions(
                  input.changes
                    .dimensions
                    ?.set
                  ?? {},
                ),

              remove:
                frozenStrings(
                  input.changes
                    .dimensions
                    ?.remove
                  ?? [],
                ),
            }),

          labels:
            frozenStrings(
              input.changes.labels
              ?? [],
            ),

          labelMode:
            input.changes.labelMode
            ?? "preserve",
        }),

      evidenceIds:
        frozenStrings(
          input.evidenceIds
          ?? [],
        ),

      boundaryResultIds:
        frozenStrings(
          input.boundaryResultIds
          ?? [],
        ),

      driftAssessmentIds:
        frozenStrings(
          input.driftAssessmentIds
          ?? [],
        ),

      attribution:
        Object.freeze({
          observerContextId:
            input.attribution
              .observerContextId,

          ...(input.attribution
            .operationId
            !== undefined
            ? {
                operationId:
                  input.attribution
                    .operationId,
              }
            : {}),

          ...(input.attribution
            .contextId
            !== undefined
            ? {
                contextId:
                  input.attribution
                    .contextId,
              }
            : {}),
        }),

      review:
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
                  input.review
                    .completedAt,
              }
            : {}),
        }),

      requestedAt:
        input.requestedAt,

      ...(input.effectiveAt
        !== undefined
        ? {
            effectiveAt:
              input.effectiveAt,
          }
        : {}),
    };

  validateTransitionRequest(
    request,
  );

  return deepFreeze(
    request,
  );
}


/**
 * Create the lifecycle result.
 */
function createTransitionResult(
  request:
    RegimeTransitionRequest,

  status:
    RegimeTransitionStatus,

  input:
    CreateRegimeTransitionInput,
): RegimeTransitionResult {
  if (
    status === "applied"
  ) {
    if (
      input.appliedAt
      === undefined
    ) {
      throw transitionError(
        "APPLIED_TRANSITION_WITHOUT_TIMESTAMP",
        "An applied regime transition requires an application timestamp.",
        "transition.result.appliedAt",
      );
    }

    validateTimestamp(
      input.appliedAt,
      "transition.result.appliedAt",
    );

    if (
      request.review.status
      === "required"
      || request.review.status
      === "pending"
      || request.review.status
      === "rejected"
    ) {
      throw transitionError(
        "TRANSITION_REVIEW_NOT_APPROVED",
        "A transition with unresolved or rejected review cannot be applied.",
        "transition.request.review.status",
      );
    }

    const effectiveAt =
      request.effectiveAt
      ?? input.appliedAt;

    if (
      Date.parse(
        input.appliedAt,
      )
      < Date.parse(
        effectiveAt,
      )
    ) {
      throw transitionError(
        "TRANSITION_APPLIED_BEFORE_EFFECTIVE_TIME",
        "A regime transition cannot be applied before its effective time.",
        "transition.result.appliedAt",
      );
    }

    const current =
      createTargetRegime(
        request,
        input.appliedAt,
      );

    const previous =
      createSupersededSource(
        request.source,
        current.id,
      );

    return Object.freeze({
      status:
        "applied" as const,

      previous,

      current,

      appliedAt:
        input.appliedAt,
    });
  }

  if (
    input.appliedAt !== undefined
  ) {
    throw transitionError(
      "UNAPPLIED_TRANSITION_WITH_APPLICATION_TIME",
      "Only an applied transition may carry an application timestamp.",
      "transition.result.appliedAt",
    );
  }

  if (
    input.decidedAt !== undefined
  ) {
    validateTimestamp(
      input.decidedAt,
      "transition.result.decidedAt",
    );
  }

  if (
    input.resultReason
    !== undefined
  ) {
    validateRequiredString(
      input.resultReason,
      "transition.result.reason",
    );
  }

  return Object.freeze({
    status,

    ...(input.resultReason
      !== undefined
      ? {
          reason:
            input.resultReason,
        }
      : {}),

    ...(input.decidedAt
      !== undefined
      ? {
          decidedAt:
            input.decidedAt,
        }
      : {}),
  });
}


/**
 * Produce the complete new active regime.
 */
function createTargetRegime(
  request:
    RegimeTransitionRequest,

  appliedAt:
    string,
): SaiRegime {
  const dimensions:
    Record<
      string,
      SaiRegimeDimensionValue
    > = {
      ...request.source.dimensions,
      ...request.changes
        .dimensions
        .set,
    };

  for (
    const name
    of request.changes
      .dimensions
      .remove
  ) {
    delete dimensions[
      name
    ];
  }

  const labels =
    request.changes.labelMode
    === "replace"
      ? request.changes.labels
      : uniqueStrings([
          ...request.source.labels,
          ...request.changes.labels,
        ]);

  return createRegime({
    id:
      request.targetRegimeId,

    state:
      "active",

    rtt:
      request.changes.rtt
      ?? request.source.rtt,

    coherence:
      request.changes.coherence
      ?? request.source.coherence,

    drift:
      request.changes.drift
      ?? request.source.drift,

    paradox:
      request.changes.paradox
      ?? request.source.paradox,

    dimensions:
      Object.freeze(
        dimensions,
      ),

    parentRegimeId:
      request.source.id,

    labels,

    createdAt:
      appliedAt,
  });
}


/**
 * Produce an immutable superseded representation of the source.
 *
 * The supplied source object is never mutated.
 */
function createSupersededSource(
  source:
    SaiRegime,

  targetRegimeId:
    SaiRegimeId,
): SaiRegime {
  return createRegime({
    id:
      source.id,

    state:
      "superseded",

    rtt:
      source.rtt,

    coherence:
      source.coherence,

    drift:
      source.drift,

    paradox:
      source.paradox,

    dimensions:
      source.dimensions,

    ...(source.parentRegimeId
      !== undefined
      ? {
          parentRegimeId:
            source.parentRegimeId,
        }
      : {}),

    supersededById:
      targetRegimeId,

    labels:
      source.labels,

    createdAt:
      source.createdAt,
  });
}


/**
 * Complete a rejected, deferred, or canceled transition.
 */
function completeUnappliedTransition(
  transition:
    RegimeTransition,

  status:
    "rejected"
    | "deferred"
    | "canceled",

  reason:
    string,

  decidedAt:
    string,
): RegimeTransition {
  assertRegimeTransition(
    transition,
  );

  validateRequiredString(
    reason,
    "transition.result.reason",
  );

  validateTimestamp(
    decidedAt,
    "transition.result.decidedAt",
  );

  if (
    transition.result.status
    !== "requested"
    && transition.result.status
    !== "approved"
  ) {
    throw transitionError(
      "TRANSITION_NOT_COMPLETABLE",
      "Only a requested or approved transition may be rejected, deferred, or canceled.",
      "transition.result.status",
      [
        transition.id,
      ],
    );
  }

  return createRegimeTransition({
    ...copyRequestInput(
      transition.request,
    ),

    status,
    resultReason:
      reason,
    decidedAt,
  });
}


/**
 * Copy a canonical request into factory input form.
 */
function copyRequestInput(
  request:
    RegimeTransitionRequest,
): CreateRegimeTransitionRequestInput {
  return {
    id:
      request.id,

    source:
      request.source,

    targetRegimeId:
      request.targetRegimeId,

    reason:
      request.reason,

    ...(request.rationale
      !== undefined
      ? {
          rationale:
            request.rationale,
        }
      : {}),

    changes:
      request.changes,

    evidenceIds:
      request.evidenceIds,

    boundaryResultIds:
      request.boundaryResultIds,

    driftAssessmentIds:
      request.driftAssessmentIds,

    attribution:
      request.attribution,

    review:
      request.review,

    requestedAt:
      request.requestedAt,

    ...(request.effectiveAt
      !== undefined
      ? {
          effectiveAt:
            request.effectiveAt,
        }
      : {}),
  };
}


/**
 * Validate the canonical request.
 */
function validateTransitionRequest(
  value:
    unknown,
): asserts value is RegimeTransitionRequest {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw transitionError(
      "INVALID_TRANSITION_REQUEST",
      "Regime transition request must be an ordinary object.",
      "transition.request",
    );
  }

  validateRequiredString(
    value.id,
    "transition.request.id",
  );

  assertRegime(
    value.source,
  );

  const source =
    value.source as SaiRegime;

  if (
    source.state !== "active"
  ) {
    throw transitionError(
      "TRANSITION_FROM_INACTIVE_REGIME",
      "A regime transition requires an active source regime.",
      "transition.request.source.state",
      [
        source.id,
      ],
    );
  }

  validateRequiredString(
    value.targetRegimeId,
    "transition.request.targetRegimeId",
  );

  if (
    value.targetRegimeId
    === source.id
  ) {
    throw transitionError(
      "TRANSITION_REUSES_SOURCE_ID",
      "A historical regime transition requires a new target regime identity.",
      "transition.request.targetRegimeId",
      [
        source.id,
      ],
    );
  }

  if (
    !isRegimeTransitionReason(
      value.reason,
    )
  ) {
    throw transitionError(
      "INVALID_TRANSITION_REASON",
      "Regime transition has an unsupported reason.",
      "transition.request.reason",
    );
  }

  if (
    value.rationale
    !== undefined
  ) {
    validateRequiredString(
      value.rationale,
      "transition.request.rationale",
    );
  }

  validateTransitionChanges(
    value.changes,
  );

  validateStringCollection(
    value.evidenceIds,
    "transition.request.evidenceIds",
  );

  validateStringCollection(
    value.boundaryResultIds,
    "transition.request.boundaryResultIds",
  );

  validateStringCollection(
    value.driftAssessmentIds,
    "transition.request.driftAssessmentIds",
  );

  validateAttribution(
    value.attribution,
  );

  validateReview(
    value.review,
  );

  validateTimestamp(
    value.requestedAt,
    "transition.request.requestedAt",
  );

  if (
    value.effectiveAt
    !== undefined
  ) {
    validateTimestamp(
      value.effectiveAt,
      "transition.request.effectiveAt",
    );

    if (
      Date.parse(
        value.effectiveAt,
      )
      < Date.parse(
        value.requestedAt,
      )
    ) {
      throw transitionError(
        "TRANSITION_EFFECTIVE_BEFORE_REQUEST",
        "Transition effective time cannot precede request time.",
        "transition.request.effectiveAt",
      );
    }
  }

  if (
    !hasEffectiveChanges(
      source,
      value.changes
      as RegimeTransitionChanges,
    )
  ) {
    throw transitionError(
      "EMPTY_REGIME_TRANSITION",
      "Regime transition must produce at least one effective structural change.",
      "transition.request.changes",
    );
  }
}


/**
 * Validate requested changes.
 */
function validateTransitionChanges(
  value:
    unknown,
): asserts value is RegimeTransitionChanges {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw transitionError(
      "INVALID_TRANSITION_CHANGES",
      "Regime transition changes must be an ordinary object.",
      "transition.request.changes",
    );
  }

  if (
    value.rtt !== undefined
    && typeof value.rtt
    !== "boolean"
  ) {
    throw transitionError(
      "INVALID_TRANSITION_RTT",
      "Requested RTT state must be boolean.",
      "transition.request.changes.rtt",
    );
  }

  if (
    value.coherence !== undefined
    && !isSaiCoherenceState(
      value.coherence,
    )
  ) {
    throw transitionError(
      "INVALID_TRANSITION_COHERENCE",
      "Requested coherence state is unsupported.",
      "transition.request.changes.coherence",
    );
  }

  if (
    value.drift !== undefined
    && !isSaiDriftState(
      value.drift,
    )
  ) {
    throw transitionError(
      "INVALID_TRANSITION_DRIFT",
      "Requested drift state is unsupported.",
      "transition.request.changes.drift",
    );
  }

  if (
    value.paradox !== undefined
    && !isSaiParadoxState(
      value.paradox,
    )
  ) {
    throw transitionError(
      "INVALID_TRANSITION_PARADOX",
      "Requested paradox state is unsupported.",
      "transition.request.changes.paradox",
    );
  }

  validateDimensionPatch(
    value.dimensions,
  );

  validateStringCollection(
    value.labels,
    "transition.request.changes.labels",
  );

  if (
    !isRegimeTransitionLabelMode(
      value.labelMode,
    )
  ) {
    throw transitionError(
      "INVALID_TRANSITION_LABEL_MODE",
      "Regime transition has an unsupported label mode.",
      "transition.request.changes.labelMode",
    );
  }
}


/**
 * Validate dimension patch.
 */
function validateDimensionPatch(
  value:
    unknown,
): asserts value is RegimeDimensionPatch {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw transitionError(
      "INVALID_TRANSITION_DIMENSIONS",
      "Regime dimension patch must be an ordinary object.",
      "transition.request.changes.dimensions",
    );
  }

  validateDimensionMap(
    value.set,
  );

  validateStringCollection(
    value.remove,
    "transition.request.changes.dimensions.remove",
  );

  const overlap =
    Object.keys(
      value.set as
        Record<string, unknown>,
    ).filter(
      name =>
        (
          value.remove as
            readonly string[]
        ).includes(
          name,
        ),
    );

  if (
    overlap.length > 0
  ) {
    throw transitionError(
      "OVERLAPPING_DIMENSION_PATCH",
      "A regime dimension cannot be both set and removed.",
      "transition.request.changes.dimensions",
      overlap,
    );
  }
}


/**
 * Validate transition attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is RegimeTransitionAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw transitionError(
      "INVALID_TRANSITION_ATTRIBUTION",
      "Transition attribution must be an ordinary object.",
      "transition.request.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "transition.request.attribution.observerContextId",
  );

  if (
    value.operationId
    !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "transition.request.attribution.operationId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "transition.request.attribution.contextId",
    );
  }
}


/**
 * Validate transition review.
 */
function validateReview(
  value:
    unknown,
): asserts value is RegimeTransitionReview {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw transitionError(
      "INVALID_TRANSITION_REVIEW",
      "Transition review must be an ordinary object.",
      "transition.request.review",
    );
  }

  if (
    !isRegimeTransitionReviewStatus(
      value.status,
    )
  ) {
    throw transitionError(
      "INVALID_TRANSITION_REVIEW_STATUS",
      "Transition review has an unsupported status.",
      "transition.request.review.status",
    );
  }

  if (
    value.reviewId !== undefined
  ) {
    validateRequiredString(
      value.reviewId,
      "transition.request.review.reviewId",
    );
  }

  validateStringCollection(
    value.reviewerIds,
    "transition.request.review.reviewerIds",
  );

  if (
    value.completedAt
    !== undefined
  ) {
    validateTimestamp(
      value.completedAt,
      "transition.request.review.completedAt",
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
      || value.completedAt
        !== undefined
    )
  ) {
    throw transitionError(
      "UNREQUESTED_TRANSITION_REVIEW_METADATA",
      "A non-required review cannot carry review metadata.",
      "transition.request.review",
    );
  }

  if (
    value.status !== "not-required"
    && value.reviewId === undefined
  ) {
    throw transitionError(
      "TRANSITION_REVIEW_ID_REQUIRED",
      "The declared transition review requires a review identifier.",
      "transition.request.review.reviewId",
    );
  }

  if (
    (
      value.status === "approved"
      || value.status
      === "rejected"
    )
    && value.completedAt
    === undefined
  ) {
    throw transitionError(
      "COMPLETED_TRANSITION_REVIEW_WITHOUT_TIMESTAMP",
      "A completed transition review requires a completion timestamp.",
      "transition.request.review.completedAt",
    );
  }
}


/**
 * Validate result structure.
 */
function validateTransitionResult(
  value:
    unknown,
): asserts value is RegimeTransitionResult {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw transitionError(
      "INVALID_TRANSITION_RESULT",
      "Regime transition result must be an ordinary object.",
      "transition.result",
    );
  }

  if (
    !isRegimeTransitionStatus(
      value.status,
    )
  ) {
    throw transitionError(
      "INVALID_TRANSITION_STATUS",
      "Regime transition has an unsupported lifecycle status.",
      "transition.result.status",
    );
  }

  if (
    value.status === "applied"
  ) {
    assertRegime(
      value.previous,
    );

    assertRegime(
      value.current,
    );

    validateTimestamp(
      value.appliedAt,
      "transition.result.appliedAt",
    );

    return;
  }

  if (
    value.reason !== undefined
  ) {
    validateRequiredString(
      value.reason,
      "transition.result.reason",
    );
  }

  if (
    value.decidedAt !== undefined
  ) {
    validateTimestamp(
      value.decidedAt,
      "transition.result.decidedAt",
    );
  }
}


/**
 * Validate cross-field transition semantics.
 */
function validateTransitionSemantics(
  transition:
    RegimeTransition,
): void {
  const {
    request,
    result,
  } = transition;

  if (
    request.review.completedAt
    !== undefined
    && Date.parse(
      request.review.completedAt,
    )
    < Date.parse(
      request.requestedAt,
    )
  ) {
    throw transitionError(
      "TRANSITION_REVIEW_BEFORE_REQUEST",
      "Transition review cannot complete before the transition request.",
      "transition.request.review.completedAt",
    );
  }

  if (
    result.status === "applied"
  ) {
    if (
      result.current.id
      !== request.targetRegimeId
    ) {
      throw transitionError(
        "TARGET_REGIME_ID_MISMATCH",
        "Applied regime identity does not match the requested target.",
        "transition.result.current.id",
      );
    }

    if (
      result.current.parentRegimeId
      !== request.source.id
    ) {
      throw transitionError(
        "TARGET_REGIME_PARENT_MISMATCH",
        "Applied regime must identify the source regime as its parent.",
        "transition.result.current.parentRegimeId",
      );
    }

    if (
      result.previous.id
      !== request.source.id
      || result.previous.state
      !== "superseded"
      || result.previous
        .supersededById
      !== result.current.id
    ) {
      throw transitionError(
        "SOURCE_SUPERSESSION_MISMATCH",
        "Applied transition must preserve coherent source supersession.",
        "transition.result.previous",
      );
    }

    if (
      result.current.state
      !== "active"
    ) {
      throw transitionError(
        "APPLIED_REGIME_NOT_ACTIVE",
        "Applied transition must produce an active current regime.",
        "transition.result.current.state",
      );
    }

    if (
      Date.parse(
        result.appliedAt,
      )
      < Date.parse(
        request.requestedAt,
      )
    ) {
      throw transitionError(
        "TRANSITION_APPLIED_BEFORE_REQUEST",
        "Transition application cannot precede its request.",
        "transition.result.appliedAt",
      );
    }

    return;
  }

  if (
    (
      result.status === "rejected"
      || result.status
      === "deferred"
      || result.status
      === "canceled"
    )
    && (
      result.reason === undefined
      || result.decidedAt
      === undefined
    )
  ) {
    throw transitionError(
      "COMPLETED_TRANSITION_WITHOUT_DECISION",
      "Rejected, deferred, and canceled transitions require a reason and decision timestamp.",
      "transition.result",
    );
  }

  if (
    result.decidedAt !== undefined
    && Date.parse(
      result.decidedAt,
    )
    < Date.parse(
      request.requestedAt,
    )
  ) {
    throw transitionError(
      "TRANSITION_DECIDED_BEFORE_REQUEST",
      "Transition decision cannot precede its request.",
      "transition.result.decidedAt",
    );
  }
}


/**
 * Determine whether a patch changes the effective source regime.
 */
function hasEffectiveChanges(
  source:
    SaiRegime,

  changes:
    RegimeTransitionChanges,
): boolean {
  if (
    changes.rtt !== undefined
    && changes.rtt !== source.rtt
  ) {
    return true;
  }

  if (
    changes.coherence
    !== undefined
    && changes.coherence
    !== source.coherence
  ) {
    return true;
  }

  if (
    changes.drift !== undefined
    && changes.drift
    !== source.drift
  ) {
    return true;
  }

  if (
    changes.paradox
    !== undefined
    && changes.paradox
    !== source.paradox
  ) {
    return true;
  }

  for (
    const [
      name,
      value,
    ]
    of Object.entries(
      changes.dimensions.set,
    )
  ) {
    if (
      !Object.prototype
        .hasOwnProperty
        .call(
          source.dimensions,
          name,
        )
      || source.dimensions[
        name
      ] !== value
    ) {
      return true;
    }
  }

  if (
    changes.dimensions.remove
      .some(
        name =>
          Object.prototype
            .hasOwnProperty
            .call(
              source.dimensions,
              name,
            ),
      )
  ) {
    return true;
  }

  if (
    changes.labelMode === "replace"
  ) {
    return !sameStringSequence(
      source.labels,
      changes.labels,
    );
  }

  return changes.labels.some(
    label =>
      !source.labels.includes(
        label,
      ),
  );
}


/**
 * Validate a scalar dimension map.
 */
function validateDimensionMap(
  value:
    unknown,
): asserts value is SaiRegimeDimensions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw transitionError(
      "INVALID_TRANSITION_DIMENSIONS",
      "Transition dimensions must be an ordinary object.",
      "transition.request.changes.dimensions.set",
    );
  }

  for (
    const [
      name,
      dimension,
    ]
    of Object.entries(
      value,
    )
  ) {
    validateDimensionName(
      name,
    );

    validateDimensionValue(
      dimension,
      `transition.request.changes.dimensions.set.${name}`,
    );
  }
}


/**
 * Validate one dimension name.
 */
function validateDimensionName(
  value:
    unknown,
): asserts value is string {
  validateRequiredString(
    value,
    "regime dimension name",
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw transitionError(
      "INVALID_TRANSITION_DIMENSION_NAME",
      "Regime dimension name contains unsupported characters.",
      "transition.request.changes.dimensions",
    );
  }
}


/**
 * Validate one dimension value.
 */
function validateDimensionValue(
  value:
    unknown,

  path:
    string,
): asserts value is SaiRegimeDimensionValue {
  if (
    typeof value !== "string"
    && typeof value !== "number"
    && typeof value !== "boolean"
  ) {
    throw transitionError(
      "INVALID_TRANSITION_DIMENSION_VALUE",
      `${path} must be a string, finite number, or boolean.`,
      path,
    );
  }

  if (
    typeof value === "string"
    && value.trim().length === 0
  ) {
    throw transitionError(
      "INVALID_TRANSITION_DIMENSION_VALUE",
      `${path} cannot be empty.`,
      path,
    );
  }

  if (
    typeof value === "number"
    && !Number.isFinite(
      value,
    )
  ) {
    throw transitionError(
      "INVALID_TRANSITION_DIMENSION_VALUE",
      `${path} must be finite.`,
      path,
    );
  }
}


/**
 * Transition error vocabulary.
 *
 * These failures represent malformed transition structure or impossible
 * transition lifecycle.
 *
 * They do not mean:
 *
 *   - the source regime is wrong;
 *   - the target regime is unsafe;
 *   - drift requires a transition;
 *   - a boundary was crossed;
 *   - authority was denied;
 *   - OpenRisk gated execution.
 */
export type RegimeTransitionErrorCode =
  | "INVALID_REGIME_TRANSITION"
  | "INVALID_REGIME_TRANSITION_TYPE"
  | "INVALID_TRANSITION_REQUEST"
  | "INVALID_TRANSITION_RESULT"
  | "INVALID_TRANSITION_STATUS"
  | "INVALID_TRANSITION_REASON"
  | "INVALID_TRANSITION_CHANGES"
  | "INVALID_TRANSITION_RTT"
  | "INVALID_TRANSITION_COHERENCE"
  | "INVALID_TRANSITION_DRIFT"
  | "INVALID_TRANSITION_PARADOX"
  | "INVALID_TRANSITION_DIMENSIONS"
  | "INVALID_TRANSITION_DIMENSION_NAME"
  | "INVALID_TRANSITION_DIMENSION_VALUE"
  | "OVERLAPPING_DIMENSION_PATCH"
  | "INVALID_TRANSITION_LABEL_MODE"
  | "INVALID_TRANSITION_ATTRIBUTION"
  | "INVALID_TRANSITION_REVIEW"
  | "INVALID_TRANSITION_REVIEW_STATUS"
  | "UNREQUESTED_TRANSITION_REVIEW_METADATA"
  | "TRANSITION_REVIEW_ID_REQUIRED"
  | "COMPLETED_TRANSITION_REVIEW_WITHOUT_TIMESTAMP"
  | "TRANSITION_REVIEW_NOT_APPROVED"
  | "TRANSITION_REVIEW_BEFORE_REQUEST"
  | "TRANSITION_FROM_INACTIVE_REGIME"
  | "TRANSITION_REUSES_SOURCE_ID"
  | "EMPTY_REGIME_TRANSITION"
  | "TRANSITION_EFFECTIVE_BEFORE_REQUEST"
  | "APPLIED_TRANSITION_WITHOUT_TIMESTAMP"
  | "UNAPPLIED_TRANSITION_WITH_APPLICATION_TIME"
  | "TRANSITION_APPLIED_BEFORE_EFFECTIVE_TIME"
  | "TRANSITION_APPLIED_BEFORE_REQUEST"
  | "TRANSITION_DECIDED_BEFORE_REQUEST"
  | "TRANSITION_REQUEST_ID_MISMATCH"
  | "TARGET_REGIME_ID_MISMATCH"
  | "TARGET_REGIME_PARENT_MISMATCH"
  | "SOURCE_SUPERSESSION_MISMATCH"
  | "APPLIED_REGIME_NOT_ACTIVE"
  | "COMPLETED_TRANSITION_WITHOUT_DECISION"
  | "TRANSITION_NOT_APPLICABLE"
  | "TRANSITION_NOT_APPROVABLE"
  | "TRANSITION_NOT_COMPLETABLE"
  | "INVALID_TRANSITION_TIMESTAMP"
  | "INVALID_TRANSITION_VALUE"
  | "DUPLICATE_TRANSITION_VALUE";


export interface RegimeTransitionErrorOptions {
  readonly code:
    RegimeTransitionErrorCode;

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
 * Canonical regime-transition structural failure.
 */
export class RegimeTransitionError
  extends Error {

  readonly code:
    RegimeTransitionErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      RegimeTransitionErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "RegimeTransitionError";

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
 * Construct a bounded transition error.
 */
function transitionError(
  code:
    RegimeTransitionErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): RegimeTransitionError {
  return new RegimeTransitionError({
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
    throw transitionError(
      "INVALID_TRANSITION_VALUE",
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

  const duplicates =
    duplicateValues(
      value as readonly string[],
    );

  if (
    duplicates.length > 0
  ) {
    throw transitionError(
      "DUPLICATE_TRANSITION_VALUE",
      `${path} contains duplicate values.`,
      path,
      duplicates,
    );
  }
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
    throw transitionError(
      "INVALID_TRANSITION_VALUE",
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
    throw transitionError(
      "INVALID_TRANSITION_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


/**
 * Compare string collections in declared order.
 */
function sameStringSequence(
  first:
    readonly string[],

  second:
    readonly string[],
): boolean {
  return (
    first.length === second.length
    && first.every(
      (
        value,
        index,
      ) =>
        value === second[
          index
        ],
    )
  );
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
 * Return one immutable, de-duplicated string collection.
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
 * Copy and freeze scalar dimensions.
 */
function freezeDimensions(
  dimensions:
    SaiRegimeDimensions,
): SaiRegimeDimensions {
  return Object.freeze({
    ...dimensions,
  });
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


/**
 * Freeze ordinary transition-owned values.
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
