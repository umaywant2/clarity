/**
 * NIMMS / SAI
 * Authorization middleware.
 *
 * Authorization answers:
 *
 *   "Does this verified identity possess the effective authority
 *    required by this operation?"
 *
 * It does NOT:
 *
 *   - authenticate credentials;
 *   - infer authority directly from token claims;
 *   - classify operational risk;
 *   - approve consequential execution;
 *   - execute an SAI operator;
 *   - retrieve evidence;
 *   - grant model or tool access by itself.
 *
 * Intended boundary:
 *
 *   authenticated identity
 *          ↓
 *   authority request
 *          ↓
 *   OpenIAM verifier
 *          ↓
 *   verified effective authority
 *          ↓
 *   route requirement check
 *          ↓
 *   OpenRisk
 *          ↓
 *   SAI
 *
 * Core invariant:
 *
 *   authentication != authorization
 *   claim          != grant
 *   capability     != authority
 */

import type {
  ApplicationEnvironment,
  ApplicationRuntime,
} from "../../app/application";

import {
  createApplicationError,
} from "../../app/errors";

import type {
  AuthorityClaim,
} from "../../app/context";

import type {
  AuthenticationResult,
  AuthenticatedIdentity,
} from "./authenticate";


/**
 * Scope matching mode.
 *
 * "all"
 *   Every required scope must be present.
 *
 * "any"
 *   At least one required scope must be present.
 */
export type ScopeMatchMode =
  | "all"
  | "any";


/**
 * Authorization requirement declared by a route or application
 * operation.
 *
 * Requirements describe needed authority.
 *
 * They do not grant it.
 */
export interface AuthorizationRequirement {
  /**
   * Stable identifier for audit and lineage.
   *
   * Example:
   *
   *   observe.create
   *   state.read
   *   lineage.read
   */
  readonly id: string;

  /**
   * Whether authentication is required.
   *
   * Defaults to true.
   */
  readonly authenticated?:
    boolean;

  /**
   * Scopes required by this operation.
   */
  readonly scopes?:
    readonly string[];

  /**
   * How multiple scopes are interpreted.
   *
   * Defaults to "all".
   */
  readonly scopeMode?:
    ScopeMatchMode;
}


/**
 * Request submitted to OpenIAM or another authority verifier.
 *
 * Identity claims are supplied as evidence for verification.
 * They are not automatically interpreted as permissions.
 */
export interface AuthorityVerificationRequest {
  readonly identity:
    AuthenticatedIdentity;

  readonly requirement:
    AuthorizationRequirement;

  readonly requestedScopes:
    readonly string[];

  readonly request:
    Request;

  readonly env:
    ApplicationEnvironment;

  readonly runtime:
    ApplicationRuntime;
}


/**
 * Effective authority returned by the verifier.
 *
 * Every scope in `scopes` must have been independently verified by
 * the authority service.
 */
export interface VerifiedAuthority {
  /**
   * Identity to which the effective authority applies.
   */
  readonly subject:
    string;

  /**
   * Effective verified scopes.
   */
  readonly scopes:
    readonly string[];

  /**
   * Identifier of the authority-verification mechanism.
   *
   * Expected future example:
   *
   *   openiam
   */
  readonly verifier:
    string;

  /**
   * Optional verified delegation.
   */
  readonly delegationId?:
    string;

  /**
   * Optional review identifier already verified by the authority
   * service.
   */
  readonly reviewId?:
    string;
}


/**
 * Result returned by an authority verifier.
 */
export type AuthorityVerificationResult =
  | {
      readonly verified: true;

      readonly authority:
        VerifiedAuthority;
    }
  | {
      readonly verified: false;

      /**
       * Stable, non-sensitive reason for diagnostic/audit use.
       */
      readonly reason?:
        "denied"
        | "revoked"
        | "invalid-delegation"
        | "unknown";
    };


/**
 * Authority verification boundary.
 *
 * OpenIAM will implement this contract.
 */
export interface AuthorityVerifier {
  verify(
    request:
      AuthorityVerificationRequest,
  ):
    | AuthorityVerificationResult
    | Promise<
        AuthorityVerificationResult
      >;
}


/**
 * Authorization context returned after successful verification.
 *
 * This is the authority record that may be carried into the
 * ApplicationContext and later OpenRisk evaluation.
 */
export interface AuthorizationResult {
  readonly authorized:
    true;

  readonly requirement:
    AuthorizationRequirement;

