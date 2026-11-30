/**
 * NIMMS / SAI
 * Canonical structural branch record.
 *
 * A BranchRecord preserves an explicit alternative structural path.
 *
 * Branches arise when SAI intentionally retains more than one lawful
 * continuation rather than prematurely collapsing uncertainty,
 * disagreement, alternatives, or unresolved structure into one future.
 *
 * A branch records:
 *
 *   - where divergence occurred;
 *   - which structural records seeded the branch;
 *   - which records currently belong to it;
 *   - the reason the branch was created;
 *   - its epistemic posture;
 *   - whether it remains active, preserved, resolved, merged,
 *     superseded, rejected, or historical;
 *   - its relationship to parent, child, sibling, and merged branches;
 *   - the operation and context that created it;
 *   - when it was created and, when applicable, closed.
 *
 * It does NOT determine:
 *
 *   - which branch is true;
 *   - which branch should be selected;
 *   - whether divergence represents contradiction;
 *   - whether a preserved alternative should become active;
 *   - whether a resolved branch should be stabilized;
 *   - whether a branch may be executed;
 *   - whether one branch has greater authority than another;
 *   - whether similarity establishes common lineage.
 *
 * Core invariants:
 *
 *   branch             != contradiction
 *   alternative        != rejection
 *   active             != true
 *   preserved          != selected
 *   selected           != stabilized
 *   merged             != erased
 *   resolved           != deleted
 *   parent branch      != causal proof
 *   sibling branch     != equivalent branch
 *   branch lineage     != correlation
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
export const BRANCH_RECORD_TYPE =
  "branch" as const;


/**
 * Branch lifecycle.
 *
 * `active`
 *     Branch remains an active structural continuation.
 *
 * `preserved`
 *     Branch is retained as an attributable alternative but is not the
 *     active continuation.
 *
 * `resolved`
 *     The branch participated in an explicit resolution.
 *
 * `merged`
 *     The branch was explicitly reconciled into another branch or
 *     resulting structure.
 *
 * `superseded`
 *     A later branch replaced this branch's active role.
 *
 * `rejected`
 *     The branch was explicitly rejected but remains in history.
 *
 * `historical`
 *     Branch remains attributable but is no longer active.
 */
export const BRANCH_STATUSES =
  Object.freeze([
    "active",
    "preserved",
    "resolved",
    "merged",
    "superseded",
    "rejected",
    "historical",
  ] as const);


export type BranchStatus =
  typeof BRANCH_STATUSES[number];


/**
 * Structural reason a branch exists.
 *
 * `alternative`
 *     Multiple lawful candidate continuations were intentionally
 *     retained.
 *
 * `conflict`
 *     Conflicting structural material was separated rather than
 *     prematurely collapsed.
 *
 * `unknown`
 *     Missing information required more than one bounded continuation.
 *
 * `regime-divergence`
 *     Different effective regimes produced distinct continuations.
 *
 * `decision`
 *     A decision intentionally retained multiple futures.
 *
 * `resolution`
 *     RESOLVE produced or retained more than one branch.
 *
 * `counterstate`
 *     An explicit counterstate was preserved as a separate future.
 *
 * `manual`
 *     A human or attributable service explicitly requested branching.
 */
export const BRANCH_REASONS =
  Object.freeze([
    "alternative",
    "conflict",
    "unknown",
    "regime-divergence",
    "decision",
    "resolution",
    "counterstate",
    "manual",
  ] as const);


export type BranchReason =
  typeof BRANCH_REASONS[number];


/**
 * Branch epistemic posture.
 *
 * `observed` is intentionally excluded.
 *
 * A branch is itself a structural continuation rather than a direct
 * observation, even when its members include observed records.
 */
export const BRANCH_EPISTEMIC_STATES =
  Object.freeze([
    "declared",
    "inferred",
    "generated",
    "unknown",
  ] as const);


export type BranchEpistemicStatus =
  Extract<
    SaiEpistemicState,
    | "declared"
    | "inferred"
    | "generated"
    | "unknown"
  >;


/**
 * Structural record carried by a branch.
 *
 * The optional role prevents consumers from having to infer why a
 * record appears on a branch.
 */
