/**
 * NIMMS / Auth
 * Canonical token boundary.
 *
 * The token boundary delegates token encoding, signature verification,
 * and provider-specific parsing to an injected TokenCodec while
 * preserving canonical token claims and validation outcomes.
 *
 * It preserves:
 *
 *   - explicit token identity;
 *   - explicit issuer and subject;
 *   - explicit audience;
 *   - issued, valid-from, and expiration times;
 *   - explicit token scopes;
 *   - portable private claims;
 *   - verification diagnostics;
 *   - evidence, assumptions, unknowns, and conflicts;
 *   - immutable token artifacts;
 *   - separation between token verification and authorization.
 *
 * It does NOT:
 *
 *   - prescribe JWT, PASETO, opaque tokens, or another wire format;
 *   - store signing secrets;
 *   - generate cryptographic keys;
 *   - select cryptographic algorithms;
 *   - trust unsigned token contents;
 *   - interpret scope semantics;
 *   - register principals;
 *   - authorize actions;
 *   - create sessions;
 *   - refresh tokens automatically;
 *   - revoke tokens globally;
 *   - treat token validity as user confirmation;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   token decoded            != token verified
 *   token verified           != principal registered
 *   token verified           != action authorized
 *   signature valid          != claims true
 *   issuer matched           != issuer trusted globally
 *   audience matched         != caller authorized
 *   scope present            != permission granted
 *   token active             != session active
 *   token expired            != token malicious
 *   token identifier         != revocation check completed
 */

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";

import type {
  ToolValue,
} from "../tools/tool";

import {
  isToolValue,
} from "../tools/tool";


/**
 * Structural discriminators.
 */
export const AUTH_TOKEN_CLAIMS_TYPE =
  "nimms-auth-token-claims" as const;


export const AUTH_TOKEN_VERIFICATION_TYPE =
  "nimms-auth-token-verification" as const;


/**
 * Stable identities.
 */
export type AuthTokenId =
  string;


export type AuthTokenCodecId =
  string;


/**
 * Serialized token.
 *
 * The branded alias documents intent without claiming a particular wire
 * format.
 */
export type SerializedAuthToken =
  string;


/**
 * Token verification outcomes.
 */
export const AUTH_TOKEN_VERIFICATION_STATUSES =
  Object.freeze([
    "valid",
    "invalid",
    "expired",
    "not-active",
    "revoked",
    "unknown",
  ] as const);


export type AuthTokenVerificationStatus =
  typeof AUTH_TOKEN_VERIFICATION_STATUSES[number];


/**
 * Diagnostic severity.
 */
export const AUTH_TOKEN_DIAGNOSTIC_SEVERITIES =
  Object.freeze([
    "information",
    "warning",
    "error",
  ] as const);


export type AuthTokenDiagnosticSeverity =
  typeof AUTH_TOKEN_DIAGNOSTIC_SEVERITIES[number];


/**
 * Canonical token claims.
 *
 * These claims are meaningful only after successful codec verification.
 * Constructing this object does not establish authenticity.
 */
export interface AuthTokenClaims {
  readonly type:
    typeof AUTH_TOKEN_CLAIMS_TYPE;

  readonly id:
    AuthTokenId;

  readonly issuer:
    string;

  readonly subject:
    string;

  readonly audience:
    readonly string[];

  readonly scopes:
    readonly string[];

  readonly claims:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

  readonly issuedAt:
    string;

  readonly notBefore?:
    string;

  readonly expiresAt:
    string;
}


/**
 * Token-claim creation input.
 */
export interface CreateAuthTokenClaimsInput {
  readonly id:
    AuthTokenId;

  readonly issuer:
    string;

  readonly subject:
    string;

  readonly audience:
    readonly string[];

  readonly scopes?:
    readonly string[];

  readonly claims?:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

  readonly issuedAt?:
    string;

  readonly notBefore?:
    string;

  readonly expiresAt:
    string;
}


/**
 * Token verification diagnostic.
 */
export interface AuthTokenDiagnostic {
  readonly code:
    string;

  readonly severity:
    AuthTokenDiagnosticSeverity;

  readonly message:
    string;

  readonly path?:
    string;
}


/**
 * Provider-neutral codec verification result.
 *
 * codecs must return canonical claims only after completing their own
 * format, integrity, and cryptographic verification.
 */
