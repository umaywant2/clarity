/**
 * NIMMS / SAI
 * Canonical structural lineage.
 *
 * A LineageRecord preserves attributable structural provenance for one
 * subject without rewriting the subject or its history.
 *
 * It records:
 *
 *   - the subject whose provenance is described;
 *   - the operation and context that produced the subject;
 *   - explicit references to source structures;
 *   - typed relationships to those structures;
 *   - observer and temporal attribution;
 *   - branch and transition references;
 *   - evidence, conflicts, and unknowns;
 *   - optional integrity metadata.
 *
 * A lineage record may describe:
 *
 *   - derivation;
 *   - import;
 *   - generation;
 *   - observation;
 *   - evaluation;
 *   - correction;
 *   - selection;
 *   - rejection;
 *   - reconciliation;
 *   - branching;
 *   - stabilization;
 *   - recall;
 *   - supersession.
 *
 * It does NOT:
 *
 *   - mutate the subject;
 *   - mutate any referenced record;
 *   - delete historical structure;
 *   - infer causation from sequence;
 *   - infer authority from authorship;
 *   - infer truth from provenance;
 *   - create a branch record;
 *   - create a transition record;
 *   - apply supersession;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   lineage         != truth
 *   source          != cause
 *   parent          != owner
 *   observer        != authority
 *   earlier         != causal
 *   derived         != copied
 *   generated       != observed
 *   recalled        != recreated
 *   superseded      != erased
 *   append-only     != immutable interpretation
 *   reference       != embedded record
 */

import type {
  SaiOperatorName,
  SaiRecordType,
} from "../vocabulary";

import {
  isSaiOperatorName,
  isSaiRecordType,
} from "../vocabulary";


/**
 * Structural discriminator.
 *
 * LineageRecord is provenance context rather than a canonical SaiRecord.
 */
export const LINEAGE_RECORD_TYPE =
  "lineage-record" as const;


/**
 * Lineage record identity.
 *
 * Kept as a named alias so branded identifiers may be introduced later
 * without changing consumers.
 */
export type LineageRecordId =
  string;


/**
 * Lineage lifecycle.
 *
 * `active`
 *     Current lineage record for its subject.
 *
 * `preserved`
 *     Retained as attributable history without being the active lineage
 *     representation.
 *
 * `superseded`
 *     Replaced by a later lineage record.
 *
 * `historical`
 *     Explicitly retained as historical provenance.
 *
 * A lifecycle change creates a new immutable representation. It does not
 * mutate or erase an earlier record.
 */
export const LINEAGE_RECORD_STATUSES =
  Object.freeze([
    "active",
    "preserved",
    "superseded",
    "historical",
  ] as const);


export type LineageRecordStatus =
  typeof LINEAGE_RECORD_STATUSES[number];


/**
 * Relationship between the lineage subject and a referenced structure.
 *
 * These values describe structural provenance only. They do not prove
 * causation, correctness, ownership, or authority.
 */
export const LINEAGE_RELATIONS =
  Object.freeze([
    "derived-from",
    "imported-from",
    "generated-from",
    "observed-from",
    "evaluated-from",
    "corrected-from",
    "selected-from",
    "rejected-from",
    "reconciled-from",
    "resolved-from",
    "stabilized-from",
    "recalled-from",
    "branches-from",
    "transitioned-from",
    "supersedes",
    "references",
    "supports",
    "opposes",
  ] as const);


export type LineageRelation =
  typeof LINEAGE_RELATIONS[number];


/**
 * Kind of structure referenced by lineage.
 *
 * `record`
 *     Canonical SAI record.
 *
 * `lineage`
 *     Another lineage record.
 *
 * `operation`
 *     Structural operation identity.
 *
 * `context`
 *     Kernel or observer context identity.
 *
 * `evidence`
 *     Evidence reference.
 *
 * `branch`
 *     Branch identity.
 *
 * `transition`
 *     Transition identity.
 *
 * `regime`
 *     Regime identity.
 *
 * `external`
 *     Attributable structure outside the SAI record vocabulary.
 */
export const LINEAGE_REFERENCE_KINDS =
  Object.freeze([
    "record",
    "lineage",
    "operation",
    "context",
    "evidence",
    "branch",
    "transition",
    "regime",
    "external",
  ] as const);


