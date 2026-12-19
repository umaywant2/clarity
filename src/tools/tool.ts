/**
 * NIMMS / Tools
 * Canonical tool contract.
 *
 * A Tool describes one explicitly callable capability and provides the
 * boundary through which that capability may be invoked.
 *
 * It preserves:
 *
 *   - stable tool identity;
 *   - human-readable purpose;
 *   - explicit input and output schemas;
 *   - capability and side-effect declarations;
 *   - execution attribution;
 *   - portable invocation context;
 *   - structured success and failure results;
 *   - evidence, assumptions, unknowns, and conflicts;
 *   - deterministic validation boundaries.
 *
 * It does NOT:
 *
 *   - authorize invocation;
 *   - infer user intent;
 *   - select itself;
 *   - validate permissions;
 *   - guarantee schema correctness;
 *   - guarantee execution safety;
 *   - guarantee idempotency;
 *   - guarantee determinism;
 *   - treat successful execution as truth;
 *   - invoke an LLM unless the concrete implementation explicitly does.
 *
 * Core invariants:
 *
 *   tool declared        != tool authorized
 *   tool available       != tool appropriate
 *   schema valid         != semantically correct
 *   call accepted        != call safe
 *   execution succeeded  != output true
 *   deterministic claim  != determinism proven
 *   side-effect declared != side-effect complete
 *   idempotent declared  != idempotency proven
 */

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";


/**
 * Structural discriminators.
 */
export const TOOL_DEFINITION_TYPE =
  "nimms-tool-definition" as const;


export const TOOL_INVOCATION_TYPE =
  "nimms-tool-invocation" as const;


export const TOOL_RESULT_TYPE =
  "nimms-tool-result" as const;


/**
 * Stable identities.
 */
export type ToolId =
  string;


export type ToolInvocationId =
  string;


/**
 * Portable values crossing the tool boundary.
 */
export type ToolValue =
  | null
  | boolean
  | number
  | string
  | readonly ToolValue[]
  | {
      readonly [
        key:
          string
      ]:
        ToolValue;
    };


/**
 * Portable JSON-Schema-like description.
 *
 * This contract intentionally permits extension keywords so concrete
 * schema systems can retain their own vocabulary without forcing the
 * core Tool contract to understand every keyword.
 *
 * Validation is delegated through ToolSchemaValidator.
 */
export type ToolSchema =
  Readonly<
    Record<
      string,
      ToolValue
    >
  >;


/**
 * Tool capability classes.
 */
export const TOOL_CAPABILITIES =
  Object.freeze([
    "read",
    "search",
    "compute",
    "transform",
    "create",
    "update",
    "delete",
    "execute",
    "communicate",
    "schedule",
    "external",
    "custom",
  ] as const);


export type ToolCapability =
  typeof TOOL_CAPABILITIES[number];


/**
 * Declared side-effect kinds.
 *
 * These declarations describe possible effects. They are not a
 * transaction log and do not establish that an effect actually occurred.
 */
export const TOOL_SIDE_EFFECT_KINDS =
  Object.freeze([
    "none",
    "memory",
    "persistence",
    "filesystem",
    "network",
    "external-service",
    "communication",
    "schedule",
    "process",
    "custom",
    "unknown",
  ] as const);


export type ToolSideEffectKind =
  typeof TOOL_SIDE_EFFECT_KINDS[number];


/**
 * Explicit side-effect declaration.
 */
export interface ToolSideEffect {
  readonly kind:
    ToolSideEffectKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly description:
    string;

  /**
   * Whether the concrete implementation declares that this effect may
   * alter externally observable state.
   */
  readonly mutating:
    boolean;

  readonly unknowns:
    readonly string[];
}


/**
 * Tool runtime characteristics.
 *
 * These are implementation declarations, not independently verified
 * guarantees.
 */
export interface ToolCharacteristics {
  readonly deterministic:
    boolean;

  readonly idempotent:
    boolean;

  readonly retryable:
    boolean;

  readonly streaming:
    boolean;

  readonly sideEffects:
    readonly ToolSideEffect[];
}


/**
 * Canonical immutable tool definition.
 */
export interface ToolDefinition {
  readonly id:
    ToolId;

  readonly type:
    typeof TOOL_DEFINITION_TYPE;

  /**
   * Stable callable name.
   */
  readonly name:
    string;

  readonly title:
    string;

  readonly description:
    string;

  readonly version:
    string;

  readonly capabilities:
    readonly ToolCapability[];

  readonly inputSchema:
    ToolSchema;

  readonly outputSchema:
    ToolSchema;

  readonly characteristics:
    ToolCharacteristics;

  readonly tags:
    readonly string[];

  readonly unknowns:
    readonly string[];
}


/**
 * Execution environment exposed to a concrete tool.
 *
 * This is intentionally small. Platform-specific services should be
 * supplied explicitly through ToolServices rather than becoming ambient
 * globals.
 */