export type AuthTokenCodecVerification =
  | {
      readonly status:
        "verified";

      readonly claims:
        AuthTokenClaims;

      readonly diagnostics?:
        readonly AuthTokenDiagnostic[];

      readonly evidenceIds?:
        readonly string[];

      readonly assumptionIds?:
        readonly string[];

      readonly unknowns?:
        readonly string[];

      readonly conflicts?:
        readonly string[];
    }
  | {
      readonly status:
        "invalid"
        | "unknown";

      readonly diagnostics:
        readonly AuthTokenDiagnostic[];

      readonly evidenceIds?:
        readonly string[];

      readonly assumptionIds?:
        readonly string[];

      readonly unknowns?:
        readonly string[];

      readonly conflicts?:
        readonly string[];
    };


/**
 * Provider-neutral token codec.
 *
 * A codec may implement JWT, PASETO, opaque references, platform-native
 * tokens, or another explicitly configured format.
 */
export interface AuthTokenCodec {
  readonly id:
    AuthTokenCodecId;

  issue(
    claims:
      AuthTokenClaims,
  ):
    | SerializedAuthToken
    | Promise<
        SerializedAuthToken
      >;

  verify(
    token:
      SerializedAuthToken,
  ):
    | AuthTokenCodecVerification
    | Promise<
        AuthTokenCodecVerification
      >;
}


/**
 * Optional revocation boundary.
 *
 * Revocation storage and distribution remain outside this module.
 */
export interface AuthTokenRevocationChecker {
  isRevoked(
    tokenId:
      AuthTokenId,

    claims:
      AuthTokenClaims,
  ):
    | boolean
    | Promise<
        boolean
      >;
}


/**
 * Token issuance options.
 */
export interface IssueAuthTokenOptions {
  readonly codec:
    AuthTokenCodec;

  readonly runtime?:
    Partial<
      AuthTokenRuntime
    >;
}


/**
 * Verification requirements.
 *
 * Omitted issuer and audience constraints are not inferred.
 */
export interface VerifyAuthTokenOptions {
  readonly codec:
    AuthTokenCodec;

  readonly issuer?:
    string;

  readonly audience?:
    readonly string[];

  readonly requireAllAudiences?:
    boolean;

  readonly revocationChecker?:
    AuthTokenRevocationChecker;

  readonly attribution:
    ReasoningAttribution;

  readonly runtime?:
    Partial<
      AuthTokenRuntime
    >;
}


/**
 * Canonical immutable verification artifact.
 */
export interface AuthTokenVerificationResult {
  readonly type:
    typeof AUTH_TOKEN_VERIFICATION_TYPE;

  readonly codecId:
    AuthTokenCodecId;

  readonly status:
    AuthTokenVerificationStatus;

  readonly claims?:
    AuthTokenClaims;

  readonly diagnostics:
    readonly AuthTokenDiagnostic[];

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly attribution:
    ReasoningAttribution;

  readonly verifiedAt:
    string;
}


/**
 * Runtime.
 */
export interface AuthTokenRuntime {
  readonly now:
    () => string;
}


/**
 * Create canonical claims before provider-specific encoding.
 *
 * This validates structure and timing only. It does not sign, encode, or
 * authenticate the claims.
 */
export function createAuthTokenClaims(
  input:
    CreateAuthTokenClaimsInput,

  runtimeInput?:
    Partial<
      AuthTokenRuntime
    >,
): AuthTokenClaims {
  validateCreateClaimsInput(
    input,
  );

  const runtime =
    createRuntime(
      runtimeInput,
    );

  const issuedAt =
    input.issuedAt
    ?? runtime.now();

  validateTimestamp(
    issuedAt,
    "authTokenClaims.issuedAt",
  );

  const claims:
    AuthTokenClaims = {
    type:
      AUTH_TOKEN_CLAIMS_TYPE,

    id:
      input.id,

    issuer:
      input.issuer,

    subject:
      input.subject,

    audience:
      frozenStrings(
        input.audience,
      ),

    scopes:
      frozenStrings(
        input.scopes
        ?? [],
      ),

    claims:
      clonePortableObject(
        input.claims
        ?? {},
      ),

    issuedAt,

    ...(input.notBefore
      !== undefined
      ? {
          notBefore:
            input.notBefore,
        }
      : {}),

    expiresAt:
      input.expiresAt,
  };

  assertAuthTokenClaims(
    claims,
  );

  return deepFreeze(
    claims,
  );
}