export type LineageReferenceKind =
  typeof LINEAGE_REFERENCE_KINDS[number];


/**
 * Integrity algorithm associated with one reference or lineage record.
 *
 * Integrity metadata verifies supplied bytes or identifiers only. It
 * does not establish semantic truth.
 */
export const LINEAGE_INTEGRITY_ALGORITHMS =
  Object.freeze([
    "sha256",
    "sha384",
    "sha512",
  ] as const);


export type LineageIntegrityAlgorithm =
  typeof LINEAGE_INTEGRITY_ALGORITHMS[number];


/**
 * Optional integrity information.
 */
export interface LineageIntegrity {
  readonly algorithm:
    LineageIntegrityAlgorithm;

  readonly digest:
    string;
}


/**
 * One explicit lineage reference.
 *
 * A reference identifies related structure without embedding or
 * rewriting that structure.
 */
export interface LineageReference {
  readonly id:
    string;

  readonly kind:
    LineageReferenceKind;

  /**
   * Canonical SAI record type when kind is "record".
   */
  readonly recordType?:
    SaiRecordType;

  readonly relation:
    LineageRelation;

  /**
   * Branch occupied by the referenced structure, when known.
   */
  readonly branchId?:
    string;

  /**
   * Transition associated with the reference, when known.
   */
  readonly transitionId?:
    string;

  /**
   * Human- or system-readable source locator.
   *
   * This value is attribution only. The lineage module does not retrieve
   * or dereference it.
   */
  readonly source?:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly integrity?:
    LineageIntegrity;
}


/**
 * Partial reference input accepted by createLineageRecord().
 */
export interface CreateLineageReferenceInput {
  readonly id:
    string;

  readonly kind:
    LineageReferenceKind;

  readonly recordType?:
    SaiRecordType;

  readonly relation:
    LineageRelation;

  readonly branchId?:
    string;

  readonly transitionId?:
    string;

  readonly source?:
    string;

  readonly evidenceIds?:
    readonly string[];

  readonly integrity?:
    LineageIntegrity;
}


/**
 * Subject whose provenance is described.
 */
export interface LineageSubject {
  readonly id:
    string;

  readonly type?:
    SaiRecordType;

  /**
   * Optional external or application-level structural reference.
   */
  readonly reference?:
    string;
}


/**
 * Operation attribution.
 *
 * Operator identity records which structural operator produced or
 * transformed the subject. It does not grant authority to that operator.
 */
export interface LineageOperation {
  readonly id:
    string;

  readonly operator?:
    SaiOperatorName;

  readonly contextId?:
    string;

  readonly requestId?:
    string;
}


/**
 * Observer attribution.
 *
 * The lineage module deliberately retains observer context by identity
 * rather than duplicating the complete observer structure.
 */
export interface LineageAttribution {
  readonly observerContextId:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;
}


/**
 * Canonical immutable lineage record.
 */
export interface LineageRecord {
  readonly id:
    LineageRecordId;

  readonly type:
    typeof LINEAGE_RECORD_TYPE;

  readonly status:
    LineageRecordStatus;

  readonly subject:
    LineageSubject;

  readonly operation?:
    LineageOperation;

  /**
   * Explicit structural provenance references.
   *
   * Collection ordering is retained as declared. Ordering is not treated
   * as causal priority.
   */
  readonly references:
    readonly LineageReference[];

  /**
   * Optional active branch associated with the subject.
   */
  readonly branchId?:
    string;

  /**
   * Branches intentionally retained as alternatives.
   */
  readonly preservedBranchIds:
    readonly string[];

  /**
   * Transition records associated with the subject's history.
   */
  readonly transitionIds:
    readonly string[];

  /**
   * Earlier lineage records superseded by this lineage record.
   */
  readonly supersedes:
    readonly LineageRecordId[];

  /**
   * Later lineage records that supersede this lineage record.
   *
   * This collection is present only on a newly constructed historical
   * representation. Existing records are never mutated in place.
   */
  readonly supersededBy:
    readonly LineageRecordId[];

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
}


/**
 * Input accepted by createLineageRecord().
 */
export interface CreateLineageRecordInput {
  readonly id:
    LineageRecordId;

