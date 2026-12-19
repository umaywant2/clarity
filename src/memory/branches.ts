/**
 * NIMMS / Memory
 * Canonical memory-branch boundary.
 *
 * A MemoryBranch represents an explicit append-only line of development
 * rooted at a MemorySnapshot.
 *
 * It preserves:
 *
 *   - stable branch identity;
 *   - source ledger identity;
 *   - base snapshot identity and sequence;
 *   - branch-local append order;
 *   - origin and local entry lineage;
 *   - explicit branch ancestry;
 *   - evidence and assumptions;
 *   - unknowns and conflicts;
 *   - immutable branch revisions;
 *   - attribution and timestamps.
 *
 * It does NOT:
 *
 *   - mutate the source ledger;
 *   - mutate the base snapshot;
 *   - rewrite branch history;
 *   - infer that one branch is correct;
 *   - infer that a newer branch is preferable;
 *   - merge branches automatically;
 *   - resolve conflicting entries;
 *   - append merged entries to a ledger;
 *   - provide durable storage;
 *   - provide a Git branch;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   branch                 != source ledger
 *   branch                 != Git branch
 *   divergence             != conflict
 *   conflict               != automatic rejection
 *   common base            != equivalent history
 *   newer branch           != better branch
 *   longer branch          != more accurate branch
 *   merge candidate        != merged result
 *   merge planned          != merge executed
 *   branch-local entry     != source-ledger entry
 *   immutable branch       != durable storage
 */

import type {
  AppendMemoryEntryInput,
  MemoryEntry,
  MemoryEntryId,
  MemoryEntryKind,
  MemoryEntryStatus,
  MemoryLedgerId,
  MemoryLineageReference,
  MemoryProvenance,
  MemorySubject,
  MemoryValue,
} from "./ledger";

import {
  isMemoryEntryKind,
  isMemoryEntryStatus,
  isMemoryLineageRelation,
  isMemorySourceKind,
} from "./ledger";

import type {
  MemorySnapshot,
  MemorySnapshotId,
} from "./snapshots";

import {
  assertMemorySnapshot,
} from "./snapshots";

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";


/**
 * Structural discriminator.
 */
export const MEMORY_BRANCH_TYPE =
  "nimms-memory-branch" as const;


/**
 * Stable identities.
 */
export type MemoryBranchId =
  string;


export type MemoryBranchEntryId =
  string;


export type MemoryBranchMergeAssessmentId =
  string;


/**
 * Branch lifecycle.
 */
export const MEMORY_BRANCH_STATUSES =
  Object.freeze([
    "active",
    "closed",
    "merged",
    "abandoned",
    "historical",
  ] as const);


export type MemoryBranchStatus =
  typeof MEMORY_BRANCH_STATUSES[number];


/**
 * Branch-local entry origins.
 */
export const MEMORY_BRANCH_ENTRY_ORIGINS =
  Object.freeze([
    "branch-local",
    "cherry-picked",
    "merge-resolution",
  ] as const);


export type MemoryBranchEntryOrigin =
  typeof MEMORY_BRANCH_ENTRY_ORIGINS[number];


/**
 * Relationship between two branches.
 */
export const MEMORY_BRANCH_RELATIONSHIPS =
  Object.freeze([
    "same",
    "siblings",
    "ancestor",
    "descendant",
    "unrelated",
    "unresolved",
  ] as const);


export type MemoryBranchRelationship =
  typeof MEMORY_BRANCH_RELATIONSHIPS[number];


/**
 * Merge-conflict kinds.
 */
export const MEMORY_BRANCH_CONFLICT_KINDS =
  Object.freeze([
    "same-key-different-value",
    "lifecycle-divergence",
    "lineage-divergence",
    "subject-divergence",
    "duplicate-entry-identity",
    "custom",
  ] as const);


export type MemoryBranchConflictKind =
  typeof MEMORY_BRANCH_CONFLICT_KINDS[number];


/**
 * Merge-assessment outcomes.
 *
 * `compatible`
 *     No structural conflict was detected.
 *
 * `conflicted`
 *     At least one explicit structural conflict was detected.
 *
 * `unresolved`
 *     Available ancestry or entry structure is insufficient.
 *
 * `not-applicable`
 *     The branches cannot be assessed under the supplied policy.
 */
export const MEMORY_BRANCH_MERGE_OUTCOMES =
  Object.freeze([
    "compatible",
    "conflicted",
    "unresolved",
    "not-applicable",
  ] as const);


export type MemoryBranchMergeOutcome =
  typeof MEMORY_BRANCH_MERGE_OUTCOMES[number];


/**
 * Reference to a branch ancestor.
 *
 * The nearest parent appears first.
 */
export interface MemoryBranchAncestor {
  readonly branchId:
    MemoryBranchId;

  readonly revision:
    number;
}


/**
 * One branch-local immutable memory entry.
 *
 * The entry is compatible with the ledger entry grammar but uses a
 * branch-local sequence and identity.
 */
export interface MemoryBranchEntry {
  readonly id:
    MemoryBranchEntryId;

  readonly branchId:
    MemoryBranchId;

  readonly sequence:
    number;

  readonly origin:
    MemoryBranchEntryOrigin;

  readonly sourceEntryId?:
    MemoryEntryId;

  readonly sourceBranchId?:
    MemoryBranchId;

  readonly kind:
    MemoryEntryKind;

  readonly customKind?:
    string;

  readonly status:
    MemoryEntryStatus;

  readonly subject:
    MemorySubject;

  readonly key:
    string;

  readonly value:
    MemoryValue;

  readonly description:
    string;

  readonly provenance:
    MemoryProvenance;

  /**
   * References may target:
   *
   *   - entries visible in the base snapshot; or
   *   - earlier entries in this branch.
   */
  readonly lineage:
    readonly MemoryLineageReference[];

  readonly tags:
    readonly string[];

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly recordedAt:
    string;
}


/**
 * Canonical immutable memory branch.
 */
export interface MemoryBranch {
  readonly id:
    MemoryBranchId;

  readonly type:
    typeof MEMORY_BRANCH_TYPE;

  readonly name:
    string;

  readonly description:
    string;

  readonly status:
    MemoryBranchStatus;

  /**
   * Increases every time a new immutable branch object is produced.
   */
  readonly revision:
    number;

  readonly sourceLedgerId:
    MemoryLedgerId;

  readonly baseSnapshotId:
    MemorySnapshotId;

  readonly baseSequence:
    number;

  readonly parentBranchId?:
    MemoryBranchId;

  readonly parentRevision?:
    number;

  readonly ancestors:
    readonly MemoryBranchAncestor[];

  readonly entries:
    readonly MemoryBranchEntry[];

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

  readonly createdAt:
    string;

  readonly updatedAt:
    string;
}


/**
 * Branch construction.
 */
export interface CreateMemoryBranchOptions {
  readonly name:
    string;

  readonly description:
    string;

  readonly attribution:
    ReasoningAttribution;

  readonly runtime?:
    Partial<
      MemoryBranchRuntime
    >;
}


/**
 * Child-branch construction.
 */
export interface CreateChildMemoryBranchOptions
  extends CreateMemoryBranchOptions {

  /**
   * Number of parent-local entries inherited into the child's base.
   *
   * When omitted, the current parent revision is inherited.
   */
  readonly parentRevision?:
    number;
}


/**
 * Branch append input.
 */
export interface AppendMemoryBranchEntryInput
  extends AppendMemoryEntryInput {

  readonly origin?:
    MemoryBranchEntryOrigin;

  readonly sourceEntryId?:
    MemoryEntryId;

  readonly sourceBranchId?:
    MemoryBranchId;
}


/**
 * Branch status transition.
 */