/**
 * Issue one serialized token through an injected codec.
 *
 * Successful issuance means the codec produced a non-empty serialized
 * value. It does not mean a recipient will accept or authorize it.
 */
export async function issueAuthToken(
  claims:
    AuthTokenClaims,

  options:
    IssueAuthTokenOptions,
): Promise<
  SerializedAuthToken
> {
  assertAuthTokenClaims(
    claims,
  );

  validateIssueOptions(
    options,
  );

  const token =
    await options.codec.issue(
      claims,
    );

  validateSerializedToken(
    token,
  );

  return token;
}


/**
 * Verify one serialized token.
 *
 * Verification is deny-oriented:
 *
 *   - codec failure becomes invalid;
 *   - malformed verified claims become invalid;
 *   - expired and not-active claims receive explicit statuses;
 *   - issuer and audience mismatches become invalid;
 *   - revocation-check failure becomes unknown;
 *   - no authorization decision is produced.
 */
export async function verifyAuthToken(
  token:
    SerializedAuthToken,

  options:
    VerifyAuthTokenOptions,
): Promise<
  AuthTokenVerificationResult
> {
  validateSerializedToken(
    token,
  );

  validateVerifyOptions(
    options,
  );

  const runtime =
    createRuntime(
      options.runtime,
    );

  const verifiedAt =
    runtime.now();

  validateTimestamp(
    verifiedAt,
    "authTokenVerification.verifiedAt",
  );

  let codecResult:
    AuthTokenCodecVerification;

  try {
    codecResult =
      await options.codec.verify(
        token,
      );
  } catch (
    error:
      unknown
  ) {
    return createVerificationResult({
      codecId:
        options.codec.id,

      status:
        "invalid",

      diagnostics: [
        diagnosticFromError(
          error,
          "auth-token-codec-failed",
          "Token codec verification failed.",
        ),
      ],

      unknowns: [
        "The token codec did not produce a completed verification result.",
      ],

      attribution:
        options.attribution,

      verifiedAt,
    });
  }

  validateCodecVerification(
    codecResult,
  );

  if (
    codecResult.status !== "verified"
  ) {
    return createVerificationResult({
      codecId:
        options.codec.id,

      status:
        codecResult.status
          === "invalid"
          ? "invalid"
          : "unknown",

      diagnostics:
        codecResult.diagnostics,

      evidenceIds:
        codecResult.evidenceIds,

      assumptionIds:
        codecResult.assumptionIds,

      unknowns:
        codecResult.unknowns,

      conflicts:
        codecResult.conflicts,

      attribution:
        options.attribution,

      verifiedAt,
    });
  }

  const claims =
    codecResult.claims;

  const verificationTime =
    Date.parse(
      verifiedAt,
    );

  if (
    verificationTime >= Date.parse(
      claims.expiresAt,
    )
  ) {
    return createVerificationResult({
      codecId:
        options.codec.id,

      status:
        "expired",

      claims,

      diagnostics: [
        ...(
          codecResult.diagnostics
          ?? []
        ),

        {
          code:
            "auth-token-expired",

          severity:
            "information",

          message:
            "The token expiration time has passed.",
        },
      ],

      evidenceIds:
        codecResult.evidenceIds,

      assumptionIds:
        codecResult.assumptionIds,

      unknowns:
        codecResult.unknowns,

      conflicts:
        codecResult.conflicts,

      attribution:
        options.attribution,

      verifiedAt,
    });
  }

  if (
    claims.notBefore !== undefined
    && verificationTime < Date.parse(
      claims.notBefore,
    )
  ) {
    return createVerificationResult({
      codecId:
        options.codec.id,

      status:
        "not-active",

      claims,

      diagnostics: [
        ...(
          codecResult.diagnostics
          ?? []
        ),

        {
          code:
            "auth-token-not-active",

          severity:
            "information",

          message:
            "The token is not active before its notBefore time.",
        },
      ],

      evidenceIds:
        codecResult.evidenceIds,

      assumptionIds:
        codecResult.assumptionIds,

      unknowns:
        codecResult.unknowns,

      conflicts:
        codecResult.conflicts,

      attribution:
        options.attribution,

      verifiedAt,
    });
  }

  if (
    options.issuer !== undefined
    && claims.issuer
      !== options.issuer
  ) {
    return createVerificationResult({
      codecId:
        options.codec.id,

      status:
        "invalid",

      claims,

      diagnostics: [
        ...(
          codecResult.diagnostics
          ?? []
        ),

        {
          code:
            "auth-token-issuer-mismatch",

          severity:
            "error",

          message:
            "The token issuer does not match the required issuer.",
        },
      ],

      conflicts: [
        ...(
          codecResult.conflicts
          ?? []
        ),

        `Required issuer: ${options.issuer}`,

        `Token issuer: ${claims.issuer}`,
      ],

      evidenceIds:
        codecResult.evidenceIds,

      assumptionIds:
        codecResult.assumptionIds,

      unknowns:
        codecResult.unknowns,

      attribution:
        options.attribution,

      verifiedAt,
    });
  }

  if (
    options.audience !== undefined
    && options.audience.length > 0
    && !audienceMatches(
      claims.audience,
      options.audience,
      options.requireAllAudiences
      ?? false,
    )
  ) {
    return createVerificationResult({
      codecId:
        options.codec.id,

      status:
        "invalid",

      claims,

      diagnostics: [
        ...(
          codecResult.diagnostics
          ?? []
        ),

        {
          code:
            "auth-token-audience-mismatch",

          severity:
            "error",

          message:
            "The token audience does not satisfy the required audience.",
        },
      ],

      conflicts: [
        ...(
          codecResult.conflicts
          ?? []
        ),

        "The required and declared token audiences do not match.",
      ],

      evidenceIds:
        codecResult.evidenceIds,

      assumptionIds:
        codecResult.assumptionIds,

      unknowns:
        codecResult.unknowns,

      attribution:
        options.attribution,

      verifiedAt,
    });
  }

  if (
    options.revocationChecker
    !== undefined
  ) {
    let revoked:
      boolean;

    try {
      revoked =
        await options
          .revocationChecker
          .isRevoked(
            claims.id,
            claims,
          );
    } catch (
      error:
        unknown
    ) {
      return createVerificationResult({
        codecId:
          options.codec.id,

        status:
          "unknown",

        claims,

        diagnostics: [
          ...(
            codecResult.diagnostics
            ?? []
          ),

          diagnosticFromError(
            error,
            "auth-token-revocation-check-failed",
            "Token revocation could not be established.",
          ),
        ],

        evidenceIds:
          codecResult.evidenceIds,

        assumptionIds:
          codecResult.assumptionIds,

        unknowns: [
          ...(
            codecResult.unknowns
            ?? []
          ),

          "Token revocation status is unknown.",
        ],

        conflicts:
          codecResult.conflicts,

        attribution:
          options.attribution,

        verifiedAt,
      });
    }

    if (
      revoked
    ) {
      return createVerificationResult({
        codecId:
          options.codec.id,

        status:
          "revoked",

        claims,

        diagnostics: [
          ...(
            codecResult.diagnostics
            ?? []
          ),

          {
            code:
              "auth-token-revoked",

            severity:
              "warning",

            message:
              "The token identifier is recorded as revoked.",
          },
        ],

        evidenceIds:
          codecResult.evidenceIds,

        assumptionIds:
          codecResult.assumptionIds,

        unknowns:
          codecResult.unknowns,

        conflicts:
          codecResult.conflicts,

        attribution:
          options.attribution,

        verifiedAt,
      });
    }
  }

  return createVerificationResult({
    codecId:
      options.codec.id,

    status:
      "valid",

    claims,

    diagnostics:
      codecResult.diagnostics,

    evidenceIds:
      codecResult.evidenceIds,

    assumptionIds:
      codecResult.assumptionIds,

    unknowns:
      codecResult.unknowns,

    conflicts:
      codecResult.conflicts,

    attribution:
      options.attribution,

    verifiedAt,
  });
}


