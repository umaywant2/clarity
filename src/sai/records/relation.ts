/**
 * NIMMS / SAI
 * Canonical relation record.
 *
 * A RelationRecord preserves an attributable structural relationship
 * admitted through RELATE.
 *
 * It records:
 *
 *   - the subject and object endpoints;
 *   - the explicit predicate;
 *   - whether the relationship is directed or symmetric;
 *   - its epistemic posture;
 *   - confidence when explicitly declared;
 *   - supporting, opposing, and excluded evidence;
 *   - the operation and context that produced it;
 *   - historical and supersession relationships;
 *   - when it was recorded.
 *
 * It does NOT determine:
 *
 *   - whether either endpoint exists;
 *   - whether endpoint types are compatible;
 *   - whether the relation is universally true;
 *   - whether correlation establishes causation;
 *   - whether direction implies an inverse;
 *   - whether symmetry implies causal equivalence;
 *   - whether confidence is warranted;
 *   - whether the relation should be stabilized;
 *   - whether the relation grants authority.
 *
 * Core invariants:
 *
 *   relation          != causation
 *   related           != equivalent
 *   directed          != symmetric
 *   symmetric         != bidirectional causation
 *   confidence        != truth
 *   opposition        != deletion
 *   reference         != lineage
 *   recorded          != stabilized
 *   superseded        != deleted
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
export const RELATION_RECORD_TYPE =
  "relation" as const;


/**
 * Lifecycle states admitted by a relation record.
 */
export const RELATION_STATUSES =
  Object.freeze([
    "recorded",
    "historical",
    "superseded",
    "rejected",
  ] as const);


export type RelationStatus =
  typeof RELATION_STATUSES[number];


/**
 * Direction retained by the relation.
 *
 * `directed`
 *
 *   subject --predicate--> object
 *
 * `symmetric`
 *
 *   subject <--predicate--> object
 *
 * Symmetry is explicit. It is never inferred from predicate wording.
 */
export const RELATION_DIRECTIONS =
  Object.freeze([
    "directed",
    "symmetric",
  ] as const);


export type RelationDirection =
  typeof RELATION_DIRECTIONS[number];


/**
 * RELATE admits these epistemic states.
 *
 * `observed` is intentionally excluded.
 *
 * Endpoints or events may be observed, but their relationship remains
 * declared, inferred, generated, or unknown.
 */
export const RELATION_EPISTEMIC_STATES =
  Object.freeze([
    "declared",
    "inferred",
    "generated",
    "unknown",
  ] as const);


export type RelationEpistemicStatus =
  Extract<
    SaiEpistemicState,
    | "declared"
    | "inferred"
    | "generated"
    | "unknown"
  >;


/**
 * Structural endpoint participating in a relation.
 *
 * Endpoint existence and type compatibility remain service/operator
 * responsibilities.
 */
export interface RelationEndpoint {
  readonly id:
    string;

  readonly type?:
    SaiRecordType;
}


/**
 * Evidence retained by a relation.
 *
 * Supporting, opposing, and excluded evidence remain separate.
 *
 * Opposing evidence does not erase the relation or its support.
 */
export interface RelationEvidence {
  readonly supporting:
    readonly string[];

  readonly opposing:
    readonly string[];

  readonly excluded:
    readonly string[];

  readonly permittedDomains:
    readonly string[];

  readonly closed:
    boolean;
}


/**
 * Partial evidence declaration accepted by the factory.
 */
export interface PartialRelationEvidence {
  readonly supporting?:
    readonly string[];

  readonly opposing?:
    readonly string[];

  readonly excluded?:
    readonly string[];

  readonly permittedDomains?:
    readonly string[];

  readonly closed?:
    boolean;
}


/**
 * Parent relationship retained by the relation.
 *
 * Parentage remains typed so derivation, reference, correction, and
 * evidentiary input do not collapse into one ambiguous collection.
 */
export const RELATION_PARENT_RELATIONS =
  Object.freeze([
    "derived-from",
    "generated-from",
    "evaluated-from",
    "corrects",
    "references",
  ] as const);


export type RelationParentRelation =
  typeof RELATION_PARENT_RELATIONS[number];


export interface RelationParent {
  readonly id:
    string;

