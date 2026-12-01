/**
 * NIMMS / MCP
 * Canonical MCP server boundary.
 *
 * The MCP server exposes canonical tools through a portable
 * Model Context Protocol request boundary.
 *
 * It preserves:
 *
 *   - stable server identity;
 *   - explicit protocol capabilities;
 *   - initialization negotiation;
 *   - deterministic tool listing;
 *   - canonical tool-request handling;
 *   - structured protocol errors;
 *   - request correlation;
 *   - portable JSON-RPC messages;
 *   - transport independence;
 *   - explicit attribution.
 *
 * It does NOT:
 *
 *   - implement HTTP, SSE, Streamable HTTP, or stdio transport;
 *   - authenticate clients;
 *   - authorize tool execution by itself;
 *   - expose disabled tools;
 *   - infer tool selection;
 *   - silently choose among ambiguous tools;
 *   - execute model-proposed calls directly;
 *   - make tool output authoritative;
 *   - persist protocol sessions;
 *   - invoke an LLM.
 *
 * Transport bindings belong in bridge.ts.
 * Canonical-to-MCP tool conversion belongs in tool-mapper.ts.
 * Observation conversion belongs in observation-mapper.ts.
 *
 * Core invariants:
 *
 *   MCP request received     != request authorized
 *   tool listed              != tool permitted
 *   tool call requested      != tool call executed
 *   tool call executed       != effect confirmed
 *   successful result        != output true
 *   protocol error           != domain error
 *   transport connected      != client trusted
 *   capability advertised    != capability guaranteed
 *   session initialized      != session authenticated
 */

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";

import type {
  ToolBoundary,
} from "../tools/boundary";

import {
  assertToolBoundary,
} from "../tools/boundary";

import type {
  ToolRegistry,
  ToolRegistration,
} from "../tools/registry";

import {
  assertToolRegistry,
} from "../tools/registry";

import type {
  ToolRequestTarget,
  ToolRequester,
} from "../tools/request";

import {
  createToolRequest,
} from "../tools/request";

import type {
  ToolRequestResult,
} from "../tools/result";

import type {
  ToolValue,
} from "../tools/tool";

import {
  isToolValue,
} from "../tools/tool";


/**
 * Structural discriminator.
 */
export const MCP_SERVER_TYPE =
  "nimms-mcp-server" as const;


/**
 * Stable server identity.
 */
export type McpServerId =
  string;


/**
 * Supported protocol versions.
 *
 * Additional versions can be supplied through construction options
 * without changing request processing semantics.
 */
export const DEFAULT_MCP_PROTOCOL_VERSIONS =
  Object.freeze([
    "2025-03-26",
    "2024-11-05",
  ] as const);


/**
 * JSON-RPC version used by MCP.
 */
export const MCP_JSON_RPC_VERSION =
  "2.0" as const;


/**
 * Portable JSON-RPC request identity.
 */
export type McpRequestId =
  | string
  | number;


/**
 * JSON-RPC request.
 */
export interface McpJsonRpcRequest {
  readonly jsonrpc:
    typeof MCP_JSON_RPC_VERSION;

  readonly id?:
    McpRequestId;

  readonly method:
    string;

  readonly params?:
    ToolValue;
}


/**
 * JSON-RPC success response.
 */
export interface McpJsonRpcSuccessResponse {
  readonly jsonrpc:
    typeof MCP_JSON_RPC_VERSION;

  readonly id:
    McpRequestId
    | null;

  readonly result:
    ToolValue;
}


/**
 * JSON-RPC error object.
 */
export interface McpJsonRpcError {
  readonly code:
    number;

  readonly message:
    string;

  readonly data?:
    ToolValue;
}


/**
 * JSON-RPC error response.
 */
export interface McpJsonRpcErrorResponse {
  readonly jsonrpc:
    typeof MCP_JSON_RPC_VERSION;

  readonly id:
    McpRequestId
    | null;

  readonly error:
    McpJsonRpcError;
}


