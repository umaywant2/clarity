/**
 * NIMMS / Auth
 * Canonical claim-evaluation boundary.
 *
 * Claims are portable assertions associated with a registration, token,
 * authenticated identity, or another explicitly identified source.
 *
 * This module preserves:
 *
 *   - portable claim values;
 *   - canonical claim paths;
 *   - explicit claim provenance;
 *   - verified and unverified claim state;
 *   - exact and structural matching;
 *   - any/all requirement semantics;
 *   - immutable claim sets;
 *   - structured evaluation results;
 *   - explicit unknowns and conflicts.
 *
 * It does NOT:
 *
 *   - verify tokens;
 *   - authenticate principals;
 *   - establish claim truth;
 *   - trust an issuer automatically;
 *   - interpret scopes;
 *   - infer roles;
 *   - authorize actions;
 *   - promote registered claims into verified claims;
 *   - merge conflicting claims silently;
 *   - treat claim presence as user confirmation;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   claim present           != claim verified
 *   claim verified          != claim true
 *   issuer identified       != issuer trusted
 *   claim matched           != action authorized
 *   claim absent            != claim false
 *   claim conflict          != conflict resolved
 *   registered claim        != authenticated claim
 *   token claim             != permission granted
 */

import type {
  AuthorizationPrincipal,
} from "./authorize";

import type {
  AuthRegistration,
} from "./register";

import {
  assertAuthRegistration,
} from "./register";

import type {
  AuthTokenClaims,
  AuthTokenVerificationResult,
} from "./token";

import {
  assertAuthTokenClaims,
  assertAuthTokenVerificationResult,
} from "./token";

import type {
  ToolValue,
} from "../tools/tool";

import {
  isToolValue,
} from "../tools/tool";


/**
 * Structural discriminators.
 */
export const AUTH_CLAIM_SET_TYPE =
  "nimms-auth-claim-set" as const;


export const AUTH_CLAIM_EVALUATION_TYPE =
  "nimms-auth-claim-evaluation" as const;


/**
 * Canonical path separator.
 */
export const AUTH_CLAIM_PATH_SEPARATOR =
  "." as const;


/**
 * Claim path constraints.
 */
export const AUTH_CLAIM_PATH_MAX_LENGTH =
  256 as const;


export const AUTH_CLAIM_PATH_MAX_SEGMENTS =
  16 as const;


/**
 * Canonical claim path.
 *
 * Examples:
 *
 *   tenant
 *   profile.department
 *   identity.email_verified
 *   authorization.level
 */
export type AuthClaimPath =
  string;


/**
 * Claim-value comparison operators.
 */
export const AUTH_CLAIM_OPERATORS =
  Object.freeze([
    "exists",
    "absent",
    "equals",
    "not-equals",
    "includes",
    "not-includes",
    "one-of",
    "none-of",
  ] as const);


export type AuthClaimOperator =
  typeof AUTH_CLAIM_OPERATORS[number];


/**
 * Requirement combination.
 */
export const AUTH_CLAIM_REQUIREMENT_MODES =
  Object.freeze([
    "all",
    "any",
  ] as const);


export type AuthClaimRequirementMode =
  typeof AUTH_CLAIM_REQUIREMENT_MODES[number];


/**
 * Evaluation outcomes.
 */
export const AUTH_CLAIM_EVALUATION_STATUSES =
  Object.freeze([
    "satisfied",
    "unsatisfied",
    "unknown",
    "conflict",
  ] as const);


export type AuthClaimEvaluationStatus =
  typeof AUTH_CLAIM_EVALUATION_STATUSES[number];


/**
 * Claim-set provenance kinds.
 */
export const AUTH_CLAIM_SOURCE_KINDS =
  Object.freeze([
    "registration",
    "token",
    "identity-provider",
    "authentication",
    "system",
    "external",
    "custom",
    "unknown",
  ] as const);


export type AuthClaimSourceKind =
  typeof AUTH_CLAIM_SOURCE_KINDS[number];


/**
 * Explicit claim provenance.
 */
export interface AuthClaimSource {
  readonly kind:
    AuthClaimSourceKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly id?:
    string;

  readonly issuer?:
    string;

  readonly reference?:
    string;

  readonly unknowns:
    readonly string[];
}


/**
 * Canonical immutable claim set.
 *
 * verified means the supplied producer explicitly established the claim
 * set through its own verification boundary. It does not mean every
 * claim is objectively true.
 */
export interface AuthClaimSet {
  readonly type:
    typeof AUTH_CLAIM_SET_TYPE;

  readonly subjectId:
    string;

  readonly claims:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

  readonly source:
    AuthClaimSource;

  readonly verified:
    boolean;

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Claim-set construction input.
 */
export interface CreateAuthClaimSetInput {
  readonly subjectId:
    string;

  readonly claims:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

  readonly source:
    AuthClaimSource;

