/**
 * NIMMS / Tools
 * Canonical tool-request result boundary.
 *
 * A ToolRequestResult records the final handling outcome of one
 * ToolRequest.
 *
 * It may describe:
 *
 *   - successful tool resolution and execution;
 *   - resolution without execution;
 *   - policy rejection;
 *   - confirmation requirements;
 *   - unavailable or ambiguous tool resolution;
 *   - request cancellation or expiration;
 *   - execution failure;
 *   - explicit uncertainty and conflict.
 *
 * It preserves:
 *
 *   - request identity;
 *   - resolved tool identity when available;
 *   - registry revision when resolution used a registry;
 *   - execution linkage when invocation occurred;
 *   - structured diagnostics;
 *   - evidence and assumptions;
 *   - unknowns and conflicts;
 *   - attribution and timestamps.
 *
 * It does NOT:
 *
 *   - resolve a tool;
 *   - authorize tool use;
 *   - grant confirmation;
 *   - execute a tool;
 *   - reinterpret ToolResult;
 *   - infer success from resolution;
 *   - infer truth from successful execution;
 *   - infer consent from request metadata;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   request result        != tool execution
 *   tool resolved         != tool authorized
 *   tool authorized       != tool executed
 *   confirmation required != confirmation granted
 *   execution succeeded   != output true
 *   tool unavailable      != request invalid
 *   ambiguous resolution  != arbitrary selection
 *   diagnostic            != proof
 */

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";

import type {
  ToolId,
  ToolInvocationId,
  ToolResult,
} from "./tool";

import {
  assertToolResult,
} from "./tool";

import type {
  ToolRegistryRevision,
} from "./registry";

import type {
  ToolRequest,
  ToolRequestId,
} from "./request";

import {
  assertToolRequest,
} from "./request";


/**
 * Structural discriminator.
 */
export const TOOL_REQUEST_RESULT_TYPE =
  "nimms-tool-request-result" as const;


/**
 * Stable result identity.
 */
export type ToolRequestResultId =
  string;


/**
 * Request-level outcomes.
 *
 * These describe handling of the ToolRequest, not merely execution.
 */
export const TOOL_REQUEST_RESULT_STATUSES =
  Object.freeze([
    "success",
    "resolved",
    "rejected",
    "confirmation-required",
    "unavailable",
    "ambiguous",
    "failed",
    "cancelled",
    "expired",
  ] as const);


export type ToolRequestResultStatus =
  typeof TOOL_REQUEST_RESULT_STATUSES[number];


/**
 * Handling stages.
 *
 * Stage indicates how far request handling progressed.
 */
export const TOOL_REQUEST_RESULT_STAGES =
  Object.freeze([
    "request",
    "resolution",
    "policy",
    "confirmation",
    "execution",
    "completion",
  ] as const);


export type ToolRequestResultStage =
  typeof TOOL_REQUEST_RESULT_STAGES[number];


/**
 * Diagnostic severity.
 */
export const TOOL_REQUEST_RESULT_DIAGNOSTIC_SEVERITIES =
  Object.freeze([
    "information",
    "warning",
    "error",
  ] as const);


export type ToolRequestResultDiagnosticSeverity =
  typeof TOOL_REQUEST_RESULT_DIAGNOSTIC_SEVERITIES[number];


/**
 * Request-level diagnostic.
 */
export interface ToolRequestResultDiagnostic {
  readonly code:
    string;

  readonly severity:
    ToolRequestResultDiagnosticSeverity;

  readonly message:
    string;

  readonly path?:
    string;
}


/**
 * Explicit resolved-tool reference.
 *
 * This is a reference to the tool selected by another layer. It does not
 * contain executable capability.
 */
export interface ResolvedToolReference {
  readonly id:
    ToolId;

  readonly name:
    string;

  readonly version:
    string;

  /**
   * Registry revision against which resolution occurred.
   */
  readonly registryRevision?:
    ToolRegistryRevision;
}


/**
 * Explicit confirmation state.
 */
