/**
 * NIMMS / SAI
 * Authentication middleware.
 *
 * Authentication answers one question:
 *
 *   "Who or what presented this request?"
 *
 * It does NOT answer:
 *
 *   - what the caller may do;
 *   - whether a claimed scope is valid;
 *   - whether a consequence is acceptable;
 *   - whether a requested SAI operator may execute;
 *   - whether evidence may be accessed;
 *   - whether a model or tool may be invoked.
 *
 * Intended boundary:
 *
 *   HTTP request
 *       ↓
 *   authenticate
 *       ↓
 *   attributable identity
 *       ↓
 *   authorize
 *       ↓
 *   OpenIAM
 *       ↓
 *   OpenRisk
 *       ↓
 *   SAI
 *
 * Core invariant:
 *
 *   identity != authority
 */

import type {
  ApplicationEnvironment,
  ApplicationRuntime,
} from "../../app/application";

import {
  createApplicationError,
} from "../../app/errors";

import type {
  ObserverContext,
  ObserverType,
} from "../../app/context";


/**
 * Authentication scheme understood by this middleware.
 *
 * The first implementation supports:
 *
 *   - anonymous callers;
 *   - Bearer credentials;
 *   - internally established identities.
 *
 * Credential validation itself remains pluggable.
 */
export type AuthenticationScheme =
  | "anonymous"
  | "bearer"
  | "internal";


/**
 * Authentication status.
 */
export type AuthenticationStatus =
  | "anonymous"
  | "authenticated";


/**
 * Minimal authenticated identity.
 *
 * Claims are deliberately attributable data rather than authority.
 *
 * A later authorization/OpenIAM layer decides whether scopes,
 * delegation, roles, or other claims have any effective meaning.
 */
export interface AuthenticatedIdentity {
  readonly id: string;
  readonly type: ObserverType;

  readonly source: string;

  readonly label?: string;

  /**
   * Authentication mechanism that established this identity.
   */
  readonly scheme:
    Exclude<
      AuthenticationScheme,
      "anonymous"
    >;

  /**
   * Optional issuer of the authenticated credential.
   */
  readonly issuer?: string;

  /**
   * Optional credential subject.
   */
  readonly subject?: string;

  /**
   * Raw authenticated claims that downstream identity translation may
   * inspect.
   *
   * These remain claims, not grants.
   */
  readonly claims: Readonly<
    Record<string, unknown>
  >;
}


/**
 * Result produced by authentication.
 */
export interface AuthenticationResult {
  readonly status:
    AuthenticationStatus;

  readonly scheme:
    AuthenticationScheme;

  /**
   * Observer representation carried toward ApplicationContext.
   */
  readonly observer:
    ObserverContext;

  /**
   * Present only for authenticated identities.
   */
  readonly identity?:
    AuthenticatedIdentity;
}


/**
 * Credential validation request.
 *
 * Validators receive the credential plus a narrow application runtime
 * context. They should validate identity information only.
 */
export interface BearerValidationRequest {
  readonly token: string;

  readonly request: Request;

  readonly env:
    ApplicationEnvironment;

  readonly runtime:
    ApplicationRuntime;
}


/**
 * Credential validator result.
 */
export type BearerValidationResult =
  | {
      readonly valid: true;

      readonly identity:
        Omit<
          AuthenticatedIdentity,
          "scheme"
        >;
    }
  | {
      readonly valid: false;
    };


/**
 * Bearer-token validator.
 *
 * OAuth/JWT/provider-specific validation belongs behind this
 * interface.
 */
export interface BearerValidator {
  validate(
    request: BearerValidationRequest,
  ):
    | BearerValidationResult
    | Promise<BearerValidationResult>;
}


/**
 * Optional resolver for requests whose identity was already
 * authenticated by a trusted application boundary.
 *
 * This is useful for internal tests, future service bindings, or other
 * explicitly trusted ingress paths.
 *
 * It must not infer identity from arbitrary caller-controlled headers.
 */
export interface InternalIdentityResolver {
  resolve(
    request: Request,
    env: ApplicationEnvironment,
    runtime: ApplicationRuntime,
  ):
    | AuthenticatedIdentity
    | null
    | Promise<
        AuthenticatedIdentity
        | null
      >;
}


/**
 * Authentication policy.
 *
 * `required=false` allows anonymous requests to proceed with an
 * explicit anonymous observer.
 *
 * Authentication is then still attributable:
 *
 *   observer.type = unknown
 *   observer.id   = anonymous
 *
 * rather than silently leaving identity undefined.
 */
export interface AuthenticationOptions {
  readonly required?:
    boolean;

  readonly bearer?:
    BearerValidator;

  readonly internal?:
    InternalIdentityResolver;

