/**
 * NIMMS / MCP
 * Canonical tool-to-MCP mapping boundary.
 *
 * The tool mapper translates between canonical tool-system artifacts and
 * MCP-compatible portable structures.
 *
 * It preserves:
 *
 *   - tool identity and callable name;
 *   - input and output schemas;
 *   - declared tool characteristics;
 *   - declared side-effect hints;
 *   - request-result status;
 *   - structured execution output;
 *   - diagnostics, evidence, assumptions, unknowns, and conflicts;
 *   - portable immutable values.
 *
 * It does NOT:
 *
 *   - register tools;
 *   - resolve tools;
 *   - authorize execution;
 *   - request confirmation;
 *   - execute tools;
 *   - verify side-effect declarations;
 *   - treat annotations as security controls;
 *   - treat successful output as truth;
 *   - reinterpret domain semantics;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   MCP descriptor          != executable tool
 *   annotation              != authorization policy
 *   read-only hint          != mutation impossible
 *   destructive hint        != destruction confirmed
 *   idempotent hint         != idempotency proven
 *   open-world hint         != network activity confirmed
 *   MCP success             != output true
 *   structured content      != canonical authority
 */

import type {
  ToolRegistration,
} from "../tools/registry";

import {
  assertToolRegistration,
} from "../tools/registry";

import type {
  ToolRequestResult,
  ToolRequestResultDiagnostic,
} from "../tools/result";

import {
  assertToolRequestResult,
} from "../tools/result";

import type {
  ToolDefinition,
  ToolDiagnostic,
  ToolSideEffect,
  ToolValue,
} from "../tools/tool";

import {
  assertToolDefinition,
  isToolValue,
  toolMayMutate,
} from "../tools/tool";

import type {
  McpCallToolResult,
  McpTextContent,
  McpToolDescriptor,
} from "./server";


/**
 * Structural discriminator for portable mapped result summaries.
 */
export const MCP_MAPPED_TOOL_RESULT_TYPE =
  "nimms-mcp-tool-result" as const;


/**
 * MCP annotation object.
 *
 * These fields describe declared behavior only. MCP clients must not
 * interpret them as independently verified safety guarantees.
 */
export interface McpToolAnnotations {
  readonly title?:
    string;

  readonly readOnlyHint?:
    boolean;

  readonly destructiveHint?:
    boolean;

  readonly idempotentHint?:
    boolean;

  readonly openWorldHint?:
    boolean;
}


/**
 * Tool-descriptor mapping options.
 */
export interface MapToolDefinitionOptions {
  /**
   * Whether the canonical output schema should be exposed.
   */
  readonly includeOutputSchema?:
    boolean;

  /**
   * Whether declared tool characteristics should be mapped to MCP
   * annotations.
   */
  readonly includeAnnotations?:
    boolean;
}


/**
 * Portable successful or unsuccessful request-result summary.
 *
 * This deliberately omits executable functions and preserves the
 * request-level distinction from the lower-level ToolResult.
 */
export interface McpMappedToolResult {
  readonly type:
    typeof MCP_MAPPED_TOOL_RESULT_TYPE;

  readonly requestId:
    string;

  readonly resultId:
    string;

  readonly status:
    ToolRequestResult["status"];

  readonly stage:
    ToolRequestResult["stage"];

  readonly resolvedTool?:
    {
      readonly id:
        string;

      readonly name:
        string;

      readonly version:
        string;

      readonly registryRevision?:
        number;
    };

  readonly invocationId?:
    string;

  readonly output?:
    ToolValue;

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

  readonly startedAt:
    string;

  readonly completedAt:
    string;
}


/**
 * Map one registered canonical tool to an MCP descriptor.
 */
export function mapToolRegistrationToMcp(
  registration:
    ToolRegistration,

  options:
    MapToolDefinitionOptions = {},
): McpToolDescriptor {
  assertToolRegistration(
    registration,
  );

  return mapToolDefinitionToMcp(
    registration.definition,
    options,
  );
}


/**
 * Map one canonical tool definition to an MCP descriptor.
 *
 * This operation maps declarations only. It does not expose or invoke
 * the tool's executable function.
 */
