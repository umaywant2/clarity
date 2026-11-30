/**
 * NIMMS / SAI
 * Canonical operator contract.
 *
 * This module defines the reusable type and construction boundary shared
 * by all seven canonical SAI operators:
 *
 *   OBSERVE
 *   RELATE
 *   ALIGN
 *   DIFFERENTIATE
 *   RESOLVE
 *   STABILIZE
 *   RECALL
 *
 * It specializes the kernel execution contract without introducing a
 * second execution model.
 *
 * Operators own structural transformation.
 *
 * They do NOT:
 *
 *   - authenticate callers;
 *   - grant authority;
 *   - classify OpenRisk policy;
 *   - bypass the evidence boundary;
 *   - persist canonical records;
 *   - invoke model or tool providers implicitly;
 *   - silently retry;
 *   - silently change objective or regime;
 *   - manufacture evidence;
 *   - manufacture authority;
 *   - treat successful execution as truth.
 *
 * Core invariants:
 *
 *   operator installed   != operator authorized
 *   operator invoked     != operator completed
 *   operator completed   != output persisted
 *   output persisted     != output true
 *   consumed             != merely available
 *   unknown              != failure
 *   conflict             != failure
 *   inconclusive         != failure
 *   rejected             != runtime failure
 */

import type {
  SaiKernelContext,
  SaiKernelOperator,
  SaiKernelOperatorName,
  SaiKernelOutputRecord,
  SaiKernelRecordReference,
  SaiKernelRequest,
  SaiKernelResult,
  SaiKernelRuntime,
} from "../kernel";


/**
 * Public operator context.
 *
 * This intentionally aliases the complete kernel context rather than
 * duplicating observer, objective, regime, evidence, or epistemic
 * structures here.
 */
export type SaiOperatorContext =
  SaiKernelContext;


/**
 * Public operator request.
 *
 * Operator-specific modules should specialize TInput while preserving
 * the kernel envelope.
 */
export type SaiOperatorRequest<
  TInput = unknown,
> =
  SaiKernelRequest<TInput>;


/**
 * Public operator result.
 *
 * Operator-specific modules should specialize TOutput while preserving
 * the kernel result envelope.
 */
export type SaiOperatorResult<
  TOutput = unknown,
> =
  SaiKernelResult<TOutput>;


/**
 * Structural output reference produced by an operator before
 * persistence.
 *
 * This alias keeps operator implementation files from having to import
 * kernel implementation types directly when they need to describe
 * structural outputs.
 */
export type SaiOperatorOutputRecord<
  TContent = unknown,
> =
  SaiKernelOutputRecord<TContent>;


/**
 * Structural input reference available to an operator.
 */
export type SaiOperatorRecordReference =
  SaiKernelRecordReference;


/**
 * Runtime capability visible to an operator.
 *
 * The kernel currently supplies only:
 *
 *   - deterministic/injectable time;
 *   - deterministic/injectable identifier creation.
 *
 * Persistence, models, external tools, transport, and deployment
 * bindings are intentionally absent.
 */
export type SaiOperatorRuntime =
  SaiKernelRuntime;


/**
 * Canonical operator interface.
 *
 * This is structurally compatible with SaiKernelOperator.
 *
 * TName narrows the operator identity.
 * TInput narrows the operator request body.
 * TOutput narrows the operator result body.
 */
export interface SaiOperator<
  TName extends
    SaiKernelOperatorName =
      SaiKernelOperatorName,

  TInput = unknown,

  TOutput = unknown,
> {
  readonly name:
    TName;

  execute(
    request:
      SaiOperatorRequest<TInput>
      & {
        readonly operator:
          TName;
      },

    runtime:
      SaiOperatorRuntime,
  ):
    | SaiOperatorResult<TOutput>
    | Promise<
        SaiOperatorResult<TOutput>
      >;
}


/**
 * Canonical synchronous or asynchronous operator implementation.
 *
 * Exporting the function shape separately makes factories easier to
 * type without repeating execute() signatures.
 */
export type SaiOperatorExecute<
  TName extends
    SaiKernelOperatorName,

  TInput,

  TOutput,
> = (
  request:
    SaiOperatorRequest<TInput>
    & {
      readonly operator:
        TName;
    },

  runtime:
    SaiOperatorRuntime,
) =>
  | SaiOperatorResult<TOutput>
  | Promise<
      SaiOperatorResult<TOutput>
    >;


