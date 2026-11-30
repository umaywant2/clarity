/**
 * NIMMS / SAI
 * Correlation middleware.
 *
 * Correlation answers:
 *
 *   "Which runtime operation does this request belong to?"
 *
 * It does NOT answer:
 *
 *   - who the caller is;
 *   - whether the caller is authenticated;
 *   - what authority the caller possesses;
 *   - whether two operations share structural lineage;
 *   - whether an operation is causally related to another;
 *   - whether an operation may execute.
 *
 * Intended boundary:
 *
 *   incoming request
 *        ↓
 *   correlation
 *        ↓
 *   correlation identifier
 *        ↓
 *   authenticate
 *        ↓
 *   authorize
 *        ↓
 *   ApplicationContext
 *        ↓
 *   OpenLoop / SAI
 *
 * Core invariant:
 *
 *   correlation != identity
 *   correlation != authority
 *   correlation != lineage
 */


/**
 * Canonical request header used for correlation.
 */
export const CORRELATION_HEADER =
  "x-correlation-id" as const;


/**
 * Maximum accepted correlation identifier length.
 *
 * Caller-supplied values beyond this limit are rejected by validation
 * and replaced at ingress rather than reflected.
 */
export const MAX_CORRELATION_ID_LENGTH =
  128;


/**
 * Source of the effective correlation identifier.
 */
export type CorrelationSource =
  | "supplied"
  | "generated";


/**
 * Canonical correlation state for one operation.
 */
export interface CorrelationContext {
  readonly id: string;

  readonly source:
    CorrelationSource;

  /**
   * Original caller-supplied value is deliberately not retained when
   * it is invalid.
   *
   * This prevents malformed input from becoming diagnostic metadata
   * elsewhere in the runtime.
   */
  readonly header:
    typeof CORRELATION_HEADER;
}


/**
 * Result of resolving correlation for an incoming request.
 */
export interface CorrelationResult {
  readonly context:
    CorrelationContext;

  /**
   * Request carrying the canonical correlation identifier.
   *
   * Creating a new Request avoids mutating caller-owned headers.
   */
  readonly request:
    Request;
}


/**
 * Optional correlation generator.
 *
 * Tests can install a deterministic generator without changing
 * production behavior.
 */
export interface CorrelationIdGenerator {
  generate(): string;
}


/**
 * Middleware construction options.
 */
export interface CorrelationOptions {
  readonly generator?:
    CorrelationIdGenerator;

  /**
   * When true, an invalid caller-provided identifier becomes a fresh
   * generated identifier.
   *
   * This is the default and recommended ingress behavior.
   *
   * When false, invalid supplied values raise CorrelationError.
   */
  readonly replaceInvalid?:
    boolean;
}


/**
 * Correlation middleware contract.
 */
export interface CorrelationMiddleware {
  resolve(
    request: Request,
  ): CorrelationResult;

  /**
   * Attach the canonical correlation identifier to an outgoing
   * response.
   */
  applyToResponse(
    response: Response,
    context: CorrelationContext,
  ): Response;
}


/**
 * Default identifier generator.
 */
const defaultGenerator:
  CorrelationIdGenerator =
  Object.freeze({
    generate(): string {
      return crypto.randomUUID();
    },
  });


/**
 * Create correlation middleware.
 */
export function createCorrelationMiddleware(
  options: CorrelationOptions = {},
): CorrelationMiddleware {
  const generator =
    options.generator
    ?? defaultGenerator;

  const replaceInvalid =
    options.replaceInvalid
    ?? true;

  return Object.freeze({
    resolve(
      request: Request,
    ): CorrelationResult {
      const supplied =
        request.headers.get(
          CORRELATION_HEADER,
        );

      let id: string;
      let source:
        CorrelationSource;

      if (
        supplied !== null
        && isValidCorrelationId(
          supplied,
        )
      ) {
        id = supplied;
        source = "supplied";
      } else if (
        supplied !== null
        && !replaceInvalid
      ) {
        throw new CorrelationError(
          "INVALID_CORRELATION_ID",
          "The supplied correlation identifier is invalid.",
        );
      } else {
        id =
          generateCorrelationId(
            generator,
          );

        source =
          "generated";
      }

      const context:
        CorrelationContext =
        deepFreeze({
          id,
          source,

          header:
            CORRELATION_HEADER,
        });

      const normalizedRequest =
        applyToRequest(
          request,
          context,
        );

      return Object.freeze({
        context,
        request:
          normalizedRequest,
      });
    },


    applyToResponse(
      response: Response,
      context: CorrelationContext,
    ): Response {
      validateCorrelationContext(
        context,
      );

      const headers =
        new Headers(
          response.headers,
        );

      /*
       * Correlation is canonical for the operation.
       *
       * A route handler cannot replace it with another value.
       */
      headers.set(
        CORRELATION_HEADER,
        context.id,
      );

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
    },
  });
}


/**
 * Convenience helper for callers needing only the effective ID.
 *
 * Prefer createCorrelationMiddleware() in the request pipeline so the
 * normalized request and response share the same canonical state.
 */