export const TOOL_CONFIRMATION_STATUSES =
  Object.freeze([
    "not-required",
    "required",
    "granted",
    "denied",
    "unknown",
  ] as const);


export type ToolConfirmationStatus =
  typeof TOOL_CONFIRMATION_STATUSES[number];


/**
 * Confirmation artifact.
 *
 * This records a confirmation state supplied by another layer. This
 * module does not establish identity, authority, or consent.
 */
export interface ToolConfirmationRecord {
  readonly status:
    ToolConfirmationStatus;

  readonly actorId?:
    string;

  readonly reason?:
    string;

  readonly recordedAt?:
    string;
}


/**
 * Canonical immutable request result.
 */
export interface ToolRequestResult {
  readonly id:
    ToolRequestResultId;

  readonly type:
    typeof TOOL_REQUEST_RESULT_TYPE;

  readonly requestId:
    ToolRequestId;

  readonly status:
    ToolRequestResultStatus;

  readonly stage:
    ToolRequestResultStage;

  readonly resolvedTool?:
    ResolvedToolReference;

  readonly confirmation:
    ToolConfirmationRecord;

  /**
   * Present only when execution actually produced a ToolResult.
   */
  readonly executionResult?:
    ToolResult;

  readonly invocationId?:
    ToolInvocationId;

  readonly diagnostics:
    readonly ToolRequestResultDiagnostic[];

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

  readonly startedAt:
    string;

  readonly completedAt:
    string;
}


/**
 * Result construction input.
 */
export interface CreateToolRequestResultInput {
  readonly request:
    ToolRequest;

  readonly status:
    ToolRequestResultStatus;

  readonly stage:
    ToolRequestResultStage;

  readonly resolvedTool?:
    ResolvedToolReference;

  readonly confirmation?:
    ToolConfirmationRecord;

  readonly executionResult?:
    ToolResult;

  readonly diagnostics?:
    readonly ToolRequestResultDiagnostic[];

  readonly evidenceIds?:
    readonly string[];

  readonly assumptionIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  /**
   * Beginning of request handling.
   *
   * When omitted, startedAt is the request's requestedAt timestamp.
   */
  readonly startedAt?:
    string;
}


/**
 * Runtime.
 */
export interface ToolRequestResultRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Create one canonical request-handling result.
 */
export function createToolRequestResult(
  input:
    CreateToolRequestResultInput,

  attribution:
    ReasoningAttribution,

  runtimeInput?:
    Partial<
      ToolRequestResultRuntime
    >,
): ToolRequestResult {
  validateCreateInput(
    input,
  );

  validateAttribution(
    attribution,
  );

  const runtime =
    createRuntime(
      runtimeInput,
    );

  const startedAt =
    input.startedAt
    ?? input.request.requestedAt;

  validateTimestamp(
    startedAt,
    "toolRequestResult.startedAt",
  );

  const completedAt =
    runtime.now();

  validateTimestamp(
    completedAt,
    "toolRequestResult.completedAt",
  );

  const confirmation =
    input.confirmation
    ?? {
      status:
        "not-required",
    };

  const result:
    ToolRequestResult = {
    id:
      createRuntimeId(
        runtime,
        "tool_request_result",
      ),

    type:
      TOOL_REQUEST_RESULT_TYPE,

    requestId:
      input.request.id,

    status:
      input.status,

    stage:
      input.stage,

    ...(input.resolvedTool
      !== undefined
      ? {
          resolvedTool:
            freezeResolvedTool(
              input.resolvedTool,
            ),
        }
      : {}),

    confirmation:
      deepFreeze({
        ...confirmation,
      }),

    ...(input.executionResult
      !== undefined
      ? {
          executionResult:
            input.executionResult,

          invocationId:
            input.executionResult
              .invocationId,
        }
      : {}),

    diagnostics:
      deepFreeze([
        ...(input.diagnostics
          ?? []),
      ]),

    evidenceIds:
      uniqueStrings([
        ...(input.evidenceIds
          ?? []),

        ...(input.executionResult
          ?.evidenceIds
          ?? []),
      ]),

    assumptionIds:
      uniqueStrings([
        ...(input.assumptionIds
          ?? []),

        ...(input.executionResult
          ?.assumptionIds
          ?? []),
      ]),

    unknowns:
      uniqueStrings([
        ...(input.unknowns
          ?? []),

        ...(input.executionResult
          ?.unknowns
          ?? []),
      ]),

    conflicts:
      uniqueStrings([
        ...(input.conflicts
          ?? []),

        ...(input.executionResult
          ?.conflicts
          ?? []),
      ]),

    attribution:
      freezeAttribution(
        attribution,
      ),

    startedAt,

    completedAt,
  };

  assertToolRequestResult(
    result,
  );

  return deepFreeze(
    result,
  );
}


