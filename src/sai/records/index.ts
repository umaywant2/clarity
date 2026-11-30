/**
 * NIMMS / SAI
 * Canonical structural records public boundary.
 *
 * This module is the public entry point for immutable SAI records.
 *
 * It provides:
 *
 *   - record factories;
 *   - assertion boundaries;
 *   - runtime record guards;
 *   - record-specific constants and guards;
 *   - canonical record error types;
 *   - the SaiRecord discriminated union;
 *   - shared record identity helpers.
 *
 * It does NOT:
 *
 *   - create structural meaning not present in a record;
 *   - authorize access;
 *   - classify consequence;
 *   - execute operators;
 *   - persist records;
 *   - resolve conflicting records;
 *   - stabilize records;
 *   - infer lineage;
 *   - treat record existence as truth.
 *
 * Dependency direction:
 *
 *   vocabulary
 *       ↑
 *   records/*
 *       ↑
 *   records/index.ts
 *       ↑
 *   operators / lineage / repositories / application
 *
 * Core invariants:
 *
 *   record          != truth
 *   record type     != authority
 *   record identity != lineage identity
 *   existence       != currentness
 *   historical      != deleted
 *   superseded      != erased
 *   branch          != contradiction
 */


/**
 * Observation record
 */
export {
  OBSERVATION_RECORD_TYPE,
  OBSERVATION_STATUSES,
  OBSERVATION_SOURCE_KINDS,
  OBSERVATION_EPISTEMIC_STATES,
  OBSERVATION_PARENT_RELATIONS,

  createObservationRecord,
  assertObservationRecord,

  isObservationRecord,
  isObservationStatus,
  isObservationSourceKind,
  isObservationEpistemicStatus,
  isObservationParentRelation,

  ObservationRecordError,
} from "./observation";

export type {
  ObservationRecord,
  ObservationStatus,
  ObservationSourceKind,
  ObservationEpistemicStatus,

  ObservationSource,
  ObservationObserver,
  ObservationEvidenceScope,
  PartialObservationEvidenceScope,

  ObservationMetadataValue,
  ObservationMetadata,

  ObservationParentRelation,
  ObservationParent,
  ObservationLineage,

  CreateObservationRecordInput,
  CreateObservationLineageInput,

  ObservationRecordErrorCode,
  ObservationRecordErrorOptions,
} from "./observation";


/**
 * Relation record
 */
export {
  RELATION_RECORD_TYPE,
  RELATION_STATUSES,
  RELATION_DIRECTIONS,
  RELATION_EPISTEMIC_STATES,
  RELATION_PARENT_RELATIONS,

  createRelationRecord,
  assertRelationRecord,

  isRelationRecord,
  isRelationStatus,
  isRelationDirection,
  isRelationEpistemicStatus,
  isRelationParentRelation,

  RelationRecordError,
} from "./relation";

export type {
  RelationRecord,
  RelationStatus,
  RelationDirection,
  RelationEpistemicStatus,

  RelationEndpoint,
  RelationEvidence,
  PartialRelationEvidence,

  RelationParentRelation,
  RelationParent,
  RelationLineage,

  CreateRelationRecordInput,
  CreateRelationLineageInput,

  RelationRecordErrorCode,
  RelationRecordErrorOptions,
} from "./relation";


/**
 * State record
 */
export {
  STATE_RECORD_TYPE,
  STATE_STATUSES,
  STATE_EPISTEMIC_STATES,
  STATE_ACCEPTANCE_BASES,
  STATE_ACCEPTANCE_STATUSES,
  STATE_PARENT_RELATIONS,

  createStateRecord,
  assertStateRecord,

  isStateRecord,
  isStateStatus,
  isStateEpistemicStatus,
  isStateAcceptanceBasis,
  isStateAcceptanceStatus,
  isStateParentRelation,

  StateRecordError,
} from "./state";

export type {
  StateRecord,
  StateStatus,
  StateEpistemicStatus,

  StateAcceptanceBasis,
  StateAcceptanceStatus,
  StateAcceptanceCriterion,
  StateAcceptance,

  StateRegimeDimension,
  StateRegime,

  StateMembers,
  PartialStateMembers,

  StateUnresolved,
  PartialStateUnresolved,

  StateParentRelation,
  StateParent,
  StateLineage,

  CreateStateRecordInput,
  CreateStateAcceptanceInput,
  CreateStateLineageInput,

  StateRecordErrorCode,
  StateRecordErrorOptions,
} from "./state";