export interface TransitionMemoryBranchInput {
  readonly status:
    Exclude<
      MemoryBranchStatus,
      "active"
    >;

  readonly reason:
    string;

  readonly evidenceIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];
}


/**
 * Merge-assessment policy.
 */
export interface MemoryBranchMergePolicy {
  readonly requireSameLedger:
    boolean;

  readonly requireSameBaseSnapshot:
    boolean;

  readonly compareOnlyActiveEntries:
    boolean;

  /**
   * When true, two entries having the same subject and key but different
   * portable values are reported as conflicts.
   */
  readonly differingValuesConflict:
    boolean;

  /**
   * When true, lifecycle operations concerning the same entry are
   * compared for divergence.
   */
  readonly lifecycleDivergenceConflicts:
    boolean;
}


/**
 * One explicit merge conflict.
 */
export interface MemoryBranchConflict {
  readonly kind:
    MemoryBranchConflictKind;

  readonly customKind?:
    string;

  readonly leftEntryIds:
    readonly MemoryBranchEntryId[];

  readonly rightEntryIds:
    readonly MemoryBranchEntryId[];

  readonly subjectId?:
    string;

  readonly key?:
    string;

  readonly reason:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Immutable merge assessment.
 *
 * This artifact does not create a merged branch.
 */
export interface MemoryBranchMergeAssessment {
  readonly id:
    MemoryBranchMergeAssessmentId;

  readonly leftBranchId:
    MemoryBranchId;

  readonly leftRevision:
    number;

  readonly rightBranchId:
    MemoryBranchId;

  readonly rightRevision:
    number;

  readonly relationship:
    MemoryBranchRelationship;

  readonly outcome:
    MemoryBranchMergeOutcome;

  readonly commonBaseSnapshotId?:
    MemorySnapshotId;

  readonly commonAncestorBranchId?:
    MemoryBranchId;

  readonly leftOnlyEntryIds:
    readonly MemoryBranchEntryId[];

  readonly rightOnlyEntryIds:
    readonly MemoryBranchEntryId[];

  readonly conflicts:
    readonly MemoryBranchConflict[];

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly attribution:
    ReasoningAttribution;

