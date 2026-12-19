/**
 * NIMMS / SAI
 * Canonical operator-request boundary contract.
 *
 * OperatorRequest is the portable request contract crossing into SAI
 * operator execution.
 *
 * It specializes the existing SaiOperatorRequest / SaiKernelRequest
 * envelope rather than defining a second execution model.
 *
 * A request declares:
 *
 *   - stable request identity;
 *   - one canonical operator;
 *   - one complete SAI context;
 *   - explicit operator input;
 *   - explicit structural input-record references;
 *   - request time.
 *
 * It does NOT:
 *
 *   - grant authority merely by naming an operator;
 *   - widen the evidence boundary;
 *   - resolve an objective;
 *   - change regime;
 *   - persist records;
 *   - invoke tools or models;
 *   - manufacture evidence;
 *   - manufacture input records;
 *   - imply successful execution.
 *
 * Core invariants:
 *
 *   request created        != request executed
 *   operator requested     != operator authorized
 *   input record declared  != record consumed
 *   evidence available     != evidence consumed
 *   evidence included      != evidence true
 *   context supplied       != context correct
 *   request valid          != operation permitted
 */

import type {
  SaiOperatorContext,
  SaiOperatorRecordReference,
  SaiOperatorRequest,
} from "../operators/operator";

import type {
  SaiOperatorName,
} from "../vocabulary";

import {
  isSaiOperatorName,
  isSaiRecordType,
} from "../vocabulary";

import type {
  SaiKernelAdmission,
} from "../kernel";


/**
 * Public boundary request.
 *
 * TOperator preserves the specific canonical operator identity.
 * TInput preserves the operator-specific input body.
 *
 * The resulting structure is directly compatible with the existing
 * SaiOperatorRequest / SaiKernelRequest envelope.
 */
export type OperatorRequest<
  TInput = unknown,

  TOperator extends
    SaiOperatorName =
      SaiOperatorName,
> =
  SaiOperatorRequest<TInput>
  & {
    readonly operator:
      TOperator;
  };


/**
 * Input accepted by createOperatorRequest().
 *
 * The caller supplies a complete context. The contract does not rebuild
 * observer, objective, regime, evidence, authority, or consequence
 * structures.
 */
export interface CreateOperatorRequestInput<
  TInput,

  TOperator extends
    SaiOperatorName,
> {
  readonly id:
    string;

  readonly operator:
    TOperator;

  readonly context:
    SaiOperatorContext;

  readonly admission:
    SaiKernelAdmission;

  readonly input:
    TInput;

  readonly inputRecords?:
    readonly SaiOperatorRecordReference[];

  readonly requestedAt:
    string;
}


/**
 * Construct one immutable boundary request.
 *
 * The operator-specific input remains structurally opaque to this
 * universal contract. Its semantics belong to the selected operator.
 *
 * Ordinary input values are recursively frozen. Non-ordinary host or
 * provider objects are left untouched rather than mutated.
 */
export function createOperatorRequest<
  TInput = unknown,

  TOperator extends
    SaiOperatorName =
      SaiOperatorName,
>(
  input:
    CreateOperatorRequestInput<
      TInput,
      TOperator
    >,
): OperatorRequest<
  TInput,
  TOperator
> {
  validateCreateInput(
    input,
  );

  const request =
    {
      id:
        input.id,

      operator:
        input.operator,

      context:
        input.context,

      admission:
        input.admission,

      input:
        deepFreeze(
          input.input,
        ),

      inputRecords:
        Object.freeze(
          (
            input.inputRecords
            ?? []
          ).map(
            reference =>
              Object.freeze({
                id:
                  reference.id,

                type:
                  reference.type,
              })
          ),
        ),

      requestedAt:
        input.requestedAt,
    } satisfies
      OperatorRequest<
        TInput,
        TOperator
      >;

  assertOperatorRequest(
    request,
  );

  return deepFreeze(
    request,
  );
}


/**
 * Validate a request crossing transport, serialization, adapter, test,
 * or composition boundaries.
 *
 * This validator checks the universal envelope only.
 *
 * It intentionally does not validate operator-specific input semantics.
 */
export function assertOperatorRequest<
  TInput = unknown,