  readonly verified?:
    boolean;

  readonly evidenceIds?:
    readonly string[];

  readonly assumptionIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];
}


/**
 * One claim condition.
 */
export interface AuthClaimCondition {
  readonly path:
    AuthClaimPath;

  readonly operator:
    AuthClaimOperator;

  /**
   * Required only for value-comparison operators.
   */
  readonly value?:
    ToolValue;

  /**
   * When true, the claim set must be verified before this condition may
   * be satisfied.
   */
  readonly requireVerified:
    boolean;
}


/**
 * Combined claim requirement.
 */
export interface AuthClaimRequirement {
  readonly conditions:
    readonly AuthClaimCondition[];

  readonly mode:
    AuthClaimRequirementMode;
}


/**
 * Evaluation of one condition.
 */
export interface AuthClaimConditionResult {
  readonly condition:
    AuthClaimCondition;

  readonly status:
    "matched"
    | "unmatched"
    | "unknown"
    | "conflict";

  readonly actualValue?:
    ToolValue;

  readonly reason:
    string;
}


/**
 * Canonical immutable claim evaluation.
 */
export interface AuthClaimEvaluation {
  readonly type:
    typeof AUTH_CLAIM_EVALUATION_TYPE;

  readonly status:
    AuthClaimEvaluationStatus;

  readonly claimSet:
    AuthClaimSet;

  readonly requirement:
    AuthClaimRequirement;

  readonly conditionResults:
    readonly AuthClaimConditionResult[];

  readonly missingPaths:
    readonly AuthClaimPath[];

  readonly reason:
    string;

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Create a canonical immutable claim set.
 */
export function createAuthClaimSet(
  input:
    CreateAuthClaimSetInput,
): AuthClaimSet {
  validateCreateClaimSetInput(
    input,
  );

  const claimSet:
    AuthClaimSet = {
    type:
      AUTH_CLAIM_SET_TYPE,

    subjectId:
      input.subjectId,

    claims:
      clonePortableObject(
        input.claims,
      ),

    source:
      freezeClaimSource(
        input.source,
      ),

    verified:
      input.verified
      ?? false,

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
  };

  assertAuthClaimSet(
    claimSet,
  );

  return deepFreeze(
    claimSet,
  );
}


/**
 * Create a claim set from one principal registration.
 *
 * Registration claims remain unverified.
 */
export function createClaimSetFromRegistration(
  registration:
    AuthRegistration,
): AuthClaimSet {
  assertAuthRegistration(
    registration,
  );

  return createAuthClaimSet({
    subjectId:
      registration.principalId,

    claims:
      registration.claims,

    source: {
      kind:
        "registration",

      id:
        registration.principalId,

      unknowns:
        Object.freeze([]),
    },

    verified:
      false,

    unknowns: [
      ...registration.unknowns,

      "Registration does not verify claim provenance or truth.",
    ],
  });
}


/**
 * Create a claim set from canonical token claims.
 *
 * The caller must state whether the source claims crossed a successful
 * token-verification boundary.
 */
export function createClaimSetFromTokenClaims(
  tokenClaims:
    AuthTokenClaims,

  verified:
    boolean = false,
): AuthClaimSet {
  assertAuthTokenClaims(
    tokenClaims,
  );

  validateBoolean(
    verified,
    "verified",
  );

  return createAuthClaimSet({
    subjectId:
      tokenClaims.subject,

    claims:
      tokenClaims.claims,

    source: {
      kind:
        "token",

      id:
        tokenClaims.id,

      issuer:
        tokenClaims.issuer,

      unknowns:
        Object.freeze([]),
    },

    verified,

    unknowns:
      verified
        ? [
            "Successful token verification does not establish that every claim is objectively true.",
          ]
        : [
            "Token claims have not been established through a successful verification artifact.",
          ],
  });
}


/**
 * Create a verified claim set from a valid token-verification result.
 *
 * Invalid, expired, inactive, revoked, or unknown token results are
 * rejected rather than projected into authenticated claims.
 */
export function createClaimSetFromTokenVerification(
  verification:
    AuthTokenVerificationResult,
): AuthClaimSet {
  assertAuthTokenVerificationResult(
    verification,
  );

  if (
    verification.status !== "valid"
    || verification.claims === undefined
  ) {
    throw claimError(
      "AUTH_CLAIMS_REQUIRE_VALID_TOKEN",
      `Token verification status is ${verification.status}.`,
    );
  }

  return createAuthClaimSet({
    subjectId:
      verification.claims.subject,

    claims:
      verification.claims.claims,

    source: {
      kind:
        "token",

      id:
        verification.claims.id,

      issuer:
        verification.claims.issuer,

      reference:
        verification.codecId,

      unknowns:
        Object.freeze([]),
    },

    verified:
      true,

    evidenceIds:
      verification.evidenceIds,

    assumptionIds:
      verification.assumptionIds,

    unknowns: [
      ...verification.unknowns,

      "Token verification establishes token integrity and configured validation only, not objective truth for every contained claim.",
    ],

    conflicts:
      verification.conflicts,
  });
}


/**
 * Create a claim set from an authorization principal.
 *
 * The caller must state whether an upstream identity boundary verified
 * the supplied principal claims.
 */
export function createClaimSetFromPrincipal(
  principal:
    AuthorizationPrincipal,

  verified:
    boolean = false,
): AuthClaimSet {
  validateAuthorizationPrincipal(
    principal,
  );

  validateBoolean(
    verified,
    "verified",
  );

  return createAuthClaimSet({
    subjectId:
      principal.id,

    claims:
      principal.claims,

    source: {
      kind:
        verified
          ? "authentication"
          : "system",

      id:
        principal.id,

      unknowns:
        Object.freeze([]),
    },

    verified,

    unknowns:
      uniqueStrings([
        ...principal.unknowns,

        ...(verified
          ? [
              "Verified principal claims remain assertions supplied by an upstream identity boundary.",
            ]
          : [
              "The principal claim source has not been established as verified.",
            ]),
      ]),
  });
}


/**
 * Create one canonical condition.
 */
export function createAuthClaimCondition(
  input:
    {
      readonly path:
        string;

      readonly operator:
        AuthClaimOperator;

      readonly value?:
        ToolValue;

      readonly requireVerified?:
        boolean;
    },
): AuthClaimCondition {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_CONDITION",
      "Auth claim condition must be an ordinary object.",
    );
  }

  const condition:
    AuthClaimCondition = {
    path:
      normalizeAuthClaimPath(
        input.path,
      ),

    operator:
      input.operator,

    ...(input.value !== undefined
      ? {
          value:
            clonePortableValue(
              input.value,
            ),
        }
      : {}),

    requireVerified:
      input.requireVerified
      ?? true,
  };

  assertAuthClaimCondition(
    condition,
  );

  return deepFreeze(
    condition,
  );
}