  readonly assessedAt:
    string;
}


/**
 * Runtime.
 */
export interface MemoryBranchRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Create a root branch from an explicit snapshot.
 */
export function createMemoryBranch(
  snapshot:
    MemorySnapshot,

  options:
    CreateMemoryBranchOptions,
): MemoryBranch {
  assertMemorySnapshot(
    snapshot,
  );

  validateCreateOptions(
    options,
  );

  const runtime =
    createRuntime(
      options.runtime,
    );

  const createdAt =
    runtime.now();

  validateTimestamp(
    createdAt,
    "memoryBranch.createdAt",
  );

  const branch:
    MemoryBranch = {
      id:
        createRuntimeId(
          runtime,
          "memory_branch",
        ),

      type:
        MEMORY_BRANCH_TYPE,

      name:
        options.name,

      description:
        options.description,

      status:
        "active",

      revision:
        0,

      sourceLedgerId:
        snapshot.ledgerId,

      baseSnapshotId:
        snapshot.id,

      baseSequence:
        snapshot.sequence,

      ancestors:
        Object.freeze([]),

      entries:
        Object.freeze([]),

      evidenceIds:
        snapshot.evidenceIds,

      assumptionIds:
        snapshot.assumptionIds,

      unknowns:
        snapshot.unknowns,

      conflicts:
        snapshot.conflicts,

      attribution:
        freezeAttribution(
          options.attribution,
        ),

      createdAt,

      updatedAt:
        createdAt,
    };

  assertMemoryBranch(
    branch,
  );

  return deepFreeze(
    branch,
  );
}


/**
 * Create a child branch.
 *
 * The child retains ancestry and source-ledger identity. Parent-local
 * entries are not copied into the child's local entry collection.
 */
export function createChildMemoryBranch(
  parent:
    MemoryBranch,

  options:
    CreateChildMemoryBranchOptions,
): MemoryBranch {
  assertMemoryBranch(
    parent,
  );

  validateCreateOptions(
    options,
  );

  if (
    parent.status !== "active"
  ) {
    throw branchError(
      "INACTIVE_MEMORY_BRANCH_CANNOT_FORK",
      "Only an active memory branch may create a child branch.",
    );
  }

  const parentRevision =
    options.parentRevision
    ?? parent.revision;

  validateNonNegativeInteger(
    parentRevision,
    "memoryBranch.parentRevision",
  );

  if (
    parentRevision > parent.revision
  ) {
    throw branchError(
      "MEMORY_BRANCH_PARENT_REVISION_OUT_OF_RANGE",
      "Child branch cannot reference a future parent revision.",
    );
  }

  const runtime =
    createRuntime(
      options.runtime,
    );

  const createdAt =
    runtime.now();

  validateTimestamp(
    createdAt,
    "memoryBranch.createdAt",
  );

  const child:
    MemoryBranch = {
      id:
        createRuntimeId(
          runtime,
          "memory_branch",
        ),

      type:
        MEMORY_BRANCH_TYPE,

      name:
        options.name,

      description:
        options.description,

      status:
        "active",

      revision:
        0,

      sourceLedgerId:
        parent.sourceLedgerId,

      baseSnapshotId:
        parent.baseSnapshotId,

      baseSequence:
        parent.baseSequence,

      parentBranchId:
        parent.id,

      parentRevision,

      ancestors:
        Object.freeze([
          {
            branchId:
              parent.id,

            revision:
              parentRevision,
          },

          ...parent.ancestors,
        ]),

      entries:
        Object.freeze([]),

      evidenceIds:
        parent.evidenceIds,

      assumptionIds:
        parent.assumptionIds,

      unknowns:
        parent.unknowns,

      conflicts:
        parent.conflicts,

      attribution:
        freezeAttribution(
          options.attribution,
        ),

      createdAt,

      updatedAt:
        createdAt,
    };

  assertMemoryBranch(
    child,
  );

  return deepFreeze(
    child,
  );
}


/**
 * Append one branch-local entry.
 *
 * The source branch remains unchanged.
 */
export function appendMemoryBranchEntry(
  branch:
    MemoryBranch,

  baseSnapshot:
    MemorySnapshot,

  input:
    AppendMemoryBranchEntryInput,

  runtimeInput?:
    Partial<
      MemoryBranchRuntime
    >,
): MemoryBranch {
  assertMemoryBranch(
    branch,
  );

  assertMemorySnapshot(
    baseSnapshot,
  );

  validateAppendInput(
    input,
  );

  validateBranchSnapshot(
    branch,
    baseSnapshot,
  );

  if (
    branch.status !== "active"
  ) {
    throw branchError(
      "INACTIVE_MEMORY_BRANCH_CANNOT_APPEND",
      "Only an active memory branch may accept new entries.",
    );
  }

  validateLineageTargets(
    branch,
    baseSnapshot,
    input.lineage
    ?? [],
  );

  const runtime =
    createRuntime(
      runtimeInput,
    );

  const entry =
    materializeBranchEntry({
      branch,
      input,
      runtime,
    });

  const result =
    buildBranchRevision({
      branch,

      entries: [
        ...branch.entries,
        entry,
      ],

      updatedAt:
        entry.recordedAt,
    });

  assertMemoryBranch(
    result,
  );

  return result;
}


/**
 * Append one existing ledger entry as an explicit cherry-pick.
 *
 * The original entry identity remains available through sourceEntryId.
 */
export function cherryPickMemoryEntry(
  branch:
    MemoryBranch,

  baseSnapshot:
    MemorySnapshot,

  source:
    MemoryEntry,

  runtimeInput?:
    Partial<
      MemoryBranchRuntime
    >,
): MemoryBranch {
  return appendMemoryBranchEntry(
    branch,
    baseSnapshot,
    {
      kind:
        source.kind,

      ...(source.customKind
        !== undefined
        ? {
            customKind:
              source.customKind,
          }
        : {}),

      origin:
        "cherry-picked",

      sourceEntryId:
        source.id,

      subject:
        source.subject,

      key:
        source.key,

      value:
        source.value,

      description:
        source.description,

      provenance:
        source.provenance,

      lineage:
        source.lineage,

      tags:
        source.tags,

      evidenceIds:
        source.evidenceIds,

      assumptionIds:
        source.assumptionIds,

      unknowns:
        source.unknowns,

      conflicts:
        source.conflicts,
    },
    runtimeInput,
  );
}


/**
 * Transition a branch lifecycle by returning a new immutable revision.
 */
export function transitionMemoryBranch(
  branch:
    MemoryBranch,

  input:
    TransitionMemoryBranchInput,

  runtimeInput?:
    Partial<
      MemoryBranchRuntime
    >,
): MemoryBranch {
  assertMemoryBranch(
    branch,
  );

  validateTransitionInput(
    input,
  );

  if (
    branch.status !== "active"
  ) {
    throw branchError(
      "MEMORY_BRANCH_ALREADY_TERMINAL",
      "Only an active memory branch may transition to a terminal status.",
    );
  }

  const runtime =
    createRuntime(
      runtimeInput,
    );

  const updatedAt =
    runtime.now();

  validateTimestamp(
    updatedAt,
    "memoryBranch.updatedAt",
  );

  const result:
    MemoryBranch = deepFreeze({
      ...branch,

      status:
        input.status,

      revision:
        branch.revision + 1,

      evidenceIds:
        uniqueStrings([
          ...branch.evidenceIds,
          ...(input.evidenceIds
            ?? []),
        ]),

      unknowns:
        uniqueStrings([
          ...branch.unknowns,
          ...(input.unknowns
            ?? []),
        ]),

      conflicts:
        uniqueStrings([
          ...branch.conflicts,
          ...(input.conflicts
            ?? []),
          input.reason,
        ]),

      updatedAt,
    });

  assertMemoryBranch(
    result,
  );

  return result;
}


/**
 * Return one branch-local entry.
 */
export function getMemoryBranchEntry(
  branch:
    MemoryBranch,

  entryId:
    MemoryBranchEntryId,
): MemoryBranchEntry
  | undefined {
  assertMemoryBranch(
    branch,
  );

  validateRequiredString(
    entryId,
    "entryId",
  );

  return branch.entries.find(
    entry =>
      entry.id === entryId,
  );
}


/**
 * Return whether the first branch is an ancestor of the second.
 */
export function isMemoryBranchAncestor(
  possibleAncestor:
    MemoryBranch,

  possibleDescendant:
    MemoryBranch,
): boolean {
  assertMemoryBranch(
    possibleAncestor,
  );

  assertMemoryBranch(
    possibleDescendant,
  );

  return possibleDescendant
    .ancestors
    .some(
      ancestor =>
        ancestor.branchId
        === possibleAncestor.id,
    );
}


/**
 * Describe the structural relation between two branches.
 */
export function getMemoryBranchRelationship(
  left:
    MemoryBranch,

  right:
    MemoryBranch,
): MemoryBranchRelationship {
  assertMemoryBranch(
    left,
  );

  assertMemoryBranch(
    right,
  );

  if (
    left.id === right.id
  ) {
    return "same";
  }

  if (
    isMemoryBranchAncestor(
      left,
      right,
    )
  ) {
    return "ancestor";
  }

  if (
    isMemoryBranchAncestor(
      right,
      left,
    )
  ) {
    return "descendant";
  }

  if (
    left.parentBranchId !== undefined
    && left.parentBranchId
      === right.parentBranchId
  ) {
    return "siblings";
  }

  if (
    left.sourceLedgerId
    !== right.sourceLedgerId
  ) {
    return "unrelated";
  }

  if (
    left.baseSnapshotId
    === right.baseSnapshotId
  ) {
    return "siblings";
  }

  return "unresolved";
}


/**
 * Assess whether two branches can be merged structurally.
 *
 * This function does not create a merged branch.
 */
export function assessMemoryBranchMerge(
  left:
    MemoryBranch,

  right:
    MemoryBranch,

  policy:
    MemoryBranchMergePolicy,

  attribution:
    ReasoningAttribution,

  runtimeInput?:
    Partial<
      MemoryBranchRuntime
    >,
): MemoryBranchMergeAssessment {
  assertMemoryBranch(
    left,
  );

  assertMemoryBranch(
    right,
  );

  validateMergePolicy(
    policy,
  );

  validateAttribution(
    attribution,
  );

  if (
    left.id === right.id
  ) {
    throw branchError(
      "SELF_MEMORY_BRANCH_MERGE",
      "Merge assessment requires distinct branch identities.",
    );
  }

  const runtime =
    createRuntime(
      runtimeInput,
    );

  const assessedAt =
    runtime.now();

  validateTimestamp(
    assessedAt,
    "memoryBranchMergeAssessment.assessedAt",
  );

  const relationship =
    getMemoryBranchRelationship(
      left,
      right,
    );

  const unknowns:
    string[] = [];

  if (
    policy.requireSameLedger
    && left.sourceLedgerId
      !== right.sourceLedgerId
  ) {
    return createMergeAssessment({
      left,
      right,
      relationship,
      outcome:
        "not-applicable",

      conflicts:
        Object.freeze([]),

      unknowns: [
        "Branches originate from different memory ledgers.",
      ],

      attribution,
      runtime,
      assessedAt,
    });
  }

  if (
    policy.requireSameBaseSnapshot
    && left.baseSnapshotId
      !== right.baseSnapshotId
  ) {
    return createMergeAssessment({
      left,
      right,
      relationship,
      outcome:
        "not-applicable",

      conflicts:
        Object.freeze([]),

      unknowns: [
        "Branches do not share the same base snapshot.",
      ],

      attribution,
      runtime,
      assessedAt,
    });
  }

  if (
    relationship === "unresolved"
  ) {
    unknowns.push(
      "Branch ancestry does not establish a canonical common ancestor.",
    );
  }

  const leftEntries =
    selectMergeEntries(
      left,
      policy,
    );

  const rightEntries =
    selectMergeEntries(
      right,
      policy,
    );

  const conflicts =
    detectMergeConflicts(
      leftEntries,
      rightEntries,
      policy,
    );

  const outcome:
    MemoryBranchMergeOutcome =
    conflicts.length > 0
      ? "conflicted"
      : unknowns.length > 0
        ? "unresolved"
        : "compatible";

  return createMergeAssessment({
    left,
    right,
    relationship,
    outcome,
    conflicts,
    unknowns,
    attribution,
    runtime,
    assessedAt,
  });
}


/**
 * Validate a branch crossing module, transport, repository, or test
 * boundaries.
 */
export function assertMemoryBranch(
  value:
    unknown,
): asserts value is MemoryBranch {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH",
      "Memory branch must be an ordinary object.",
    );
  }

  if (
    value.type !== MEMORY_BRANCH_TYPE
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_TYPE",
      "Memory branch has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "memoryBranch.id",
  );

  validateRequiredString(
    value.name,
    "memoryBranch.name",
  );

  validateRequiredString(
    value.description,
    "memoryBranch.description",
  );

  if (
    !isMemoryBranchStatus(
      value.status,
    )
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_STATUS",
      "Memory branch has an unsupported status.",
    );
  }

  validateNonNegativeInteger(
    value.revision,
    "memoryBranch.revision",
  );

  validateRequiredString(
    value.sourceLedgerId,
    "memoryBranch.sourceLedgerId",
  );

  validateRequiredString(
    value.baseSnapshotId,
    "memoryBranch.baseSnapshotId",
  );

  validateNonNegativeInteger(
    value.baseSequence,
    "memoryBranch.baseSequence",
  );

  if (
    value.parentBranchId
    !== undefined
  ) {
    validateRequiredString(
      value.parentBranchId,
      "memoryBranch.parentBranchId",
    );
  }

  if (
    value.parentRevision
    !== undefined
  ) {
    validateNonNegativeInteger(
      value.parentRevision,
      "memoryBranch.parentRevision",
    );
  }

  validateAncestors(
    value.ancestors,
  );

  validateBranchEntries(
    value.entries,
  );

  validateStringCollection(
    value.evidenceIds,
    "memoryBranch.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "memoryBranch.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "memoryBranch.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "memoryBranch.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.createdAt,
    "memoryBranch.createdAt",
  );

  validateTimestamp(
    value.updatedAt,
    "memoryBranch.updatedAt",
  );

  validateBranchSemantics(
    value as unknown as
      MemoryBranch,
  );
}