/**
 * Convenience result for successful execution.
 *
 * The request-level result is successful only when the underlying
 * ToolResult is successful.
 */
export function createExecutedToolRequestResult(
  request:
    ToolRequest,

  resolvedTool:
    ResolvedToolReference,

  executionResult:
    ToolResult,

  confirmation:
    ToolConfirmationRecord,

  attribution:
    ReasoningAttribution,

  runtimeInput?:
    Partial<
      ToolRequestResultRuntime
    >,
): ToolRequestResult {
  assertToolRequest(
    request,
  );

  validateResolvedTool(
    resolvedTool,
  );

  assertToolResult(
    executionResult,
  );

  if (
    executionResult.toolId
    !== resolvedTool.id
    || executionResult.toolName
      !== resolvedTool.name
  ) {
    throw resultError(
      "TOOL_REQUEST_RESULT_EXECUTION_IDENTITY_MISMATCH",
      "Execution result does not match the resolved tool.",
    );
  }

  const status:
    ToolRequestResultStatus =
    executionResult.status === "success"
      ? "success"
      : executionResult.status === "cancelled"
        ? "cancelled"
        : executionResult.status === "rejected"
          ? "rejected"
          : "failed";

  return createToolRequestResult(
    {
      request,

      status,

      stage:
        "completion",

      resolvedTool,

      confirmation,

      executionResult,

      diagnostics:
        executionResult.diagnostics.map(
          diagnostic => ({
            ...diagnostic,
          }),
        ),

      startedAt:
        executionResult.startedAt,
    },

    attribution,

    runtimeInput,
  );
}


/**
 * Convenience result for an unresolved request.
 */
export function createUnavailableToolRequestResult(
  request:
    ToolRequest,

  message:
    string,

  attribution:
    ReasoningAttribution,

  runtimeInput?:
    Partial<
      ToolRequestResultRuntime
    >,
): ToolRequestResult {
  assertToolRequest(
    request,
  );

  validateRequiredString(
    message,
    "message",
  );

  return createToolRequestResult(
    {
      request,

      status:
        "unavailable",

      stage:
        "resolution",

      diagnostics: [
        {
          code:
            "tool-unavailable",

          severity:
            "warning",

          message,
        },
      ],

      unknowns: [
        "No executable tool was resolved for this request.",
      ],
    },

    attribution,

    runtimeInput,
  );
}


/**
 * Convenience result for ambiguous structural discovery.
 */
export function createAmbiguousToolRequestResult(
  request:
    ToolRequest,

  candidateToolIds:
    readonly ToolId[],

  attribution:
    ReasoningAttribution,

  runtimeInput?:
    Partial<
      ToolRequestResultRuntime
    >,
): ToolRequestResult {
  assertToolRequest(
    request,
  );

  validateStringCollection(
    candidateToolIds,
    "candidateToolIds",
  );

  if (
    candidateToolIds.length < 2
  ) {
    throw resultError(
      "INVALID_TOOL_REQUEST_RESULT_CANDIDATES",
      "Ambiguous tool result requires at least two candidate tool IDs.",
    );
  }

  return createToolRequestResult(
    {
      request,

      status:
        "ambiguous",

      stage:
        "resolution",

      diagnostics: [
        {
          code:
            "ambiguous-tool-resolution",

          severity:
            "warning",

          message:
            "Multiple tools satisfy the structural request and no tool was selected.",
        },
      ],

      conflicts:
        candidateToolIds.map(
          toolId =>
            `Candidate tool: ${toolId}`,
        ),
    },

    attribution,

    runtimeInput,
  );
}