/**
 * Create one canonical requirement.
 */
export function createAuthClaimRequirement(
  input:
    {
      readonly conditions:
        readonly AuthClaimCondition[];

      readonly mode?:
        AuthClaimRequirementMode;
    },
): AuthClaimRequirement {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_REQUIREMENT",
      "Auth claim requirement must be an ordinary object.",
    );
  }

  if (
    !Array.isArray(
      input.conditions,
    )
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_REQUIREMENT",
      "Auth claim requirement conditions must be an array.",
    );
  }

  const requirement:
    AuthClaimRequirement = {
    conditions:
      deepFreeze(
        input.conditions.map(
          condition => {
            assertAuthClaimCondition(
              condition,
            );

            return {
              ...condition,

              ...(condition.value !== undefined
                ? {
                    value:
                      clonePortableValue(
                        condition.value,
                      ),
                  }
                : {}),
            };
          },
        ),
      ),

    mode:
      input.mode
      ?? "all",
  };

  assertAuthClaimRequirement(
    requirement,
  );

  return deepFreeze(
    requirement,
  );
}


/**
 * Evaluate one claim set against a requirement.
 *
 * Claim matching remains structural. A satisfied result is suitable as
 * policy input, but is not itself an authorization decision.
 */
export function evaluateAuthClaims(
  claimSet:
    AuthClaimSet,

  requirement:
    AuthClaimRequirement,
): AuthClaimEvaluation {
  assertAuthClaimSet(
    claimSet,
  );

  assertAuthClaimRequirement(
    requirement,
  );

  const conditionResults =
    requirement.conditions.map(
      condition =>
        evaluateCondition(
          claimSet,
          condition,
        ),
    );

  const missingPaths =
    uniqueStrings(
      conditionResults
        .filter(
          result =>
            result.status === "unmatched"
            && result.reason
              === "The requested claim is absent.",
        )
        .map(
          result =>
            result.condition.path,
        ),
    );

  const hasConflict =
    conditionResults.some(
      result =>
        result.status === "conflict",
    );

  const hasUnknown =
    conditionResults.some(
      result =>
        result.status === "unknown",
    );

  const matched =
    conditionResults.filter(
      result =>
        result.status === "matched",
    ).length;

  let status:
    AuthClaimEvaluationStatus;

  let reason:
    string;

  if (
    hasConflict
  ) {
    status =
      "conflict";

    reason =
      "One or more claim conditions conflict with explicit claim-set metadata.";
  } else if (
    requirement.conditions.length === 0
  ) {
    status =
      "satisfied";

    reason =
      "The requirement contains no claim conditions.";
  } else if (
    requirement.mode === "all"
    && matched
      === requirement.conditions.length
  ) {
    status =
      "satisfied";

    reason =
      "Every required claim condition matched.";
  } else if (
    requirement.mode === "any"
    && matched > 0
  ) {
    status =
      "satisfied";

    reason =
      "At least one required claim condition matched.";
  } else if (
    hasUnknown
  ) {
    status =
      "unknown";

    reason =
      "The claim requirement could not be established because one or more conditions are unknown.";
  } else {
    status =
      "unsatisfied";

    reason =
      requirement.mode === "all"
        ? "One or more required claim conditions did not match."
        : "None of the required claim conditions matched.";
  }

  const evaluation:
    AuthClaimEvaluation = {
    type:
      AUTH_CLAIM_EVALUATION_TYPE,

    status,

    claimSet,

    requirement,

    conditionResults:
      deepFreeze(
        conditionResults,
      ),

    missingPaths,

    reason,

    unknowns:
      uniqueStrings([
        ...claimSet.unknowns,

        ...conditionResults
          .filter(
            result =>
              result.status === "unknown",
          )
          .map(
            result =>
              result.reason,
          ),
      ]),

    conflicts:
      uniqueStrings([
        ...claimSet.conflicts,

        ...conditionResults
          .filter(
            result =>
              result.status === "conflict",
          )
          .map(
            result =>
              result.reason,
          ),
      ]),
  };

  assertAuthClaimEvaluation(
    evaluation,
  );

  return deepFreeze(
    evaluation,
  );
}