/**
 * Canonical protocol response.
 *
 * Notifications intentionally return undefined.
 */
export type McpJsonRpcResponse =
  | McpJsonRpcSuccessResponse
  | McpJsonRpcErrorResponse;


/**
 * MCP protocol error codes.
 */
export const MCP_ERROR_CODES =
  Object.freeze({
    parseError:
      -32700,

    invalidRequest:
      -32600,

    methodNotFound:
      -32601,

    invalidParams:
      -32602,

    internalError:
      -32603,

    serverNotInitialized:
      -32002,

    toolUnavailable:
      -32010,

    toolRejected:
      -32011,

    confirmationRequired:
      -32012,

    toolAmbiguous:
      -32013,
  } as const);


/**
 * Server implementation metadata.
 */
export interface McpImplementation {
  readonly name:
    string;

  readonly version:
    string;

  readonly title?:
    string;
}


/**
 * Advertised server capabilities.
 *
 * This server currently exposes tools only. Resource and prompt
 * capabilities can be introduced by their own explicit boundaries.
 */
export interface McpServerCapabilities {
  readonly tools:
    {
      readonly listChanged:
        boolean;
    };
}


/**
 * Initialization request parameters.
 */
export interface McpInitializeParams {
  readonly protocolVersion:
    string;

  readonly capabilities:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

  readonly clientInfo:
    McpImplementation;
}


/**
 * Initialization result.
 */
export interface McpInitializeResult {
  readonly protocolVersion:
    string;

  readonly capabilities:
    McpServerCapabilities;

  readonly serverInfo:
    McpImplementation;

  readonly instructions?:
    string;
}


/**
 * MCP tool descriptor.
 */
export interface McpToolDescriptor {
  readonly name:
    string;

  readonly title?:
    string;

  readonly description:
    string;

  readonly inputSchema:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

  readonly outputSchema?:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

  readonly annotations?:
    {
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
    };
}


/**
 * MCP tools/list result.
 */
export interface McpListToolsResult {
  readonly tools:
    readonly McpToolDescriptor[];

  readonly nextCursor?:
    string;
}


/**
 * MCP tools/call parameters.
 */
export interface McpCallToolParams {
  readonly name:
    string;

  readonly arguments?:
    ToolValue;
}


/**
 * MCP text content.
 */
export interface McpTextContent {
  readonly type:
    "text";

  readonly text:
    string;
}


/**
 * MCP tool result.
 *
 * structuredContent carries the portable canonical request result.
 * content retains a textual form for clients that consume only MCP
 * content blocks.
 */
export interface McpCallToolResult {
  readonly content:
    readonly McpTextContent[];

  readonly structuredContent?:
    ToolValue;

  readonly isError?:
    boolean;
}


/**
 * Request handling context.
 *
 * Authentication and transport may provide a requester identity. When
 * absent, the configured server requester is used.
 */
export interface McpRequestContext {
  readonly requester?:
    ToolRequester;

  readonly attribution?:
    ReasoningAttribution;

  readonly confirmation?:
    {
      readonly actorId:
        string;

      readonly granted:
        boolean;

      readonly reason:
        string;

      readonly recordedAt:
        string;
    };

  readonly signal?:
    AbortSignal;
}


/**
 * Runtime.
 */
export interface McpServerRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Server construction options.
 */
export interface CreateMcpServerOptions {
  readonly id?:
    McpServerId;

  readonly implementation:
    McpImplementation;

  readonly registry:
    ToolRegistry;

  readonly boundary:
    ToolBoundary;

  readonly requester:
    ToolRequester;

  readonly attribution:
    ReasoningAttribution;

  readonly instructions?:
    string;

  readonly protocolVersions?:
    readonly string[];

  readonly runtime?:
    Partial<
      McpServerRuntime
    >;
}


/**
 * Public transport-neutral MCP server.
 */
export interface McpServer {
  readonly id:
    McpServerId;