  readonly authority:
    VerifiedAuthority;

  readonly claim:
    AuthorityClaim;
}


/**
 * Authorization service.
 */
export interface Authorizer {
  authorize(
    authentication:
      AuthenticationResult,

    requirement:
      AuthorizationRequirement,

    request:
      Request,

    env:
      ApplicationEnvironment,

    runtime:
      ApplicationRuntime,
  ): Promise<AuthorizationResult>;
}


/**
 * Authorizer construction options.
 */
export interface AuthorizationOptions {
  /**
   * Installed authority verifier.
   *
   * No verifier means no authenticated authority may be inferred.
   */
  readonly verifier?:
    AuthorityVerifier;

  /**
   * Realm retained for future Bearer challenge generation.
   */
  readonly realm?:
    string;
}


/**
 * Create the authorization boundary.
 */
export function createAuthorizer(
  options: AuthorizationOptions = {},
): Authorizer {
  const realm =
    normalizeRealm(
      options.realm
      ?? "nimms-sai",
    );

  return Object.freeze({
    async authorize(
      authentication:
        AuthenticationResult,

      requirement:
        AuthorizationRequirement,

      request:
        Request,

      env:
        ApplicationEnvironment,

      runtime:
        ApplicationRuntime,
    ): Promise<AuthorizationResult> {

      const normalizedRequirement =
        normalizeRequirement(
          requirement,
        );


      // -----------------------------------------------------
      // 1. Determine whether identity is required
      // -----------------------------------------------------

      const requiresAuthentication =
        normalizedRequirement
          .authenticated
        ?? true;


      // -----------------------------------------------------
      // 2. Explicit anonymous path
      // -----------------------------------------------------

      if (
        authentication.status
        === "anonymous"
      ) {
        if (requiresAuthentication) {
          throw createApplicationError(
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

        /*
         * An operation that explicitly admits anonymous callers may
         * proceed only when it requires no authority scopes.
         */
        if (
          normalizedRequirement
            .scopes.length > 0
        ) {
          throw createApplicationError(
            "AUTHORITY_REQUIRED",
            "This operation requires verified authority.",
            {
              category:
                "authorization",

              status:
                403,

              retryable:
                false,

              expose:
                true,

              details: {
                requirement:
                  normalizedRequirement.id,

                required_scopes:
                  normalizedRequirement.scopes,
              },
            },
          );
        }

        return anonymousAuthorizationResult(
          normalizedRequirement,
        );
      }


      // -----------------------------------------------------
      // 3. Authenticated result must contain identity
      // -----------------------------------------------------

      const identity =
        authentication.identity;

      if (
        identity === undefined
      ) {
        throw new AuthorizationConfigurationError(
          "MISSING_AUTHENTICATED_IDENTITY",
          "Authenticated result does not contain an identity.",
        );
      }


      // -----------------------------------------------------
      // 4. Authority must never be inferred from raw claims
      // -----------------------------------------------------

      if (
        options.verifier === undefined
      ) {
        throw createApplicationError(
          "CAPABILITY_UNAVAILABLE",
          "Authority verification is not available.",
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
              capability:
                "authority-verification",
            },
          },
        );
      }


      // -----------------------------------------------------
      // 5. Ask OpenIAM / verifier for effective authority
      // -----------------------------------------------------

      const verification =
        await options.verifier.verify({
          identity,

          requirement:
            normalizedRequirement,

          requestedScopes:
            normalizedRequirement.scopes,

          request,
          env,
          runtime,
        });


      // -----------------------------------------------------
      // 6. Verification denied
      // -----------------------------------------------------

      if (
        !verification.verified
      ) {
        throw authorityVerificationFailure(
          verification.reason
          ?? "unknown",

          normalizedRequirement,
        );
      }


      // -----------------------------------------------------
      // 7. Validate verifier output
      // -----------------------------------------------------

      const authority =
        normalizeVerifiedAuthority(
          verification.authority,
        );

      if (
        authority.subject
        !== identity.id
      ) {
        throw new AuthorizationConfigurationError(
          "AUTHORITY_SUBJECT_MISMATCH",
          "Authority verifier returned authority for a different subject.",
        );
      }


      // -----------------------------------------------------
      // 8. Check effective scopes
      // -----------------------------------------------------

      const missingScopes =
        determineMissingScopes(
          normalizedRequirement,
          authority.scopes,
        );

      if (
        missingScopes.length > 0
      ) {
        throw insufficientScope(
          normalizedRequirement,
          authority,
          missingScopes,
          realm,
        );
      }


      // -----------------------------------------------------
      // 9. Create verified AuthorityClaim for ApplicationContext
      // -----------------------------------------------------

      const claim:
        AuthorityClaim = deepFreeze({
          subject:
            authority.subject,

          scopes:
            authority.scopes,

          ...(authority.delegationId
            !== undefined
            ? {
                delegationId:
                  authority.delegationId,
              }
            : {}),

          ...(authority.reviewId
            !== undefined
            ? {
                reviewId:
                  authority.reviewId,
              }
            : {}),
        });


      return deepFreeze({
        authorized:
          true as const,

        requirement:
          normalizedRequirement,

        authority,

        claim,
      });
    },
  });
}