/**
 * Input accepted by createSaiOperator().
 *
 * The factory owns only operator identity and execution wiring. It does
 * not inject persistence, model providers, authority, or policy.
 */
export interface CreateSaiOperatorInput<
  TName extends
    SaiKernelOperatorName,

  TInput,

  TOutput,
> {
  readonly name:
    TName;

  readonly execute:
    SaiOperatorExecute<
      TName,
      TInput,
      TOutput
    >;
}


/**
 * Create one canonical immutable SAI operator.
 *
 * The returned object is intentionally small:
 *
 *   {
 *     name,
 *     execute
 *   }
 *
 * Installation in the kernel provides capability only. Authority and
 * risk admission remain properties of each SaiKernelRequest.
 */
export function createSaiOperator<
  TName extends
    SaiKernelOperatorName,

  TInput = unknown,

  TOutput = unknown,
>(
  input:
    CreateSaiOperatorInput<
      TName,
      TInput,
      TOutput
    >,
): SaiOperator<
  TName,
  TInput,
  TOutput
> {
  validateOperatorDefinition(
    input,
  );

  return Object.freeze({
    name:
      input.name,

    execute:
      input.execute,
  });
}


/**
 * Adapt a canonical SaiOperator to the exact interface expected by
 * createKernel().
 *
 * SaiOperator is designed to be structurally compatible with the
 * kernel contract. This helper makes that boundary explicit and keeps
 * casts out of individual operator modules.
 */
export function toKernelOperator<
  TName extends
    SaiKernelOperatorName,

  TInput = unknown,

  TOutput = unknown,
>(
  operator:
    SaiOperator<
      TName,
      TInput,
      TOutput
    >,
): SaiKernelOperator<
  TInput,
  TOutput
> {
  validateInstalledOperator(
    operator,
  );

  /*
   * The wrapper deliberately verifies operator identity before invoking
   * the specialized implementation.
   *
   * The kernel already performs its own validation. This check protects
   * direct adapter/test use of the operator contract as well.
   */
  return Object.freeze({
    name:
      operator.name,

    execute(
      request:
        SaiKernelRequest<TInput>,

      runtime:
        SaiKernelRuntime,
    ) {
      if (
        request.operator
        !== operator.name
      ) {
        throw new SaiOperatorError({
          code:
            "OPERATOR_REQUEST_MISMATCH",

          message:
            `Operator ${operator.name} cannot execute request for ${request.operator}.`,

          operator:
            operator.name,

          requestId:
            request.id,

          contextId:
            request.context.id,
        });
      }

      return operator.execute(
        request as
          SaiOperatorRequest<TInput>
          & {
            readonly operator:
              TName;
          },
        runtime,
      );
    },
  });
}


/**
 * Validate one operator result against its request.
 *
 * The kernel performs equivalent identity validation before accepting a
 * result. This reusable helper allows individual operators and tests to
 * fail closer to the source of an invalid result.
 *
 * It intentionally validates only universal operator-envelope
 * invariants. Operator-specific semantics belong in the individual
 * operator modules.
 */
export function assertOperatorResult<
  TName extends
    SaiKernelOperatorName,

  TInput,

  TOutput,