  readonly relation:
    RelationParentRelation;
}


/**
 * Relation lineage.
 *
 * `recordId`
 *     Canonical lineage record describing this relation.
 *
 * `operationId`
 *     RELATE operation that produced the record.
 *
 * `contextId`
 *     Kernel context governing that operation.
 *
 * `parents`
 *     Explicitly typed upstream structural records.
 *
 * `supersedes`
 *     Earlier relations replaced by this record.
 *
 * `supersededBy`
 *     Later relations replacing this record.
 */
export interface RelationLineage {
  readonly recordId:
    string;

  readonly operationId:
    string;

  readonly contextId:
    string;

  readonly parents:
    readonly RelationParent[];

  readonly supersedes:
    readonly string[];

  readonly supersededBy:
    readonly string[];

  readonly branchId?:
    string;
}


/**
 * Canonical immutable relation.
 *
 * Predicate semantics are not interpreted by this record. The
 * predicate registry or RELATE operator owns those semantics.
 */
export interface RelationRecord {
  readonly id:
    string;

  readonly type:
    typeof RELATION_RECORD_TYPE;

  readonly status:
    RelationStatus;

  readonly subject:
    RelationEndpoint;

  readonly predicate:
    string;

  readonly object:
    RelationEndpoint;

  readonly direction:
    RelationDirection;

  readonly epistemicStatus:
    RelationEpistemicStatus;

  /**
   * Optional declared confidence in the closed interval [0, 1].
   *
   * Absence means no numeric confidence was declared.
   */
  readonly confidence?:
    number;

  readonly evidence:
    RelationEvidence;

  readonly labels:
    readonly string[];

  readonly recordedAt:
    string;

  readonly lineage:
    RelationLineage;
}


/**
 * Input used to construct a RelationRecord.
 *
 * `type` is omitted because the record factory supplies the canonical
 * discriminator.
 */
export interface CreateRelationRecordInput {
  readonly id:
    string;

  readonly status?:
    RelationStatus;

  readonly subject:
    RelationEndpoint;

  readonly predicate:
    string;

  readonly object:
    RelationEndpoint;

  readonly direction?:
    RelationDirection;

  readonly epistemicStatus:
    RelationEpistemicStatus;

  readonly confidence?:
    number;

  readonly evidence?:
    PartialRelationEvidence;

  readonly labels?:
    readonly string[];

  readonly recordedAt:
    string;

  readonly lineage:
    CreateRelationLineageInput;
}


/**
 * Lineage declaration accepted by the factory.
 */
export interface CreateRelationLineageInput {
  readonly recordId:
    string;

  readonly operationId:
    string;

  readonly contextId:
    string;

  readonly parents?:
    readonly RelationParent[];

  readonly supersedes?:
    readonly string[];

  readonly supersededBy?:
    readonly string[];

  readonly branchId?:
    string;
}


/**
 * Create and validate one canonical immutable relation record.
 *
 * The factory copies and freezes application-owned arrays and ordinary
 * records so later caller mutation cannot alter the canonical record.
 */
export function createRelationRecord(
  input:
    CreateRelationRecordInput,
): RelationRecord {
  validateRelationInput(
    input,
  );

  const evidence:
    RelationEvidence =
    Object.freeze({
      supporting:
        frozenStrings(
          input.evidence
            ?.supporting
          ?? [],
        ),

      opposing:
        frozenStrings(
          input.evidence
            ?.opposing
          ?? [],
        ),

      excluded:
        frozenStrings(
          input.evidence
            ?.excluded
          ?? [],
        ),

      permittedDomains:
        frozenStrings(
          input.evidence
            ?.permittedDomains
          ?? [],
        ),

      closed:
        input.evidence
          ?.closed
        ?? true,
    });

  const lineage:
    RelationLineage =
    Object.freeze({
      recordId:
        input.lineage.recordId,

      operationId:
        input.lineage.operationId,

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

      ...(input.lineage.branchId
        !== undefined
        ? {
            branchId:
              input.lineage.branchId,
          }
        : {}),
    });

  const record:
    RelationRecord = {
      id:
        input.id,

      type:
        RELATION_RECORD_TYPE,

      status:
        input.status
        ?? "recorded",

      subject:
        createEndpoint(
          input.subject,
        ),

      predicate:
        input.predicate,

      object:
        createEndpoint(
          input.object,
        ),

      direction:
        input.direction
        ?? "directed",

      epistemicStatus:
        input.epistemicStatus,

      ...(input.confidence
        !== undefined
        ? {
            confidence:
              input.confidence,
          }
        : {}),

      evidence,

      labels:
        frozenStrings(
          input.labels
          ?? [],
        ),

      recordedAt:
        input.recordedAt,

      lineage,
    };

  return deepFreeze(
    record,
  );
}