/**
 * Decision record
 */
export {
  DECISION_RECORD_TYPE,
  DECISION_MODES,
  DECISION_STATUSES,
  DECISION_EPISTEMIC_STATES,
  DECISION_CANDIDATE_DISPOSITIONS,
  DECISION_REVIEW_STATUSES,
  DECISION_REVIEW_OUTCOMES,
  DECISION_ORIGIN_OPERATORS,
  DECISION_PARENT_RELATIONS,

  createDecisionRecord,
  assertDecisionRecord,

  isDecisionRecord,
  isDecisionMode,
  isDecisionStatus,
  isDecisionEpistemicStatus,
  isDecisionCandidateDisposition,
  isDecisionReviewStatus,
  isDecisionReviewOutcome,
  isDecisionOriginOperator,
  isDecisionParentRelation,

  DecisionRecordError,
} from "./decision";

export type {
  DecisionRecord,
  DecisionMode,
  DecisionStatus,
  DecisionEpistemicStatus,

  DecisionCandidateDisposition,
  DecisionCandidateResult,

  DecisionReviewStatus,
  DecisionReviewOutcome,
  DecisionReview,
  CreateDecisionReviewInput,

  DecisionOriginOperator,

  DecisionParentRelation,
  DecisionParent,
  DecisionLineage,
  CreateDecisionLineageInput,

  CreateDecisionRecordInput,

  DecisionRecordErrorCode,
  DecisionRecordErrorOptions,
} from "./decision";


/**
 * Operation record
 */
export {
  OPERATION_RECORD_TYPE,
  APPLICATION_OPERATION_NAMES,
  OPERATION_CLASSES,
  OPERATION_STATUSES,
  OPERATION_OUTCOMES,
  OPERATION_ORIGINS,
  OPERATION_AUTHORITY_STATUSES,
  OPERATION_RISK_STATUSES,
  OPERATION_MODEL_ROLES,
  OPERATION_TOOL_STATUSES,

  createOperationRecord,
  assertOperationRecord,

  isApplicationOperationName,
  isOperationOperator,
  isOperationClass,
  isOperationStatus,
  isOperationOutcome,
  isOperationOrigin,
  isOperationAuthorityStatus,
  isOperationRiskStatus,
  isOperationModelRole,
  isOperationToolStatus,
  isOperationRecord,

  OperationRecordError,
} from "./operation";

export type {
  OperationRecord,

  ApplicationOperationName,
  OperationOperator,

  OperationClass,
  OperationStatus,
  OperationOutcome,
  OperationOrigin,

  OperationAuthorityStatus,
  OperationAuthority,
  CreateOperationAuthorityInput,

  OperationRiskStatus,
  OperationRisk,
  CreateOperationRiskInput,

  OperationInputs,
  CreateOperationInputs,

  OperationOutputs,
  CreateOperationOutputs,

  OperationModelRole,
  OperationModel,

  OperationToolStatus,
  OperationTool,

  OperationTiming,
  OperationFailure,

  OperationLineage,
  CreateOperationLineageInput,

  CreateOperationRecordInput,

  OperationRecordErrorCode,
  OperationRecordErrorOptions,
} from "./operation";


/**
 * Branch record
 */
export {
  BRANCH_RECORD_TYPE,
  BRANCH_STATUSES,
  BRANCH_REASONS,
  BRANCH_EPISTEMIC_STATES,
  BRANCH_MEMBER_ROLES,
  BRANCH_PARENT_RELATIONS,

  createBranchRecord,
  assertBranchRecord,

  isBranchRecord,
  isBranchStatus,
  isBranchReason,
  isBranchEpistemicStatus,
  isBranchMemberRole,
  isBranchParentRelation,

  BranchRecordError,
} from "./branch";

export type {
  BranchRecord,
  BranchStatus,
  BranchReason,
  BranchEpistemicStatus,

  BranchMemberRole,
  BranchMember,

  BranchBasis,
  CreateBranchBasisInput,

  BranchParentRelation,
  BranchParent,
  BranchLineage,

  CreateBranchLineageInput,
  CreateBranchRecordInput,

  BranchRecordErrorCode,
  BranchRecordErrorOptions,
} from "./branch";