export const BRANCH_MEMBER_ROLES =
  Object.freeze([
    "seed",
    "member",
    "candidate",
    "state",
    "decision",
    "evidence",
    "counterstate",
    "result",
  ] as const);


export type BranchMemberRole =
  typeof BRANCH_MEMBER_ROLES[number];


export interface BranchMember {
  readonly id:
    string;

  readonly type:
    SaiRecordType;

  readonly role:
    BranchMemberRole;
}


/**
 * Structural reason supporting the branch.
 *
 * This is attribution, not a truth claim.
 */
export interface BranchBasis {
  readonly recordIds:
    readonly string[];

  readonly conflictIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly alternativeIds:
    readonly string[];
}


/**
 * Partial basis accepted by the factory.
 */
export interface CreateBranchBasisInput {
  readonly recordIds?:
    readonly string[];

  readonly conflictIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly alternativeIds?:
    readonly string[];
}


/**
 * Relationship from the branch to an upstream structural record.
 */
export const BRANCH_PARENT_RELATIONS =
  Object.freeze([
    "branches-from",
    "derived-from",
    "generated-from",
    "resolved-from",
    "references",
  ] as const);


export type BranchParentRelation =
  typeof BRANCH_PARENT_RELATIONS[number];


export interface BranchParent {
  readonly id:
    string;

  readonly relation:
    BranchParentRelation;
}


/**
 * Branch lineage.
 *
 * `recordId`
 *     Canonical lineage record describing the branch.
 *
 * `operationId`
 *     Operation that created the branch.
 *
 * `contextId`
 *     Kernel context governing creation.
 *
 * `parentBranchId`
 *     Immediate branch from which this branch diverged.
 *
 * `rootBranchId`
 *     Earliest branch identity in this branch family.
 *
 * `parents`
 *     Typed upstream structural records.
 *
 * `siblingBranchIds`
 *     Other branches produced from the same divergence boundary.
 *
 * `childBranchIds`
 *     Branches explicitly derived from this branch.
 *
 * `mergedIntoBranchId`
 *     Destination branch when this branch was explicitly merged.
 *
 * `supersedes`
 *     Earlier branches replaced by this branch.
 *
 * `supersededBy`
 *     Later branches replacing this branch.
 */
export interface BranchLineage {
  readonly recordId:
    string;

  readonly operationId:
    string;

  readonly contextId:
    string;

  readonly parentBranchId?:
    string;

  readonly rootBranchId:
    string;

  readonly parents:
    readonly BranchParent[];

  readonly siblingBranchIds:
    readonly string[];

  readonly childBranchIds:
    readonly string[];

  readonly mergedIntoBranchId?:
    string;

  readonly supersedes:
    readonly string[];

  readonly supersededBy:
    readonly string[];
}


/**
 * Canonical immutable branch.
 */
export interface BranchRecord {
  readonly id:
    string;

  readonly type:
    typeof BRANCH_RECORD_TYPE;

  readonly status:
    BranchStatus;

  readonly reason:
    BranchReason;

  readonly epistemicStatus:
    BranchEpistemicStatus;

  readonly objectiveId:
    string;

  /**
   * Complete structural membership currently attributed to the branch.
   */
  readonly members:
    readonly BranchMember[];

  /**
   * Records from which the branch was initially seeded.
   *
   * Every seed must also appear in members with role "seed" or another
   * explicit role.
   */
  readonly seedRecordIds:
    readonly string[];

  readonly basis:
    BranchBasis;

  readonly conflicts:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly labels:
    readonly string[];

  readonly createdAt:
    string;

  readonly closedAt?:
    string;

  readonly lineage:
    BranchLineage;
}


/**
 * Lineage declaration accepted by the factory.
 */
export interface CreateBranchLineageInput {
  readonly recordId:
    string;

  readonly operationId:
    string;

  readonly contextId:
    string;

  readonly parentBranchId?:
    string;

  readonly rootBranchId?:
    string;

  readonly parents?:
    readonly BranchParent[];

  readonly siblingBranchIds?:
    readonly string[];

  readonly childBranchIds?:
    readonly string[];

  readonly mergedIntoBranchId?:
    string;

  readonly supersedes?:
    readonly string[];

  readonly supersededBy?:
    readonly string[];
}


/**
 * Input used to construct a BranchRecord.
 */