  readonly type:
    typeof MCP_SERVER_TYPE;

  readonly implementation:
    McpImplementation;

  /**
   * Handle one already-parsed JSON-RPC request.
   *
   * Notifications return undefined.
   */
  handle(
    request:
      McpJsonRpcRequest,

    context?:
      McpRequestContext,
  ): Promise<
    McpJsonRpcResponse
    | undefined
  >;

  /**
   * Return tool descriptors without requiring protocol initialization.
   *
   * Intended for bridges, tests, and inspection.
   */
  listTools():
    readonly McpToolDescriptor[];
}


/**
 * Create the canonical MCP server.
 */
export function createMcpServer(
  options:
    CreateMcpServerOptions,
): McpServer {
  validateOptions(
    options,
  );

  const runtime =
    createRuntime(
      options.runtime,
    );

  const id =
    options.id
    ?? createRuntimeId(
      runtime,
      "mcp_server",
    );

  const implementation =
    freezeImplementation(
      options.implementation,
    );

  const registry =
    options.registry;

  const boundary =
    options.boundary;

  const defaultRequester =
    freezeRequester(
      options.requester,
    );

  const defaultAttribution =
    freezeAttribution(
      options.attribution,
    );

  const protocolVersions =
    Object.freeze([
      ...(options.protocolVersions
        ?? DEFAULT_MCP_PROTOCOL_VERSIONS),
    ]);

  let initialized =
    false;

  let negotiatedProtocolVersion:
    string
    | undefined;

  const server:
    McpServer = {
    id,

    type:
      MCP_SERVER_TYPE,

    implementation,

    async handle(
      request:
        McpJsonRpcRequest,

      context:
        McpRequestContext = {},
    ): Promise<
      McpJsonRpcResponse
      | undefined
    > {
      let requestId:
        McpRequestId
        | null =
        null;

      try {
        validateRequest(
          request,
        );

        requestId =
          request.id
          ?? null;

        validateRequestContext(
          context,
        );

        const notification =
          request.id === undefined;

        switch (
          request.method
        ) {
          case "initialize": {
            if (
              notification
            ) {
              return undefined;
            }

            const params =
              parseInitializeParams(
                request.params,
              );

            const selectedVersion =
              negotiateProtocolVersion(
                params.protocolVersion,
                protocolVersions,
              );

            if (
              selectedVersion
              === undefined
            ) {
              return errorResponse(
                requestId,
                MCP_ERROR_CODES.invalidParams,
                "The requested MCP protocol version is unsupported.",
                {
                  requestedProtocolVersion:
                    params.protocolVersion,

                  supportedProtocolVersions:
                    protocolVersions,
                },
              );
            }

            initialized =
              true;

            negotiatedProtocolVersion =
              selectedVersion;

            const result:
              McpInitializeResult = {
              protocolVersion:
                selectedVersion,

              capabilities: {
                tools: {
                  listChanged:
                    false,
                },
              },

              serverInfo:
                implementation,

              ...(options.instructions
                !== undefined
                ? {
                    instructions:
                      options.instructions,
                  }
                : {}),
            };

            return successResponse(
              requestId,
              result as unknown as ToolValue,
            );
          }

          case "notifications/initialized":
            initialized =
              true;

            return undefined;

          case "ping":
            return notification
              ? undefined
              : successResponse(
                  requestId,
                  {},
                );

          case "tools/list": {
            const notInitialized =
              requireInitialized(
                initialized,
                requestId,
              );

            if (
              notInitialized !== undefined
            ) {
              return notInitialized;
            }

            if (
              notification
            ) {
              return undefined;
            }

            const result:
              McpListToolsResult = {
              tools:
                server.listTools(),
            };

            return successResponse(
              requestId,
              result as unknown as ToolValue,
            );
          }

          case "tools/call": {
            const notInitialized =
              requireInitialized(
                initialized,
                requestId,
              );

            if (
              notInitialized !== undefined
            ) {
              return notInitialized;
            }

            if (
              notification
            ) {
              return undefined;
            }

            const params =
              parseCallToolParams(
                request.params,
              );

            const requester =
              context.requester
              ?? defaultRequester;

            const attribution =
              context.attribution
              ?? defaultAttribution;

            const target:
              ToolRequestTarget = {
              mode:
                "exact-name",

              toolName:
                params.name,

              capabilities:
                Object.freeze([]),

              tags:
                Object.freeze([]),

              requireAllCapabilities:
                true,

              requireAllTags:
                true,

              allowMutating:
                true,
            };

            const toolRequest =
              createToolRequest(
                {
                  requester,

                  target,

                  input:
                    params.arguments
                    ?? {},

                  purpose:
                    `MCP tools/call request for ${params.name}.`,

                  confirmation:
                    context.confirmation
                      !== undefined
                      ? "not-requested"
                      : "when-mutating",

                  unknowns:
                    context.confirmation
                      === undefined
                      ? [
                          "The MCP request does not independently establish authorization for undeclared effects.",
                        ]
                      : [],
                },

                attribution,

                runtime,
              );

            const result =
              await boundary.handle(
                toolRequest,

                {
                  attribution,

                  ...(context.confirmation
                    !== undefined
                    ? {
                        confirmation:
                          context.confirmation,
                      }
                    : {}),

                  ...(context.signal
                    !== undefined
                    ? {
                        signal:
                          context.signal,
                      }
                    : {}),
                },
              );

            return successResponse(
              requestId,
              mapToolRequestResult(
                result,
              ) as unknown as ToolValue,
            );
          }

          case "resources/list":
          case "resources/read":
          case "prompts/list":
          case "prompts/get":
            return notification
              ? undefined
              : errorResponse(
                  requestId,
                  MCP_ERROR_CODES.methodNotFound,
                  `MCP method ${request.method} is not implemented by this server.`,
                );

          default:
            return notification
              ? undefined
              : errorResponse(
                  requestId,
                  MCP_ERROR_CODES.methodNotFound,
                  `Unknown MCP method: ${request.method}.`,
                );
        }
      } catch (
        error:
          unknown
      ) {
        if (
          request.id === undefined
        ) {
          return undefined;
        }

        if (
          error instanceof McpServerError
        ) {
          return errorResponse(
            requestId,
            error.rpcCode,
            error.message,

            error.data,
          );
        }

        return errorResponse(
          requestId,
          MCP_ERROR_CODES.internalError,
          error instanceof Error
            && error.message.trim()
              .length > 0
            ? error.message
            : "MCP server request handling failed.",
        );
      }
    },

    listTools():
      readonly McpToolDescriptor[] {
      return Object.freeze(
        registry
          .query({
            statuses: [
              "enabled",
            ],

            order:
              "registration-ascending",
          })
          .map(
            registration =>
              mapRegistrationToMcpTool(
                registration,
              ),
          ),
      );
    },
  };

  assertMcpServer(
    server,
  );

  return Object.freeze(
    server,
  );
}


