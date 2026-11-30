/**
 * NIMMS / SAI
 * Application error vocabulary.
 *
 * Errors crossing the application boundary must remain structurally
 * distinguishable.
 *
 * Examples:
 *
 *   malformed input
 *       !=
 *   authentication failure
 *       !=
 *   authorization denial
 *       !=
 *   OpenRisk gate
 *       !=
 *   unavailable capability
 *       !=
 *   structural conflict
 *       !=
 *   internal runtime failure
 *
 * This module defines application-facing error representation only.
 *
 * It does NOT:
 *
 *   - decide authority;
 *   - classify risk;
 *   - determine epistemic truth;
 *   - authorize retries;
 *   - expose arbitrary internal exceptions;
 *   - convert rejected SAI candidates into errors.
 *
 * Important:
 *
 *   failure != denial
 *   denial  != uncertainty
 *   uncertainty != error
 */


/**
 * High-level failure category.
 *
 * Categories provide stable semantics across API, queue, scheduled,
 * MCP, and future application adapters.
 */
export type ErrorCategory =
  | "request"
  | "authentication"
  | "authorization"
  | "risk"
  | "capability"
  | "conflict"
  | "persistence"
  | "upstream"
  | "runtime";


/**
 * Stable application error codes.
 *
 * Codes are suitable for machine interpretation and public API
 * responses. Internal provider-specific errors should be translated
 * into one of these codes at their boundary.
 */
export type ApplicationErrorCode =
  // Request boundary
  | "INVALID_REQUEST"
  | "INVALID_CONTENT_TYPE"
  | "INVALID_JSON"
  | "INVALID_CONTEXT"
  | "NOT_FOUND"
  | "METHOD_NOT_ALLOWED"

  // Authentication / identity
  | "AUTHENTICATION_REQUIRED"
  | "IDENTITY_INVALID"

  // Authority
  | "AUTHORITY_REQUIRED"
  | "AUTHORITY_DENIED"
  | "DELEGATION_INVALID"
  | "AUTHORITY_REVOKED"

  // OpenRisk / consequence boundary
  | "RISK_REVIEW_REQUIRED"
  | "OPERATION_GATED"
  | "CONSEQUENCE_BOUNDARY_EXCEEDED"

  // Runtime capability
  | "CAPABILITY_UNAVAILABLE"
  | "PERSISTENCE_UNAVAILABLE"
  | "MODEL_UNAVAILABLE"

  // Structural state
  | "STRUCTURAL_CONFLICT"
  | "REGIME_CONFLICT"
  | "LINEAGE_CONFLICT"

  // Persistence / external dependency
  | "PERSISTENCE_FAILURE"
  | "UPSTREAM_FAILURE"
  | "UPSTREAM_TIMEOUT"

  // Runtime
  | "INTERNAL_ERROR"
  | "SERVICE_UNAVAILABLE";


/**
 * Public representation of an application error.
 *
 * Details are intentionally constrained to JSON-compatible,
 * non-sensitive structural metadata.
 */
export interface ApplicationErrorBody {
  readonly error: {
    readonly code: ApplicationErrorCode;
    readonly category: ErrorCategory;
    readonly message: string;

    /**
     * Whether retrying the same operation may reasonably succeed
     * without changing its authority, objective, or structural input.
     *
     * This is descriptive application metadata.
     * It is not an instruction to automatically retry.
     */
    readonly retryable: boolean;

    /**
     * Optional non-sensitive structured details.
     */
    readonly details?: Readonly<
      Record<
        string,
        JsonPrimitive | readonly JsonPrimitive[]
      >
    >;
  };

  readonly correlation_id: string;
}


/**
 * Values allowed in public structured error metadata.
 *
 * Objects are deliberately excluded to keep boundary metadata simple
 * and prevent accidental serialization of provider/runtime objects.
 */
export type JsonPrimitive =
  | string
  | number
  | boolean
  | null;