/**
 * Import canonical record types locally for the union and runtime
 * dispatch helpers below.
 *
 * `import type` prevents the barrel from creating unnecessary runtime
 * dependencies.
 */
import type {
  ObservationRecord,
} from "./observation";

import {
  assertObservationRecord,
  isObservationRecord,
} from "./observation";


import type {
  RelationRecord,
} from "./relation";

import {
  assertRelationRecord,
  isRelationRecord,
} from "./relation";


import type {
  StateRecord,
} from "./state";

import {
  assertStateRecord,
  isStateRecord,
} from "./state";


import type {
  DecisionRecord,
} from "./decision";

import {
  assertDecisionRecord,
  isDecisionRecord,
} from "./decision";


import type {
  OperationRecord,
} from "./operation";

import {
  assertOperationRecord,
  isOperationRecord,
} from "./operation";


import type {
  BranchRecord,
} from "./branch";

import {
  assertBranchRecord,
  isBranchRecord,
} from "./branch";


/**
 * Canonical record union currently implemented by the kernel record
 * layer.
 *
 * SaiRecordType in vocabulary is intentionally broader because the
 * structural vocabulary also reserves:
 *
 *   alignment
 *   differentiation
 *   resolution
 *   lineage
 *   candidate
 *
 * Those become members of this union only when their canonical record
 * implementations exist.
 */
export type SaiRecord =
  | ObservationRecord
  | RelationRecord
  | StateRecord
  | DecisionRecord
  | OperationRecord
  | BranchRecord;


/**
 * Structural record identity.
 *
 * Keeping this as a named type gives repositories and contracts a
 * stable abstraction even if identifier branding is added later.
 */
export type SaiRecordId =
  SaiRecord["id"];


/**
 * Record-type discriminator represented by the currently implemented
 * record union.
 */
export type ImplementedSaiRecordType =
  SaiRecord["type"];


/**
 * Canonical record discriminators currently backed by actual record
 * implementations.
 */
export const IMPLEMENTED_SAI_RECORD_TYPES =
  Object.freeze([
    "observation",
    "relation",
    "state",
    "decision",
    "operation",
    "branch",
  ] as const satisfies
    readonly ImplementedSaiRecordType[]);


/**
 * Non-throwing guard for any currently implemented canonical record.
 */
export function isSaiRecord(
  value:
    unknown,
): value is SaiRecord {
  if (
    value === null
    || typeof value !== "object"
  ) {
    return false;
  }

  const type =
    (
      value as {
        readonly type?:
          unknown;
      }
    ).type;

  switch (type) {
    case "observation":
      return isObservationRecord(
        value,
      );

    case "relation":
      return isRelationRecord(
        value,
      );

    case "state":
      return isStateRecord(
        value,
      );

    case "decision":
      return isDecisionRecord(
        value,
      );

    case "operation":
      return isOperationRecord(
        value,
      );

    case "branch":
      return isBranchRecord(
        value,
      );

    default:
      return false;
  }
}


/**
 * Assert that a value is one of the currently implemented canonical
 * record types.
 *
 * Record-specific assertions retain responsibility for detailed
 * structural errors. This dispatcher only handles missing or unknown
 * discriminators.
 */
export function assertSaiRecord(
  value:
    unknown,
): asserts value is SaiRecord {
  if (
    value === null
    || typeof value !== "object"
  ) {
    throw new SaiRecordError({
      code:
        "INVALID_SAI_RECORD",

      message:
        "SAI record must be an object.",
    });
  }

  const type =
    (
      value as {
        readonly type?:
          unknown;
      }
    ).type;

  switch (type) {
    case "observation":
      assertObservationRecord(
        value,
      );

      return;

    case "relation":
      assertRelationRecord(
        value,
      );

      return;

    case "state":
      assertStateRecord(
        value,
      );

      return;

    case "decision":
      assertDecisionRecord(
        value,
      );

      return;

    case "operation":
      assertOperationRecord(
        value,
      );

      return;

    case "branch":
      assertBranchRecord(
        value,
      );

      return;

    default:
      throw new SaiRecordError({
        code:
          "UNIMPLEMENTED_SAI_RECORD_TYPE",

        message:
          typeof type === "string"
            ? `Canonical record implementation is unavailable for type "${type}".`
            : "SAI record does not contain a valid type discriminator.",

        ...(typeof type === "string"
          ? {
              recordType:
                type,
            }
          : {}),
      });
  }
}


