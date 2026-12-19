/**
 * NIMMS / SAI
 * Canonical lineage transition record.
 *
 * A TransitionRecord preserves one attributable structural movement
 * between explicit lineage states.
 *
 * It records:
 *
 *   - the subject undergoing transition;
 *   - the source and target structural references;
 *   - the transition kind and lifecycle;
 *   - explicit changes represented by the transition;
 *   - branch movement when applicable;
 *   - operation, observer, context, and temporal attribution;
 *   - evidence, conflicts, unknowns, conditions, and labels;
 *   - optional integrity metadata.
 *
 * A transition record may describe:
 *
 *   - creation;
 *   - derivation;
 *   - observation;
 *   - evaluation;
 *   - correction;
 *   - selection;
 *   - rejection;
 *   - reconciliation;
 *   - branching;
 *   - merging;
 *   - resolution;
 *   - stabilization;
 *   - recall;
 *   - regime transition;
 *   - supersession;
 *   - retirement.
 *
 * It does NOT:
 *
 *   - perform the transition;
 *   - mutate the source;
 *   - mutate the target;
 *   - create a branch record;
 *   - merge branch histories;
 *   - apply supersession;
 *   - prove causation;
 *   - prove correctness;
 *   - grant authority;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   transition recorded != transition executed
 *   source              != cause
 *   target              != preferred truth
 *   earlier             != causal
 *   changed             != improved
 *   rejected            != erased
 *   merged              != identical
 *   superseded          != deleted
 *   branch movement     != branch selection authority
 *   completed           != persisted
 */

import type {
  SaiOperatorName,
} from "../vocabulary";

import {
  isSaiOperatorName,
  isSaiRecordType,
} from "../vocabulary";

import type {
  LineageAttribution,
  LineageIntegrity,
  LineageReference,
  LineageSubject,
} from "./lineage";

import {
  assertLineageReference,
  isLineageIntegrityAlgorithm,
} from "./lineage";


/**
 * Structural discriminator.
 *
 * TransitionRecord is lineage context rather than a canonical SaiRecord.
 */
export const TRANSITION_RECORD_TYPE =
  "lineage-transition-record" as const;


/**
 * Transition-record identity.
 */
export type TransitionRecordId =
  string;


/**
 * Transition lifecycle.
 *
 * `declared`
 *     Transition has been structurally declared.
 *
 * `applied`
 *     Transition is represented as having occurred.
 *
 * `rejected`
 *     Transition was explicitly rejected.
 *
 * `deferred`
 *     Transition remains attributable but has not been applied.
 *
 * `canceled`
 *     Transition was intentionally withdrawn.
 *
 * `superseded`
 *     A later transition record replaced this representation.
 *
 * `historical`
 *     Transition is retained as historical lineage.
 */
export const TRANSITION_RECORD_STATUSES =
  Object.freeze([
    "declared",
    "applied",
    "rejected",
    "deferred",
    "canceled",
    "superseded",
    "historical",
  ] as const);


export type TransitionRecordStatus =
  typeof TRANSITION_RECORD_STATUSES[number];


/**
 * Structural kind of transition.
 *
 * These values describe what kind of movement is represented. They do
 * not determine whether the movement was valid, beneficial, authorized,
 * or causally sufficient.
 */
export const LINEAGE_TRANSITION_KINDS =
  Object.freeze([
    "creation",
    "derivation",
    "observation",
    "evaluation",
    "correction",
    "selection",
    "rejection",
    "reconciliation",
    "branch",
    "merge",
    "resolution",
    "stabilization",
    "recall",
    "regime-change",
    "supersession",
    "retirement",
  ] as const);


export type LineageTransitionKind =
  typeof LINEAGE_TRANSITION_KINDS[number];


/**
 * Structural role of one transition endpoint.
 */
export const TRANSITION_ENDPOINT_ROLES =
  Object.freeze([
    "source",
    "target",
    "contributor",
    "alternative",
    "preserved",
    "superseded",
  ] as const);


export type TransitionEndpointRole =
  typeof TRANSITION_ENDPOINT_ROLES[number];


/**
 * Nature of one declared structural change.
 */
export const TRANSITION_CHANGE_KINDS =
  Object.freeze([
    "added",
    "removed",
    "replaced",
    "updated",
    "preserved",
    "selected",
    "rejected",
    "reconciled",
    "branched",
    "merged",
    "superseded",
    "unknown",
  ] as const);


export type TransitionChangeKind =
  typeof TRANSITION_CHANGE_KINDS[number];


/**
 * Endpoint participating in a transition.
 *
 * Each endpoint wraps a canonical LineageReference and gives that
 * reference a transition-specific role.
 */
export interface TransitionEndpoint {
  readonly role:
    TransitionEndpointRole;

  readonly reference:
    LineageReference;
}


/**
 * Partial endpoint accepted by createTransitionRecord().
 */
export interface CreateTransitionEndpointInput {
  readonly role:
    TransitionEndpointRole;

  readonly reference:
    LineageReference;
}


/**
 * One explicit change represented by the transition.
 *
 * `path` is an application-level structural path. This module records
 * and validates it but does not dereference or apply it.
 *
 * `before` and `after` are bounded scalar descriptions only. Complete
 * records remain references rather than embedded snapshots.
 */
export interface TransitionChange {
  readonly id:
    string;

  readonly kind:
    TransitionChangeKind;

  readonly path:
    string;

  readonly before?:
    string | number | boolean;

  readonly after?:
    string | number | boolean;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Partial change accepted by createTransitionRecord().
 */
export interface CreateTransitionChangeInput {
  readonly id:
    string;

  readonly kind:
    TransitionChangeKind;

  readonly path:
    string;

  readonly before?:
    string | number | boolean;

  readonly after?:
    string | number | boolean;

  readonly evidenceIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];
}


/**
 * Transition-specific operation attribution.
 *
 * Operator identity records provenance only. It does not grant authority
 * or prove that the transition was lawful.
 */