/**
 * Non-throwing branch guard.
 */
export function isMemoryBranch(
  value:
    unknown,
): value is MemoryBranch {
  try {
    assertMemoryBranch(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate a merge assessment.
 */
export function assertMemoryBranchMergeAssessment(
  value:
    unknown,
): asserts value is MemoryBranchMergeAssessment {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_MERGE_ASSESSMENT",
      "Memory branch merge assessment must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "memoryBranchMergeAssessment.id",
  );

  validateRequiredString(
    value.leftBranchId,
    "memoryBranchMergeAssessment.leftBranchId",
  );

  validateRequiredString(
    value.rightBranchId,
    "memoryBranchMergeAssessment.rightBranchId",
  );

  validateNonNegativeInteger(
    value.leftRevision,
    "memoryBranchMergeAssessment.leftRevision",
  );

  validateNonNegativeInteger(
    value.rightRevision,
    "memoryBranchMergeAssessment.rightRevision",
  );

  if (
    !isMemoryBranchRelationship(
      value.relationship,
    )
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_RELATIONSHIP",
      "Merge assessment has an unsupported branch relationship.",
    );
  }

  if (
    !isMemoryBranchMergeOutcome(
      value.outcome,
    )
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_MERGE_OUTCOME",
      "Merge assessment has an unsupported outcome.",
    );
  }

  if (
    value.commonBaseSnapshotId
    !== undefined
  ) {
    validateRequiredString(
      value.commonBaseSnapshotId,
      "memoryBranchMergeAssessment.commonBaseSnapshotId",
    );
  }

  if (
    value.commonAncestorBranchId
    !== undefined
  ) {
    validateRequiredString(
      value.commonAncestorBranchId,
      "memoryBranchMergeAssessment.commonAncestorBranchId",
    );
  }

  validateStringCollection(
    value.leftOnlyEntryIds,
    "memoryBranchMergeAssessment.leftOnlyEntryIds",
  );

  validateStringCollection(
    value.rightOnlyEntryIds,
    "memoryBranchMergeAssessment.rightOnlyEntryIds",
  );

  validateMergeConflicts(
    value.conflicts,
  );

  validateStringCollection(
    value.evidenceIds,
    "memoryBranchMergeAssessment.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "memoryBranchMergeAssessment.unknowns",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.assessedAt,
    "memoryBranchMergeAssessment.assessedAt",
  );

  if (
    value.outcome === "conflicted"
    && value.conflicts.length === 0
  ) {
    throw branchError(
      "CONFLICTED_MEMORY_BRANCH_MERGE_WITHOUT_CONFLICT",
      "Conflicted merge assessment requires an explicit conflict.",
    );
  }

  if (
    value.outcome === "unresolved"
    && value.unknowns.length === 0
  ) {
    throw branchError(
      "UNRESOLVED_MEMORY_BRANCH_MERGE_WITHOUT_UNKNOWN",
      "Unresolved merge assessment requires an explicit unknown.",
    );
  }
}


/**
 * Non-throwing merge-assessment guard.
 */