export interface ToolExecutionContext {
  readonly invocationId:
    ToolInvocationId;

  readonly toolId:
    ToolId;

  readonly attribution:
    ReasoningAttribution;

  readonly requestedAt:
    string;

  readonly services:
    ToolServices;

  readonly signal?:
    AbortSignal;
}


/**
 * Explicit injectable services.
 *
 * The core contract does not prescribe service implementations.
 */
export interface ToolServices {
  readonly get:
    <T = unknown>(
      name:
        string,
    ) => T
      | undefined;
}


/**
 * Canonical tool implementation.
 */
export interface Tool {
  readonly definition:
    ToolDefinition;

  execute(
    input:
      ToolValue,

    context:
      ToolExecutionContext,
  ):
    | ToolValue
    | Promise<
        ToolValue
      >;
}


/**
 * Canonical invocation.
 */
export interface ToolInvocation {
  readonly id:
    ToolInvocationId;

  readonly type:
    typeof TOOL_INVOCATION_TYPE;

  readonly toolId:
    ToolId;

  readonly toolName:
    string;

  readonly input:
    ToolValue;

  readonly attribution:
    ReasoningAttribution;

  readonly requestedAt:
    string;
}


/**
 * Tool result status.
 */
export const TOOL_RESULT_STATUSES =
  Object.freeze([
    "success",
    "rejected",
    "failed",
    "cancelled",
  ] as const);


export type ToolResultStatus =
  typeof TOOL_RESULT_STATUSES[number];


/**
 * Portable diagnostics.
 */
export const TOOL_DIAGNOSTIC_SEVERITIES =
  Object.freeze([
    "information",
    "warning",
    "error",
  ] as const);


export type ToolDiagnosticSeverity =
  typeof TOOL_DIAGNOSTIC_SEVERITIES[number];


export interface ToolDiagnostic {
  readonly code:
    string;

  readonly severity:
    ToolDiagnosticSeverity;

  readonly message:
    string;

  readonly path?:
    string;
}


/**
 * Canonical immutable execution result.
 */
export interface ToolResult {
  readonly type:
    typeof TOOL_RESULT_TYPE;

  readonly invocationId:
    ToolInvocationId;

  readonly toolId:
    ToolId;

  readonly toolName:
    string;

  readonly status:
    ToolResultStatus;

  readonly output?:
    ToolValue;

  readonly diagnostics:
    readonly ToolDiagnostic[];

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
 * Schema validation result.
 */
export interface ToolSchemaValidationResult {
  readonly valid:
    boolean;

  readonly diagnostics:
    readonly ToolDiagnostic[];
}


/**
 * Schema validator boundary.
 *
 * JSON Schema, Zod, TypeBox, Ajv, or another validator may implement
 * this contract without changing canonical tool semantics.
 */
export interface ToolSchemaValidator {
  validate(
    schema:
      ToolSchema,

    value:
      ToolValue,
  ):
    ToolSchemaValidationResult;
}


/**
 * Runtime.
 */
export interface ToolRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Invocation options.
 */
export interface InvokeToolOptions {
  readonly attribution:
    ReasoningAttribution;

  readonly validator?:
    ToolSchemaValidator;

  readonly services?:
    ToolServices;

  readonly signal?:
    AbortSignal;