  /**
   * Realm used in Bearer authentication challenges.
   */
  readonly realm?:
    string;
}


/**
 * Canonical authentication service.
 */
export interface Authenticator {
  authenticate(
    request: Request,
    env: ApplicationEnvironment,
    runtime: ApplicationRuntime,
  ): Promise<AuthenticationResult>;
}


/**
 * Create the authentication middleware.
 */
export function createAuthenticator(
  options: AuthenticationOptions = {},
): Authenticator {
  const required =
    options.required
    ?? false;

  const realm =
    normalizeRealm(
      options.realm
      ?? "nimms-sai",
    );

  return Object.freeze({
    async authenticate(
      request: Request,
      env: ApplicationEnvironment,
      runtime: ApplicationRuntime,
    ): Promise<AuthenticationResult> {

      // -----------------------------------------------------
      // 1. Trusted internal identity
      // -----------------------------------------------------

      if (
        options.internal
        !== undefined
      ) {
        const internalIdentity =
          await options.internal.resolve(
            request,
            env,
            runtime,
          );

        if (
          internalIdentity
          !== null
        ) {
          validateAuthenticatedIdentity(
            internalIdentity,
          );

          if (
            internalIdentity.scheme
            !== "internal"
          ) {
            throw new AuthenticationConfigurationError(
              "INVALID_INTERNAL_IDENTITY",
              "Internal identity resolver returned a non-internal scheme.",
            );
          }

          return authenticatedResult(
            internalIdentity,
          );
        }
      }


      // -----------------------------------------------------
      // 2. Inspect Authorization header
      // -----------------------------------------------------

      const authorization =
        request.headers.get(
          "authorization",
        );

      if (
        authorization
        === null
      ) {
        if (required) {
          throw authenticationRequired(
            realm,
          );
        }

        return anonymousResult();
      }


      // -----------------------------------------------------
      // 3. Parse Authorization scheme
      // -----------------------------------------------------

      const credential =
        parseAuthorizationHeader(
          authorization,
        );

      if (
        credential.scheme
        !== "bearer"
      ) {
        throw invalidCredential(
          realm,
        );
      }


      // -----------------------------------------------------
      // 4. Bearer validation must be explicitly installed
      // -----------------------------------------------------

      if (
        options.bearer
        === undefined
      ) {
        /*
         * The caller supplied credentials that this runtime cannot
         * validate.
         *
         * Do not silently downgrade the request to anonymous.
         */
        throw createApplicationError(
          "CAPABILITY_UNAVAILABLE",
          "Bearer authentication is not available.",
          {
            category:
              "capability",

            status:
              503,

            retryable:
              false,

            expose:
              true,

            details: {
              authentication_scheme:
                "bearer",
            },
          },
        );
      }


      // -----------------------------------------------------
      // 5. Validate credential
      // -----------------------------------------------------

      const validation =
        await options.bearer.validate({
          token:
            credential.value,

          request,
          env,
          runtime,
        });

      if (
        !validation.valid
      ) {
        throw invalidCredential(
          realm,
        );
      }

      const identity:
        AuthenticatedIdentity = {
          ...validation.identity,

          scheme:
            "bearer",

          claims:
            freezeClaims(
              validation.identity.claims,
            ),
        };

      validateAuthenticatedIdentity(
        identity,
      );

      return authenticatedResult(
        identity,
      );
    },
  });
}


/**
 * Parsed HTTP Authorization credential.
 */
interface ParsedCredential {
  readonly scheme: string;
  readonly value: string;
}


/**
 * Parse a single Authorization credential.
 *
 * Provider-specific bearer syntax validation belongs to the installed
 * BearerValidator.
 */
function parseAuthorizationHeader(
  value: string,
): ParsedCredential {
  const trimmed =
    value.trim();

  const separator =
    trimmed.indexOf(" ");

  if (
    separator <= 0
  ) {
    return Object.freeze({
      scheme:
        trimmed.toLowerCase(),

      value:
        "",
    });
  }

  const scheme =
    trimmed
      .slice(
        0,
        separator,
      )
      .trim()
      .toLowerCase();

  const credential =
    trimmed
      .slice(
        separator + 1,
      )
      .trim();

  if (
    credential.length
    === 0
  ) {
    throw invalidCredential(
      "nimms-sai",
    );
  }

  return Object.freeze({
    scheme,
    value:
      credential,
  });
}


/**
 * Authenticated result.
 */
function authenticatedResult(
  identity:
    AuthenticatedIdentity,
): AuthenticationResult {
  const observer:
    ObserverContext = Object.freeze({
      id:
        identity.id,

      type:
        identity.type,

      source:
        identity.source,

      ...(identity.label
        !== undefined
        ? {
            label:
              identity.label,
          }
        : {}),
    });

  return deepFreeze({
    status:
      "authenticated",

    scheme:
      identity.scheme,

    observer,

    identity,
  });
}