/**
 * Validate an existing relation record.
 *
 * This supports repository, serialization, recall, and test boundaries
 * where data may not have been created by the factory.
 */
export function assertRelationRecord(
  value:
    unknown,
): asserts value is RelationRecord {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_RECORD",
      "Relation record must be an ordinary object.",
    );
  }

  if (
    value.type
    !== RELATION_RECORD_TYPE
  ) {
    throw relationError(
      "INVALID_RELATION_TYPE",
      "Relation record has an invalid type discriminator.",
      "relation.type",
    );
  }

  validateRequiredString(
    value.id,
    "relation.id",
  );

  if (
    !isRelationStatus(
      value.status,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_STATUS",
      "Relation record has an unsupported lifecycle status.",
      "relation.status",
    );
  }

  validateEndpoint(
    value.subject,
    "relation.subject",
  );

  validatePredicate(
    value.predicate,
  );

  validateEndpoint(
    value.object,
    "relation.object",
  );

  if (
    !isRelationDirection(
      value.direction,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_DIRECTION",
      "Relation record has an unsupported direction.",
      "relation.direction",
    );
  }

  if (
    !isRelationEpistemicStatus(
      value.epistemicStatus,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_EPISTEMIC_STATUS",
      "Relation record has an unsupported epistemic status.",
      "relation.epistemicStatus",
    );
  }

  if (
    value.confidence
    !== undefined
  ) {
    validateConfidence(
      value.confidence,
    );
  }

  validateEvidence(
    value.evidence,
  );

  validateStringCollection(
    value.labels,
    "relation.labels",
  );

  validateTimestamp(
    value.recordedAt,
    "relation.recordedAt",
  );

  validateLineage(
    value.lineage,
    value.id as string,
  );

  validateRelationSemantics({
    id:
      value.id as string,

    status:
      value.status as
        RelationStatus,

    subject:
      value.subject as
        unknown as RelationEndpoint,

    predicate:
      value.predicate as string,

    object:
      value.object as
        unknown as RelationEndpoint,

    direction:
      value.direction as
        RelationDirection,

    epistemicStatus:
      value.epistemicStatus as
        RelationEpistemicStatus,

    ...(typeof value.confidence === "number"
      ? { confidence: value.confidence }
      : {}),

    evidence:
      value.evidence as
        unknown as RelationEvidence,

    lineage:
      value.lineage as
        unknown as RelationLineage,
  });
}


/**
 * Non-throwing relation-record guard.
 */