export interface CreateBranchRecordInput {
  readonly id:
    string;

  readonly status?:
    BranchStatus;

  readonly reason:
    BranchReason;

  readonly epistemicStatus:
    BranchEpistemicStatus;

  readonly objectiveId:
    string;

  readonly members:
    readonly BranchMember[];

  readonly seedRecordIds:
    readonly string[];

  readonly basis?:
    CreateBranchBasisInput;

  readonly conflicts?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly labels?:
    readonly string[];

  readonly createdAt:
    string;

  readonly closedAt?:
    string;

  readonly lineage:
    CreateBranchLineageInput;
}


/**
 * Create and validate one canonical immutable branch record.
 *
 * The factory validates before copying and freezing. Duplicate members,
 * impossible lineage, and lifecycle inconsistencies are not silently
 * repaired.
 */
export function createBranchRecord(
  input:
    CreateBranchRecordInput,
): BranchRecord {
  validateBranchInput(
    input,
  );

  const members =
    Object.freeze(
      input.members.map(
        member =>
          Object.freeze({
            id:
              member.id,

            type:
              member.type,

            role:
              member.role,
          }),
      ),
    );

  const basis:
    BranchBasis =
    Object.freeze({
      recordIds:
        frozenStrings(
          input.basis
            ?.recordIds
          ?? [],
        ),

      conflictIds:
        frozenStrings(
          input.basis
            ?.conflictIds
          ?? [],
        ),

      unknowns:
        frozenStrings(
          input.basis
            ?.unknowns
          ?? [],
        ),

      alternativeIds:
        frozenStrings(
          input.basis
            ?.alternativeIds
          ?? [],
        ),
    });

  const rootBranchId =
    input.lineage.rootBranchId
    ?? input.lineage.parentBranchId
    ?? input.id;

  const lineage:
    BranchLineage =
    Object.freeze({
      recordId:
        input.lineage.recordId,

      operationId:
        input.lineage.operationId,

      contextId:
        input.lineage.contextId,

      ...(input.lineage
        .parentBranchId
        !== undefined
        ? {
            parentBranchId:
              input.lineage
                .parentBranchId,
          }
        : {}),

      rootBranchId,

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

      siblingBranchIds:
        frozenStrings(
          input.lineage
            .siblingBranchIds
          ?? [],
        ),

      childBranchIds:
        frozenStrings(
          input.lineage
            .childBranchIds
          ?? [],
        ),

      ...(input.lineage
        .mergedIntoBranchId
        !== undefined
        ? {
            mergedIntoBranchId:
              input.lineage
                .mergedIntoBranchId,
          }
        : {}),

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
    });

  const record:
    BranchRecord = {
      id:
        input.id,

      type:
        BRANCH_RECORD_TYPE,

      status:
        input.status
        ?? "active",

      reason:
        input.reason,

      epistemicStatus:
        input.epistemicStatus,

      objectiveId:
        input.objectiveId,

      members,

      seedRecordIds:
        frozenStrings(
          input.seedRecordIds,
        ),

      basis,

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

      labels:
        frozenStrings(
          input.labels
          ?? [],
        ),

      createdAt:
        input.createdAt,

      ...(input.closedAt
        !== undefined
        ? {
            closedAt:
              input.closedAt,
          }
        : {}),

      lineage,
    };

  return deepFreeze(
    record,
  );
}


/**
 * Validate an existing branch record.
 *
 * This protects repository, serialization, recall, and test boundaries
 * where records may not have been created by the factory.
 */