export interface TransitionOperation {
  readonly id:
    string;

  readonly operator?:
    SaiOperatorName;

  readonly requestId?:
    string;

  readonly contextId?:
    string;
}


/**
 * Branch movement represented by the transition.
 *
 * `sourceBranchIds`
 *     Branches from which the transition draws.
 *
 * `targetBranchId`
 *     Branch occupied by the resulting structure.
 *
 * `preservedBranchIds`
 *     Alternative branches intentionally retained.
 *
 * The record describes branch movement only. It does not construct,
 * select, merge, or close branch records.
 */
export interface TransitionBranchMovement {
  readonly sourceBranchIds:
    readonly string[];

  readonly targetBranchId?:
    string;

  readonly preservedBranchIds:
    readonly string[];
}


/**
 * Partial branch movement accepted by the factory.
 */
export interface CreateTransitionBranchMovementInput {
  readonly sourceBranchIds?:
    readonly string[];

  readonly targetBranchId?:
    string;

  readonly preservedBranchIds?:
    readonly string[];
}


/**
 * Canonical immutable lineage transition record.
 */
export interface TransitionRecord {
  readonly id:
    TransitionRecordId;

  readonly type:
    typeof TRANSITION_RECORD_TYPE;

  readonly status:
    TransitionRecordStatus;

  readonly kind:
    LineageTransitionKind;

  readonly subject:
    LineageSubject;

  readonly endpoints:
    readonly TransitionEndpoint[];

  readonly changes:
    readonly TransitionChange[];

  readonly operation?:
    TransitionOperation;

  readonly branches:
    TransitionBranchMovement;

  readonly evidenceIds:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conditions:
    readonly string[];

  readonly labels:
    readonly string[];

  readonly attribution:
    LineageAttribution;

  readonly integrity?:
    LineageIntegrity;

  readonly declaredAt:
    string;

  /**
   * Required when status is applied.
   */
  readonly appliedAt?:
    string;

  /**
   * Required for rejected, deferred, and canceled transition records.
   */
  readonly decidedAt?:
    string;

  /**
   * Required for rejected, deferred, and canceled transition records.
   */
  readonly dispositionReason?:
    string;

  /**
   * Earlier transition records superseded by this transition record.
   */
  readonly supersedes:
    readonly TransitionRecordId[];

  /**
   * Later transition records superseding this representation.
   */
  readonly supersededBy:
    readonly TransitionRecordId[];
}


/**
 * Input accepted by createTransitionRecord().
 */
export interface CreateTransitionRecordInput {
  readonly id:
    TransitionRecordId;

  readonly status?:
    TransitionRecordStatus;

  readonly kind:
    LineageTransitionKind;

  readonly subject:
    LineageSubject;

  readonly endpoints:
    readonly CreateTransitionEndpointInput[];

  readonly changes?:
    readonly CreateTransitionChangeInput[];

  readonly operation?:
    TransitionOperation;

  readonly branches?:
    CreateTransitionBranchMovementInput;

  readonly evidenceIds?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conditions?:
    readonly string[];

  readonly labels?:
    readonly string[];

  readonly attribution:
    LineageAttribution;

  readonly integrity?:
    LineageIntegrity;

  readonly declaredAt:
    string;

  readonly appliedAt?:
    string;

  readonly decidedAt?:
    string;

  readonly dispositionReason?:
    string;

  readonly supersedes?:
    readonly TransitionRecordId[];

  readonly supersededBy?:
    readonly TransitionRecordId[];
}


/**
 * Create one canonical immutable lineage transition record.
 *
 * The factory constructs and validates only the transition description.
 * It does not apply the transition or mutate either endpoint.
 */
export function createTransitionRecord(
  input:
    CreateTransitionRecordInput,
): TransitionRecord {
  validateTransitionRecordInput(
    input,
  );

  const endpoints =
    Object.freeze(
      input.endpoints.map(
        endpoint =>
          Object.freeze({
            role:
              endpoint.role,

            reference:
              endpoint.reference,
          }),
      ),
    );

  const changes =
    Object.freeze(
      (
        input.changes
        ?? []
      ).map(
        change =>
          freezeTransitionChange(
            change,
          ),
      ),
    );

  const branches =
    Object.freeze({
      sourceBranchIds:
        frozenStrings(
          input.branches
            ?.sourceBranchIds
          ?? [],
        ),

      ...(input.branches
        ?.targetBranchId
        !== undefined
        ? {
            targetBranchId:
              input.branches
                .targetBranchId,
          }
        : {}),

      preservedBranchIds:
        frozenStrings(
          input.branches
            ?.preservedBranchIds
          ?? [],
        ),
    });

  const transition:
    TransitionRecord = {
      id:
        input.id,

      type:
        TRANSITION_RECORD_TYPE,

      status:
        input.status
        ?? "declared",

      kind:
        input.kind,

      subject:
        Object.freeze({
          id:
            input.subject.id,

          ...(input.subject.type
            !== undefined
            ? {
                type:
                  input.subject.type,
              }
            : {}),

          ...(input.subject.reference
            !== undefined
            ? {
                reference:
                  input.subject.reference,
              }
            : {}),
        }),

      endpoints,

      changes,

      ...(input.operation
        !== undefined
        ? {
            operation:
              freezeOperation(
                input.operation,
              ),
          }
        : {}),

      branches,

      evidenceIds:
        uniqueStrings([
          ...(input.evidenceIds
            ?? []),

          ...endpoints.flatMap(
            endpoint =>
              endpoint.reference
                .evidenceIds,
          ),

          ...changes.flatMap(
            change =>
              change.evidenceIds,
          ),
        ]),

      conflicts:
        uniqueStrings([
          ...(input.conflicts
            ?? []),

          ...changes.flatMap(
            change =>
              change.conflicts,
          ),
        ]),

      unknowns:
        uniqueStrings([
          ...(input.unknowns
            ?? []),

          ...changes.flatMap(
            change =>
              change.unknowns,
          ),
        ]),

      conditions:
        frozenStrings(
          input.conditions
          ?? [],
        ),

      labels:
        frozenStrings(
          input.labels
          ?? [],
        ),

      attribution:
        freezeAttribution(
          input.attribution,
        ),

      ...(input.integrity
        !== undefined
        ? {
            integrity:
              freezeIntegrity(
                input.integrity,
              ),
          }
        : {}),

      declaredAt:
        input.declaredAt,

      ...(input.appliedAt
        !== undefined
        ? {
            appliedAt:
              input.appliedAt,
          }
        : {}),

      ...(input.decidedAt
        !== undefined
        ? {
            decidedAt:
              input.decidedAt,
          }
        : {}),

      ...(input.dispositionReason
        !== undefined
        ? {
            dispositionReason:
              input.dispositionReason,
          }
        : {}),

      supersedes:
        frozenStrings(
          input.supersedes
          ?? [],
        ),

      supersededBy:
        frozenStrings(
          input.supersededBy
          ?? [],
        ),
    };

  assertTransitionRecord(
    transition,
  );

  return deepFreeze(
    transition,
  );
}