/**
 * Return whether verification completed with valid token status.
 *
 * This does not authorize an action.
 */
export function isAuthTokenValid(
  result:
    AuthTokenVerificationResult,
): boolean {
  assertAuthTokenVerificationResult(
    result,
  );

  return result.status
    === "valid";
}


/**
 * Return verified claims or throw.
 *
 * This proves only that the canonical verification artifact reports a
 * valid token. Authorization remains a separate operation.
 */
export function requireValidAuthToken(
  result:
    AuthTokenVerificationResult,
): AuthTokenClaims {
  assertAuthTokenVerificationResult(
    result,
  );

  if (
    result.status !== "valid"
    || result.claims === undefined
  ) {
    throw tokenError(
      "AUTH_TOKEN_NOT_VALID",
      `Token verification status is ${result.status}.`,
    );
  }

  return result.claims;
}


/**
 * Validate canonical claims.
 */
export function assertAuthTokenClaims(
  value:
    unknown,
): asserts value is AuthTokenClaims {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw tokenError(
      "INVALID_AUTH_TOKEN_CLAIMS",
      "Auth token claims must be an ordinary object.",
    );
  }

  if (
    value.type !== AUTH_TOKEN_CLAIMS_TYPE
  ) {
    throw tokenError(
      "INVALID_AUTH_TOKEN_CLAIMS_TYPE",
      "Auth token claims have an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "authTokenClaims.id",
  );

  validateRequiredString(
    value.issuer,
    "authTokenClaims.issuer",
  );

  validateRequiredString(
    value.subject,
    "authTokenClaims.subject",
  );

  validateStringCollection(
    value.audience,
    "authTokenClaims.audience",
  );

  if (
    value.audience.length === 0
  ) {
    throw tokenError(
      "EMPTY_AUTH_TOKEN_AUDIENCE",
      "Auth token claims require at least one audience.",
    );
  }

  validateStringCollection(
    value.scopes,
    "authTokenClaims.scopes",
  );

  validatePortableObject(
    value.claims,
    "authTokenClaims.claims",
  );

  validateTimestamp(
    value.issuedAt,
    "authTokenClaims.issuedAt",
  );

  if (
    value.notBefore !== undefined
  ) {
    validateTimestamp(
      value.notBefore,
      "authTokenClaims.notBefore",
    );
  }

  validateTimestamp(
    value.expiresAt,
    "authTokenClaims.expiresAt",
  );

  const issuedAt =
    Date.parse(
      value.issuedAt,
    );

  const expiresAt =
    Date.parse(
      value.expiresAt,
    );

  if (
    expiresAt <= issuedAt
  ) {
    throw tokenError(
      "INVALID_AUTH_TOKEN_TIME_RANGE",
      "Auth token expiresAt must follow issuedAt.",
    );
  }

  if (
    value.notBefore !== undefined
    && Date.parse(
      value.notBefore,
    ) >= expiresAt
  ) {
    throw tokenError(
      "INVALID_AUTH_TOKEN_TIME_RANGE",
      "Auth token notBefore must precede expiresAt.",
    );
  }
}