export function mapToolDefinitionToMcp(
  definition:
    ToolDefinition,

  options:
    MapToolDefinitionOptions = {},
): McpToolDescriptor {
  assertToolDefinition(
    definition,
  );

  validateMapOptions(
    options,
  );

  const includeOutputSchema =
    options.includeOutputSchema
    ?? true;

  const includeAnnotations =
    options.includeAnnotations
    ?? true;

  const descriptor:
    McpToolDescriptor = {
    name:
      definition.name,

    title:
      definition.title,

    description:
      definition.description,

    inputSchema:
      clonePortableObject(
        definition.inputSchema,
      ),

    ...(includeOutputSchema
      ? {
          outputSchema:
            clonePortableObject(
              definition.outputSchema,
            ),
        }
      : {}),

    ...(includeAnnotations
      ? {
          annotations:
            mapToolDefinitionAnnotations(
              definition,
            ),
        }
      : {}),
  };

  assertMcpToolDescriptor(
    descriptor,
  );

  return deepFreeze(
    descriptor,
  );
}


/**
 * Map multiple registrations while preserving input order.
 *
 * Registry ordering decisions remain the registry's responsibility.
 */
export function mapToolRegistrationsToMcp(
  registrations:
    readonly ToolRegistration[],

  options:
    MapToolDefinitionOptions = {},
): readonly McpToolDescriptor[] {
  if (
    !Array.isArray(
      registrations,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_TOOL_REGISTRATIONS",
      "MCP tool registrations must be an array.",
    );
  }

  validateMapOptions(
    options,
  );

  const names =
    new Set<string>();

  const mapped =
    registrations.map(
      registration => {
        assertToolRegistration(
          registration,
        );

        if (
          names.has(
            registration.toolName,
          )
        ) {
          throw mapperError(
            "DUPLICATE_MCP_TOOL_NAME",
            `MCP tool name ${registration.toolName} is duplicated.`,
          );
        }

        names.add(
          registration.toolName,
        );

        return mapToolRegistrationToMcp(
          registration,
          options,
        );
      },
    );

  return Object.freeze(
    mapped,
  );
}


/**
 * Derive MCP annotations from canonical declarations.
 *
 * Side-effect declarations are deliberately mapped conservatively:
 *
 *   - any mutating declaration makes readOnlyHint false;
 *   - delete capability or destructive effect makes destructiveHint true;
 *   - network-like effects make openWorldHint true;
 *   - unknown effects also make openWorldHint true.
 */
export function mapToolDefinitionAnnotations(
  definition:
    ToolDefinition,
): McpToolAnnotations {
  assertToolDefinition(
    definition,
  );

  const sideEffects =
    definition.characteristics
      .sideEffects;

  const mutating =
    toolMayMutate(
      definition,
    );

  const destructive =
    definition.capabilities.includes(
      "delete",
    )
    || sideEffects.some(
      isDestructiveSideEffect,
    );

  const openWorld =
    definition.capabilities.includes(
      "external",
    )
    || definition.capabilities.includes(
      "communicate",
    )
    || sideEffects.some(
      isOpenWorldSideEffect,
    );

  return Object.freeze({
    title:
      definition.title,

    readOnlyHint:
      !mutating,

    destructiveHint:
      destructive,

    idempotentHint:
      definition.characteristics
        .idempotent,

    openWorldHint:
      openWorld,
  });
}


/**
 * Map a request-level tool result to an MCP call result.
 *
 * Successful execution output is exposed as structuredContent when it is
 * available. The complete request-level summary remains available in the
 * text content for clients that consume only content blocks.
 *
 * Non-success request outcomes are returned with isError: true. This is
 * an MCP tool-result failure, not a JSON-RPC transport failure.
 */