>(
  value:
    unknown,
): asserts value is OperatorRequest<TInput> {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw requestError(
      "INVALID_OPERATOR_REQUEST",
      "Operator request must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "request.id",
  );

  if (
    !isSaiOperatorName(
      value.operator,
    )
  ) {
    throw requestError(
      "INVALID_OPERATOR_REQUEST_OPERATOR",
      "Operator request contains an unsupported canonical operator.",
      "request.operator",
    );
  }

  validateContext(
    value.context,
  );

  /*
   * `input` is intentionally opaque.
   *
   * Presence matters, but a universal boundary must not interpret the
   * input body owned by OBSERVE, RELATE, ALIGN, DIFFERENTIATE, RESOLVE,
   * STABILIZE, or RECALL.
   */
  if (
    !Object.prototype
      .hasOwnProperty
      .call(
        value,
        "input",
      )
  ) {
    throw requestError(
      "MISSING_OPERATOR_REQUEST_INPUT",
      "Operator request must explicitly contain an input body.",
      "request.input",
    );
  }

  validateInputRecords(
    value.inputRecords,
  );

  validateTimestamp(
    value.requestedAt,
    "request.requestedAt",
  );

  validateRequestEvidenceBoundary(
    value as unknown as
      OperatorRequest<TInput>,
  );
}


/**
 * Non-throwing request guard.
 */
export function isOperatorRequest(
  value:
    unknown,
): value is OperatorRequest {
  try {
    assertOperatorRequest(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Return whether a record is explicitly declared in request.inputRecords.
 *
 * This answers declaration only. It does not report whether the operator
 * actually consumed the record.
 */
export function hasOperatorInputRecord(
  request:
    OperatorRequest,

  recordId:
    string,
): boolean {
  assertOperatorRequest(
    request,
  );

  validateRequiredString(
    recordId,
    "recordId",
  );

  return request.inputRecords.some(
    reference =>
      reference.id === recordId,
  );
}


/**
 * Return one explicitly declared input-record reference.
 *
 * Evidence-only identifiers do not manufacture a record reference.
 */
export function getOperatorInputRecord(
  request:
    OperatorRequest,

  recordId:
    string,
): SaiOperatorRecordReference
  | undefined {
  assertOperatorRequest(
    request,
  );

  validateRequiredString(
    recordId,
    "recordId",
  );

  return request.inputRecords.find(
    reference =>
      reference.id === recordId,
  );
}


/**
 * Return whether the request context explicitly excludes a record.
 *
 * Explicit exclusion remains stronger than input declaration.
 */
export function isOperatorRecordExcluded(
  request:
    OperatorRequest,

  recordId:
    string,
): boolean {
  assertOperatorRequest(
    request,
  );

  validateRequiredString(
    recordId,
    "recordId",
  );

  return request.context
    .evidence
    .excluded
    .includes(
      recordId,
    );
}


/**
 * Return whether a record identifier is explicitly available to the
 * operator request.
 *
 * Availability means:
 *
 *   inputRecords
 *       OR
 *   context.evidence.included
 *
 * unless explicitly excluded.
 *
 * Availability does not mean consumption.
 */
export function isOperatorRecordAvailable(
  request:
    OperatorRequest,

  recordId:
    string,
): boolean {
  assertOperatorRequest(
    request,
  );

  validateRequiredString(
    recordId,
    "recordId",
  );

  if (
    isOperatorRecordExcluded(
      request,
      recordId,
    )
  ) {
    return false;
  }

  return (
    hasOperatorInputRecord(
      request,
      recordId,
    )
    || request.context
      .evidence
      .included
      .includes(
        recordId,
      )
  );
}


/**
 * Validate factory input.
 */
function validateCreateInput<
  TInput,

  TOperator extends
    SaiOperatorName,
>(
  input:
    CreateOperatorRequestInput<
      TInput,
      TOperator
    >,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw requestError(
      "INVALID_OPERATOR_REQUEST_INPUT",
      "Operator request construction input must be an ordinary object.",
    );
  }

  /*
   * Normalize optional inputRecords through the canonical validator.
   */
  const candidate =
    {
      id:
        input.id,

      operator:
        input.operator,

      context:
        input.context,

      input:
        input.input,

      inputRecords:
        input.inputRecords
        ?? [],

      requestedAt:
        input.requestedAt,
    };

  assertOperatorRequest(
    candidate,
  );
}


/**
 * Validate the complete operator context shape required by the existing
 * kernel/operator contract.
 *
 * The context remains structurally validated here rather than rebuilt.
 * Detailed semantics remain owned by their source modules and the
 * kernel.
 */
function validateContext(
  value:
    unknown,
): asserts value is SaiOperatorContext {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw requestError(
      "INVALID_OPERATOR_REQUEST_CONTEXT",
      "Operator request context must be an ordinary object.",
      "request.context",
    );
  }

  validateRequiredString(
    value.id,
    "request.context.id",
  );

  validateContextObserver(
    value.observer,
  );

  validateContextObjective(
    value.objective,
  );

  validateContextRegime(
    value.regime,
  );

  validateContextEvidence(
    value.evidence,
  );

  /*
   * Authority and consequence are intentionally validated structurally
   * rather than interpreted here. Their policy semantics belong to the
   * kernel / OpenRisk boundary.
   */
  if (
    !isOrdinaryRecord(
      value.authority,
    )
  ) {
    throw requestError(
      "INVALID_OPERATOR_REQUEST_AUTHORITY",
      "Operator request authority must be an ordinary object.",
      "request.context.authority",
    );
  }

  if (
    !isOrdinaryRecord(
      value.consequence,
    )
  ) {
    throw requestError(
      "INVALID_OPERATOR_REQUEST_CONSEQUENCE",
      "Operator request consequence must be an ordinary object.",
      "request.context.consequence",
    );
  }
}


/**
 * Validate the context observer envelope.
 */
function validateContextObserver(
  value:
    unknown,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw requestError(
      "INVALID_OPERATOR_REQUEST_OBSERVER",
      "Operator request observer context must be an ordinary object.",
      "request.context.observer",
    );
  }

  validateRequiredString(
    value.id,
    "request.context.observer.id",
  );
}