/**
 * Normalize a route's authorization requirement.
 */
function normalizeRequirement(
  requirement:
    AuthorizationRequirement,
): Required<
  Pick<
    AuthorizationRequirement,
    "id"
    | "authenticated"
    | "scopeMode"
  >
> & {
  readonly scopes:
    readonly string[];
} {
  validateRequiredString(
    requirement.id,
    "requirement.id",
  );

  const scopeMode =
    requirement.scopeMode
    ?? "all";

  if (
    scopeMode !== "all"
    && scopeMode !== "any"
  ) {
    throw new AuthorizationConfigurationError(
      "INVALID_SCOPE_MODE",
      "Authorization scope mode must be all or any.",
    );
  }

  const scopes =
    normalizeScopes(
      requirement.scopes
      ?? [],
    );

  if (
    scopeMode === "any"
    && scopes.length === 0
  ) {
    throw new AuthorizationConfigurationError(
      "EMPTY_ANY_SCOPE_REQUIREMENT",
      "An any-scope requirement must declare at least one scope.",
    );
  }

  return deepFreeze({
    id:
      requirement.id,

    authenticated:
      requirement.authenticated
      ?? true,

    scopes,

    scopeMode,
  });
}


/**
 * Determine whether verified authority satisfies the requirement.
 *
 * For "all":
 *
 *   return every missing scope.
 *
 * For "any":
 *
 *   return the full required scope set when none is present.
 */
function determineMissingScopes(
  requirement: {
    readonly scopes:
      readonly string[];

    readonly scopeMode:
      ScopeMatchMode;
  },
  grantedScopes:
    readonly string[],
): readonly string[] {
  if (
    requirement.scopes.length
    === 0
  ) {
    return Object.freeze([]);
  }

  const granted =
    new Set(
      grantedScopes,
    );

  if (
    requirement.scopeMode
    === "any"
  ) {
    const hasAny =
      requirement.scopes.some(
        scope =>
          granted.has(scope),
      );

    return hasAny
      ? Object.freeze([])
      : Object.freeze(
          [...requirement.scopes],
        );
  }

  return Object.freeze(
    requirement.scopes.filter(
      scope =>
        !granted.has(scope),
    ),
  );
}


/**
 * Normalize verifier output before it crosses the authorization
 * boundary.
 */
function normalizeVerifiedAuthority(
  authority:
    VerifiedAuthority,
): VerifiedAuthority {
  validateRequiredString(
    authority.subject,
    "authority.subject",
  );

  validateRequiredString(
    authority.verifier,
    "authority.verifier",
  );

  const scopes =
    normalizeScopes(
      authority.scopes,
    );

  if (
    authority.delegationId
    !== undefined
  ) {
    validateRequiredString(
      authority.delegationId,
      "authority.delegationId",
    );
  }

  if (
    authority.reviewId
    !== undefined
  ) {
    validateRequiredString(
      authority.reviewId,
      "authority.reviewId",
    );
  }

  return deepFreeze({
    subject:
      authority.subject,

    scopes,

    verifier:
      authority.verifier,

    ...(authority.delegationId
      !== undefined
      ? {
          delegationId:
            authority.delegationId,
        }
      : {}),

    ...(authority.reviewId
      !== undefined
      ? {
          reviewId:
            authority.reviewId,
        }
      : {}),
  });
}


/**
 * Anonymous authorization is deliberately narrow.
 *
 * It creates an empty verified authority record so downstream
 * structures can remain explicit rather than treating absence as
 * implicit permission.
 */