/**
 * Map one canonical registration to an MCP descriptor.
 *
 * This local mapper keeps server.ts complete. tool-mapper.ts can later
 * own richer protocol conversion without changing the server boundary.
 */
export function mapRegistrationToMcpTool(
  registration:
    ToolRegistration,
): McpToolDescriptor {
  const definition =
    registration.definition;

  const mutating =
    definition.characteristics
      .sideEffects
      .some(
        sideEffect =>
          sideEffect.mutating,
      );

  const destructive =
    definition.characteristics
      .sideEffects
      .some(
        sideEffect =>
          sideEffect.kind === "delete",
      );

  const openWorld =
    definition.characteristics
      .sideEffects
      .some(
        sideEffect =>
          sideEffect.kind === "network"
          || sideEffect.kind
            === "external-service"
          || sideEffect.kind
            === "communication",
      );

  return deepFreeze({
    name:
      definition.name,

    title:
      definition.title,

    description:
      definition.description,

    inputSchema:
      definition.inputSchema,

    outputSchema:
      definition.outputSchema,

    annotations: {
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
    },
  });
}


/**
 * Map a canonical request-level result to MCP tool content.
 */
export function mapToolRequestResult(
  result:
    ToolRequestResult,
): McpCallToolResult {
  const serialized =
    serializeToolRequestResult(
      result,
    );

  const failed =
    result.status !== "success";

  return deepFreeze({
    content: [
      {
        type:
          "text",

        text:
          serialized,
      },
    ],

    structuredContent:
      clonePortableValue(
        result as unknown as ToolValue,
      ),

    ...(failed
      ? {
          isError:
            true,
        }
      : {}),
  });
}


