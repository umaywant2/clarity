/**
 * NIMMS / SAI
 * Request-validation middleware.
 *
 * Validation answers:
 *
 *   "Does the incoming transport data conform to the declared
 *    structural contract?"
 *
 * It does NOT answer:
 *
 *   - whether the submitted material is true;
 *   - whether evidence is sufficient;
 *   - whether the caller is authenticated;
 *   - whether the caller has authority;
 *   - whether a regime transition is acceptable;
 *   - whether OpenRisk permits the operation;
 *   - whether an SAI candidate should be accepted;
 *   - whether model-generated content is trustworthy.
 *
 * Intended boundary:
 *
 *   HTTP request
 *       ↓
 *   transport parsing
 *       ↓
 *   schema validation
 *       ↓
 *   validated request data
 *       ↓
 *   ApplicationContext
 *       ↓
 *   authenticate / authorize
 *       ↓
 *   regime / OpenRisk
 *       ↓
 *   SAI operator
 *
 * Core invariant:
 *
 *   structurally valid != epistemically true
 *   schema acceptance   != authority
 *   parse success       != operational approval
 */

import {
  z,
  type ZodIssue,
  type ZodType,
} from "zod";

import {
  createApplicationError,
} from "../../app/errors";

import type {
  RouteRequest,
} from "../router";


/**
 * Maximum JSON request-body size admitted by default.
 *
 * Routes handling larger attributable artifacts should place their
 * content in evidence/object storage rather than silently increasing
 * the ordinary API request boundary.
 */
export const DEFAULT_MAXIMUM_BODY_BYTES =
  256 * 1024;


/**
 * Sources from which route data may be validated.
 */
export type ValidationSource =
  | "body"
  | "params"
  | "query"
  | "headers";


/**
 * Declarative schema collection for one route.
 *
 * Each schema is optional. Only declared sources are parsed and
 * validated.
 */
export interface RequestSchemas<
  TBody = unknown,
  TParams = unknown,
  TQuery = unknown,
  THeaders = unknown,
> {
  readonly body?:
    ZodType<TBody>;

  readonly params?:
    ZodType<TParams>;

  readonly query?:
    ZodType<TQuery>;

  readonly headers?:
    ZodType<THeaders>;
}


/**
 * Canonical validated request result.
 *
 * Undeclared sources remain undefined rather than being interpreted
 * implicitly.
 */
export interface ValidatedRequest<
  TBody = undefined,
  TParams = undefined,
  TQuery = undefined,
  THeaders = undefined,
> {
  readonly route:
    RouteRequest;

  readonly body:
    TBody;

  readonly params:
    TParams;

  readonly query:
    TQuery;

  readonly headers:
    THeaders;
}


/**
 * Middleware configuration.
 */
export interface ValidationOptions {
  /**
   * Maximum accepted request-body size.
   */
  readonly maximumBodyBytes?:
    number;

  /**
   * Whether an empty request body is accepted when a body schema is
   * declared.
   *
   * Defaults to false.
   */
  readonly allowEmptyBody?:
    boolean;

  /**
   * Whether duplicate query parameters are preserved as arrays.
   *
   * Defaults to true.
   *
   * Example:
   *
   *   ?tag=a&tag=b
   *
   * becomes:
   *
   *   { tag: ["a", "b"] }
   */
  readonly preserveDuplicateQueryValues?:
    boolean;
}


/**
 * Validation middleware contract.
 */
export interface RequestValidator {
  validate<
    TBody = undefined,
    TParams = undefined,
    TQuery = undefined,
    THeaders = undefined,
  >(
    request:
      RouteRequest,

    schemas:
      RequestSchemas<
        TBody,
        TParams,
        TQuery,
        THeaders
      >,
  ): Promise<
    ValidatedRequest<
      TBody,
      TParams,
      TQuery,
      THeaders
    >
  >;
}


/**
 * Public validation issue.
 *
 * This representation deliberately excludes the rejected value and
 * validator internals.
 */
