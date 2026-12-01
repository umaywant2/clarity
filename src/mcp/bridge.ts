/**
 * NIMMS / MCP
 * Canonical Web transport bridge.
 *
 * The MCP bridge connects the transport-neutral McpServer boundary to
 * Web-standard Request and Response objects.
 *
 * It preserves:
 *
 *   - transport-independent server semantics;
 *   - JSON-RPC request and response identity;
 *   - explicit request-context derivation;
 *   - bounded request bodies;
 *   - explicit media-type checks;
 *   - CORS configuration;
 *   - health and capability inspection;
 *   - structured transport errors;
 *   - notification handling;
 *   - cancellation propagation;
 *   - Web-standard runtime compatibility.
 *
 * It does NOT:
 *
 *   - implement tool semantics;
 *   - authorize tool execution;
 *   - authenticate clients by itself;
 *   - trust forwarded identity headers automatically;
 *   - create confirmation from arbitrary request data;
 *   - implement persistent MCP sessions;
 *   - implement SSE resumability;
 *   - implement stdio transport;
 *   - reinterpret JSON-RPC results;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   bridge reachable         != client authenticated
 *   HTTP request accepted    != tool authorized
 *   JSON parsed              != JSON-RPC valid
 *   identity header present  != identity verified
 *   confirmation header      != confirmation trusted
 *   CORS allowed             != caller authorized
 *   notification accepted    != response required
 *   HTTP success             != tool success
 *   transport error          != domain error
 */

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";

import type {
  ToolRequester,
} from "../tools/request";

import type {
  ToolValue,
} from "../tools/tool";

import {
  isToolValue,
} from "../tools/tool";

import type {
  McpJsonRpcRequest,
  McpJsonRpcResponse,
  McpRequestContext,
  McpServer,
} from "./server";

import {
  MCP_ERROR_CODES,
  MCP_JSON_RPC_VERSION,
  assertMcpServer,
  isMcpJsonRpcRequest,
} from "./server";


/**
 * Structural discriminator.
 */
export const MCP_BRIDGE_TYPE =
  "nimms-mcp-bridge" as const;


/**
 * Default transport path.
 */
export const DEFAULT_MCP_PATH =
  "/mcp" as const;


/**
 * Default health path.
 */
export const DEFAULT_MCP_HEALTH_PATH =
  "/health" as const;


/**
 * Default maximum JSON request size.
 *
 * This is a transport bound, not a domain payload guarantee.
 */
export const DEFAULT_MCP_MAX_BODY_BYTES =
  1_048_576 as const;


/**
 * Stable bridge identity.
 */
export type McpBridgeId =
  string;


/**
 * Supported Web methods.
 */
export const MCP_BRIDGE_METHODS =
  Object.freeze([
    "GET",
    "POST",
    "OPTIONS",
  ] as const);


export type McpBridgeMethod =
  typeof MCP_BRIDGE_METHODS[number];


/**
 * Request-context resolver input.
 */
export interface McpBridgeContextInput {
  readonly request:
    Request;

  readonly requestId:
    string;

  readonly signal:
    AbortSignal;
}


/**
 * Request-context resolver.
 *
 * Authentication middleware may use this boundary to supply a verified
 * requester, attribution, or confirmation record.
 *
 * The bridge does not interpret arbitrary headers as verified identity.
 */
export interface McpBridgeContextResolver {
  resolve(
    input:
      McpBridgeContextInput,
  ):
    | McpRequestContext
    | Promise<
        McpRequestContext
      >;
}


/**
 * CORS configuration.
 */
export interface McpBridgeCorsOptions {
  readonly allowOrigins:
    readonly string[];

  readonly allowMethods?:
    readonly string[];

  readonly allowHeaders?:
    readonly string[];

  readonly exposeHeaders?:
    readonly string[];

  readonly allowCredentials?:
    boolean;

  readonly maxAgeSeconds?:
    number;
}


/**
 * Bridge runtime.
 */
export interface McpBridgeRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Bridge construction.
 */
export interface CreateMcpBridgeOptions {
  readonly id?:
    McpBridgeId;

  readonly server:
    McpServer;

  readonly path?:
    string;

  readonly healthPath?:
    string;

  readonly maxBodyBytes?:
    number;