export function mapToolRequestResultToMcp(
  result:
    ToolRequestResult,
): McpCallToolResult {
  assertToolRequestResult(
    result,
  );

  const mapped =
    mapToolRequestResultSummary(
      result,
    );

validatePortableObject(
  mapped,
  "mcp.mappedToolResult",
);

const text =
  serializePortableValue(
    mapped,
  );

  const content:
    readonly McpTextContent[] =
    Object.freeze([
      Object.freeze({
        type:
          "text",

        text,
      }),
    ]);

  const structuredContent =
    result.status === "success"
    && result.executionResult
      ?.output !== undefined
      ? clonePortableValue(
          result.executionResult.output,
        )
      : mapped as unknown as ToolValue;

  const mappedResult:
    McpCallToolResult = {
    content,

    structuredContent,

    ...(result.status !== "success"
      ? {
          isError:
            true,
        }
      : {}),
  };

  assertMcpCallToolResult(
    mappedResult,
  );

  return deepFreeze(
    mappedResult,
  );
}


/**
 * Create a portable request-result summary.
 */
export function mapToolRequestResultSummary(
  result:
    ToolRequestResult,
): McpMappedToolResult {
  assertToolRequestResult(
    result,
  );

  const output =
    result.executionResult
      ?.output;

  const mapped:
    McpMappedToolResult = {
    type:
      MCP_MAPPED_TOOL_RESULT_TYPE,

    requestId:
      result.requestId,

    resultId:
      result.id,

    status:
      result.status,

    stage:
      result.stage,

    ...(result.resolvedTool
      !== undefined
      ? {
          resolvedTool:
            deepFreeze({
              ...result.resolvedTool,
            }),
        }
      : {}),

    ...(result.invocationId
      !== undefined
      ? {
          invocationId:
            result.invocationId,
        }
      : {}),

    ...(output !== undefined
      ? {
          output:
            clonePortableValue(
              output,
            ),
        }
      : {}),

    diagnostics:
      deepFreeze(
        result.diagnostics.map(
          diagnostic => ({
            ...diagnostic,
          }),
        ),
      ),

    evidenceIds:
      frozenStrings(
        result.evidenceIds,
      ),

    assumptionIds:
      frozenStrings(
        result.assumptionIds,
      ),

    unknowns:
      frozenStrings(
        result.unknowns,
      ),

    conflicts:
      frozenStrings(
        result.conflicts,
      ),

    startedAt:
      result.startedAt,

    completedAt:
      result.completedAt,
  };

  assertMcpMappedToolResult(
    mapped,
  );

  return deepFreeze(
    mapped,
  );
}


/**
 * Map lower-level execution diagnostics into request-result diagnostics.
 */
export function mapToolDiagnosticsToMcp(
  diagnostics:
    readonly ToolDiagnostic[],
): readonly ToolRequestResultDiagnostic[] {
  if (
    !Array.isArray(
      diagnostics,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_TOOL_DIAGNOSTICS",
      "MCP tool diagnostics must be an array.",
    );
  }

  return deepFreeze(
    diagnostics.map(
      diagnostic => {
        validateDiagnostic(
          diagnostic,
        );

        return {
          code:
            diagnostic.code,

          severity:
            diagnostic.severity,

          message:
            diagnostic.message,

          ...(diagnostic.path
            !== undefined
            ? {
                path:
                  diagnostic.path,
              }
            : {}),
        };
      },
    ),
  );
}


/**
 * Validate one MCP tool descriptor.
 */
export function assertMcpToolDescriptor(
  value:
    unknown,
): asserts value is McpToolDescriptor {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_TOOL_DESCRIPTOR",
      "MCP tool descriptor must be an ordinary object.",
    );
  }

  validateToolName(
    value.name,
  );

  if (
    value.title !== undefined
  ) {
    validateRequiredString(
      value.title,
      "mcpTool.title",
    );
  }

  validateRequiredString(
    value.description,
    "mcpTool.description",
  );

  validatePortableObject(
    value.inputSchema,
    "mcpTool.inputSchema",
  );

  if (
    value.outputSchema !== undefined
  ) {
    validatePortableObject(
      value.outputSchema,
      "mcpTool.outputSchema",
    );
  }

  if (
    value.annotations !== undefined
  ) {
    validateAnnotations(
      value.annotations,
    );
  }
}


/**
 * Non-throwing descriptor guard.
 */