  readonly runtime?:
    Partial<
      ToolRuntime
    >;
}


/**
 * Create a canonical tool definition.
 */
export function createToolDefinition(
  input:
    Omit<
      ToolDefinition,
      "type"
    >,
): ToolDefinition {
  const definition:
    ToolDefinition =
    deepFreeze({
      ...input,

      type:
        TOOL_DEFINITION_TYPE,

      capabilities:
        [...input.capabilities],

      inputSchema:
        cloneToolSchema(
          input.inputSchema,
        ),

      outputSchema:
        cloneToolSchema(
          input.outputSchema,
        ),

      characteristics:
        {
          ...input.characteristics,

          sideEffects:
            input.characteristics
              .sideEffects
              .map(
                sideEffect => ({
                  ...sideEffect,

                  unknowns: [
                    ...sideEffect.unknowns,
                  ],
                }),
              ),
        },

      tags:
        [...input.tags],

      unknowns:
        [...input.unknowns],
    });

  assertToolDefinition(
    definition,
  );

  return definition;
}


/**
 * Create one canonical tool.
 */
export function createTool(
  definition:
    ToolDefinition,

  execute:
    Tool["execute"],
): Tool {
  assertToolDefinition(
    definition,
  );

  if (
    typeof execute !== "function"
  ) {
    throw toolError(
      "INVALID_TOOL_EXECUTOR",
      "Tool executor must be a function.",
    );
  }

  return Object.freeze({
    definition,

    execute,
  });
}


/**
 * Invoke one tool through the canonical validation and result boundary.
 *
 * Selection, authorization, policy, confirmation, and orchestration
 * intentionally belong above this function.
 */
export async function invokeTool(
  tool:
    Tool,

  input:
    ToolValue,

  options:
    InvokeToolOptions,
): Promise<
  ToolResult
> {
  assertTool(
    tool,
  );

  validateInvokeOptions(
    options,
  );

  if (
    !isToolValue(
      input,
    )
  ) {
    throw toolError(
      "INVALID_TOOL_INPUT",
      "Tool input must be portable.",
    );
  }

  const runtime =
    createRuntime(
      options.runtime,
    );

  const invocationId =
    createRuntimeId(
      runtime,
      "tool_invocation",
    );

  const startedAt =
    runtime.now();

  validateTimestamp(
    startedAt,
    "toolResult.startedAt",
  );

  const attribution =
    freezeAttribution(
      options.attribution,
    );

  const validation =
    options.validator?.validate(
      tool.definition.inputSchema,
      input,
    );

  if (
    validation !== undefined
  ) {
    validateSchemaValidationResult(
      validation,
    );

    if (
      !validation.valid
    ) {
      return finalizeToolResult({
        invocationId,

        tool:
          tool.definition,

        status:
          "rejected",

        diagnostics:
          validation.diagnostics,

        evidenceIds:
          Object.freeze([]),

        assumptionIds:
          Object.freeze([]),

        unknowns: [
          "Tool input failed the configured schema validator.",
        ],

        conflicts:
          Object.freeze([]),

        attribution,

        startedAt,

        runtime,
      });
    }
  }

  if (
    options.signal?.aborted
  ) {
    return finalizeToolResult({
      invocationId,

      tool:
        tool.definition,

      status:
        "cancelled",

      diagnostics: [
        {
          code:
            "tool-invocation-cancelled",

          severity:
            "information",

          message:
            "Tool invocation was cancelled before execution.",
        },
      ],

      evidenceIds:
        Object.freeze([]),

      assumptionIds:
        Object.freeze([]),

      unknowns:
        Object.freeze([]),

      conflicts:
        Object.freeze([]),

      attribution,

      startedAt,

      runtime,
    });
  }

  const services =
    options.services
    ?? EMPTY_TOOL_SERVICES;

  const context:
    ToolExecutionContext =
    Object.freeze({
      invocationId,

      toolId:
        tool.definition.id,

      attribution,

      requestedAt:
        startedAt,

      services,

      ...(options.signal
        !== undefined
        ? {
            signal:
              options.signal,
          }
        : {}),
    });

  let output:
    ToolValue;

  try {
    output =
      await tool.execute(
        cloneToolValue(
          input,
        ),
        context,
      );
  } catch (
    error:
      unknown
  ) {
    if (
      options.signal?.aborted
    ) {
      return finalizeToolResult({
        invocationId,

        tool:
          tool.definition,

        status:
          "cancelled",

        diagnostics: [
          {
            code:
              "tool-invocation-cancelled",

            severity:
              "information",

            message:
              "Tool invocation was cancelled during execution.",
          },
        ],

        evidenceIds:
          Object.freeze([]),

        assumptionIds:
          Object.freeze([]),

        unknowns:
          Object.freeze([]),

        conflicts:
          Object.freeze([]),

        attribution,

        startedAt,

        runtime,
      });
    }

    return finalizeToolResult({
      invocationId,

      tool:
        tool.definition,

      status:
        "failed",

      diagnostics: [
        diagnosticFromError(
          error,
        ),
      ],

      evidenceIds:
        Object.freeze([]),

      assumptionIds:
        Object.freeze([]),

      unknowns: [
        "Tool execution failed before a canonical output was produced.",
      ],

      conflicts:
        Object.freeze([]),

      attribution,

      startedAt,

      runtime,
    });
  }

  if (
    !isToolValue(
      output,
    )
  ) {
    return finalizeToolResult({
      invocationId,

      tool:
        tool.definition,

      status:
        "failed",

      diagnostics: [
        {
          code:
            "invalid-tool-output",

          severity:
            "error",

          message:
            "Tool produced a non-portable output.",
        },
      ],

      evidenceIds:
        Object.freeze([]),

      assumptionIds:
        Object.freeze([]),

      unknowns:
        Object.freeze([]),

      conflicts:
        Object.freeze([]),

      attribution,

      startedAt,

      runtime,
    });
  }

  const outputValidation =
    options.validator?.validate(
      tool.definition.outputSchema,
      output,
    );

  if (
    outputValidation !== undefined
  ) {
    validateSchemaValidationResult(
      outputValidation,
    );

    if (
      !outputValidation.valid
    ) {
      return finalizeToolResult({
        invocationId,

        tool:
          tool.definition,

        status:
          "failed",

        diagnostics:
          outputValidation.diagnostics,

        evidenceIds:
          Object.freeze([]),

        assumptionIds:
          Object.freeze([]),

        unknowns: [
          "Tool output failed the configured schema validator.",
        ],

        conflicts:
          Object.freeze([]),

        attribution,

        startedAt,

        runtime,
      });
    }
  }

  return finalizeToolResult({
    invocationId,

    tool:
      tool.definition,

    status:
      "success",

    output:
      cloneToolValue(
        output,
      ),

    diagnostics:
      Object.freeze([]),

    evidenceIds:
      Object.freeze([]),

    assumptionIds:
      Object.freeze([]),

    unknowns:
      Object.freeze([]),

    conflicts:
      Object.freeze([]),

    attribution,

    startedAt,

    runtime,
  });
}


/**
 * Create an invocation artifact without executing a tool.
 *
 * Useful for logging, policy evaluation, approval flows, queues, and
 * external executors.
 */
export function createToolInvocation(
  tool:
    ToolDefinition,

  input:
    ToolValue,

  attribution:
    ReasoningAttribution,

  runtimeInput?:
    Partial<
      ToolRuntime
    >,
): ToolInvocation {
  assertToolDefinition(
    tool,
  );

  if (
    !isToolValue(
      input,
    )
  ) {
    throw toolError(
      "INVALID_TOOL_INPUT",
      "Tool input must be portable.",
    );
  }

  validateAttribution(
    attribution,
  );

  const runtime =
    createRuntime(
      runtimeInput,
    );

  const requestedAt =
    runtime.now();

  validateTimestamp(
    requestedAt,
    "toolInvocation.requestedAt",
  );

  return deepFreeze({
    id:
      createRuntimeId(
        runtime,
        "tool_invocation",
      ),

    type:
      TOOL_INVOCATION_TYPE,

    toolId:
      tool.id,

    toolName:
      tool.name,

    input:
      cloneToolValue(
        input,
      ),

    attribution:
      freezeAttribution(
        attribution,
      ),

    requestedAt,
  });
}


/**
 * Validate a tool definition crossing module, transport, registry, or
 * test boundaries.
 */
export function assertToolDefinition(
  value:
    unknown,
): asserts value is ToolDefinition {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw toolError(
      "INVALID_TOOL_DEFINITION",
      "Tool definition must be an ordinary object.",
    );
  }