/**
 * Explicit anonymous result.
 *
 * Anonymous is not authority-free by inference. It is simply the
 * identity state presented to later policy layers.
 *
 * Those layers determine which operations, if any, admit anonymous
 * callers.
 */
function anonymousResult():
  AuthenticationResult {
  return deepFreeze({
    status:
      "anonymous",

    scheme:
      "anonymous",

    observer: {
      id:
        "anonymous",

      type:
        "unknown",

      source:
        "unauthenticated-http",
    },
  });
}


/**
 * Authentication-required failure.
 *
 * The challenge metadata is carried as safe structured error detail.
 * The HTTP response layer or auth-aware route boundary can translate
 * this into WWW-Authenticate.
 */
function authenticationRequired(
  realm: string,
) {
  return createApplicationError(
    "AUTHENTICATION_REQUIRED",
    "Authentication is required.",
    {
      category:
        "authentication",

      status:
        401,

      retryable:
        false,

      expose:
        true,

      details: {
        authentication_scheme:
          "Bearer",

        realm,
      },
    },
  );
}


/**
 * Invalid bearer credential.
 *
 * Keep the public explanation deliberately nonspecific. A client
 * should not learn whether signature, expiration, issuer, audience, or
 * another validation rule caused rejection.
 */
function invalidCredential(
  realm: string,
) {
  return createApplicationError(
    "IDENTITY_INVALID",
    "The supplied authentication credential is invalid.",
    {
      category:
        "authentication",

      status:
        401,

      retryable:
        false,

      expose:
        true,

      details: {
        authentication_scheme:
          "Bearer",

        realm,

        authentication_error:
          "invalid_token",
      },
    },
  );
}


/**
 * Validate an authenticated identity returned by an adapter.
 */
function validateAuthenticatedIdentity(
  identity:
    AuthenticatedIdentity,
): void {
  validateRequiredString(
    identity.id,
    "identity.id",
  );

  validateRequiredString(
    identity.source,
    "identity.source",
  );

  if (
    identity.scheme
    !== "bearer"
    && identity.scheme
    !== "internal"
  ) {
    throw new AuthenticationConfigurationError(
      "INVALID_AUTHENTICATION_SCHEME",
      "Authenticated identity has an unsupported authentication scheme.",
    );
  }

  if (
    identity.label
    !== undefined
  ) {
    validateRequiredString(
      identity.label,
      "identity.label",
    );
  }

  if (
    identity.issuer
    !== undefined
  ) {
    validateRequiredString(
      identity.issuer,
      "identity.issuer",
    );
  }

  if (
    identity.subject
    !== undefined
  ) {
    validateRequiredString(
      identity.subject,
      "identity.subject",
    );
  }
}


/**
 * Freeze top-level authenticated claims.
 *
 * Claims remain evidence supplied by the credential validator.
 * Interpretation belongs to authorization/OpenIAM.
 */
function freezeClaims(
  claims:
    Readonly<
      Record<string, unknown>
    >,
): Readonly<
  Record<string, unknown>
> {
  return Object.freeze({
    ...claims,
  });
}


function normalizeRealm(
  value: string,
): string {
  const normalized =
    value.trim();

  if (
    normalized.length
    === 0
  ) {
    throw new AuthenticationConfigurationError(
      "INVALID_AUTHENTICATION_REALM",
      "Authentication realm cannot be empty.",
    );
  }

  if (
    /["\r\n]/.test(
      normalized,
    )
  ) {
    throw new AuthenticationConfigurationError(
      "INVALID_AUTHENTICATION_REALM",
      "Authentication realm contains invalid characters.",
    );
  }

  return normalized;
}


function validateRequiredString(
  value: string,
  field: string,
): void {
  if (
    value.trim().length
    === 0
  ) {
    throw new AuthenticationConfigurationError(
      "INVALID_AUTHENTICATED_IDENTITY",
      `${field} cannot be empty.`,
    );
  }
}


/**
 * AuthenticationConfigurationError represents a broken or internally
 * inconsistent authentication adapter.
 *
 * It is not a caller authentication failure.
 */
export class AuthenticationConfigurationError
  extends Error {

  readonly code: string;

  constructor(
    code: string,
    message: string,
  ) {
    super(message);

    this.name =
      "AuthenticationConfigurationError";

    this.code =
      code;
  }
}


/**
 * Freeze ordinary records owned by this authentication boundary.
 *
 * Provider/runtime host objects are deliberately left untouched.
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
    deepFreeze(child);
  }

  return Object.freeze(
    value,
  );
}