export function isMemoryBranchMergeAssessment(
  value:
    unknown,
): value is MemoryBranchMergeAssessment {
  try {
    assertMemoryBranchMergeAssessment(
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
export function isMemoryBranchStatus(
  value:
    unknown,
): value is MemoryBranchStatus {
  return includesString(
    MEMORY_BRANCH_STATUSES,
    value,
  );
}


export function isMemoryBranchEntryOrigin(
  value:
    unknown,
): value is MemoryBranchEntryOrigin {
  return includesString(
    MEMORY_BRANCH_ENTRY_ORIGINS,
    value,
  );
}


export function isMemoryBranchRelationship(
  value:
    unknown,
): value is MemoryBranchRelationship {
  return includesString(
    MEMORY_BRANCH_RELATIONSHIPS,
    value,
  );
}


export function isMemoryBranchConflictKind(
  value:
    unknown,
): value is MemoryBranchConflictKind {
  return includesString(
    MEMORY_BRANCH_CONFLICT_KINDS,
    value,
  );
}


export function isMemoryBranchMergeOutcome(
  value:
    unknown,
): value is MemoryBranchMergeOutcome {
  return includesString(
    MEMORY_BRANCH_MERGE_OUTCOMES,
    value,
  );
}


/**
 * Materialize a branch-local entry.
 */
function materializeBranchEntry(
  input:
    {
      readonly branch:
        MemoryBranch;

      readonly input:
        AppendMemoryBranchEntryInput;

      readonly runtime:
        MemoryBranchRuntime;
    },
): MemoryBranchEntry {
  const recordedAt =
    input.runtime.now();

  validateTimestamp(
    recordedAt,
    "memoryBranchEntry.recordedAt",
  );

  return deepFreeze({
    id:
      createRuntimeId(
        input.runtime,
        "memory_branch_entry",
      ),

    branchId:
      input.branch.id,

    sequence:
      input.branch.entries.length + 1,

    origin:
      input.input.origin
      ?? "branch-local",

    ...(input.input.sourceEntryId
      !== undefined
      ? {
          sourceEntryId:
            input.input.sourceEntryId,
        }
      : {}),

    ...(input.input.sourceBranchId
      !== undefined
      ? {
          sourceBranchId:
            input.input.sourceBranchId,
        }
      : {}),

    kind:
      input.input.kind,

    ...(input.input.customKind
      !== undefined
      ? {
          customKind:
            input.input.customKind,
        }
      : {}),

    status:
      "active",

    subject:
      deepFreeze({
        ...input.input.subject,
      }),

    key:
      input.input.key,

    value:
      cloneMemoryValue(
        input.input.value,
      ),

    description:
      input.input.description,

    provenance:
      deepFreeze({
        ...input.input.provenance,
      }),

    lineage:
      deepFreeze([
        ...(input.input.lineage
          ?? []),
      ]),

    tags:
      frozenStrings(
        input.input.tags
        ?? [],
      ),

    evidenceIds:
      frozenStrings(
        input.input.evidenceIds
        ?? [],
      ),

    assumptionIds:
      frozenStrings(
        input.input.assumptionIds
        ?? [],
      ),

    unknowns:
      frozenStrings(
        input.input.unknowns
        ?? [],
      ),

    conflicts:
      frozenStrings(
        input.input.conflicts
        ?? [],
      ),

    recordedAt,
  });
}


/**
 * Build a new immutable branch revision.
 */
function buildBranchRevision(
  input:
    {
      readonly branch:
        MemoryBranch;

      readonly entries:
        readonly MemoryBranchEntry[];

      readonly updatedAt:
        string;
    },
): MemoryBranch {
  return deepFreeze({
    ...input.branch,

    revision:
      input.branch.revision + 1,

    entries: [
      ...input.entries,
    ],

    evidenceIds:
      uniqueStrings(
        input.entries.flatMap(
          entry =>
            entry.evidenceIds,
        ),
      ),

    assumptionIds:
      uniqueStrings(
        input.entries.flatMap(
          entry =>
            entry.assumptionIds,
        ),
      ),

    unknowns:
      uniqueStrings([
        ...input.branch.unknowns,

        ...input.entries.flatMap(
          entry =>
            entry.unknowns,
        ),
      ]),

    conflicts:
      uniqueStrings([
        ...input.branch.conflicts,

        ...input.entries.flatMap(
          entry =>
            entry.conflicts,
        ),
      ]),

    updatedAt:
      input.updatedAt,
  });
}


/**
 * Validate branch and snapshot identity.
 */
function validateBranchSnapshot(
  branch:
    MemoryBranch,

  snapshot:
    MemorySnapshot,
): void {
  if (
    branch.sourceLedgerId
    !== snapshot.ledgerId
  ) {
    throw branchError(
      "MEMORY_BRANCH_LEDGER_MISMATCH",
      "Branch and base snapshot reference different ledgers.",
    );
  }

  if (
    branch.baseSnapshotId
    !== snapshot.id
  ) {
    throw branchError(
      "MEMORY_BRANCH_SNAPSHOT_MISMATCH",
      "Supplied snapshot is not the branch base snapshot.",
    );
  }

  if (
    branch.baseSequence
    !== snapshot.sequence
  ) {
    throw branchError(
      "MEMORY_BRANCH_BASE_SEQUENCE_MISMATCH",
      "Branch base sequence does not match the supplied snapshot.",
    );
  }
}


/**
 * Validate lineage targets against the base snapshot and prior local
 * entries.
 */
function validateLineageTargets(
  branch:
    MemoryBranch,

  snapshot:
    MemorySnapshot,

  references:
    readonly MemoryLineageReference[],
): void {
  const targetIds =
    new Set([
      ...snapshot.entries.map(
        entry =>
          entry.entry.id,
      ),

      ...branch.entries.map(
        entry =>
          entry.id,
      ),
    ]);

  for (
    const reference
    of references
  ) {
    if (
      !targetIds.has(
        reference.entryId,
      )
    ) {
      throw branchError(
        "MEMORY_BRANCH_LINEAGE_TARGET_NOT_FOUND",
        `Branch lineage target ${reference.entryId} is unavailable.`,
      );
    }
  }
}


/**
 * Select entries admitted to merge comparison.
 */
function selectMergeEntries(
  branch:
    MemoryBranch,

  policy:
    MemoryBranchMergePolicy,
): readonly MemoryBranchEntry[] {
  if (
    !policy.compareOnlyActiveEntries
  ) {
    return branch.entries;
  }

  return Object.freeze(
    branch.entries.filter(
      entry =>
        entry.status === "active",
    ),
  );
}


/**
 * Detect explicit structural conflicts.
 */
function detectMergeConflicts(
  left:
    readonly MemoryBranchEntry[],

  right:
    readonly MemoryBranchEntry[],

  policy:
    MemoryBranchMergePolicy,
): readonly MemoryBranchConflict[] {
  const conflicts:
    MemoryBranchConflict[] = [];

  if (
    policy.differingValuesConflict
  ) {
    for (
      const leftEntry
      of left
    ) {
      for (
        const rightEntry
        of right
      ) {
        if (
          leftEntry.subject.id
          !== rightEntry.subject.id
          || leftEntry.subject.kind
          !== rightEntry.subject.kind
          || leftEntry.key
          !== rightEntry.key
        ) {
          continue;
        }

        if (
          memoryValuesEqual(
            leftEntry.value,
            rightEntry.value,
          )
        ) {
          continue;
        }

        conflicts.push(
          deepFreeze({
            kind:
              "same-key-different-value",

            leftEntryIds: [
              leftEntry.id,
            ],

            rightEntryIds: [
              rightEntry.id,
            ],

            subjectId:
              leftEntry.subject.id,

            key:
              leftEntry.key,

            reason:
              "Branches contain different values for the same explicit subject and key.",

            evidenceIds:
              uniqueStrings([
                ...leftEntry.evidenceIds,
                ...rightEntry.evidenceIds,
              ]),

            unknowns:
              uniqueStrings([
                ...leftEntry.unknowns,
                ...rightEntry.unknowns,
              ]),

            conflicts:
              uniqueStrings([
                ...leftEntry.conflicts,
                ...rightEntry.conflicts,
              ]),
          }),
        );
      }
    }
  }

  if (
    policy.lifecycleDivergenceConflicts
  ) {
    const lifecycleRelations =
      new Set([
        "supersedes",
        "retracts",
      ]);

    for (
      const leftEntry
      of left
    ) {
      for (
        const rightEntry
        of right
      ) {
        for (
          const leftReference
          of leftEntry.lineage
        ) {
          if (
            !lifecycleRelations.has(
              leftReference.relation,
            )
          ) {
            continue;
          }

          const divergent =
            rightEntry.lineage.find(
              rightReference =>
                rightReference.entryId
                  === leftReference.entryId
                && lifecycleRelations.has(
                  rightReference.relation,
                )
                && rightReference.relation
                  !== leftReference.relation,
            );

          if (
            divergent === undefined
          ) {
            continue;
          }

          conflicts.push(
            deepFreeze({
              kind:
                "lifecycle-divergence",

              leftEntryIds: [
                leftEntry.id,
              ],

              rightEntryIds: [
                rightEntry.id,
              ],

              reason:
                `Branches apply different lifecycle relations to ${leftReference.entryId}.`,

              evidenceIds:
                uniqueStrings([
                  ...leftEntry.evidenceIds,
                  ...rightEntry.evidenceIds,
                ]),

              unknowns:
                uniqueStrings([
                  ...leftEntry.unknowns,
                  ...rightEntry.unknowns,
                ]),

              conflicts:
                uniqueStrings([
                  ...leftEntry.conflicts,
                  ...rightEntry.conflicts,
                ]),
            }),
          );
        }
      }
    }
  }

  return deduplicateMergeConflicts(
    conflicts,
  );
}


/**
 * Materialize a merge assessment.
 */
function createMergeAssessment(
  input:
    {
      readonly left:
        MemoryBranch;

      readonly right:
        MemoryBranch;

      readonly relationship:
        MemoryBranchRelationship;

      readonly outcome:
        MemoryBranchMergeOutcome;

      readonly conflicts:
        readonly MemoryBranchConflict[];

      readonly unknowns:
        readonly string[];

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        MemoryBranchRuntime;

      readonly assessedAt:
        string;
    },
): MemoryBranchMergeAssessment {
  const commonAncestor =
    findCommonAncestor(
      input.left,
      input.right,
    );

  const assessment:
    MemoryBranchMergeAssessment = {
      id:
        createRuntimeId(
          input.runtime,
          "memory_branch_merge_assessment",
        ),

      leftBranchId:
        input.left.id,

      leftRevision:
        input.left.revision,

      rightBranchId:
        input.right.id,

      rightRevision:
        input.right.revision,

      relationship:
        input.relationship,

      outcome:
        input.outcome,

      ...(input.left.baseSnapshotId
        === input.right.baseSnapshotId
        ? {
            commonBaseSnapshotId:
              input.left.baseSnapshotId,
          }
        : {}),

      ...(commonAncestor !== undefined
        ? {
            commonAncestorBranchId:
              commonAncestor,
          }
        : {}),

      leftOnlyEntryIds:
        frozenStrings(
          input.left.entries.map(
            entry =>
              entry.id,
          ),
        ),

      rightOnlyEntryIds:
        frozenStrings(
          input.right.entries.map(
            entry =>
              entry.id,
          ),
        ),

      conflicts:
        deepFreeze([
          ...input.conflicts,
        ]),

      evidenceIds:
        uniqueStrings([
          ...input.left.evidenceIds,
          ...input.right.evidenceIds,

          ...input.conflicts.flatMap(
            conflict =>
              conflict.evidenceIds,
          ),
        ]),

      unknowns:
        uniqueStrings([
          ...input.left.unknowns,
          ...input.right.unknowns,
          ...input.unknowns,

          ...input.conflicts.flatMap(
            conflict =>
              conflict.unknowns,
          ),
        ]),

      attribution:
        freezeAttribution(
          input.attribution,
        ),

      assessedAt:
        input.assessedAt,
    };

  assertMemoryBranchMergeAssessment(
    assessment,
  );

  return deepFreeze(
    assessment,
  );
}


/**
 * Find the nearest explicitly shared branch ancestor.
 */
function findCommonAncestor(
  left:
    MemoryBranch,

  right:
    MemoryBranch,
): MemoryBranchId
  | undefined {
  const rightAncestors =
    new Set([
      right.id,

      ...right.ancestors.map(
        ancestor =>
          ancestor.branchId,
      ),
    ]);

  if (
    rightAncestors.has(
      left.id,
    )
  ) {
    return left.id;
  }

  for (
    const ancestor
    of left.ancestors
  ) {
    if (
      rightAncestors.has(
        ancestor.branchId,
      )
    ) {
      return ancestor.branchId;
    }
  }

  return undefined;
}


/**
 * Deduplicate structurally identical conflicts.
 */
function deduplicateMergeConflicts(
  conflicts:
    readonly MemoryBranchConflict[],
): readonly MemoryBranchConflict[] {
  const seen =
    new Set<string>();

  const result:
    MemoryBranchConflict[] = [];

  for (
    const conflict
    of conflicts
  ) {
    const identity =
      JSON.stringify({
        kind:
          conflict.kind,

        left:
          [...conflict.leftEntryIds]
            .sort(),

        right:
          [...conflict.rightEntryIds]
            .sort(),

        subjectId:
          conflict.subjectId,

        key:
          conflict.key,
      });

    if (
      seen.has(
        identity,
      )
    ) {
      continue;
    }

    seen.add(
      identity,
    );

    result.push(
      conflict,
    );
  }

  return Object.freeze(
    result,
  );
}


/**
 * Validate branch creation.
 */
function validateCreateOptions(
  value:
    unknown,
): asserts value is CreateMemoryBranchOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_OPTIONS",
      "Memory branch options must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.name,
    "memoryBranch.name",
  );

  validateRequiredString(
    value.description,
    "memoryBranch.description",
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
 * Validate append input.
 */
function validateAppendInput(
  value:
    unknown,
): asserts value is AppendMemoryBranchEntryInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_ENTRY_INPUT",
      "Memory branch entry input must be an ordinary object.",
    );
  }

  if (
    !isMemoryEntryKind(
      value.kind,
    )
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_ENTRY_KIND",
      "Memory branch entry has an unsupported kind.",
    );
  }

  if (
    value.customKind !== undefined
  ) {
    validateStructuralName(
      value.customKind,
      "memoryBranchEntry.customKind",
    );
  }

  if (
    value.kind === "custom"
    && value.customKind === undefined
  ) {
    throw branchError(
      "CUSTOM_MEMORY_BRANCH_ENTRY_WITHOUT_KIND",
      "Custom branch entry requires customKind.",
    );
  }

  if (
    value.kind !== "custom"
    && value.customKind !== undefined
  ) {
    throw branchError(
      "NONCUSTOM_MEMORY_BRANCH_ENTRY_WITH_CUSTOM_KIND",
      "Only custom branch entries may declare customKind.",
    );
  }

  if (
    value.origin !== undefined
    && !isMemoryBranchEntryOrigin(
      value.origin,
    )
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_ENTRY_ORIGIN",
      "Memory branch entry has an unsupported origin.",
    );
  }

  if (
    value.sourceEntryId !== undefined
  ) {
    validateRequiredString(
      value.sourceEntryId,
      "memoryBranchEntry.sourceEntryId",
    );
  }

  if (
    value.sourceBranchId
    !== undefined
  ) {
    validateRequiredString(
      value.sourceBranchId,
      "memoryBranchEntry.sourceBranchId",
    );
  }

  validateSubject(
    value.subject,
  );

  validateRequiredString(
    value.key,
    "memoryBranchEntry.key",
  );

  if (
    !isMemoryValue(
      value.value,
    )
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_VALUE",
      "Memory branch entry value must be portable.",
    );
  }

  validateRequiredString(
    value.description,
    "memoryBranchEntry.description",
  );

  validateProvenance(
    value.provenance,
  );

  validateLineage(
    value.lineage
    ?? [],
  );

  validateStringCollection(
    value.tags
    ?? [],
    "memoryBranchEntry.tags",
  );

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "memoryBranchEntry.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds
    ?? [],
    "memoryBranchEntry.assumptionIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "memoryBranchEntry.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "memoryBranchEntry.conflicts",
  );
}


