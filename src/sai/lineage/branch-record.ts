/**
 * NIMMS / SAI
 * Canonical lineage branch record.
 *
 * A LineageBranchRecord preserves the attributable lineage surrounding
 * one canonical structural BranchRecord.
 *
 * The canonical branch itself remains owned by:
 *
 *   ../records/branch.ts
 *
 * This module records:
 *
 *   - the canonical branch identity;
 *   - its branch-family root;
 *   - its immediate parent branch, when any;
 *   - explicit sibling and child relationships;
 *   - branch creation, preservation, selection, merge, resolution,
 *     rejection, supersession, and closure events;
 *   - associated lineage and transition records;
 *   - observer, operation, context, evidence, and temporal attribution;
 *   - optional integrity metadata.
 *
 * It does NOT:
 *
 *   - replace the canonical BranchRecord;
 *   - mutate the canonical branch;
 *   - select a branch;
 *   - merge branches;
 *   - resolve branches;
 *   - stabilize a branch;
 *   - apply supersession;
 *   - grant branch authority;
 *   - infer branch truth;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   branch lineage     != branch content
 *   branch recorded    != branch selected
 *   branch selected    != branch true
 *   branch preserved   != branch preferred
 *   branch merged      != branch erased
 *   branch rejected    != branch deleted
 *   sibling            != equivalent
 *   parent             != causal proof
 *   common root        != identical history
 *   lineage event      != executed operation
 */

import type {
  BranchReason,
  BranchRecord,
  BranchStatus,
} from "../records/branch";

import {
  assertBranchRecord,
  isBranchReason,
  isBranchStatus,
} from "../records/branch";

import type {
  LineageAttribution,
  LineageIntegrity,
  LineageReference,
} from "./lineage";

import {
  assertLineageReference,
  isLineageIntegrityAlgorithm,
} from "./lineage";


/**
 * Structural discriminator.
 *
 * This differs intentionally from the canonical branch record
 * discriminator `"branch"`.
 */
export const LINEAGE_BRANCH_RECORD_TYPE =
  "lineage-branch-record" as const;


/**
 * Lineage branch-record identity.
 */
export type LineageBranchRecordId =
  string;


/**
 * Branch-lineage lifecycle.
 *
 * This describes the lineage representation, not the canonical branch's
 * lifecycle.
 */
export const LINEAGE_BRANCH_RECORD_STATUSES =
  Object.freeze([
    "active",
    "preserved",
    "superseded",
    "historical",
  ] as const);


export type LineageBranchRecordStatus =
  typeof LINEAGE_BRANCH_RECORD_STATUSES[number];


/**
 * Relationship between this branch and another branch.
 */
export const BRANCH_RELATION_KINDS =
  Object.freeze([
    "parent",
    "child",
    "sibling",
    "alternative",
    "merged-from",
    "merged-into",
    "supersedes",
    "superseded-by",
    "references",
  ] as const);


export type BranchRelationKind =
  typeof BRANCH_RELATION_KINDS[number];


/**
 * Event retained in branch lineage.
 *
 * These events describe branch history only. They do not execute the
 * represented operation.
 */
export const BRANCH_LINEAGE_EVENT_KINDS =
  Object.freeze([
    "created",
    "preserved",
    "activated",
    "selected",
    "resolved",
    "merged",
    "rejected",
    "superseded",
    "closed",
    "recalled",
    "annotated",
  ] as const);


export type BranchLineageEventKind =
  typeof BRANCH_LINEAGE_EVENT_KINDS[number];


/**
 * One explicit relationship to another branch.
 */
export interface BranchRelation {
  readonly branchId:
    string;

  readonly kind:
    BranchRelationKind;

  /**
   * Transition that established or described the relationship.
   */
  readonly transitionId?:
    string;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Partial relationship accepted by createBranchRecord().
 */
export interface CreateBranchRelationInput {
  readonly branchId:
    string;

  readonly kind:
    BranchRelationKind;

  readonly transitionId?:
    string;

  readonly evidenceIds?:
    readonly string[];
}


/**
 * One immutable branch-lineage event.
 */
export interface BranchLineageEvent {
  readonly id:
    string;

  readonly kind:
    BranchLineageEventKind;

  readonly branchStatus:
    BranchStatus;

  readonly occurredAt:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;

  readonly transitionId?:
    string;

  readonly relatedBranchIds:
    readonly string[];

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly rationale?:
    string;
}


/**
 * Partial event accepted by createBranchRecord().
 */
export interface CreateBranchLineageEventInput {
  readonly id:
    string;

  readonly kind:
    BranchLineageEventKind;

