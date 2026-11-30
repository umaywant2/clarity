/**
 * NIMMS / SAI
 * HTTP API router.
 *
 * The router is a transport boundary.
 *
 * Responsibilities:
 *
 *   - normalize HTTP methods and paths;
 *   - match routes;
 *   - dispatch requests to route handlers;
 *   - enforce declared route methods;
 *   - enforce JSON content types when required;
 *   - preserve correlation identifiers;
 *   - normalize route failures into application errors;
 *   - produce stable 404 / 405 responses.
 *
 * The router MUST NOT:
 *
 *   - verify authority;
 *   - classify risk;
 *   - execute SAI operators;
 *   - mutate structural memory;
 *   - call a model directly;
 *   - infer consequence level;
 *   - create lineage;
 *   - grant capability.
 *
 * Intended path:
 *
 *   HTTP
 *     ↓
 *   Router
 *     ↓
 *   Route handler
 *     ↓
 *   ApplicationContext
 *     ↓
 *   OpenIAM
 *     ↓
 *   OpenRisk
 *     ↓
 *   SAI
 *     ↓
 *   OpenData
 */

import type {
  ApplicationEnvironment,
  ApplicationRuntime,
} from "../app/application";

import {
  createApplicationError,
  normalizeApplicationError,
  serializeApplicationError,
  type ApplicationError,
} from "../app/errors";


/**
 * HTTP methods admitted by the NIMMS API router.
 *
 * OPTIONS is handled by adapters or explicit routes when required.
 */
export type HttpMethod =
  | "GET"
  | "POST"
  | "PUT"
  | "PATCH"
  | "DELETE"
  | "HEAD"
  | "OPTIONS";


/**
 * Route-level content policy.
 */
export type RequestContent =
  | "none"
  | "json"
  | "any";


/**
 * Immutable route definition.
 */
export interface RouteDefinition {
  /**
   * Human-readable route identifier.
   *
   * Example:
   *
   *   health
   *   observe
   *   state.get
   */
  readonly id: string;

  readonly method: HttpMethod;

  /**
   * Route pattern.
   *
   * Supported syntax:
   *
   *   /health
   *   /v1/state/:id
   *   /v1/lineage/:id
   *
   * Wildcards are intentionally not supported in the initial router.
   */
  readonly path: string;

  /**
   * Declared request-body policy.
   *
   * Defaults to "none".
   */
  readonly content?: RequestContent;

  readonly handler: RouteHandler;
}


/**
 * Request passed to a route handler.
 *
 * Route handlers receive normalized transport information without
 * needing to know how route matching occurred.
 */
export interface RouteRequest {
  readonly request: Request;
  readonly url: URL;

  readonly routeId: string;
  readonly method: HttpMethod;

  readonly params: Readonly<
    Record<string, string>
  >;

  readonly correlationId: string;

  readonly env: ApplicationEnvironment;
  readonly runtime: ApplicationRuntime;
}


/**
 * Route handler contract.
 */
export type RouteHandler = (
  request: RouteRequest,
) => Response | Promise<Response>;


/**
 * Router contract consumed by bootstrap/application.
 */
export interface ApiRouter {
  fetch(
    request: Request,
    env: ApplicationEnvironment,
    runtime: ApplicationRuntime,
  ): Promise<Response>;
}


/**
 * Router construction options.
 */
export interface RouterOptions {
  readonly routes?: readonly RouteDefinition[];

  /**
   * Optional transport prefix.
   *
   * Example:
   *
   *   /api
   *
   * The default is no prefix.
   */
  readonly basePath?: string;
}


/**
 * Internal compiled route.
 */
interface CompiledRoute {
  readonly definition: RouteDefinition;
  readonly segments: readonly RouteSegment[];
}


type RouteSegment =
  | {
      readonly type: "literal";
      readonly value: string;
    }
  | {
      readonly type: "parameter";
      readonly name: string;
    };


/**
 * Result of matching an individual route.
 */
interface RouteMatch {
  readonly route: CompiledRoute;

  readonly params: Readonly<
    Record<string, string>
  >;
}


/**
 * JSON-compatible transport error representation.
 */
interface RouterErrorResponse {
  readonly error: {
    readonly code: string;
    readonly category: string;
    readonly message: string;
    readonly retryable: boolean;

    readonly details?: Readonly<
      Record<
        string,
        string
        | number
        | boolean
        | null
        | readonly (
            string
            | number
            | boolean
            | null
          )[]
      >
    >;
  };

  readonly correlation_id: string;
}


/**
 * Create an immutable API router.
 */