/**
 * Construction options for ApplicationError.
 */
export interface ApplicationErrorOptions {
  readonly code: ApplicationErrorCode;
  readonly category: ErrorCategory;
  readonly message: string;

  readonly status?: number;
  readonly retryable?: boolean;
  readonly expose?: boolean;

  readonly details?: Readonly<
    Record<
      string,
      JsonPrimitive | readonly JsonPrimitive[]
    >
  >;

  readonly cause?: unknown;
}


/**
 * Canonical error used at the application boundary.
 *
 * `expose` controls whether the supplied message is safe to return to
 * an external caller.
 *
 * Internal errors should normally leave expose=false.
 */
export class ApplicationError extends Error {
  readonly code: ApplicationErrorCode;
  readonly category: ErrorCategory;

  readonly status: number;
  readonly retryable: boolean;
  readonly expose: boolean;

  readonly details?: Readonly<
    Record<
      string,
      JsonPrimitive | readonly JsonPrimitive[]
    >
  >;

  override readonly cause?: unknown;

  constructor(
    options: ApplicationErrorOptions,
  ) {
    validateMessage(options.message);

    const status =
      options.status
      ?? defaultStatusForCode(options.code);

    validateHttpStatus(status);

    super(options.message);

    this.name = "ApplicationError";

    this.code = options.code;
    this.category = options.category;

    this.status = status;
    this.retryable =
      options.retryable
      ?? defaultRetryability(options.code);

    this.expose =
      options.expose
      ?? defaultExposure(options.code);

    if (options.details !== undefined) {
      this.details =
        freezeDetails(options.details);
    }

    if (options.cause !== undefined) {
      this.cause = options.cause;
    }
  }
}


/**
 * Create an application error using the canonical defaults associated
 * with a code.
 */
export function createApplicationError(
  code: ApplicationErrorCode,
  message: string,
  options: Omit<
    ApplicationErrorOptions,
    "code" | "message" | "category"
  > & {
    readonly category?: ErrorCategory;
  } = {},
): ApplicationError {
  return new ApplicationError({
    ...options,

    code,
    message,

    category:
      options.category
      ?? categoryForCode(code),
  });
}


/**
 * Determine whether an unknown value is already a canonical
 * ApplicationError.
 */
export function isApplicationError(
  error: unknown,
): error is ApplicationError {
  return error instanceof ApplicationError;
}


/**
 * Normalize arbitrary thrown values at the application boundary.
 *
 * Unknown runtime exceptions become INTERNAL_ERROR and are never
 * exposed verbatim.
 *
 * Normalization does not mutate or reinterpret a canonical
 * ApplicationError.
 */
export function normalizeApplicationError(
  error: unknown,
): ApplicationError {
  if (isApplicationError(error)) {
    return error;
  }

  return new ApplicationError({
    code: "INTERNAL_ERROR",
    category: "runtime",

    message:
      "The operation could not be completed.",

    status: 500,
    retryable: false,
    expose: false,

    cause: error,
  });
}


/**
 * Convert an ApplicationError into its public response body.
 *
 * Internal error messages are replaced with a stable generic message.
 */
export function toApplicationErrorBody(
  error: ApplicationError,
  correlationId: string,
): ApplicationErrorBody {
  validateCorrelationId(correlationId);

  const publicMessage =
    error.expose
      ? error.message
      : publicMessageForCode(error.code);

  return deepFreeze({
    error: {
      code:
        error.code,

      category:
        error.category,

      message:
        publicMessage,

      retryable:
        error.retryable,

      ...(error.expose && error.details !== undefined
        ? {
            details:
              error.details,
          }
        : {}),
    },

    correlation_id:
      correlationId,
  });
}


/**
 * Normalize an arbitrary failure and immediately produce its public
 * representation.
 */
