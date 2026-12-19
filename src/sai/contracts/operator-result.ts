/**
 * NIMMS / SAI
 * Canonical operator-result boundary contract.
 *
 * OperatorResult is the portable result contract crossing out of SAI
 * operator execution.
 *
 * It specializes the existing SaiOperatorResult / SaiKernelResult
 * envelope rather than defining a second execution-result model.
 *
 * A result declares:
 *
 *   - the request it belongs to;
 *   - the canonical operator that produced it;
 *   - the context in which execution occurred;
 *   - execution status;
 *   - structural outcome;
 *   - operator-specific output;
 *   - proposed structural output records;
 *   - records actually consumed;
 *   - explicit unknowns and conflicts;
 *   - completion time.
 *
 * It does NOT:
 *
 *   - prove the output true;
 *   - prove the operator correct;
 *   - imply output persistence;
 *   - imply external side effects occurred;
 *   - grant execution authority;
 *   - replace OpenRisk;
 *   - convert rejection into runtime failure;
 *   - erase unknowns or conflicts;
 *   - manufacture request context.
 *
 * Core invariants:
 *
 *   result returned      != result true
 *   completed            != persisted
 *   output record        != persisted record
 *   consumed             != merely available
 *   rejected             != runtime failure
 *   inconclusive         != runtime failure
 *   unknown              != failure
 *   conflict             != failure
 *   structural success   != authority
 */

import type {
  SaiOperatorOutputRecord,
  SaiOperatorResult,
} from "../operators/operator";

import type {
  SaiOperatorName,
} from "../vocabulary";

import {
  isSaiEpistemicState,
  isSaiOperatorName,
  isSaiRecordType,
} from "../vocabulary";

import type {
  OperatorRequest,
} from "./operator-request";

import {
  assertOperatorRequest,
  isOperatorRecordAvailable,
  isOperatorRecordExcluded,
} from "./operator-request";


/**
 * Public boundary result.
 *
 * TOperator preserves the canonical operator identity.
 * TOutput preserves the operator-specific output body.
 *
 * The resulting shape remains directly compatible with the existing
 * SaiOperatorResult / SaiKernelResult envelope.
 */
export type OperatorResult<
  TOutput = unknown,

  TOperator extends
    SaiOperatorName =
      SaiOperatorName,
> =
  SaiOperatorResult<TOutput>
  & {
    readonly operator:
      TOperator;
  };


/**
 * Result statuses exposed by the existing operator envelope.
 */
export const OPERATOR_RESULT_STATUSES =
  Object.freeze([
    "completed",
    "rejected",
  ] as const);


export type OperatorResultStatus =
  typeof OPERATOR_RESULT_STATUSES[number];


/**
 * Structural outcomes supported by the existing operator envelope.
 *
 * These are execution outcomes, not truth values.
 */
export const OPERATOR_RESULT_OUTCOMES =
  Object.freeze([
    "recorded",
    "aligned",
    "misaligned",
    "differentiated",
    "resolved",
    "partially-resolved",
    "branched",
    "deferred",
    "stabilized",
    "conditionally-stabilized",
    "recalled",
    "inconclusive",
    "rejected",
    "no-result",
  ] as const);

export type OperatorResultOutcome =
  typeof OPERATOR_RESULT_OUTCOMES[number];


/**
 * Input accepted by createOperatorResult().
 *
 * Request, operator, and context attribution are derived from the
 * supplied request rather than repeated as untrusted caller input.
 */
export interface CreateOperatorResultInput<
  TOutput,

  TInput,

  TOperator extends
    SaiOperatorName,
> {
  readonly request:
    OperatorRequest<
      TInput,
      TOperator
    >;

  readonly status:
    OperatorResultStatus;

  readonly outcome:
    OperatorResultOutcome;

  readonly output:
    TOutput;

  readonly outputRecords?:
    readonly SaiOperatorOutputRecord[];

  readonly consumedRecordIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly completedAt:
    string;
}


/**
 * Construct one immutable boundary result.
 *
 * Operator-specific output remains opaque to this universal contract.
 * Its semantics remain owned by the operator that produced it.
 *
 * This factory does not persist output records.
 */
export function createOperatorResult<
  TOutput = unknown,

  TInput = unknown,

  TOperator extends
    SaiOperatorName =
      SaiOperatorName,
>(
  input:
    CreateOperatorResultInput<
      TOutput,
      TInput,
      TOperator
    >,
): OperatorResult<
  TOutput,
  TOperator