  readonly branchStatus:
    BranchStatus;

  readonly occurredAt:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;

  readonly transitionId?:
    string;

  readonly relatedBranchIds?:
    readonly string[];

  readonly evidenceIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly rationale?:
    string;
}


/**
 * Canonical immutable lineage surrounding one structural branch.
 *
 * `branch`
 *     Complete canonical branch snapshot.
 *
 * `rootBranchId`
 *     Earliest declared branch in the branch family.
 *
 * `parentBranchId`
 *     Immediate branch from which this branch diverged.
 *
 * `relations`
 *     Explicit branch relationships.
 *
 * `events`
 *     Append-only declared branch history.
 *
 * `lineageRecordIds`
 *     Associated base lineage records.
 *
 * `transitionRecordIds`
 *     Associated lineage transition records.
 *
 * No field grants authority or determines branch truth.
 */
export interface LineageBranchRecord {
  readonly id:
    LineageBranchRecordId;

  readonly type:
    typeof LINEAGE_BRANCH_RECORD_TYPE;

  readonly status:
    LineageBranchRecordStatus;

  readonly branch:
    BranchRecord;

  readonly branchId:
    string;

  readonly branchReason:
    BranchReason;

  readonly rootBranchId:
    string;

  readonly parentBranchId?:
    string;

  readonly relations:
    readonly BranchRelation[];

  readonly events:
    readonly BranchLineageEvent[];

  readonly lineageRecordIds:
    readonly string[];

  readonly transitionRecordIds:
    readonly string[];

  /**
   * Additional references that do not fit branch-to-branch relations.
   */
  readonly references:
    readonly LineageReference[];

  readonly evidenceIds:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly labels:
    readonly string[];

  readonly attribution:
    LineageAttribution;

  readonly integrity?:
    LineageIntegrity;

  readonly createdAt:
    string;

  /**
   * Present only on superseded or historical lineage representations.
   */
  readonly closedAt?:
    string;

  readonly supersedes:
    readonly LineageBranchRecordId[];

  readonly supersededBy:
    readonly LineageBranchRecordId[];
}


/**
 * Input accepted by createBranchRecord().
 *
 * The function name follows the existing public SAI boundary. The
 * returned type remains explicitly named LineageBranchRecord so callers
 * cannot confuse it with the canonical records/branch BranchRecord.
 */
export interface CreateLineageBranchRecordInput {
  readonly id:
    LineageBranchRecordId;

  readonly status?:
    LineageBranchRecordStatus;

  readonly branch:
    BranchRecord;

  readonly rootBranchId?:
    string;

  readonly parentBranchId?:
    string;

  readonly relations?:
    readonly CreateBranchRelationInput[];

  readonly events?:
    readonly CreateBranchLineageEventInput[];

  readonly lineageRecordIds?:
    readonly string[];

  readonly transitionRecordIds?:
    readonly string[];

  readonly references?:
    readonly LineageReference[];

  readonly evidenceIds?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly labels?:
    readonly string[];

  readonly attribution:
    LineageAttribution;

  readonly integrity?:
    LineageIntegrity;

  readonly createdAt:
    string;

  readonly closedAt?:
    string;

  readonly supersedes?:
    readonly LineageBranchRecordId[];