export function isRelationRecord(
  value:
    unknown,
): value is RelationRecord {
  try {
    assertRelationRecord(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Relation lifecycle guard.
 */
export function isRelationStatus(
  value:
    unknown,
): value is RelationStatus {
  return (
    typeof value
    === "string"
    && (
      RELATION_STATUSES as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Relation direction guard.
 */
export function isRelationDirection(
  value:
    unknown,
): value is RelationDirection {
  return (
    typeof value
    === "string"
    && (
      RELATION_DIRECTIONS as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Relation epistemic-status guard.
 */
export function isRelationEpistemicStatus(
  value:
    unknown,
): value is RelationEpistemicStatus {
  return (
    isSaiEpistemicState(
      value,
    )
    && (
      RELATION_EPISTEMIC_STATES as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Relation parent-type guard.
 */
export function isRelationParentRelation(
  value:
    unknown,
): value is RelationParentRelation {
  return (
    typeof value
    === "string"
    && (
      RELATION_PARENT_RELATIONS as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Validate factory input.
 */
function validateRelationInput(
  input:
    CreateRelationRecordInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_INPUT",
      "Relation input must be an ordinary object.",
    );
  }

  validateRequiredString(
    input.id,
    "relation.id",
  );

  if (
    input.status !== undefined
    && !isRelationStatus(
      input.status,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_STATUS",
      "Relation input has an unsupported lifecycle status.",
      "relation.status",
    );
  }

  validateEndpoint(
    input.subject,
    "relation.subject",
  );

  validatePredicate(
    input.predicate,
  );

  validateEndpoint(
    input.object,
    "relation.object",
  );

  if (
    input.direction !== undefined
    && !isRelationDirection(
      input.direction,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_DIRECTION",
      "Relation input has an unsupported direction.",
      "relation.direction",
    );
  }

  if (
    !isRelationEpistemicStatus(
      input.epistemicStatus,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_EPISTEMIC_STATUS",
      "Relation input has an unsupported epistemic status.",
      "relation.epistemicStatus",
    );
  }

  if (
    input.confidence
    !== undefined
  ) {
    validateConfidence(
      input.confidence,
    );
  }

  const evidence:
    RelationEvidence = {
      supporting:
        input.evidence
          ?.supporting
        ?? [],

      opposing:
        input.evidence
          ?.opposing
        ?? [],

      excluded:
        input.evidence
          ?.excluded
        ?? [],

      permittedDomains:
        input.evidence
          ?.permittedDomains
        ?? [],

      closed:
        input.evidence
          ?.closed
        ?? true,
  };

  validateEvidence(
    evidence,
  );

  validateStringCollection(
    input.labels
    ?? [],
    "relation.labels",
  );

  validateTimestamp(
    input.recordedAt,
    "relation.recordedAt",
  );

  const lineage:
    RelationLineage = {
      recordId:
        input.lineage.recordId,

      operationId:
        input.lineage.operationId,

      contextId:
        input.lineage.contextId,

      parents:
        input.lineage.parents
        ?? [],

      supersedes:
        input.lineage.supersedes
        ?? [],

      supersededBy:
        input.lineage.supersededBy
        ?? [],

      ...(input.lineage.branchId
        !== undefined
        ? {
            branchId:
              input.lineage.branchId,
          }
        : {}),
    };

  validateLineage(
    lineage,
    input.id,
  );

  validateRelationSemantics({
    id:
      input.id,

    status:
      input.status
      ?? "recorded",

    subject:
      input.subject,

    predicate:
      input.predicate,

    object:
      input.object,

    direction:
      input.direction
      ?? "directed",

    epistemicStatus:
      input.epistemicStatus,

    ...(input.confidence !== undefined
      ? { confidence: input.confidence }
      : {}),

    evidence,

    lineage,
  });
}


/**
 * Validate cross-field relation semantics.
 */
function validateRelationSemantics(
  value: {
    readonly id:
      string;

    readonly status:
      RelationStatus;

    readonly subject:
      RelationEndpoint;

    readonly predicate:
      string;

    readonly object:
      RelationEndpoint;

    readonly direction:
      RelationDirection;

    readonly epistemicStatus:
      RelationEpistemicStatus;

    readonly confidence?:
      number;

    readonly evidence:
      RelationEvidence;

    readonly lineage:
      RelationLineage;
  },
): void {
  if (
    value.subject.id
    === value.object.id
    && value.subject.type
    === undefined
    && value.object.type
    === undefined
  ) {
    throw relationError(
      "UNTYPED_SELF_RELATION",
      "A self-referential relation must declare endpoint type information.",
      "relation.object.type",
    );
  }

  if (
    value.subject.id
    === value.object.id
    && value.subject.type
    !== undefined
    && value.object.type
    !== undefined
    && value.subject.type
    !== value.object.type
  ) {
    throw relationError(
      "CONFLICTING_ENDPOINT_TYPES",
      "The same endpoint identifier cannot declare conflicting record types.",
      "relation.object.type",
      [
        value.subject.id,
      ],
    );
  }

  if (
    value.epistemicStatus
    === "generated"
    && value.evidence
      .supporting
      .length === 0
    && value.confidence
    !== undefined
  ) {
    throw relationError(
      "UNSUPPORTED_GENERATED_CONFIDENCE",
      "A generated relation cannot declare numeric confidence without supporting evidence.",
      "relation.confidence",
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
    throw relationError(
      "SELF_SUPERSESSION",
      "A relation cannot supersede itself.",
      "relation.lineage",
    );
  }

  assertNoOverlap(
    value.lineage.supersedes,
    value.lineage.supersededBy,
    "A relation cannot both supersede and be superseded by the same record.",
    "relation.lineage",
  );

  if (
    value.status === "superseded"
    && value.lineage
      .supersededBy.length === 0
  ) {
    throw relationError(
      "SUPERSEDED_WITHOUT_SUCCESSOR",
      "A superseded relation must identify at least one superseding relation.",
      "relation.lineage.supersededBy",
    );
  }

  if (
    value.status !== "superseded"
    && value.lineage
      .supersededBy.length > 0
  ) {
    throw relationError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "A relation with superseding records must retain superseded status.",
      "relation.status",
    );
  }
}


/**
 * Construct one immutable endpoint.
 */
function createEndpoint(
  endpoint:
    RelationEndpoint,
): RelationEndpoint {
  return Object.freeze({
    id:
      endpoint.id,

    ...(endpoint.type
      !== undefined
      ? {
          type:
            endpoint.type,
        }
      : {}),
  });
}


/**
 * Validate one endpoint.
 */
function validateEndpoint(
  value:
    unknown,

  path:
    string,
): asserts value is RelationEndpoint {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_ENDPOINT",
      `${path} must be an ordinary object.`,
      path,
    );
  }

  validateRequiredString(
    value.id,
    `${path}.id`,
  );

  if (
    value.type !== undefined
    && !isSaiRecordType(
      value.type,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_ENDPOINT_TYPE",
      `${path} has an unsupported record type.`,
      `${path}.type`,
    );
  }
}


/**
 * Validate predicate syntax.
 *
 * This validates lexical structure only. Predicate semantics remain
 * outside the record layer.
 */
function validatePredicate(
  value:
    unknown,
): asserts value is string {
  validateRequiredString(
    value,
    "relation.predicate",
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_PREDICATE",
      "Relation predicate contains unsupported characters.",
      "relation.predicate",
    );
  }
}


/**
 * Validate declared confidence.
 */
function validateConfidence(
  value:
    unknown,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isFinite(
      value,
    )
    || value < 0
    || value > 1
  ) {
    throw relationError(
      "INVALID_RELATION_CONFIDENCE",
      "Relation confidence must be finite and between 0 and 1.",
      "relation.confidence",
    );
  }
}


/**
 * Validate evidence classification and scope.
 */
function validateEvidence(
  value:
    unknown,
): asserts value is RelationEvidence {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_EVIDENCE",
      "Relation evidence must be an ordinary object.",
      "relation.evidence",
    );
  }

  validateStringCollection(
    value.supporting,
    "relation.evidence.supporting",
  );

  validateStringCollection(
    value.opposing,
    "relation.evidence.opposing",
  );

  validateStringCollection(
    value.excluded,
    "relation.evidence.excluded",
  );

  validateStringCollection(
    value.permittedDomains,
    "relation.evidence.permittedDomains",
  );

  if (
    typeof value.closed
    !== "boolean"
  ) {
    throw relationError(
      "INVALID_RELATION_EVIDENCE",
      "Relation evidence closure must be boolean.",
      "relation.evidence.closed",
    );
  }

  assertNoOverlap(
    value.supporting as readonly string[],
    value.opposing as readonly string[],
    "Evidence cannot be both supporting and opposing.",
    "relation.evidence",
  );

  assertNoOverlap(
    value.supporting as readonly string[],
    value.excluded as readonly string[],
    "Evidence cannot be both supporting and excluded.",
    "relation.evidence",
  );

  assertNoOverlap(
    value.opposing as readonly string[],
    value.excluded as readonly string[],
    "Evidence cannot be both opposing and excluded.",
    "relation.evidence",
  );
}


/**
 * Validate lineage structure.
 */
function validateLineage(
  value:
    unknown,

  relationId:
    string,
): asserts value is RelationLineage {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_LINEAGE",
      "Relation lineage must be an ordinary object.",
      "relation.lineage",
    );
  }

  validateRequiredString(
    value.recordId,
    "relation.lineage.recordId",
  );

  validateRequiredString(
    value.operationId,
    "relation.lineage.operationId",
  );

  validateRequiredString(
    value.contextId,
    "relation.lineage.contextId",
  );

  if (
    !Array.isArray(
      value.parents,
    )
  ) {
    throw relationError(
      "INVALID_RELATION_PARENTS",
      "Relation lineage parents must be an array.",
      "relation.lineage.parents",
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
      throw relationError(
        "INVALID_RELATION_PARENT",
        "Relation parent must be an ordinary object.",
        "relation.lineage.parents",
      );
    }

    validateRequiredString(
      parent.id,
      "relation.lineage.parent.id",
    );

    if (
      !isRelationParentRelation(
        parent.relation,
      )
    ) {
      throw relationError(
        "INVALID_RELATION_PARENT_RELATION",
        "Relation parent has an unsupported relationship.",
        "relation.lineage.parent.relation",
      );
    }

    if (
      parent.id === relationId
    ) {
      throw relationError(
        "SELF_PARENT_RELATION",
        "A relation cannot be its own parent.",
        "relation.lineage.parents",
      );
    }

    parentIds.push(
      parent.id,
    );
  }

  assertUniqueStrings(
    parentIds,
    "relation.lineage.parents",
  );

  validateStringCollection(
    value.supersedes,
    "relation.lineage.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "relation.lineage.supersededBy",
  );

  if (
    value.branchId !== undefined
  ) {
    validateRequiredString(
      value.branchId,
      "relation.lineage.branchId",
    );
  }
}


/**
 * Relation-record error vocabulary.
 *
 * These errors represent malformed records or broken construction.
 *
 * They do not represent:
 *
 *   - a false relation;
 *   - opposing evidence;
 *   - low confidence;
 *   - insufficient evidence;
 *   - an OpenRisk gate;
 *   - an authority denial;
 *   - a rejected interpretation.
 */
export type RelationRecordErrorCode =
  | "INVALID_RELATION_INPUT"
  | "INVALID_RELATION_RECORD"
  | "INVALID_RELATION_TYPE"
  | "INVALID_RELATION_STATUS"
  | "INVALID_RELATION_DIRECTION"
  | "INVALID_RELATION_EPISTEMIC_STATUS"
  | "INVALID_RELATION_ENDPOINT"
  | "INVALID_RELATION_ENDPOINT_TYPE"
  | "INVALID_RELATION_PREDICATE"
  | "INVALID_RELATION_CONFIDENCE"
  | "INVALID_RELATION_EVIDENCE"
  | "INVALID_RELATION_LINEAGE"
  | "INVALID_RELATION_PARENTS"
  | "INVALID_RELATION_PARENT"
  | "INVALID_RELATION_PARENT_RELATION"
  | "SELF_PARENT_RELATION"
  | "UNTYPED_SELF_RELATION"
  | "CONFLICTING_ENDPOINT_TYPES"
  | "UNSUPPORTED_GENERATED_CONFIDENCE"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "DUPLICATE_RELATION_VALUE"
  | "OVERLAPPING_RELATION_VALUES"
  | "INVALID_RELATION_TIMESTAMP"
  | "INVALID_RELATION_VALUE";


export interface RelationRecordErrorOptions {
  readonly code:
    RelationRecordErrorCode;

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
 * Canonical relation-record failure.
 */
export class RelationRecordError
  extends Error {

  readonly code:
    RelationRecordErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      RelationRecordErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "RelationRecordError";

    this.code =
      options.code;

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
 * Construct a bounded relation-record error.
 */
function relationError(
  code:
    RelationRecordErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): RelationRecordError {
  return new RelationRecordError({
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
 * Validate one string collection.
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
    throw relationError(
      "INVALID_RELATION_VALUE",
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
    throw relationError(
      "INVALID_RELATION_VALUE",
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
    throw relationError(
      "INVALID_RELATION_TIMESTAMP",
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
    throw relationError(
      "DUPLICATE_RELATION_VALUE",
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
    throw relationError(
      "OVERLAPPING_RELATION_VALUES",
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
 * Copy and freeze a previously validated string collection.
 *
 * The factory does not silently repair malformed duplicate input.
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
 * Freeze ordinary relation-owned values.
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