/**
 * Return the canonical record identifier after validating the record.
 *
 * This deliberately validates rather than merely reading `.id`.
 */
export function getSaiRecordId(
  value:
    unknown,
): SaiRecordId {
  assertSaiRecord(
    value,
  );

  return value.id;
}


/**
 * Return the implemented canonical record discriminator after
 * validating the record.
 */
export function getSaiRecordType(
  value:
    unknown,
): ImplementedSaiRecordType {
  assertSaiRecord(
    value,
  );

  return value.type;
}


/**
 * Narrow an arbitrary canonical record to one implemented record type.
 *
 * This helper validates the record before comparing its discriminator,
 * so malformed records cannot pass merely because they contain a
 * matching `type` string.
 */
export function isSaiRecordType<
  TType extends
    ImplementedSaiRecordType,
>(
  value:
    unknown,

  type:
    TType,
): value is Extract<
  SaiRecord,
  {
    readonly type:
      TType;
  }
> {
  return (
    isSaiRecord(
      value,
    )
    && value.type === type
  );
}


/**
 * Group canonical records by type without discarding their individual
 * discriminated-union types.
 */
export type SaiRecordOfType<
  TType extends
    ImplementedSaiRecordType,
> =
  Extract<
    SaiRecord,
    {
      readonly type:
        TType;
    }
  >;


/**
 * Record index keyed by canonical identity.
 *
 * This is a structural type only. It does not imply any persistence
 * strategy or repository implementation.
 */
export type SaiRecordMap =
  ReadonlyMap<
    SaiRecordId,
    SaiRecord
  >;


/**
 * Build an immutable in-memory structural index from already validated
 * canonical records.
 *
 * This helper exists for operator/test composition only. It is NOT a
 * persistence implementation.
 */
export function createSaiRecordMap(
  records:
    readonly SaiRecord[],
): SaiRecordMap {
  const result =
    new Map<
      SaiRecordId,
      SaiRecord
    >();

  for (
    const record
    of records
  ) {
    assertSaiRecord(
      record,
    );

    if (
      result.has(
        record.id,
      )
    ) {
      throw new SaiRecordError({
        code:
          "DUPLICATE_SAI_RECORD_ID",

        message:
          `Canonical record identifier "${record.id}" occurs more than once.`,

        recordId:
          record.id,

        recordType:
          record.type,
      });
    }

    result.set(
      record.id,
      record,
    );
  }

  /*
   * TypeScript's ReadonlyMap prevents mutation through the returned
   * contract. This helper does not pretend that Object.freeze(Map)
   * would make Map#set structurally immutable at runtime.
   */
  return result;
}


/**
 * Cross-record error vocabulary.
 *
 * Record-specific structural failures continue to use their own error
 * classes. SaiRecordError covers only union/index-level failures.
 */
export type SaiRecordErrorCode =
  | "INVALID_SAI_RECORD"
  | "UNIMPLEMENTED_SAI_RECORD_TYPE"
  | "DUPLICATE_SAI_RECORD_ID";


export interface SaiRecordErrorOptions {
  readonly code:
    SaiRecordErrorCode;

  readonly message:
    string;

  readonly recordId?:
    string;

  readonly recordType?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical cross-record failure.
 *
 * This does not mean:
 *
 *   - the record is false;
 *   - the record is historical;
 *   - the record is rejected;
 *   - the record is superseded;
 *   - the record conflicts with another record.
 */
export class SaiRecordError
  extends Error {

  readonly code:
    SaiRecordErrorCode;

  readonly recordId?:
    string;

  readonly recordType?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      SaiRecordErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "SaiRecordError";

    this.code =
      options.code;

    if (
      options.recordId
      !== undefined
    ) {
      this.recordId =
        options.recordId;
    }

    if (
      options.recordType
      !== undefined
    ) {
      this.recordType =
        options.recordType;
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