export function assertBranchRecord(
  value:
    unknown,
): asserts value is BranchRecord {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw branchError(
      "INVALID_BRANCH_RECORD",
      "Branch record must be an ordinary object.",
    );
  }

  if (
    value.type
    !== BRANCH_RECORD_TYPE
  ) {
    throw branchError(
      "INVALID_BRANCH_TYPE",
      "Branch record has an invalid type discriminator.",
      "branch.type",
    );
  }

  validateRequiredString(
    value.id,
    "branch.id",
  );

  if (
    !isBranchStatus(
      value.status,
    )
  ) {
    throw branchError(
      "INVALID_BRANCH_STATUS",
      "Branch record has an unsupported lifecycle status.",
      "branch.status",
    );
  }

  if (
    !isBranchReason(
      value.reason,
    )
  ) {
    throw branchError(
      "INVALID_BRANCH_REASON",
      "Branch record has an unsupported creation reason.",
      "branch.reason",
    );
  }

  if (
    !isBranchEpistemicStatus(
      value.epistemicStatus,
    )
  ) {
    throw branchError(
      "INVALID_BRANCH_EPISTEMIC_STATUS",
      "Branch record has an unsupported epistemic status.",
      "branch.epistemicStatus",
    );
  }

  validateRequiredString(
    value.objectiveId,
    "branch.objectiveId",
  );

  validateMembers(
    value.members,
  );

  validateStringCollection(
    value.seedRecordIds,
    "branch.seedRecordIds",
  );

  validateBasis(
    value.basis,
  );

  validateStringCollection(
    value.conflicts,
    "branch.conflicts",
  );

  validateStringCollection(
    value.unknowns,
    "branch.unknowns",
  );

  validateStringCollection(
    value.labels,
    "branch.labels",
  );

  validateTimestamp(
    value.createdAt,
    "branch.createdAt",
  );

  if (
    value.closedAt
    !== undefined
  ) {
    validateTimestamp(
      value.closedAt,
      "branch.closedAt",
    );
  }

  validateLineage(
    value.lineage,
    value.id as string,
  );

  validateBranchSemantics(
    value as unknown as
      BranchRecord,
  );
}


/**
 * Non-throwing branch-record guard.
 */