  readonly cors?:
    McpBridgeCorsOptions;

  readonly contextResolver?:
    McpBridgeContextResolver;

  /**
   * When true, GET on the MCP path returns an inspectable server card.
   *
   * This is not an MCP streaming session endpoint.
   */
  readonly exposeServerCard?:
    boolean;

  readonly runtime?:
    Partial<
      McpBridgeRuntime
    >;
}


/**
 * Public Web transport bridge.
 */
export interface McpBridge {
  readonly id:
    McpBridgeId;

  readonly type:
    typeof MCP_BRIDGE_TYPE;

  readonly path:
    string;

  readonly healthPath:
    string;

  /**
   * Handle one Web-standard request.
   */
  fetch(
    request:
      Request,
  ): Promise<
    Response
  >;
}


/**
 * Server-card response.
 */
export interface McpBridgeServerCard {
  readonly type:
    "nimms-mcp-server-card";

  readonly bridgeId:
    McpBridgeId;

  readonly serverId:
    string;

  readonly name:
    string;

  readonly version:
    string;

  readonly title?:
    string;

  readonly endpoint:
    string;

  readonly transport:
    "web-json-rpc";

  readonly capabilities:
    {
      readonly tools:
        true;
    };
}


/**
 * Health response.
 */
export interface McpBridgeHealth {
  readonly status:
    "ok";

  readonly bridgeId:
    McpBridgeId;

  readonly serverId:
    string;

  readonly checkedAt:
    string;
}


/**
 * Create the canonical Web transport bridge.
 */