/**
 * Validate the public server boundary.
 */
export function assertMcpServer(
  value:
    unknown,
): asserts value is McpServer {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw serverError(
      "INVALID_MCP_SERVER",
      "MCP server must be an ordinary object.",
    );
  }

  if (
    value.type !== MCP_SERVER_TYPE
  ) {
    throw serverError(
      "INVALID_MCP_SERVER_TYPE",
      "MCP server has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "mcpServer.id",
  );

  validateImplementation(
    value.implementation,
  );

  if (
    typeof value.handle
    !== "function"
    || typeof value.listTools
      !== "function"
  ) {
    throw serverError(
      "INVALID_MCP_SERVER",
      "MCP server operations are invalid.",
    );
  }
}


/**
 * Non-throwing server guard.
 */
export function isMcpServer(
  value:
    unknown,
): value is McpServer {
  try {
    assertMcpServer(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate one JSON-RPC request.
 */
export function assertMcpJsonRpcRequest(
  value:
    unknown,
): asserts value is McpJsonRpcRequest {
  validateRequest(
    value,
  );
}


/**
 * Non-throwing JSON-RPC request guard.
 */
export function isMcpJsonRpcRequest(
  value:
    unknown,
): value is McpJsonRpcRequest {
  try {
    validateRequest(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Request validation.
 */
function validateRequest(
  value:
    unknown,
): asserts value is McpJsonRpcRequest {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw serverError(
      "INVALID_MCP_REQUEST",
      "MCP request must be an ordinary object.",
      MCP_ERROR_CODES.invalidRequest,
    );
  }

  if (
    value.jsonrpc
    !== MCP_JSON_RPC_VERSION
  ) {
    throw serverError(
      "INVALID_MCP_JSON_RPC_VERSION",
      "MCP request must use JSON-RPC 2.0.",
      MCP_ERROR_CODES.invalidRequest,
    );
  }

  if (
    value.id !== undefined
    && typeof value.id !== "string"
    && typeof value.id !== "number"
  ) {
    throw serverError(
      "INVALID_MCP_REQUEST_ID",
      "MCP request ID must be a string or number.",
      MCP_ERROR_CODES.invalidRequest,
    );
  }

  validateRequiredString(
    value.method,
    "mcpRequest.method",
  );

  if (
    value.params !== undefined
    && !isToolValue(
      value.params,
    )
  ) {
    throw serverError(
      "INVALID_MCP_PARAMS",
      "MCP request parameters must be portable.",
      MCP_ERROR_CODES.invalidParams,
    );
  }
}


/**
 * Initialize-parameter parsing.
 */
function parseInitializeParams(
  value:
    ToolValue
    | undefined,
): McpInitializeParams {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw serverError(
      "INVALID_MCP_INITIALIZE_PARAMS",
      "MCP initialize parameters must be an object.",
      MCP_ERROR_CODES.invalidParams,
    );
  }

  validateRequiredString(
    value.protocolVersion,
    "mcpInitialize.protocolVersion",
  );

  if (
    !isOrdinaryRecord(
      value.capabilities,
    )
    || !isToolValue(
      value.capabilities,
    )
  ) {
    throw serverError(
      "INVALID_MCP_INITIALIZE_PARAMS",
      "MCP client capabilities must be a portable object.",
      MCP_ERROR_CODES.invalidParams,
    );
  }

  validateImplementation(
    value.clientInfo,
  );

  return deepFreeze({
    protocolVersion:
      value.protocolVersion,

    capabilities:
      value.capabilities,

    clientInfo:
      value.clientInfo,
  });
}


/**
 * tools/call parameter parsing.
 */
function parseCallToolParams(
  value:
    ToolValue
    | undefined,
): McpCallToolParams {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw serverError(
      "INVALID_MCP_TOOL_PARAMS",
      "MCP tools/call parameters must be an object.",
      MCP_ERROR_CODES.invalidParams,
    );
  }

  validateToolName(
    value.name,
  );

  if (
    value.arguments !== undefined
    && !isToolValue(
      value.arguments,
    )
  ) {
    throw serverError(
      "INVALID_MCP_TOOL_ARGUMENTS",
      "MCP tool arguments must be portable.",
      MCP_ERROR_CODES.invalidParams,
    );
  }

  return deepFreeze({
    name:
      value.name,

    ...(value.arguments !== undefined
      ? {
          arguments:
            clonePortableValue(
              value.arguments,
            ),
        }
      : {}),
  });
}


/**
 * Protocol negotiation.
 *
 * Exact version matches are preferred. If the requested version is not
 * supported, no fallback version is manufactured.
 */
function negotiateProtocolVersion(
  requested:
    string,

  supported:
    readonly string[],
): string
  | undefined {
  return supported.includes(
    requested,
  )
    ? requested
    : undefined;
}


/**
 * Initialization guard.
 */
function requireInitialized(
  initialized:
    boolean,

  id:
    McpRequestId
    | null,
): McpJsonRpcErrorResponse
  | undefined {
  return initialized
    ? undefined
    : errorResponse(
        id,
        MCP_ERROR_CODES
          .serverNotInitialized,
        "MCP server must be initialized before this method is called.",
      );
}


/**
 * Response helpers.
 */
function successResponse(
  id:
    McpRequestId
    | null,

  result:
    ToolValue,
): McpJsonRpcSuccessResponse {
  return deepFreeze({
    jsonrpc:
      MCP_JSON_RPC_VERSION,

    id,

    result:
      clonePortableValue(
        result,
      ),
  });
}


function errorResponse(
  id:
    McpRequestId
    | null,

  code:
    number,

  message:
    string,

  data?:
    ToolValue,
): McpJsonRpcErrorResponse {
  return deepFreeze({
    jsonrpc:
      MCP_JSON_RPC_VERSION,

    id,

    error: {
      code,

      message,

      ...(data !== undefined
        ? {
            data:
              clonePortableValue(
                data,
              ),
          }
        : {}),
    },
  });
}


/**
 * Construction validation.
 */
function validateOptions(
  value:
    unknown,
): asserts value is CreateMcpServerOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw serverError(
      "INVALID_MCP_SERVER_OPTIONS",
      "MCP server options must be an ordinary object.",
    );
  }

  if (
    value.id !== undefined
  ) {
    validateRequiredString(
      value.id,
      "mcpServer.id",
    );
  }

  validateImplementation(
    value.implementation,
  );

  assertToolRegistry(
    value.registry,
  );

  assertToolBoundary(
    value.boundary,
  );

  validateRequester(
    value.requester,
  );

  validateAttribution(
    value.attribution,
  );

  if (
    value.instructions !== undefined
  ) {
    validateRequiredString(
      value.instructions,
      "mcpServer.instructions",
    );
  }

  if (
    value.protocolVersions
    !== undefined
  ) {
    validateStringCollection(
      value.protocolVersions,
      "mcpServer.protocolVersions",
    );

    if (
      value.protocolVersions.length
      === 0
    ) {
      throw serverError(
        "INVALID_MCP_PROTOCOL_VERSIONS",
        "MCP server requires at least one protocol version.",
      );
    }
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
 * Request-context validation.
 */
function validateRequestContext(
  value:
    unknown,
): asserts value is McpRequestContext {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw serverError(
      "INVALID_MCP_REQUEST_CONTEXT",
      "MCP request context must be an ordinary object.",
    );
  }

  if (
    value.requester !== undefined
  ) {
    validateRequester(
      value.requester,
    );
  }

  if (
    value.attribution !== undefined
  ) {
    validateAttribution(
      value.attribution,
    );
  }

  if (
    value.confirmation !== undefined
  ) {
    if (
      !isOrdinaryRecord(
        value.confirmation,
      )
    ) {
      throw serverError(
        "INVALID_MCP_CONFIRMATION",
        "MCP confirmation must be an ordinary object.",
      );
    }

    validateRequiredString(
      value.confirmation.actorId,
      "mcpConfirmation.actorId",
    );

    if (
      typeof value.confirmation.granted
      !== "boolean"
    ) {
      throw serverError(
        "INVALID_MCP_CONFIRMATION",
        "MCP confirmation granted must be boolean.",
      );
    }

    validateRequiredString(
      value.confirmation.reason,
      "mcpConfirmation.reason",
    );

    validateTimestamp(
      value.confirmation.recordedAt,
      "mcpConfirmation.recordedAt",
    );
  }
}


/**
 * Implementation validation.
 */
function validateImplementation(
  value:
    unknown,
): asserts value is McpImplementation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw serverError(
      "INVALID_MCP_IMPLEMENTATION",
      "MCP implementation metadata must be an ordinary object.",
      MCP_ERROR_CODES.invalidParams,
    );
  }

  validateRequiredString(
    value.name,
    "mcpImplementation.name",
  );

  validateRequiredString(
    value.version,
    "mcpImplementation.version",
  );

  if (
    value.title !== undefined
  ) {
    validateRequiredString(
      value.title,
      "mcpImplementation.title",
    );
  }
}