/**
 * Validate materialized entries.
 */
function validateBranchEntries(
  value:
    unknown,
): asserts value is readonly MemoryBranchEntry[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_ENTRIES",
      "Memory branch entries must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    let index = 0;
    index < value.length;
    index += 1
  ) {
    const entry =
      value[index];

    if (
      !isOrdinaryRecord(
        entry,
      )
    ) {
      throw branchError(
        "INVALID_MEMORY_BRANCH_ENTRY",
        "Memory branch entry must be an ordinary object.",
      );
    }

    validateRequiredString(
      entry.id,
      "memoryBranchEntry.id",
    );

    validateRequiredString(
      entry.branchId,
      "memoryBranchEntry.branchId",
    );

    if (
      entry.sequence !== index + 1
    ) {
      throw branchError(
        "INVALID_MEMORY_BRANCH_ENTRY_SEQUENCE",
        "Memory branch entry sequence must be contiguous and one-based.",
      );
    }

    if (
      !isMemoryBranchEntryOrigin(
        entry.origin,
      )
      || !isMemoryEntryKind(
        entry.kind,
      )
      || !isMemoryEntryStatus(
        entry.status,
      )
    ) {
      throw branchError(
        "INVALID_MEMORY_BRANCH_ENTRY",
        "Memory branch entry contains unsupported vocabulary.",
      );
    }

    validateSubject(
      entry.subject,
    );

    validateRequiredString(
      entry.key,
      "memoryBranchEntry.key",
    );

    if (
      !isMemoryValue(
        entry.value,
      )
    ) {
      throw branchError(
        "INVALID_MEMORY_BRANCH_VALUE",
        "Memory branch entry value must be portable.",
      );
    }

    validateRequiredString(
      entry.description,
      "memoryBranchEntry.description",
    );

    validateProvenance(
      entry.provenance,
    );

    validateLineage(
      entry.lineage,
    );

    validateStringCollection(
      entry.tags,
      "memoryBranchEntry.tags",
    );

    validateStringCollection(
      entry.evidenceIds,
      "memoryBranchEntry.evidenceIds",
    );

    validateStringCollection(
      entry.assumptionIds,
      "memoryBranchEntry.assumptionIds",
    );

    validateStringCollection(
      entry.unknowns,
      "memoryBranchEntry.unknowns",
    );

    validateStringCollection(
      entry.conflicts,
      "memoryBranchEntry.conflicts",
    );

    validateTimestamp(
      entry.recordedAt,
      "memoryBranchEntry.recordedAt",
    );

    ids.push(
      entry.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "memoryBranch.entries",
  );
}


/**
 * Validate branch ancestry.
 */