>(
  operator:
    SaiOperator<
      TName,
      TInput,
      TOutput
    >,

  request:
    SaiOperatorRequest<TInput>
    & {
      readonly operator:
        TName;
    },

  result:
    SaiOperatorResult<TOutput>,
): void {
  if (
    result === null
    || typeof result
    !== "object"
  ) {
    throw operatorError(
      "INVALID_OPERATOR_RESULT",
      "Operator returned an invalid result.",
      operator.name,
      request,
    );
  }

  if (
    result.requestId
    !== request.id
  ) {
    throw operatorError(
      "RESULT_REQUEST_MISMATCH",
      "Operator result belongs to another request.",
      operator.name,
      request,
    );
  }

  if (
    result.operator
    !== operator.name
  ) {
    throw operatorError(
      "RESULT_OPERATOR_MISMATCH",
      "Operator result carries another operator identity.",
      operator.name,
      request,
    );
  }

  if (
    result.contextId
    !== request.context.id
  ) {
    throw operatorError(
      "RESULT_CONTEXT_MISMATCH",
      "Operator result belongs to another context.",
      operator.name,
      request,
    );
  }

  if (
    result.status
    !== "completed"
    && result.status
    !== "rejected"
  ) {
    throw operatorError(
      "INVALID_OPERATOR_RESULT_STATUS",
      "Operator result has an unsupported status.",
      operator.name,
      request,
    );
  }

  if (
    result.status
    === "rejected"
    && result.outcome
    !== "rejected"
  ) {
    throw operatorError(
      "REJECTED_RESULT_MISMATCH",
      "A rejected operator result must retain rejected outcome.",
      operator.name,
      request,
    );
  }

  validateTimestamp(
    result.completedAt,
    "result.completedAt",
    operator.name,
    request,
  );

  if (
    Date.parse(
      result.completedAt,
    )
    < Date.parse(
      request.requestedAt,
    )
  ) {
    throw operatorError(
      "RESULT_BEFORE_REQUEST",
      "Operator result cannot complete before its request.",
      operator.name,
      request,
    );
  }

  assertUniqueStrings(
    result.consumedRecordIds,
    "result.consumedRecordIds",
    operator.name,
    request,
  );

  assertUniqueStrings(
    result.unknowns,
    "result.unknowns",
    operator.name,
    request,
  );

  assertUniqueStrings(
    result.conflicts,
    "result.conflicts",
    operator.name,
    request,
  );

  validateConsumption(
    result.consumedRecordIds,
    request,
    operator.name,
  );

  validateOutputRecords(
    result.outputRecords,
    request,
    operator.name,
  );
}


/**
 * Build a completed operator result.
 *
 * This helper centralizes result attribution so individual operator
 * implementations do not repeatedly reconstruct requestId, operator,
 * contextId, and completion time.
 *
 * The helper does not persist output records.
 */
export function completeOperatorResult<
  TName extends
    SaiKernelOperatorName,

  TInput,

  TOutput,
>(
  request:
    SaiOperatorRequest<TInput>
    & {
      readonly operator:
        TName;
    },

  runtime:
    SaiOperatorRuntime,

  input: {
    readonly outcome:
      Exclude<
        SaiOperatorResult<TOutput>[
          "outcome"
        ],
        "rejected"
      >;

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
  },
): SaiOperatorResult<TOutput> {
  const result:
    SaiOperatorResult<TOutput> =
    Object.freeze({
      requestId:
        request.id,

      operator:
        request.operator,

      contextId:
        request.context.id,

      status:
        "completed",

      outcome:
        input.outcome,

      output:
        input.output,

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
        runtime.now(),
    });

  /*
   * Validate through a temporary structural operator identity. The
   * universal result checks require no operator-specific state.
   */
  assertOperatorResult(
    {
      name:
        request.operator,

      execute:
        () =>
          result,
    },
    request,
    result,
  );

  return result;
}


/**
 * Build an explicit rejected operator result.
 *
 * Rejection is structural and attributable. It is not represented as a
 * thrown runtime error.
 */
export function rejectOperatorResult<
  TName extends
    SaiKernelOperatorName,

  TInput,

  TOutput,
>(
  request:
    SaiOperatorRequest<TInput>
    & {
      readonly operator:
        TName;
    },

  runtime:
    SaiOperatorRuntime,

  input: {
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
  },
): SaiOperatorResult<TOutput> {
  const result:
    SaiOperatorResult<TOutput> =
    Object.freeze({
      requestId:
        request.id,

      operator:
        request.operator,

      contextId:
        request.context.id,

      status:
        "rejected",

      outcome:
        "rejected",

      output:
        input.output,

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
        runtime.now(),
    });

  assertOperatorResult(
    {
      name:
        request.operator,

      execute:
        () =>
          result,
    },
    request,
    result,
  );

  return result;
}


/**
 * Construct one structural output record.
 *
 * Output records are proposals crossing the operator/kernel boundary.
 * Their presence here does not mean they have been persisted.
 */
export function createOperatorOutputRecord<
  TContent = unknown,