function freezeImplementation(
  value:
    McpImplementation,
): McpImplementation {
  validateImplementation(
    value,
  );

  return Object.freeze({
    ...value,
  });
}


/**
 * Requester validation.
 */
function validateRequester(
  value:
    unknown,
): asserts value is ToolRequester {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw serverError(
      "INVALID_MCP_REQUESTER",
      "MCP requester must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "mcpRequester.id",
  );

  validateRequiredString(
    value.kind,
    "mcpRequester.kind",
  );

  if (
    value.customKind !== undefined
  ) {
    validateRequiredString(
      value.customKind,
      "mcpRequester.customKind",
    );
  }

  if (
    value.label !== undefined
  ) {
    validateRequiredString(
      value.label,
      "mcpRequester.label",
    );
  }

  if (
    value.role !== undefined
  ) {
    validateRequiredString(
      value.role,
      "mcpRequester.role",
    );
  }

  validateStringCollection(
    value.unknowns,
    "mcpRequester.unknowns",
  );
}


function freezeRequester(
  value:
    ToolRequester,
): ToolRequester {
  validateRequester(
    value,
  );

  return deepFreeze({
    ...value,

    unknowns:
      Object.freeze([
        ...value.unknowns,
      ]),
  });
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
    throw serverError(
      "INVALID_MCP_ATTRIBUTION",
      "MCP attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "mcpAttribution.observerContextId",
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
        "mcpAttribution",
      );
    }
  }
}