export function createRouter(
  options: RouterOptions = {},
): ApiRouter {
  const basePath =
    normalizeBasePath(
      options.basePath
      ?? "",
    );

  const compiledRoutes =
    Object.freeze(
      (options.routes ?? []).map(
        compileRoute,
      ),
    );

  ensureUniqueRoutes(compiledRoutes);

  return Object.freeze({
    async fetch(
      request: Request,
      env: ApplicationEnvironment,
      runtime: ApplicationRuntime,
    ): Promise<Response> {
      const correlationId =
        getCorrelationId(request);

      try {
        const method =
          normalizeMethod(
            request.method,
          );

        const url =
          new URL(request.url);

        const pathname =
          removeBasePath(
            normalizePath(url.pathname),
            basePath,
          );

        if (pathname === null) {
          return errorResponse(
            createApplicationError(
              "NOT_FOUND",
              "The requested resource was not found.",
            ),
            correlationId,
          );
        }

        const pathMatches =
          findPathMatches(
            compiledRoutes,
            pathname,
          );

        if (pathMatches.length === 0) {
          return errorResponse(
            createApplicationError(
              "NOT_FOUND",
              "The requested resource was not found.",
            ),
            correlationId,
          );
        }

        const match =
          pathMatches.find(
            candidate =>
              candidate.route.definition.method
              === method,
          );

        if (match === undefined) {
          const allowedMethods =
            getAllowedMethods(
              pathMatches,
            );

          return methodNotAllowedResponse(
            correlationId,
            allowedMethods,
          );
        }

        enforceContentPolicy(
          request,
          match.route.definition,
        );

        const routeRequest:
          RouteRequest = Object.freeze({
            request,
            url,

            routeId:
              match.route.definition.id,

            method,

            params:
              match.params,

            correlationId,

            env,
            runtime,
          });

        const response =
          await match.route.definition.handler(
            routeRequest,
          );

        return normalizeRouteResponse(
          response,
          correlationId,
        );
      } catch (error: unknown) {
        return errorResponse(
          normalizeApplicationError(error),
          correlationId,
        );
      }
    },
  });
}


/**
 * Convenience helper for declaring routes.
 *
 * This performs definition validation before router construction.
 */
export function defineRoute(
  definition: RouteDefinition,
): RouteDefinition {
  validateRouteDefinition(definition);

  return Object.freeze({
    ...definition,
  });
}


/**
 * Compile a route definition into matchable segments.
 */
function compileRoute(
  definition: RouteDefinition,
): CompiledRoute {
  validateRouteDefinition(definition);

  const path =
    normalizePath(
      definition.path,
    );

  const rawSegments =
    splitPath(path);

  const parameterNames =
    new Set<string>();

  const segments =
    rawSegments.map(
      (segment): RouteSegment => {
        if (segment.startsWith(":")) {
          const name =
            segment.slice(1);

          if (!isValidParameterName(name)) {
            throw new RouterConfigurationError(
              "INVALID_ROUTE_PARAMETER",
              `Invalid route parameter "${segment}" in ${definition.id}.`,
            );
          }

          if (parameterNames.has(name)) {
            throw new RouterConfigurationError(
              "DUPLICATE_ROUTE_PARAMETER",
              `Route ${definition.id} declares parameter "${name}" more than once.`,
            );
          }

          parameterNames.add(name);

          return Object.freeze({
            type: "parameter" as const,
            name,
          });
        }

        return Object.freeze({
          type: "literal" as const,
          value: segment,
        });
      },
    );

  return Object.freeze({
    definition:
      Object.freeze({
        ...definition,
        path,
      }),

    segments:
      Object.freeze(segments),
  });
}


/**
 * Find every route whose path matches the request.
 *
 * Method selection occurs afterward so the router can distinguish
 * 404 from 405.
 */
function findPathMatches(
  routes: readonly CompiledRoute[],
  pathname: string,
): readonly RouteMatch[] {
  const requestSegments =
    splitPath(pathname);

  const matches: RouteMatch[] = [];

  for (const route of routes) {
    if (
      route.segments.length
      !== requestSegments.length
    ) {
      continue;
    }

    const params:
      Record<string, string> = {};

    let matched = true;

    for (
      let index = 0;
      index < route.segments.length;
      index += 1
    ) {
      const routeSegment =
        route.segments[index];

      const requestSegment =
        requestSegments[index];

      if (
        routeSegment === undefined
        || requestSegment === undefined
      ) {
        matched = false;
        break;
      }

      if (
        routeSegment.type
        === "literal"
      ) {
        if (
          routeSegment.value
          !== requestSegment
        ) {
          matched = false;
          break;
        }

        continue;
      }

      params[routeSegment.name] =
        decodePathSegment(
          requestSegment,
        );
    }

    if (matched) {
      matches.push(
        Object.freeze({
          route,

          params:
            Object.freeze(params),
        }),
      );
    }
  }

  return Object.freeze(matches);
}


/**
 * Content-type validation is transport-level only.
 *
 * JSON syntax and schema validation belong to the relevant route
 * handler or request-schema layer.
 */
