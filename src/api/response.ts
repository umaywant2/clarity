/**
 * NIMMS / SAI
 * HTTP response boundary.
 *
 * This module owns the representation of HTTP responses emitted by
 * the API layer.
 *
 * Responsibilities:
 *
 *   - serialize JSON responses consistently;
 *   - serialize application errors;
 *   - preserve correlation identifiers;
 *   - provide stable security/cache headers;
 *   - support empty responses;
 *   - support method-specific headers such as Allow;
 *   - prevent accidental serialization failures from escaping;
 *
 * This module MUST NOT:
 *
 *   - classify authority;
 *   - classify risk;
 *   - interpret SAI state;
 *   - decide whether an operation succeeded structurally;
 *   - mutate lineage;
 *   - call persistence;
 *   - call tools;
 *   - call models.
 *
 * Structural distinction:
 *
 *   SAI result
 *       !=
 *   HTTP representation
 *
 * A route decides what its result means.
 * This module decides how that result crosses HTTP.
 */

import {
  normalizeApplicationError,
  toApplicationErrorBody,
  type ApplicationError,
} from "../app/errors";


/**
 * Headers emitted on JSON/API responses unless explicitly overridden.
 */
const DEFAULT_HEADERS =
  Object.freeze({
    "cache-control": "no-store",
    "content-type":
      "application/json; charset=utf-8",
    "x-content-type-options": "nosniff",
  });


/**
 * JSON values accepted by the response boundary.
 *
 * Interfaces and other typed records remain usable because
 * jsonResponse() accepts unknown and validates through JSON.stringify.
 *
 * This type is exported for route contracts that want an explicit
 * JSON-safe representation.
 */
export type JsonValue =
  | null
  | boolean
  | number
  | string
  | readonly JsonValue[]
  | {
      readonly [
        key: string
      ]: JsonValue;
    };


/**
 * Options shared by response builders.
 */
export interface ResponseOptions {
  readonly status?: number;

  readonly correlationId:
    string;

  readonly headers?:
    HeadersInit;
}


/**
 * Options for successful JSON responses.
 */
export interface JsonResponseOptions
  extends ResponseOptions {

  /**
   * Successful JSON responses default to 200.
   */
  readonly status?: number;
}


/**
 * Options for responses with no body.
 */
export interface EmptyResponseOptions
  extends ResponseOptions {

  /**
   * Empty responses default to 204.
   */
  readonly status?: number;
}


/**
 * Optional metadata envelope for API results.
 *
 * Routes are not required to use this envelope, but it gives
 * structural endpoints a consistent representation when appropriate.
 */
export interface ApiResult<T> {
  readonly data: T;

  readonly meta: {
    readonly correlation_id:
      string;
  };
}


/**
 * Create a successful API result envelope.
 *
 * Correlation metadata is represented both in the response header and
 * in the body so exported/captured responses retain their operation
 * identifier.
 */
export function apiResult<T>(
  data: T,
  correlationId: string,
): ApiResult<T> {
  validateCorrelationId(
    correlationId,
  );

  return deepFreeze({
    data,

    meta: {
      correlation_id:
        correlationId,
    },
  });
}


/**
 * Create a JSON HTTP response.
 *
 * This function is transport-only. Supplying status 200 does not mean
 * a structural result was accepted or stabilized.
 */
export function jsonResponse(
  body: unknown,
  options: JsonResponseOptions,
): Response {
  validateCorrelationId(
    options.correlationId,
  );

  const status =
    options.status
    ?? 200;

  validateSuccessOrErrorStatus(
    status,
  );

  let serialized: string;

  try {
    serialized =
      JSON.stringify(
        body,
        null,
        2,
      );
  } catch (error: unknown) {
    /*
     * JSON serialization failures are application/runtime failures.
     *
     * Do not expose object contents or the original serialization
     * error to the caller.
     */
    return internalSerializationFailure(
      options.correlationId,
      error,
    );
  }

  /*
   * JSON.stringify(undefined) returns undefined rather than a string.
   * Treat that as an invalid representation rather than silently
   * emitting an empty successful response.
   */
  if (serialized === undefined) {
    return internalSerializationFailure(
      options.correlationId,
      new TypeError(
        "Response body is not JSON serializable.",
      ),
    );
  }

  const headers =
    createHeaders(
      options.correlationId,
      options.headers,
    );

  return new Response(
    serialized,
    {
      status,
      headers,
    },
  );
}


/**
 * Convenience response for successful API data.
 */