export function serializeApplicationError(
  error: unknown,
  correlationId: string,
): {
  readonly status: number;
  readonly body: ApplicationErrorBody;
} {
  const normalized =
    normalizeApplicationError(error);

  return Object.freeze({
    status:
      normalized.status,

    body:
      toApplicationErrorBody(
        normalized,
        correlationId,
      ),
  });
}


/**
 * Map a stable error code to its default category.
 */
function categoryForCode(
  code: ApplicationErrorCode,
): ErrorCategory {
  switch (code) {
    case "INVALID_REQUEST":
    case "INVALID_CONTENT_TYPE":
    case "INVALID_JSON":
    case "INVALID_CONTEXT":
    case "NOT_FOUND":
    case "METHOD_NOT_ALLOWED":
      return "request";

    case "AUTHENTICATION_REQUIRED":
    case "IDENTITY_INVALID":
      return "authentication";

    case "AUTHORITY_REQUIRED":
    case "AUTHORITY_DENIED":
    case "DELEGATION_INVALID":
    case "AUTHORITY_REVOKED":
      return "authorization";

    case "RISK_REVIEW_REQUIRED":
    case "OPERATION_GATED":
    case "CONSEQUENCE_BOUNDARY_EXCEEDED":
      return "risk";

    case "CAPABILITY_UNAVAILABLE":
    case "PERSISTENCE_UNAVAILABLE":
    case "MODEL_UNAVAILABLE":
      return "capability";

    case "STRUCTURAL_CONFLICT":
    case "REGIME_CONFLICT":
    case "LINEAGE_CONFLICT":
      return "conflict";

    case "PERSISTENCE_FAILURE":
      return "persistence";

    case "UPSTREAM_FAILURE":
    case "UPSTREAM_TIMEOUT":
      return "upstream";

    case "INTERNAL_ERROR":
    case "SERVICE_UNAVAILABLE":
      return "runtime";
  }
}


/**
 * Canonical default HTTP mapping.
 *
 * Adapters may explicitly override the status when a protocol requires
 * different transport semantics, but the structural error code should
 * remain stable.
 */
function defaultStatusForCode(
  code: ApplicationErrorCode,
): number {
  switch (code) {
    case "INVALID_REQUEST":
    case "INVALID_CONTENT_TYPE":
    case "INVALID_JSON":
    case "INVALID_CONTEXT":
      return 400;

    case "AUTHENTICATION_REQUIRED":
      return 401;

    case "IDENTITY_INVALID":
    case "AUTHORITY_REQUIRED":
    case "AUTHORITY_DENIED":
    case "DELEGATION_INVALID":
    case "AUTHORITY_REVOKED":
    case "OPERATION_GATED":
    case "CONSEQUENCE_BOUNDARY_EXCEEDED":
      return 403;

    case "NOT_FOUND":
      return 404;

    case "METHOD_NOT_ALLOWED":
      return 405;

    case "STRUCTURAL_CONFLICT":
    case "REGIME_CONFLICT":
    case "LINEAGE_CONFLICT":
      return 409;

    case "RISK_REVIEW_REQUIRED":
      return 423;

    case "UPSTREAM_TIMEOUT":
      return 504;

    case "CAPABILITY_UNAVAILABLE":
    case "PERSISTENCE_UNAVAILABLE":
    case "MODEL_UNAVAILABLE":
    case "SERVICE_UNAVAILABLE":
      return 503;

    case "PERSISTENCE_FAILURE":
    case "UPSTREAM_FAILURE":
    case "INTERNAL_ERROR":
      return 500;
  }
}


/**
 * Default retry semantics.
 *
 * Retryable means only that a subsequent attempt may succeed under
 * changed runtime conditions.
 *
 * Authorization denial, structural conflict, and consequence gating
 * therefore default to non-retryable.
 */
function defaultRetryability(
  code: ApplicationErrorCode,
): boolean {
  switch (code) {
    case "UPSTREAM_TIMEOUT":
    case "SERVICE_UNAVAILABLE":
    case "PERSISTENCE_UNAVAILABLE":
      return true;

    default:
      return false;
  }
}