export interface ValidationIssue {
  readonly source:
    ValidationSource;

  readonly path:
    string;

  readonly code:
    string;

  readonly message:
    string;
}


/**
 * Internal result used while validating an individual source.
 */
interface ValidationSuccess<T> {
  readonly valid:
    true;

  readonly value:
    T;
}


interface ValidationFailure {
  readonly valid:
    false;

  readonly issues:
    readonly ValidationIssue[];
}


type SourceValidationResult<T> =
  | ValidationSuccess<T>
  | ValidationFailure;


/**
 * Create request-validation middleware.
 */
export function createRequestValidator(
  options: ValidationOptions = {},
): RequestValidator {
  const maximumBodyBytes =
    options.maximumBodyBytes
    ?? DEFAULT_MAXIMUM_BODY_BYTES;

  validateMaximumBodyBytes(
    maximumBodyBytes,
  );

  const allowEmptyBody =
    options.allowEmptyBody
    ?? false;

  const preserveDuplicateQueryValues =
    options.preserveDuplicateQueryValues
    ?? true;

  return Object.freeze({
    async validate<
      TBody = undefined,
      TParams = undefined,
      TQuery = undefined,
      THeaders = undefined,
    >(
      request:
        RouteRequest,

      schemas:
        RequestSchemas<
          TBody,
          TParams,
          TQuery,
          THeaders
        >,
    ): Promise<
      ValidatedRequest<
        TBody,
        TParams,
        TQuery,
        THeaders
      >
    > {
      validateSchemaCollection(
        schemas,
      );

      const issues:
        ValidationIssue[] = [];


      // -----------------------------------------------------
      // 1. Parse and validate body
      // -----------------------------------------------------

      let body:
        TBody | undefined;

      if (
        schemas.body !== undefined
      ) {
        const input =
          await parseJsonBody(
            request.request,
            {
              maximumBodyBytes,
              allowEmptyBody,
            },
          );

        const result =
          validateSource(
            "body",
            schemas.body,
            input,
          );

        if (result.valid) {
          body =
            result.value;
        } else {
          issues.push(
            ...result.issues,
          );
        }
      }


      // -----------------------------------------------------
      // 2. Validate route parameters
      // -----------------------------------------------------

      let params:
        TParams | undefined;

      if (
        schemas.params !== undefined
      ) {
        const result =
          validateSource(
            "params",
            schemas.params,
            request.params,
          );

        if (result.valid) {
          params =
            result.value;
        } else {
          issues.push(
            ...result.issues,
          );
        }
      }


      // -----------------------------------------------------
      // 3. Validate query parameters
      // -----------------------------------------------------

      let query:
        TQuery | undefined;

      if (
        schemas.query !== undefined
      ) {
        const queryInput =
          parseQueryParameters(
            request.url.searchParams,
            preserveDuplicateQueryValues,
          );

        const result =
          validateSource(
            "query",
            schemas.query,
            queryInput,
          );

        if (result.valid) {
          query =
            result.value;
        } else {
          issues.push(
            ...result.issues,
          );
        }
      }


      // -----------------------------------------------------
      // 4. Validate selected headers
      // -----------------------------------------------------

      let headers:
        THeaders | undefined;

      if (
        schemas.headers !== undefined
      ) {
        const headerInput =
          parseHeaders(
            request.request.headers,
          );

        const result =
          validateSource(
            "headers",
            schemas.headers,
            headerInput,
          );

        if (result.valid) {
          headers =
            result.value;
        } else {
          issues.push(
            ...result.issues,
          );
        }
      }


      // -----------------------------------------------------
      // 5. Reject the combined invalid request
      // -----------------------------------------------------

      if (
        issues.length > 0
      ) {
        throw invalidRequest(
          request.routeId,
          issues,
        );
      }


      // -----------------------------------------------------
      // 6. Return immutable validated data
      // -----------------------------------------------------

      return deepFreeze({
        route:
          request,

        body:
          body as TBody,

        params:
          params as TParams,

        query:
          query as TQuery,

        headers:
          headers as THeaders,
      });
    },
  });
}


