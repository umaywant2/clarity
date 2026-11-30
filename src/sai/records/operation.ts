/**
 * NIMMS / SAI
 * Canonical structural operation record.
 *
 * An OperationRecord preserves an attributable account of an attempted
 * or completed structural operation.
 *
 * It records:
 *
 *   - which operator was requested;
 *   - the operation's broad structural class;
 *   - its lifecycle status and structural outcome;
 *   - the context, correlation, observer, objective, and regime;
 *   - authority verification;
 *   - consequence classification and OpenRisk disposition;
 *   - structural inputs and outputs;
 *   - optional model and tool participation;
 *   - bounded failure information;
 *   - operation timing;
 *   - operation and record lineage.
 *
 * It does NOT:
 *
 *   - authenticate the observer;
 *   - grant authority;
 *   - classify consequence;
 *   - approve OpenRisk execution;
 *   - execute an operator;
 *   - execute a tool;
 *   - invoke a model;
 *   - persist structural outputs;
 *   - prove that an output is true;
 *   - convert correlation into lineage;
 *   - convert capability into authority.
 *
 * Core invariants:
 *
 *   requested      != authorized
 *   authorized     != allowed
 *   allowed        != executing
 *   executing      != completed
 *   completed      != epistemically true
 *   denied         != gated
 *   gated          != failed
 *   rejected       != erased
 *   model output   != canonical output
 *   tool capability != tool authority
 *   correlation    != lineage
 */

import type {
  SaiConsequenceLevel,
  SaiOperatorName,
} from "../vocabulary";

import {
  isSaiConsequenceLevel,
  isSaiOperatorName,
} from "../vocabulary";


/**
 * Record discriminator.
 */
export const OPERATION_RECORD_TYPE =
  "operation" as const;


/**
 * Application-level operators that may be recorded even though they
 * are not part of the seven-operator SAI kernel grammar.
 *
 * The record layer may preserve their execution history without
 * promoting them into canonical kernel operators.
 */
export const APPLICATION_OPERATION_NAMES =
  Object.freeze([
    "PROPOSE",
    "EVALUATE",
    "DECIDE",
  ] as const);


export type ApplicationOperationName =
  typeof APPLICATION_OPERATION_NAMES[number];


/**
 * Operator name preserved by an operation record.
 */
export type OperationOperator =
  | SaiOperatorName
  | ApplicationOperationName;


/**
 * Broad operation class.
 *
 * The class remains explicit so consumers do not infer mutation or
 * consequence semantics from the operator's name.
 */
export const OPERATION_CLASSES =
  Object.freeze([
    "read",
    "write",
    "evaluate",
    "transform",
    "propose",
  ] as const);


export type OperationClass =
  typeof OPERATION_CLASSES[number];


/**
 * Operation lifecycle.
 *
 * `requested`
 *     The operation was created but has not crossed admission gates.
 *
 * `authorized`
 *     Authority was verified, but execution has not necessarily been
 *     allowed by OpenRisk.
 *
 * `gated`
 *     OpenRisk prevented execution or required review/escalation.
 *
 * `executing`
 *     Operator execution began.
 *
 * `completed`
 *     Operator execution ended and its structural outcome was recorded.
 *
 * `denied`
 *     Authority verification denied the operation.
 *
 * `rejected`
 *     The structural operation or candidate was rejected without being
 *     erased.
 *
 * `failed`
 *     Runtime execution failed.
 *
 * `canceled`
 *     The operation was intentionally abandoned.
 */
export const OPERATION_STATUSES =
  Object.freeze([
    "requested",
    "authorized",
    "gated",
    "executing",
    "completed",
    "denied",
    "rejected",
    "failed",
    "canceled",
  ] as const);


export type OperationStatus =
  typeof OPERATION_STATUSES[number];


/**
 * Structural outcome.
 *
 * Lifecycle and outcome remain separate.
 *
 * A completed operation may legitimately be inconclusive, deferred, or
 * produce no result.
 */
export const OPERATION_OUTCOMES =
  Object.freeze([
    "accepted",
    "recorded",
    "aligned",
    "misaligned",
    "differentiated",
    "resolved",
    "partially-resolved",
    "stabilized",
    "conditionally-stabilized",
    "recalled",
    "proposed",
    "evaluated",
    "inconclusive",
    "deferred",
    "branched",
    "rejected",
    "denied",
    "gated",
    "no-result",
    "failed",
  ] as const);


export type OperationOutcome =
  typeof OPERATION_OUTCOMES[number];


/**
 * Origin from which the operation entered the application.
 */
export const OPERATION_ORIGINS =
  Object.freeze([
    "http",
    "queue",
    "scheduled",
    "mcp",
    "internal",
    "test",
  ] as const);


export type OperationOrigin =
  typeof OPERATION_ORIGINS[number];


/**
 * Authority-verification state.
 */
export const OPERATION_AUTHORITY_STATUSES =
  Object.freeze([
    "not-checked",
    "verified",
    "denied",
    "revoked",
    "invalid-delegation",
  ] as const);


export type OperationAuthorityStatus =
  typeof OPERATION_AUTHORITY_STATUSES[number];


/**
 * Authority decision retained by the operation.
 *
 * This records an upstream OpenIAM decision. It does not perform that
 * decision.
 */
export interface OperationAuthority {
  readonly status:
    OperationAuthorityStatus;

  readonly subject?:
    string;

  readonly verifier?:
    string;

  readonly scopes:
    readonly string[];

  readonly delegationId?:
    string;

  readonly reviewId?:
    string;

  readonly verifiedAt?:
    string;
}


/**
 * Partial authority declaration accepted by the factory.
 */
export interface CreateOperationAuthorityInput {
  readonly status:
    OperationAuthorityStatus;

  readonly subject?:
    string;

  readonly verifier?:
    string;

  readonly scopes?:
    readonly string[];

  readonly delegationId?:
    string;

  readonly reviewId?:
    string;

  readonly verifiedAt?:
    string;
}


/**
 * OpenRisk state retained by the operation.
 */
export const OPERATION_RISK_STATUSES =
  Object.freeze([
    "not-classified",
    "classified",
    "allowed",
    "gated",
    "review-required",
    "escalated",
  ] as const);


export type OperationRiskStatus =
  typeof OPERATION_RISK_STATUSES[number];


/**
 * Consequence and OpenRisk decision.
 *
 * Declared and effective consequence remain separate. The initiating
 * caller cannot determine final consequence merely by declaring C0.
 */
export interface OperationRisk {
  readonly status:
    OperationRiskStatus;

  readonly declaredConsequence:
    SaiConsequenceLevel;

  readonly effectiveConsequence?:
    SaiConsequenceLevel;

  readonly reversible:
    boolean;

  readonly surfaces:
    readonly string[];

  readonly reviewRequired:
    boolean;

  readonly reviewId?:
    string;

  readonly classifier?:
    string;

  readonly classifiedAt?:
    string;
}


/**
 * Partial risk declaration accepted by the factory.
 */
export interface CreateOperationRiskInput {
  readonly status:
    OperationRiskStatus;

  readonly declaredConsequence:
    SaiConsequenceLevel;

  readonly effectiveConsequence?:
    SaiConsequenceLevel;

  readonly reversible:
    boolean;