  if (
    value.type !== TOOL_DEFINITION_TYPE
  ) {
    throw toolError(
      "INVALID_TOOL_DEFINITION_TYPE",
      "Tool definition has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "tool.id",
  );

  validateToolName(
    value.name,
  );

  validateRequiredString(
    value.title,
    "tool.title",
  );

  validateRequiredString(
    value.description,
    "tool.description",
  );

  validateVersion(
    value.version,
  );

  validateCapabilities(
    value.capabilities,
  );

  validateToolSchema(
    value.inputSchema,
    "tool.inputSchema",
  );

  validateToolSchema(
    value.outputSchema,
    "tool.outputSchema",
  );

  validateCharacteristics(
    value.characteristics,
  );

  validateStringCollection(
    value.tags,
    "tool.tags",
  );

  validateStringCollection(
    value.unknowns,
    "tool.unknowns",
  );
}


/**
 * Non-throwing definition guard.
 */
export function isToolDefinition(
  value:
    unknown,
): value is ToolDefinition {
  try {
    assertToolDefinition(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate a concrete tool.
 */
export function assertTool(
  value:
    unknown,
): asserts value is Tool {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw toolError(
      "INVALID_TOOL",
      "Tool must be an ordinary object.",
    );
  }

  assertToolDefinition(
    value.definition,
  );

  if (
    typeof value.execute
    !== "function"
  ) {
    throw toolError(
      "INVALID_TOOL_EXECUTOR",
      "Tool executor must be a function.",
    );
  }
}


/**
 * Non-throwing tool guard.
 */
export function isTool(
  value:
    unknown,
): value is Tool {
  try {
    assertTool(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate an invocation artifact.
 */
export function assertToolInvocation(
  value:
    unknown,
): asserts value is ToolInvocation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw toolError(
      "INVALID_TOOL_INVOCATION",
      "Tool invocation must be an ordinary object.",
    );
  }

  if (
    value.type !== TOOL_INVOCATION_TYPE
  ) {
    throw toolError(
      "INVALID_TOOL_INVOCATION_TYPE",
      "Tool invocation has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "toolInvocation.id",
  );

  validateRequiredString(
    value.toolId,
    "toolInvocation.toolId",
  );

  validateToolName(
    value.toolName,
  );

  if (
    !isToolValue(
      value.input,
    )
  ) {
    throw toolError(
      "INVALID_TOOL_INPUT",
      "Tool invocation input must be portable.",
    );
  }

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.requestedAt,
    "toolInvocation.requestedAt",
  );
}


/**
 * Validate a canonical tool result.
 */
export function assertToolResult(
  value:
    unknown,
): asserts value is ToolResult {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw toolError(
      "INVALID_TOOL_RESULT",
      "Tool result must be an ordinary object.",
    );
  }

  if (
    value.type !== TOOL_RESULT_TYPE
  ) {
    throw toolError(
      "INVALID_TOOL_RESULT_TYPE",
      "Tool result has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.invocationId,
    "toolResult.invocationId",
  );

  validateRequiredString(
    value.toolId,
    "toolResult.toolId",
  );

  validateToolName(
    value.toolName,
  );

  if (
    !isToolResultStatus(
      value.status,
    )
  ) {
    throw toolError(
      "INVALID_TOOL_RESULT_STATUS",
      "Tool result has an unsupported status.",
    );
  }

  if (
    value.output !== undefined
    && !isToolValue(
      value.output,
    )
  ) {
    throw toolError(
      "INVALID_TOOL_OUTPUT",
      "Tool result output must be portable.",
    );
  }

  validateDiagnostics(
    value.diagnostics,
  );

  validateStringCollection(
    value.evidenceIds,
    "toolResult.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "toolResult.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "toolResult.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "toolResult.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.startedAt,
    "toolResult.startedAt",
  );

  validateTimestamp(
    value.completedAt,
    "toolResult.completedAt",
  );

  if (
    Date.parse(
      value.completedAt,
    ) < Date.parse(
      value.startedAt,
    )
  ) {
    throw toolError(
      "INVALID_TOOL_RESULT_TIME",
      "Tool result completedAt cannot precede startedAt.",
    );
  }

  if (
    value.status === "success"
    && value.output === undefined
  ) {
    throw toolError(
      "SUCCESSFUL_TOOL_WITHOUT_OUTPUT",
      "Successful tool result requires output.",
    );
  }

  if (
    value.status !== "success"
    && value.output !== undefined
  ) {
    throw toolError(
      "UNSUCCESSFUL_TOOL_WITH_OUTPUT",
      "Only successful tool results may contain output.",
    );
  }

  if (
    (
      value.status === "failed"
      || value.status === "rejected"
    )
    && value.diagnostics.length === 0
  ) {
    throw toolError(
      "UNSUCCESSFUL_TOOL_WITHOUT_DIAGNOSTIC",
      "Failed or rejected tool result requires diagnostics.",
    );
  }
}


/**
 * Non-throwing result guard.
 */
export function isToolResult(
  value:
    unknown,
): value is ToolResult {
  try {
    assertToolResult(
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
export function isToolCapability(
  value:
    unknown,
): value is ToolCapability {
  return includesString(
    TOOL_CAPABILITIES,
    value,
  );
}


export function isToolSideEffectKind(
  value:
    unknown,
): value is ToolSideEffectKind {
  return includesString(
    TOOL_SIDE_EFFECT_KINDS,
    value,
  );
}


export function isToolResultStatus(
  value:
    unknown,
): value is ToolResultStatus {
  return includesString(
    TOOL_RESULT_STATUSES,
    value,
  );
}


export function isToolDiagnosticSeverity(
  value:
    unknown,
): value is ToolDiagnosticSeverity {
  return includesString(
    TOOL_DIAGNOSTIC_SEVERITIES,
    value,
  );
}


/**
 * Return whether the tool declares any potentially mutating effect.
 */
export function toolMayMutate(
  value:
    ToolDefinition,
): boolean {
  assertToolDefinition(
    value,
  );

  return value.characteristics
    .sideEffects
    .some(
      sideEffect =>
        sideEffect.mutating,
    );
}


/**
 * Return whether the tool declares one capability.
 */
export function toolHasCapability(
  value:
    ToolDefinition,

  capability:
    ToolCapability,
): boolean {
  assertToolDefinition(
    value,
  );

  if (
    !isToolCapability(
      capability,
    )
  ) {
    throw toolError(
      "INVALID_TOOL_CAPABILITY",
      "Tool capability is unsupported.",
    );
  }

  return value.capabilities
    .includes(
      capability,
    );
}


/**
 * Shared empty service container.
 */
const EMPTY_TOOL_SERVICES:
  ToolServices =
  Object.freeze({
    get:
      () =>
        undefined,
  });


/**
 * Finalize one canonical result.
 */
function finalizeToolResult(
  input:
    {
      readonly invocationId:
        ToolInvocationId;

      readonly tool:
        ToolDefinition;

      readonly status:
        ToolResultStatus;

      readonly output?:
        ToolValue;

      readonly diagnostics:
        readonly ToolDiagnostic[];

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

      readonly runtime:
        ToolRuntime;
    },
): ToolResult {
  const completedAt =
    input.runtime.now();

  validateTimestamp(
    completedAt,
    "toolResult.completedAt",
  );

  const result:
    ToolResult = {
      type:
        TOOL_RESULT_TYPE,

      invocationId:
        input.invocationId,

      toolId:
        input.tool.id,

      toolName:
        input.tool.name,

      status:
        input.status,

      ...(input.output !== undefined
        ? {
            output:
              input.output,
          }
        : {}),

      diagnostics:
        deepFreeze([
          ...input.diagnostics,
        ]),

      evidenceIds:
        uniqueStrings(
          input.evidenceIds,
        ),

      assumptionIds:
        uniqueStrings(
          input.assumptionIds,
        ),

      unknowns:
        uniqueStrings(
          input.unknowns,
        ),

      conflicts:
        uniqueStrings(
          input.conflicts,
        ),

      attribution:
        input.attribution,

      startedAt:
        input.startedAt,

      completedAt,
    };

  assertToolResult(
    result,
  );

  return deepFreeze(
    result,
  );
}


/**
 * Definition validation.
 */
function validateCapabilities(
  value:
    unknown,
): asserts value is readonly ToolCapability[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw toolError(
      "INVALID_TOOL_CAPABILITIES",
      "Tool requires at least one capability.",
    );
  }

  for (
    const capability
    of value
  ) {
    if (
      !isToolCapability(
        capability,
      )
    ) {
      throw toolError(
        "INVALID_TOOL_CAPABILITY",
        "Tool contains an unsupported capability.",
      );
    }
  }

  assertUniqueStrings(
    value as readonly string[],
    "tool.capabilities",
  );
}


function validateCharacteristics(
  value:
    unknown,
): asserts value is ToolCharacteristics {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw toolError(
      "INVALID_TOOL_CHARACTERISTICS",
      "Tool characteristics must be an ordinary object.",
    );
  }

  for (
    const [
      path,
      flag,
    ]
    of [
      [
        "tool.characteristics.deterministic",
        value.deterministic,
      ],
      [
        "tool.characteristics.idempotent",
        value.idempotent,
      ],
      [
        "tool.characteristics.retryable",
        value.retryable,
      ],
      [
        "tool.characteristics.streaming",
        value.streaming,
      ],
    ] as const
  ) {
    if (
      typeof flag !== "boolean"
    ) {
      throw toolError(
        "INVALID_TOOL_CHARACTERISTICS",
        `${path} must be boolean.`,
      );
    }
  }

  validateSideEffects(
    value.sideEffects,
  );
}


function validateSideEffects(
  value:
    unknown,
): asserts value is readonly ToolSideEffect[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw toolError(
      "INVALID_TOOL_SIDE_EFFECTS",
      "Tool requires at least one side-effect declaration.",
    );
  }

  const identities:
    string[] =
    [];

  for (
    const sideEffect
    of value
  ) {
    if (
      !isOrdinaryRecord(
        sideEffect,
      )
      || !isToolSideEffectKind(
        sideEffect.kind,
      )
    ) {
      throw toolError(
        "INVALID_TOOL_SIDE_EFFECT",
        "Tool side effect is invalid.",
      );
    }

    validateCustomVocabulary(
      sideEffect.kind,
      sideEffect.customKind,
      "toolSideEffect.customKind",
    );

    validateRequiredString(
      sideEffect.description,
      "toolSideEffect.description",
    );

    if (
      typeof sideEffect.mutating
      !== "boolean"
    ) {
      throw toolError(
        "INVALID_TOOL_SIDE_EFFECT",
        "Tool side-effect mutating declaration must be boolean.",
      );
    }

    validateStringCollection(
      sideEffect.unknowns,
      "toolSideEffect.unknowns",
    );

    if (
      sideEffect.kind === "unknown"
      && sideEffect.unknowns.length === 0
    ) {
      throw toolError(
        "UNKNOWN_TOOL_SIDE_EFFECT_WITHOUT_UNKNOWN",
        "Unknown side effect requires an explicit unknown.",
      );
    }

    identities.push(
      sideEffect.kind === "custom"
        ? `custom:${sideEffect.customKind}`
        : sideEffect.kind,
    );
  }

  assertUniqueStrings(
    identities,
    "tool.characteristics.sideEffects",
  );

  const none =
    value.find(
      sideEffect =>
        sideEffect.kind === "none",
    );

  if (
    none !== undefined
    && (
      value.length !== 1
      || none.mutating
    )
  ) {
    throw toolError(
      "INVALID_TOOL_SIDE_EFFECTS",
      "The none side-effect declaration must be the only side effect and cannot be mutating.",
    );
  }
}


/**
 * Schema validation.
 *
 * This validates portability and shape only. It does not attempt to
 * implement JSON Schema itself.
 */
function validateToolSchema(
  value:
    unknown,

  path:
    string,
): asserts value is ToolSchema {
  if (
    !isOrdinaryRecord(
      value,
    )
    || !isToolValue(
      value,
    )
  ) {
    throw toolError(
      "INVALID_TOOL_SCHEMA",
      `${path} must be a portable schema object.`,
      path,
    );
  }
}


function validateSchemaValidationResult(
  value:
    unknown,
): asserts value is ToolSchemaValidationResult {
  if (
    !isOrdinaryRecord(
      value,
    )
    || typeof value.valid !== "boolean"
  ) {
    throw toolError(
      "INVALID_TOOL_SCHEMA_VALIDATION_RESULT",
      "Tool schema validator returned an invalid result.",
    );
  }

  validateDiagnostics(
    value.diagnostics,
  );

  if (
    !value.valid
    && value.diagnostics.length === 0
  ) {
    throw toolError(
      "INVALID_TOOL_SCHEMA_VALIDATION_RESULT",
      "Invalid schema-validation result requires diagnostics.",
    );
  }
}


/**
 * Diagnostic validation.
 */
function validateDiagnostics(
  value:
    unknown,
): asserts value is readonly ToolDiagnostic[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw toolError(
      "INVALID_TOOL_DIAGNOSTICS",
      "Tool diagnostics must be an array.",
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
      throw toolError(
        "INVALID_TOOL_DIAGNOSTIC",
        "Tool diagnostic must be an ordinary object.",
      );
    }

    validateRequiredString(
      diagnostic.code,
      "toolDiagnostic.code",
    );

    if (
      !isToolDiagnosticSeverity(
        diagnostic.severity,
      )
    ) {
      throw toolError(
        "INVALID_TOOL_DIAGNOSTIC",
        "Tool diagnostic has unsupported severity.",
      );
    }

    validateRequiredString(
      diagnostic.message,
      "toolDiagnostic.message",
    );

    if (
      diagnostic.path !== undefined
    ) {
      validateRequiredString(
        diagnostic.path,
        "toolDiagnostic.path",
      );
    }
  }
}


/**
 * Invocation-option validation.
 */
function validateInvokeOptions(
  value:
    unknown,
): asserts value is InvokeToolOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw toolError(
      "INVALID_TOOL_INVOCATION_OPTIONS",
      "Tool invocation options must be an ordinary object.",
    );
  }

  validateAttribution(
    value.attribution,
  );

  if (
    value.validator !== undefined
    && (
      !isOrdinaryRecord(
        value.validator,
      )
      || typeof value.validator.validate
        !== "function"
    )
  ) {
    throw toolError(
      "INVALID_TOOL_SCHEMA_VALIDATOR",
      "Tool schema validator is invalid.",
    );
  }

  if (
    value.services !== undefined
    && (
      !isOrdinaryRecord(
        value.services,
      )
      || typeof value.services.get
        !== "function"
    )
  ) {
    throw toolError(
      "INVALID_TOOL_SERVICES",
      "Tool services container is invalid.",
    );
  }

  if (
    value.runtime !== undefined
  ) {
    validateRuntimeInput(
      value.runtime,
    );
  }
}


/**
 * Error vocabulary.
 */
export type ToolErrorCode =
  | "INVALID_TOOL"
  | "INVALID_TOOL_DEFINITION"
  | "INVALID_TOOL_DEFINITION_TYPE"
  | "INVALID_TOOL_NAME"
  | "INVALID_TOOL_VERSION"
  | "INVALID_TOOL_CAPABILITIES"
  | "INVALID_TOOL_CAPABILITY"
  | "INVALID_TOOL_CHARACTERISTICS"
  | "INVALID_TOOL_SIDE_EFFECTS"
  | "INVALID_TOOL_SIDE_EFFECT"
  | "UNKNOWN_TOOL_SIDE_EFFECT_WITHOUT_UNKNOWN"
  | "INVALID_TOOL_SCHEMA"
  | "INVALID_TOOL_SCHEMA_VALIDATOR"
  | "INVALID_TOOL_SCHEMA_VALIDATION_RESULT"
  | "INVALID_TOOL_EXECUTOR"
  | "INVALID_TOOL_INVOCATION"
  | "INVALID_TOOL_INVOCATION_TYPE"
  | "INVALID_TOOL_INVOCATION_OPTIONS"
  | "INVALID_TOOL_INPUT"
  | "INVALID_TOOL_OUTPUT"
  | "INVALID_TOOL_RESULT"
  | "INVALID_TOOL_RESULT_TYPE"
  | "INVALID_TOOL_RESULT_STATUS"
  | "INVALID_TOOL_RESULT_TIME"
  | "SUCCESSFUL_TOOL_WITHOUT_OUTPUT"
  | "UNSUCCESSFUL_TOOL_WITH_OUTPUT"
  | "UNSUCCESSFUL_TOOL_WITHOUT_DIAGNOSTIC"
  | "INVALID_TOOL_DIAGNOSTICS"
  | "INVALID_TOOL_DIAGNOSTIC"
  | "INVALID_TOOL_SERVICES"
  | "INVALID_TOOL_ATTRIBUTION"
  | "INVALID_TOOL_RUNTIME"
  | "INVALID_TOOL_TIMESTAMP"
  | "INVALID_TOOL_FIELD"
  | "DUPLICATE_TOOL_VALUE";


export interface ToolErrorOptions {
  readonly code:
    ToolErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical tool structural/runtime failure.
 */
export class ToolError
  extends Error {

  readonly code:
    ToolErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      ToolErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "ToolError";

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


function toolError(
  code:
    ToolErrorCode,

  message:
    string,

  path?:
    string,
): ToolError {
  return new ToolError({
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
  ToolRuntime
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
    throw toolError(
      "INVALID_TOOL_RUNTIME",
      "Tool runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      ToolRuntime
    >
    | undefined,
): ToolRuntime {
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
    ToolRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "tool.runtime.createId",
  );

  return id;
}


/**
 * Attribution.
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
    throw toolError(
      "INVALID_TOOL_ATTRIBUTION",
      "Tool attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "toolAttribution.observerContextId",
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
        "toolAttribution",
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
 * Portable values.
 */
export function isToolValue(
  value:
    unknown,
): value is ToolValue {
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
      isToolValue,
    );
  }

  return (
    isOrdinaryRecord(
      value,
    )
    && Object.values(
      value,
    ).every(
      isToolValue,
    )
  );
}


function cloneToolValue(
  value:
    ToolValue,
): ToolValue {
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
        cloneToolValue,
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
          cloneToolValue(
            item,
          ),
        ],
      ),
    ),
  );
}