>(
  input: {
    readonly id:
      SaiKernelOutputRecord<
        TContent
      >["id"];

    readonly type:
      SaiKernelOutputRecord<
        TContent
      >["type"];

    readonly epistemicStatus:
      SaiKernelOutputRecord<
        TContent
      >["epistemicStatus"];

    readonly content:
      TContent;

    readonly parentIds?:
      readonly string[];

    readonly evidenceIds?:
      readonly string[];
  },
): SaiOperatorOutputRecord<TContent> {
  validateRequiredString(
    input.id,
    "outputRecord.id",
  );

  assertUniquePlainStrings(
    input.parentIds
    ?? [],
    "outputRecord.parentIds",
  );

  assertUniquePlainStrings(
    input.evidenceIds
    ?? [],
    "outputRecord.evidenceIds",
  );

  if (
    (
      input.parentIds
      ?? []
    ).includes(
      input.id,
    )
  ) {
    throw new SaiOperatorError({
      code:
        "SELF_PARENT_OUTPUT_RECORD",

      message:
        `Output record ${input.id} cannot be its own parent.`,
    });
  }

  return deepFreeze({
    id:
      input.id,

    type:
      input.type,

    epistemicStatus:
      input.epistemicStatus,

    content:
      input.content,

    parentIds:
      frozenStrings(
        input.parentIds
        ?? [],
      ),

    evidenceIds:
      frozenStrings(
        input.evidenceIds
        ?? [],
      ),
  });
}


/**
 * Return whether a record was explicitly available to an operator.
 *
 * Availability includes:
 *
 *   - declared inputRecords;
 *   - explicitly included context evidence.
 *
 * Explicit exclusion always wins.
 */
export function canOperatorConsumeRecord(
  request:
    SaiOperatorRequest,

  recordId:
    string,
): boolean {
  validateRequiredString(
    recordId,
    "recordId",
  );

  if (
    request.context.evidence
      .excluded
      .includes(
        recordId,
      )
  ) {
    return false;
  }

  return (
    request.inputRecords.some(
      reference =>
        reference.id === recordId,
    )
    || request.context.evidence
      .included
      .includes(
        recordId,
      )
  );
}


/**
 * Return the declared record reference when a value appears in
 * request.inputRecords.
 *
 * Evidence-only identifiers do not invent a record type.
 */