  readonly surfaces?:
    readonly string[];

  readonly reviewRequired?:
    boolean;

  readonly reviewId?:
    string;

  readonly classifier?:
    string;

  readonly classifiedAt?:
    string;
}


/**
 * Structural inputs explicitly available to the operation.
 */
export interface OperationInputs {
  readonly recordIds:
    readonly string[];

  readonly evidenceIds:
    readonly string[];

  readonly stateIds:
    readonly string[];

  readonly candidateIds:
    readonly string[];

  readonly operationIds:
    readonly string[];
}


/**
 * Partial input declaration accepted by the factory.
 */
export interface CreateOperationInputs {
  readonly recordIds?:
    readonly string[];

  readonly evidenceIds?:
    readonly string[];

  readonly stateIds?:
    readonly string[];

  readonly candidateIds?:
    readonly string[];

  readonly operationIds?:
    readonly string[];
}


/**
 * Structural outputs attributed to the operation.
 *
 * These identifiers describe records intended for or admitted to
 * structural memory. Raw model or tool outputs remain separate.
 */
export interface OperationOutputs {
  readonly recordIds:
    readonly string[];

  readonly stateIds:
    readonly string[];

  readonly candidateIds:
    readonly string[];

  readonly branchIds:
    readonly string[];

  readonly lineageRecordIds:
    readonly string[];
}


/**
 * Partial output declaration accepted by the factory.
 */
export interface CreateOperationOutputs {
  readonly recordIds?:
    readonly string[];

  readonly stateIds?:
    readonly string[];

  readonly candidateIds?:
    readonly string[];

  readonly branchIds?:
    readonly string[];

  readonly lineageRecordIds?:
    readonly string[];
}


/**
 * Model participation.
 *
 * This records model involvement only. It grants no authority and does
 * not promote raw model output into canonical structural memory.
 */
export const OPERATION_MODEL_ROLES =
  Object.freeze([
    "candidate-generation",
    "extraction",
    "summarization",
    "classification-assist",
    "evaluation-assist",
  ] as const);


export type OperationModelRole =
  typeof OPERATION_MODEL_ROLES[number];


export interface OperationModel {
  readonly adapter:
    string;

  readonly model?:
    string;

  readonly inputId?:
    string;

  readonly outputId:
    string;

  readonly role:
    OperationModelRole;
}


/**
 * Tool invocation lifecycle.
 */
export const OPERATION_TOOL_STATUSES =
  Object.freeze([
    "requested",
    "authorized",
    "executed",
    "denied",
    "failed",
  ] as const);


export type OperationToolStatus =
  typeof OPERATION_TOOL_STATUSES[number];


/**
 * Tool participation.
 *
 * Tool capability remains separate from authority and OpenRisk.
 */
export interface OperationTool {
  readonly toolId:
    string;

  readonly invocationId:
    string;

  readonly status:
    OperationToolStatus;

  readonly consequence:
    SaiConsequenceLevel;
}


/**
 * Operation timing.
 */
export interface OperationTiming {
  readonly requestedAt:
    string;

  readonly authorizedAt?:
    string;

  readonly startedAt?:
    string;

  readonly completedAt?:
    string;
}


/**
 * Bounded runtime failure.
 *
 * Raw exceptions, stack traces, provider objects, credentials, and
 * arbitrary exception payloads do not belong in canonical operation
 * records.
 */
export interface OperationFailure {
  readonly code:
    string;

  readonly category:
    string;

  readonly message:
    string;

  readonly retryable:
    boolean;

  readonly failedAt:
    string;
}


/**
 * Operation lineage.
 *
 * Parent operations, input records, output records, resulting branches,
 * and supersession remain separate relationships.
 */
export interface OperationLineage {
  readonly recordId:
    string;

  readonly parentOperationIds:
    readonly string[];

  readonly inputRecordIds:
    readonly string[];

  readonly outputRecordIds:
    readonly string[];

  readonly branchIds:
    readonly string[];

  readonly supersedesOperationIds:
    readonly string[];
}


/**
 * Partial lineage declaration accepted by the factory.
 */
export interface CreateOperationLineageInput {
  readonly recordId:
    string;

  readonly parentOperationIds?:
    readonly string[];

  readonly inputRecordIds?:
    readonly string[];

  readonly outputRecordIds?:
    readonly string[];

  readonly branchIds?:
    readonly string[];

  readonly supersedesOperationIds?:
    readonly string[];
}


/**
 * Canonical immutable operation record.
 */
export interface OperationRecord {
  readonly id:
    string;

  readonly type:
    typeof OPERATION_RECORD_TYPE;

  readonly operator:
    OperationOperator;

  readonly class:
    OperationClass;

  readonly status:
    OperationStatus;

  readonly outcome?:
    OperationOutcome;

  readonly contextId:
    string;

  readonly correlationId:
    string;

  readonly origin:
    OperationOrigin;

  readonly observerId:
    string;

  readonly objectiveId:
    string;

  readonly regimeId:
    string;

  readonly authority:
    OperationAuthority;

  readonly risk:
    OperationRisk;

  readonly inputs:
    OperationInputs;

  readonly outputs:
    OperationOutputs;

  readonly model?:
    OperationModel;

  readonly tools:
    readonly OperationTool[];

  readonly timing:
    OperationTiming;

  readonly failure?:
    OperationFailure;

  readonly lineage:
    OperationLineage;

  readonly labels:
    readonly string[];
}


/**
 * Input used to construct an OperationRecord.
 */
export interface CreateOperationRecordInput {
  readonly id:
    string;

  readonly operator:
    OperationOperator;

  readonly class:
    OperationClass;

  readonly status:
    OperationStatus;

  readonly outcome?:
    OperationOutcome;

  readonly contextId:
    string;

  readonly correlationId:
    string;

  readonly origin:
    OperationOrigin;

  readonly observerId:
    string;

  readonly objectiveId:
    string;

  readonly regimeId:
    string;

  readonly authority:
    CreateOperationAuthorityInput;

  readonly risk:
    CreateOperationRiskInput;

  readonly inputs?:
    CreateOperationInputs;

  readonly outputs?:
    CreateOperationOutputs;

  readonly model?:
    OperationModel;

  readonly tools?:
    readonly OperationTool[];

  readonly timing:
    OperationTiming;

  readonly failure?:
    OperationFailure;

  readonly lineage:
    CreateOperationLineageInput;

  readonly labels?:
    readonly string[];
}


/**
 * Create and validate one canonical immutable operation record.
 *
 * The factory validates first, then copies and freezes application-owned
 * collections. It does not silently repair malformed chronology,
 * authority, risk, output, or lineage.
 */