/**
 * Create an immutable applied representation of a declared transition.
 *
 * The supplied transition is not mutated.
 */
export function applyTransitionRecord(
  transition:
    TransitionRecord,

  appliedAt:
    string,
): TransitionRecord {
  assertTransitionRecord(
    transition,
  );

  validateTimestamp(
    appliedAt,
    "transition.appliedAt",
  );

  if (
    transition.status !== "declared"
    && transition.status !== "deferred"
  ) {
    throw transitionRecordError(
      "TRANSITION_NOT_APPLICABLE",
      "Only a declared or deferred transition may be represented as applied.",
      "transition.status",
      [
        transition.id,
      ],
    );
  }

  const {
    decidedAt: _decidedAt,
    dispositionReason: _dispositionReason,
    ...baseInput
  } = copyTransitionInput(transition);

  return createTransitionRecord({
    ...baseInput,

  status:
    "applied",

  appliedAt,
});
}


/**
 * Create an immutable rejected representation.
 */
export function rejectTransitionRecord(
  transition:
    TransitionRecord,

  reason:
    string,

  decidedAt:
    string,
): TransitionRecord {
  return completeUnappliedTransition(
    transition,
    "rejected",
    reason,
    decidedAt,
  );
}


/**
 * Create an immutable deferred representation.
 */
export function deferTransitionRecord(
  transition:
    TransitionRecord,

  reason:
    string,

  decidedAt:
    string,
): TransitionRecord {
  return completeUnappliedTransition(
    transition,
    "deferred",
    reason,
    decidedAt,
  );
}


/**
 * Create an immutable canceled representation.
 */
export function cancelTransitionRecord(
  transition:
    TransitionRecord,

  reason:
    string,

  decidedAt:
    string,
): TransitionRecord {
  return completeUnappliedTransition(
    transition,
    "canceled",
    reason,
    decidedAt,
  );
}


/**
 * Validate a transition record crossing serialization, repository,
 * composition, or test boundaries.
 */
export function assertTransitionRecord(
  value:
    unknown,
): asserts value is TransitionRecord {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw transitionRecordError(
      "INVALID_TRANSITION_RECORD",
      "Lineage transition record must be an ordinary object.",
    );
  }

  if (
    value.type !== TRANSITION_RECORD_TYPE
  ) {
    throw transitionRecordError(
      "INVALID_TRANSITION_RECORD_TYPE",
      "Lineage transition record has an invalid type discriminator.",
      "transition.type",
    );
  }

  validateRequiredString(
    value.id,
    "transition.id",
  );

  if (
    !isTransitionRecordStatus(
      value.status,
    )
  ) {
    throw transitionRecordError(
      "INVALID_TRANSITION_RECORD_STATUS",
      "Transition record has an unsupported lifecycle status.",
      "transition.status",
    );
  }

  if (
    !isLineageTransitionKind(
      value.kind,
    )
  ) {
    throw transitionRecordError(
      "INVALID_LINEAGE_TRANSITION_KIND",
      "Transition record has an unsupported transition kind.",
      "transition.kind",
    );
  }

  validateSubject(
    value.subject,
  );

  validateEndpoints(
    value.endpoints,
  );

  validateChanges(
    value.changes,
  );

  if (
    value.operation !== undefined
  ) {
    validateOperation(
      value.operation,
    );
  }

  validateBranchMovement(
    value.branches,
  );

  validateStringCollection(
    value.evidenceIds,
    "transition.evidenceIds",
  );

  validateStringCollection(
    value.conflicts,
    "transition.conflicts",
  );

  validateStringCollection(
    value.unknowns,
    "transition.unknowns",
  );

  validateStringCollection(
    value.conditions,
    "transition.conditions",
  );

  validateStringCollection(
    value.labels,
    "transition.labels",
  );

  validateAttribution(
    value.attribution,
  );

  if (
    value.integrity !== undefined
  ) {
    validateIntegrity(
      value.integrity,
      "transition.integrity",
    );
  }

  validateTimestamp(
    value.declaredAt,
    "transition.declaredAt",
  );

  if (
    value.appliedAt !== undefined
  ) {
    validateTimestamp(
      value.appliedAt,
      "transition.appliedAt",
    );
  }

  if (
    value.decidedAt !== undefined
  ) {
    validateTimestamp(
      value.decidedAt,
      "transition.decidedAt",
    );
  }

  if (
    value.dispositionReason
    !== undefined
  ) {
    validateRequiredString(
      value.dispositionReason,
      "transition.dispositionReason",
    );
  }

  validateStringCollection(
    value.supersedes,
    "transition.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "transition.supersededBy",
  );

  validateTransitionSemantics(
    value as unknown as
      TransitionRecord,
  );
}


/**
 * Non-throwing transition-record guard.
 */