/**
 * Validate the context objective envelope.
 */
function validateContextObjective(
  value:
    unknown,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw requestError(
      "INVALID_OPERATOR_REQUEST_OBJECTIVE",
      "Operator request objective must be an ordinary object.",
      "request.context.objective",
    );
  }

  validateRequiredString(
    value.id,
    "request.context.objective.id",
  );
}


/**
 * Validate the context regime envelope.
 */
function validateContextRegime(
  value:
    unknown,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw requestError(
      "INVALID_OPERATOR_REQUEST_REGIME",
      "Operator request regime must be an ordinary object.",
      "request.context.regime",
    );
  }

  validateRequiredString(
    value.id,
    "request.context.regime.id",
  );
}


/**
 * Validate the evidence boundary required by the kernel request.
 */
function validateContextEvidence(
  value:
    unknown,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw requestError(
      "INVALID_OPERATOR_REQUEST_EVIDENCE",
      "Operator request evidence scope must be an ordinary object.",
      "request.context.evidence",
    );
  }

  validateStringCollection(
    value.included,
    "request.context.evidence.included",
  );

  validateStringCollection(
    value.excluded,
    "request.context.evidence.excluded",
  );

  validateStringCollection(
    value.permittedDomains,
    "request.context.evidence.permittedDomains",
  );

  if (
    typeof value.closed
    !== "boolean"
  ) {
    throw requestError(
      "INVALID_OPERATOR_REQUEST_EVIDENCE",
      "Evidence closed flag must be boolean.",
      "request.context.evidence.closed",
    );
  }

  assertNoOverlap(
    value.included as
      readonly string[],
    value.excluded as
      readonly string[],
    "Evidence cannot be both explicitly included and explicitly excluded.",
    "request.context.evidence",
  );
}


/**
 * Validate declared input-record references.
 */