/**
 * Convenience result when external confirmation is required.
 */
export function createConfirmationRequiredToolRequestResult(
  request:
    ToolRequest,

  resolvedTool:
    ResolvedToolReference,

  reason:
    string,

  attribution:
    ReasoningAttribution,

  runtimeInput?:
    Partial<
      ToolRequestResultRuntime
    >,
): ToolRequestResult {
  assertToolRequest(
    request,
  );

  validateResolvedTool(
    resolvedTool,
  );

  validateRequiredString(
    reason,
    "reason",
  );

  return createToolRequestResult(
    {
      request,

      status:
        "confirmation-required",

      stage:
        "confirmation",

      resolvedTool,

      confirmation: {
        status:
          "required",

        reason,
      },

      diagnostics: [
        {
          code:
            "tool-confirmation-required",

          severity:
            "information",

          message:
            reason,
        },
      ],
    },

    attribution,

    runtimeInput,
  );
}


/**
 * Validate a request-level result crossing module, persistence, queue,
 * transport, or test boundaries.
 */
export function assertToolRequestResult(
  value:
    unknown,
): asserts value is ToolRequestResult {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw resultError(
      "INVALID_TOOL_REQUEST_RESULT",
      "Tool request result must be an ordinary object.",
    );
  }

  if (
    value.type
    !== TOOL_REQUEST_RESULT_TYPE
  ) {
    throw resultError(
      "INVALID_TOOL_REQUEST_RESULT_TYPE",
      "Tool request result has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "toolRequestResult.id",
  );

  validateRequiredString(
    value.requestId,
    "toolRequestResult.requestId",
  );

  if (
    !isToolRequestResultStatus(
      value.status,
    )
  ) {
    throw resultError(
      "INVALID_TOOL_REQUEST_RESULT_STATUS",
      "Tool request result has an unsupported status.",
    );
  }

  if (
    !isToolRequestResultStage(
      value.stage,
    )
  ) {
    throw resultError(
      "INVALID_TOOL_REQUEST_RESULT_STAGE",
      "Tool request result has an unsupported stage.",
    );
  }

  if (
    value.resolvedTool !== undefined
  ) {
    validateResolvedTool(
      value.resolvedTool,
    );
  }

  validateConfirmation(
    value.confirmation,
  );

  if (
    value.executionResult !== undefined
  ) {
    assertToolResult(
      value.executionResult,
    );

    if (
      value.invocationId
      !== value.executionResult.invocationId
    ) {
      throw resultError(
        "TOOL_REQUEST_RESULT_INVOCATION_MISMATCH",
        "Request result invocationId does not match its execution result.",
      );
    }

    if (
      value.resolvedTool === undefined
    ) {
      throw resultError(
        "TOOL_REQUEST_RESULT_EXECUTION_WITHOUT_TOOL",
        "Execution result requires a resolved tool reference.",
      );
    }

    if (
      value.executionResult.toolId
        !== value.resolvedTool.id
      || value.executionResult.toolName
        !== value.resolvedTool.name
    ) {
      throw resultError(
        "TOOL_REQUEST_RESULT_EXECUTION_IDENTITY_MISMATCH",
        "Execution result identity does not match the resolved tool.",
      );
    }
  } else if (
    value.invocationId !== undefined
  ) {
    throw resultError(
      "TOOL_REQUEST_RESULT_INVOCATION_WITHOUT_EXECUTION",
      "invocationId requires an execution result.",
    );
  }

  validateDiagnostics(
    value.diagnostics,
  );

  validateStringCollection(
    value.evidenceIds,
    "toolRequestResult.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "toolRequestResult.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "toolRequestResult.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "toolRequestResult.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.startedAt,
    "toolRequestResult.startedAt",
  );

  validateTimestamp(
    value.completedAt,
    "toolRequestResult.completedAt",
  );

  if (
    Date.parse(
      value.completedAt,
    ) < Date.parse(
      value.startedAt,
    )
  ) {
    throw resultError(
      "INVALID_TOOL_REQUEST_RESULT_TIME",
      "Tool request result completedAt cannot precede startedAt.",
    );
  }

    validateResultConsistency({
    status: value.status,
    confirmation: value.confirmation,

    ...(value.resolvedTool !== undefined
      ? { resolvedTool: value.resolvedTool }
      : {}),

    ...(value.executionResult !== undefined
      ? { executionResult: value.executionResult }
      : {}),
  });
}