export function isTransitionRecord(
  value:
    unknown,
): value is TransitionRecord {
  try {
    assertTransitionRecord(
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
export function isTransitionRecordStatus(
  value:
    unknown,
): value is TransitionRecordStatus {
  return includesString(
    TRANSITION_RECORD_STATUSES,
    value,
  );
}


export function isLineageTransitionKind(
  value:
    unknown,
): value is LineageTransitionKind {
  return includesString(
    LINEAGE_TRANSITION_KINDS,
    value,
  );
}


export function isTransitionEndpointRole(
  value:
    unknown,
): value is TransitionEndpointRole {
  return includesString(
    TRANSITION_ENDPOINT_ROLES,
    value,
  );
}


export function isTransitionChangeKind(
  value:
    unknown,
): value is TransitionChangeKind {
  return includesString(
    TRANSITION_CHANGE_KINDS,
    value,
  );
}


/**
 * Return endpoints carrying one transition role.
 */
export function getTransitionEndpointsByRole(
  transition:
    TransitionRecord,

  role:
    TransitionEndpointRole,
): readonly TransitionEndpoint[] {
  assertTransitionRecord(
    transition,
  );

  if (
    !isTransitionEndpointRole(
      role,
    )
  ) {
    return Object.freeze([]);
  }

  return Object.freeze(
    transition.endpoints.filter(
      endpoint =>
        endpoint.role === role,
    ),
  );
}


/**
 * Return whether the transition contains an applied result.
 */
export function isAppliedTransitionRecord(
  transition:
    TransitionRecord,
): boolean {
  assertTransitionRecord(
    transition,
  );

  return transition.status
    === "applied";
}


/**
 * Validate factory input through the canonical assertion boundary.
 */
function validateTransitionRecordInput(
  input:
    CreateTransitionRecordInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw transitionRecordError(
      "INVALID_TRANSITION_RECORD_INPUT",
      "Transition record input must be an ordinary object.",
    );
  }

  const normalized:
    TransitionRecord = {
      id:
        input.id,

      type:
        TRANSITION_RECORD_TYPE,

      status:
        input.status
        ?? "declared",

      kind:
        input.kind,

      subject:
        input.subject,

      endpoints:
        input.endpoints,

      changes:
        (
          input.changes
          ?? []
        ).map(
          change => ({
            ...change,

            evidenceIds:
              change.evidenceIds
              ?? [],

            unknowns:
              change.unknowns
              ?? [],

            conflicts:
              change.conflicts
              ?? [],
          }),
        ),

      ...(input.operation
        !== undefined
        ? {
            operation:
              input.operation,
          }
        : {}),

      branches: {
        sourceBranchIds:
          input.branches
            ?.sourceBranchIds
          ?? [],

        ...(input.branches
          ?.targetBranchId
          !== undefined
          ? {
              targetBranchId:
                input.branches
                  .targetBranchId,
            }
          : {}),

        preservedBranchIds:
          input.branches
            ?.preservedBranchIds
          ?? [],
      },

      evidenceIds:
        input.evidenceIds
        ?? [],

      conflicts:
        input.conflicts
        ?? [],

      unknowns:
        input.unknowns
        ?? [],

      conditions:
        input.conditions
        ?? [],

      labels:
        input.labels
        ?? [],

      attribution:
        input.attribution,

      ...(input.integrity
        !== undefined
        ? {
            integrity:
              input.integrity,
          }
        : {}),

      declaredAt:
        input.declaredAt,

      ...(input.appliedAt
        !== undefined
        ? {
            appliedAt:
              input.appliedAt,
          }
        : {}),

      ...(input.decidedAt
        !== undefined
        ? {
            decidedAt:
              input.decidedAt,
          }
        : {}),

      ...(input.dispositionReason
        !== undefined
        ? {
            dispositionReason:
              input.dispositionReason,
          }
        : {}),

      supersedes:
        input.supersedes
        ?? [],

      supersededBy:
        input.supersededBy
        ?? [],
    };

  assertTransitionRecord(
    normalized,
  );
}


/**
 * Validate transition subject.
 */
function validateSubject(
  value:
    unknown,
): asserts value is LineageSubject {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw transitionRecordError(
      "INVALID_TRANSITION_SUBJECT",
      "Transition subject must be an ordinary object.",
      "transition.subject",
    );
  }

  validateRequiredString(
    value.id,
    "transition.subject.id",
  );

  if (
    value.type !== undefined
    && !isSaiRecordType(
      value.type,
    )
  ) {
    throw transitionRecordError(
      "INVALID_TRANSITION_SUBJECT_TYPE",
      "Transition subject has an unsupported record type.",
      "transition.subject.type",
    );
  }

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "transition.subject.reference",
    );
  }
}


/**
 * Validate transition endpoints.
 */
function validateEndpoints(
  value:
    unknown,
): asserts value is readonly TransitionEndpoint[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw transitionRecordError(
      "EMPTY_TRANSITION_ENDPOINTS",
      "Transition record requires at least one endpoint.",
      "transition.endpoints",
    );
  }

  const endpointKeys:
    string[] = [];

  for (
    const endpoint
    of value
  ) {
    if (
      !isOrdinaryRecord(
        endpoint,
      )
    ) {
      throw transitionRecordError(
        "INVALID_TRANSITION_ENDPOINT",
        "Transition endpoint must be an ordinary object.",
        "transition.endpoints",
      );
    }

    if (
      !isTransitionEndpointRole(
        endpoint.role,
      )
    ) {
      throw transitionRecordError(
        "INVALID_TRANSITION_ENDPOINT_ROLE",
        "Transition endpoint has an unsupported role.",
        "transition.endpoints.role",
      );
    }

    assertLineageReference(
      endpoint.reference,
    );

    const reference =
      endpoint.reference as
        LineageReference;

    endpointKeys.push(
      [
        endpoint.role,
        reference.kind,
        reference.id,
        reference.relation,
      ].join(
        "::",
      ),
    );
  }

  assertUniqueStrings(
    endpointKeys,
    "transition.endpoints",
  );
}