export function createOperationRecord(
  input:
    CreateOperationRecordInput,
): OperationRecord {
  validateOperationInput(
    input,
  );

  const inputs:
    OperationInputs =
    Object.freeze({
      recordIds:
        frozenStrings(
          input.inputs
            ?.recordIds
          ?? [],
        ),

      evidenceIds:
        frozenStrings(
          input.inputs
            ?.evidenceIds
          ?? [],
        ),

      stateIds:
        frozenStrings(
          input.inputs
            ?.stateIds
          ?? [],
        ),

      candidateIds:
        frozenStrings(
          input.inputs
            ?.candidateIds
          ?? [],
        ),

      operationIds:
        frozenStrings(
          input.inputs
            ?.operationIds
          ?? [],
        ),
    });

  const outputs:
    OperationOutputs =
    Object.freeze({
      recordIds:
        frozenStrings(
          input.outputs
            ?.recordIds
          ?? [],
        ),

      stateIds:
        frozenStrings(
          input.outputs
            ?.stateIds
          ?? [],
        ),

      candidateIds:
        frozenStrings(
          input.outputs
            ?.candidateIds
          ?? [],
        ),

      branchIds:
        frozenStrings(
          input.outputs
            ?.branchIds
          ?? [],
        ),

      lineageRecordIds:
        frozenStrings(
          input.outputs
            ?.lineageRecordIds
          ?? [],
        ),
    });

  const authority:
    OperationAuthority =
    Object.freeze({
      status:
        input.authority.status,

      ...(input.authority.subject
        !== undefined
        ? {
            subject:
              input.authority.subject,
          }
        : {}),

      ...(input.authority.verifier
        !== undefined
        ? {
            verifier:
              input.authority.verifier,
          }
        : {}),

      scopes:
        frozenStrings(
          input.authority.scopes
          ?? [],
        ),

      ...(input.authority.delegationId
        !== undefined
        ? {
            delegationId:
              input.authority
                .delegationId,
          }
        : {}),

      ...(input.authority.reviewId
        !== undefined
        ? {
            reviewId:
              input.authority.reviewId,
          }
        : {}),

      ...(input.authority.verifiedAt
        !== undefined
        ? {
            verifiedAt:
              input.authority
                .verifiedAt,
          }
        : {}),
    });

  const risk:
    OperationRisk =
    Object.freeze({
      status:
        input.risk.status,

      declaredConsequence:
        input.risk
          .declaredConsequence,

      ...(input.risk
        .effectiveConsequence
        !== undefined
        ? {
            effectiveConsequence:
              input.risk
                .effectiveConsequence,
          }
        : {}),

      reversible:
        input.risk.reversible,

      surfaces:
        frozenStrings(
          input.risk.surfaces
          ?? [],
        ),

      reviewRequired:
        input.risk
          .reviewRequired
        ?? false,

      ...(input.risk.reviewId
        !== undefined
        ? {
            reviewId:
              input.risk.reviewId,
          }
        : {}),

      ...(input.risk.classifier
        !== undefined
        ? {
            classifier:
              input.risk.classifier,
          }
        : {}),

      ...(input.risk.classifiedAt
        !== undefined
        ? {
            classifiedAt:
              input.risk.classifiedAt,
          }
        : {}),
    });

  const tools =
    Object.freeze(
      (
        input.tools
        ?? []
      ).map(
        tool =>
          Object.freeze({
            toolId:
              tool.toolId,

            invocationId:
              tool.invocationId,

            status:
              tool.status,

            consequence:
              tool.consequence,
          }),
      ),
    );

  const timing:
    OperationTiming =
    Object.freeze({
      requestedAt:
        input.timing.requestedAt,

      ...(input.timing.authorizedAt
        !== undefined
        ? {
            authorizedAt:
              input.timing.authorizedAt,
          }
        : {}),

      ...(input.timing.startedAt
        !== undefined
        ? {
            startedAt:
              input.timing.startedAt,
          }
        : {}),

      ...(input.timing.completedAt
        !== undefined
        ? {
            completedAt:
              input.timing.completedAt,
          }
        : {}),
    });

  const lineage:
    OperationLineage =
    Object.freeze({
      recordId:
        input.lineage.recordId,

      parentOperationIds:
        frozenStrings(
          input.lineage
            .parentOperationIds
          ?? [],
        ),

      inputRecordIds:
        frozenStrings(
          input.lineage
            .inputRecordIds
          ?? [],
        ),

      outputRecordIds:
        frozenStrings(
          input.lineage
            .outputRecordIds
          ?? [],
        ),

      branchIds:
        frozenStrings(
          input.lineage.branchIds
          ?? [],
        ),

      supersedesOperationIds:
        frozenStrings(
          input.lineage
            .supersedesOperationIds
          ?? [],
        ),
    });

  const record:
    OperationRecord = {
      id:
        input.id,

      type:
        OPERATION_RECORD_TYPE,

      operator:
        input.operator,

      class:
        input.class,

      status:
        input.status,

      ...(input.outcome
        !== undefined
        ? {
            outcome:
              input.outcome,
          }
        : {}),

      contextId:
        input.contextId,

      correlationId:
        input.correlationId,

      origin:
        input.origin,

      observerId:
        input.observerId,

      objectiveId:
        input.objectiveId,

      regimeId:
        input.regimeId,

      authority,

      risk,

      inputs,

      outputs,

      ...(input.model
        !== undefined
        ? {
            model:
              Object.freeze({
                adapter:
                  input.model.adapter,

                ...(input.model.model
                  !== undefined
                  ? {
                      model:
                        input.model.model,
                    }
                  : {}),

                ...(input.model.inputId
                  !== undefined
                  ? {
                      inputId:
                        input.model
                          .inputId,
                    }
                  : {}),

                outputId:
                  input.model.outputId,

                role:
                  input.model.role,
              }),
          }
        : {}),

      tools,

      timing,

      ...(input.failure
        !== undefined
        ? {
            failure:
              Object.freeze({
                code:
                  input.failure.code,

                category:
                  input.failure.category,

                message:
                  input.failure.message,

                retryable:
                  input.failure.retryable,

                failedAt:
                  input.failure.failedAt,
              }),
          }
        : {}),

      lineage,

      labels:
        frozenStrings(
          input.labels
          ?? [],
        ),
    };

  return deepFreeze(
    record,
  );
}


/**
 * Validate an existing operation record.
 *
 * This protects repository, serialization, recall, and test boundaries
 * where data may not have been created by the factory.
 */
export function assertOperationRecord(
  value:
    unknown,
): asserts value is OperationRecord {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw operationError(
      "INVALID_OPERATION_RECORD",
      "Operation record must be an ordinary object.",
    );
  }

  if (
    value.type
    !== OPERATION_RECORD_TYPE
  ) {
    throw operationError(
      "INVALID_OPERATION_TYPE",
      "Operation record has an invalid type discriminator.",
      "operation.type",
    );
  }

  validateRequiredString(
    value.id,
    "operation.id",
  );

  if (
    !isOperationOperator(
      value.operator,
    )
  ) {
    throw operationError(
      "INVALID_OPERATION_OPERATOR",
      "Operation record has an unsupported operator.",
      "operation.operator",
    );
  }

  if (
    !isOperationClass(
      value.class,
    )
  ) {
    throw operationError(
      "INVALID_OPERATION_CLASS",
      "Operation record has an unsupported class.",
      "operation.class",
    );
  }

  if (
    !isOperationStatus(
      value.status,
    )
  ) {
    throw operationError(
      "INVALID_OPERATION_STATUS",
      "Operation record has an unsupported lifecycle status.",
      "operation.status",
    );
  }

  if (
    value.outcome !== undefined
    && !isOperationOutcome(
      value.outcome,
    )
  ) {
    throw operationError(
      "INVALID_OPERATION_OUTCOME",
      "Operation record has an unsupported structural outcome.",
      "operation.outcome",
    );
  }

  validateRequiredString(
    value.contextId,
    "operation.contextId",
  );

  validateCorrelationId(
    value.correlationId,
  );

  if (
    !isOperationOrigin(
      value.origin,
    )
  ) {
    throw operationError(
      "INVALID_OPERATION_ORIGIN",
      "Operation record has an unsupported origin.",
      "operation.origin",
    );
  }

  validateRequiredString(
    value.observerId,
    "operation.observerId",
  );

  validateRequiredString(
    value.objectiveId,
    "operation.objectiveId",
  );

  validateRequiredString(
    value.regimeId,
    "operation.regimeId",
  );

  validateAuthority(
    value.authority,
  );

  validateRisk(
    value.risk,
  );

  validateInputs(
    value.inputs,
  );

  validateOutputs(
    value.outputs,
  );

  if (
    value.model !== undefined
  ) {
    validateModel(
      value.model,
    );
  }

  validateTools(
    value.tools,
  );

  validateTiming(
    value.timing,
  );

  if (
    value.failure !== undefined
  ) {
    validateFailure(
      value.failure,
    );
  }

  validateLineage(
    value.lineage,
    value.id as string,
  );

  validateStringCollection(
    value.labels,
    "operation.labels",
  );

  validateOperationSemantics(
    value as unknown as
      OperationRecord,
  );
}