/**
 * Non-throwing claims guard.
 */
export function isAuthTokenClaims(
  value:
    unknown,
): value is AuthTokenClaims {
  try {
    assertAuthTokenClaims(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate one verification artifact.
 */
export function assertAuthTokenVerificationResult(
  value:
    unknown,
): asserts value is AuthTokenVerificationResult {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw tokenError(
      "INVALID_AUTH_TOKEN_VERIFICATION",
      "Auth token verification result must be an ordinary object.",
    );
  }

  if (
    value.type
    !== AUTH_TOKEN_VERIFICATION_TYPE
  ) {
    throw tokenError(
      "INVALID_AUTH_TOKEN_VERIFICATION_TYPE",
      "Auth token verification has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.codecId,
    "authTokenVerification.codecId",
  );

  if (
    !isAuthTokenVerificationStatus(
      value.status,
    )
  ) {
    throw tokenError(
      "INVALID_AUTH_TOKEN_VERIFICATION_STATUS",
      "Auth token verification has an unsupported status.",
    );
  }

  if (
    value.claims !== undefined
  ) {
    assertAuthTokenClaims(
      value.claims,
    );
  }

  if (
    value.status === "valid"
    && value.claims === undefined
  ) {
    throw tokenError(
      "VALID_AUTH_TOKEN_WITHOUT_CLAIMS",
      "Valid token verification requires canonical claims.",
    );
  }

  validateDiagnostics(
    value.diagnostics,
  );

  validateStringCollection(
    value.evidenceIds,
    "authTokenVerification.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "authTokenVerification.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "authTokenVerification.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "authTokenVerification.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.verifiedAt,
    "authTokenVerification.verifiedAt",
  );
}


/**
 * Non-throwing verification guard.
 */
export function isAuthTokenVerificationResult(
  value:
    unknown,
): value is AuthTokenVerificationResult {
  try {
    assertAuthTokenVerificationResult(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Vocabulary guards.
 */
export function isAuthTokenVerificationStatus(
  value:
    unknown,
): value is AuthTokenVerificationStatus {
  return includesString(
    AUTH_TOKEN_VERIFICATION_STATUSES,
    value,
  );
}


export function isAuthTokenDiagnosticSeverity(
  value:
    unknown,
): value is AuthTokenDiagnosticSeverity {
  return includesString(
    AUTH_TOKEN_DIAGNOSTIC_SEVERITIES,
    value,
  );
}


/**
 * Materialize an immutable verification result.
 */
function createVerificationResult(
  input:
    {
      readonly codecId:
        AuthTokenCodecId;

      readonly status:
        AuthTokenVerificationStatus;

      readonly claims?:
        AuthTokenClaims;

      readonly diagnostics?:
        readonly AuthTokenDiagnostic[];

      readonly evidenceIds?:
        readonly string[];

      readonly assumptionIds?:
        readonly string[];

      readonly unknowns?:
        readonly string[];

      readonly conflicts?:
        readonly string[];

      readonly attribution:
        ReasoningAttribution;

      readonly verifiedAt:
        string;
    },
): AuthTokenVerificationResult {
  const result:
    AuthTokenVerificationResult = {
    type:
      AUTH_TOKEN_VERIFICATION_TYPE,

    codecId:
      input.codecId,

    status:
      input.status,

    ...(input.claims !== undefined
      ? {
          claims:
            deepFreeze({
              ...input.claims,

              audience:
                frozenStrings(
                  input.claims.audience,
                ),

              scopes:
                frozenStrings(
                  input.claims.scopes,
                ),

              claims:
                clonePortableObject(
                  input.claims.claims,
                ),
            }),
        }
      : {}),

    diagnostics:
      deepFreeze([
        ...(input.diagnostics
          ?? []),
      ]),

    evidenceIds:
      uniqueStrings(
        input.evidenceIds
        ?? [],
      ),

    assumptionIds:
      uniqueStrings(
        input.assumptionIds
        ?? [],
      ),

    unknowns:
      uniqueStrings(
        input.unknowns
        ?? [],
      ),

    conflicts:
      uniqueStrings(
        input.conflicts
        ?? [],
      ),

    attribution:
      freezeAttribution(
        input.attribution,
      ),

    verifiedAt:
      input.verifiedAt,
  };

  assertAuthTokenVerificationResult(
    result,
  );

  return deepFreeze(
    result,
  );
}


/**
 * Codec verification validation.
 */
function validateCodecVerification(
  value:
    unknown,
): asserts value is AuthTokenCodecVerification {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.status !== "verified"
      && value.status !== "invalid"
      && value.status !== "unknown"
    )
  ) {
    throw tokenError(
      "INVALID_AUTH_TOKEN_CODEC_RESULT",
      "Auth token codec returned an invalid verification result.",
    );
  }

  if (
    value.status === "verified"
  ) {
    assertAuthTokenClaims(
      value.claims,
    );
  } else {
    validateDiagnostics(
      value.diagnostics,
    );
  }

  validateDiagnostics(
    value.diagnostics
    ?? [],
  );

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "authTokenCodecResult.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds
    ?? [],
    "authTokenCodecResult.assumptionIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "authTokenCodecResult.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "authTokenCodecResult.conflicts",
  );
}


/**
 * Input validation.
 */
function validateCreateClaimsInput(
  value:
    unknown,
): asserts value is CreateAuthTokenClaimsInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw tokenError(
      "INVALID_AUTH_TOKEN_CLAIMS_INPUT",
      "Auth token claims input must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "authTokenClaimsInput.id",
  );

  validateRequiredString(
    value.issuer,
    "authTokenClaimsInput.issuer",
  );

  validateRequiredString(
    value.subject,
    "authTokenClaimsInput.subject",
  );

  validateStringCollection(
    value.audience,
    "authTokenClaimsInput.audience",
  );

  if (
    value.audience.length === 0
  ) {
    throw tokenError(
      "EMPTY_AUTH_TOKEN_AUDIENCE",
      "Auth token claims require at least one audience.",
    );
  }

  validateStringCollection(
    value.scopes
    ?? [],
    "authTokenClaimsInput.scopes",
  );

  validatePortableObject(
    value.claims
    ?? {},
    "authTokenClaimsInput.claims",
  );

  if (
    value.issuedAt !== undefined
  ) {
    validateTimestamp(
      value.issuedAt,
      "authTokenClaimsInput.issuedAt",
    );
  }

  if (
    value.notBefore !== undefined
  ) {
    validateTimestamp(
      value.notBefore,
      "authTokenClaimsInput.notBefore",
    );
  }

  validateTimestamp(
    value.expiresAt,
    "authTokenClaimsInput.expiresAt",
  );
}


function validateIssueOptions(
  value:
    unknown,
): asserts value is IssueAuthTokenOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw tokenError(
      "INVALID_AUTH_TOKEN_OPTIONS",
      "Auth token issuance options must be an ordinary object.",
    );
  }

  validateCodec(
    value.codec,
  );

  if (
    value.runtime !== undefined
  ) {
    validateRuntimeInput(
      value.runtime,
    );
  }
}