/**
 * Validate transition changes.
 */
function validateChanges(
  value:
    unknown,
): asserts value is readonly TransitionChange[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw transitionRecordError(
      "INVALID_TRANSITION_CHANGES",
      "Transition changes must be an array.",
      "transition.changes",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const change
    of value
  ) {
    if (
      !isOrdinaryRecord(
        change,
      )
    ) {
      throw transitionRecordError(
        "INVALID_TRANSITION_CHANGE",
        "Transition change must be an ordinary object.",
        "transition.changes",
      );
    }

    validateRequiredString(
      change.id,
      "transition.changes.id",
    );

    if (
      !isTransitionChangeKind(
        change.kind,
      )
    ) {
      throw transitionRecordError(
        "INVALID_TRANSITION_CHANGE_KIND",
        "Transition change has an unsupported kind.",
        "transition.changes.kind",
      );
    }

    validateRequiredString(
      change.path,
      "transition.changes.path",
    );

    if (
      change.before !== undefined
    ) {
      validateScalarValue(
        change.before,
        "transition.changes.before",
      );
    }

    if (
      change.after !== undefined
    ) {
      validateScalarValue(
        change.after,
        "transition.changes.after",
      );
    }

    validateStringCollection(
      change.evidenceIds,
      "transition.changes.evidenceIds",
    );

    validateStringCollection(
      change.unknowns,
      "transition.changes.unknowns",
    );

    validateStringCollection(
      change.conflicts,
      "transition.changes.conflicts",
    );

    validateChangeSemantics(
      change as unknown as
        TransitionChange,
    );

    identifiers.push(
      change.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "transition.changes",
  );
}


/**
 * Validate change-kind semantics.
 */
function validateChangeSemantics(
  change:
    TransitionChange,
): void {
  switch (
    change.kind
  ) {
    case "added":
      if (
        change.before !== undefined
        || change.after === undefined
      ) {
        throw transitionRecordError(
          "INVALID_ADDED_CHANGE",
          "An added change requires after and cannot declare before.",
          "transition.changes",
          [
            change.id,
          ],
        );
      }

      break;

    case "removed":
      if (
        change.before === undefined
        || change.after !== undefined
      ) {
        throw transitionRecordError(
          "INVALID_REMOVED_CHANGE",
          "A removed change requires before and cannot declare after.",
          "transition.changes",
          [
            change.id,
          ],
        );
      }

      break;

    case "replaced":
    case "updated":
      if (
        change.before === undefined
        || change.after === undefined
      ) {
        throw transitionRecordError(
          "INCOMPLETE_TRANSITION_CHANGE",
          "A replaced or updated change requires both before and after.",
          "transition.changes",
          [
            change.id,
          ],
        );
      }

      break;

    case "unknown":
      if (
        change.unknowns.length === 0
      ) {
        throw transitionRecordError(
          "UNKNOWN_CHANGE_WITHOUT_UNKNOWN",
          "An unknown transition change must retain an explicit unknown.",
          "transition.changes.unknowns",
          [
            change.id,
          ],
        );
      }

      break;

    case "preserved":
    case "selected":
    case "rejected":
    case "reconciled":
    case "branched":
    case "merged":
    case "superseded":
      break;
  }
}


/**
 * Validate transition operation attribution.
 */
function validateOperation(
  value:
    unknown,
): asserts value is TransitionOperation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw transitionRecordError(
      "INVALID_TRANSITION_OPERATION",
      "Transition operation must be an ordinary object.",
      "transition.operation",
    );
  }

  validateRequiredString(
    value.id,
    "transition.operation.id",
  );

  if (
    value.operator !== undefined
    && !isSaiOperatorName(
      value.operator,
    )
  ) {
    throw transitionRecordError(
      "INVALID_TRANSITION_OPERATOR",
      "Transition operation has an unsupported operator.",
      "transition.operation.operator",
    );
  }

  if (
    value.requestId !== undefined
  ) {
    validateRequiredString(
      value.requestId,
      "transition.operation.requestId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "transition.operation.contextId",
    );
  }
}


/**
 * Validate branch movement.
 */
function validateBranchMovement(
  value:
    unknown,
): asserts value is TransitionBranchMovement {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw transitionRecordError(
      "INVALID_TRANSITION_BRANCH_MOVEMENT",
      "Transition branch movement must be an ordinary object.",
      "transition.branches",
    );
  }

  validateStringCollection(
    value.sourceBranchIds,
    "transition.branches.sourceBranchIds",
  );

  if (
    value.targetBranchId
    !== undefined
  ) {
    validateRequiredString(
      value.targetBranchId,
      "transition.branches.targetBranchId",
    );
  }

  validateStringCollection(
    value.preservedBranchIds,
    "transition.branches.preservedBranchIds",
  );

  if (
    value.targetBranchId
    !== undefined
    && (
      value.preservedBranchIds as
        readonly string[]
    ).includes(
      value.targetBranchId,
    )
  ) {
    throw transitionRecordError(
      "TARGET_BRANCH_PRESERVED_AS_ALTERNATIVE",
      "The target branch cannot also be preserved as an alternative branch.",
      "transition.branches.preservedBranchIds",
      [
        value.targetBranchId,
      ],
    );
  }
}


/**
 * Validate observer/context attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is LineageAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw transitionRecordError(
      "INVALID_TRANSITION_ATTRIBUTION",
      "Transition attribution must be an ordinary object.",
      "transition.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "transition.attribution.observerContextId",
  );

  if (
    value.operationId !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "transition.attribution.operationId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "transition.attribution.contextId",
    );
  }
}


/**
 * Validate integrity metadata.
 */