/**
 * Non-throwing operation-record guard.
 */
export function isOperationRecord(
  value:
    unknown,
): value is OperationRecord {
  try {
    assertOperationRecord(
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
export function isApplicationOperationName(
  value:
    unknown,
): value is ApplicationOperationName {
  return (
    typeof value === "string"
    && (
      APPLICATION_OPERATION_NAMES as
        readonly string[]
    ).includes(
      value,
    )
  );
}


export function isOperationOperator(
  value:
    unknown,
): value is OperationOperator {
  return (
    isSaiOperatorName(
      value,
    )
    || isApplicationOperationName(
      value,
    )
  );
}


export function isOperationClass(
  value:
    unknown,
): value is OperationClass {
  return includesString(
    OPERATION_CLASSES,
    value,
  );
}


export function isOperationStatus(
  value:
    unknown,
): value is OperationStatus {
  return includesString(
    OPERATION_STATUSES,
    value,
  );
}


export function isOperationOutcome(
  value:
    unknown,
): value is OperationOutcome {
  return includesString(
    OPERATION_OUTCOMES,
    value,
  );
}


export function isOperationOrigin(
  value:
    unknown,
): value is OperationOrigin {
  return includesString(
    OPERATION_ORIGINS,
    value,
  );
}


export function isOperationAuthorityStatus(
  value:
    unknown,
): value is OperationAuthorityStatus {
  return includesString(
    OPERATION_AUTHORITY_STATUSES,
    value,
  );
}


export function isOperationRiskStatus(
  value:
    unknown,
): value is OperationRiskStatus {
  return includesString(
    OPERATION_RISK_STATUSES,
    value,
  );
}


export function isOperationModelRole(
  value:
    unknown,
): value is OperationModelRole {
  return includesString(
    OPERATION_MODEL_ROLES,
    value,
  );
}


export function isOperationToolStatus(
  value:
    unknown,
): value is OperationToolStatus {
  return includesString(
    OPERATION_TOOL_STATUSES,
    value,
  );
}


/**
 * Validate factory input by constructing its normalized record shape
 * and passing it through the canonical assertion boundary.
 */
function validateOperationInput(
  input:
    CreateOperationRecordInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw operationError(
      "INVALID_OPERATION_INPUT",
      "Operation input must be an ordinary object.",
    );
  }

  const normalized:
    OperationRecord = {
      id:
        input.id,

      type:
        OPERATION_RECORD_TYPE,

      operator:
        input.operator,

      class:
        input.class,

      status:
        input.status,

      ...(input.outcome
        !== undefined
        ? {
            outcome:
              input.outcome,
          }
        : {}),

      contextId:
        input.contextId,

      correlationId:
        input.correlationId,

      origin:
        input.origin,

      observerId:
        input.observerId,

      objectiveId:
        input.objectiveId,

      regimeId:
        input.regimeId,

      authority: {
        status:
          input.authority.status,

        ...(input.authority.subject
          !== undefined
          ? {
              subject:
                input.authority.subject,
            }
          : {}),

        ...(input.authority.verifier
          !== undefined
          ? {
              verifier:
                input.authority.verifier,
            }
          : {}),

        scopes:
          input.authority.scopes
          ?? [],

        ...(input.authority
          .delegationId
          !== undefined
          ? {
              delegationId:
                input.authority
                  .delegationId,
            }
          : {}),

        ...(input.authority.reviewId
          !== undefined
          ? {
              reviewId:
                input.authority.reviewId,
            }
          : {}),

        ...(input.authority.verifiedAt
          !== undefined
          ? {
              verifiedAt:
                input.authority
                  .verifiedAt,
            }
          : {}),
      },

      risk: {
        status:
          input.risk.status,

        declaredConsequence:
          input.risk
            .declaredConsequence,

        ...(input.risk
          .effectiveConsequence
          !== undefined
          ? {
              effectiveConsequence:
                input.risk
                  .effectiveConsequence,
            }
          : {}),

        reversible:
          input.risk.reversible,

        surfaces:
          input.risk.surfaces
          ?? [],

        reviewRequired:
          input.risk
            .reviewRequired
          ?? false,

        ...(input.risk.reviewId
          !== undefined
          ? {
              reviewId:
                input.risk.reviewId,
            }
          : {}),

        ...(input.risk.classifier
          !== undefined
          ? {
              classifier:
                input.risk.classifier,
            }
          : {}),

        ...(input.risk.classifiedAt
          !== undefined
          ? {
              classifiedAt:
                input.risk.classifiedAt,
            }
          : {}),
      },

      inputs: {
        recordIds:
          input.inputs?.recordIds
          ?? [],

        evidenceIds:
          input.inputs?.evidenceIds
          ?? [],

        stateIds:
          input.inputs?.stateIds
          ?? [],

        candidateIds:
          input.inputs
            ?.candidateIds
          ?? [],

        operationIds:
          input.inputs
            ?.operationIds
          ?? [],
      },

      outputs: {
        recordIds:
          input.outputs?.recordIds
          ?? [],

        stateIds:
          input.outputs?.stateIds
          ?? [],

        candidateIds:
          input.outputs
            ?.candidateIds
          ?? [],

        branchIds:
          input.outputs?.branchIds
          ?? [],

        lineageRecordIds:
          input.outputs
            ?.lineageRecordIds
          ?? [],
      },

      ...(input.model !== undefined
        ? {
            model:
              input.model,
          }
        : {}),

      tools:
        input.tools
        ?? [],

      timing:
        input.timing,

      ...(input.failure !== undefined
        ? {
            failure:
              input.failure,
          }
        : {}),

      lineage: {
        recordId:
          input.lineage.recordId,

        parentOperationIds:
          input.lineage
            .parentOperationIds
          ?? [],

        inputRecordIds:
          input.lineage
            .inputRecordIds
          ?? [],

        outputRecordIds:
          input.lineage
            .outputRecordIds
          ?? [],

        branchIds:
          input.lineage.branchIds
          ?? [],

        supersedesOperationIds:
          input.lineage
            .supersedesOperationIds
          ?? [],
      },

      labels:
        input.labels
        ?? [],
    };

  assertOperationRecord(
    normalized,
  );
}


/**
 * Validate authority structure.
 */
function validateAuthority(
  value:
    unknown,
): asserts value is OperationAuthority {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw operationError(
      "INVALID_OPERATION_AUTHORITY",
      "Operation authority must be an ordinary object.",
      "operation.authority",
    );
  }

  if (
    !isOperationAuthorityStatus(
      value.status,
    )
  ) {
    throw operationError(
      "INVALID_AUTHORITY_STATUS",
      "Operation authority has an unsupported status.",
      "operation.authority.status",
    );
  }

  validateStringCollection(
    value.scopes,
    "operation.authority.scopes",
  );

  if (
    value.subject !== undefined
  ) {
    validateRequiredString(
      value.subject,
      "operation.authority.subject",
    );
  }

  if (
    value.verifier !== undefined
  ) {
    validateStructuralName(
      value.verifier,
      "operation.authority.verifier",
    );
  }

  if (
    value.delegationId
    !== undefined
  ) {
    validateRequiredString(
      value.delegationId,
      "operation.authority.delegationId",
    );
  }

  if (
    value.reviewId !== undefined
  ) {
    validateRequiredString(
      value.reviewId,
      "operation.authority.reviewId",
    );
  }

  if (
    value.verifiedAt !== undefined
  ) {
    validateTimestamp(
      value.verifiedAt,
      "operation.authority.verifiedAt",
    );
  }

  if (
    value.status === "verified"
    && (
      value.subject === undefined
      || value.verifier === undefined
      || value.verifiedAt === undefined
    )
  ) {
    throw operationError(
      "INCOMPLETE_VERIFIED_AUTHORITY",
      "Verified authority requires a subject, verifier, and timestamp.",
      "operation.authority",
    );
  }

  if (
    value.status === "not-checked"
    && (
      value.subject !== undefined
      || value.verifier !== undefined
      || (
        value.scopes as
          readonly string[]
      ).length > 0
      || value.delegationId
        !== undefined
      || value.reviewId !== undefined
      || value.verifiedAt
        !== undefined
    )
  ) {
    throw operationError(
      "UNCHECKED_AUTHORITY_WITH_METADATA",
      "Unchecked authority cannot carry verification metadata.",
      "operation.authority",
    );
  }
}


/**
 * Validate consequence and OpenRisk structure.
 */
function validateRisk(
  value:
    unknown,
): asserts value is OperationRisk {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw operationError(
      "INVALID_OPERATION_RISK",
      "Operation risk must be an ordinary object.",
      "operation.risk",
    );
  }

  if (
    !isOperationRiskStatus(
      value.status,
    )
  ) {
    throw operationError(
      "INVALID_RISK_STATUS",
      "Operation risk has an unsupported status.",
      "operation.risk.status",
    );
  }

  if (
    !isSaiConsequenceLevel(
      value.declaredConsequence,
    )
  ) {
    throw operationError(
      "INVALID_DECLARED_CONSEQUENCE",
      "Operation risk has an unsupported declared consequence.",
      "operation.risk.declaredConsequence",
    );
  }

  if (
    value.effectiveConsequence
    !== undefined
    && !isSaiConsequenceLevel(
      value.effectiveConsequence,
    )
  ) {
    throw operationError(
      "INVALID_EFFECTIVE_CONSEQUENCE",
      "Operation risk has an unsupported effective consequence.",
      "operation.risk.effectiveConsequence",
    );
  }

  if (
    typeof value.reversible
    !== "boolean"
  ) {
    throw operationError(
      "INVALID_OPERATION_RISK",
      "Operation reversibility must be boolean.",
      "operation.risk.reversible",
    );
  }

  validateStringCollection(
    value.surfaces,
    "operation.risk.surfaces",
  );

  if (
    typeof value.reviewRequired
    !== "boolean"
  ) {
    throw operationError(
      "INVALID_OPERATION_RISK",
      "Operation review requirement must be boolean.",
      "operation.risk.reviewRequired",
    );
  }

  if (
    value.reviewId !== undefined
  ) {
    validateRequiredString(
      value.reviewId,
      "operation.risk.reviewId",
    );
  }

  if (
    value.classifier !== undefined
  ) {
    validateStructuralName(
      value.classifier,
      "operation.risk.classifier",
    );
  }

  if (
    value.classifiedAt !== undefined
  ) {
    validateTimestamp(
      value.classifiedAt,
      "operation.risk.classifiedAt",
    );
  }

  if (
    value.status !== "not-classified"
    && (
      value.effectiveConsequence
      === undefined
      || value.classifier === undefined
      || value.classifiedAt
        === undefined
    )
  ) {
    throw operationError(
      "INCOMPLETE_RISK_CLASSIFICATION",
      "A classified risk decision requires effective consequence, classifier, and timestamp.",
      "operation.risk",
    );
  }

  if (
    value.status === "not-classified"
    && (
      value.effectiveConsequence
        !== undefined
      || value.classifier !== undefined
      || value.classifiedAt
        !== undefined
    )
  ) {
    throw operationError(
      "UNCLASSIFIED_RISK_WITH_METADATA",
      "Unclassified risk cannot carry classification metadata.",
      "operation.risk",
    );
  }

  if (
    value.reviewRequired
    && value.reviewId === undefined
  ) {
    throw operationError(
      "RISK_REVIEW_WITHOUT_IDENTIFIER",
      "Required OpenRisk review must identify its review record.",
      "operation.risk.reviewId",
    );
  }
}