/**
 * Normalize one claim path.
 */
export function normalizeAuthClaimPath(
  value:
    string,
): AuthClaimPath {
  if (
    typeof value !== "string"
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_PATH",
      "Auth claim path must be text.",
    );
  }

  const normalized =
    value
      .trim()
      .toLowerCase();

  validateClaimPath(
    normalized,
  );

  return normalized;
}


/**
 * Retrieve one portable claim value by canonical path.
 *
 * Numeric array indexes are supported as path segments.
 */
export function getAuthClaim(
  claims:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >,

  path:
    string,
): ToolValue
  | undefined {
  validatePortableObject(
    claims,
    "claims",
  );

  const normalizedPath =
    normalizeAuthClaimPath(
      path,
    );

  let current:
    ToolValue =
    claims;

  for (
    const segment
    of normalizedPath.split(
      AUTH_CLAIM_PATH_SEPARATOR,
    )
  ) {
    if (
      Array.isArray(
        current,
      )
    ) {
      if (
        !/^(0|[1-9]\d*)$/.test(
          segment,
        )
      ) {
        return undefined;
      }

      current =
        current[
          Number(
            segment,
          )
        ];

      if (
        current === undefined
      ) {
        return undefined;
      }

      continue;
    }

    if (
      !isOrdinaryRecord(
        current,
      )
      || !Object.prototype
        .hasOwnProperty
        .call(
          current,
          segment,
        )
    ) {
      return undefined;
    }

const nextValue = current[segment];

if (nextValue === undefined) {
  return undefined;
}

current = nextValue;
  }

  return clonePortableValue(
    current,
  );
}


/**
 * Return whether an evaluation satisfies its requirement.
 */
export function isAuthClaimSatisfied(
  evaluation:
    AuthClaimEvaluation,
): boolean {
  assertAuthClaimEvaluation(
    evaluation,
  );

  return evaluation.status
    === "satisfied";
}


/**
 * Require a satisfied claim evaluation.
 *
 * This checks claim structure only and does not authorize an action.
 */
export function requireAuthClaims(
  evaluation:
    AuthClaimEvaluation,
): void {
  assertAuthClaimEvaluation(
    evaluation,
  );

  if (
    evaluation.status !== "satisfied"
  ) {
    throw claimError(
      "AUTH_CLAIM_REQUIREMENT_NOT_SATISFIED",
      evaluation.reason,
    );
  }
}


/**
 * Validate one claim set.
 */
export function assertAuthClaimSet(
  value:
    unknown,
): asserts value is AuthClaimSet {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_SET",
      "Auth claim set must be an ordinary object.",
    );
  }

  if (
    value.type !== AUTH_CLAIM_SET_TYPE
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_SET_TYPE",
      "Auth claim set has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.subjectId,
    "authClaimSet.subjectId",
  );

  validatePortableObject(
    value.claims,
    "authClaimSet.claims",
  );

  validateClaimSource(
    value.source,
  );

  validateBoolean(
    value.verified,
    "authClaimSet.verified",
  );

  validateStringCollection(
    value.evidenceIds,
    "authClaimSet.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "authClaimSet.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "authClaimSet.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "authClaimSet.conflicts",
  );

  if (
    value.source.kind === "unknown"
    && value.source.unknowns.length === 0
  ) {
    throw claimError(
      "UNKNOWN_AUTH_CLAIM_SOURCE_WITHOUT_UNKNOWN",
      "Unknown claim source requires an explicit unknown.",
    );
  }
}


/**
 * Non-throwing claim-set guard.
 */