function validateVerifyOptions(
  value:
    unknown,
): asserts value is VerifyAuthTokenOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw tokenError(
      "INVALID_AUTH_TOKEN_OPTIONS",
      "Auth token verification options must be an ordinary object.",
    );
  }

  validateCodec(
    value.codec,
  );

  if (
    value.issuer !== undefined
  ) {
    validateRequiredString(
      value.issuer,
      "authTokenOptions.issuer",
    );
  }

  validateStringCollection(
    value.audience
    ?? [],
    "authTokenOptions.audience",
  );

  if (
    value.requireAllAudiences !== undefined
    && typeof value.requireAllAudiences
      !== "boolean"
  ) {
    throw tokenError(
      "INVALID_AUTH_TOKEN_FIELD",
      "requireAllAudiences must be boolean.",
    );
  }

  if (
    value.revocationChecker
      !== undefined
    && (
      !isOrdinaryRecord(
        value.revocationChecker,
      )
      || typeof value
        .revocationChecker
        .isRevoked !== "function"
    )
  ) {
    throw tokenError(
      "INVALID_AUTH_TOKEN_REVOCATION_CHECKER",
      "Auth token revocation checker is invalid.",
    );
  }

  validateAttribution(
    value.attribution,
  );

  if (
    value.runtime !== undefined
  ) {
    validateRuntimeInput(
      value.runtime,
    );
  }
}