/**
 * Validate structural inputs.
 */
function validateInputs(
  value:
    unknown,
): asserts value is OperationInputs {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw operationError(
      "INVALID_OPERATION_INPUTS",
      "Operation inputs must be an ordinary object.",
      "operation.inputs",
    );
  }

  validateStringCollection(
    value.recordIds,
    "operation.inputs.recordIds",
  );

  validateStringCollection(
    value.evidenceIds,
    "operation.inputs.evidenceIds",
  );

  validateStringCollection(
    value.stateIds,
    "operation.inputs.stateIds",
  );

  validateStringCollection(
    value.candidateIds,
    "operation.inputs.candidateIds",
  );

  validateStringCollection(
    value.operationIds,
    "operation.inputs.operationIds",
  );
}


/**
 * Validate structural outputs.
 */
function validateOutputs(
  value:
    unknown,
): asserts value is OperationOutputs {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw operationError(
      "INVALID_OPERATION_OUTPUTS",
      "Operation outputs must be an ordinary object.",
      "operation.outputs",
    );
  }

  validateStringCollection(
    value.recordIds,
    "operation.outputs.recordIds",
  );

  validateStringCollection(
    value.stateIds,
    "operation.outputs.stateIds",
  );

  validateStringCollection(
    value.candidateIds,
    "operation.outputs.candidateIds",
  );

  validateStringCollection(
    value.branchIds,
    "operation.outputs.branchIds",
  );

  validateStringCollection(
    value.lineageRecordIds,
    "operation.outputs.lineageRecordIds",
  );
}


/**
 * Validate model participation.
 */