export function createMcpBridge(
  options:
    CreateMcpBridgeOptions,
): McpBridge {
  validateOptions(
    options,
  );

  const runtime =
    createRuntime(
      options.runtime,
    );

  const server =
    options.server;

  const id =
    options.id
    ?? createRuntimeId(
      runtime,
      "mcp_bridge",
    );

  const path =
    normalizePath(
      options.path
      ?? DEFAULT_MCP_PATH,
    );

  const healthPath =
    normalizePath(
      options.healthPath
      ?? DEFAULT_MCP_HEALTH_PATH,
    );

  if (
    path === healthPath
  ) {
    throw bridgeError(
      "MCP_BRIDGE_PATH_CONFLICT",
      "MCP endpoint path and health path must differ.",
    );
  }

  const maxBodyBytes =
    options.maxBodyBytes
    ?? DEFAULT_MCP_MAX_BODY_BYTES;

  const cors =
    options.cors !== undefined
      ? freezeCorsOptions(
          options.cors,
        )
      : undefined;

  const contextResolver =
    options.contextResolver;

  const exposeServerCard =
    options.exposeServerCard
    ?? true;

  const bridge:
    McpBridge = {
    id,

    type:
      MCP_BRIDGE_TYPE,

    path,

    healthPath,

    async fetch(
      request:
        Request,
    ): Promise<
      Response
    > {
      if (
        !(request instanceof Request)
      ) {
        return transportErrorResponse(
          400,
          "invalid-request",
          "MCP bridge requires a Web-standard Request.",
          corsHeaders(
            cors,
            undefined,
          ),
        );
      }

      const origin =
        request.headers.get(
          "origin",
        )
        ?? undefined;

      const responseHeaders =
        corsHeaders(
          cors,
          origin,
        );

      const requestId =
        request.headers.get(
          "x-request-id",
        )
        ?? createRuntimeId(
          runtime,
          "mcp_http_request",
        );

      responseHeaders.set(
        "x-request-id",
        requestId,
      );

      const url =
        new URL(
          request.url,
        );

      if (
        request.method === "OPTIONS"
      ) {
        if (
          !isCorsOriginAllowed(
            cors,
            origin,
          )
        ) {
          return transportErrorResponse(
            403,
            "cors-origin-denied",
            "The request origin is not allowed.",
            responseHeaders,
          );
        }

        return new Response(
          null,
          {
            status:
              204,

            headers:
              responseHeaders,
          },
        );
      }

      if (
        url.pathname === healthPath
      ) {
        if (
          request.method !== "GET"
        ) {
          return methodNotAllowedResponse(
            [
              "GET",
              "OPTIONS",
            ],
            responseHeaders,
          );
        }

        const checkedAt =
          runtime.now();

        validateTimestamp(
          checkedAt,
          "mcpBridge.checkedAt",
        );

        const health:
          McpBridgeHealth = {
          status:
            "ok",

          bridgeId:
            id,

          serverId:
            server.id,

          checkedAt,
        };

        return jsonResponse(
          health as unknown as ToolValue,
          200,
          responseHeaders,
        );
      }

      if (
        url.pathname !== path
      ) {
        return transportErrorResponse(
          404,
          "not-found",
          "The requested MCP bridge path was not found.",
          responseHeaders,
        );
      }

      if (
        !isCorsOriginAllowed(
          cors,
          origin,
        )
      ) {
        return transportErrorResponse(
          403,
          "cors-origin-denied",
          "The request origin is not allowed.",
          responseHeaders,
        );
      }

      if (
        request.method === "GET"
      ) {
        if (
          !exposeServerCard
        ) {
          return methodNotAllowedResponse(
            [
              "POST",
              "OPTIONS",
            ],
            responseHeaders,
          );
        }

        const card:
          McpBridgeServerCard = {
          type:
            "nimms-mcp-server-card",

          bridgeId:
            id,

          serverId:
            server.id,

          name:
            server.implementation.name,

          version:
            server.implementation.version,

          ...(server.implementation.title
            !== undefined
            ? {
                title:
                  server.implementation.title,
              }
            : {}),

          endpoint:
            path,

          transport:
            "web-json-rpc",

          capabilities: {
            tools:
              true,
          },
        };

        return jsonResponse(
          card as unknown as ToolValue,
          200,
          responseHeaders,
        );
      }

      if (
        request.method !== "POST"
      ) {
        return methodNotAllowedResponse(
          [
            "GET",
            "POST",
            "OPTIONS",
          ],
          responseHeaders,
        );
      }

      if (
        !isJsonMediaType(
          request.headers.get(
            "content-type",
          ),
        )
      ) {
        return transportErrorResponse(
          415,
          "unsupported-media-type",
          "MCP requests must use application/json.",
          responseHeaders,
        );
      }

      const declaredLength =
        parseContentLength(
          request.headers.get(
            "content-length",
          ),
        );

      if (
        declaredLength !== undefined
        && declaredLength > maxBodyBytes
      ) {
        return transportErrorResponse(
          413,
          "request-body-too-large",
          `MCP request exceeds the ${maxBodyBytes}-byte transport limit.`,
          responseHeaders,
        );
      }

      let body:
        unknown;

      try {
        body =
          await readJsonBody(
            request,
            maxBodyBytes,
          );
      } catch (
        error:
          unknown
      ) {
        if (
          error instanceof McpBridgeError
        ) {
          return jsonRpcErrorResponse(
            null,
            error.rpcCode,
            error.message,
            error.data,
            error.httpStatus,
            responseHeaders,
          );
        }

        return jsonRpcErrorResponse(
          null,
          MCP_ERROR_CODES.parseError,
          "The MCP request body contains invalid JSON.",
          undefined,
          400,
          responseHeaders,
        );
      }

      if (
        Array.isArray(
          body,
        )
      ) {
        return jsonRpcErrorResponse(
          null,
          MCP_ERROR_CODES.invalidRequest,
          "JSON-RPC batch requests are not supported by this bridge.",
          undefined,
          400,
          responseHeaders,
        );
      }

      if (
        !isMcpJsonRpcRequest(
          body,
        )
      ) {
        return jsonRpcErrorResponse(
          extractRequestId(
            body,
          ),
          MCP_ERROR_CODES.invalidRequest,
          "The request is not a valid MCP JSON-RPC request.",
          undefined,
          400,
          responseHeaders,
        );
      }

      const protocolRequest:
        McpJsonRpcRequest =
        body;

      let context:
        McpRequestContext = {
        signal:
          request.signal,
      };

      if (
        contextResolver !== undefined
      ) {
        try {
          const resolved =
            await contextResolver.resolve({
              request,

              requestId,

              signal:
                request.signal,
            });

          validateRequestContext(
            resolved,
          );

          context =
            Object.freeze({
              ...resolved,

              signal:
                resolved.signal
                ?? request.signal,
            });
        } catch (
          error:
            unknown
        ) {
          return transportErrorResponse(
            401,
            "request-context-resolution-failed",
            errorMessage(
              error,
              "MCP request context could not be established.",
            ),
            responseHeaders,
          );
        }
      }

      let protocolResponse:
        McpJsonRpcResponse
        | undefined;

      try {
        protocolResponse =
          await server.handle(
            protocolRequest,
            context,
          );
      } catch (
        error:
          unknown
      ) {
        return jsonRpcErrorResponse(
          protocolRequest.id
          ?? null,
          MCP_ERROR_CODES.internalError,
          errorMessage(
            error,
            "MCP server handling failed.",
          ),
          undefined,
          500,
          responseHeaders,
        );
      }

      if (
        protocolResponse === undefined
      ) {
        return new Response(
          null,
          {
            status:
              202,

            headers:
              responseHeaders,
          },
        );
      }

      return jsonResponse(
        protocolResponse
          as unknown as ToolValue,
        200,
        responseHeaders,
      );
    },
  };

  assertMcpBridge(
    bridge,
  );

  return Object.freeze(
    bridge,
  );
}