/**
 * Decide whether the supplied message is safe to expose by default.
 *
 * Request failures and explicit policy decisions may expose their
 * canonical message.
 *
 * Runtime and provider failures do not.
 */
function defaultExposure(
  code: ApplicationErrorCode,
): boolean {
  switch (code) {
    case "INVALID_REQUEST":
    case "INVALID_CONTENT_TYPE":
    case "INVALID_JSON":
    case "INVALID_CONTEXT":
    case "NOT_FOUND":
    case "METHOD_NOT_ALLOWED":

    case "AUTHENTICATION_REQUIRED":
    case "IDENTITY_INVALID":

    case "AUTHORITY_REQUIRED":
    case "AUTHORITY_DENIED":
    case "DELEGATION_INVALID":
    case "AUTHORITY_REVOKED":

    case "RISK_REVIEW_REQUIRED":
    case "OPERATION_GATED":
    case "CONSEQUENCE_BOUNDARY_EXCEEDED":

    case "CAPABILITY_UNAVAILABLE":
    case "PERSISTENCE_UNAVAILABLE":
    case "MODEL_UNAVAILABLE":

    case "STRUCTURAL_CONFLICT":
    case "REGIME_CONFLICT":
    case "LINEAGE_CONFLICT":
      return true;

    case "PERSISTENCE_FAILURE":
    case "UPSTREAM_FAILURE":
    case "UPSTREAM_TIMEOUT":
    case "INTERNAL_ERROR":
    case "SERVICE_UNAVAILABLE":
      return false;
  }
}


/**
 * Stable public messages for non-exposed failures.
 */
function publicMessageForCode(
  code: ApplicationErrorCode,
): string {
  switch (code) {
    case "UPSTREAM_TIMEOUT":
      return "An upstream operation timed out.";

    case "SERVICE_UNAVAILABLE":
    case "PERSISTENCE_UNAVAILABLE":
      return "The requested capability is temporarily unavailable.";

    case "PERSISTENCE_FAILURE":
    case "UPSTREAM_FAILURE":
    case "INTERNAL_ERROR":
      return "The operation could not be completed.";

    default:
      /*
       * This path normally applies only when expose=false was
       * explicitly supplied for a code that is public by default.
       */
      return "The operation could not be completed.";
  }
}


/**
 * Freeze validated public details.
 */
function freezeDetails(
  details: Readonly<
    Record<
      string,
      JsonPrimitive | readonly JsonPrimitive[]
    >
  >,
): Readonly<
  Record<
    string,
    JsonPrimitive | readonly JsonPrimitive[]
  >
> {
  const copy: Record<
    string,
    JsonPrimitive | readonly JsonPrimitive[]
  > = {};

  for (
    const [key, value]
    of Object.entries(details)
  ) {
    if (key.trim().length === 0) {
      throw new Error(
        "Application error detail keys cannot be empty.",
      );
    }

    copy[key] =
      Array.isArray(value)
        ? Object.freeze([...value])
        : value;
  }

  return Object.freeze(copy);
}


function validateMessage(
  message: string,
): void {
  if (message.trim().length === 0) {
    throw new Error(
      "Application error message cannot be empty.",
    );
  }
}


function validateHttpStatus(
  status: number,
): void {
  if (
    !Number.isInteger(status)
    || status < 400
    || status > 599
  ) {
    throw new Error(
      "Application error status must be an HTTP 4xx or 5xx status.",
    );
  }
}


/**
 * Correlation identifiers are echoed in public error responses, so
 * their format remains bounded here as well as at request ingress.
 */
function validateCorrelationId(
  value: string,
): void {
  if (
    value.length === 0
    || value.length > 128
    || !/^[A-Za-z0-9._:-]+$/.test(value)
  ) {
    throw new Error(
      "Invalid correlation identifier.",
    );
  }
}


/**
 * Freeze ordinary records owned by the application error boundary.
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