export function isAuthClaimSet(
  value:
    unknown,
): value is AuthClaimSet {
  try {
    assertAuthClaimSet(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate one claim condition.
 */
export function assertAuthClaimCondition(
  value:
    unknown,
): asserts value is AuthClaimCondition {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_CONDITION",
      "Auth claim condition must be an ordinary object.",
    );
  }

  validateClaimPath(
    value.path,
  );

  if (
    value.path !== normalizeAuthClaimPath(
      value.path,
    )
  ) {
    throw claimError(
      "NONCANONICAL_AUTH_CLAIM_PATH",
      "Auth claim condition path must be canonical.",
    );
  }

  if (
    !isAuthClaimOperator(
      value.operator,
    )
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_OPERATOR",
      "Auth claim condition has an unsupported operator.",
    );
  }

  validateBoolean(
    value.requireVerified,
    "authClaimCondition.requireVerified",
  );

  const requiresValue =
    operatorRequiresValue(
      value.operator,
    );

  if (
    requiresValue
    && value.value === undefined
  ) {
    throw claimError(
      "AUTH_CLAIM_OPERATOR_REQUIRES_VALUE",
      `Claim operator ${value.operator} requires a comparison value.`,
    );
  }

  if (
    !requiresValue
    && value.value !== undefined
  ) {
    throw claimError(
      "AUTH_CLAIM_OPERATOR_FORBIDS_VALUE",
      `Claim operator ${value.operator} does not accept a comparison value.`,
    );
  }

  if (
    value.value !== undefined
    && !isToolValue(
      value.value,
    )
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_VALUE",
      "Auth claim comparison value must be portable.",
    );
  }

  if (
    (
      value.operator === "one-of"
      || value.operator === "none-of"
    )
    && !Array.isArray(
      value.value,
    )
  ) {
    throw claimError(
      "AUTH_CLAIM_OPERATOR_REQUIRES_ARRAY",
      `Claim operator ${value.operator} requires an array value.`,
    );
  }
}


/**
 * Validate one requirement.
 */
export function assertAuthClaimRequirement(
  value:
    unknown,
): asserts value is AuthClaimRequirement {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_REQUIREMENT",
      "Auth claim requirement must be an ordinary object.",
    );
  }

  if (
    !Array.isArray(
      value.conditions,
    )
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_REQUIREMENT",
      "Auth claim conditions must be an array.",
    );
  }

  for (
    const condition
    of value.conditions
  ) {
    assertAuthClaimCondition(
      condition,
    );
  }

  if (
    !isAuthClaimRequirementMode(
      value.mode,
    )
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_REQUIREMENT_MODE",
      "Auth claim requirement has an unsupported mode.",
    );
  }
}


/**
 * Validate one evaluation.
 */
export function assertAuthClaimEvaluation(
  value:
    unknown,
): asserts value is AuthClaimEvaluation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_EVALUATION",
      "Auth claim evaluation must be an ordinary object.",
    );
  }

  if (
    value.type !== AUTH_CLAIM_EVALUATION_TYPE
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_EVALUATION_TYPE",
      "Auth claim evaluation has an invalid type discriminator.",
    );
  }

  if (
    !isAuthClaimEvaluationStatus(
      value.status,
    )
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_EVALUATION_STATUS",
      "Auth claim evaluation has an unsupported status.",
    );
  }

  assertAuthClaimSet(
    value.claimSet,
  );

  assertAuthClaimRequirement(
    value.requirement,
  );

  validateConditionResults(
    value.conditionResults,
  );

  validateClaimPathCollection(
    value.missingPaths,
    "authClaimEvaluation.missingPaths",
  );

  validateRequiredString(
    value.reason,
    "authClaimEvaluation.reason",
  );

  validateStringCollection(
    value.unknowns,
    "authClaimEvaluation.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "authClaimEvaluation.conflicts",
  );

  if (
    value.conditionResults.length
    !== value.requirement.conditions.length
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_EVALUATION",
      "Claim evaluation must contain one result per condition.",
    );
  }

  if (
    value.status === "conflict"
    && !value.conditionResults.some(
      result =>
        result.status === "conflict",
    )
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_EVALUATION",
      "Conflicting evaluation requires a conflicting condition result.",
    );
  }
}


/**
 * Non-throwing vocabulary guards.
 */
export function isAuthClaimOperator(
  value:
    unknown,
): value is AuthClaimOperator {
  return includesString(
    AUTH_CLAIM_OPERATORS,
    value,
  );
}


export function isAuthClaimRequirementMode(
  value:
    unknown,
): value is AuthClaimRequirementMode {
  return includesString(
    AUTH_CLAIM_REQUIREMENT_MODES,
    value,
  );
}


export function isAuthClaimEvaluationStatus(
  value:
    unknown,
): value is AuthClaimEvaluationStatus {
  return includesString(
    AUTH_CLAIM_EVALUATION_STATUSES,
    value,
  );
}