  readonly supersededBy?:
    readonly LineageBranchRecordId[];
}


/**
 * Create one canonical immutable lineage branch record.
 *
 * The supplied canonical branch is validated and retained without
 * mutation.
 */
export function createBranchRecord(
  input:
    CreateLineageBranchRecordInput,
): LineageBranchRecord {
  validateCreateInput(
    input,
  );

  const relations =
    Object.freeze(
      (
        input.relations
        ?? []
      ).map(
        relation =>
          Object.freeze({
            branchId:
              relation.branchId,

            kind:
              relation.kind,

            ...(relation.transitionId
              !== undefined
              ? {
                  transitionId:
                    relation.transitionId,
                }
              : {}),

            evidenceIds:
              frozenStrings(
                relation.evidenceIds
                ?? [],
              ),
          }),
      ),
    );

  const events =
    Object.freeze(
      (
        input.events
        ?? []
      ).map(
        event =>
          freezeEvent(
            event,
          ),
      ),
    );

  const references =
    Object.freeze([
      ...(input.references
        ?? []),
    ]);

  const rootBranchId =
    input.rootBranchId
    ?? input.branch
      .lineage
      .rootBranchId;

  const parentBranchId =
    input.parentBranchId
    ?? input.branch
      .lineage
      .parentBranchId;

  const record:
    LineageBranchRecord = {
      id:
        input.id,

      type:
        LINEAGE_BRANCH_RECORD_TYPE,

      status:
        input.status
        ?? "active",

      branch:
        input.branch,

      branchId:
        input.branch.id,

      branchReason:
        input.branch.reason,

      rootBranchId,

      ...(parentBranchId
        !== undefined
        ? {
            parentBranchId,
          }
        : {}),

      relations,

      events,

      lineageRecordIds:
        uniqueStrings([
          input.branch
            .lineage
            .recordId,

          ...(input.lineageRecordIds
            ?? []),
        ]),

      transitionRecordIds:
        uniqueStrings([
          ...(input.transitionRecordIds
            ?? []),

          ...relations.flatMap(
            relation =>
              relation.transitionId
              !== undefined
                ? [
                    relation
                      .transitionId,
                  ]
                : [],
          ),

          ...events.flatMap(
            event =>
              event.transitionId
              !== undefined
                ? [
                    event
                      .transitionId,
                  ]
                : [],
          ),
        ]),

      references,

      evidenceIds:
        uniqueStrings([
          ...(input.evidenceIds
            ?? []),

          ...relations.flatMap(
            relation =>
              relation.evidenceIds,
          ),

          ...events.flatMap(
            event =>
              event.evidenceIds,
          ),

          ...references.flatMap(
            reference =>
              reference.evidenceIds,
          ),
        ]),

      conflicts:
        uniqueStrings([
          ...(input.conflicts
            ?? []),

          ...events.flatMap(
            event =>
              event.conflicts,
          ),

          ...input.branch.conflicts,
        ]),

      unknowns:
        uniqueStrings([
          ...(input.unknowns
            ?? []),

          ...events.flatMap(
            event =>
              event.unknowns,
          ),

          ...input.branch.unknowns,
        ]),

      labels:
        uniqueStrings([
          ...input.branch.labels,

          ...(input.labels
            ?? []),
        ]),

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

      createdAt:
        input.createdAt,

      ...(input.closedAt
        !== undefined
        ? {
            closedAt:
              input.closedAt,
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

  assertLineageBranchRecord(
    record,
  );

  return deepFreeze(
    record,
  );
}


/**
 * Validate a lineage branch record crossing serialization, repository,
 * composition, or test boundaries.
 */
export function assertLineageBranchRecord(
  value:
    unknown,
): asserts value is LineageBranchRecord {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw branchLineageError(
      "INVALID_LINEAGE_BRANCH_RECORD",
      "Lineage branch record must be an ordinary object.",
    );
  }

  if (
    value.type
    !== LINEAGE_BRANCH_RECORD_TYPE
  ) {
    throw branchLineageError(
      "INVALID_LINEAGE_BRANCH_RECORD_TYPE",
      "Lineage branch record has an invalid type discriminator.",
      "branchLineage.type",
    );
  }

  validateRequiredString(
    value.id,
    "branchLineage.id",
  );

  if (
    !isLineageBranchRecordStatus(
      value.status,
    )
  ) {
    throw branchLineageError(
      "INVALID_LINEAGE_BRANCH_RECORD_STATUS",
      "Lineage branch record has an unsupported lifecycle status.",
      "branchLineage.status",
    );
  }

  assertBranchRecord(
    value.branch,
  );

  validateRequiredString(
    value.branchId,
    "branchLineage.branchId",
  );

  if (
    !isBranchReason(
      value.branchReason,
    )
  ) {
    throw branchLineageError(
      "INVALID_LINEAGE_BRANCH_REASON",
      "Lineage branch record has an unsupported branch reason.",
      "branchLineage.branchReason",
    );
  }

  validateRequiredString(
    value.rootBranchId,
    "branchLineage.rootBranchId",
  );

  if (
    value.parentBranchId
    !== undefined
  ) {
    validateRequiredString(
      value.parentBranchId,
      "branchLineage.parentBranchId",
    );
  }

  validateRelations(
    value.relations,
  );

  validateEvents(
    value.events,
  );

  validateStringCollection(
    value.lineageRecordIds,
    "branchLineage.lineageRecordIds",
  );

  validateStringCollection(
    value.transitionRecordIds,
    "branchLineage.transitionRecordIds",
  );

  if (
    !Array.isArray(
      value.references,
    )
  ) {
    throw branchLineageError(
      "INVALID_LINEAGE_BRANCH_REFERENCES",
      "Lineage branch references must be an array.",
      "branchLineage.references",
    );
  }

  const referenceKeys:
    string[] = [];

  for (
    const reference
    of value.references
  ) {
    assertLineageReference(
      reference,
    );

    referenceKeys.push(
      createReferenceKey(
        reference as
          LineageReference,
      ),
    );
  }

  assertUniqueStrings(
    referenceKeys,
    "branchLineage.references",
  );

  validateStringCollection(
    value.evidenceIds,
    "branchLineage.evidenceIds",
  );

  validateStringCollection(
    value.conflicts,
    "branchLineage.conflicts",
  );

  validateStringCollection(
    value.unknowns,
    "branchLineage.unknowns",
  );

  validateStringCollection(
    value.labels,
    "branchLineage.labels",
  );

  validateAttribution(
    value.attribution,
  );

  if (
    value.integrity !== undefined
  ) {
    validateIntegrity(
      value.integrity,
      "branchLineage.integrity",
    );
  }

  validateTimestamp(
    value.createdAt,
    "branchLineage.createdAt",
  );

  if (
    value.closedAt !== undefined
  ) {
    validateTimestamp(
      value.closedAt,
      "branchLineage.closedAt",
    );
  }

  validateStringCollection(
    value.supersedes,
    "branchLineage.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "branchLineage.supersededBy",
  );

  validateRecordSemantics(
    value as unknown as
      LineageBranchRecord,
  );
}


/**
 * Non-throwing lineage branch-record guard.
 */
export function isLineageBranchRecord(
  value:
    unknown,
): value is LineageBranchRecord {
  try {
    assertLineageBranchRecord(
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
export function isLineageBranchRecordStatus(
  value:
    unknown,
): value is LineageBranchRecordStatus {
  return includesString(
    LINEAGE_BRANCH_RECORD_STATUSES,
    value,
  );
}


export function isBranchRelationKind(
  value:
    unknown,
): value is BranchRelationKind {
  return includesString(
    BRANCH_RELATION_KINDS,
    value,
  );
}


export function isBranchLineageEventKind(
  value:
    unknown,
): value is BranchLineageEventKind {
  return includesString(
    BRANCH_LINEAGE_EVENT_KINDS,
    value,
  );
}


/**
 * Return branch relationships carrying one kind.
 */
export function getBranchRelations(
  lineage:
    LineageBranchRecord,

  kind:
    BranchRelationKind,
): readonly BranchRelation[] {
  assertLineageBranchRecord(
    lineage,
  );

  if (
    !isBranchRelationKind(
      kind,
    )
  ) {
    return Object.freeze([]);
  }

  return Object.freeze(
    lineage.relations.filter(
      relation =>
        relation.kind === kind,
    ),
  );
}


/**
 * Return lineage events carrying one kind.
 */
export function getBranchLineageEvents(
  lineage:
    LineageBranchRecord,

  kind:
    BranchLineageEventKind,
): readonly BranchLineageEvent[] {
  assertLineageBranchRecord(
    lineage,
  );

  if (
    !isBranchLineageEventKind(
      kind,
    )
  ) {
    return Object.freeze([]);
  }

  return Object.freeze(
    lineage.events.filter(
      event =>
        event.kind === kind,
    ),
  );
}


/**
 * Return whether this lineage explicitly relates to another branch.
 *
 * This does not infer a transitive branch relationship.
 */
export function relatesToBranch(
  lineage:
    LineageBranchRecord,

  branchId:
    string,
): boolean {
  assertLineageBranchRecord(
    lineage,
  );

  validateRequiredString(
    branchId,
    "related branch identifier",
  );

  return lineage.relations.some(
    relation =>
      relation.branchId
      === branchId,
  );
}


/**
 * Return whether the canonical branch is presently open.
 *
 * This answers branch lifecycle only. It does not answer selection,
 * truth, authority, or execution status.
 */
export function isOpenLineageBranch(
  lineage:
    LineageBranchRecord,
): boolean {
  assertLineageBranchRecord(
    lineage,
  );

  return (
    lineage.branch.status
    === "active"
    || lineage.branch.status
    === "preserved"
  );
}


/**
 * Validate factory input.
 */
function validateCreateInput(
  input:
    CreateLineageBranchRecordInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw branchLineageError(
      "INVALID_LINEAGE_BRANCH_INPUT",
      "Lineage branch input must be an ordinary object.",
    );
  }

  assertBranchRecord(
    input.branch,
  );

  const normalized:
    LineageBranchRecord = {
      id:
        input.id,

      type:
        LINEAGE_BRANCH_RECORD_TYPE,

      status:
        input.status
        ?? "active",

      branch:
        input.branch,

      branchId:
        input.branch.id,

      branchReason:
        input.branch.reason,

      rootBranchId:
        input.rootBranchId
        ?? input.branch
          .lineage
          .rootBranchId,

      ...((
        input.parentBranchId
        ?? input.branch
          .lineage
          .parentBranchId
      ) !== undefined
        ? {
            parentBranchId:
              input.parentBranchId
              ?? input.branch
                .lineage
                .parentBranchId,
          }
        : {}),

      relations:
        (
          input.relations
          ?? []
        ).map(
          relation => ({
            ...relation,

            evidenceIds:
              relation.evidenceIds
              ?? [],
          }),
        ),

      events:
        (
          input.events
          ?? []
        ).map(
          event => ({
            ...event,

            relatedBranchIds:
              event.relatedBranchIds
              ?? [],

            evidenceIds:
              event.evidenceIds
              ?? [],

            unknowns:
              event.unknowns
              ?? [],

            conflicts:
              event.conflicts
              ?? [],
          }),
        ),

      lineageRecordIds:
        input.lineageRecordIds
        ?? [
          input.branch
            .lineage
            .recordId,
        ],

      transitionRecordIds:
        input.transitionRecordIds
        ?? [],

      references:
        input.references
        ?? [],

      evidenceIds:
        input.evidenceIds
        ?? [],

      conflicts:
        input.conflicts
        ?? [],

      unknowns:
        input.unknowns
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

      createdAt:
        input.createdAt,

      ...(input.closedAt
        !== undefined
        ? {
            closedAt:
              input.closedAt,
          }
        : {}),

      supersedes:
        input.supersedes
        ?? [],

      supersededBy:
        input.supersededBy
        ?? [],
    };

  assertLineageBranchRecord(
    normalized,
  );
}


/**
 * Validate branch relationships.
 */
function validateRelations(
  value:
    unknown,
): asserts value is readonly BranchRelation[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw branchLineageError(
      "INVALID_BRANCH_RELATIONS",
      "Branch relations must be an array.",
      "branchLineage.relations",
    );
  }

  const keys:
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
      throw branchLineageError(
        "INVALID_BRANCH_RELATION",
        "Branch relation must be an ordinary object.",
        "branchLineage.relations",
      );
    }

    validateRequiredString(
      relation.branchId,
      "branchLineage.relations.branchId",
    );

    if (
      !isBranchRelationKind(
        relation.kind,
      )
    ) {
      throw branchLineageError(
        "INVALID_BRANCH_RELATION_KIND",
        "Branch relation has an unsupported kind.",
        "branchLineage.relations.kind",
      );
    }

    if (
      relation.transitionId
      !== undefined
    ) {
      validateRequiredString(
        relation.transitionId,
        "branchLineage.relations.transitionId",
      );
    }

    validateStringCollection(
      relation.evidenceIds,
      "branchLineage.relations.evidenceIds",
    );

    keys.push(
      [
        relation.kind,
        relation.branchId,
        relation.transitionId
        ?? "",
      ].join(
        "::",
      ),
    );
  }

  assertUniqueStrings(
    keys,
    "branchLineage.relations",
  );
}


/**
 * Validate branch-lineage events.
 */
function validateEvents(
  value:
    unknown,
): asserts value is readonly BranchLineageEvent[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw branchLineageError(
      "INVALID_BRANCH_LINEAGE_EVENTS",
      "Branch lineage events must be an array.",
      "branchLineage.events",
    );
  }

  const identifiers:
    string[] = [];

  let previousTime:
    number | undefined;

  for (
    const event
    of value
  ) {
    if (
      !isOrdinaryRecord(
        event,
      )
    ) {
      throw branchLineageError(
        "INVALID_BRANCH_LINEAGE_EVENT",
        "Branch lineage event must be an ordinary object.",
        "branchLineage.events",
      );
    }

    validateRequiredString(
      event.id,
      "branchLineage.events.id",
    );

    if (
      !isBranchLineageEventKind(
        event.kind,
      )
    ) {
      throw branchLineageError(
        "INVALID_BRANCH_LINEAGE_EVENT_KIND",
        "Branch lineage event has an unsupported kind.",
        "branchLineage.events.kind",
      );
    }

    if (
      !isBranchStatus(
        event.branchStatus,
      )
    ) {
      throw branchLineageError(
        "INVALID_BRANCH_EVENT_STATUS",
        "Branch lineage event has an unsupported branch status.",
        "branchLineage.events.branchStatus",
      );
    }

    validateTimestamp(
      event.occurredAt,
      "branchLineage.events.occurredAt",
    );

    const eventTime =
      Date.parse(
        event.occurredAt,
      );

    if (
      previousTime !== undefined
      && eventTime < previousTime
    ) {
      throw branchLineageError(
        "OUT_OF_ORDER_BRANCH_EVENTS",
        "Branch lineage events must be declared in nondecreasing temporal order.",
        "branchLineage.events",
      );
    }

    previousTime =
      eventTime;

    if (
      event.operationId
      !== undefined
    ) {
      validateRequiredString(
        event.operationId,
        "branchLineage.events.operationId",
      );
    }

    if (
      event.contextId
      !== undefined
    ) {
      validateRequiredString(
        event.contextId,
        "branchLineage.events.contextId",
      );
    }

    if (
      event.transitionId
      !== undefined
    ) {
      validateRequiredString(
        event.transitionId,
        "branchLineage.events.transitionId",
      );
    }

    validateStringCollection(
      event.relatedBranchIds,
      "branchLineage.events.relatedBranchIds",
    );

    validateStringCollection(
      event.evidenceIds,
      "branchLineage.events.evidenceIds",
    );

    validateStringCollection(
      event.unknowns,
      "branchLineage.events.unknowns",
    );

    validateStringCollection(
      event.conflicts,
      "branchLineage.events.conflicts",
    );

    if (
      event.rationale !== undefined
    ) {
      validateRequiredString(
        event.rationale,
        "branchLineage.events.rationale",
      );
    }

    identifiers.push(
      event.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "branchLineage.events",
  );
}


/**
 * Validate cross-field semantics.
 */
function validateRecordSemantics(
  record:
    LineageBranchRecord,
): void {
  if (
    record.id === record.branchId
  ) {
    throw branchLineageError(
      "BRANCH_LINEAGE_ID_COLLISION",
      "Lineage branch record and canonical branch require distinct identities.",
      "branchLineage.id",
      [
        record.id,
      ],
    );
  }

  if (
    record.branchId
    !== record.branch.id
  ) {
    throw branchLineageError(
      "BRANCH_ID_MISMATCH",
      "Lineage branch identity must match the canonical branch.",
      "branchLineage.branchId",
    );
  }

  if (
    record.branchReason
    !== record.branch.reason
  ) {
    throw branchLineageError(
      "BRANCH_REASON_MISMATCH",
      "Lineage branch reason must match the canonical branch.",
      "branchLineage.branchReason",
    );
  }

  if (
    record.rootBranchId
    !== record.branch
      .lineage
      .rootBranchId
  ) {
    throw branchLineageError(
      "BRANCH_ROOT_MISMATCH",
      "Lineage branch root must match the canonical branch lineage.",
      "branchLineage.rootBranchId",
    );
  }

  if (
    record.parentBranchId
    !== record.branch
      .lineage
      .parentBranchId
  ) {
    throw branchLineageError(
      "BRANCH_PARENT_MISMATCH",
      "Lineage branch parent must match the canonical branch lineage.",
      "branchLineage.parentBranchId",
    );
  }

  if (
    record.parentBranchId
    !== undefined
    && !record.relations.some(
      relation =>
        relation.kind === "parent"
        && relation.branchId
        === record.parentBranchId,
    )
  ) {
    throw branchLineageError(
      "PARENT_BRANCH_RELATION_MISSING",
      "The immediate parent branch requires an explicit parent relation.",
      "branchLineage.relations",
      [
        record.parentBranchId,
      ],
    );
  }

  if (
    record.relations.some(
      relation =>
        relation.branchId
        === record.branchId,
    )
  ) {
    throw branchLineageError(
      "SELF_REFERENTIAL_BRANCH_RELATION",
      "A branch cannot relate to itself.",
      "branchLineage.relations",
      [
        record.branchId,
      ],
    );
  }

  if (
    record.events.some(
      event =>
        event.relatedBranchIds
          .includes(
            record.branchId,
          ),
    )
  ) {
    throw branchLineageError(
      "SELF_REFERENTIAL_BRANCH_EVENT",
      "A branch event cannot identify its own branch as a related branch.",
      "branchLineage.events",
      [
        record.branchId,
      ],
    );
  }

  if (
    !record.lineageRecordIds
      .includes(
        record.branch
          .lineage
          .recordId,
      )
  ) {
    throw branchLineageError(
      "CANONICAL_LINEAGE_RECORD_MISSING",
      "The canonical branch lineage record must remain referenced.",
      "branchLineage.lineageRecordIds",
      [
        record.branch
          .lineage
          .recordId,
      ],
    );
  }

  if (
    record.supersedes.includes(
      record.id,
    )
    || record.supersededBy
      .includes(
        record.id,
      )
  ) {
    throw branchLineageError(
      "SELF_SUPERSESSION",
      "A lineage branch record cannot supersede itself.",
      "branchLineage",
      [
        record.id,
      ],
    );
  }

  assertNoOverlap(
    record.supersedes,
    record.supersededBy,
    "A lineage branch record cannot both supersede and be superseded by the same record.",
    "branchLineage",
  );

  if (
    record.status === "superseded"
    && record.supersededBy
      .length === 0
  ) {
    throw branchLineageError(
      "SUPERSEDED_BRANCH_LINEAGE_WITHOUT_SUCCESSOR",
      "A superseded lineage branch record must identify a successor.",
      "branchLineage.supersededBy",
    );
  }

  if (
    record.status !== "superseded"
    && record.supersededBy
      .length > 0
  ) {
    throw branchLineageError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only a superseded lineage branch record may identify a successor.",
      "branchLineage.status",
    );
  }

  if (
    (
      record.status === "active"
      || record.status
      === "preserved"
    )
    && record.closedAt
    !== undefined
  ) {
    throw branchLineageError(
      "OPEN_BRANCH_LINEAGE_WITH_CLOSURE",
      "Active or preserved branch lineage cannot carry a closure timestamp.",
      "branchLineage.closedAt",
    );
  }

  if (
    (
      record.status === "superseded"
      || record.status
      === "historical"
    )
    && record.closedAt
    === undefined
  ) {
    throw branchLineageError(
      "CLOSED_BRANCH_LINEAGE_WITHOUT_TIMESTAMP",
      "Superseded or historical branch lineage requires a closure timestamp.",
      "branchLineage.closedAt",
    );
  }

  if (
    record.closedAt !== undefined
    && Date.parse(
      record.closedAt,
    ) < Date.parse(
      record.createdAt,
    )
  ) {
    throw branchLineageError(
      "BRANCH_LINEAGE_CLOSED_BEFORE_CREATION",
      "Branch-lineage closure cannot precede creation.",
      "branchLineage.closedAt",
    );
  }

  for (
    const event
    of record.events
  ) {
    if (
      Date.parse(
        event.occurredAt,
      ) < Date.parse(
        record.createdAt,
      )
    ) {
      throw branchLineageError(
        "BRANCH_EVENT_BEFORE_LINEAGE_CREATION",
        "Branch-lineage event cannot precede lineage-record creation.",
        "branchLineage.events.occurredAt",
        [
          event.id,
        ],
      );
    }
  }

  const latestEvent =
    record.events.at(-1);

  if (
    latestEvent !== undefined
    && latestEvent.branchStatus
    !== record.branch.status
  ) {
    throw branchLineageError(
      "LATEST_BRANCH_EVENT_STATUS_MISMATCH",
      "The latest branch-lineage event must agree with the canonical branch status.",
      "branchLineage.events",
      [
        latestEvent.id,
      ],
    );
  }
}


/**
 * Freeze one branch-lineage event.
 */
function freezeEvent(
  value:
    CreateBranchLineageEventInput,
): BranchLineageEvent {
  return Object.freeze({
    id:
      value.id,

    kind:
      value.kind,

    branchStatus:
      value.branchStatus,

    occurredAt:
      value.occurredAt,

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

    ...(value.transitionId
      !== undefined
      ? {
          transitionId:
            value.transitionId,
        }
      : {}),

    relatedBranchIds:
      frozenStrings(
        value.relatedBranchIds
        ?? [],
      ),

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
 * Validate lineage attribution.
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
    throw branchLineageError(
      "INVALID_BRANCH_LINEAGE_ATTRIBUTION",
      "Branch-lineage attribution must be an ordinary object.",
      "branchLineage.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "branchLineage.attribution.observerContextId",
  );

  if (
    value.operationId
    !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "branchLineage.attribution.operationId",
    );
  }

  if (
    value.contextId
    !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "branchLineage.attribution.contextId",
    );
  }
}


/**
 * Validate optional integrity metadata.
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
    throw branchLineageError(
      "INVALID_BRANCH_LINEAGE_INTEGRITY",
      "Branch-lineage integrity must be an ordinary object.",
      path,
    );
  }

  if (
    !isLineageIntegrityAlgorithm(
      value.algorithm,
    )
  ) {
    throw branchLineageError(
      "INVALID_BRANCH_LINEAGE_INTEGRITY_ALGORITHM",
      "Branch-lineage integrity has an unsupported algorithm.",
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
    throw branchLineageError(
      "INVALID_BRANCH_LINEAGE_INTEGRITY_DIGEST",
      "Integrity digest does not match the declared algorithm.",
      `${path}.digest`,
    );
  }
}


/**
 * Freeze attribution.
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
 * Stable lineage-reference identity.
 */
function createReferenceKey(
  reference:
    LineageReference,
): string {
  return [
    reference.kind,
    reference.id,
    reference.relation,
    reference.recordType
    ?? "",
    reference.branchId
    ?? "",
    reference.transitionId
    ?? "",
  ].join(
    "::",
  );
}


/**
 * Branch-lineage error vocabulary.
 *
 * These failures represent malformed lineage structure.
 *
 * They do not mean:
 *
 *   - a branch is false;
 *   - a branch should be selected;
 *   - a rejected branch should be erased;
 *   - a merged branch has no historical identity;
 *   - a parent branch caused its child;
 *   - an observer lacked authority.
 */
export type LineageBranchRecordErrorCode =
  | "INVALID_LINEAGE_BRANCH_INPUT"
  | "INVALID_LINEAGE_BRANCH_RECORD"
  | "INVALID_LINEAGE_BRANCH_RECORD_TYPE"
  | "INVALID_LINEAGE_BRANCH_RECORD_STATUS"
  | "INVALID_LINEAGE_BRANCH_REASON"
  | "INVALID_BRANCH_RELATIONS"
  | "INVALID_BRANCH_RELATION"
  | "INVALID_BRANCH_RELATION_KIND"
  | "INVALID_BRANCH_LINEAGE_EVENTS"
  | "INVALID_BRANCH_LINEAGE_EVENT"
  | "INVALID_BRANCH_LINEAGE_EVENT_KIND"
  | "INVALID_BRANCH_EVENT_STATUS"
  | "OUT_OF_ORDER_BRANCH_EVENTS"
  | "INVALID_LINEAGE_BRANCH_REFERENCES"
  | "INVALID_BRANCH_LINEAGE_ATTRIBUTION"
  | "INVALID_BRANCH_LINEAGE_INTEGRITY"
  | "INVALID_BRANCH_LINEAGE_INTEGRITY_ALGORITHM"
  | "INVALID_BRANCH_LINEAGE_INTEGRITY_DIGEST"
  | "BRANCH_LINEAGE_ID_COLLISION"
  | "BRANCH_ID_MISMATCH"
  | "BRANCH_REASON_MISMATCH"
  | "BRANCH_ROOT_MISMATCH"
  | "BRANCH_PARENT_MISMATCH"
  | "PARENT_BRANCH_RELATION_MISSING"
  | "SELF_REFERENTIAL_BRANCH_RELATION"
  | "SELF_REFERENTIAL_BRANCH_EVENT"
  | "CANONICAL_LINEAGE_RECORD_MISSING"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_BRANCH_LINEAGE_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "OPEN_BRANCH_LINEAGE_WITH_CLOSURE"
  | "CLOSED_BRANCH_LINEAGE_WITHOUT_TIMESTAMP"
  | "BRANCH_LINEAGE_CLOSED_BEFORE_CREATION"
  | "BRANCH_EVENT_BEFORE_LINEAGE_CREATION"
  | "LATEST_BRANCH_EVENT_STATUS_MISMATCH"
  | "INVALID_BRANCH_LINEAGE_TIMESTAMP"
  | "INVALID_BRANCH_LINEAGE_VALUE"
  | "DUPLICATE_BRANCH_LINEAGE_VALUE"
  | "OVERLAPPING_BRANCH_LINEAGE_VALUES";


export interface LineageBranchRecordErrorOptions {
  readonly code:
    LineageBranchRecordErrorCode;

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
 * Canonical branch-lineage structural failure.
 */
export class LineageBranchRecordError
  extends Error {

  readonly code:
    LineageBranchRecordErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      LineageBranchRecordErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "LineageBranchRecordError";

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
 * Construct a bounded branch-lineage error.
 */
function branchLineageError(
  code:
    LineageBranchRecordErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): LineageBranchRecordError {
  return new LineageBranchRecordError({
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
    throw branchLineageError(
      "INVALID_BRANCH_LINEAGE_VALUE",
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
    throw branchLineageError(
      "INVALID_BRANCH_LINEAGE_VALUE",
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
    throw branchLineageError(
      "INVALID_BRANCH_LINEAGE_TIMESTAMP",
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
    throw branchLineageError(
      "DUPLICATE_BRANCH_LINEAGE_VALUE",
      `${path} contains duplicate values.`,
      path,
      duplicates,
    );
  }
}


/**
 * Ensure collections do not overlap.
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
    throw branchLineageError(
      "OVERLAPPING_BRANCH_LINEAGE_VALUES",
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
 * Return an immutable de-duplicated string collection.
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
 * Freeze ordinary branch-lineage-owned values.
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