function validateAncestors(
  value:
    unknown,
): asserts value is readonly MemoryBranchAncestor[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_ANCESTORS",
      "Memory branch ancestors must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const ancestor
    of value
  ) {
    if (
      !isOrdinaryRecord(
        ancestor,
      )
    ) {
      throw branchError(
        "INVALID_MEMORY_BRANCH_ANCESTOR",
        "Memory branch ancestor must be an ordinary object.",
      );
    }

    validateRequiredString(
      ancestor.branchId,
      "memoryBranchAncestor.branchId",
    );

    validateNonNegativeInteger(
      ancestor.revision,
      "memoryBranchAncestor.revision",
    );

    ids.push(
      ancestor.branchId,
    );
  }

  assertUniqueStrings(
    ids,
    "memoryBranch.ancestors",
  );
}


/**
 * Validate branch status transition.
 */
function validateTransitionInput(
  value:
    unknown,
): asserts value is TransitionMemoryBranchInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_TRANSITION",
      "Memory branch transition must be an ordinary object.",
    );
  }

  if (
    value.status !== "closed"
    && value.status !== "merged"
    && value.status !== "abandoned"
    && value.status !== "historical"
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_STATUS",
      "Memory branch transition has an unsupported status.",
    );
  }

  validateRequiredString(
    value.reason,
    "memoryBranchTransition.reason",
  );

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "memoryBranchTransition.evidenceIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "memoryBranchTransition.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "memoryBranchTransition.conflicts",
  );
}


/**
 * Validate merge policy.
 */
function validateMergePolicy(
  value:
    unknown,
): asserts value is MemoryBranchMergePolicy {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_MERGE_POLICY",
      "Memory branch merge policy must be an ordinary object.",
    );
  }

  for (
    const flag
    of [
      value.requireSameLedger,
      value.requireSameBaseSnapshot,
      value.compareOnlyActiveEntries,
      value.differingValuesConflict,
      value.lifecycleDivergenceConflicts,
    ]
  ) {
    if (
      typeof flag !== "boolean"
    ) {
      throw branchError(
        "INVALID_MEMORY_BRANCH_MERGE_POLICY",
        "Memory branch merge policy flags must be boolean.",
      );
    }
  }
}


/**
 * Validate merge conflicts.
 */
function validateMergeConflicts(
  value:
    unknown,
): asserts value is readonly MemoryBranchConflict[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_CONFLICTS",
      "Memory branch conflicts must be an array.",
    );
  }

  for (
    const conflict
    of value
  ) {
    if (
      !isOrdinaryRecord(
        conflict,
      )
      || !isMemoryBranchConflictKind(
        conflict.kind,
      )
    ) {
      throw branchError(
        "INVALID_MEMORY_BRANCH_CONFLICT",
        "Memory branch conflict is invalid.",
      );
    }

    if (
      conflict.customKind
      !== undefined
    ) {
      validateStructuralName(
        conflict.customKind,
        "memoryBranchConflict.customKind",
      );
    }

    if (
      conflict.kind === "custom"
      && conflict.customKind
        === undefined
    ) {
      throw branchError(
        "CUSTOM_MEMORY_BRANCH_CONFLICT_WITHOUT_KIND",
        "Custom branch conflict requires customKind.",
      );
    }

    validateStringCollection(
      conflict.leftEntryIds,
      "memoryBranchConflict.leftEntryIds",
    );

    validateStringCollection(
      conflict.rightEntryIds,
      "memoryBranchConflict.rightEntryIds",
    );

    if (
      conflict.leftEntryIds.length === 0
      || conflict.rightEntryIds
        .length === 0
    ) {
      throw branchError(
        "MEMORY_BRANCH_CONFLICT_WITHOUT_ENTRIES",
        "Memory branch conflict requires entries from both branches.",
      );
    }

    validateRequiredString(
      conflict.reason,
      "memoryBranchConflict.reason",
    );

    validateStringCollection(
      conflict.evidenceIds,
      "memoryBranchConflict.evidenceIds",
    );

    validateStringCollection(
      conflict.unknowns,
      "memoryBranchConflict.unknowns",
    );

    validateStringCollection(
      conflict.conflicts,
      "memoryBranchConflict.conflicts",
    );
  }
}


/**
 * Validate branch semantics.
 */
function validateBranchSemantics(
  branch:
    MemoryBranch,
): void {
  if (
    (
      branch.parentBranchId
      === undefined
    ) !== (
      branch.parentRevision
      === undefined
    )
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_PARENT",
      "Parent branch identity and revision must be declared together.",
    );
  }

  if (
    branch.parentBranchId
    !== undefined
    && (
      branch.ancestors.length === 0
      || branch.ancestors[0]
        ?.branchId
        !== branch.parentBranchId
      || branch.ancestors[0]
        ?.revision
        !== branch.parentRevision
    )
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_ANCESTRY",
      "Nearest branch ancestor must match the declared parent.",
    );
  }

  if (
    branch.entries.some(
      entry =>
        entry.branchId
        !== branch.id,
    )
  ) {
    throw branchError(
      "MEMORY_BRANCH_ENTRY_OWNER_MISMATCH",
      "Branch contains an entry assigned to another branch.",
    );
  }

  if (
    branch.revision
    < branch.entries.length
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_REVISION",
      "Branch revision cannot be less than its local entry count.",
    );
  }

  if (
    Date.parse(
      branch.updatedAt,
    ) < Date.parse(
      branch.createdAt,
    )
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_TIME",
      "Memory branch updatedAt cannot precede createdAt.",
    );
  }
}


/**
 * Validate subjects.
 */
function validateSubject(
  value:
    unknown,
): asserts value is MemorySubject {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_SUBJECT",
      "Memory branch subject must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "memoryBranchSubject.id",
  );

  if (
    value.kind !== "user"
    && value.kind !== "person"
    && value.kind !== "agent"
    && value.kind !== "system"
    && value.kind !== "project"
    && value.kind !== "artifact"
    && value.kind !== "event"
    && value.kind !== "concept"
    && value.kind !== "external"
    && value.kind !== "custom"
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_SUBJECT",
      "Memory branch subject has an unsupported kind.",
    );
  }

  if (
    value.customKind !== undefined
  ) {
    validateStructuralName(
      value.customKind,
      "memoryBranchSubject.customKind",
    );
  }
}


/**
 * Validate provenance.
 */
function validateProvenance(
  value:
    unknown,
): asserts value is MemoryProvenance {
  if (
    !isOrdinaryRecord(
      value,
    )
    || !isMemorySourceKind(
      value.sourceKind,
    )
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_PROVENANCE",
      "Memory branch provenance is invalid.",
    );
  }

  if (
    value.observedAt !== undefined
  ) {
    validateTimestamp(
      value.observedAt,
      "memoryBranchProvenance.observedAt",
    );
  }
}


/**
 * Validate lineage.
 */
function validateLineage(
  value:
    unknown,
): asserts value is readonly MemoryLineageReference[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_LINEAGE",
      "Memory branch lineage must be an array.",
    );
  }

  const identities:
    string[] = [];

  for (
    const reference
    of value
  ) {
    if (
      !isOrdinaryRecord(
        reference,
      )
      || !isMemoryLineageRelation(
        reference.relation,
      )
    ) {
      throw branchError(
        "INVALID_MEMORY_BRANCH_LINEAGE",
        "Memory branch lineage reference is invalid.",
      );
    }

    validateRequiredString(
      reference.entryId,
      "memoryBranchLineage.entryId",
    );

    validateRequiredString(
      reference.rationale,
      "memoryBranchLineage.rationale",
    );

    identities.push(
      `${reference.entryId}\u0000${reference.relation}`,
    );
  }

  assertUniqueStrings(
    identities,
    "memoryBranchEntry.lineage",
  );
}