export function isAuthClaimSourceKind(
  value:
    unknown,
): value is AuthClaimSourceKind {
  return includesString(
    AUTH_CLAIM_SOURCE_KINDS,
    value,
  );
}


/**
 * Evaluate one condition.
 */
function evaluateCondition(
  claimSet:
    AuthClaimSet,

  condition:
    AuthClaimCondition,
): AuthClaimConditionResult {
  if (
    claimSet.conflicts.some(
      conflict =>
        conflict.includes(
          condition.path,
        ),
    )
  ) {
    return deepFreeze({
      condition,

      status:
        "conflict",

      reason:
        `The claim set reports a conflict involving ${condition.path}.`,
    });
  }

  if (
    condition.requireVerified
    && !claimSet.verified
  ) {
    return deepFreeze({
      condition,

      status:
        "unknown",

      reason:
        `Claim ${condition.path} requires a verified claim set.`,
    });
  }

  const actualValue =
    getAuthClaim(
      claimSet.claims,
      condition.path,
    );

  const exists =
    actualValue !== undefined;

  let matched:
    boolean;

  switch (
    condition.operator
  ) {
    case "exists":
      matched =
        exists;
      break;

    case "absent":
      matched =
        !exists;
      break;

    case "equals":
      matched =
        exists
        && portableValuesEqual(
          actualValue,
          condition.value,
        );
      break;

    case "not-equals":
      matched =
        exists
        && !portableValuesEqual(
          actualValue,
          condition.value,
        );
      break;

    case "includes":
      matched =
        exists
        && portableValueIncludes(
          actualValue,
          condition.value,
        );
      break;

    case "not-includes":
      matched =
        exists
        && !portableValueIncludes(
          actualValue,
          condition.value,
        );
      break;

    case "one-of":
      matched =
        exists
        && Array.isArray(
          condition.value,
        )
        && condition.value.some(
          candidate =>
            portableValuesEqual(
              actualValue,
              candidate,
            ),
        );
      break;

    case "none-of":
      matched =
        exists
        && Array.isArray(
          condition.value,
        )
        && condition.value.every(
          candidate =>
            !portableValuesEqual(
              actualValue,
              candidate,
            ),
        );
      break;
  }

  return deepFreeze({
    condition,

    status:
      matched
        ? "matched"
        : "unmatched",

    ...(actualValue !== undefined
      ? {
          actualValue:
            actualValue,
        }
      : {}),

    reason:
      matched
        ? "The claim condition matched."
        : !exists
          ? "The requested claim is absent."
          : "The claim value did not satisfy the requested condition.",
  });
}


/**
 * Structural comparison.
 */
function portableValuesEqual(
  left:
    ToolValue
    | undefined,

  right:
    ToolValue
    | undefined,
): boolean {
  if (
    left === undefined
    || right === undefined
  ) {
    return left === right;
  }

  if (
    left === null
    || right === null
    || typeof left !== "object"
    || typeof right !== "object"
  ) {
    return Object.is(
      left,
      right,
    );
  }

  if (
    Array.isArray(
      left,
    )
    || Array.isArray(
      right,
    )
  ) {
    return (
      Array.isArray(
        left,
      )
      && Array.isArray(
        right,
      )
      && left.length === right.length
      && left.every(
        (
          item,
          index,
        ) =>
          portableValuesEqual(
            item,
            right[
              index
            ],
          ),
      )
    );
  }

if (
  !isOrdinaryRecord(left)
  || !isOrdinaryRecord(right)
) {
  return false;
}

  const leftKeys =
    Object.keys(
      left,
    ).sort();

  const rightKeys =
    Object.keys(
      right,
    ).sort();

  return (
    leftKeys.length
      === rightKeys.length
    && leftKeys.every(
      (
        key,
        index,
      ) =>
        key === rightKeys[
          index
        ]
        && portableValuesEqual(
          left[
            key
          ],
          right[
            key
          ],
        ),
    )
  );
}


/**
 * Structural inclusion.
 *
 * Strings use substring matching. Arrays use structural item equality.
 * Objects use key presence when the comparison value is a string.
 */
function portableValueIncludes(
  container:
    ToolValue,

  expected:
    ToolValue
    | undefined,
): boolean {
  if (
    expected === undefined
  ) {
    return false;
  }

  if (
    typeof container === "string"
    && typeof expected === "string"
  ) {
    return container.includes(
      expected,
    );
  }

  if (
    Array.isArray(
      container,
    )
  ) {
    return container.some(
      item =>
        portableValuesEqual(
          item,
          expected,
        ),
    );
  }

  if (
    isOrdinaryRecord(
      container,
    )
    && typeof expected === "string"
  ) {
    return Object.prototype
      .hasOwnProperty
      .call(
        container,
        expected,
      );
  }

  return false;
}