export function ok<T>(
  data: T,
  correlationId: string,
  headers?: HeadersInit,
): Response {
  return jsonResponse(
    apiResult(
      data,
      correlationId,
    ),
{
  status: 200,
  correlationId,
  ...(headers !== undefined
    ? { headers }
    : {}),
},
  );
}


/**
 * JSON response for a newly created resource.
 */
export function created<T>(
  data: T,
  correlationId: string,
  options: {
    readonly location?: string;
    readonly headers?: HeadersInit;
  } = {},
): Response {
  const headers =
    new Headers(
      options.headers,
    );

  if (
    options.location !== undefined
  ) {
    validateHeaderValue(
      options.location,
      "location",
    );

    headers.set(
      "location",
      options.location,
    );
  }

  return jsonResponse(
    apiResult(
      data,
      correlationId,
    ),
    {
      status: 201,
      correlationId,
      headers,
    },
  );
}


/**
 * Create a response without a body.
 *
 * Useful for successful DELETE operations or transport-level
 * acknowledgments where no representation is required.
 */
export function emptyResponse(
  options: EmptyResponseOptions,
): Response {
  validateCorrelationId(
    options.correlationId,
  );

  const status =
    options.status
    ?? 204;

  validateEmptyResponseStatus(
    status,
  );

  const headers =
    createHeaders(
      options.correlationId,
      options.headers,
      {
        includeContentType: false,
      },
    );

  return new Response(
    null,
    {
      status,
      headers,
    },
  );
}


/**
 * Serialize a canonical ApplicationError.
 */
export function applicationErrorResponse(
  error: ApplicationError,
  correlationId: string,
  headers?: HeadersInit,
): Response {
  validateCorrelationId(
    correlationId,
  );

  const body =
    toApplicationErrorBody(
      error,
      correlationId,
    );

  return jsonResponse(
    body,
{
  status:
    error.status,

  correlationId,

  ...(headers !== undefined
    ? { headers }
    : {}),
},
  );
}


/**
 * Normalize and serialize an arbitrary thrown value.
 *
 * Route dispatch may safely pass unknown failures here.
 */
export function errorResponse(
  error: unknown,
  correlationId: string,
  headers?: HeadersInit,
): Response {
  const normalized =
    normalizeApplicationError(
      error,
    );

  return applicationErrorResponse(
    normalized,
    correlationId,
    headers,
  );
}


/**
 * Specialized 405 representation.
 *
 * The error itself should already carry METHOD_NOT_ALLOWED semantics.
 * This helper owns only the HTTP Allow representation.
 */
export function methodNotAllowedResponse(
  error: ApplicationError,
  correlationId: string,
  allowedMethods: readonly string[],
): Response {
  const methods =
    normalizeAllowedMethods(
      allowedMethods,
    );

  const headers =
    new Headers();

  headers.set(
    "allow",
    methods.join(", "),
  );

  return applicationErrorResponse(
    error,
    correlationId,
    headers,
  );
}


/**
 * Create standard headers.
 *
 * Caller-supplied headers may add or replace ordinary representation
 * headers, but the correlation ID and nosniff protections remain
 * canonical.
 */
function createHeaders(
  correlationId: string,
  supplied?: HeadersInit,
  options: {
    readonly includeContentType?: boolean;
  } = {},
): Headers {
  const headers =
    new Headers();

  headers.set(
    "cache-control",
    DEFAULT_HEADERS[
      "cache-control"
    ],
  );

  if (
    options.includeContentType
    !== false
  ) {
    headers.set(
      "content-type",
      DEFAULT_HEADERS[
        "content-type"
      ],
    );
  }

  headers.set(
    "x-content-type-options",
    DEFAULT_HEADERS[
      "x-content-type-options"
    ],
  );

  if (supplied !== undefined) {
    const suppliedHeaders =
      new Headers(supplied);

    suppliedHeaders.forEach(
      (value, key) => {
        validateHeaderValue(
          value,
          key,
        );

        headers.set(
          key,
          value,
        );
      },
    );
  }

  /*
   * Canonical boundary headers are applied after supplied headers so
   * route handlers cannot accidentally replace them.
   */
  headers.set(
    "x-correlation-id",
    correlationId,
  );

  headers.set(
    "x-content-type-options",
    "nosniff",
  );

  return headers;
}


/**
 * Serialization failures require a particularly defensive path.
 *
 * Avoid recursively calling jsonResponse(), since the original
 * failure occurred during JSON serialization.
 */