/**
 * Portable value equality.
 */
function memoryValuesEqual(
  left:
    MemoryValue,

  right:
    MemoryValue,
): boolean {
  return JSON.stringify(
    canonicalizeMemoryValue(
      left,
    ),
  ) === JSON.stringify(
    canonicalizeMemoryValue(
      right,
    ),
  );
}


function canonicalizeMemoryValue(
  value:
    MemoryValue,
): MemoryValue {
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
      canonicalizeMemoryValue,
    );
  }

if (!isOrdinaryRecord(value)) {
  throw new Error(
    "Expected an ordinary memory object.",
  );
}

  return Object.fromEntries(
    Object.keys(
      value,
    )
      .sort()
      .map(
         key => {
           const entry = value[key];

if (entry === undefined) {
  throw new Error(
    `Missing memory value for key "${key}".`,
  );
}

return [
  key,
  canonicalizeMemoryValue(
    entry,
  ),
];
        },
      ),
  );
}

function isMemoryValue(
  value:
    unknown,
): value is MemoryValue {
  if (
    value === null
    || typeof value === "string"
    || typeof value === "boolean"
  ) {
    return true;
  }

  if (
    typeof value === "number"
  ) {
    return Number.isFinite(
      value,
    );
  }

  if (
    Array.isArray(
      value,
    )
  ) {
    return value.every(
      isMemoryValue,
    );
  }

  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    return false;
  }

  return Object.values(
    value,
  ).every(
    isMemoryValue,
  );
}


function cloneMemoryValue(
  value:
    MemoryValue,
): MemoryValue {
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
        cloneMemoryValue,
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
          cloneMemoryValue(
            item,
          ),
        ],
      ),
    ),
  );
}


/**
 * Branch structural/runtime error vocabulary.
 */
export type MemoryBranchErrorCode =
  | "INVALID_MEMORY_BRANCH_OPTIONS"
  | "INVALID_MEMORY_BRANCH"
  | "INVALID_MEMORY_BRANCH_TYPE"
  | "INVALID_MEMORY_BRANCH_STATUS"
  | "INVALID_MEMORY_BRANCH_PARENT"
  | "INVALID_MEMORY_BRANCH_ANCESTRY"
  | "INVALID_MEMORY_BRANCH_ANCESTORS"
  | "INVALID_MEMORY_BRANCH_ANCESTOR"
  | "INVALID_MEMORY_BRANCH_REVISION"
  | "INVALID_MEMORY_BRANCH_TIME"
  | "MEMORY_BRANCH_PARENT_REVISION_OUT_OF_RANGE"
  | "INACTIVE_MEMORY_BRANCH_CANNOT_FORK"
  | "INACTIVE_MEMORY_BRANCH_CANNOT_APPEND"
  | "MEMORY_BRANCH_ALREADY_TERMINAL"
  | "INVALID_MEMORY_BRANCH_TRANSITION"
  | "MEMORY_BRANCH_LEDGER_MISMATCH"
  | "MEMORY_BRANCH_SNAPSHOT_MISMATCH"
  | "MEMORY_BRANCH_BASE_SEQUENCE_MISMATCH"
  | "INVALID_MEMORY_BRANCH_ENTRIES"
  | "INVALID_MEMORY_BRANCH_ENTRY"
  | "INVALID_MEMORY_BRANCH_ENTRY_INPUT"
  | "INVALID_MEMORY_BRANCH_ENTRY_KIND"
  | "INVALID_MEMORY_BRANCH_ENTRY_ORIGIN"
  | "INVALID_MEMORY_BRANCH_ENTRY_SEQUENCE"
  | "MEMORY_BRANCH_ENTRY_OWNER_MISMATCH"
  | "CUSTOM_MEMORY_BRANCH_ENTRY_WITHOUT_KIND"
  | "NONCUSTOM_MEMORY_BRANCH_ENTRY_WITH_CUSTOM_KIND"
  | "INVALID_MEMORY_BRANCH_SUBJECT"
  | "INVALID_MEMORY_BRANCH_VALUE"
  | "INVALID_MEMORY_BRANCH_PROVENANCE"
  | "INVALID_MEMORY_BRANCH_LINEAGE"
  | "MEMORY_BRANCH_LINEAGE_TARGET_NOT_FOUND"
  | "INVALID_MEMORY_BRANCH_MERGE_POLICY"
  | "SELF_MEMORY_BRANCH_MERGE"
  | "INVALID_MEMORY_BRANCH_RELATIONSHIP"
  | "INVALID_MEMORY_BRANCH_MERGE_OUTCOME"
  | "INVALID_MEMORY_BRANCH_MERGE_ASSESSMENT"
  | "INVALID_MEMORY_BRANCH_CONFLICTS"
  | "INVALID_MEMORY_BRANCH_CONFLICT"
  | "CUSTOM_MEMORY_BRANCH_CONFLICT_WITHOUT_KIND"
  | "MEMORY_BRANCH_CONFLICT_WITHOUT_ENTRIES"
  | "CONFLICTED_MEMORY_BRANCH_MERGE_WITHOUT_CONFLICT"
  | "UNRESOLVED_MEMORY_BRANCH_MERGE_WITHOUT_UNKNOWN"
  | "INVALID_MEMORY_BRANCH_ATTRIBUTION"
  | "INVALID_MEMORY_BRANCH_RUNTIME"
  | "INVALID_MEMORY_BRANCH_TIMESTAMP"
  | "INVALID_MEMORY_BRANCH_NUMBER"
  | "INVALID_MEMORY_BRANCH_FIELD"
  | "DUPLICATE_MEMORY_BRANCH_VALUE";


export interface MemoryBranchErrorOptions {
  readonly code:
    MemoryBranchErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical branch structural/runtime failure.
 */
export class MemoryBranchError
  extends Error {

  readonly code:
    MemoryBranchErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      MemoryBranchErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "MemoryBranchError";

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


function branchError(
  code:
    MemoryBranchErrorCode,

  message:
    string,

  path?:
    string,
): MemoryBranchError {
  return new MemoryBranchError({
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
 * Runtime.
 */
function validateRuntimeInput(
  value:
    unknown,
): asserts value is Partial<
  MemoryBranchRuntime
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
      && typeof value.createId
        !== "function"
    )
  ) {
    throw branchError(
      "INVALID_MEMORY_BRANCH_RUNTIME",
      "Memory branch runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      MemoryBranchRuntime
    >
    | undefined,
): MemoryBranchRuntime {
  return Object.freeze({
    now:
      input?.now
      ?? (() =>
        new Date()
          .toISOString()),

createId:
  input?.createId
  ?? (
    (prefix: string) =>
      `${prefix}_${crypto.randomUUID()}`
  ),
  });
}


function createRuntimeId(
  runtime:
    MemoryBranchRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "memoryBranch.runtime.createId",
  );

  return id;
}


/**
 * Shared helpers.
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
    throw branchError(
      "INVALID_MEMORY_BRANCH_ATTRIBUTION",
      "Memory branch attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "memoryBranchAttribution.observerContextId",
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
        "memoryBranchAttribution",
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
    throw branchError(
      "INVALID_MEMORY_BRANCH_FIELD",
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
    throw branchError(
      "INVALID_MEMORY_BRANCH_FIELD",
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
    throw branchError(
      "INVALID_MEMORY_BRANCH_FIELD",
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
    throw branchError(
      "INVALID_MEMORY_BRANCH_TIMESTAMP",
      `${path} is not a valid timestamp.`,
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
    throw branchError(
      "INVALID_MEMORY_BRANCH_NUMBER",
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
      throw branchError(
        "DUPLICATE_MEMORY_BRANCH_VALUE",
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