/**
 * Convenience function for one-off validation.
 *
 * Prefer a configured RequestValidator when routes share common body
 * limits and query behavior.
 */
export async function validateRequest<
  TBody = undefined,
  TParams = undefined,
  TQuery = undefined,
  THeaders = undefined,
>(
  request:
    RouteRequest,

  schemas:
    RequestSchemas<
      TBody,
      TParams,
      TQuery,
      THeaders
    >,

  options:
    ValidationOptions = {},
): Promise<
  ValidatedRequest<
    TBody,
    TParams,
    TQuery,
    THeaders
  >
> {
  const validator =
    createRequestValidator(
      options,
    );

  return validator.validate(
    request,
    schemas,
  );
}


/**
 * Validate arbitrary non-HTTP input against a declared Zod schema.
 *
 * Queue, scheduled, MCP, and internal adapters can use this function
 * without pretending their data originated in an HTTP request.
 */
export function validateValue<T>(
  source:
    ValidationSource,

  schema:
    ZodType<T>,

  value:
    unknown,
): T {
  const result =
    validateSource(
      source,
      schema,
      value,
    );

  if (result.valid) {
    return result.value;
  }

  throw invalidRequest(
    "internal",
    result.issues,
  );
}


/**
 * Parse a JSON request body while enforcing the declared byte limit.
 *
 * The body is cloned before consumption so validation does not consume
 * the Request owned by downstream route code.
 */
async function parseJsonBody(
  request:
    Request,

  options: {
    readonly maximumBodyBytes:
      number;

    readonly allowEmptyBody:
      boolean;
  },
): Promise<unknown> {
  enforceJsonContentType(
    request,
  );

  enforceDeclaredContentLength(
    request.headers.get(
      "content-length",
    ),
    options.maximumBodyBytes,
  );

  const clone =
    request.clone();

  const bytes =
    new Uint8Array(
      await clone.arrayBuffer(),
    );

  if (
    bytes.byteLength
    > options.maximumBodyBytes
  ) {
    throw createApplicationError(
      "INVALID_REQUEST",
      "The request body exceeds the allowed size.",
      {
        category:
          "request",

        status:
          413,

        retryable:
          false,

        expose:
          true,

        details: {
          maximum_body_bytes:
            options.maximumBodyBytes,

          received_body_bytes:
            bytes.byteLength,
        },
      },
    );
  }

  if (
    bytes.byteLength
    === 0
  ) {
    if (
      options.allowEmptyBody
    ) {
      return undefined;
    }

    throw createApplicationError(
      "INVALID_REQUEST",
      "A JSON request body is required.",
      {
        category:
          "request",

        status:
          400,

        retryable:
          false,

        expose:
          true,
      },
    );
  }

  const text =
    new TextDecoder(
      "utf-8",
      {
        fatal: true,
      },
    );

  let decoded:
    string;

  try {
    decoded =
      text.decode(
        bytes,
      );
  } catch {
    throw createApplicationError(
      "INVALID_JSON",
      "The request body is not valid UTF-8 JSON.",
      {
        category:
          "request",

        status:
          400,

        retryable:
          false,

        expose:
          true,
      },
    );
  }

  try {
    return JSON.parse(
      decoded,
    ) as unknown;
  } catch {
    throw createApplicationError(
      "INVALID_JSON",
      "The request body contains invalid JSON.",
      {
        category:
          "request",

        status:
          400,

        retryable:
          false,

        expose:
          true,
      },
    );
  }
}


/**
 * Enforce JSON media types before parsing.
 *
 * Accepted:
 *
 *   application/json
 *   application/*+json
 */
function enforceJsonContentType(
  request:
    Request,
): void {
  const contentType =
    request.headers.get(
      "content-type",
    );

  if (
    contentType === null
    || !isJsonContentType(
      contentType,
    )
  ) {
    throw createApplicationError(
      "INVALID_CONTENT_TYPE",
      "This request requires application/json.",
      {
        category:
          "request",

        status:
          415,

        retryable:
          false,

        expose:
          true,

        details: {
          accepted_content_types:
            Object.freeze([
              "application/json",
              "application/*+json",
            ]),
        },
      },
    );
  }
}