function validateModel(
  value:
    unknown,
): asserts value is OperationModel {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw operationError(
      "INVALID_OPERATION_MODEL",
      "Operation model participation must be an ordinary object.",
      "operation.model",
    );
  }

  validateStructuralName(
    value.adapter,
    "operation.model.adapter",
  );

  if (
    value.model !== undefined
  ) {
    validateRequiredString(
      value.model,
      "operation.model.model",
    );
  }

  if (
    value.inputId !== undefined
  ) {
    validateRequiredString(
      value.inputId,
      "operation.model.inputId",
    );
  }

  validateRequiredString(
    value.outputId,
    "operation.model.outputId",
  );

  if (
    !isOperationModelRole(
      value.role,
    )
  ) {
    throw operationError(
      "INVALID_MODEL_ROLE",
      "Operation model has an unsupported role.",
      "operation.model.role",
    );
  }
}


/**
 * Validate tool participation.
 */
function validateTools(
  value:
    unknown,
): asserts value is readonly OperationTool[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw operationError(
      "INVALID_OPERATION_TOOLS",
      "Operation tools must be an array.",
      "operation.tools",
    );
  }

  const invocationIds:
    string[] = [];

  for (
    const tool
    of value
  ) {
    if (
      !isOrdinaryRecord(
        tool,
      )
    ) {
      throw operationError(
        "INVALID_OPERATION_TOOL",
        "Operation tool entry must be an ordinary object.",
        "operation.tools",
      );
    }

    validateRequiredString(
      tool.toolId,
      "operation.tools.toolId",
    );

    validateRequiredString(
      tool.invocationId,
      "operation.tools.invocationId",
    );

    if (
      !isOperationToolStatus(
        tool.status,
      )
    ) {
      throw operationError(
        "INVALID_TOOL_STATUS",
        "Operation tool has an unsupported status.",
        "operation.tools.status",
      );
    }

    if (
      !isSaiConsequenceLevel(
        tool.consequence,
      )
    ) {
      throw operationError(
        "INVALID_TOOL_CONSEQUENCE",
        "Operation tool has an unsupported consequence.",
        "operation.tools.consequence",
      );
    }

    invocationIds.push(
      tool.invocationId,
    );
  }

  assertUniqueStrings(
    invocationIds,
    "operation.tools.invocationId",
  );
}


/**
 * Validate timing structure and chronology.
 */
function validateTiming(
  value:
    unknown,
): asserts value is OperationTiming {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw operationError(
      "INVALID_OPERATION_TIMING",
      "Operation timing must be an ordinary object.",
      "operation.timing",
    );
  }

  validateTimestamp(
    value.requestedAt,
    "operation.timing.requestedAt",
  );

  if (
    value.authorizedAt !== undefined
  ) {
    validateTimestamp(
      value.authorizedAt,
      "operation.timing.authorizedAt",
    );

    if (
      Date.parse(
        value.authorizedAt,
      )
      < Date.parse(
        value.requestedAt,
      )
    ) {
      throw operationError(
        "AUTHORIZATION_BEFORE_REQUEST",
        "Operation authorization cannot precede its request.",
        "operation.timing.authorizedAt",
      );
    }
  }

  if (
    value.startedAt !== undefined
  ) {
    validateTimestamp(
      value.startedAt,
      "operation.timing.startedAt",
    );

    if (
      Date.parse(
        value.startedAt,
      )
      < Date.parse(
        value.requestedAt,
      )
    ) {
      throw operationError(
        "EXECUTION_BEFORE_REQUEST",
        "Operation execution cannot precede its request.",
        "operation.timing.startedAt",
      );
    }

    if (
      value.authorizedAt !== undefined
      && Date.parse(
        value.startedAt,
      )
      < Date.parse(
        value.authorizedAt,
      )
    ) {
      throw operationError(
        "EXECUTION_BEFORE_AUTHORIZATION",
        "Operation execution cannot precede authorization.",
        "operation.timing.startedAt",
      );
    }
  }

  if (
    value.completedAt !== undefined
  ) {
    validateTimestamp(
      value.completedAt,
      "operation.timing.completedAt",
    );

    if (
      Date.parse(
        value.completedAt,
      )
      < Date.parse(
        value.requestedAt,
      )
    ) {
      throw operationError(
        "COMPLETION_BEFORE_REQUEST",
        "Operation completion cannot precede its request.",
        "operation.timing.completedAt",
      );
    }

    if (
      value.startedAt !== undefined
      && Date.parse(
        value.completedAt,
      )
      < Date.parse(
        value.startedAt,
      )
    ) {
      throw operationError(
        "COMPLETION_BEFORE_EXECUTION",
        "Operation completion cannot precede execution.",
        "operation.timing.completedAt",
      );
    }
  }
}


/**
 * Validate bounded failure metadata.
 */
function validateFailure(
  value:
    unknown,
): asserts value is OperationFailure {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw operationError(
      "INVALID_OPERATION_FAILURE",
      "Operation failure must be an ordinary object.",
      "operation.failure",
    );
  }

  validateStructuralName(
    value.code,
    "operation.failure.code",
  );

  validateStructuralName(
    value.category,
    "operation.failure.category",
  );

  validateRequiredString(
    value.message,
    "operation.failure.message",
  );

  if (
    typeof value.retryable
    !== "boolean"
  ) {
    throw operationError(
      "INVALID_OPERATION_FAILURE",
      "Operation failure retryability must be boolean.",
      "operation.failure.retryable",
    );
  }

  validateTimestamp(
    value.failedAt,
    "operation.failure.failedAt",
  );
}


/**
 * Validate operation lineage.
 */
function validateLineage(
  value:
    unknown,

  operationId:
    string,
): asserts value is OperationLineage {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw operationError(
      "INVALID_OPERATION_LINEAGE",
      "Operation lineage must be an ordinary object.",
      "operation.lineage",
    );
  }

  validateRequiredString(
    value.recordId,
    "operation.lineage.recordId",
  );

  validateStringCollection(
    value.parentOperationIds,
    "operation.lineage.parentOperationIds",
  );

  validateStringCollection(
    value.inputRecordIds,
    "operation.lineage.inputRecordIds",
  );

  validateStringCollection(
    value.outputRecordIds,
    "operation.lineage.outputRecordIds",
  );

  validateStringCollection(
    value.branchIds,
    "operation.lineage.branchIds",
  );

  validateStringCollection(
    value.supersedesOperationIds,
    "operation.lineage.supersedesOperationIds",
  );

  if (
    (
      value.parentOperationIds as
        readonly string[]
    ).includes(
      operationId,
    )
    || (
      value.supersedesOperationIds as
        readonly string[]
    ).includes(
      operationId,
    )
  ) {
    throw operationError(
      "SELF_REFERENTIAL_OPERATION_LINEAGE",
      "An operation cannot be its own parent or superseded operation.",
      "operation.lineage",
      [
        operationId,
      ],
    );
  }

  assertNoOverlap(
    value.parentOperationIds as
      readonly string[],

    value.supersedesOperationIds as
      readonly string[],

    "An operation cannot use the same operation as both parent and superseded operation.",

    "operation.lineage",
  );
}


/**
 * Validate cross-field operation semantics.
 */