export function isBranchRecord(
  value:
    unknown,
): value is BranchRecord {
  try {
    assertBranchRecord(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Branch lifecycle guard.
 */
export function isBranchStatus(
  value:
    unknown,
): value is BranchStatus {
  return includesString(
    BRANCH_STATUSES,
    value,
  );
}


/**
 * Branch-reason guard.
 */
export function isBranchReason(
  value:
    unknown,
): value is BranchReason {
  return includesString(
    BRANCH_REASONS,
    value,
  );
}


/**
 * Branch epistemic-state guard.
 */
export function isBranchEpistemicStatus(
  value:
    unknown,
): value is BranchEpistemicStatus {
  return (
    isSaiEpistemicState(
      value,
    )
    && (
      BRANCH_EPISTEMIC_STATES as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Branch-member-role guard.
 */
export function isBranchMemberRole(
  value:
    unknown,
): value is BranchMemberRole {
  return includesString(
    BRANCH_MEMBER_ROLES,
    value,
  );
}


/**
 * Branch-parent-relation guard.
 */
export function isBranchParentRelation(
  value:
    unknown,
): value is BranchParentRelation {
  return includesString(
    BRANCH_PARENT_RELATIONS,
    value,
  );
}


/**
 * Validate factory input.
 */
function validateBranchInput(
  input:
    CreateBranchRecordInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw branchError(
      "INVALID_BRANCH_INPUT",
      "Branch input must be an ordinary object.",
    );
  }

  const normalized:
    BranchRecord = {
      id:
        input.id,

      type:
        BRANCH_RECORD_TYPE,

      status:
        input.status
        ?? "active",

      reason:
        input.reason,

      epistemicStatus:
        input.epistemicStatus,

      objectiveId:
        input.objectiveId,

      members:
        input.members,

      seedRecordIds:
        input.seedRecordIds,

      basis: {
        recordIds:
          input.basis
            ?.recordIds
          ?? [],

        conflictIds:
          input.basis
            ?.conflictIds
          ?? [],

        unknowns:
          input.basis
            ?.unknowns
          ?? [],

        alternativeIds:
          input.basis
            ?.alternativeIds
          ?? [],
      },

      conflicts:
        input.conflicts
        ?? [],

      unknowns:
        input.unknowns
        ?? [],

      labels:
        input.labels
        ?? [],

      createdAt:
        input.createdAt,

      ...(input.closedAt
        !== undefined
        ? {
            closedAt:
              input.closedAt,
          }
        : {}),

      lineage: {
        recordId:
          input.lineage.recordId,

        operationId:
          input.lineage.operationId,

        contextId:
          input.lineage.contextId,

        ...(input.lineage
          .parentBranchId
          !== undefined
          ? {
              parentBranchId:
                input.lineage
                  .parentBranchId,
            }
          : {}),

        rootBranchId:
          input.lineage.rootBranchId
          ?? input.lineage
            .parentBranchId
          ?? input.id,

        parents:
          input.lineage.parents
          ?? [],

        siblingBranchIds:
          input.lineage
            .siblingBranchIds
          ?? [],

        childBranchIds:
          input.lineage
            .childBranchIds
          ?? [],

        ...(input.lineage
          .mergedIntoBranchId
          !== undefined
          ? {
              mergedIntoBranchId:
                input.lineage
                  .mergedIntoBranchId,
            }
          : {}),

        supersedes:
          input.lineage.supersedes
          ?? [],

        supersededBy:
          input.lineage.supersededBy
          ?? [],
      },
    };

  assertBranchRecord(
    normalized,
  );
}


/**
 * Validate branch members.
 */
function validateMembers(
  value:
    unknown,
): asserts value is readonly BranchMember[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw branchError(
      "EMPTY_BRANCH",
      "A branch requires at least one structural member.",
      "branch.members",
    );
  }

  const memberIds:
    string[] = [];

  for (
    const member
    of value
  ) {
    if (
      !isOrdinaryRecord(
        member,
      )
    ) {
      throw branchError(
        "INVALID_BRANCH_MEMBER",
        "Branch member must be an ordinary object.",
        "branch.members",
      );
    }

    validateRequiredString(
      member.id,
      "branch.members.id",
    );

    if (
      !isSaiRecordType(
        member.type,
      )
    ) {
      throw branchError(
        "INVALID_BRANCH_MEMBER_TYPE",
        "Branch member has an unsupported record type.",
        "branch.members.type",
      );
    }

    if (
      !isBranchMemberRole(
        member.role,
      )
    ) {
      throw branchError(
        "INVALID_BRANCH_MEMBER_ROLE",
        "Branch member has an unsupported role.",
        "branch.members.role",
      );
    }

    memberIds.push(
      member.id,
    );
  }

  assertUniqueStrings(
    memberIds,
    "branch.members",
  );
}


/**
 * Validate the structural basis retained by the branch.
 */
function validateBasis(
  value:
    unknown,
): asserts value is BranchBasis {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw branchError(
      "INVALID_BRANCH_BASIS",
      "Branch basis must be an ordinary object.",
      "branch.basis",
    );
  }

  validateStringCollection(
    value.recordIds,
    "branch.basis.recordIds",
  );

  validateStringCollection(
    value.conflictIds,
    "branch.basis.conflictIds",
  );

  validateStringCollection(
    value.unknowns,
    "branch.basis.unknowns",
  );

  validateStringCollection(
    value.alternativeIds,
    "branch.basis.alternativeIds",
  );
}


/**
 * Validate branch lineage.
 */
function validateLineage(
  value:
    unknown,

  branchId:
    string,
): asserts value is BranchLineage {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw branchError(
      "INVALID_BRANCH_LINEAGE",
      "Branch lineage must be an ordinary object.",
      "branch.lineage",
    );
  }

  validateRequiredString(
    value.recordId,
    "branch.lineage.recordId",
  );

  validateRequiredString(
    value.operationId,
    "branch.lineage.operationId",
  );

  validateRequiredString(
    value.contextId,
    "branch.lineage.contextId",
  );

  if (
    value.parentBranchId
    !== undefined
  ) {
    validateRequiredString(
      value.parentBranchId,
      "branch.lineage.parentBranchId",
    );

    if (
      value.parentBranchId
      === branchId
    ) {
      throw branchError(
        "SELF_PARENT_BRANCH",
        "A branch cannot be its own parent branch.",
        "branch.lineage.parentBranchId",
        [
          branchId,
        ],
      );
    }
  }

  validateRequiredString(
    value.rootBranchId,
    "branch.lineage.rootBranchId",
  );

  if (
    !Array.isArray(
      value.parents,
    )
  ) {
    throw branchError(
      "INVALID_BRANCH_PARENTS",
      "Branch lineage parents must be an array.",
      "branch.lineage.parents",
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
      throw branchError(
        "INVALID_BRANCH_PARENT",
        "Branch parent must be an ordinary object.",
        "branch.lineage.parents",
      );
    }

    validateRequiredString(
      parent.id,
      "branch.lineage.parent.id",
    );

    if (
      !isBranchParentRelation(
        parent.relation,
      )
    ) {
      throw branchError(
        "INVALID_BRANCH_PARENT_RELATION",
        "Branch parent has an unsupported relationship.",
        "branch.lineage.parent.relation",
      );
    }

    if (
      parent.id === branchId
    ) {
      throw branchError(
        "SELF_PARENT_BRANCH",
        "A branch cannot be its own structural parent.",
        "branch.lineage.parents",
        [
          branchId,
        ],
      );
    }

    parentIds.push(
      parent.id,
    );
  }

  assertUniqueStrings(
    parentIds,
    "branch.lineage.parents",
  );

  validateStringCollection(
    value.siblingBranchIds,
    "branch.lineage.siblingBranchIds",
  );

  validateStringCollection(
    value.childBranchIds,
    "branch.lineage.childBranchIds",
  );

  if (
    value.mergedIntoBranchId
    !== undefined
  ) {
    validateRequiredString(
      value.mergedIntoBranchId,
      "branch.lineage.mergedIntoBranchId",
    );
  }

  validateStringCollection(
    value.supersedes,
    "branch.lineage.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "branch.lineage.supersededBy",
  );

  const prohibitedSelfReferences = [
    ...(value.siblingBranchIds as
      readonly string[]),
    ...(value.childBranchIds as
      readonly string[]),
    ...(value.supersedes as
      readonly string[]),
    ...(value.supersededBy as
      readonly string[]),
    ...(value.mergedIntoBranchId
      !== undefined
      ? [
          value.mergedIntoBranchId
          as string,
        ]
      : []),
  ];

  if (
    prohibitedSelfReferences
      .includes(
        branchId,
      )
  ) {
    throw branchError(
      "SELF_REFERENTIAL_BRANCH_LINEAGE",
      "A branch cannot be its own sibling, child, merge target, or supersession target.",
      "branch.lineage",
      [
        branchId,
      ],
    );
  }

  assertNoOverlap(
    value.siblingBranchIds as
      readonly string[],

    value.childBranchIds as
      readonly string[],

    "A branch cannot classify another branch as both sibling and child.",

    "branch.lineage",
  );

  assertNoOverlap(
    value.supersedes as
      readonly string[],

    value.supersededBy as
      readonly string[],

    "A branch cannot both supersede and be superseded by the same branch.",

    "branch.lineage",
  );
}


/**
 * Validate cross-field branch semantics.
 */
function validateBranchSemantics(
  value:
    BranchRecord,
): void {
  const memberIds =
    new Set(
      value.members.map(
        member =>
          member.id,
      ),
    );

  for (
    const seedId
    of value.seedRecordIds
  ) {
    if (
      !memberIds.has(
        seedId,
      )
    ) {
      throw branchError(
        "UNKNOWN_BRANCH_SEED",
        `Branch seed "${seedId}" is absent from branch membership.`,
        "branch.seedRecordIds",
        [
          seedId,
        ],
      );
    }
  }

  if (
    value.seedRecordIds.length
    === 0
  ) {
    throw branchError(
      "EMPTY_BRANCH_SEEDS",
      "A branch must retain at least one seed record.",
      "branch.seedRecordIds",
    );
  }

  /*
   * A newly created root branch identifies itself as root.
   * Descendants retain the inherited root identifier.
   */
  if (
    value.lineage
      .parentBranchId
    === undefined
    && value.lineage.rootBranchId
    !== value.id
  ) {
    throw branchError(
      "ROOT_BRANCH_IDENTITY_MISMATCH",
      "A root branch must identify itself as the branch-family root.",
      "branch.lineage.rootBranchId",
      [
        value.lineage
          .rootBranchId,
      ],
    );
  }

  if (
    value.lineage
      .parentBranchId
    !== undefined
    && value.lineage.rootBranchId
    === value.id
  ) {
    throw branchError(
      "DESCENDANT_BRANCH_AS_ROOT",
      "A branch with a parent cannot identify itself as the branch-family root.",
      "branch.lineage.rootBranchId",
      [
        value.id,
      ],
    );
  }

  /*
   * Parent branch identity must have an explicit branches-from lineage
   * edge rather than existing only as metadata.
   */
  if (
    value.lineage
      .parentBranchId
    !== undefined
    && !value.lineage.parents.some(
      parent =>
        parent.id
        === value.lineage
          .parentBranchId
        && parent.relation
        === "branches-from",
    )
  ) {
    throw branchError(
      "PARENT_BRANCH_LINEAGE_MISMATCH",
      "The immediate parent branch must appear as an explicit branches-from parent.",
      "branch.lineage.parents",
      [
        value.lineage
          .parentBranchId,
      ],
    );
  }

  /*
   * Branch reason must remain reflected in its structural basis.
   */
  if (
    value.reason === "conflict"
    && value.basis.conflictIds
      .length === 0
    && value.conflicts.length === 0
  ) {
    throw branchError(
      "CONFLICT_BRANCH_WITHOUT_CONFLICT",
      "A conflict branch must retain at least one attributable conflict.",
      "branch.basis.conflictIds",
    );
  }

  if (
    value.reason === "unknown"
    && value.basis.unknowns
      .length === 0
    && value.unknowns.length === 0
  ) {
    throw branchError(
      "UNKNOWN_BRANCH_WITHOUT_UNKNOWN",
      "An unknown-driven branch must retain at least one explicit unknown.",
      "branch.basis.unknowns",
    );
  }

  if (
    value.reason
    === "alternative"
    && value.basis
      .alternativeIds
      .length === 0
  ) {
    throw branchError(
      "ALTERNATIVE_BRANCH_WITHOUT_ALTERNATIVE",
      "An alternative branch must identify at least one attributable alternative.",
      "branch.basis.alternativeIds",
    );
  }

  /*
   * Active and preserved branches remain open.
   * Terminal/historical lifecycle states must retain closure time.
   */
  if (
    (
      value.status === "active"
      || value.status
      === "preserved"
    )
    && value.closedAt
    !== undefined
  ) {
    throw branchError(
      "OPEN_BRANCH_WITH_CLOSURE",
      "An active or preserved branch cannot carry a closure timestamp.",
      "branch.closedAt",
    );
  }

  if (
    value.status !== "active"
    && value.status
    !== "preserved"
    && value.closedAt
    === undefined
  ) {
    throw branchError(
      "CLOSED_BRANCH_WITHOUT_TIMESTAMP",
      "A terminal or historical branch requires a closure timestamp.",
      "branch.closedAt",
    );
  }

  if (
    value.closedAt !== undefined
    && Date.parse(
      value.closedAt,
    )
    < Date.parse(
      value.createdAt,
    )
  ) {
    throw branchError(
      "BRANCH_CLOSED_BEFORE_CREATION",
      "Branch closure cannot precede branch creation.",
      "branch.closedAt",
    );
  }

  /*
   * Merge semantics are explicit.
   */
  if (
    value.status === "merged"
    && value.lineage
      .mergedIntoBranchId
      === undefined
  ) {
    throw branchError(
      "MERGED_BRANCH_WITHOUT_TARGET",
      "A merged branch must identify its merge target.",
      "branch.lineage.mergedIntoBranchId",
    );
  }

  if (
    value.status !== "merged"
    && value.lineage
      .mergedIntoBranchId
      !== undefined
  ) {
    throw branchError(
      "MERGE_TARGET_WITHOUT_MERGED_STATUS",
      "Only a merged branch may identify a merge target.",
      "branch.status",
    );
  }

  /*
   * Supersession is bidirectionally coherent.
   */
  if (
    value.status === "superseded"
    && value.lineage
      .supersededBy.length
      === 0
  ) {
    throw branchError(
      "SUPERSEDED_BRANCH_WITHOUT_SUCCESSOR",
      "A superseded branch must identify at least one superseding branch.",
      "branch.lineage.supersededBy",
    );
  }

  if (
    value.status !== "superseded"
    && value.lineage
      .supersededBy.length > 0
  ) {
    throw branchError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "A branch with superseding branches must retain superseded status.",
      "branch.status",
    );
  }

  /*
   * The branch cannot preserve itself as an alternative.
   */
  if (
    value.basis.alternativeIds
      .includes(
        value.id,
      )
  ) {
    throw branchError(
      "BRANCH_LISTED_AS_OWN_ALTERNATIVE",
      "A branch cannot identify itself as an alternative.",
      "branch.basis.alternativeIds",
      [
        value.id,
      ],
    );
  }
}


/**
 * Branch-record error vocabulary.
 *
 * These errors represent malformed records or broken construction.
 *
 * They do not represent:
 *
 *   - disagreement between branches;
 *   - an unresolved alternative;
 *   - a rejected branch as such;
 *   - a branch that was not selected;
 *   - an OpenRisk gate;
 *   - authority denial;
 *   - a determination that one branch is false.
 */
export type BranchRecordErrorCode =
  | "INVALID_BRANCH_INPUT"
  | "INVALID_BRANCH_RECORD"
  | "INVALID_BRANCH_TYPE"
  | "INVALID_BRANCH_STATUS"
  | "INVALID_BRANCH_REASON"
  | "INVALID_BRANCH_EPISTEMIC_STATUS"
  | "EMPTY_BRANCH"
  | "INVALID_BRANCH_MEMBER"
  | "INVALID_BRANCH_MEMBER_TYPE"
  | "INVALID_BRANCH_MEMBER_ROLE"
  | "INVALID_BRANCH_BASIS"
  | "INVALID_BRANCH_LINEAGE"
  | "INVALID_BRANCH_PARENTS"
  | "INVALID_BRANCH_PARENT"
  | "INVALID_BRANCH_PARENT_RELATION"
  | "SELF_PARENT_BRANCH"
  | "SELF_REFERENTIAL_BRANCH_LINEAGE"
  | "UNKNOWN_BRANCH_SEED"
  | "EMPTY_BRANCH_SEEDS"
  | "ROOT_BRANCH_IDENTITY_MISMATCH"
  | "DESCENDANT_BRANCH_AS_ROOT"
  | "PARENT_BRANCH_LINEAGE_MISMATCH"
  | "CONFLICT_BRANCH_WITHOUT_CONFLICT"
  | "UNKNOWN_BRANCH_WITHOUT_UNKNOWN"
  | "ALTERNATIVE_BRANCH_WITHOUT_ALTERNATIVE"
  | "OPEN_BRANCH_WITH_CLOSURE"
  | "CLOSED_BRANCH_WITHOUT_TIMESTAMP"
  | "BRANCH_CLOSED_BEFORE_CREATION"
  | "MERGED_BRANCH_WITHOUT_TARGET"
  | "MERGE_TARGET_WITHOUT_MERGED_STATUS"
  | "SUPERSEDED_BRANCH_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "BRANCH_LISTED_AS_OWN_ALTERNATIVE"
  | "DUPLICATE_BRANCH_VALUE"
  | "OVERLAPPING_BRANCH_VALUES"
  | "INVALID_BRANCH_TIMESTAMP"
  | "INVALID_BRANCH_VALUE";


export interface BranchRecordErrorOptions {
  readonly code:
    BranchRecordErrorCode;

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
 * Canonical branch-record failure.
 */
export class BranchRecordError
  extends Error {

  readonly code:
    BranchRecordErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      BranchRecordErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "BranchRecordError";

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
 * Construct a bounded branch-record error.
 */
function branchError(
  code:
    BranchRecordErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): BranchRecordError {
  return new BranchRecordError({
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
    throw branchError(
      "INVALID_BRANCH_VALUE",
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
    || value.trim().length
    === 0
  ) {
    throw branchError(
      "INVALID_BRANCH_VALUE",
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
    throw branchError(
      "INVALID_BRANCH_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


/**
 * Ensure a collection contains unique identifiers.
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
    throw branchError(
      "DUPLICATE_BRANCH_VALUE",
      `${path} contains duplicate values.`,
      path,
      duplicates,
    );
  }
}


/**
 * Ensure two branch collections do not overlap.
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
    throw branchError(
      "OVERLAPPING_BRANCH_VALUES",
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
 * Copy and freeze a validated collection.
 *
 * Validation occurs first, so this helper does not silently repair
 * malformed duplicate input.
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
  values:
    T,

  value:
    unknown,
): value is T[number] {
  return (
    typeof value === "string"
    && (
      values as
        readonly string[]
    ).includes(
      value,
    )
  );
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
 * Freeze ordinary branch-owned values.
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