/**
 * Codec validation.
 */
function validateCodec(
  value:
    unknown,
): asserts value is AuthTokenCodec {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw tokenError(
      "INVALID_AUTH_TOKEN_CODEC",
      "Auth token codec must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "authTokenCodec.id",
  );

  if (
    typeof value.issue !== "function"
    || typeof value.verify
      !== "function"
  ) {
    throw tokenError(
      "INVALID_AUTH_TOKEN_CODEC",
      "Auth token codec must expose issue and verify operations.",
    );
  }
}


/**
 * Diagnostic validation.
 */
function validateDiagnostics(
  value:
    unknown,
): asserts value is readonly AuthTokenDiagnostic[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw tokenError(
      "INVALID_AUTH_TOKEN_DIAGNOSTICS",
      "Auth token diagnostics must be an array.",
    );
  }

  for (
    const diagnostic
    of value
  ) {
    if (
      !isOrdinaryRecord(
        diagnostic,
      )
    ) {
      throw tokenError(
        "INVALID_AUTH_TOKEN_DIAGNOSTIC",
        "Auth token diagnostic must be an ordinary object.",
      );
    }

    validateRequiredString(
      diagnostic.code,
      "authTokenDiagnostic.code",
    );

    if (
      !isAuthTokenDiagnosticSeverity(
        diagnostic.severity,
      )
    ) {
      throw tokenError(
        "INVALID_AUTH_TOKEN_DIAGNOSTIC",
        "Auth token diagnostic has an unsupported severity.",
      );
    }

    validateRequiredString(
      diagnostic.message,
      "authTokenDiagnostic.message",
    );

    if (
      diagnostic.path !== undefined
    ) {
      validateRequiredString(
        diagnostic.path,
        "authTokenDiagnostic.path",
      );
    }
  }
}


/**
 * Error vocabulary.
 */