function validateInputRecords(
  value:
    unknown,
): asserts value is readonly SaiOperatorRecordReference[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw requestError(
      "INVALID_OPERATOR_INPUT_RECORDS",
      "Operator input records must be an array.",
      "request.inputRecords",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const reference
    of value
  ) {
    if (
      !isOrdinaryRecord(
        reference,
      )
    ) {
      throw requestError(
        "INVALID_OPERATOR_INPUT_RECORD",
        "Operator input-record reference must be an ordinary object.",
        "request.inputRecords",
      );
    }

    validateRequiredString(
      reference.id,
      "request.inputRecords.id",
    );

    if (
      !isSaiRecordType(
        reference.type,
      )
    ) {
      throw requestError(
        "INVALID_OPERATOR_INPUT_RECORD_TYPE",
        "Operator input-record reference has an unsupported record type.",
        "request.inputRecords.type",
      );
    }

    /*
     * Epistemic-state validation is already a kernel-envelope concern.
     * We require a nonempty string here while avoiding a second
     * independent epistemic vocabulary inside contracts.
     */
    validateRequiredString(
      reference.epistemicStatus,
      "request.inputRecords.epistemicStatus",
    );

    identifiers.push(
      reference.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "request.inputRecords",
  );
}


/**
 * Enforce evidence/input-record consistency.
 *
 * Explicit exclusion always wins.
 *
 * In a closed evidence scope, every input record must also be explicitly
 * included. This prevents inputRecords from silently widening a closed
 * evidence boundary.
 */
function validateRequestEvidenceBoundary(
  request:
    OperatorRequest,
): void {
  const excludedInputs =
    request.inputRecords
      .map(
        record =>
          record.id,
      )
      .filter(
        identifier =>
          request.context
            .evidence
            .excluded
            .includes(
              identifier,
            ),
      );

  if (
    excludedInputs.length > 0
  ) {
    throw requestError(
      "EXCLUDED_OPERATOR_INPUT_RECORD",
      "Operator request declares records explicitly excluded by its evidence boundary.",
      "request.inputRecords",
      excludedInputs,
    );
  }

  if (
    request.context.evidence.closed
  ) {
    const outsideClosedScope =
      request.inputRecords
        .map(
          record =>
            record.id,
        )
        .filter(
          identifier =>
            !request.context
              .evidence
              .included
              .includes(
                identifier,
              ),
        );

    if (
      outsideClosedScope.length > 0
    ) {
      throw requestError(
        "INPUT_RECORD_OUTSIDE_CLOSED_EVIDENCE",
        "Operator request cannot widen a closed evidence boundary through inputRecords.",
        "request.inputRecords",
        outsideClosedScope,
      );
    }
  }
}


/**
 * Operator-request structural failure vocabulary.
 *
 * These errors represent malformed boundary structure.
 *
 * They do NOT mean:
 *
 *   - operator execution failed;
 *   - the operator rejected a candidate;
 *   - authority was denied;
 *   - OpenRisk denied execution;
 *   - evidence is false;
 *   - the objective is wrong;
 *   - the regime is unsafe.
 */
export type OperatorRequestErrorCode =
  | "INVALID_OPERATOR_REQUEST_INPUT"
  | "INVALID_OPERATOR_REQUEST"
  | "INVALID_OPERATOR_REQUEST_OPERATOR"
  | "INVALID_OPERATOR_REQUEST_CONTEXT"
  | "INVALID_OPERATOR_REQUEST_OBSERVER"
  | "INVALID_OPERATOR_REQUEST_OBJECTIVE"
  | "INVALID_OPERATOR_REQUEST_REGIME"
  | "INVALID_OPERATOR_REQUEST_EVIDENCE"
  | "INVALID_OPERATOR_REQUEST_AUTHORITY"
  | "INVALID_OPERATOR_REQUEST_CONSEQUENCE"
  | "MISSING_OPERATOR_REQUEST_INPUT"
  | "INVALID_OPERATOR_INPUT_RECORDS"
  | "INVALID_OPERATOR_INPUT_RECORD"
  | "INVALID_OPERATOR_INPUT_RECORD_TYPE"
  | "EXCLUDED_OPERATOR_INPUT_RECORD"
  | "INPUT_RECORD_OUTSIDE_CLOSED_EVIDENCE"
  | "INVALID_OPERATOR_REQUEST_TIMESTAMP"
  | "INVALID_OPERATOR_REQUEST_VALUE"
  | "DUPLICATE_OPERATOR_REQUEST_VALUE"
  | "OVERLAPPING_OPERATOR_REQUEST_VALUES";


export interface OperatorRequestErrorOptions {
  readonly code:
    OperatorRequestErrorCode;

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
 * Canonical operator-request structural failure.
 */
export class OperatorRequestError
  extends Error {

  readonly code:
    OperatorRequestErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      OperatorRequestErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "OperatorRequestError";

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
 * Construct a bounded request error.
 */
function requestError(
  code:
    OperatorRequestErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): OperatorRequestError {
  return new OperatorRequestError({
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
    throw requestError(
      "INVALID_OPERATOR_REQUEST_VALUE",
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
    throw requestError(
      "INVALID_OPERATOR_REQUEST_VALUE",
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
    throw requestError(
      "INVALID_OPERATOR_REQUEST_TIMESTAMP",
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
    throw requestError(
      "DUPLICATE_OPERATOR_REQUEST_VALUE",
      `${path} contains duplicate identifiers.`,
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
    throw requestError(
      "OVERLAPPING_OPERATOR_REQUEST_VALUES",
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
 * Freeze ordinary request-owned values.
 *
 * Non-ordinary host/provider objects are deliberately left untouched.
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