export function resolveCorrelationId(
  request: Request,
  generator:
    CorrelationIdGenerator =
      defaultGenerator,
): string {
  const supplied =
    request.headers.get(
      CORRELATION_HEADER,
    );

  if (
    supplied !== null
    && isValidCorrelationId(
      supplied,
    )
  ) {
    return supplied;
  }

  return generateCorrelationId(
    generator,
  );
}


/**
 * Validate an identifier before it is reflected into request/response
 * headers or application context.
 *
 * Allowed characters are intentionally narrow:
 *
 *   A-Z
 *   a-z
 *   0-9
 *   .
 *   _
 *   :
 *   -
 *
 * No spaces, control characters, slashes, quotes, or Unicode are
 * admitted.
 */
export function isValidCorrelationId(
  value: string,
): boolean {
  return (
    value.length > 0
    && value.length
      <= MAX_CORRELATION_ID_LENGTH
    && /^[A-Za-z0-9._:-]+$/.test(
      value,
    )
  );
}


/**
 * Create an explicitly correlated child-operation identifier.
 *
 * This does not create lineage.
 *
 * It merely gives a child runtime operation a distinct correlation
 * identifier while preserving the parent identifier externally for
 * diagnostics.
 *
 * Structural parent/child relationships still belong in
 * ApplicationContext and lineage records.
 */
export function createChildCorrelationId(
  parentId: string,
  generator:
    CorrelationIdGenerator =
      defaultGenerator,
): string {
  if (
    !isValidCorrelationId(
      parentId,
    )
  ) {
    throw new CorrelationError(
      "INVALID_PARENT_CORRELATION_ID",
      "Parent correlation identifier is invalid.",
    );
  }

  /*
   * Do not concatenate the complete parent ID into the child ID.
   *
   * Doing so can exceed transport limits and can accidentally make
   * correlation appear to encode lineage.
   */
  return generateCorrelationId(
    generator,
  );
}


/**
 * Return safe diagnostic headers representing a parent/child runtime
 * relationship.
 *
 * These remain diagnostic transport metadata and MUST NOT be used as
 * canonical SAI lineage.
 */
export function createParentCorrelationHeaders(
  parentId: string,
  childId: string,
): Headers {
  if (
    !isValidCorrelationId(
      parentId,
    )
    || !isValidCorrelationId(
      childId,
    )
  ) {
    throw new CorrelationError(
      "INVALID_CORRELATION_RELATIONSHIP",
      "Parent or child correlation identifier is invalid.",
    );
  }

  const headers =
    new Headers();

  headers.set(
    CORRELATION_HEADER,
    childId,
  );

  headers.set(
    "x-parent-correlation-id",
    parentId,
  );

  return headers;
}


/**
 * Apply canonical correlation to a cloned Request.
 *
 * Request objects and their Headers may originate from host/runtime
 * objects. Clone rather than mutating caller state.
 */
function applyToRequest(
  request: Request,
  context: CorrelationContext,
): Request {
  validateCorrelationContext(
    context,
  );

  const headers =
    new Headers(
      request.headers,
    );

  headers.set(
    CORRELATION_HEADER,
    context.id,
  );

  return new Request(
    request,
    {
      headers,
    },
  );
}


/**
 * Generate and validate an application-owned correlation identifier.
 *
 * A custom test generator is held to exactly the same constraints as
 * production UUID generation.
 */
function generateCorrelationId(
  generator:
    CorrelationIdGenerator,
): string {
  const generated =
    generator
      .generate()
      .trim();

  if (
    !isValidCorrelationId(
      generated,
    )
  ) {
    throw new CorrelationError(
      "INVALID_GENERATED_CORRELATION_ID",
      "Correlation generator produced an invalid identifier.",
    );
  }

  return generated;
}


/**
 * Validate an already-created correlation context.
 */
function validateCorrelationContext(
  context:
    CorrelationContext,
): void {
  if (
    !isValidCorrelationId(
      context.id,
    )
  ) {
    throw new CorrelationError(
      "INVALID_CORRELATION_CONTEXT",
      "Correlation context contains an invalid identifier.",
    );
  }

  if (
    context.header
    !== CORRELATION_HEADER
  ) {
    throw new CorrelationError(
      "INVALID_CORRELATION_HEADER",
      "Correlation context declares an unsupported header.",
    );
  }

  if (
    context.source
    !== "supplied"
    && context.source
    !== "generated"
  ) {
    throw new CorrelationError(
      "INVALID_CORRELATION_SOURCE",
      "Correlation context declares an invalid source.",
    );
  }
}


/**
 * CorrelationError represents malformed correlation metadata or broken
 * correlation configuration.
 *
 * It is not:
 *
 *   - an authentication failure;
 *   - an authorization denial;
 *   - an OpenRisk gate;
 *   - a structural conflict;
 *   - a lineage failure;
 *   - evidence of causal relationship.
 */
export class CorrelationError
  extends Error {

  readonly code: string;

  constructor(
    code: string,
    message: string,
  ) {
    super(message);

    this.name =
      "CorrelationError";

    this.code =
      code;
  }
}


/**
 * Freeze ordinary application-owned correlation state.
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