/**
 * Construction validation.
 */
function validateCreateClaimSetInput(
  value:
    unknown,
): asserts value is CreateAuthClaimSetInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_SET_INPUT",
      "Auth claim-set input must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.subjectId,
    "authClaimSetInput.subjectId",
  );

  validatePortableObject(
    value.claims,
    "authClaimSetInput.claims",
  );

  validateClaimSource(
    value.source,
  );

  if (
    value.verified !== undefined
  ) {
    validateBoolean(
      value.verified,
      "authClaimSetInput.verified",
    );
  }

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "authClaimSetInput.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds
    ?? [],
    "authClaimSetInput.assumptionIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "authClaimSetInput.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "authClaimSetInput.conflicts",
  );
}


/**
 * Claim-source validation.
 */
function validateClaimSource(
  value:
    unknown,
): asserts value is AuthClaimSource {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_SOURCE",
      "Auth claim source must be an ordinary object.",
    );
  }

  if (
    !isAuthClaimSourceKind(
      value.kind,
    )
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_SOURCE_KIND",
      "Auth claim source has an unsupported kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    "authClaimSource.customKind",
  );

  for (
    const [
      path,
      item,
    ]
    of [
      [
        "authClaimSource.id",
        value.id,
      ],
      [
        "authClaimSource.issuer",
        value.issuer,
      ],
      [
        "authClaimSource.reference",
        value.reference,
      ],
    ] as const
  ) {
    if (
      item !== undefined
    ) {
      validateRequiredString(
        item,
        path,
      );
    }
  }

  validateStringCollection(
    value.unknowns,
    "authClaimSource.unknowns",
  );
}


function freezeClaimSource(
  value:
    AuthClaimSource,
): AuthClaimSource {
  validateClaimSource(
    value,
  );

  return deepFreeze({
    ...value,

    unknowns:
      frozenStrings(
        value.unknowns,
      ),
  });
}


/**
 * Authorization-principal validation.
 *
 * The authorization module owns its full canonical validation. This local
 * check avoids introducing a circular runtime import.
 */
function validateAuthorizationPrincipal(
  value:
    unknown,
): asserts value is AuthorizationPrincipal {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_PRINCIPAL",
      "Authorization principal must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "authorizationPrincipal.id",
  );

  validateRequiredString(
    value.kind,
    "authorizationPrincipal.kind",
  );

  validateStringCollection(
    value.roles,
    "authorizationPrincipal.roles",
  );

  validatePortableObject(
    value.claims,
    "authorizationPrincipal.claims",
  );

  validateStringCollection(
    value.unknowns,
    "authorizationPrincipal.unknowns",
  );
}


/**
 * Condition-result validation.
 */
function validateConditionResults(
  value:
    unknown,
): asserts value is readonly AuthClaimConditionResult[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_CONDITION_RESULTS",
      "Auth claim condition results must be an array.",
    );
  }

  for (
    const result
    of value
  ) {
    if (
      !isOrdinaryRecord(
        result,
      )
    ) {
      throw claimError(
        "INVALID_AUTH_CLAIM_CONDITION_RESULT",
        "Auth claim condition result must be an ordinary object.",
      );
    }

    assertAuthClaimCondition(
      result.condition,
    );

    if (
      result.status !== "matched"
      && result.status !== "unmatched"
      && result.status !== "unknown"
      && result.status !== "conflict"
    ) {
      throw claimError(
        "INVALID_AUTH_CLAIM_CONDITION_RESULT",
        "Auth claim condition result has an unsupported status.",
      );
    }

    if (
      result.actualValue !== undefined
      && !isToolValue(
        result.actualValue,
      )
    ) {
      throw claimError(
        "INVALID_AUTH_CLAIM_VALUE",
        "Actual claim value must be portable.",
      );
    }

    validateRequiredString(
      result.reason,
      "authClaimConditionResult.reason",
    );
  }
}


/**
 * Claim-path validation.
 */
function validateClaimPath(
  value:
    unknown,
): asserts value is AuthClaimPath {
  validateRequiredString(
    value,
    "authClaimPath",
  );

  if (
    value.length > AUTH_CLAIM_PATH_MAX_LENGTH
  ) {
    throw claimError(
      "AUTH_CLAIM_PATH_TOO_LONG",
      `Auth claim path cannot exceed ${AUTH_CLAIM_PATH_MAX_LENGTH} characters.`,
    );
  }

  if (
    /\s/.test(
      value,
    )
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_PATH",
      "Auth claim path cannot contain whitespace.",
    );
  }

  const segments =
    value.split(
      AUTH_CLAIM_PATH_SEPARATOR,
    );

  if (
    segments.length
    > AUTH_CLAIM_PATH_MAX_SEGMENTS
  ) {
    throw claimError(
      "AUTH_CLAIM_PATH_TOO_MANY_SEGMENTS",
      `Auth claim path cannot exceed ${AUTH_CLAIM_PATH_MAX_SEGMENTS} segments.`,
    );
  }

  if (
    segments.some(
      segment =>
        segment.length === 0
        || !/^[a-z0-9][a-z0-9_-]*$/i.test(
          segment,
        ),
    )
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_PATH",
      "Auth claim path contains an invalid segment.",
    );
  }
}