  readonly status?:
    LineageRecordStatus;

  readonly subject:
    LineageSubject;

  readonly operation?:
    LineageOperation;

  readonly references?:
    readonly CreateLineageReferenceInput[];

  readonly branchId?:
    string;

  readonly preservedBranchIds?:
    readonly string[];

  readonly transitionIds?:
    readonly string[];

  readonly supersedes?:
    readonly LineageRecordId[];

  readonly supersededBy?:
    readonly LineageRecordId[];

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
}


/**
 * Create one canonical immutable lineage record.
 *
 * The factory copies and freezes application-owned collections. It does
 * not retrieve references, mutate subjects, create branches, create
 * transitions, or apply supersession.
 */
export function createLineageRecord(
  input:
    CreateLineageRecordInput,
): LineageRecord {
  validateLineageRecordInput(
    input,
  );

  const references =
    Object.freeze(
      (
        input.references
        ?? []
      ).map(
        reference =>
          freezeLineageReference(
            reference,
          ),
      ),
    );

  const lineage:
    LineageRecord = {
      id:
        input.id,

      type:
        LINEAGE_RECORD_TYPE,

      status:
        input.status
        ?? "active",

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

      ...(input.operation
        !== undefined
        ? {
            operation:
              freezeOperation(
                input.operation,
              ),
          }
        : {}),

      references,

      ...(input.branchId
        !== undefined
        ? {
            branchId:
              input.branchId,
          }
        : {}),

      preservedBranchIds:
        frozenStrings(
          input.preservedBranchIds
          ?? [],
        ),

      transitionIds:
        frozenStrings(
          input.transitionIds
          ?? [],
        ),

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

      evidenceIds:
        uniqueStrings([
          ...(input.evidenceIds
            ?? []),

          ...references.flatMap(
            reference =>
              reference.evidenceIds,
          ),
        ]),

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
    };

  assertLineageRecord(
    lineage,
  );

  return deepFreeze(
    lineage,
  );
}


/**
 * Validate a lineage record crossing serialization, repository,
 * composition, or test boundaries.
 */
export function assertLineageRecord(
  value:
    unknown,
): asserts value is LineageRecord {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_RECORD",
      "Lineage record must be an ordinary object.",
    );
  }

  if (
    value.type !== LINEAGE_RECORD_TYPE
  ) {
    throw lineageError(
      "INVALID_LINEAGE_RECORD_TYPE",
      "Lineage record has an invalid type discriminator.",
      "lineage.type",
    );
  }

  validateRequiredString(
    value.id,
    "lineage.id",
  );

  if (
    !isLineageRecordStatus(
      value.status,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_RECORD_STATUS",
      "Lineage record has an unsupported lifecycle status.",
      "lineage.status",
    );
  }

  validateSubject(
    value.subject,
  );

  if (
    value.operation !== undefined
  ) {
    validateOperation(
      value.operation,
    );
  }

  if (
    !Array.isArray(
      value.references,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_REFERENCES",
      "Lineage references must be an array.",
      "lineage.references",
    );
  }

  const referenceKeys:
    string[] = [];

  for (
    const reference
    of value.references
  ) {
    validateLineageReference(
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
    "lineage.references",
  );

  if (
    value.branchId !== undefined
  ) {
    validateRequiredString(
      value.branchId,
      "lineage.branchId",
    );
  }

  validateStringCollection(
    value.preservedBranchIds,
    "lineage.preservedBranchIds",
  );

  validateStringCollection(
    value.transitionIds,
    "lineage.transitionIds",
  );

  validateStringCollection(
    value.supersedes,
    "lineage.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "lineage.supersededBy",
  );

  validateStringCollection(
    value.evidenceIds,
    "lineage.evidenceIds",
  );

  validateStringCollection(
    value.conflicts,
    "lineage.conflicts",
  );

  validateStringCollection(
    value.unknowns,
    "lineage.unknowns",
  );

  validateStringCollection(
    value.labels,
    "lineage.labels",
  );

  validateAttribution(
    value.attribution,
  );

  if (
    value.integrity !== undefined
  ) {
    validateIntegrity(
      value.integrity,
      "lineage.integrity",
    );
  }

  validateTimestamp(
    value.createdAt,
    "lineage.createdAt",
  );

  validateLineageSemantics(
    value as unknown as
      LineageRecord,
  );
}