function validateOperationSemantics(
  value:
    OperationRecord,
): void {
  // ---------------------------------------------------------
  // Identity boundaries
  // ---------------------------------------------------------

  if (
    value.id === value.contextId
    || value.id === value.correlationId
    || value.contextId
      === value.correlationId
  ) {
    throw operationError(
      "OPERATION_IDENTITY_COLLISION",
      "Operation, context, and correlation identities must remain distinct.",
      "operation",
    );
  }


  // ---------------------------------------------------------
  // Authority consistency
  // ---------------------------------------------------------

  if (
    (
      value.status === "authorized"
      || value.status === "executing"
      || value.status === "completed"
    )
    && value.authority.status
    !== "verified"
  ) {
    throw operationError(
      "EXECUTION_WITHOUT_AUTHORITY",
      "Authorized, executing, and completed operations require verified authority.",
      "operation.authority.status",
    );
  }

  if (
    value.status === "denied"
    && value.authority.status
    !== "denied"
    && value.authority.status
    !== "revoked"
    && value.authority.status
    !== "invalid-delegation"
  ) {
    throw operationError(
      "DENIED_OPERATION_WITHOUT_AUTHORITY_DENIAL",
      "A denied operation requires an explicit authority denial state.",
      "operation.authority.status",
    );
  }

  if (
    value.authority.reviewId
    !== undefined
    && value.risk.reviewId
    !== undefined
    && value.authority.reviewId
    !== value.risk.reviewId
  ) {
    throw operationError(
      "OPERATION_REVIEW_MISMATCH",
      "Authority and risk decisions identify different reviews.",
      "operation.risk.reviewId",
    );
  }


  // ---------------------------------------------------------
  // OpenRisk consistency
  // ---------------------------------------------------------

  if (
    (
      value.status === "executing"
      || value.status === "completed"
    )
    && value.risk.status
    !== "allowed"
  ) {
    throw operationError(
      "EXECUTION_WITHOUT_RISK_ALLOWANCE",
      "Executing and completed operations require an allowed OpenRisk decision.",
      "operation.risk.status",
    );
  }

  if (
    value.status === "gated"
    && value.risk.status
    !== "gated"
    && value.risk.status
    !== "review-required"
    && value.risk.status
    !== "escalated"
  ) {
    throw operationError(
      "GATED_OPERATION_WITHOUT_RISK_GATE",
      "A gated operation requires an explicit OpenRisk gate, review, or escalation state.",
      "operation.risk.status",
    );
  }


  // ---------------------------------------------------------
  // Outcome consistency
  // ---------------------------------------------------------

  if (
    value.status === "completed"
    && value.outcome === undefined
  ) {
    throw operationError(
      "COMPLETED_OPERATION_WITHOUT_OUTCOME",
      "A completed operation requires an explicit structural outcome.",
      "operation.outcome",
    );
  }

  if (
    value.status === "denied"
    && value.outcome !== "denied"
  ) {
    throw operationError(
      "DENIED_OUTCOME_MISMATCH",
      "A denied operation must retain denied outcome.",
      "operation.outcome",
    );
  }

  if (
    value.status === "gated"
    && value.outcome !== "gated"
  ) {
    throw operationError(
      "GATED_OUTCOME_MISMATCH",
      "A gated operation must retain gated outcome.",
      "operation.outcome",
    );
  }

  if (
    value.status === "rejected"
    && value.outcome !== "rejected"
  ) {
    throw operationError(
      "REJECTED_OUTCOME_MISMATCH",
      "A rejected operation must retain rejected outcome.",
      "operation.outcome",
    );
  }

  if (
    value.status === "failed"
    && value.outcome !== "failed"
  ) {
    throw operationError(
      "FAILED_OUTCOME_MISMATCH",
      "A failed operation must retain failed outcome.",
      "operation.outcome",
    );
  }

  if (
    value.status !== "completed"
    && value.outcome !== undefined
    && value.outcome !== "denied"
    && value.outcome !== "gated"
    && value.outcome !== "rejected"
    && value.outcome !== "failed"
  ) {
    throw operationError(
      "PREMATURE_OPERATION_OUTCOME",
      "A non-completed operation cannot declare a successful structural outcome.",
      "operation.outcome",
    );
  }


  // ---------------------------------------------------------
  // Failure consistency
  // ---------------------------------------------------------

  if (
    value.status === "failed"
    && value.failure === undefined
  ) {
    throw operationError(
      "FAILED_OPERATION_WITHOUT_FAILURE",
      "A failed operation requires bounded failure metadata.",
      "operation.failure",
    );
  }

  if (
    value.status !== "failed"
    && value.failure !== undefined
  ) {
    throw operationError(
      "FAILURE_ON_NONFAILED_OPERATION",
      "Failure metadata may appear only on a failed operation.",
      "operation.failure",
    );
  }

  if (
    value.failure !== undefined
    && value.timing.completedAt
    !== undefined
    && Date.parse(
      value.failure.failedAt,
    )
    > Date.parse(
      value.timing.completedAt,
    )
  ) {
    throw operationError(
      "FAILURE_AFTER_COMPLETION",
      "Operation failure cannot occur after operation completion.",
      "operation.failure.failedAt",
    );
  }


  // ---------------------------------------------------------
  // Lifecycle timing
  // ---------------------------------------------------------

  if (
    value.status === "authorized"
    && value.timing.authorizedAt
    === undefined
  ) {
    throw operationError(
      "AUTHORIZED_WITHOUT_TIMESTAMP",
      "An authorized operation requires an authorization timestamp.",
      "operation.timing.authorizedAt",
    );
  }

  if (
    value.status === "executing"
    && value.timing.startedAt
    === undefined
  ) {
    throw operationError(
      "EXECUTING_WITHOUT_TIMESTAMP",
      "An executing operation requires a start timestamp.",
      "operation.timing.startedAt",
    );
  }

  if (
    (
      value.status === "completed"
      || value.status === "failed"
    )
    && value.timing.completedAt
    === undefined
  ) {
    throw operationError(
      "TERMINAL_OPERATION_WITHOUT_TIMESTAMP",
      "A completed or failed operation requires a completion timestamp.",
      "operation.timing.completedAt",
    );
  }


  // ---------------------------------------------------------
  // Input and output lineage
  // ---------------------------------------------------------

  assertSameIdentifierSet(
    value.inputs.recordIds,
    value.lineage.inputRecordIds,
    "Operation lineage inputs must exactly match operation input records.",
    "operation.lineage.inputRecordIds",
  );

  assertSameIdentifierSet(
    value.outputs.recordIds,
    value.lineage.outputRecordIds,
    "Operation lineage outputs must exactly match operation output records.",
    "operation.lineage.outputRecordIds",
  );

  assertSameIdentifierSet(
    value.outputs.branchIds,
    value.lineage.branchIds,
    "Operation lineage branches must exactly match operation output branches.",
    "operation.lineage.branchIds",
  );


  // ---------------------------------------------------------
  // Model boundary
  // ---------------------------------------------------------

  if (
    value.model !== undefined
    && (
      value.outputs.recordIds
        .includes(
          value.model.outputId,
        )
      || value.outputs.stateIds
        .includes(
          value.model.outputId,
        )
      || value.outputs.candidateIds
        .includes(
          value.model.outputId,
        )
    )
  ) {
    throw operationError(
      "RAW_MODEL_OUTPUT_CANONICALIZED",
      "Raw model output cannot be represented directly as a canonical structural output.",
      "operation.model.outputId",
      [
        value.model.outputId,
      ],
    );
  }


  // ---------------------------------------------------------
  // Tool boundary
  // ---------------------------------------------------------

  for (
    const tool
    of value.tools
  ) {
    if (
      tool.status === "executed"
      && value.authority.status
      !== "verified"
    ) {
      throw operationError(
        "TOOL_EXECUTED_WITHOUT_AUTHORITY",
        "An executed tool requires verified operation authority.",
        "operation.tools.status",
        [
          tool.invocationId,
        ],
      );
    }

    if (
      tool.status === "executed"
      && value.risk.status
      !== "allowed"
    ) {
      throw operationError(
        "TOOL_EXECUTED_WITHOUT_RISK_ALLOWANCE",
        "An executed tool requires an allowed OpenRisk decision.",
        "operation.tools.status",
        [
          tool.invocationId,
        ],
      );
    }
  }
}