/**
 * Create a Cloudflare Worker-style fetch handler.
 *
 * The returned handler is a thin function reference and introduces no
 * additional MCP semantics.
 */
export function createMcpFetchHandler(
  bridge:
    McpBridge,
): (
  request:
    Request,
) => Promise<
  Response
> {
  assertMcpBridge(
    bridge,
  );

  return (
    request:
      Request,
  ) =>
    bridge.fetch(
      request,
    );
}


/**
 * Validate the bridge boundary.
 */
export function assertMcpBridge(
  value:
    unknown,
): asserts value is McpBridge {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw bridgeError(
      "INVALID_MCP_BRIDGE",
      "MCP bridge must be an ordinary object.",
    );
  }

  if (
    value.type !== MCP_BRIDGE_TYPE
  ) {
    throw bridgeError(
      "INVALID_MCP_BRIDGE_TYPE",
      "MCP bridge has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "mcpBridge.id",
  );

  validatePath(
    value.path,
    "mcpBridge.path",
  );

  validatePath(
    value.healthPath,
    "mcpBridge.healthPath",
  );

  if (
    typeof value.fetch
    !== "function"
  ) {
    throw bridgeError(
      "INVALID_MCP_BRIDGE",
      "MCP bridge fetch operation must be a function.",
    );
  }
}


/**
 * Non-throwing bridge guard.
 */