function validateClaimPathCollection(
  value:
    unknown,

  path:
    string,
): asserts value is readonly AuthClaimPath[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_FIELD",
      `${path} must be an array.`,
      path,
    );
  }

  for (
    const claimPath
    of value
  ) {
    validateClaimPath(
      claimPath,
    );
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
  );
}


/**
 * Operator rules.
 */
function operatorRequiresValue(
  operator:
    AuthClaimOperator,
): boolean {
  return (
    operator !== "exists"
    && operator !== "absent"
  );
}


/**
 * Error vocabulary.
 */
export type AuthClaimErrorCode =
  | "INVALID_AUTH_CLAIM_SET_INPUT"
  | "INVALID_AUTH_CLAIM_SET"
  | "INVALID_AUTH_CLAIM_SET_TYPE"
  | "INVALID_AUTH_CLAIM_SOURCE"
  | "INVALID_AUTH_CLAIM_SOURCE_KIND"
  | "UNKNOWN_AUTH_CLAIM_SOURCE_WITHOUT_UNKNOWN"
  | "INVALID_AUTH_CLAIM_PRINCIPAL"
  | "INVALID_AUTH_CLAIM_PATH"
  | "NONCANONICAL_AUTH_CLAIM_PATH"
  | "AUTH_CLAIM_PATH_TOO_LONG"
  | "AUTH_CLAIM_PATH_TOO_MANY_SEGMENTS"
  | "INVALID_AUTH_CLAIM_OPERATOR"
  | "AUTH_CLAIM_OPERATOR_REQUIRES_VALUE"
  | "AUTH_CLAIM_OPERATOR_FORBIDS_VALUE"
  | "AUTH_CLAIM_OPERATOR_REQUIRES_ARRAY"
  | "INVALID_AUTH_CLAIM_VALUE"
  | "INVALID_AUTH_CLAIM_CONDITION"
  | "INVALID_AUTH_CLAIM_CONDITION_RESULTS"
  | "INVALID_AUTH_CLAIM_CONDITION_RESULT"
  | "INVALID_AUTH_CLAIM_REQUIREMENT"
  | "INVALID_AUTH_CLAIM_REQUIREMENT_MODE"
  | "INVALID_AUTH_CLAIM_EVALUATION"
  | "INVALID_AUTH_CLAIM_EVALUATION_TYPE"
  | "INVALID_AUTH_CLAIM_EVALUATION_STATUS"
  | "AUTH_CLAIM_REQUIREMENT_NOT_SATISFIED"
  | "AUTH_CLAIMS_REQUIRE_VALID_TOKEN"
  | "INVALID_AUTH_CLAIM_FIELD"
  | "DUPLICATE_AUTH_CLAIM_VALUE";


export interface AuthClaimErrorOptions {
  readonly code:
    AuthClaimErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical claim structural/evaluation failure.
 */
export class AuthClaimError
  extends Error {

  readonly code:
    AuthClaimErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      AuthClaimErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "AuthClaimError";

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


function claimError(
  code:
    AuthClaimErrorCode,

  message:
    string,

  path?:
    string,
): AuthClaimError {
  return new AuthClaimError({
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
    throw claimError(
      "INVALID_AUTH_CLAIM_FIELD",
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
function validateCustomVocabulary(
  value:
    string,

  customValue:
    unknown,

  path:
    string,
): void {
  if (
    customValue !== undefined
  ) {
    validateStructuralName(
      customValue,
      path,
    );
  }

  if (
    value === "custom"
    && customValue === undefined
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_FIELD",
      `${path} is required for custom vocabulary.`,
      path,
    );
  }

  if (
    value !== "custom"
    && customValue !== undefined
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_FIELD",
      `${path} is permitted only for custom vocabulary.`,
      path,
    );
  }
}


function validateStructuralName(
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
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_FIELD",
      `${path} contains unsupported characters.`,
      path,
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
    throw claimError(
      "INVALID_AUTH_CLAIM_FIELD",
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


function validateBoolean(
  value:
    unknown,

  path:
    string,
): asserts value is boolean {
  if (
    typeof value !== "boolean"
  ) {
    throw claimError(
      "INVALID_AUTH_CLAIM_FIELD",
      `${path} must be boolean.`,
      path,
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
    throw claimError(
      "INVALID_AUTH_CLAIM_FIELD",
      `${path} cannot be empty.`,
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
      throw claimError(
        "DUPLICATE_AUTH_CLAIM_VALUE",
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
  unknown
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