function cloneToolSchema(
  value:
    ToolSchema,
): ToolSchema {
  return cloneToolValue(
    value,
  ) as ToolSchema;
}


/**
 * Ordinary validation helpers.
 */
function validateCustomVocabulary(
  value:
    string,

  customValue:
    unknown,

  path:
    string,
): void {
  if (
    customValue !== undefined
  ) {
    validateStructuralName(
      customValue,
      path,
    );
  }

  if (
    value === "custom"
    && customValue === undefined
  ) {
    throw toolError(
      "INVALID_TOOL_FIELD",
      `${path} is required for custom vocabulary.`,
      path,
    );
  }

  if (
    value !== "custom"
    && customValue !== undefined
  ) {
    throw toolError(
      "INVALID_TOOL_FIELD",
      `${path} is permitted only for custom vocabulary.`,
      path,
    );
  }
}


function validateToolName(
  value:
    unknown,
): asserts value is string {
  validateRequiredString(
    value,
    "tool.name",
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw toolError(
      "INVALID_TOOL_NAME",
      "Tool name contains unsupported characters.",
      "tool.name",
    );
  }
}


function validateVersion(
  value:
    unknown,
): asserts value is string {
  validateRequiredString(
    value,
    "tool.version",
  );

  if (
    !/^[0-9]+(?:\.[0-9]+){0,2}(?:[-+][A-Za-z0-9.-]+)?$/.test(
      value,
    )
  ) {
    throw toolError(
      "INVALID_TOOL_VERSION",
      "Tool version must use a numeric version form.",
      "tool.version",
    );
  }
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
    throw toolError(
      "INVALID_TOOL_FIELD",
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
    throw toolError(
      "INVALID_TOOL_FIELD",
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
    throw toolError(
      "INVALID_TOOL_FIELD",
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
    throw toolError(
      "INVALID_TOOL_TIMESTAMP",
      `${path} is not a valid timestamp.`,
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
      throw toolError(
        "DUPLICATE_TOOL_VALUE",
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


function diagnosticFromError(
  error:
    unknown,
): ToolDiagnostic {
  if (
    error instanceof Error
  ) {
    return Object.freeze({
      code:
        normalizeDiagnosticCode(
          error.name,
        ),

      severity:
        "error",

      message:
        error.message.trim().length > 0
          ? error.message
          : "Tool execution failed.",
    });
  }

  return Object.freeze({
    code:
      "tool-execution-failed",

    severity:
      "error",

    message:
      typeof error === "string"
      && error.trim().length > 0
        ? error
        : "Tool execution failed with a non-Error value.",
  });
}


function normalizeDiagnosticCode(
  value:
    string,
): string {
  const normalized =
    value
      .trim()
      .replace(
        /([a-z0-9])([A-Z])/g,
        "$1-$2",
      )
      .replace(
        /[^A-Za-z0-9]+/g,
        "-",
      )
      .replace(
        /^-+|-+$/g,
        "",
      )
      .toLowerCase();

  return normalized.length > 0
    ? normalized
    : "tool-error";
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