/**
 * Non-throwing result guard.
 */
export function isToolRequestResult(
  value:
    unknown,
): value is ToolRequestResult {
  try {
    assertToolRequestResult(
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
export function isToolRequestResultStatus(
  value:
    unknown,
): value is ToolRequestResultStatus {
  return includesString(
    TOOL_REQUEST_RESULT_STATUSES,
    value,
  );
}


export function isToolRequestResultStage(
  value:
    unknown,
): value is ToolRequestResultStage {
  return includesString(
    TOOL_REQUEST_RESULT_STAGES,
    value,
  );
}


export function isToolConfirmationStatus(
  value:
    unknown,
): value is ToolConfirmationStatus {
  return includesString(
    TOOL_CONFIRMATION_STATUSES,
    value,
  );
}


export function isToolRequestResultDiagnosticSeverity(
  value:
    unknown,
): value is ToolRequestResultDiagnosticSeverity {
  return includesString(
    TOOL_REQUEST_RESULT_DIAGNOSTIC_SEVERITIES,
    value,
  );
}


/**
 * Return whether execution actually occurred.
 */
export function toolRequestResultWasExecuted(
  result:
    ToolRequestResult,
): boolean {
  assertToolRequestResult(
    result,
  );

  return result.executionResult
    !== undefined;
}


/**
 * Return whether the request may be described as successfully executed.
 */
export function toolRequestResultSucceeded(
  result:
    ToolRequestResult,
): boolean {
  assertToolRequestResult(
    result,
  );

  return (
    result.status === "success"
    && result.executionResult
      ?.status === "success"
  );
}


/**
 * Construction validation.
 */
function validateCreateInput(
  value:
    unknown,
): asserts value is CreateToolRequestResultInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw resultError(
      "INVALID_TOOL_REQUEST_RESULT_INPUT",
      "Tool request result input must be an ordinary object.",
    );
  }

  assertToolRequest(
    value.request,
  );

  if (
    !isToolRequestResultStatus(
      value.status,
    )
  ) {
    throw resultError(
      "INVALID_TOOL_REQUEST_RESULT_STATUS",
      "Tool request result has an unsupported status.",
    );
  }

  if (
    !isToolRequestResultStage(
      value.stage,
    )
  ) {
    throw resultError(
      "INVALID_TOOL_REQUEST_RESULT_STAGE",
      "Tool request result has an unsupported stage.",
    );
  }

  if (
    value.resolvedTool !== undefined
  ) {
    validateResolvedTool(
      value.resolvedTool,
    );
  }

  if (
    value.confirmation !== undefined
  ) {
    validateConfirmation(
      value.confirmation,
    );
  }

  if (
    value.executionResult !== undefined
  ) {
    assertToolResult(
      value.executionResult,
    );

    if (
      value.resolvedTool === undefined
    ) {
      throw resultError(
        "TOOL_REQUEST_RESULT_EXECUTION_WITHOUT_TOOL",
        "Execution result requires a resolved tool reference.",
      );
    }

    if (
      value.executionResult.toolId
        !== value.resolvedTool.id
      || value.executionResult.toolName
        !== value.resolvedTool.name
    ) {
      throw resultError(
        "TOOL_REQUEST_RESULT_EXECUTION_IDENTITY_MISMATCH",
        "Execution result does not match the resolved tool.",
      );
    }
  }

  validateDiagnostics(
    value.diagnostics
    ?? [],
  );

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "toolRequestResultInput.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds
    ?? [],
    "toolRequestResultInput.assumptionIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "toolRequestResultInput.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "toolRequestResultInput.conflicts",
  );

  if (
    value.startedAt !== undefined
  ) {
    validateTimestamp(
      value.startedAt,
      "toolRequestResultInput.startedAt",
    );
  }

    validateInputConsistency({
    status: value.status,
    stage: value.stage,

    ...(value.resolvedTool !== undefined
      ? { resolvedTool: value.resolvedTool }
      : {}),

    ...(value.confirmation !== undefined
      ? { confirmation: value.confirmation }
      : {}),

    ...(value.executionResult !== undefined
      ? { executionResult: value.executionResult }
      : {}),
  });
}