function freezeAttribution(
  value:
    ReasoningAttribution,
): ReasoningAttribution {
  validateAttribution(
    value,
  );

  return Object.freeze({
    ...value,
  });
}


/**
 * Runtime.
 */
function validateRuntimeInput(
  value:
    unknown,
): asserts value is Partial<
  McpServerRuntime
> {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.now !== undefined
      && typeof value.now
        !== "function"
    )
    || (
      value.createId !== undefined
      && typeof value.createId
        !== "function"
    )
  ) {
    throw serverError(
      "INVALID_MCP_RUNTIME",
      "MCP server runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      McpServerRuntime
    >
    | undefined,
): McpServerRuntime {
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
        prefix =>
          `${prefix}_${crypto.randomUUID()}`
      ),
  });
}


function createRuntimeId(
  runtime:
    McpServerRuntime,

  prefix:
    string,
): string {
  const value =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    value,
    "mcpServer.runtime.createId",
  );

  return value;
}


/**
 * Error vocabulary.
 */
export type McpServerErrorCode =
  | "INVALID_MCP_SERVER_OPTIONS"
  | "INVALID_MCP_SERVER"
  | "INVALID_MCP_SERVER_TYPE"
  | "INVALID_MCP_REQUEST"
  | "INVALID_MCP_JSON_RPC_VERSION"
  | "INVALID_MCP_REQUEST_ID"
  | "INVALID_MCP_REQUEST_CONTEXT"
  | "INVALID_MCP_PARAMS"
  | "INVALID_MCP_INITIALIZE_PARAMS"
  | "INVALID_MCP_TOOL_PARAMS"
  | "INVALID_MCP_TOOL_ARGUMENTS"
  | "INVALID_MCP_PROTOCOL_VERSIONS"
  | "INVALID_MCP_IMPLEMENTATION"
  | "INVALID_MCP_REQUESTER"
  | "INVALID_MCP_CONFIRMATION"
  | "INVALID_MCP_ATTRIBUTION"
  | "INVALID_MCP_RUNTIME"
  | "INVALID_MCP_TIMESTAMP"
  | "INVALID_MCP_FIELD"
  | "DUPLICATE_MCP_VALUE";