export type AuthTokenErrorCode =
  | "INVALID_AUTH_TOKEN_OPTIONS"
  | "INVALID_AUTH_TOKEN_CLAIMS_INPUT"
  | "INVALID_AUTH_TOKEN_CLAIMS"
  | "INVALID_AUTH_TOKEN_CLAIMS_TYPE"
  | "EMPTY_AUTH_TOKEN_AUDIENCE"
  | "INVALID_AUTH_TOKEN_TIME_RANGE"
  | "INVALID_AUTH_TOKEN_VERIFICATION"
  | "INVALID_AUTH_TOKEN_VERIFICATION_TYPE"
  | "INVALID_AUTH_TOKEN_VERIFICATION_STATUS"
  | "VALID_AUTH_TOKEN_WITHOUT_CLAIMS"
  | "INVALID_AUTH_TOKEN_CODEC"
  | "INVALID_AUTH_TOKEN_CODEC_RESULT"
  | "INVALID_AUTH_TOKEN_REVOCATION_CHECKER"
  | "INVALID_AUTH_TOKEN_DIAGNOSTICS"
  | "INVALID_AUTH_TOKEN_DIAGNOSTIC"
  | "INVALID_AUTH_TOKEN_ATTRIBUTION"
  | "INVALID_AUTH_TOKEN_RUNTIME"
  | "INVALID_AUTH_TOKEN_TIMESTAMP"
  | "INVALID_AUTH_TOKEN_FIELD"
  | "DUPLICATE_AUTH_TOKEN_VALUE"
  | "AUTH_TOKEN_NOT_VALID";


export interface AuthTokenErrorOptions {
  readonly code:
    AuthTokenErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical token structural/runtime failure.
 */
export class AuthTokenError
  extends Error {

  readonly code:
    AuthTokenErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      AuthTokenErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "AuthTokenError";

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


function tokenError(
  code:
    AuthTokenErrorCode,

  message:
    string,

  path?:
    string,
): AuthTokenError {
  return new AuthTokenError({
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
 * Runtime.
 */
function validateRuntimeInput(
  value:
    unknown,
): asserts value is Partial<
  AuthTokenRuntime
> {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.now !== undefined
      && typeof value.now !== "function"
    )
  ) {
    throw tokenError(
      "INVALID_AUTH_TOKEN_RUNTIME",
      "Auth token runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      AuthTokenRuntime
    >
    | undefined,
): AuthTokenRuntime {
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
  });
}


/**
 * Attribution.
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
    throw tokenError(
      "INVALID_AUTH_TOKEN_ATTRIBUTION",
      "Auth token attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "authTokenAttribution.observerContextId",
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
        "authTokenAttribution",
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
 * Audience matching.
 */
function audienceMatches(
  declared:
    readonly string[],

  required:
    readonly string[],

  requireAll:
    boolean,
): boolean {
  const matches =
    required.map(
      audience =>
        declared.includes(
          audience,
        ),
    );

  return requireAll
    ? matches.every(
        Boolean,
      )
    : matches.some(
        Boolean,
      );
}


/**
 * Portable value handling.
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
    throw tokenError(
      "INVALID_AUTH_TOKEN_FIELD",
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
function validateSerializedToken(
  value:
    unknown,
): asserts value is SerializedAuthToken {
  validateRequiredString(
    value,
    "serializedAuthToken",
  );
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
    throw tokenError(
      "INVALID_AUTH_TOKEN_FIELD",
      `${path} must be an array.`,
      path,
    );
  }

  for (
    const item
    of value
  ) {
    validateRequiredString(
      item,
      path,
    );
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
  );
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
    throw tokenError(
      "INVALID_AUTH_TOKEN_FIELD",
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
    throw tokenError(
      "INVALID_AUTH_TOKEN_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


function assertUniqueStrings(
  values:
    readonly string[],

  path:
    string,
): void {
  const seen =
    new Set<string>();

  for (
    const value
    of values
  ) {
    if (
      seen.has(
        value,
      )
    ) {
      throw tokenError(
        "DUPLICATE_AUTH_TOKEN_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
    );
  }
}


function uniqueStrings<
  T extends string,
>(
  values:
    readonly T[],
): readonly T[] {
  return Object.freeze([
    ...new Set(
      values,
    ),
  ]);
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


function diagnosticFromError(
  error:
    unknown,

  code:
    string,

  fallback:
    string,
): AuthTokenDiagnostic {
  return Object.freeze({
    code,

    severity:
      "error",

    message:
      error instanceof Error
      && error.message.trim().length > 0
        ? error.message
        : typeof error === "string"
          && error.trim().length > 0
          ? error
          : fallback,
  });
}


function includesString<
  T extends readonly string[],
>(
  vocabulary:
    T,

  value:
    unknown,
): value is T[number] {
  return (
    typeof value === "string"
    && (
      vocabulary as readonly string[]
    ).includes(
      value,
    )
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