function enforceContentPolicy(
  request: Request,
  route: RouteDefinition,
): void {
  const content =
    route.content
    ?? "none";

  if (content !== "json") {
    return;
  }

  const contentLength =
    request.headers.get(
      "content-length",
    );

  const hasDeclaredBody =
    contentLength !== null
    && contentLength !== "0";

  const contentType =
    request.headers.get(
      "content-type",
    );

  /*
   * A JSON route without a declared Content-Length can still contain a
   * body when transfer semantics are handled by the runtime.
   *
   * Requiring application/json here is therefore simpler and safer
   * than trying to infer body presence by consuming the stream.
   */
  if (
    contentType === null
    && hasDeclaredBody
  ) {
    throw createApplicationError(
      "INVALID_CONTENT_TYPE",
      "This route requires application/json.",
    );
  }

  if (
    contentType !== null
    && !isJsonContentType(
      contentType
    )
  ) {
    throw createApplicationError(
      "INVALID_CONTENT_TYPE",
      "This route requires application/json.",
    );
  }
}


/**
 * Attach transport headers without overwriting a handler's existing
 * response body, status, or content type.
 */
function normalizeRouteResponse(
  response: Response,
  correlationId: string,
): Response {
  const headers =
    new Headers(
      response.headers,
    );

  if (
    !headers.has(
      "x-correlation-id",
    )
  ) {
    headers.set(
      "x-correlation-id",
      correlationId,
    );
  }

  if (
    !headers.has(
      "x-content-type-options",
    )
  ) {
    headers.set(
      "x-content-type-options",
      "nosniff",
    );
  }

  return new Response(
    response.body,
    {
      status:
        response.status,

      statusText:
        response.statusText,

      headers,
    },
  );
}


/**
 * Serialize an application error at the HTTP boundary.
 */
function errorResponse(
  error: ApplicationError,
  correlationId: string,
): Response {
  const serialized =
    serializeApplicationError(
      error,
      correlationId,
    );

  return jsonResponse(
    serialized.body,
    serialized.status,
    correlationId,
  );
}


/**
 * Produce a 405 response with an Allow header.
 */
function methodNotAllowedResponse(
  correlationId: string,
  allowedMethods: readonly HttpMethod[],
): Response {
  const error =
    createApplicationError(
      "METHOD_NOT_ALLOWED",
      "The requested method is not allowed for this resource.",
      {
        details: {
          allowed_methods:
            allowedMethods,
        },
      },
    );

  const serialized =
    serializeApplicationError(
      error,
      correlationId,
    );

  const response =
    jsonResponse(
      serialized.body,
      serialized.status,
      correlationId,
    );

  const headers =
    new Headers(
      response.headers,
    );

  headers.set(
    "allow",
    allowedMethods.join(", "),
  );

  return new Response(
    response.body,
    {
      status:
        response.status,

      headers,
    },
  );
}


/**
 * Generic JSON response helper for router-owned responses.
 */
function jsonResponse(
  body: RouterErrorResponse | object,
  status: number,
  correlationId: string,
): Response {
  return new Response(
    JSON.stringify(body, null, 2),
    {
      status,

      headers: {
        "content-type":
          "application/json; charset=utf-8",

        "cache-control":
          "no-store",

        "x-content-type-options":
          "nosniff",

        "x-correlation-id":
          correlationId,
      },
    },
  );
}


/**
 * Route-definition validation.
 */
function validateRouteDefinition(
  definition: RouteDefinition,
): void {
  validateRequiredString(
    definition.id,
    "route.id",
  );

  if (
    !definition.path.startsWith(
      "/",
    )
  ) {
    throw new RouterConfigurationError(
      "INVALID_ROUTE_PATH",
      `Route ${definition.id} must begin with "/".`,
    );
  }

  if (
    definition.path.includes(
      "?"
    )
    || definition.path.includes("#")
  ) {
    throw new RouterConfigurationError(
      "INVALID_ROUTE_PATH",
      `Route ${definition.id} cannot contain a query string or fragment.`,
    );
  }

  if (
    typeof definition.handler
    !== "function"
  ) {
    throw new RouterConfigurationError(
      "INVALID_ROUTE_HANDLER",
      `Route ${definition.id} does not define a handler.`,
    );
  }
}


/**
 * Prevent ambiguous route registrations.
 *
 * Parameter names do not distinguish two otherwise identical patterns.
 *
 * Example:
 *
 *   GET /v1/state/:id
 *   GET /v1/state/:stateId
 *
 * are the same route shape and therefore conflict.
 */
function ensureUniqueRoutes(
  routes: readonly CompiledRoute[],
): void {
  const seen =
    new Set<string>();

  for (const route of routes) {
    const signature =
      createRouteSignature(
        route,
      );

    if (seen.has(signature)) {
      throw new RouterConfigurationError(
        "DUPLICATE_ROUTE",
        `Duplicate route registration: ${route.definition.method} ${route.definition.path}`,
      );
    }

    seen.add(signature);
  }
}