> {
  assertOperatorRequest(
    input.request,
  );

  const result =
    {
      requestId:
        input.request.id,

      operator:
        input.request.operator,

      contextId:
        input.request.context.id,

      status:
        input.status,

      outcome:
        input.outcome,

      output:
        deepFreeze(
          input.output,
        ),

      outputRecords:
        freezeOutputRecords(
          input.outputRecords
          ?? [],
        ),

      consumedRecordIds:
        frozenStrings(
          input.consumedRecordIds
          ?? [],
        ),

      unknowns:
        frozenStrings(
          input.unknowns
          ?? [],
        ),

      conflicts:
        frozenStrings(
          input.conflicts
          ?? [],
        ),

      completedAt:
        input.completedAt,
    } satisfies
      OperatorResult<
        TOutput,
        TOperator
      >;

  assertOperatorResult(
    result,
    input.request,
  );

  return deepFreeze(
    result,
  );
}


/**
 * Construct a completed non-rejected result.
 *
 * This helper is useful at adapter and contract boundaries that do not
 * have direct access to SaiOperatorRuntime.
 */
export function createCompletedOperatorResult<
  TOutput = unknown,

  TInput = unknown,

  TOperator extends
    SaiOperatorName =
      SaiOperatorName,
>(
  input:
    Omit<
      CreateOperatorResultInput<
        TOutput,
        TInput,
        TOperator
      >,
      | "status"
      | "outcome"
    >
    & {
      readonly outcome:
        Exclude<
          OperatorResultOutcome,
          "rejected"
        >;
    },
): OperatorResult<
  TOutput,
  TOperator
> {
  return createOperatorResult({
    ...input,

    status:
      "completed",
  });
}


/**
 * Construct an explicit rejected result.
 *
 * Rejection is represented as structural output rather than a thrown
 * runtime error.
 */
export function createRejectedOperatorResult<
  TOutput = unknown,

  TInput = unknown,

  TOperator extends
    SaiOperatorName =
      SaiOperatorName,
>(
  input:
    Omit<
      CreateOperatorResultInput<
        TOutput,
        TInput,
        TOperator
      >,
      | "status"
      | "outcome"
    >,
): OperatorResult<
  TOutput,
  TOperator
> {
  return createOperatorResult({
    ...input,

    status:
      "rejected",

    outcome:
      "rejected",
  });
}


/**
 * Validate a result crossing transport, serialization, adapter, test, or
 * composition boundaries.
 *
 * When request is supplied, request/result attribution and evidence
 * boundaries are checked together.
 *
 * Without request, the function validates only the universal result
 * envelope.
 */
export function assertOperatorResult<
  TOutput = unknown,

  TInput = unknown,

  TOperator extends
    SaiOperatorName =
      SaiOperatorName,
>(
  value:
    unknown,

  request?:
    OperatorRequest<
      TInput,
      TOperator
    >,
): asserts value is OperatorResult<
  TOutput,
  TOperator
> {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw resultError(
      "INVALID_OPERATOR_RESULT",
      "Operator result must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.requestId,
    "result.requestId",
  );

  if (
    !isSaiOperatorName(
      value.operator,
    )
  ) {
    throw resultError(
      "INVALID_OPERATOR_RESULT_OPERATOR",
      "Operator result contains an unsupported canonical operator.",
      "result.operator",
    );
  }

  validateRequiredString(
    value.contextId,
    "result.contextId",
  );

  if (
    !isOperatorResultStatus(
      value.status,
    )
  ) {
    throw resultError(
      "INVALID_OPERATOR_RESULT_STATUS",
      "Operator result has an unsupported status.",
      "result.status",
    );
  }

  if (
    !isOperatorResultOutcome(
      value.outcome,
    )
  ) {
    throw resultError(
      "INVALID_OPERATOR_RESULT_OUTCOME",
      "Operator result has an unsupported outcome.",
      "result.outcome",
    );
  }

  /*
   * Operator output is semantically opaque at the universal contract
   * boundary. Presence is required even when the value itself is
   * undefined.
   */
  if (
    !Object.prototype
      .hasOwnProperty
      .call(
        value,
        "output",
      )
  ) {
    throw resultError(
      "MISSING_OPERATOR_RESULT_OUTPUT",
      "Operator result must explicitly contain an output body.",
      "result.output",
    );
  }

  validateOutputRecords(
    value.outputRecords,
  );

  validateStringCollection(
    value.consumedRecordIds,
    "result.consumedRecordIds",
  );

  validateStringCollection(
    value.unknowns,
    "result.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "result.conflicts",
  );

  validateTimestamp(
    value.completedAt,
    "result.completedAt",
  );

  validateResultSemantics(
    value as unknown as
      OperatorResult,
  );

  if (
    request !== undefined
  ) {
    assertOperatorRequest(
      request,
    );

    validateAgainstRequest(
      value as unknown as
        OperatorResult,
      request,
    );
  }
}