/**
 * Operation-record error vocabulary.
 *
 * These errors represent malformed records or broken construction.
 *
 * They do not represent:
 *
 *   - a denied authority request;
 *   - an OpenRisk gate;
 *   - a rejected structural result;
 *   - an inconclusive operation;
 *   - a no-result recall;
 *   - epistemic disagreement;
 *   - a completed operation whose output is false.
 */
export type OperationRecordErrorCode =
  | "INVALID_OPERATION_INPUT"
  | "INVALID_OPERATION_RECORD"
  | "INVALID_OPERATION_TYPE"
  | "INVALID_OPERATION_OPERATOR"
  | "INVALID_OPERATION_CLASS"
  | "INVALID_OPERATION_STATUS"
  | "INVALID_OPERATION_OUTCOME"
  | "INVALID_OPERATION_ORIGIN"
  | "INVALID_OPERATION_AUTHORITY"
  | "INVALID_AUTHORITY_STATUS"
  | "INCOMPLETE_VERIFIED_AUTHORITY"
  | "UNCHECKED_AUTHORITY_WITH_METADATA"
  | "INVALID_OPERATION_RISK"
  | "INVALID_RISK_STATUS"
  | "INVALID_DECLARED_CONSEQUENCE"
  | "INVALID_EFFECTIVE_CONSEQUENCE"
  | "INCOMPLETE_RISK_CLASSIFICATION"
  | "UNCLASSIFIED_RISK_WITH_METADATA"
  | "RISK_REVIEW_WITHOUT_IDENTIFIER"
  | "INVALID_OPERATION_INPUTS"
  | "INVALID_OPERATION_OUTPUTS"
  | "INVALID_OPERATION_MODEL"
  | "INVALID_MODEL_ROLE"
  | "INVALID_OPERATION_TOOLS"
  | "INVALID_OPERATION_TOOL"
  | "INVALID_TOOL_STATUS"
  | "INVALID_TOOL_CONSEQUENCE"
  | "INVALID_OPERATION_TIMING"
  | "AUTHORIZATION_BEFORE_REQUEST"
  | "EXECUTION_BEFORE_REQUEST"
  | "EXECUTION_BEFORE_AUTHORIZATION"
  | "COMPLETION_BEFORE_REQUEST"
  | "COMPLETION_BEFORE_EXECUTION"
  | "INVALID_OPERATION_FAILURE"
  | "INVALID_OPERATION_LINEAGE"
  | "SELF_REFERENTIAL_OPERATION_LINEAGE"
  | "OPERATION_IDENTITY_COLLISION"
  | "EXECUTION_WITHOUT_AUTHORITY"
  | "DENIED_OPERATION_WITHOUT_AUTHORITY_DENIAL"
  | "OPERATION_REVIEW_MISMATCH"
  | "EXECUTION_WITHOUT_RISK_ALLOWANCE"
  | "GATED_OPERATION_WITHOUT_RISK_GATE"
  | "COMPLETED_OPERATION_WITHOUT_OUTCOME"
  | "DENIED_OUTCOME_MISMATCH"
  | "GATED_OUTCOME_MISMATCH"
  | "REJECTED_OUTCOME_MISMATCH"
  | "FAILED_OUTCOME_MISMATCH"
  | "PREMATURE_OPERATION_OUTCOME"
  | "FAILED_OPERATION_WITHOUT_FAILURE"
  | "FAILURE_ON_NONFAILED_OPERATION"
  | "FAILURE_AFTER_COMPLETION"
  | "AUTHORIZED_WITHOUT_TIMESTAMP"
  | "EXECUTING_WITHOUT_TIMESTAMP"
  | "TERMINAL_OPERATION_WITHOUT_TIMESTAMP"
  | "OPERATION_LINEAGE_SET_MISMATCH"
  | "RAW_MODEL_OUTPUT_CANONICALIZED"
  | "TOOL_EXECUTED_WITHOUT_AUTHORITY"
  | "TOOL_EXECUTED_WITHOUT_RISK_ALLOWANCE"
  | "INVALID_OPERATION_CORRELATION"
  | "INVALID_OPERATION_TIMESTAMP"
  | "INVALID_OPERATION_VALUE"
  | "DUPLICATE_OPERATION_VALUE"
  | "OVERLAPPING_OPERATION_VALUES";


export interface OperationRecordErrorOptions {
  readonly code:
    OperationRecordErrorCode;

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
 * Canonical operation-record failure.
 */
export class OperationRecordError
  extends Error {

  readonly code:
    OperationRecordErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      OperationRecordErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "OperationRecordError";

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
 * Construct a bounded record error.
 */
function operationError(
  code:
    OperationRecordErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): OperationRecordError {
  return new OperationRecordError({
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
 * Validate a correlation identifier.
 */
function validateCorrelationId(
  value:
    unknown,
): asserts value is string {
  if (
    typeof value !== "string"
    || value.length === 0
    || value.length > 128
    || !/^[A-Za-z0-9._:-]+$/.test(
      value,
    )
  ) {
    throw operationError(
      "INVALID_OPERATION_CORRELATION",
      "Operation correlation identifier is invalid.",
      "operation.correlationId",
    );
  }
}


/**
 * Validate a structural-name value.
 */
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
    throw operationError(
      "INVALID_OPERATION_VALUE",
      `${path} contains unsupported characters.`,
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
    throw operationError(
      "INVALID_OPERATION_VALUE",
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
    throw operationError(
      "INVALID_OPERATION_VALUE",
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
    throw operationError(
      "INVALID_OPERATION_TIMESTAMP",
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
    throw operationError(
      "DUPLICATE_OPERATION_VALUE",
      `${path} contains duplicate values.`,
      path,
      duplicates,
    );
  }
}


/**
 * Ensure two collections do not overlap.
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
    throw operationError(
      "OVERLAPPING_OPERATION_VALUES",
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
      identifier =>
        !firstSet.has(
          identifier,
        ),
    )
  ) {
    throw operationError(
      "OPERATION_LINEAGE_SET_MISMATCH",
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
 *
 * The factory does not silently remove duplicates.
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
 * Generic vocabulary membership helper.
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
 * Freeze ordinary operation-owned values.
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