export function findOperatorInputRecord(
  request:
    SaiOperatorRequest,

  recordId:
    string,
): SaiOperatorRecordReference
  | undefined {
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
 * Operator error vocabulary.
 *
 * SaiOperatorError means the reusable operator contract was violated.
 *
 * It does NOT mean:
 *
 *   - an operator returned inconclusive reasoning;
 *   - a candidate was rejected;
 *   - evidence was insufficient;
 *   - a conflict exists;
 *   - OpenRisk gated execution;
 *   - authority was denied.
 */
export type SaiOperatorErrorCode =
  | "INVALID_OPERATOR_DEFINITION"
  | "INVALID_OPERATOR_NAME"
  | "INVALID_OPERATOR_EXECUTE"
  | "OPERATOR_REQUEST_MISMATCH"
  | "INVALID_OPERATOR_RESULT"
  | "RESULT_REQUEST_MISMATCH"
  | "RESULT_OPERATOR_MISMATCH"
  | "RESULT_CONTEXT_MISMATCH"
  | "INVALID_OPERATOR_RESULT_STATUS"
  | "REJECTED_RESULT_MISMATCH"
  | "RESULT_BEFORE_REQUEST"
  | "INVALID_OPERATOR_TIMESTAMP"
  | "DUPLICATE_OPERATOR_VALUE"
  | "INVALID_OPERATOR_VALUE"
  | "UNDECLARED_CONSUMED_RECORD"
  | "EXCLUDED_CONSUMED_RECORD"
  | "DUPLICATE_OUTPUT_RECORD"
  | "SELF_PARENT_OUTPUT_RECORD"
  | "EXCLUDED_OUTPUT_EVIDENCE";


export interface SaiOperatorErrorOptions {
  readonly code:
    SaiOperatorErrorCode;

  readonly message:
    string;

  readonly operator?:
    SaiKernelOperatorName;

  readonly requestId?:
    string;

  readonly contextId?:
    string;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  readonly cause?:
    unknown;
}


/**
 * Canonical reusable operator-contract failure.
 */
export class SaiOperatorError
  extends Error {

  readonly code:
    SaiOperatorErrorCode;

  readonly operator?:
    SaiKernelOperatorName;

  readonly requestId?:
    string;

  readonly contextId?:
    string;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      SaiOperatorErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "SaiOperatorError";

    this.code =
      options.code;

    if (
      options.operator
      !== undefined
    ) {
      this.operator =
        options.operator;
    }

    if (
      options.requestId
      !== undefined
    ) {
      this.requestId =
        options.requestId;
    }

    if (
      options.contextId
      !== undefined
    ) {
      this.contextId =
        options.contextId;
    }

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
 * Validate an operator factory definition.
 */
function validateOperatorDefinition<
  TName extends
    SaiKernelOperatorName,

  TInput,

  TOutput,
>(
  input:
    CreateSaiOperatorInput<
      TName,
      TInput,
      TOutput
    >,
): void {
  if (
    input === null
    || typeof input
    !== "object"
  ) {
    throw new SaiOperatorError({
      code:
        "INVALID_OPERATOR_DEFINITION",

      message:
        "SAI operator definition must be an object.",
    });
  }

  validateOperatorName(
    input.name,
  );

  if (
    typeof input.execute
    !== "function"
  ) {
    throw new SaiOperatorError({
      code:
        "INVALID_OPERATOR_EXECUTE",

      message:
        `SAI operator ${input.name} must define execute().`,

      operator:
        input.name,
    });
  }
}


/**
 * Validate an installed operator.
 */
function validateInstalledOperator(
  operator:
    SaiOperator,
): void {
  if (
    operator === null
    || typeof operator
    !== "object"
  ) {
    throw new SaiOperatorError({
      code:
        "INVALID_OPERATOR_DEFINITION",

      message:
        "Installed SAI operator must be an object.",
    });
  }

  validateOperatorName(
    operator.name,
  );

  if (
    typeof operator.execute
    !== "function"
  ) {
    throw new SaiOperatorError({
      code:
        "INVALID_OPERATOR_EXECUTE",

      message:
        `SAI operator ${operator.name} must define execute().`,

      operator:
        operator.name,
    });
  }
}


/**
 * Validate canonical kernel operator name.
 *
 * This intentionally mirrors the current kernel grammar. When kernel.ts
 * is normalized to import vocabulary.ts, this repeated membership check
 * can disappear.
 */
function validateOperatorName(
  value:
    SaiKernelOperatorName,
): void {
  switch (value) {
    case "OBSERVE":
    case "RELATE":
    case "ALIGN":
    case "DIFFERENTIATE":
    case "RESOLVE":
    case "STABILIZE":
    case "RECALL":
      return;

    default:
      throw new SaiOperatorError({
        code:
          "INVALID_OPERATOR_NAME",

        message:
          "Operator lies outside the canonical SAI kernel grammar.",
      });
  }
}


/**
 * Validate records reported as consumed by an operator.
 */
function validateConsumption(
  identifiers:
    readonly string[],

  request:
    SaiOperatorRequest,

  operator:
    SaiKernelOperatorName,
): void {
  for (
    const identifier
    of identifiers
  ) {
    if (
      request.context.evidence
        .excluded
        .includes(
          identifier,
        )
    ) {
      throw operatorError(
        "EXCLUDED_CONSUMED_RECORD",
        `Operator ${operator} consumed excluded record ${identifier}.`,
        operator,
        request,
        "result.consumedRecordIds",
        [
          identifier,
        ],
      );
    }

    if (
      !canOperatorConsumeRecord(
        request,
        identifier,
      )
    ) {
      throw operatorError(
        "UNDECLARED_CONSUMED_RECORD",
        `Operator ${operator} consumed undeclared record ${identifier}.`,
        operator,
        request,
        "result.consumedRecordIds",
        [
          identifier,
        ],
      );
    }
  }
}


/**
 * Validate universal output-record invariants.
 */
function validateOutputRecords(
  records:
    readonly SaiOperatorOutputRecord[],

  request:
    SaiOperatorRequest,

  operator:
    SaiKernelOperatorName,
): void {
  const outputIds =
    new Set<string>();

  for (
    const record
    of records
  ) {
    validateRequiredString(
      record.id,
      "result.outputRecords.id",
    );

    if (
      outputIds.has(
        record.id,
      )
    ) {
      throw operatorError(
        "DUPLICATE_OUTPUT_RECORD",
        `Operator ${operator} produced duplicate output record ${record.id}.`,
        operator,
        request,
        "result.outputRecords",
        [
          record.id,
        ],
      );
    }

    outputIds.add(
      record.id,
    );

    assertUniqueStrings(
      record.parentIds,
      "result.outputRecords.parentIds",
      operator,
      request,
    );

    assertUniqueStrings(
      record.evidenceIds,
      "result.outputRecords.evidenceIds",
      operator,
      request,
    );

    if (
      record.parentIds.includes(
        record.id,
      )
    ) {
      throw operatorError(
        "SELF_PARENT_OUTPUT_RECORD",
        `Output record ${record.id} cannot be its own parent.`,
        operator,
        request,
        "result.outputRecords.parentIds",
        [
          record.id,
        ],
      );
    }

    const excludedEvidence =
      record.evidenceIds.filter(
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
      throw operatorError(
        "EXCLUDED_OUTPUT_EVIDENCE",
        `Output record ${record.id} references excluded evidence.`,
        operator,
        request,
        "result.outputRecords.evidenceIds",
        excludedEvidence,
      );
    }
  }
}


/**
 * Clone and freeze output records.
 *
 * Opaque content remains operator-owned. Ordinary objects are frozen to
 * reduce accidental caller mutation, but provider/host objects should
 * not appear in structural output content.
 */
function freezeOutputRecords(
  records:
    readonly SaiOperatorOutputRecord[],
): readonly SaiOperatorOutputRecord[] {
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
 * Create a request-attributed error.
 */
function operatorError(
  code:
    SaiOperatorErrorCode,

  message:
    string,

  operator:
    SaiKernelOperatorName,

  request:
    SaiOperatorRequest,

  path?:
    string,

  identifiers?:
    readonly string[],
): SaiOperatorError {
  return new SaiOperatorError({
    code,
    message,
    operator,

    requestId:
      request.id,

    contextId:
      request.context.id,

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
 * Validate one timestamp.
 */
function validateTimestamp(
  value:
    string,

  path:
    string,

  operator:
    SaiKernelOperatorName,

  request:
    SaiOperatorRequest,
): void {
  if (
    typeof value
    !== "string"
    || Number.isNaN(
      Date.parse(
        value,
      ),
    )
  ) {
    throw operatorError(
      "INVALID_OPERATOR_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      operator,
      request,
      path,
    );
  }
}


/**
 * Validate strings for request-attributed checks.
 */
function assertUniqueStrings(
  values:
    readonly string[],

  path:
    string,

  operator:
    SaiKernelOperatorName,

  request:
    SaiOperatorRequest,
): void {
  for (
    const value
    of values
  ) {
    if (
      typeof value
      !== "string"
      || value.trim().length
      === 0
    ) {
      throw operatorError(
        "INVALID_OPERATOR_VALUE",
        `${path} contains an empty value.`,
        operator,
        request,
        path,
      );
    }
  }

  const duplicates =
    duplicateValues(
      values,
    );

  if (
    duplicates.length > 0
  ) {
    throw operatorError(
      "DUPLICATE_OPERATOR_VALUE",
      `${path} contains duplicate identifiers.`,
      operator,
      request,
      path,
      duplicates,
    );
  }
}


/**
 * Validate ordinary values when no request attribution exists yet.
 */
function assertUniquePlainStrings(
  values:
    readonly string[],

  path:
    string,
): void {
  for (
    const value
    of values
  ) {
    validateRequiredString(
      value,
      path,
    );
  }

  const duplicates =
    duplicateValues(
      values,
    );

  if (
    duplicates.length > 0
  ) {
    throw new SaiOperatorError({
      code:
        "DUPLICATE_OPERATOR_VALUE",

      message:
        `${path} contains duplicate identifiers.`,

      path,

      identifiers:
        duplicates,
    });
  }
}


/**
 * Validate a required string.
 */
function validateRequiredString(
  value:
    string,

  path:
    string,
): void {
  if (
    typeof value
    !== "string"
    || value.trim().length
    === 0
  ) {
    throw new SaiOperatorError({
      code:
        "INVALID_OPERATOR_VALUE",

      message:
        `${path} cannot be empty.`,

      path,
    });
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
 * Copy and freeze an already validated string collection.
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
 * Freeze ordinary operator-owned values.
 *
 * Opaque provider/runtime objects should not cross SAI boundaries, but
 * non-ordinary objects are deliberately left untouched rather than
 * mutated.
 */
function deepFreeze<T>(
  value:
    T,
): T {
  if (
    value === null
    || typeof value
    !== "object"
  ) {
    return value;
  }

  const prototype =
    Object.getPrototypeOf(
      value,
    );

  if (
    prototype
    !== Object.prototype
    && prototype
    !== Array.prototype
    && prototype
    !== null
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