function validateIntegrity(
  value:
    unknown,

  path:
    string,
): asserts value is LineageIntegrity {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw transitionRecordError(
      "INVALID_TRANSITION_INTEGRITY",
      "Transition integrity metadata must be an ordinary object.",
      path,
    );
  }

  if (
    !isLineageIntegrityAlgorithm(
      value.algorithm,
    )
  ) {
    throw transitionRecordError(
      "INVALID_TRANSITION_INTEGRITY_ALGORITHM",
      "Transition integrity metadata has an unsupported algorithm.",
      `${path}.algorithm`,
    );
  }

  validateRequiredString(
    value.digest,
    `${path}.digest`,
  );

  const expectedLength =
    value.algorithm === "sha256"
      ? 64
      : value.algorithm === "sha384"
        ? 96
        : 128;

  if (
    !new RegExp(
      `^[A-Fa-f0-9]{${expectedLength}}$`,
    ).test(
      value.digest as string,
    )
  ) {
    throw transitionRecordError(
      "INVALID_TRANSITION_INTEGRITY_DIGEST",
      "Transition integrity digest does not match the declared algorithm.",
      `${path}.digest`,
    );
  }
}


/**
 * Validate cross-field transition semantics.
 */
function validateTransitionSemantics(
  transition:
    TransitionRecord,
): void {
  if (
    transition.subject.id
    === transition.id
  ) {
    throw transitionRecordError(
      "TRANSITION_SUBJECT_ID_COLLISION",
      "Transition record and subject must have distinct identifiers.",
      "transition.subject.id",
      [
        transition.id,
      ],
    );
  }

  if (
    transition.endpoints.some(
      endpoint =>
        endpoint.reference.kind
        === "transition"
        && endpoint.reference.id
        === transition.id,
    )
  ) {
    throw transitionRecordError(
      "SELF_REFERENTIAL_TRANSITION",
      "A transition record cannot reference itself as an endpoint.",
      "transition.endpoints",
      [
        transition.id,
      ],
    );
  }

  if (
    transition.supersedes.includes(
      transition.id,
    )
    || transition.supersededBy
      .includes(
        transition.id,
      )
  ) {
    throw transitionRecordError(
      "SELF_SUPERSESSION",
      "A transition record cannot supersede itself.",
      "transition",
      [
        transition.id,
      ],
    );
  }

  assertNoOverlap(
    transition.supersedes,
    transition.supersededBy,
    "A transition record cannot both supersede and be superseded by the same transition record.",
    "transition",
  );

  if (
    transition.status === "superseded"
    && transition.supersededBy
      .length === 0
  ) {
    throw transitionRecordError(
      "SUPERSEDED_TRANSITION_WITHOUT_SUCCESSOR",
      "A superseded transition record must identify a successor.",
      "transition.supersededBy",
    );
  }

  if (
    transition.status !== "superseded"
    && transition.supersededBy
      .length > 0
  ) {
    throw transitionRecordError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only a superseded transition record may identify a successor.",
      "transition.status",
    );
  }

  if (
    transition.status === "applied"
  ) {
    if (
      transition.appliedAt
      === undefined
    ) {
      throw transitionRecordError(
        "APPLIED_TRANSITION_WITHOUT_TIMESTAMP",
        "An applied transition record requires an application timestamp.",
        "transition.appliedAt",
      );
    }

    if (
      transition.decidedAt
      !== undefined
      || transition.dispositionReason
      !== undefined
    ) {
      throw transitionRecordError(
        "APPLIED_TRANSITION_WITH_DISPOSITION",
        "An applied transition cannot carry an unapplied disposition.",
        "transition",
      );
    }

    if (
      !transition.endpoints.some(
        endpoint =>
          endpoint.role === "target",
      )
    ) {
      throw transitionRecordError(
        "APPLIED_TRANSITION_WITHOUT_TARGET",
        "An applied transition requires at least one target endpoint.",
        "transition.endpoints",
      );
    }
  } else if (
    transition.appliedAt !== undefined
  ) {
    throw transitionRecordError(
      "UNAPPLIED_TRANSITION_WITH_APPLICATION_TIME",
      "Only an applied transition may carry an application timestamp.",
      "transition.appliedAt",
    );
  }

  const dispositionStatus =
    transition.status === "rejected"
    || transition.status === "deferred"
    || transition.status === "canceled";

  if (
    dispositionStatus
    && (
      transition.decidedAt
      === undefined
      || transition.dispositionReason
      === undefined
    )
  ) {
    throw transitionRecordError(
      "UNAPPLIED_TRANSITION_WITHOUT_DISPOSITION",
      "Rejected, deferred, and canceled transitions require a reason and decision timestamp.",
      "transition",
    );
  }

  if (
    !dispositionStatus
    && (
      transition.decidedAt
      !== undefined
      || transition.dispositionReason
      !== undefined
    )
  ) {
    throw transitionRecordError(
      "TRANSITION_WITH_UNEXPECTED_DISPOSITION",
      "Only rejected, deferred, and canceled transitions may carry an unapplied disposition.",
      "transition",
    );
  }

  if (
    transition.appliedAt
    !== undefined
    && Date.parse(
      transition.appliedAt,
    )
    < Date.parse(
      transition.declaredAt,
    )
  ) {
    throw transitionRecordError(
      "TRANSITION_APPLIED_BEFORE_DECLARATION",
      "Transition application cannot precede declaration.",
      "transition.appliedAt",
    );
  }

  if (
    transition.decidedAt
    !== undefined
    && Date.parse(
      transition.decidedAt,
    )
    < Date.parse(
      transition.declaredAt,
    )
  ) {
    throw transitionRecordError(
      "TRANSITION_DECIDED_BEFORE_DECLARATION",
      "Transition disposition cannot precede declaration.",
      "transition.decidedAt",
    );
  }

  if (
    transition.operation
      ?.id !== undefined
    && transition.attribution
      .operationId !== undefined
    && transition.operation.id
      !== transition.attribution
        .operationId
  ) {
    throw transitionRecordError(
      "TRANSITION_OPERATION_ATTRIBUTION_MISMATCH",
      "Transition operation identity conflicts with attribution.",
      "transition.attribution.operationId",
    );
  }

  if (
    transition.operation
      ?.contextId !== undefined
    && transition.attribution
      .contextId !== undefined
    && transition.operation.contextId
      !== transition.attribution
        .contextId
  ) {
    throw transitionRecordError(
      "TRANSITION_CONTEXT_ATTRIBUTION_MISMATCH",
      "Transition operation context conflicts with attribution.",
      "transition.attribution.contextId",
    );
  }

  validateKindSemantics(
    transition,
  );
}