/**
 * Non-throwing lineage-record guard.
 */
export function isLineageRecord(
  value:
    unknown,
): value is LineageRecord {
  try {
    assertLineageRecord(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate one lineage reference independently.
 */
export function assertLineageReference(
  value:
    unknown,
): asserts value is LineageReference {
  validateLineageReference(
    value,
  );
}


/**
 * Non-throwing lineage-reference guard.
 */
export function isLineageReference(
  value:
    unknown,
): value is LineageReference {
  try {
    assertLineageReference(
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
export function isLineageRecordStatus(
  value:
    unknown,
): value is LineageRecordStatus {
  return includesString(
    LINEAGE_RECORD_STATUSES,
    value,
  );
}


export function isLineageRelation(
  value:
    unknown,
): value is LineageRelation {
  return includesString(
    LINEAGE_RELATIONS,
    value,
  );
}


export function isLineageReferenceKind(
  value:
    unknown,
): value is LineageReferenceKind {
  return includesString(
    LINEAGE_REFERENCE_KINDS,
    value,
  );
}


export function isLineageIntegrityAlgorithm(
  value:
    unknown,
): value is LineageIntegrityAlgorithm {
  return includesString(
    LINEAGE_INTEGRITY_ALGORITHMS,
    value,
  );
}


/**
 * Return every reference carrying one relation.
 */
export function getLineageReferencesByRelation(
  lineage:
    LineageRecord,

  relation:
    LineageRelation,
): readonly LineageReference[] {
  assertLineageRecord(
    lineage,
  );

  if (
    !isLineageRelation(
      relation,
    )
  ) {
    return Object.freeze([]);
  }

  return Object.freeze(
    lineage.references.filter(
      reference =>
        reference.relation
        === relation,
    ),
  );
}


/**
 * Return every reference of one structural kind.
 */
export function getLineageReferencesByKind(
  lineage:
    LineageRecord,

  kind:
    LineageReferenceKind,
): readonly LineageReference[] {
  assertLineageRecord(
    lineage,
  );

  if (
    !isLineageReferenceKind(
      kind,
    )
  ) {
    return Object.freeze([]);
  }

  return Object.freeze(
    lineage.references.filter(
      reference =>
        reference.kind === kind,
    ),
  );
}


/**
 * Return whether lineage explicitly references one structure.
 *
 * This answers reference presence only. It does not infer indirect
 * ancestry.
 */
export function referencesLineageStructure(
  lineage:
    LineageRecord,

  identifier:
    string,
): boolean {
  assertLineageRecord(
    lineage,
  );

  validateRequiredString(
    identifier,
    "lineage reference identifier",
  );

  return lineage.references.some(
    reference =>
      reference.id === identifier,
  );
}


/**
 * Return directly referenced parent-like structures.
 *
 * This helper deliberately does not traverse a repository or infer a
 * transitive graph.
 */
export function getDirectLineageAncestors(
  lineage:
    LineageRecord,
): readonly LineageReference[] {
  assertLineageRecord(
    lineage,
  );

  const ancestorRelations:
    ReadonlySet<LineageRelation> =
    new Set([
      "derived-from",
      "imported-from",
      "generated-from",
      "observed-from",
      "evaluated-from",
      "corrected-from",
      "selected-from",
      "rejected-from",
      "reconciled-from",
      "resolved-from",
      "stabilized-from",
      "recalled-from",
      "branches-from",
      "transitioned-from",
    ]);

  return Object.freeze(
    lineage.references.filter(
      reference =>
        ancestorRelations.has(
          reference.relation,
        ),
    ),
  );
}


/**
 * Validate factory input through the canonical assertion boundary.
 */
function validateLineageRecordInput(
  input:
    CreateLineageRecordInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_INPUT",
      "Lineage record input must be an ordinary object.",
    );
  }

  const normalized:
    LineageRecord = {
      id:
        input.id,

      type:
        LINEAGE_RECORD_TYPE,

      status:
        input.status
        ?? "active",

      subject:
        input.subject,

      ...(input.operation
        !== undefined
        ? {
            operation:
              input.operation,
          }
        : {}),

      references:
        (
          input.references
          ?? []
        ).map(
          reference => ({
            ...reference,

            evidenceIds:
              reference.evidenceIds
              ?? [],
          }),
        ),

      ...(input.branchId
        !== undefined
        ? {
            branchId:
              input.branchId,
          }
        : {}),

      preservedBranchIds:
        input.preservedBranchIds
        ?? [],

      transitionIds:
        input.transitionIds
        ?? [],

      supersedes:
        input.supersedes
        ?? [],

      supersededBy:
        input.supersededBy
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
    };

  assertLineageRecord(
    normalized,
  );
}


/**
 * Validate the lineage subject.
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
    throw lineageError(
      "INVALID_LINEAGE_SUBJECT",
      "Lineage subject must be an ordinary object.",
      "lineage.subject",
    );
  }

  validateRequiredString(
    value.id,
    "lineage.subject.id",
  );

  if (
    value.type !== undefined
    && !isSaiRecordType(
      value.type,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_SUBJECT_TYPE",
      "Lineage subject has an unsupported record type.",
      "lineage.subject.type",
    );
  }

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "lineage.subject.reference",
    );
  }
}


/**
 * Validate operation attribution.
 */
function validateOperation(
  value:
    unknown,
): asserts value is LineageOperation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_OPERATION",
      "Lineage operation must be an ordinary object.",
      "lineage.operation",
    );
  }

  validateRequiredString(
    value.id,
    "lineage.operation.id",
  );

  if (
    value.operator !== undefined
    && !isSaiOperatorName(
      value.operator,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_OPERATOR",
      "Lineage operation has an unsupported operator.",
      "lineage.operation.operator",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "lineage.operation.contextId",
    );
  }

  if (
    value.requestId !== undefined
  ) {
    validateRequiredString(
      value.requestId,
      "lineage.operation.requestId",
    );
  }
}


/**
 * Validate one reference.
 */
function validateLineageReference(
  value:
    unknown,
): asserts value is LineageReference {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_REFERENCE",
      "Lineage reference must be an ordinary object.",
      "lineage.references",
    );
  }

  validateRequiredString(
    value.id,
    "lineage.references.id",
  );

  if (
    !isLineageReferenceKind(
      value.kind,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_REFERENCE_KIND",
      "Lineage reference has an unsupported kind.",
      "lineage.references.kind",
    );
  }

  if (
    !isLineageRelation(
      value.relation,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_RELATION",
      "Lineage reference has an unsupported relationship.",
      "lineage.references.relation",
    );
  }

  if (
    value.recordType !== undefined
    && !isSaiRecordType(
      value.recordType,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_REFERENCE_RECORD_TYPE",
      "Lineage reference has an unsupported record type.",
      "lineage.references.recordType",
    );
  }

  if (
    value.kind === "record"
    && value.recordType === undefined
  ) {
    throw lineageError(
      "RECORD_REFERENCE_WITHOUT_TYPE",
      "A record lineage reference requires a canonical record type.",
      "lineage.references.recordType",
      [
        value.id as string,
      ],
    );
  }

  if (
    value.kind !== "record"
    && value.recordType !== undefined
  ) {
    throw lineageError(
      "NONRECORD_REFERENCE_WITH_RECORD_TYPE",
      "Only a record lineage reference may declare a record type.",
      "lineage.references.recordType",
      [
        value.id as string,
      ],
    );
  }

  if (
    value.branchId !== undefined
  ) {
    validateRequiredString(
      value.branchId,
      "lineage.references.branchId",
    );
  }

  if (
    value.transitionId !== undefined
  ) {
    validateRequiredString(
      value.transitionId,
      "lineage.references.transitionId",
    );
  }

  if (
    value.source !== undefined
  ) {
    validateRequiredString(
      value.source,
      "lineage.references.source",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "lineage.references.evidenceIds",
  );

  if (
    value.integrity !== undefined
  ) {
    validateIntegrity(
      value.integrity,
      "lineage.references.integrity",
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
    throw lineageError(
      "INVALID_LINEAGE_ATTRIBUTION",
      "Lineage attribution must be an ordinary object.",
      "lineage.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "lineage.attribution.observerContextId",
  );

  if (
    value.operationId !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "lineage.attribution.operationId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "lineage.attribution.contextId",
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
    throw lineageError(
      "INVALID_LINEAGE_INTEGRITY",
      "Lineage integrity metadata must be an ordinary object.",
      path,
    );
  }

  if (
    !isLineageIntegrityAlgorithm(
      value.algorithm,
    )
  ) {
    throw lineageError(
      "INVALID_LINEAGE_INTEGRITY_ALGORITHM",
      "Lineage integrity metadata has an unsupported algorithm.",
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
    throw lineageError(
      "INVALID_LINEAGE_INTEGRITY_DIGEST",
      `${path}.digest does not match the declared algorithm.`,
      `${path}.digest`,
    );
  }
}


/**
 * Validate cross-field lineage semantics.
 */
function validateLineageSemantics(
  lineage:
    LineageRecord,
): void {
  if (
    lineage.subject.id === lineage.id
  ) {
    throw lineageError(
      "LINEAGE_SUBJECT_ID_COLLISION",
      "Lineage record and subject must have distinct identifiers.",
      "lineage.subject.id",
      [
        lineage.id,
      ],
    );
  }

  if (
    lineage.references.some(
      reference =>
        reference.kind === "lineage"
        && reference.id
        === lineage.id,
    )
  ) {
    throw lineageError(
      "SELF_REFERENTIAL_LINEAGE",
      "A lineage record cannot reference itself.",
      "lineage.references",
      [
        lineage.id,
      ],
    );
  }

  if (
    lineage.supersedes.includes(
      lineage.id,
    )
    || lineage.supersededBy
      .includes(
        lineage.id,
      )
  ) {
    throw lineageError(
      "SELF_SUPERSESSION",
      "A lineage record cannot supersede itself.",
      "lineage",
      [
        lineage.id,
      ],
    );
  }

  assertNoOverlap(
    lineage.supersedes,
    lineage.supersededBy,
    "A lineage record cannot both supersede and be superseded by the same lineage record.",
    "lineage",
  );

  if (
    lineage.status === "superseded"
    && lineage.supersededBy
      .length === 0
  ) {
    throw lineageError(
      "SUPERSEDED_LINEAGE_WITHOUT_SUCCESSOR",
      "A superseded lineage record must identify a successor.",
      "lineage.supersededBy",
    );
  }

  if (
    lineage.status !== "superseded"
    && lineage.supersededBy
      .length > 0
  ) {
    throw lineageError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only a superseded lineage record may identify a successor.",
      "lineage.status",
    );
  }

  if (
    lineage.branchId !== undefined
    && lineage
      .preservedBranchIds
      .includes(
        lineage.branchId,
      )
  ) {
    throw lineageError(
      "ACTIVE_BRANCH_PRESERVED_AS_ALTERNATIVE",
      "The active lineage branch cannot also be preserved as an alternative.",
      "lineage.preservedBranchIds",
      [
        lineage.branchId,
      ],
    );
  }

  if (
    lineage.operation
      ?.id !== undefined
    && lineage.attribution
      .operationId
      !== undefined
    && lineage.operation.id
      !== lineage.attribution
        .operationId
  ) {
    throw lineageError(
      "LINEAGE_OPERATION_ATTRIBUTION_MISMATCH",
      "Lineage operation identity conflicts with attribution.",
      "lineage.attribution.operationId",
    );
  }

  if (
    lineage.operation
      ?.contextId !== undefined
    && lineage.attribution
      .contextId !== undefined
    && lineage.operation.contextId
      !== lineage.attribution
        .contextId
  ) {
    throw lineageError(
      "LINEAGE_CONTEXT_ATTRIBUTION_MISMATCH",
      "Lineage operation context conflicts with attribution.",
      "lineage.attribution.contextId",
    );
  }
}


/**
 * Freeze one lineage reference.
 */
function freezeLineageReference(
  value:
    CreateLineageReferenceInput,
): LineageReference {
  return Object.freeze({
    id:
      value.id,

    kind:
      value.kind,

    ...(value.recordType
      !== undefined
      ? {
          recordType:
            value.recordType,
        }
      : {}),

    relation:
      value.relation,

    ...(value.branchId
      !== undefined
      ? {
          branchId:
            value.branchId,
        }
      : {}),

    ...(value.transitionId
      !== undefined
      ? {
          transitionId:
            value.transitionId,
        }
      : {}),

    ...(value.source
      !== undefined
      ? {
          source:
            value.source,
        }
      : {}),

    evidenceIds:
      frozenStrings(
        value.evidenceIds
        ?? [],
      ),

    ...(value.integrity
      !== undefined
      ? {
          integrity:
            freezeIntegrity(
              value.integrity,
            ),
        }
      : {}),
  });
}


/**
 * Freeze operation attribution.
 */
function freezeOperation(
  value:
    LineageOperation,
): LineageOperation {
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

    ...(value.contextId
      !== undefined
      ? {
          contextId:
            value.contextId,
        }
      : {}),

    ...(value.requestId
      !== undefined
      ? {
          requestId:
            value.requestId,
        }
      : {}),
  });
}