/**
 * Reject a declared Content-Length above the maximum before reading the
 * body.
 *
 * The actual byte length is still checked after reading because the
 * header may be absent or inaccurate.
 */
function enforceDeclaredContentLength(
  value:
    string | null,

  maximumBodyBytes:
    number,
): void {
  if (
    value === null
  ) {
    return;
  }

  if (
    !/^[0-9]+$/.test(
      value,
    )
  ) {
    throw createApplicationError(
      "INVALID_REQUEST",
      "The Content-Length header is invalid.",
      {
        category:
          "request",

        status:
          400,

        retryable:
          false,

        expose:
          true,
      },
    );
  }

  const declared =
    Number(value);

  if (
    !Number.isSafeInteger(
      declared,
    )
  ) {
    throw createApplicationError(
      "INVALID_REQUEST",
      "The Content-Length header is invalid.",
      {
        category:
          "request",

        status:
          400,

        retryable:
          false,

        expose:
          true,
      },
    );
  }

  if (
    declared
    > maximumBodyBytes
  ) {
    throw createApplicationError(
      "INVALID_REQUEST",
      "The request body exceeds the allowed size.",
      {
        category:
          "request",

        status:
          413,

        retryable:
          false,

        expose:
          true,

        details: {
          maximum_body_bytes:
            maximumBodyBytes,

          declared_body_bytes:
            declared,
        },
      },
    );
  }
}


/**
 * Validate one input source.
 */
function validateSource<T>(
  source:
    ValidationSource,

  schema:
    ZodType<T>,

  value:
    unknown,
): SourceValidationResult<T> {
  const result =
    schema.safeParse(
      value,
    );

  if (result.success) {
    return Object.freeze({
      valid:
        true as const,

      value:
        deepFreeze(
          result.data,
        ),
    });
  }

  return Object.freeze({
    valid:
      false as const,

    issues:
      Object.freeze(
        result.error.issues.map(
          issue =>
            normalizeIssue(
              source,
              issue,
            ),
        ),
      ),
  });
}


/**
 * Convert a Zod issue into a stable public issue.
 *
 * Rejected values and internal schema structures are not exposed.
 */
function normalizeIssue(
  source:
    ValidationSource,

  issue:
    ZodIssue,
): ValidationIssue {
  return Object.freeze({
    source,

    path:
      formatIssuePath(
        source,
        issue.path,
      ),

    code:
      issue.code,

    message:
      issue.message,
  });
}


/**
 * Format validation paths consistently.
 *
 * Examples:
 *
 *   body.objective.description
 *   params.id
 *   query.limit
 *   headers.if-match
 */
function formatIssuePath(
  source:
    ValidationSource,

  path:
    readonly (
      string | number
    )[],
): string {
  if (
    path.length
    === 0
  ) {
    return source;
  }

  return [
    source,
    ...path.map(
      segment =>
        String(segment),
    ),
  ].join(".");
}


/**
 * Parse query parameters into a plain immutable record.
 */
function parseQueryParameters(
  searchParams:
    URLSearchParams,

  preserveDuplicates:
    boolean,
): Readonly<
  Record<
    string,
    string | readonly string[]
  >
> {
  const values:
    Record<
      string,
      string | string[]
    > = {};

  for (
    const [key, value]
    of searchParams.entries()
  ) {
    const existing =
      values[key];

    if (
      existing === undefined
    ) {
      values[key] =
        value;

      continue;
    }

    if (
      !preserveDuplicates
    ) {
      values[key] =
        value;

      continue;
    }

    if (
      Array.isArray(
        existing,
      )
    ) {
      existing.push(
        value,
      );

      continue;
    }

    values[key] = [
      existing,
      value,
    ];
  }

  const frozen:
    Record<
      string,
      string | readonly string[]
    > = {};

  for (
    const [key, value]
    of Object.entries(
      values,
    )
  ) {
    frozen[key] =
      Array.isArray(value)
        ? Object.freeze(
            [...value],
          )
        : value;
  }

  return Object.freeze(
    frozen,
  );
}