/**
 * Enforce kind-specific minimum structure.
 */
function validateKindSemantics(
  transition:
    TransitionRecord,
): void {
  const sources =
    transition.endpoints.filter(
      endpoint =>
        endpoint.role === "source",
    );

  const targets =
    transition.endpoints.filter(
      endpoint =>
        endpoint.role === "target",
    );

  switch (
    transition.kind
  ) {
    case "creation":
      if (
        sources.length > 0
        || targets.length === 0
      ) {
        throw transitionRecordError(
          "INVALID_CREATION_TRANSITION",
          "Creation requires a target and cannot declare a source endpoint.",
          "transition.endpoints",
        );
      }

      break;

    case "branch":
      if (
        sources.length === 0
        || targets.length === 0
        || transition.branches
          .targetBranchId
        === undefined
      ) {
        throw transitionRecordError(
          "INVALID_BRANCH_TRANSITION",
          "Branch transition requires source and target endpoints plus a target branch.",
          "transition",
        );
      }

      break;

    case "merge":
      if (
        sources.length < 2
        || targets.length === 0
      ) {
        throw transitionRecordError(
          "INVALID_MERGE_TRANSITION",
          "Merge transition requires at least two source endpoints and one target endpoint.",
          "transition.endpoints",
        );
      }

      break;

    case "retirement":
      if (
        sources.length === 0
        || targets.length > 0
      ) {
        throw transitionRecordError(
          "INVALID_RETIREMENT_TRANSITION",
          "Retirement requires a source and cannot declare a target endpoint.",
          "transition.endpoints",
        );
      }

      break;

    case "supersession":
      if (
        sources.length === 0
        || targets.length === 0
      ) {
        throw transitionRecordError(
          "INVALID_SUPERSESSION_TRANSITION",
          "Supersession requires source and target endpoints.",
          "transition.endpoints",
        );
      }

      break;

    case "derivation":
    case "observation":
    case "evaluation":
    case "correction":
    case "selection":
    case "rejection":
    case "reconciliation":
    case "resolution":
    case "stabilization":
    case "recall":
    case "regime-change":
      if (
        sources.length === 0
        || targets.length === 0
      ) {
        throw transitionRecordError(
          "INCOMPLETE_LINEAGE_TRANSITION",
          "This transition kind requires at least one source and one target endpoint.",
          "transition.endpoints",
        );
      }

      break;
  }
}


/**
 * Complete a rejected, deferred, or canceled transition.
 */
function completeUnappliedTransition(
  transition:
    TransitionRecord,

  status:
    "rejected"
    | "deferred"
    | "canceled",

  reason:
    string,

  decidedAt:
    string,
): TransitionRecord {
  assertTransitionRecord(
    transition,
  );

  validateRequiredString(
    reason,
    "transition.dispositionReason",
  );

  validateTimestamp(
    decidedAt,
    "transition.decidedAt",
  );

  if (
    transition.status !== "declared"
    && transition.status !== "deferred"
  ) {
    throw transitionRecordError(
      "TRANSITION_NOT_COMPLETABLE",
      "Only a declared or deferred transition may receive an unapplied disposition.",
      "transition.status",
      [
        transition.id,
      ],
    );
  }

  const {
    appliedAt: _appliedAt,
    ...baseInput
  } = copyTransitionInput(transition);

  return createTransitionRecord({
    ...baseInput,

    status,

    decidedAt,

    dispositionReason:
      reason,
  });
}


/**
 * Copy a canonical transition into factory-input form.
 */
function copyTransitionInput(
  transition:
    TransitionRecord,
): CreateTransitionRecordInput {
  return {
    id:
      transition.id,

    status:
      transition.status,

    kind:
      transition.kind,

    subject:
      transition.subject,

    endpoints:
      transition.endpoints,

    changes:
      transition.changes,

    ...(transition.operation
      !== undefined
      ? {
          operation:
            transition.operation,
        }
      : {}),

    branches:
      transition.branches,

    evidenceIds:
      transition.evidenceIds,

    conflicts:
      transition.conflicts,

    unknowns:
      transition.unknowns,

    conditions:
      transition.conditions,

    labels:
      transition.labels,

    attribution:
      transition.attribution,

    ...(transition.integrity
      !== undefined
      ? {
          integrity:
            transition.integrity,
        }
      : {}),

    declaredAt:
      transition.declaredAt,

    ...(transition.appliedAt
      !== undefined
      ? {
          appliedAt:
            transition.appliedAt,
        }
      : {}),

    ...(transition.decidedAt
      !== undefined
      ? {
          decidedAt:
            transition.decidedAt,
        }
      : {}),

    ...(transition.dispositionReason
      !== undefined
      ? {
          dispositionReason:
            transition.dispositionReason,
        }
      : {}),

    supersedes:
      transition.supersedes,

    supersededBy:
      transition.supersededBy,
  };
}


/**
 * Freeze one transition change.
 */