/**
 * Cross-field input consistency.
 */
function validateInputConsistency(
  value: Pick<
    CreateToolRequestResultInput,
    | "status"
    | "stage"
    | "resolvedTool"
    | "confirmation"
    | "executionResult"
  >,
): void {
  const confirmation =
    value.confirmation?.status
    ?? "not-required";

  if (
    value.status === "success"
  ) {
    if (
      value.executionResult === undefined
      || value.executionResult.status
        !== "success"
    ) {
      throw resultError(
        "SUCCESSFUL_REQUEST_RESULT_WITHOUT_SUCCESSFUL_EXECUTION",
        "Successful request result requires a successful execution result.",
      );
    }

    if (
      value.stage !== "completion"
    ) {
      throw resultError(
        "INVALID_TOOL_REQUEST_RESULT_STAGE",
        "Successful request result must be at completion stage.",
      );
    }
  }

  if (
    value.status === "resolved"
    && value.resolvedTool === undefined
  ) {
    throw resultError(
      "RESOLVED_REQUEST_RESULT_WITHOUT_TOOL",
      "Resolved request result requires a resolved tool.",
    );
  }

  if (
    value.status === "confirmation-required"
    && confirmation !== "required"
  ) {
    throw resultError(
      "INVALID_TOOL_REQUEST_RESULT_CONFIRMATION",
      "Confirmation-required result requires confirmation status required.",
    );
  }

  if (
    value.status === "ambiguous"
    && value.resolvedTool !== undefined
  ) {
    throw resultError(
      "AMBIGUOUS_REQUEST_RESULT_WITH_RESOLVED_TOOL",
      "Ambiguous request result cannot declare one resolved tool.",
    );
  }

  if (
    value.status === "unavailable"
    && value.executionResult !== undefined
  ) {
    throw resultError(
      "UNAVAILABLE_REQUEST_RESULT_WITH_EXECUTION",
      "Unavailable request result cannot contain an execution result.",
    );
  }
}


/**
 * Cross-field result consistency.
 */
function validateResultConsistency(
  value: Pick<
    ToolRequestResult,
    | "status"
    | "resolvedTool"
    | "confirmation"
    | "executionResult"
  >,
): void {
  if (
    value.status === "success"
    && (
      value.executionResult === undefined
      || value.executionResult.status
        !== "success"
    )
  ) {
    throw resultError(
      "SUCCESSFUL_REQUEST_RESULT_WITHOUT_SUCCESSFUL_EXECUTION",
      "Successful request result requires successful execution.",
    );
  }

  if (
    value.status === "resolved"
    && value.resolvedTool === undefined
  ) {
    throw resultError(
      "RESOLVED_REQUEST_RESULT_WITHOUT_TOOL",
      "Resolved request result requires a resolved tool.",
    );
  }

  if (
    value.status === "confirmation-required"
    && value.confirmation.status
      !== "required"
  ) {
    throw resultError(
      "INVALID_TOOL_REQUEST_RESULT_CONFIRMATION",
      "Confirmation-required result requires confirmation status required.",
    );
  }

  if (
    value.status === "ambiguous"
    && value.resolvedTool !== undefined
  ) {
    throw resultError(
      "AMBIGUOUS_REQUEST_RESULT_WITH_RESOLVED_TOOL",
      "Ambiguous request result cannot declare one resolved tool.",
    );
  }
}


/**
 * Resolved-tool validation.
 */