export function isMcpToolDescriptor(
  value:
    unknown,
): value is McpToolDescriptor {
  try {
    assertMcpToolDescriptor(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate one MCP call result.
 */
export function assertMcpCallToolResult(
  value:
    unknown,
): asserts value is McpCallToolResult {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_CALL_TOOL_RESULT",
      "MCP call-tool result must be an ordinary object.",
    );
  }

  if (
    !Array.isArray(
      value.content,
    )
    || value.content.length === 0
  ) {
    throw mapperError(
      "INVALID_MCP_TOOL_CONTENT",
      "MCP call-tool result requires at least one content block.",
    );
  }

  for (
    const content
    of value.content
  ) {
    if (
      !isOrdinaryRecord(
        content,
      )
      || content.type !== "text"
    ) {
      throw mapperError(
        "INVALID_MCP_TOOL_CONTENT",
        "MCP tool content must be a text content block.",
      );
    }

    validateRequiredString(
      content.text,
      "mcpToolContent.text",
    );
  }

  if (
    value.structuredContent !== undefined
    && !isToolValue(
      value.structuredContent,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_STRUCTURED_CONTENT",
      "MCP structured content must be portable.",
    );
  }

  if (
    value.isError !== undefined
    && typeof value.isError !== "boolean"
  ) {
    throw mapperError(
      "INVALID_MCP_CALL_TOOL_RESULT",
      "MCP call-tool isError must be boolean.",
    );
  }
}


/**
 * Validate one portable mapped summary.
 */
export function assertMcpMappedToolResult(
  value:
    unknown,
): asserts value is McpMappedToolResult {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_MAPPED_TOOL_RESULT",
      "Mapped MCP tool result must be an ordinary object.",
    );
  }

  if (
    value.type
    !== MCP_MAPPED_TOOL_RESULT_TYPE
  ) {
    throw mapperError(
      "INVALID_MCP_MAPPED_TOOL_RESULT_TYPE",
      "Mapped MCP tool result has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.requestId,
    "mcpMappedResult.requestId",
  );

  validateRequiredString(
    value.resultId,
    "mcpMappedResult.resultId",
  );

  validateRequiredString(
    value.status,
    "mcpMappedResult.status",
  );

  validateRequiredString(
    value.stage,
    "mcpMappedResult.stage",
  );

  if (
    value.resolvedTool !== undefined
  ) {
    if (
      !isOrdinaryRecord(
        value.resolvedTool,
      )
    ) {
      throw mapperError(
        "INVALID_MCP_MAPPED_TOOL_RESULT",
        "Mapped resolved-tool reference must be an ordinary object.",
      );
    }

    validateRequiredString(
      value.resolvedTool.id,
      "mcpMappedResult.resolvedTool.id",
    );

    validateToolName(
      value.resolvedTool.name,
    );

    validateRequiredString(
      value.resolvedTool.version,
      "mcpMappedResult.resolvedTool.version",
    );

    if (
      value.resolvedTool.registryRevision
      !== undefined
    ) {
      validateNonNegativeInteger(
        value.resolvedTool.registryRevision,
        "mcpMappedResult.resolvedTool.registryRevision",
      );
    }
  }

  if (
    value.invocationId !== undefined
  ) {
    validateRequiredString(
      value.invocationId,
      "mcpMappedResult.invocationId",
    );
  }

  if (
    value.output !== undefined
    && !isToolValue(
      value.output,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_STRUCTURED_CONTENT",
      "Mapped MCP output must be portable.",
    );
  }

  validateRequestDiagnostics(
    value.diagnostics,
  );

  validateStringCollection(
    value.evidenceIds,
    "mcpMappedResult.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "mcpMappedResult.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "mcpMappedResult.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "mcpMappedResult.conflicts",
  );

  validateTimestamp(
    value.startedAt,
    "mcpMappedResult.startedAt",
  );

  validateTimestamp(
    value.completedAt,
    "mcpMappedResult.completedAt",
  );

  if (
    Date.parse(
      value.completedAt,
    ) < Date.parse(
      value.startedAt,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_TOOL_RESULT_TIME",
      "Mapped MCP result completedAt cannot precede startedAt.",
    );
  }
}