export function isMcpBridge(
  value:
    unknown,
): value is McpBridge {
  try {
    assertMcpBridge(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Read and parse one bounded JSON body.
 */
async function readJsonBody(
  request:
    Request,

  maxBodyBytes:
    number,
): Promise<
  unknown
> {
  let bytes:
    Uint8Array;

  try {
    bytes =
      new Uint8Array(
        await request.arrayBuffer(),
      );
  } catch (
    cause:
      unknown
  ) {
    throw new McpBridgeError({
      code:
        "MCP_BRIDGE_BODY_READ_FAILED",

      message:
        "The MCP request body could not be read.",

      httpStatus:
        400,

      rpcCode:
        MCP_ERROR_CODES.parseError,

      cause,
    });
  }

  if (
    bytes.byteLength > maxBodyBytes
  ) {
    throw new McpBridgeError({
      code:
        "MCP_BRIDGE_BODY_TOO_LARGE",

      message:
        `MCP request exceeds the ${maxBodyBytes}-byte transport limit.`,

      httpStatus:
        413,

      rpcCode:
        MCP_ERROR_CODES.invalidRequest,
    });
  }

  let text:
    string;

  try {
    text =
      new TextDecoder(
        "utf-8",
        {
          fatal:
            true,
        },
      ).decode(
        bytes,
      );
  } catch (
    cause:
      unknown
  ) {
    throw new McpBridgeError({
      code:
        "MCP_BRIDGE_INVALID_ENCODING",

      message:
        "The MCP request body is not valid UTF-8.",

      httpStatus:
        400,

      rpcCode:
        MCP_ERROR_CODES.parseError,

      cause,
    });
  }

  if (
    text.trim().length === 0
  ) {
    throw bridgeError(
      "MCP_BRIDGE_EMPTY_BODY",
      "The MCP request body cannot be empty.",
      400,
      MCP_ERROR_CODES.parseError,
    );
  }

  try {
    return JSON.parse(
      text,
    );
  } catch (
    cause:
      unknown
  ) {
    throw new McpBridgeError({
      code:
        "MCP_BRIDGE_INVALID_JSON",

      message:
        "The MCP request body contains invalid JSON.",

      httpStatus:
        400,

      rpcCode:
        MCP_ERROR_CODES.parseError,

      cause,
    });
  }
}


/**
 * Request-context validation.
 *
 * The canonical server performs deeper validation. The bridge checks the
 * transport resolver's outer result before forwarding it.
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
    throw bridgeError(
      "INVALID_MCP_BRIDGE_CONTEXT",
      "MCP bridge context resolver must return an ordinary object.",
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
    validateConfirmation(
      value.confirmation,
    );
  }
}


/**
 * JSON response.
 */
function jsonResponse(
  value:
    ToolValue,

  status:
    number,

  headers:
    Headers,
): Response {
  const localHeaders =
    new Headers(
      headers,
    );

  localHeaders.set(
    "content-type",
    "application/json; charset=utf-8",
  );

  localHeaders.set(
    "cache-control",
    "no-store",
  );

  return new Response(
    JSON.stringify(
      value,
    ),
    {
      status,

      headers:
        localHeaders,
    },
  );
}


/**
 * JSON-RPC transport error.
 */
function jsonRpcErrorResponse(
  id:
    string
    | number
    | null,

  code:
    number,

  message:
    string,

  data:
    ToolValue
    | undefined,

  status:
    number,

  headers:
    Headers,
): Response {
  const body:
    ToolValue = {
    jsonrpc:
      MCP_JSON_RPC_VERSION,

    id,

    error: {
      code,

      message,

      ...(data !== undefined
        ? {
            data,
          }
        : {}),
    },
  };

  return jsonResponse(
    body,
    status,
    headers,
  );
}


/**
 * Non-JSON-RPC transport error.
 *
 * Errors that occur before a protocol request can be established remain
 * ordinary HTTP transport failures.
 */
function transportErrorResponse(
  status:
    number,

  code:
    string,

  message:
    string,

  headers:
    Headers,
): Response {
  return jsonResponse(
    {
      error: {
        code,

        message,
      },
    },
    status,
    headers,
  );
}


/**
 * Method-not-allowed response.
 */
function methodNotAllowedResponse(
  allowed:
    readonly string[],

  headers:
    Headers,
): Response {
  const localHeaders =
    new Headers(
      headers,
    );

  localHeaders.set(
    "allow",
    allowed.join(
      ", ",
    ),
  );

  return transportErrorResponse(
    405,
    "method-not-allowed",
    "The request method is not supported by this MCP bridge.",
    localHeaders,
  );
}


/**
 * CORS handling.
 */
function corsHeaders(
  options:
    McpBridgeCorsOptions
    | undefined,

  origin:
    string
    | undefined,
): Headers {
  const headers =
    new Headers();

  headers.set(
    "vary",
    "Origin",
  );

  if (
    options === undefined
  ) {
    return headers;
  }

  const allowed =
    isCorsOriginAllowed(
      options,
      origin,
    );

  if (
    allowed
    && origin !== undefined
  ) {
    const wildcard =
      options.allowOrigins.includes(
        "*",
      );

    headers.set(
      "access-control-allow-origin",
      wildcard
      && options.allowCredentials
        !== true
        ? "*"
        : origin,
    );
  }

  headers.set(
    "access-control-allow-methods",
    (
      options.allowMethods
      ?? [
        "GET",
        "POST",
        "OPTIONS",
      ]
    ).join(
      ", ",
    ),
  );

  headers.set(
    "access-control-allow-headers",
    (
      options.allowHeaders
      ?? [
        "content-type",
        "authorization",
        "x-request-id",
      ]
    ).join(
      ", ",
    ),
  );

  if (
    options.exposeHeaders
    !== undefined
  ) {
    headers.set(
      "access-control-expose-headers",
      options.exposeHeaders.join(
        ", ",
      ),
    );
  }

  if (
    options.allowCredentials === true
  ) {
    headers.set(
      "access-control-allow-credentials",
      "true",
    );
  }

  if (
    options.maxAgeSeconds
    !== undefined
  ) {
    headers.set(
      "access-control-max-age",
      String(
        options.maxAgeSeconds,
      ),
    );
  }

  return headers;
}


function isCorsOriginAllowed(
  options:
    McpBridgeCorsOptions
    | undefined,

  origin:
    string
    | undefined,
): boolean {
  if (
    options === undefined
    || origin === undefined
  ) {
    return true;
  }

  return (
    options.allowOrigins.includes(
      "*",
    )
    || options.allowOrigins.includes(
      origin,
    )
  );
}


/**
 * Construction validation.
 */
function validateOptions(
  value:
    unknown,
): asserts value is CreateMcpBridgeOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw bridgeError(
      "INVALID_MCP_BRIDGE_OPTIONS",
      "MCP bridge options must be an ordinary object.",
    );
  }

  if (
    value.id !== undefined
  ) {
    validateRequiredString(
      value.id,
      "mcpBridge.id",
    );
  }

  assertMcpServer(
    value.server,
  );

  if (
    value.path !== undefined
  ) {
    validatePath(
      value.path,
      "mcpBridge.path",
    );
  }

  if (
    value.healthPath !== undefined
  ) {
    validatePath(
      value.healthPath,
      "mcpBridge.healthPath",
    );
  }

  if (
    value.maxBodyBytes !== undefined
  ) {
    validatePositiveInteger(
      value.maxBodyBytes,
      "mcpBridge.maxBodyBytes",
    );
  }

  if (
    value.cors !== undefined
  ) {
    validateCorsOptions(
      value.cors,
    );
  }

  if (
    value.contextResolver
    !== undefined
    && (
      !isOrdinaryRecord(
        value.contextResolver,
      )
      || typeof value
        .contextResolver
        .resolve !== "function"
    )
  ) {
    throw bridgeError(
      "INVALID_MCP_BRIDGE_CONTEXT_RESOLVER",
      "MCP bridge context resolver is invalid.",
    );
  }

  if (
    value.exposeServerCard
      !== undefined
    && typeof value.exposeServerCard
      !== "boolean"
  ) {
    throw bridgeError(
      "INVALID_MCP_BRIDGE_FIELD",
      "exposeServerCard must be boolean.",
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
 * CORS validation.
 */
function validateCorsOptions(
  value:
    unknown,
): asserts value is McpBridgeCorsOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw bridgeError(
      "INVALID_MCP_BRIDGE_CORS",
      "MCP bridge CORS options must be an ordinary object.",
    );
  }

  validateStringCollection(
    value.allowOrigins,
    "mcpBridge.cors.allowOrigins",
  );

  if (
    value.allowOrigins.length === 0
  ) {
    throw bridgeError(
      "INVALID_MCP_BRIDGE_CORS",
      "MCP bridge CORS requires at least one allowed origin.",
    );
  }

  for (
    const [
      path,
      collection,
    ]
    of [
      [
        "mcpBridge.cors.allowMethods",
        value.allowMethods,
      ],
      [
        "mcpBridge.cors.allowHeaders",
        value.allowHeaders,
      ],
      [
        "mcpBridge.cors.exposeHeaders",
        value.exposeHeaders,
      ],
    ] as const
  ) {
    if (
      collection !== undefined
    ) {
      validateStringCollection(
        collection,
        path,
      );
    }
  }

  if (
    value.allowCredentials
      !== undefined
    && typeof value.allowCredentials
      !== "boolean"
  ) {
    throw bridgeError(
      "INVALID_MCP_BRIDGE_CORS",
      "CORS allowCredentials must be boolean.",
    );
  }

  if (
    value.allowCredentials === true
    && value.allowOrigins.includes(
      "*",
    )
  ) {
    throw bridgeError(
      "INVALID_MCP_BRIDGE_CORS",
      "Credentialed CORS cannot use a wildcard allowed origin.",
    );
  }

  if (
    value.maxAgeSeconds
    !== undefined
  ) {
    validateNonNegativeInteger(
      value.maxAgeSeconds,
      "mcpBridge.cors.maxAgeSeconds",
    );
  }
}


function freezeCorsOptions(
  value:
    McpBridgeCorsOptions,
): McpBridgeCorsOptions {
  validateCorsOptions(
    value,
  );

  return deepFreeze({
    ...value,

    allowOrigins:
      Object.freeze([
        ...value.allowOrigins,
      ]),

    ...(value.allowMethods
      !== undefined
      ? {
          allowMethods:
            Object.freeze([
              ...value.allowMethods,
            ]),
        }
      : {}),

    ...(value.allowHeaders
      !== undefined
      ? {
          allowHeaders:
            Object.freeze([
              ...value.allowHeaders,
            ]),
        }
      : {}),

    ...(value.exposeHeaders
      !== undefined
      ? {
          exposeHeaders:
            Object.freeze([
              ...value.exposeHeaders,
            ]),
        }
      : {}),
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
    throw bridgeError(
      "INVALID_MCP_BRIDGE_CONTEXT",
      "MCP bridge requester must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "mcpBridge.requester.id",
  );

  validateRequiredString(
    value.kind,
    "mcpBridge.requester.kind",
  );

  validateStringCollection(
    value.unknowns,
    "mcpBridge.requester.unknowns",
  );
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
    throw bridgeError(
      "INVALID_MCP_BRIDGE_CONTEXT",
      "MCP bridge attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "mcpBridge.attribution.observerContextId",
  );
}


/**
 * Confirmation validation.
 */
function validateConfirmation(
  value:
    unknown,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw bridgeError(
      "INVALID_MCP_BRIDGE_CONTEXT",
      "MCP bridge confirmation must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.actorId,
    "mcpBridge.confirmation.actorId",
  );

  if (
    typeof value.granted !== "boolean"
  ) {
    throw bridgeError(
      "INVALID_MCP_BRIDGE_CONTEXT",
      "MCP bridge confirmation granted must be boolean.",
    );
  }

  validateRequiredString(
    value.reason,
    "mcpBridge.confirmation.reason",
  );

  validateTimestamp(
    value.recordedAt,
    "mcpBridge.confirmation.recordedAt",
  );
}


/**
 * Runtime.
 */
function validateRuntimeInput(
  value:
    unknown,
): asserts value is Partial<
  McpBridgeRuntime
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
    throw bridgeError(
      "INVALID_MCP_BRIDGE_RUNTIME",
      "MCP bridge runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      McpBridgeRuntime
    >
    | undefined,
): McpBridgeRuntime {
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
    McpBridgeRuntime,

  prefix:
    string,
): string {
  const value =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    value,
    "mcpBridge.runtime.createId",
  );

  return value;
}


/**
 * Error vocabulary.
 */
export type McpBridgeErrorCode =
  | "INVALID_MCP_BRIDGE_OPTIONS"
  | "INVALID_MCP_BRIDGE"
  | "INVALID_MCP_BRIDGE_TYPE"
  | "INVALID_MCP_BRIDGE_CONTEXT_RESOLVER"
  | "INVALID_MCP_BRIDGE_CONTEXT"
  | "INVALID_MCP_BRIDGE_CORS"
  | "INVALID_MCP_BRIDGE_RUNTIME"
  | "INVALID_MCP_BRIDGE_PATH"
  | "MCP_BRIDGE_PATH_CONFLICT"
  | "MCP_BRIDGE_BODY_READ_FAILED"
  | "MCP_BRIDGE_BODY_TOO_LARGE"
  | "MCP_BRIDGE_INVALID_ENCODING"
  | "MCP_BRIDGE_EMPTY_BODY"
  | "MCP_BRIDGE_INVALID_JSON"
  | "INVALID_MCP_BRIDGE_TIMESTAMP"
  | "INVALID_MCP_BRIDGE_NUMBER"
  | "INVALID_MCP_BRIDGE_FIELD"
  | "DUPLICATE_MCP_BRIDGE_VALUE";


export interface McpBridgeErrorOptions {
  readonly code:
    McpBridgeErrorCode;

  readonly message:
    string;

  readonly httpStatus?:
    number;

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
 * Canonical bridge structural/runtime error.
 */
export class McpBridgeError
  extends Error {

  readonly code:
    McpBridgeErrorCode;

  readonly httpStatus:
    number;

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
      McpBridgeErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "McpBridgeError";

    this.code =
      options.code;

    this.httpStatus =
      options.httpStatus
      ?? 500;

    this.rpcCode =
      options.rpcCode
      ?? MCP_ERROR_CODES.internalError;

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


function bridgeError(
  code:
    McpBridgeErrorCode,

  message:
    string,

  httpStatus?:
    number,

  rpcCode?:
    number,

  data?:
    ToolValue,

  path?:
    string,
): McpBridgeError {
  return new McpBridgeError({
    code,
    message,

    ...(httpStatus !== undefined
      ? {
          httpStatus,
        }
      : {}),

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
 * Media-type handling.
 */
function isJsonMediaType(
  value:
    string
    | null,
): boolean {
  if (
    value === null
  ) {
    return false;
  }

  const mediaType =
    value
      .split(
        ";",
        1,
      )[0]
      ?.trim()
      .toLowerCase();

  return (
    mediaType === "application/json"
    || mediaType?.endsWith(
      "+json",
    ) === true
  );
}


/**
 * Content-length handling.
 */
function parseContentLength(
  value:
    string
    | null,
): number
  | undefined {
  if (
    value === null
  ) {
    return undefined;
  }

  if (
    !/^\d+$/.test(
      value,
    )
  ) {
    throw bridgeError(
      "INVALID_MCP_BRIDGE_FIELD",
      "Content-Length must be a non-negative integer.",
      400,
      MCP_ERROR_CODES.invalidRequest,
    );
  }

  const parsed =
    Number(
      value,
    );

  if (
    !Number.isSafeInteger(
      parsed,
    )
  ) {
    throw bridgeError(
      "INVALID_MCP_BRIDGE_NUMBER",
      "Content-Length exceeds the supported integer range.",
      400,
      MCP_ERROR_CODES.invalidRequest,
    );
  }

  return parsed;
}


/**
 * Extract an ID from an invalid request where possible.
 */
function extractRequestId(
  value:
    unknown,
): string
  | number
  | null {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    return null;
  }

  return (
    typeof value.id === "string"
    || typeof value.id === "number"
  )
    ? value.id
    : null;
}


/**
 * Path handling.
 */
function normalizePath(
  value:
    string,
): string {
  validatePath(
    value,
    "mcpBridge.path",
  );

  if (
    value === "/"
  ) {
    return value;
  }

  return value.replace(
    /\/+$/,
    "",
  );
}


function validatePath(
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
    !value.startsWith(
      "/",
    )
    || value.includes(
      "?"
    )
    || value.includes(
      "#"
    )
  ) {
    throw bridgeError(
      "INVALID_MCP_BRIDGE_PATH",
      `${path} must be an absolute URL path without query or fragment.`,
      undefined,
      undefined,
      undefined,
      path,
    );
  }
}


/**
 * Shared structural helpers.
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
    throw bridgeError(
      "INVALID_MCP_BRIDGE_FIELD",
      `${path} must be an array.`,
      undefined,
      undefined,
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
      throw bridgeError(
        "DUPLICATE_MCP_BRIDGE_VALUE",
        `${path} contains duplicate values.`,
        undefined,
        undefined,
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
    throw bridgeError(
      "INVALID_MCP_BRIDGE_FIELD",
      `${path} cannot be empty.`,
      undefined,
      undefined,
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
    throw bridgeError(
      "INVALID_MCP_BRIDGE_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      undefined,
      undefined,
      undefined,
      path,
    );
  }
}


function validatePositiveInteger(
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
    || value < 1
  ) {
    throw bridgeError(
      "INVALID_MCP_BRIDGE_NUMBER",
      `${path} must be a positive safe integer.`,
      undefined,
      undefined,
      undefined,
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
    throw bridgeError(
      "INVALID_MCP_BRIDGE_NUMBER",
      `${path} must be a non-negative safe integer.`,
      undefined,
      undefined,
      undefined,
      path,
    );
  }
}


function errorMessage(
  value:
    unknown,

  fallback:
    string,
): string {
  if (
    value instanceof Error
    && value.message.trim().length > 0
  ) {
    return value.message;
  }

  if (
    typeof value === "string"
    && value.trim().length > 0
  ) {
    return value;
  }

  return fallback;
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