function validateResolvedTool(
  value:
    unknown,
): asserts value is ResolvedToolReference {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw resultError(
      "INVALID_RESOLVED_TOOL_REFERENCE",
      "Resolved tool reference must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "resolvedTool.id",
  );

  validateToolName(
    value.name,
  );

  validateRequiredString(
    value.version,
    "resolvedTool.version",
  );

  if (
    value.registryRevision !== undefined
  ) {
    validateNonNegativeInteger(
      value.registryRevision,
      "resolvedTool.registryRevision",
    );
  }
}


function freezeResolvedTool(
  value:
    ResolvedToolReference,
): ResolvedToolReference {
  validateResolvedTool(
    value,
  );

  return Object.freeze({
    ...value,
  });
}


/**
 * Confirmation validation.
 */
function validateConfirmation(
  value:
    unknown,
): asserts value is ToolConfirmationRecord {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw resultError(
      "INVALID_TOOL_REQUEST_RESULT_CONFIRMATION",
      "Tool confirmation record must be an ordinary object.",
    );
  }

  if (
    !isToolConfirmationStatus(
      value.status,
    )
  ) {
    throw resultError(
      "INVALID_TOOL_REQUEST_RESULT_CONFIRMATION",
      "Tool confirmation record has an unsupported status.",
    );
  }

  if (
    value.actorId !== undefined
  ) {
    validateRequiredString(
      value.actorId,
      "toolConfirmation.actorId",
    );
  }

  if (
    value.reason !== undefined
  ) {
    validateRequiredString(
      value.reason,
      "toolConfirmation.reason",
    );
  }

  if (
    value.recordedAt !== undefined
  ) {
    validateTimestamp(
      value.recordedAt,
      "toolConfirmation.recordedAt",
    );
  }

  if (
    value.status === "granted"
    || value.status === "denied"
  ) {
    if (
      value.actorId === undefined
      || value.recordedAt === undefined
    ) {
      throw resultError(
        "INVALID_TOOL_REQUEST_RESULT_CONFIRMATION",
        "Granted or denied confirmation requires actorId and recordedAt.",
      );
    }
  }

  if (
    value.status === "not-required"
    && (
      value.actorId !== undefined
      || value.recordedAt !== undefined
    )
  ) {
    throw resultError(
      "INVALID_TOOL_REQUEST_RESULT_CONFIRMATION",
      "Not-required confirmation cannot declare an actor or confirmation timestamp.",
    );
  }
}


/**
 * Diagnostic validation.
 */
function validateDiagnostics(
  value:
    unknown,
): asserts value is readonly ToolRequestResultDiagnostic[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw resultError(
      "INVALID_TOOL_REQUEST_RESULT_DIAGNOSTICS",
      "Tool request result diagnostics must be an array.",
    );
  }

  for (
    const diagnostic
    of value
  ) {
    if (
      !isOrdinaryRecord(
        diagnostic,
      )
    ) {
      throw resultError(
        "INVALID_TOOL_REQUEST_RESULT_DIAGNOSTIC",
        "Tool request result diagnostic must be an ordinary object.",
      );
    }

    validateRequiredString(
      diagnostic.code,
      "toolRequestResultDiagnostic.code",
    );

    if (
      !isToolRequestResultDiagnosticSeverity(
        diagnostic.severity,
      )
    ) {
      throw resultError(
        "INVALID_TOOL_REQUEST_RESULT_DIAGNOSTIC",
        "Tool request result diagnostic has unsupported severity.",
      );
    }

    validateRequiredString(
      diagnostic.message,
      "toolRequestResultDiagnostic.message",
    );

    if (
      diagnostic.path !== undefined
    ) {
      validateRequiredString(
        diagnostic.path,
        "toolRequestResultDiagnostic.path",
      );
    }
  }
}


/**
 * Error vocabulary.
 */