/**
 * Side-effect classification.
 */
function isDestructiveSideEffect(
  sideEffect:
    ToolSideEffect,
): boolean {
  return (
    sideEffect.kind === "filesystem"
    && sideEffect.mutating
  )
  || (
    sideEffect.kind === "persistence"
    && sideEffect.mutating
  )
  || (
    sideEffect.kind === "custom"
    && sideEffect.mutating
    && (
      sideEffect.customKind
        ?.toLowerCase()
        .includes(
          "delete",
        )
      ?? false
    )
  );
}


function isOpenWorldSideEffect(
  sideEffect:
    ToolSideEffect,
): boolean {
  return (
    sideEffect.kind === "network"
    || sideEffect.kind
      === "external-service"
    || sideEffect.kind
      === "communication"
    || sideEffect.kind
      === "unknown"
  );
}


/**
 * Mapping-option validation.
 */
function validateMapOptions(
  value:
    unknown,
): asserts value is MapToolDefinitionOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_TOOL_MAPPER_OPTIONS",
      "MCP tool-mapper options must be an ordinary object.",
    );
  }

  for (
    const [
      path,
      item,
    ]
    of [
      [
        "toolMapper.includeOutputSchema",
        value.includeOutputSchema,
      ],
      [
        "toolMapper.includeAnnotations",
        value.includeAnnotations,
      ],
    ] as const
  ) {
    if (
      item !== undefined
      && typeof item !== "boolean"
    ) {
      throw mapperError(
        "INVALID_MCP_TOOL_MAPPER_OPTIONS",
        `${path} must be boolean.`,
      );
    }
  }
}


/**
 * Annotation validation.
 */
function validateAnnotations(
  value:
    unknown,
): asserts value is McpToolAnnotations {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_TOOL_ANNOTATIONS",
      "MCP tool annotations must be an ordinary object.",
    );
  }

  if (
    value.title !== undefined
  ) {
    validateRequiredString(
      value.title,
      "mcpTool.annotations.title",
    );
  }

  for (
    const [
      path,
      item,
    ]
    of [
      [
        "mcpTool.annotations.readOnlyHint",
        value.readOnlyHint,
      ],
      [
        "mcpTool.annotations.destructiveHint",
        value.destructiveHint,
      ],
      [
        "mcpTool.annotations.idempotentHint",
        value.idempotentHint,
      ],
      [
        "mcpTool.annotations.openWorldHint",
        value.openWorldHint,
      ],
    ] as const
  ) {
    if (
      item !== undefined
      && typeof item !== "boolean"
    ) {
      throw mapperError(
        "INVALID_MCP_TOOL_ANNOTATIONS",
        `${path} must be boolean.`,
      );
    }
  }
}


/**
 * Diagnostic validation.
 */
function validateDiagnostic(
  value:
    unknown,
): asserts value is ToolDiagnostic {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_TOOL_DIAGNOSTIC",
      "Tool diagnostic must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.code,
    "toolDiagnostic.code",
  );

  if (
    value.severity !== "information"
    && value.severity !== "warning"
    && value.severity !== "error"
  ) {
    throw mapperError(
      "INVALID_MCP_TOOL_DIAGNOSTIC",
      "Tool diagnostic has an unsupported severity.",
    );
  }

  validateRequiredString(
    value.message,
    "toolDiagnostic.message",
  );

  if (
    value.path !== undefined
  ) {
    validateRequiredString(
      value.path,
      "toolDiagnostic.path",
    );
  }
}


function validateRequestDiagnostics(
  value:
    unknown,
): asserts value is readonly ToolRequestResultDiagnostic[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_TOOL_DIAGNOSTICS",
      "Mapped MCP diagnostics must be an array.",
    );
  }

  for (
    const diagnostic
    of value
  ) {
    validateDiagnostic(
      diagnostic,
    );
  }
}


/**
 * Error vocabulary.
 */