/**
 * Non-throwing result guard.
 */
export function isOperatorResult(
  value:
    unknown,
): value is OperatorResult {
  try {
    assertOperatorResult(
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
export function isOperatorResultStatus(
  value:
    unknown,
): value is OperatorResultStatus {
  return includesString(
    OPERATOR_RESULT_STATUSES,
    value,
  );
}


export function isOperatorResultOutcome(
  value:
    unknown,
): value is OperatorResultOutcome {
  return includesString(
    OPERATOR_RESULT_OUTCOMES,
    value,
  );
}


/**
 * Return whether execution reached completed status.
 *
 * This does not mean the output was persisted or true.
 */
export function isCompletedOperatorResult(
  result:
    OperatorResult,
): boolean {
  assertOperatorResult(
    result,
  );

  return result.status
    === "completed";
}


/**
 * Return whether the operator explicitly rejected the request.
 *
 * Rejection remains a structural result rather than runtime failure.
 */
export function isRejectedOperatorResult(
  result:
    OperatorResult,
): boolean {
  assertOperatorResult(
    result,
  );

  return result.status
    === "rejected";
}


/**
 * Return whether unresolved structural information remains.
 */
export function hasUnresolvedOperatorResult(
  result:
    OperatorResult,
): boolean {
  assertOperatorResult(
    result,
  );

  return (
    result.outcome
    === "inconclusive"
    || result.unknowns.length > 0
    || result.conflicts.length > 0
  );
}


/**
 * Return one proposed output record.
 *
 * The returned value remains a proposal. Presence in result.outputRecords
 * does not imply persistence.
 */
export function getOperatorOutputRecord(
  result:
    OperatorResult,

  recordId:
    string,
): SaiOperatorOutputRecord
  | undefined {
  assertOperatorResult(
    result,
  );

  validateRequiredString(
    recordId,
    "recordId",
  );

  return result.outputRecords.find(
    record =>
      record.id === recordId,
  );
}


/**
 * Return whether a record was explicitly reported as consumed.
 *
 * This differs from request-time availability.
 */
export function didOperatorConsumeRecord(
  result:
    OperatorResult,

  recordId:
    string,
): boolean {
  assertOperatorResult(
    result,
  );

  validateRequiredString(
    recordId,
    "recordId",
  );

  return result.consumedRecordIds
    .includes(
      recordId,
    );
}


/**
 * Validate result semantics that do not require the request.
 */
function validateResultSemantics(
  result:
    OperatorResult,
): void {
  if (
    result.status === "rejected"
    && result.outcome
    !== "rejected"
  ) {
    throw resultError(
      "REJECTED_RESULT_OUTCOME_MISMATCH",
      "A rejected operator result must retain rejected outcome.",
      "result.outcome",
    );
  }

  if (
    result.status === "completed"
    && result.outcome
    === "rejected"
  ) {
    throw resultError(
      "COMPLETED_RESULT_REJECTED_OUTCOME",
      "A completed operator result cannot carry rejected outcome.",
      "result.outcome",
    );
  }

  if (
    result.outcome === "inconclusive"
    && result.unknowns.length === 0
    && result.conflicts.length === 0
  ) {
    throw resultError(
      "INCONCLUSIVE_RESULT_WITHOUT_UNRESOLVED_STRUCTURE",
      "An inconclusive operator result must preserve an explicit unknown or conflict.",
      "result",
    );
  }

  if (
    result.outcome === "no-result"
    && result.outputRecords.length > 0
  ) {
    throw resultError(
      "NO_RESULT_WITH_OUTPUT_RECORDS",
      "A no-result outcome cannot propose structural output records.",
      "result.outputRecords",
    );
  }
}


/**
 * Validate request/result attribution and evidence boundaries.
 */
function validateAgainstRequest(
  result:
    OperatorResult,

  request:
    OperatorRequest,
): void {
  if (
    result.requestId !== request.id
  ) {
    throw resultError(
      "RESULT_REQUEST_MISMATCH",
      "Operator result belongs to another request.",
      "result.requestId",
      [
        result.requestId,
        request.id,
      ],
    );
  }

  if (
    result.operator
    !== request.operator
  ) {
    throw resultError(
      "RESULT_OPERATOR_MISMATCH",
      "Operator result carries another operator identity.",
      "result.operator",
      [
        result.operator,
        request.operator,
      ],
    );
  }

  if (
    result.contextId
    !== request.context.id
  ) {
    throw resultError(
      "RESULT_CONTEXT_MISMATCH",
      "Operator result belongs to another context.",
      "result.contextId",
      [
        result.contextId,
        request.context.id,
      ],
    );
  }

  if (
    Date.parse(
      result.completedAt,
    )
    < Date.parse(
      request.requestedAt,
    )
  ) {
    throw resultError(
      "RESULT_BEFORE_REQUEST",
      "Operator result cannot complete before its request.",
      "result.completedAt",
    );
  }

  for (
    const recordId
    of result.consumedRecordIds
  ) {
    if (
      isOperatorRecordExcluded(
        request,
        recordId,
      )
    ) {
      throw resultError(
        "EXCLUDED_CONSUMED_RECORD",
        "Operator result reports consumption of an explicitly excluded record.",
        "result.consumedRecordIds",
        [
          recordId,
        ],
      );
    }

    if (
      !isOperatorRecordAvailable(
        request,
        recordId,
      )
    ) {
      throw resultError(
        "UNAVAILABLE_CONSUMED_RECORD",
        "Operator result reports consumption of a record unavailable to its request.",
        "result.consumedRecordIds",
        [
          recordId,
        ],
      );
    }
  }

  for (
    const outputRecord
    of result.outputRecords
  ) {
    const excludedEvidence =
      outputRecord.evidenceIds
        .filter(
          evidenceId =>
            request.context
              .evidence
              .excluded
              .includes(
                evidenceId,
              ),
        );

    if (
      excludedEvidence.length > 0
    ) {
      throw resultError(
        "EXCLUDED_OUTPUT_EVIDENCE",
        `Output record "${outputRecord.id}" references explicitly excluded evidence.`,
        "result.outputRecords.evidenceIds",
        excludedEvidence,
      );
    }
  }
}


/**
 * Validate structural output records.
 */
function validateOutputRecords(
  value:
    unknown,
): asserts value is readonly SaiOperatorOutputRecord[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw resultError(
      "INVALID_OPERATOR_OUTPUT_RECORDS",
      "Operator output records must be an array.",
      "result.outputRecords",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const record
    of value
  ) {
    if (
      !isOrdinaryRecord(
        record,
      )
    ) {
      throw resultError(
        "INVALID_OPERATOR_OUTPUT_RECORD",
        "Operator output record must be an ordinary object.",
        "result.outputRecords",
      );
    }

    validateRequiredString(
      record.id,
      "result.outputRecords.id",
    );

    if (
      !isSaiRecordType(
        record.type,
      )
    ) {
      throw resultError(
        "INVALID_OPERATOR_OUTPUT_RECORD_TYPE",
        "Operator output record has an unsupported record type.",
        "result.outputRecords.type",
      );
    }

    if (
      !isSaiEpistemicState(
        record.epistemicStatus,
      )
    ) {
      throw resultError(
        "INVALID_OPERATOR_OUTPUT_EPISTEMIC_STATUS",
        "Operator output record has an unsupported epistemic status.",
        "result.outputRecords.epistemicStatus",
      );
    }

    if (
      !Object.prototype
        .hasOwnProperty
        .call(
          record,
          "content",
        )
    ) {
      throw resultError(
        "MISSING_OPERATOR_OUTPUT_CONTENT",
        "Operator output record must explicitly contain content.",
        "result.outputRecords.content",
      );
    }

    validateStringCollection(
      record.parentIds,
      "result.outputRecords.parentIds",
    );

    validateStringCollection(
      record.evidenceIds,
      "result.outputRecords.evidenceIds",
    );

    if (
      (
        record.parentIds as
          readonly string[]
      ).includes(
        record.id as string,
      )
    ) {
      throw resultError(
        "SELF_PARENT_OUTPUT_RECORD",
        "An operator output record cannot be its own parent.",
        "result.outputRecords.parentIds",
        [
          record.id as string,
        ],
      );
    }

    identifiers.push(
      record.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "result.outputRecords",
  );
}


/**
 * Copy and freeze structural output records.
 *
 * Output content stays semantically opaque. Ordinary data is frozen;
 * non-ordinary host objects are left untouched rather than mutated.
 */
function freezeOutputRecords(
  records:
    readonly SaiOperatorOutputRecord[],
): readonly SaiOperatorOutputRecord[] {
  /*
   * Validate before copying so malformed caller input fails at the
   * contract boundary.
   */
  validateOutputRecords(
    records,
  );

  return Object.freeze(
    records.map(
      record =>
        deepFreeze({
          id:
            record.id,

          type:
            record.type,

          epistemicStatus:
            record.epistemicStatus,

          content:
            record.content,

          parentIds:
            frozenStrings(
              record.parentIds,
            ),

          evidenceIds:
            frozenStrings(
              record.evidenceIds,
            ),
        }),
    ),
  );
}


/**
 * Operator-result structural failure vocabulary.
 *
 * These errors represent malformed boundary structure.
 *
 * They do NOT mean:
 *
 *   - operator reasoning was false;
 *   - rejection was a runtime error;
 *   - inconclusive output was a runtime error;
 *   - authority was denied;
 *   - OpenRisk denied execution;
 *   - proposed output was not persisted;
 *   - unknowns or conflicts are failures.
 */
export type OperatorResultErrorCode =
  | "INVALID_OPERATOR_RESULT"
  | "INVALID_OPERATOR_RESULT_OPERATOR"
  | "INVALID_OPERATOR_RESULT_STATUS"
  | "INVALID_OPERATOR_RESULT_OUTCOME"
  | "MISSING_OPERATOR_RESULT_OUTPUT"
  | "INVALID_OPERATOR_OUTPUT_RECORDS"
  | "INVALID_OPERATOR_OUTPUT_RECORD"
  | "INVALID_OPERATOR_OUTPUT_RECORD_TYPE"
  | "INVALID_OPERATOR_OUTPUT_EPISTEMIC_STATUS"
  | "MISSING_OPERATOR_OUTPUT_CONTENT"
  | "SELF_PARENT_OUTPUT_RECORD"
  | "REJECTED_RESULT_OUTCOME_MISMATCH"
  | "COMPLETED_RESULT_REJECTED_OUTCOME"
  | "INCONCLUSIVE_RESULT_WITHOUT_UNRESOLVED_STRUCTURE"
  | "NO_RESULT_WITH_OUTPUT_RECORDS"
  | "RESULT_REQUEST_MISMATCH"
  | "RESULT_OPERATOR_MISMATCH"
  | "RESULT_CONTEXT_MISMATCH"
  | "RESULT_BEFORE_REQUEST"
  | "EXCLUDED_CONSUMED_RECORD"
  | "UNAVAILABLE_CONSUMED_RECORD"
  | "EXCLUDED_OUTPUT_EVIDENCE"
  | "INVALID_OPERATOR_RESULT_TIMESTAMP"
  | "INVALID_OPERATOR_RESULT_VALUE"
  | "DUPLICATE_OPERATOR_RESULT_VALUE";


export interface OperatorResultErrorOptions {
  readonly code:
    OperatorResultErrorCode;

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
 * Canonical operator-result structural failure.
 */
export class OperatorResultError
  extends Error {

  readonly code:
    OperatorResultErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      OperatorResultErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "OperatorResultError";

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
 * Construct a bounded result error.
 */
function resultError(
  code:
    OperatorResultErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): OperatorResultError {
  return new OperatorResultError({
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
    throw resultError(
      "INVALID_OPERATOR_RESULT_VALUE",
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
    throw resultError(
      "INVALID_OPERATOR_RESULT_VALUE",
      `${path} cannot be empty.`,
      path,
    );
  }
}


/**
 * Validate timestamp.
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
    throw resultError(
      "INVALID_OPERATOR_RESULT_TIMESTAMP",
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
    throw resultError(
      "DUPLICATE_OPERATOR_RESULT_VALUE",
      `${path} contains duplicate identifiers.`,
      path,
      duplicates,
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
 * Freeze ordinary result-owned values.
 *
 * Non-ordinary provider or host objects are deliberately left untouched.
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