function anonymousAuthorizationResult(
  requirement:
    ReturnType<
      typeof normalizeRequirement
    >,
): AuthorizationResult {
  const authority:
    VerifiedAuthority = deepFreeze({
      subject:
        "anonymous",

      scopes:
        Object.freeze([]),

      verifier:
        "anonymous-policy",
    });

  const claim:
    AuthorityClaim = deepFreeze({
      subject:
        "anonymous",

      scopes:
        Object.freeze([]),
    });

  return deepFreeze({
    authorized:
      true as const,

    requirement,

    authority,

    claim,
  });
}


/**
 * Translate authority-verifier denial into a stable application
 * outcome.
 */
function authorityVerificationFailure(
  reason:
    "denied"
    | "revoked"
    | "invalid-delegation"
    | "unknown",

  requirement:
    ReturnType<
      typeof normalizeRequirement
    >,
) {
  switch (reason) {
    case "revoked":
      return createApplicationError(
        "AUTHORITY_REVOKED",
        "The requested authority has been revoked.",
        {
          category:
            "authorization",

          status:
            403,

          retryable:
            false,

          expose:
            true,

          details: {
            requirement:
              requirement.id,
          },
        },
      );

    case "invalid-delegation":
      return createApplicationError(
        "DELEGATION_INVALID",
        "The supplied authority delegation is invalid.",
        {
          category:
            "authorization",

          status:
            403,

          retryable:
            false,

          expose:
            true,

          details: {
            requirement:
              requirement.id,
          },
        },
      );

    case "denied":
    case "unknown":
      return createApplicationError(
        "AUTHORITY_DENIED",
        "The requested operation is not authorized.",
        {
          category:
            "authorization",

          status:
            403,

          retryable:
            false,

          expose:
            true,

          details: {
            requirement:
              requirement.id,
          },
        },
      );
  }
}


/**
 * Effective authority was valid, but insufficient for the requested
 * route.
 *
 * This is different from failed authentication.
 */
function insufficientScope(
  requirement:
    ReturnType<
      typeof normalizeRequirement
    >,

  authority:
    VerifiedAuthority,

  missingScopes:
    readonly string[],

  realm:
    string,
) {
  return createApplicationError(
    "AUTHORITY_DENIED",
    "The authenticated identity does not have sufficient authority for this operation.",
    {
      category:
        "authorization",

      status:
        403,

      retryable:
        false,

      expose:
        true,

      details: {
        authentication_scheme:
          "Bearer",

        authentication_error:
          "insufficient_scope",

        realm,

        requirement:
          requirement.id,

        scope_mode:
          requirement.scopeMode,

        required_scopes:
          requirement.scopes,

        missing_scopes:
          missingScopes,

        verifier:
          authority.verifier,
      },
    },
  );
}


/**
 * Scope normalization.
 *
 * Scope names are deliberately opaque here.
 *
 * Interpretation belongs to OpenIAM.
 */
function normalizeScopes(
  scopes:
    readonly string[],
): readonly string[] {
  const normalized =
    new Set<string>();

  for (const scope of scopes) {
    const value =
      scope.trim();

    if (
      value.length
      === 0
    ) {
      throw new AuthorizationConfigurationError(
        "INVALID_SCOPE",
        "Authorization scopes cannot be empty.",
      );
    }

    if (
      /[\s"\\]/.test(
        value,
      )
    ) {
      throw new AuthorizationConfigurationError(
        "INVALID_SCOPE",
        `Authorization scope "${scope}" contains unsupported characters.`,
      );
    }

    normalized.add(value);
  }

  return Object.freeze(
    [...normalized].sort(),
  );
}


function normalizeRealm(
  value:
    string,
): string {
  const normalized =
    value.trim();

  if (
    normalized.length
    === 0
    || /["\r\n]/.test(
      normalized,
    )
  ) {
    throw new AuthorizationConfigurationError(
      "INVALID_AUTHORIZATION_REALM",
      "Authorization realm is invalid.",
    );
  }

  return normalized;
}


function validateRequiredString(
  value:
    string,

  field:
    string,
): void {
  if (
    value.trim().length
    === 0
  ) {
    throw new AuthorizationConfigurationError(
      "INVALID_AUTHORIZATION_VALUE",
      `${field} cannot be empty.`,
    );
  }
}


/**
 * Broken verifier output or an invalid route requirement is a runtime
 * composition error.
 *
 * It must not be reported as though the caller merely lacked
 * permission.
 */
export class AuthorizationConfigurationError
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
      "AuthorizationConfigurationError";

    this.code =
      code;
  }
}


/**
 * Freeze ordinary application-owned authority records.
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