export type McpToolMapperErrorCode =
  | "INVALID_MCP_TOOL_MAPPER_OPTIONS"
  | "INVALID_MCP_TOOL_REGISTRATIONS"
  | "INVALID_MCP_TOOL_DESCRIPTOR"
  | "INVALID_MCP_TOOL_ANNOTATIONS"
  | "INVALID_MCP_CALL_TOOL_RESULT"
  | "INVALID_MCP_TOOL_CONTENT"
  | "INVALID_MCP_STRUCTURED_CONTENT"
  | "INVALID_MCP_MAPPED_TOOL_RESULT"
  | "INVALID_MCP_MAPPED_TOOL_RESULT_TYPE"
  | "INVALID_MCP_TOOL_DIAGNOSTICS"
  | "INVALID_MCP_TOOL_DIAGNOSTIC"
  | "INVALID_MCP_TOOL_RESULT_TIME"
  | "INVALID_MCP_TOOL_NAME"
  | "INVALID_MCP_TOOL_SCHEMA"
  | "INVALID_MCP_TOOL_FIELD"
  | "INVALID_MCP_TOOL_TIMESTAMP"
  | "INVALID_MCP_TOOL_NUMBER"
  | "DUPLICATE_MCP_TOOL_NAME"
  | "DUPLICATE_MCP_TOOL_VALUE"
  | "MCP_TOOL_RESULT_SERIALIZATION_FAILED";


export interface McpToolMapperErrorOptions {
  readonly code:
    McpToolMapperErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical mapping failure.
 */
export class McpToolMapperError
  extends Error {

  readonly code:
    McpToolMapperErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      McpToolMapperErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "McpToolMapperError";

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


function mapperError(
  code:
    McpToolMapperErrorCode,

  message:
    string,

  path?:
    string,
): McpToolMapperError {
  return new McpToolMapperError({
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
 * Serialization.
 */
function serializePortableValue(
  value:
    ToolValue,
): string {
  try {
    return JSON.stringify(
      value,
    );
  } catch (
    cause:
      unknown
  ) {
    throw new McpToolMapperError({
      code:
        "MCP_TOOL_RESULT_SERIALIZATION_FAILED",

      message:
        "Mapped MCP tool result could not be serialized.",

      cause,
    });
  }
}


/**
 * Portable schema handling.
 */
function validatePortableObject(
  value:
    unknown,

  path:
    string,
): asserts value is Readonly<
  Record<
    string,
    ToolValue
  >
> {
  if (
    !isOrdinaryRecord(
      value,
    )
    || !isToolValue(
      value,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_TOOL_SCHEMA",
      `${path} must be a portable object.`,
      path,
    );
  }
}


function clonePortableObject(
  value:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >,
): Readonly<
  Record<
    string,
    ToolValue
  >
> {
  return clonePortableValue(
    value,
  ) as Readonly<
    Record<
      string,
      ToolValue
    >
  >;
}


function clonePortableValue(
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
        clonePortableValue,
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
          clonePortableValue(
            item,
          ),
        ],
      ),
    ),
  );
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
    "mcpTool.name",
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw mapperError(
      "INVALID_MCP_TOOL_NAME",
      "MCP tool name contains unsupported characters.",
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
    throw mapperError(
      "INVALID_MCP_TOOL_FIELD",
      `${path} must be an array.`,
      path,
    );
  }

  const seen =
    new Set<string>();

  for (
    const item
    of value
  ) {
    validateRequiredString(
      item,
      path,
    );

    if (
      seen.has(
        item,
      )
    ) {
      throw mapperError(
        "DUPLICATE_MCP_TOOL_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      item,
    );
  }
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
    throw mapperError(
      "INVALID_MCP_TOOL_FIELD",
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
    throw mapperError(
      "INVALID_MCP_TOOL_TIMESTAMP",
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
    throw mapperError(
      "INVALID_MCP_TOOL_NUMBER",
      `${path} must be a non-negative safe integer.`,
      path,
    );
  }
}


function frozenStrings<
  T extends string,
>(
  values:
    readonly T[],
): readonly T[] {
  return Object.freeze([
    ...values,
  ]);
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