/**
 * Convert HTTP headers into a normalized lower-case record.
 *
 * Cookie parsing, authorization interpretation, conditional request
 * semantics, and provider-specific headers remain separate concerns.
 */
function parseHeaders(
  headers:
    Headers,
): Readonly<
  Record<string, string>
> {
  const values:
    Record<string, string> = {};

  headers.forEach(
    (
      value,
      key,
    ) => {
      values[
        key.toLowerCase()
      ] = value;
    },
  );

  return Object.freeze(
    values,
  );
}


/**
 * Validate the schema collection itself.
 */
function validateSchemaCollection(
  schemas:
    RequestSchemas,
): void {
  const entries = [
    schemas.body,
    schemas.params,
    schemas.query,
    schemas.headers,
  ];

  for (
    const schema
    of entries
  ) {
    if (
      schema !== undefined
      && !isZodSchema(
        schema,
      )
    ) {
      throw new ValidationConfigurationError(
        "INVALID_VALIDATION_SCHEMA",
        "Request validation received an invalid schema.",
      );
    }
  }
}


/**
 * Runtime schema guard.
 *
 * Avoid depending on Zod internal type names. The middleware needs only
 * the public safeParse contract.
 */
function isZodSchema(
  value:
    unknown,
): value is ZodType<unknown> {
  return (
    typeof value
    === "object"
    && value !== null
    && "safeParse" in value
    && typeof (
      value as {
        readonly safeParse?:
          unknown;
      }
    ).safeParse
      === "function"
  );
}


/**
 * Convert collected issues into a stable application error.
 *
 * Every issue is flattened into primitive arrays because the public
 * ApplicationError detail contract intentionally excludes nested
 * objects.
 */
function invalidRequest(
  routeId:
    string,

  issues:
    readonly ValidationIssue[],
) {
  return createApplicationError(
    "INVALID_REQUEST",
    "The request does not satisfy the declared schema.",
    {
      category:
        "request",

      status:
        400,

      retryable:
        false,

      expose:
        true,

      details: {
        route:
          routeId,

        issue_count:
          issues.length,

        issue_sources:
          issues.map(
            issue =>
              issue.source,
          ),

        issue_paths:
          issues.map(
            issue =>
              issue.path,
          ),

        issue_codes:
          issues.map(
            issue =>
              issue.code,
          ),

        issue_messages:
          issues.map(
            issue =>
              issue.message,
          ),
      },
    },
  );
}


/**
 * JSON media-type test.
 */
function isJsonContentType(
  value:
    string,
): boolean {
  const mediaType =
    value
      .split(
        ";",
        1,
      )[0]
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
 * Validate configured body-size limits.
 */
function validateMaximumBodyBytes(
  value:
    number,
): void {
  if (
    !Number.isSafeInteger(
      value,
    )
    || value < 1
  ) {
    throw new ValidationConfigurationError(
      "INVALID_MAXIMUM_BODY_BYTES",
      "maximumBodyBytes must be a positive safe integer.",
    );
  }
}


/**
 * ValidationConfigurationError represents invalid validator
 * configuration or a broken schema registration.
 *
 * It is not:
 *
 *   - invalid caller data;
 *   - an authentication failure;
 *   - an authorization denial;
 *   - an OpenRisk gate;
 *   - an SAI structural result.
 */
export class ValidationConfigurationError
  extends Error {

  readonly code:
    string;

  constructor(
    code:
      string,

    message:
      string,
  ) {
    super(message);

    this.name =
      "ValidationConfigurationError";

    this.code =
      code;
  }
}


/**
 * Freeze ordinary records created by the validation boundary.
 *
 * Host objects such as Request, URL, Headers, streams, and Cloudflare
 * bindings remain untouched.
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