export interface McpServerErrorOptions {
  readonly code:
    McpServerErrorCode;

  readonly message:
    string;

  readonly rpcCode?:
    number;

  readonly data?:
    ToolValue;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical MCP structural/runtime error.
 */
export class McpServerError
  extends Error {

  readonly code:
    McpServerErrorCode;

  readonly rpcCode:
    number;

  readonly data?:
    ToolValue;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      McpServerErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "McpServerError";

    this.code =
      options.code;

    this.rpcCode =
      options.rpcCode
      ?? MCP_ERROR_CODES
        .internalError;

    if (
      options.data !== undefined
    ) {
      this.data =
        clonePortableValue(
          options.data,
        );
    }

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


function serverError(
  code:
    McpServerErrorCode,

  message:
    string,

  rpcCode?:
    number,

  data?:
    ToolValue,

  path?:
    string,
): McpServerError {
  return new McpServerError({
    code,
    message,

    ...(rpcCode !== undefined
      ? {
          rpcCode,
        }
      : {}),

    ...(data !== undefined
      ? {
          data,
        }
      : {}),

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
function serializeToolRequestResult(
  result:
    ToolRequestResult,
): string {
  try {
    return JSON.stringify(
      result,
    );
  } catch (
    cause:
      unknown
  ) {
    throw new McpServerError({
      code:
        "INVALID_MCP_FIELD",

      message:
        "Tool request result could not be serialized.",

      cause,
    });
  }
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
    throw serverError(
      "INVALID_MCP_TOOL_PARAMS",
      "MCP tool name contains unsupported characters.",
      MCP_ERROR_CODES.invalidParams,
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
    throw serverError(
      "INVALID_MCP_FIELD",
      `${path} must be an array.`,
      MCP_ERROR_CODES.invalidParams,
      undefined,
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
      throw serverError(
        "DUPLICATE_MCP_VALUE",
        `${path} contains duplicate values.`,
        MCP_ERROR_CODES.invalidParams,
        undefined,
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
    throw serverError(
      "INVALID_MCP_FIELD",
      `${path} cannot be empty.`,
      MCP_ERROR_CODES.invalidParams,
      undefined,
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
    throw serverError(
      "INVALID_MCP_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      MCP_ERROR_CODES.invalidParams,
      undefined,
      path,
    );
  }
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