function createRouteSignature(
  route: CompiledRoute,
): string {
  const pattern =
    route.segments
      .map(
        segment =>
          segment.type
          === "literal"
            ? segment.value
            : ":",
      )
      .join("/");

  return `${route.definition.method}/${pattern}`;
}


/**
 * Return sorted unique allowed methods.
 */
function getAllowedMethods(
  matches: readonly RouteMatch[],
): readonly HttpMethod[] {
  const methods =
    new Set<HttpMethod>();

  for (const match of matches) {
    methods.add(
      match.route.definition.method,
    );
  }

  return Object.freeze(
    [...methods].sort(),
  );
}


function normalizeMethod(
  method: string,
): HttpMethod {
  const normalized =
    method.toUpperCase();

  switch (normalized) {
    case "GET":
    case "POST":
    case "PUT":
    case "PATCH":
    case "DELETE":
    case "HEAD":
    case "OPTIONS":
      return normalized;

    default:
      throw createApplicationError(
        "METHOD_NOT_ALLOWED",
        "The requested HTTP method is not supported.",
      );
  }
}


/**
 * Normalize paths while preserving case.
 *
 * Path identity remains case-sensitive.
 */
function normalizePath(
  path: string,
): string {
  if (path.length === 0) {
    return "/";
  }

  const leading =
    path.startsWith("/")
      ? path
      : `/${path}`;

  if (
    leading.length > 1
    && leading.endsWith("/")
  ) {
    return leading.replace(
      /\/+$/,
      "",
    );
  }

  return leading;
}


function normalizeBasePath(
  path: string,
): string {
  if (
    path === ""
    || path === "/"
  ) {
    return "";
  }

  return normalizePath(path);
}


/**
 * Remove the configured transport prefix.
 *
 * Returns null when the request sits outside the router's boundary.
 */
function removeBasePath(
  pathname: string,
  basePath: string,
): string | null {
  if (basePath === "") {
    return pathname;
  }

  if (pathname === basePath) {
    return "/";
  }

  const prefix =
    `${basePath}/`;

  if (
    !pathname.startsWith(
      prefix,
    )
  ) {
    return null;
  }

  return pathname.slice(
    basePath.length,
  );
}


function splitPath(
  path: string,
): readonly string[] {
  if (path === "/") {
    return Object.freeze([]);
  }

  return Object.freeze(
    path
      .split("/")
      .filter(
        segment =>
          segment.length > 0,
      ),
  );
}


function decodePathSegment(
  segment: string,
): string {
  try {
    return decodeURIComponent(
      segment,
    );
  } catch {
    throw createApplicationError(
      "INVALID_REQUEST",
      "The request path contains invalid encoding.",
    );
  }
}


function isValidParameterName(
  value: string,
): boolean {
  return /^[A-Za-z][A-Za-z0-9_]*$/.test(
    value,
  );
}


function isJsonContentType(
  value: string,
): boolean {
  const mediaType =
    value
      .split(";", 1)[0]
      ?.trim()
      .toLowerCase();

  if (
    mediaType
    === "application/json"
  ) {
    return true;
  }

  return (
    mediaType?.startsWith(
      "application/",
    )
    === true
    && mediaType.endsWith(
      "+json",
    )
  );
}


/**
 * Correlation handling is duplicated deliberately at the transport
 * seam for now.
 *
 * Once request middleware is installed, correlation ownership can move
 * into src/api/middleware/correlation.ts.
 */
function getCorrelationId(
  request: Request,
): string {
  const supplied =
    request.headers.get(
      "x-correlation-id",
    );

  if (
    supplied !== null
    && isValidCorrelationId(
      supplied,
    )
  ) {
    return supplied;
  }

  return crypto.randomUUID();
}


function isValidCorrelationId(
  value: string,
): boolean {
  return (
    value.length > 0
    && value.length <= 128
    && /^[A-Za-z0-9._:-]+$/.test(
      value,
    )
  );
}


function validateRequiredString(
  value: string,
  field: string,
): void {
  if (
    value.trim().length
    === 0
  ) {
    throw new RouterConfigurationError(
      "EMPTY_ROUTE_VALUE",
      `${field} cannot be empty.`,
    );
  }
}


/**
 * RouterConfigurationError means the application was assembled with
 * an invalid HTTP route graph.
 *
 * It is a bootstrap/configuration problem, not a caller error and not
 * an SAI structural result.
 */
export class RouterConfigurationError extends Error {
  readonly code: string;

  constructor(
    code: string,
    message: string,
  ) {
    super(message);

    this.name =
      "RouterConfigurationError";

    this.code =
      code;
  }
}