export type ToolRequestResultErrorCode =
  | "INVALID_TOOL_REQUEST_RESULT_INPUT"
  | "INVALID_TOOL_REQUEST_RESULT"
  | "INVALID_TOOL_REQUEST_RESULT_TYPE"
  | "INVALID_TOOL_REQUEST_RESULT_STATUS"
  | "INVALID_TOOL_REQUEST_RESULT_STAGE"
  | "INVALID_TOOL_REQUEST_RESULT_TIME"
  | "INVALID_TOOL_REQUEST_RESULT_CONFIRMATION"
  | "INVALID_RESOLVED_TOOL_REFERENCE"
  | "TOOL_REQUEST_RESULT_EXECUTION_WITHOUT_TOOL"
  | "TOOL_REQUEST_RESULT_EXECUTION_IDENTITY_MISMATCH"
  | "TOOL_REQUEST_RESULT_INVOCATION_MISMATCH"
  | "TOOL_REQUEST_RESULT_INVOCATION_WITHOUT_EXECUTION"
  | "SUCCESSFUL_REQUEST_RESULT_WITHOUT_SUCCESSFUL_EXECUTION"
  | "RESOLVED_REQUEST_RESULT_WITHOUT_TOOL"
  | "AMBIGUOUS_REQUEST_RESULT_WITH_RESOLVED_TOOL"
  | "UNAVAILABLE_REQUEST_RESULT_WITH_EXECUTION"
  | "INVALID_TOOL_REQUEST_RESULT_CANDIDATES"
  | "INVALID_TOOL_REQUEST_RESULT_DIAGNOSTICS"
  | "INVALID_TOOL_REQUEST_RESULT_DIAGNOSTIC"
  | "INVALID_TOOL_REQUEST_RESULT_ATTRIBUTION"
  | "INVALID_TOOL_REQUEST_RESULT_RUNTIME"
  | "INVALID_TOOL_REQUEST_RESULT_TIMESTAMP"
  | "INVALID_TOOL_REQUEST_RESULT_NUMBER"
  | "INVALID_TOOL_REQUEST_RESULT_FIELD"
  | "DUPLICATE_TOOL_REQUEST_RESULT_VALUE";


export interface ToolRequestResultErrorOptions {
  readonly code:
    ToolRequestResultErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical request-result structural/runtime error.
 */
export class ToolRequestResultError
  extends Error {

  readonly code:
    ToolRequestResultErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      ToolRequestResultErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "ToolRequestResultError";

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


function resultError(
  code:
    ToolRequestResultErrorCode,

  message:
    string,

  path?:
    string,
): ToolRequestResultError {
  return new ToolRequestResultError({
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
  ToolRequestResultRuntime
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
      && typeof value.createId !== "function"
    )
  ) {
    throw resultError(
      "INVALID_TOOL_REQUEST_RESULT_RUNTIME",
      "Tool request result runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      ToolRequestResultRuntime
    >
    | undefined,
): ToolRequestResultRuntime {
  if (
    input !== undefined
  ) {
    validateRuntimeInput(
      input,
    );
  }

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
    ToolRequestResultRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "toolRequestResult.runtime.createId",
  );

  return id;
}


/**
 * Attribution validation.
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
    throw resultError(
      "INVALID_TOOL_REQUEST_RESULT_ATTRIBUTION",
      "Tool request result attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "toolRequestResultAttribution.observerContextId",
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
        "toolRequestResultAttribution",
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


/**
 * Shared structural helpers.
 */
function validateToolName(
  value:
    unknown,
): asserts value is string {
  validateRequiredString(
    value,
    "resolvedTool.name",
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw resultError(
      "INVALID_TOOL_REQUEST_RESULT_FIELD",
      "Resolved tool name contains unsupported characters.",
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
    throw resultError(
      "INVALID_TOOL_REQUEST_RESULT_FIELD",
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
    throw resultError(
      "INVALID_TOOL_REQUEST_RESULT_FIELD",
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
    throw resultError(
      "INVALID_TOOL_REQUEST_RESULT_TIMESTAMP",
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
    throw resultError(
      "INVALID_TOOL_REQUEST_RESULT_NUMBER",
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
      throw resultError(
        "DUPLICATE_TOOL_REQUEST_RESULT_VALUE",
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
  any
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