function internalSerializationFailure(
  correlationId: string,
  _cause: unknown,
): Response {
  const body =
    [
      "{",
      '  "error": {',
      '    "code": "INTERNAL_ERROR",',
      '    "category": "runtime",',
      '    "message": "The operation could not be completed.",',
      '    "retryable": false',
      "  },",
      `  "correlation_id": ${JSON.stringify(correlationId)}`,
      "}",
    ].join("\n");

  const headers =
    createHeaders(
      correlationId,
    );

  return new Response(
    body,
    {
      status: 500,
      headers,
    },
  );
}


/**
 * Normalize an Allow header.
 */
function normalizeAllowedMethods(
  methods: readonly string[],
): readonly string[] {
  const normalized =
    new Set<string>();

  for (const method of methods) {
    const value =
      method
        .trim()
        .toUpperCase();

    if (
      !isHttpMethod(value)
    ) {
      throw new ResponseConfigurationError(
        "INVALID_ALLOWED_METHOD",
        `Invalid HTTP method "${method}" in Allow response.`,
      );
    }

    normalized.add(value);
  }

  if (normalized.size === 0) {
    throw new ResponseConfigurationError(
      "EMPTY_ALLOWED_METHODS",
      "A method-not-allowed response requires at least one allowed method.",
    );
  }

  return Object.freeze(
    [...normalized].sort(),
  );
}


function isHttpMethod(
  value: string,
): boolean {
  switch (value) {
    case "GET":
    case "POST":
    case "PUT":
    case "PATCH":
    case "DELETE":
    case "HEAD":
    case "OPTIONS":
      return true;

    default:
      return false;
  }
}


/**
 * Validate status codes admitted by jsonResponse().
 */
function validateSuccessOrErrorStatus(
  status: number,
): void {
  if (
    !Number.isInteger(status)
    || status < 200
    || status > 599
  ) {
    throw new ResponseConfigurationError(
      "INVALID_RESPONSE_STATUS",
      "JSON response status must be an HTTP status between 200 and 599.",
    );
  }

  if (
    status === 204
    || status === 205
    || status === 304
  ) {
    throw new ResponseConfigurationError(
      "BODY_NOT_ALLOWED",
      `HTTP ${status} must not be emitted by jsonResponse().`,
    );
  }
}


/**
 * Empty responses are deliberately limited to statuses where an empty
 * representation is reasonable for this API.
 */
function validateEmptyResponseStatus(
  status: number,
): void {
  if (
    !Number.isInteger(status)
    || status < 200
    || status > 599
  ) {
    throw new ResponseConfigurationError(
      "INVALID_RESPONSE_STATUS",
      "Empty response status must be an HTTP status between 200 and 599.",
    );
  }
}


/**
 * Header-value validation protects against accidental newline/control
 * character injection in application-created headers.
 */
function validateHeaderValue(
  value: string,
  field: string,
): void {
  if (
    /[\r\n]/.test(value)
  ) {
    throw new ResponseConfigurationError(
      "INVALID_HEADER_VALUE",
      `Header "${field}" contains an invalid newline.`,
    );
  }
}


/**
 * Correlation IDs are reflected into response headers and bodies.
 */
function validateCorrelationId(
  value: string,
): void {
  if (
    value.length === 0
    || value.length > 128
    || !/^[A-Za-z0-9._:-]+$/.test(
      value,
    )
  ) {
    throw new ResponseConfigurationError(
      "INVALID_CORRELATION_ID",
      "Invalid correlation identifier.",
    );
  }
}


/**
 * ResponseConfigurationError represents an invalid attempt to build an
 * HTTP representation.
 *
 * It is not:
 *
 *   - an SAI structural conflict;
 *   - an OpenIAM denial;
 *   - an OpenRisk gate;
 *   - an epistemic uncertainty;
 *   - a model failure.
 */
export class ResponseConfigurationError
  extends Error {

  readonly code: string;

  constructor(
    code: string,
    message: string,
  ) {
    super(message);

    this.name =
      "ResponseConfigurationError";

    this.code =
      code;
  }
}


/**
 * Freeze ordinary application-owned response records.
 */
function deepFreeze<T>(
  value: T,
): T {
  if (
    value === null
    || typeof value !== "object"
  ) {
    return value;
  }

  const prototype =
    Object.getPrototypeOf(value);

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
      value as Record<string, unknown>,
    )
  ) {
    deepFreeze(child);
  }

  return Object.freeze(value);
}