/**
 * Freeze lineage attribution.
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
 * Stable reference identity.
 *
 * The same referenced structure may appear more than once when the
 * relationship differs. Exact duplicate edges are rejected.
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
 * Lineage error vocabulary.
 *
 * These failures represent malformed lineage structure.
 *
 * They do not mean:
 *
 *   - the subject is false;
 *   - a source caused the subject;
 *   - the observer lacked authority;
 *   - a referenced branch was selected;
 *   - a superseded structure was deleted;
 *   - historical interpretation is settled.
 */
export type LineageRecordErrorCode =
  | "INVALID_LINEAGE_INPUT"
  | "INVALID_LINEAGE_RECORD"
  | "INVALID_LINEAGE_RECORD_TYPE"
  | "INVALID_LINEAGE_RECORD_STATUS"
  | "INVALID_LINEAGE_SUBJECT"
  | "INVALID_LINEAGE_SUBJECT_TYPE"
  | "INVALID_LINEAGE_OPERATION"
  | "INVALID_LINEAGE_OPERATOR"
  | "INVALID_LINEAGE_REFERENCES"
  | "INVALID_LINEAGE_REFERENCE"
  | "INVALID_LINEAGE_REFERENCE_KIND"
  | "INVALID_LINEAGE_REFERENCE_RECORD_TYPE"
  | "RECORD_REFERENCE_WITHOUT_TYPE"
  | "NONRECORD_REFERENCE_WITH_RECORD_TYPE"
  | "INVALID_LINEAGE_RELATION"
  | "INVALID_LINEAGE_ATTRIBUTION"
  | "INVALID_LINEAGE_INTEGRITY"
  | "INVALID_LINEAGE_INTEGRITY_ALGORITHM"
  | "INVALID_LINEAGE_INTEGRITY_DIGEST"
  | "LINEAGE_SUBJECT_ID_COLLISION"
  | "SELF_REFERENTIAL_LINEAGE"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_LINEAGE_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "ACTIVE_BRANCH_PRESERVED_AS_ALTERNATIVE"
  | "LINEAGE_OPERATION_ATTRIBUTION_MISMATCH"
  | "LINEAGE_CONTEXT_ATTRIBUTION_MISMATCH"
  | "INVALID_LINEAGE_TIMESTAMP"
  | "INVALID_LINEAGE_VALUE"
  | "DUPLICATE_LINEAGE_VALUE"
  | "OVERLAPPING_LINEAGE_VALUES";


export interface LineageRecordErrorOptions {
  readonly code:
    LineageRecordErrorCode;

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
 * Canonical lineage structural failure.
 */
export class LineageRecordError
  extends Error {

  readonly code:
    LineageRecordErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      LineageRecordErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "LineageRecordError";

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
 * Construct a bounded lineage error.
 */
function lineageError(
  code:
    LineageRecordErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): LineageRecordError {
  return new LineageRecordError({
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
    throw lineageError(
      "INVALID_LINEAGE_VALUE",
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
    throw lineageError(
      "INVALID_LINEAGE_VALUE",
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
    throw lineageError(
      "INVALID_LINEAGE_TIMESTAMP",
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
    throw lineageError(
      "DUPLICATE_LINEAGE_VALUE",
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
    throw lineageError(
      "OVERLAPPING_LINEAGE_VALUES",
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
 * Freeze ordinary lineage-owned values.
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