function freezeTransitionChange(
  value:
    CreateTransitionChangeInput,
): TransitionChange {
  return Object.freeze({
    id:
      value.id,

    kind:
      value.kind,

    path:
      value.path,

    ...(value.before !== undefined
      ? {
          before:
            value.before,
        }
      : {}),

    ...(value.after !== undefined
      ? {
          after:
            value.after,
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
  });
}


/**
 * Freeze operation attribution.
 */
function freezeOperation(
  value:
    TransitionOperation,
): TransitionOperation {
  return Object.freeze({
    id:
      value.id,

    ...(value.operator
      !== undefined
      ? {
          operator:
            value.operator,
        }
      : {}),

    ...(value.requestId
      !== undefined
      ? {
          requestId:
            value.requestId,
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
 * Freeze observer/context attribution.
 */
function freezeAttribution(
  value:
    LineageAttribution,
): LineageAttribution {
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
 * Freeze integrity metadata.
 */
function freezeIntegrity(
  value:
    LineageIntegrity,
): LineageIntegrity {
  return Object.freeze({
    algorithm:
      value.algorithm,

    digest:
      value.digest.toLowerCase(),
  });
}


/**
 * Transition-record error vocabulary.
 *
 * These failures represent malformed transition history.
 *
 * They do not mean:
 *
 *   - the transition was unauthorized;
 *   - the source caused the target;
 *   - the target is correct;
 *   - a branch should be selected;
 *   - a rejected transition was malformed;
 *   - a superseded structure was deleted.
 */
export type TransitionRecordErrorCode =
  | "INVALID_TRANSITION_RECORD_INPUT"
  | "INVALID_TRANSITION_RECORD"
  | "INVALID_TRANSITION_RECORD_TYPE"
  | "INVALID_TRANSITION_RECORD_STATUS"
  | "INVALID_LINEAGE_TRANSITION_KIND"
  | "INVALID_TRANSITION_SUBJECT"
  | "INVALID_TRANSITION_SUBJECT_TYPE"
  | "EMPTY_TRANSITION_ENDPOINTS"
  | "INVALID_TRANSITION_ENDPOINT"
  | "INVALID_TRANSITION_ENDPOINT_ROLE"
  | "INVALID_TRANSITION_CHANGES"
  | "INVALID_TRANSITION_CHANGE"
  | "INVALID_TRANSITION_CHANGE_KIND"
  | "INVALID_ADDED_CHANGE"
  | "INVALID_REMOVED_CHANGE"
  | "INCOMPLETE_TRANSITION_CHANGE"
  | "UNKNOWN_CHANGE_WITHOUT_UNKNOWN"
  | "INVALID_TRANSITION_OPERATION"
  | "INVALID_TRANSITION_OPERATOR"
  | "INVALID_TRANSITION_BRANCH_MOVEMENT"
  | "TARGET_BRANCH_PRESERVED_AS_ALTERNATIVE"
  | "INVALID_TRANSITION_ATTRIBUTION"
  | "INVALID_TRANSITION_INTEGRITY"
  | "INVALID_TRANSITION_INTEGRITY_ALGORITHM"
  | "INVALID_TRANSITION_INTEGRITY_DIGEST"
  | "TRANSITION_SUBJECT_ID_COLLISION"
  | "SELF_REFERENTIAL_TRANSITION"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_TRANSITION_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "APPLIED_TRANSITION_WITHOUT_TIMESTAMP"
  | "APPLIED_TRANSITION_WITH_DISPOSITION"
  | "APPLIED_TRANSITION_WITHOUT_TARGET"
  | "UNAPPLIED_TRANSITION_WITH_APPLICATION_TIME"
  | "UNAPPLIED_TRANSITION_WITHOUT_DISPOSITION"
  | "TRANSITION_WITH_UNEXPECTED_DISPOSITION"
  | "TRANSITION_APPLIED_BEFORE_DECLARATION"
  | "TRANSITION_DECIDED_BEFORE_DECLARATION"
  | "TRANSITION_OPERATION_ATTRIBUTION_MISMATCH"
  | "TRANSITION_CONTEXT_ATTRIBUTION_MISMATCH"
  | "INVALID_CREATION_TRANSITION"
  | "INVALID_BRANCH_TRANSITION"
  | "INVALID_MERGE_TRANSITION"
  | "INVALID_RETIREMENT_TRANSITION"
  | "INVALID_SUPERSESSION_TRANSITION"
  | "INCOMPLETE_LINEAGE_TRANSITION"
  | "TRANSITION_NOT_APPLICABLE"
  | "TRANSITION_NOT_COMPLETABLE"
  | "INVALID_TRANSITION_SCALAR"
  | "INVALID_TRANSITION_TIMESTAMP"
  | "INVALID_TRANSITION_VALUE"
  | "DUPLICATE_TRANSITION_VALUE"
  | "OVERLAPPING_TRANSITION_VALUES";


export interface TransitionRecordErrorOptions {
  readonly code:
    TransitionRecordErrorCode;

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
 * Canonical transition-record structural failure.
 */
export class TransitionRecordError
  extends Error {

  readonly code:
    TransitionRecordErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      TransitionRecordErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "TransitionRecordError";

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
 * Construct a bounded transition-record error.
 */
function transitionRecordError(
  code:
    TransitionRecordErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): TransitionRecordError {
  return new TransitionRecordError({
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
 * Validate one bounded scalar transition value.
 */
function validateScalarValue(
  value:
    unknown,

  path:
    string,
): asserts value is
  string | number | boolean {
  if (
    typeof value !== "string"
    && typeof value !== "number"
    && typeof value !== "boolean"
  ) {
    throw transitionRecordError(
      "INVALID_TRANSITION_SCALAR",
      `${path} must be a string, finite number, or boolean.`,
      path,
    );
  }

  if (
    typeof value === "string"
    && value.trim().length === 0
  ) {
    throw transitionRecordError(
      "INVALID_TRANSITION_SCALAR",
      `${path} cannot be an empty string.`,
      path,
    );
  }

  if (
    typeof value === "number"
    && !Number.isFinite(
      value,
    )
  ) {
    throw transitionRecordError(
      "INVALID_TRANSITION_SCALAR",
      `${path} must be finite.`,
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
): asserts value is readonly string[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw transitionRecordError(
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
    throw transitionRecordError(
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
    throw transitionRecordError(
      "INVALID_TRANSITION_TIMESTAMP",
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
    throw transitionRecordError(
      "DUPLICATE_TRANSITION_VALUE",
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
    throw transitionRecordError(
      "OVERLAPPING_TRANSITION_VALUES",
      message,
      path,
      overlap,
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
