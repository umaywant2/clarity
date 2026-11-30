/**
 * NIMMS / OpenLoop IAM
 * Canonical IAM verification record.
 *
 * IAMVerification converts an IAM service decision into one immutable,
 * attributable verification record.
 *
 * The IAM service answers:
 *
 *   "What does the composed IAM process conclude?"
 *
 * This module answers:
 *
 *   "What exact IAM conclusion was recorded, for which request,
 *    identity, authority, delegation, evidence, and time?"
 *
 * It records:
 *
 *   - stable verification identity;
 *   - source IAM-service result identity;
 *   - request identity;
 *   - subject, action, resource, and requested scope;
 *   - resolved identity;
 *   - resolved authority;
 *   - explicit delegation when used;
 *   - final IAM decision;
 *   - evidence, unknowns, and conflicts;
 *   - observer/context attribution;
 *   - evaluation time;
 *   - optional validity boundary;
 *   - non-destructive supersession.
 *
 * It does NOT:
 *
 *   - resolve an identity;
 *   - evaluate authority;
 *   - evaluate delegation;
 *   - resolve revocation;
 *   - rerun IAM providers;
 *   - evaluate OpenRisk;
 *   - evaluate consequence;
 *   - execute SAI;
 *   - prove an operation safe;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   verification recorded != verification performed
 *   IAM allowed            != risk allowed
 *   IAM allowed            != execution authorized
 *   IAM denied             != runtime failure
 *   IAM deferred           != runtime failure
 *   identity resolved      != authority granted
 *   authority granted      != delegation valid
 *   evidence retained      != evidence true
 *   verification valid     != operation safe
 *   superseded             != erased
 */

import type {
  IAMAuthority,
  IAMAuthorityId,
} from "./authority";

import {
  assertIAMAuthority,
} from "./authority";

import type {
  IAMDelegation,
  IAMDelegationId,
} from "./delegation";

import {
  assertIAMDelegation,
} from "./delegation";

import type {
  IAMIdentity,
  IAMIdentityId,
} from "./identity";

import {
  assertIAMIdentity,
} from "./identity";

import type {
  IAMServiceAllowedResult,
  IAMServiceResult,
  IAMServiceStoppedResult,
  IAMServiceVerifyRequest,
} from "./service";

import {
  isIAMAllowed,
  isIAMDeferred,
  isIAMDenied,
} from "./service";


/**
 * Structural discriminator.
 */
export const IAM_VERIFICATION_TYPE =
  "openloop-iam-verification" as const;


/**
 * Stable verification identity.
 */
export type IAMVerificationId =
  string;


/**
 * Verification lifecycle.
 *
 * `active`
 *     Verification is represented as current.
 *
 * `expired`
 *     Verification is outside its declared validity boundary.
 *
 * `superseded`
 *     A later verification record replaced this representation.
 *
 * `historical`
 *     Verification remains available as attributable history.
 *
 * Lifecycle does not alter the original IAM service result.
 */
export const IAM_VERIFICATION_STATUSES =
  Object.freeze([
    "active",
    "expired",
    "superseded",
    "historical",
  ] as const);


export type IAMVerificationStatus =
  typeof IAM_VERIFICATION_STATUSES[number];


/**
 * Final IAM verification decision.
 *
 * These values deliberately match the service boundary.
 */
export const IAM_VERIFICATION_DECISIONS =
  Object.freeze([
    "allowed",
    "denied",
    "deferred",
  ] as const);


export type IAMVerificationDecision =
  typeof IAM_VERIFICATION_DECISIONS[number];


/**
 * Verification attribution.
 *
 * Attribution records observation/context only. It does not grant
 * authority.
 */
export interface IAMVerificationAttribution {
  readonly observerContextId:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;
}


/**
 * Request description retained in the verification record.
 *
 * This is copied from IAMServiceVerifyRequest so the verification remains
 * inspectable without requiring the original request object.
 */
export interface IAMVerificationRequest {
  readonly id:
    string;

  readonly subjectId:
    string;

  readonly action:
    string;

  readonly resource?:
    string;

  readonly scope:
    readonly string[];

  readonly delegationId?:
    IAMDelegationId;

  readonly contextId?:
    string;

  readonly operationId?:
    string;

  readonly requestedAt:
    string;
}


/**
 * Canonical immutable IAM verification.
 *
 * Identity, authority, and delegation objects are included only when the
 * IAM service actually resolved them.
 */
export interface IAMVerification {
  readonly id:
    IAMVerificationId;

  readonly type:
    typeof IAM_VERIFICATION_TYPE;

  readonly status:
    IAMVerificationStatus;

  readonly serviceResultId:
    string;

  readonly request:
    IAMVerificationRequest;

  readonly decision:
    IAMVerificationDecision;

  /**
   * Human- or machine-readable service reason.
   *
   * Required for denied and deferred decisions.
   */
  readonly reason?:
    string;

  readonly identityId?:
    IAMIdentityId;

  readonly authorityId?:
    IAMAuthorityId;

  readonly delegationId?:
    IAMDelegationId;

  readonly identity?:
    IAMIdentity;

  readonly authority?:
    IAMAuthority;

  readonly delegation?:
    IAMDelegation;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly labels:
    readonly string[];

  readonly attribution:
    IAMVerificationAttribution;

  readonly evaluatedAt:
    string;

  /**
   * Optional point after which this verification must not be reused
   * without reevaluation.
   */
  readonly validUntil?:
    string;

  readonly supersedes:
    readonly IAMVerificationId[];

  readonly supersededBy:
    readonly IAMVerificationId[];
}


/**
 * Input accepted by createIAMVerification().
 *
 * The exact service result is required. The factory does not allow
 * callers to independently restate identity, authority, delegation, or
 * decision data.
 */
export interface CreateIAMVerificationInput {
  readonly id:
    IAMVerificationId;

  readonly status?:
    IAMVerificationStatus;

  readonly request:
    IAMServiceVerifyRequest;

  readonly result:
    IAMServiceResult<
      IAMIdentity,
      IAMAuthority,
      IAMDelegation
    >;

  readonly labels?:
    readonly string[];

  readonly attribution:
    IAMVerificationAttribution;

  readonly validUntil?:
    string;

  readonly supersedes?:
    readonly IAMVerificationId[];

  readonly supersededBy?:
    readonly IAMVerificationId[];
}


/**
 * Create one canonical immutable IAM verification record.
 *
 * The factory preserves the decision already made by IAMService. It does
 * not repeat provider resolution.
 */
export function createIAMVerification(
  input:
    CreateIAMVerificationInput,
): IAMVerification {
  validateCreateInput(
    input,
  );

  const request =
    freezeRequest(
      input.request,
    );

  const common = {
    id:
      input.id,

    type:
      IAM_VERIFICATION_TYPE,

    status:
      input.status
      ?? "active",

    serviceResultId:
      input.result.id,

    request,

    evidenceIds:
      frozenStrings(
        input.result.evidenceIds,
      ),

    unknowns:
      frozenStrings(
        input.result.unknowns,
      ),

    conflicts:
      frozenStrings(
        input.result.conflicts,
      ),

    labels:
      frozenStrings(
        input.labels
        ?? [],
      ),

    attribution:
      freezeAttribution(
        input.attribution,
      ),

    evaluatedAt:
      input.result.evaluatedAt,

    ...(input.validUntil
      !== undefined
      ? {
          validUntil:
            input.validUntil,
        }
      : {}),

    supersedes:
      frozenStrings(
        input.supersedes
        ?? [],
      ),

    supersededBy:
      frozenStrings(
        input.supersededBy
        ?? [],
      ),
  } as const;

  let verification:
    IAMVerification;

  if (
    isIAMAllowed(
      input.result,
    )
  ) {
    verification = {
      ...common,

      decision:
        "allowed",

      identityId:
        input.result.identityId,

      authorityId:
        input.result.authorityId,

      ...(input.result.delegationId
        !== undefined
        ? {
            delegationId:
              input.result.delegationId,
          }
        : {}),

      identity:
        input.result.identity,

      authority:
        input.result.authority,

      ...(input.result.delegation
        !== undefined
        ? {
            delegation:
              input.result.delegation,
          }
        : {}),
    };
  } else {
    verification = {
      ...common,

      decision:
        input.result.decision,

      reason:
        input.result.reason,

      ...(input.result.identityId
        !== undefined
        ? {
            identityId:
              input.result.identityId,
          }
        : {}),

      ...(input.result.authorityId
        !== undefined
        ? {
            authorityId:
              input.result.authorityId,
          }
        : {}),

      ...(input.result.delegationId
        !== undefined
        ? {
            delegationId:
              input.result.delegationId,
          }
        : {}),
    };
  }

  assertIAMVerification(
    verification,
  );

  return deepFreeze(
    verification,
  );
}


/**
 * Validate a verification crossing repository, transport, composition,
 * OpenLoop, or test boundaries.
 */
export function assertIAMVerification(
  value:
    unknown,
): asserts value is IAMVerification {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw verificationError(
      "INVALID_IAM_VERIFICATION",
      "IAM verification must be an ordinary object.",
    );
  }

  if (
    value.type
    !== IAM_VERIFICATION_TYPE
  ) {
    throw verificationError(
      "INVALID_IAM_VERIFICATION_TYPE",
      "IAM verification has an invalid type discriminator.",
      "verification.type",
    );
  }

  validateRequiredString(
    value.id,
    "verification.id",
  );

  if (
    !isIAMVerificationStatus(
      value.status,
    )
  ) {
    throw verificationError(
      "INVALID_IAM_VERIFICATION_STATUS",
      "IAM verification has an unsupported lifecycle status.",
      "verification.status",
    );
  }

  validateRequiredString(
    value.serviceResultId,
    "verification.serviceResultId",
  );

  validateStoredRequest(
    value.request,
  );

  if (
    !isIAMVerificationDecision(
      value.decision,
    )
  ) {
    throw verificationError(
      "INVALID_IAM_VERIFICATION_DECISION",
      "IAM verification has an unsupported decision.",
      "verification.decision",
    );
  }

  if (
    value.reason !== undefined
  ) {
    validateRequiredString(
      value.reason,
      "verification.reason",
    );
  }

  if (
    value.identityId !== undefined
  ) {
    validateRequiredString(
      value.identityId,
      "verification.identityId",
    );
  }

  if (
    value.authorityId !== undefined
  ) {
    validateRequiredString(
      value.authorityId,
      "verification.authorityId",
    );
  }

  if (
    value.delegationId !== undefined
  ) {
    validateRequiredString(
      value.delegationId,
      "verification.delegationId",
    );
  }

  if (
    value.identity !== undefined
  ) {
    assertIAMIdentity(
      value.identity,
    );
  }

  if (
    value.authority !== undefined
  ) {
    assertIAMAuthority(
      value.authority,
    );
  }

  if (
    value.delegation !== undefined
  ) {
    assertIAMDelegation(
      value.delegation,
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "verification.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "verification.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "verification.conflicts",
  );

  validateStringCollection(
    value.labels,
    "verification.labels",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.evaluatedAt,
    "verification.evaluatedAt",
  );

  if (
    value.validUntil !== undefined
  ) {
    validateTimestamp(
      value.validUntil,
      "verification.validUntil",
    );
  }

  validateStringCollection(
    value.supersedes,
    "verification.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "verification.supersededBy",
  );

  validateVerificationSemantics(
    value as unknown as
      IAMVerification,
  );
}


/**
 * Non-throwing verification guard.
 */
export function isIAMVerification(
  value:
    unknown,
): value is IAMVerification {
  try {
    assertIAMVerification(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Runtime vocabulary guards.
 */
export function isIAMVerificationStatus(
  value:
    unknown,
): value is IAMVerificationStatus {
  return includesString(
    IAM_VERIFICATION_STATUSES,
    value,
  );
}


export function isIAMVerificationDecision(
  value:
    unknown,
): value is IAMVerificationDecision {
  return includesString(
    IAM_VERIFICATION_DECISIONS,
    value,
  );
}


/**
 * Return whether a verification recorded an allowed IAM decision.
 *
 * This does not imply OpenRisk approval or SAI execution permission.
 */
export function isIAMVerificationAllowed(
  verification:
    IAMVerification,
): boolean {
  assertIAMVerification(
    verification,
  );

  return verification.decision
    === "allowed";
}


/**
 * Return whether IAM explicitly denied the request.
 */
export function isIAMVerificationDenied(
  verification:
    IAMVerification,
): boolean {
  assertIAMVerification(
    verification,
  );

  return verification.decision
    === "denied";
}


/**
 * Return whether IAM deferred its decision.
 */
export function isIAMVerificationDeferred(
  verification:
    IAMVerification,
): boolean {
  assertIAMVerification(
    verification,
  );

  return verification.decision
    === "deferred";
}


/**
 * Return whether the verification may still be reused at one timestamp.
 *
 * Reusability here means only:
 *
 *   - status is active;
 *   - supplied time is not before evaluation;
 *   - optional validUntil has not been reached.
 *
 * This does not inspect newer IAM events or external revocation sources.
 */
export function isIAMVerificationCurrent(
  verification:
    IAMVerification,

  at:
    string,
): boolean {
  assertIAMVerification(
    verification,
  );

  validateTimestamp(
    at,
    "verification evaluation time",
  );

  if (
    verification.status !== "active"
  ) {
    return false;
  }

  const time =
    Date.parse(
      at,
    );

  return (
    time >= Date.parse(
      verification.evaluatedAt,
    )
    && (
      verification.validUntil
      === undefined
      || time < Date.parse(
        verification.validUntil,
      )
    )
  );
}


/**
 * Validate that a stored verification corresponds to the original
 * request/result pair.
 *
 * Useful after serialization or persistence.
 */
export function matchesIAMVerificationSource(
  verification:
    IAMVerification,

  request:
    IAMServiceVerifyRequest,

  result:
    IAMServiceResult<
      IAMIdentity,
      IAMAuthority,
      IAMDelegation
    >,
): boolean {
  assertIAMVerification(
    verification,
  );

  validateServiceRequest(
    request,
  );

  return (
    verification.serviceResultId
      === result.id
    && verification.request.id
      === request.id
    && verification.request.subjectId
      === request.subjectId
    && verification.request.action
      === request.action
    && verification.request.resource
      === request.resource
    && sameStrings(
      verification.request.scope,
      request.scope,
    )
    && verification.request.delegationId
      === request.delegationId
    && verification.decision
      === result.decision
    && verification.evaluatedAt
      === result.evaluatedAt
  );
}


/**
 * Validate factory input.
 */
function validateCreateInput(
  input:
    CreateIAMVerificationInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw verificationError(
      "INVALID_IAM_VERIFICATION_INPUT",
      "IAM verification input must be an ordinary object.",
    );
  }

  validateRequiredString(
    input.id,
    "verification.id",
  );

  validateServiceRequest(
    input.request,
  );

  validateServiceResult(
    input.result,
    input.request,
  );

  validateAttribution(
    input.attribution,
  );

  validateStringCollection(
    input.labels
    ?? [],
    "verification.labels",
  );

  validateStringCollection(
    input.supersedes
    ?? [],
    "verification.supersedes",
  );

  validateStringCollection(
    input.supersededBy
    ?? [],
    "verification.supersededBy",
  );

  if (
    input.validUntil !== undefined
  ) {
    validateTimestamp(
      input.validUntil,
      "verification.validUntil",
    );

    if (
      Date.parse(
        input.validUntil,
      ) <= Date.parse(
        input.result.evaluatedAt,
      )
    ) {
      throw verificationError(
        "INVALID_IAM_VERIFICATION_VALIDITY",
        "IAM verification validity must extend beyond evaluation time.",
        "verification.validUntil",
      );
    }
  }
}


/**
 * Validate the IAM service request captured by this module.
 */
function validateServiceRequest(
  request:
    IAMServiceVerifyRequest,
): void {
  if (
    !isOrdinaryRecord(
      request,
    )
  ) {
    throw verificationError(
      "INVALID_IAM_VERIFICATION_REQUEST",
      "IAM verification request must be an ordinary object.",
    );
  }

  validateRequiredString(
    request.id,
    "verification.request.id",
  );

  validateRequiredString(
    request.subjectId,
    "verification.request.subjectId",
  );

  validateRequiredString(
    request.action,
    "verification.request.action",
  );

  if (
    request.resource !== undefined
  ) {
    validateRequiredString(
      request.resource,
      "verification.request.resource",
    );
  }

  validateStringCollection(
    request.scope,
    "verification.request.scope",
  );

  if (
    request.delegationId
    !== undefined
  ) {
    validateRequiredString(
      request.delegationId,
      "verification.request.delegationId",
    );
  }

  if (
    request.contextId !== undefined
  ) {
    validateRequiredString(
      request.contextId,
      "verification.request.contextId",
    );
  }

  if (
    request.operationId
    !== undefined
  ) {
    validateRequiredString(
      request.operationId,
      "verification.request.operationId",
    );
  }

  validateTimestamp(
    request.requestedAt,
    "verification.request.requestedAt",
  );
}


/**
 * Validate a stored request.
 */
function validateStoredRequest(
  value:
    unknown,
): asserts value is IAMVerificationRequest {
  validateServiceRequest(
    value as
      IAMServiceVerifyRequest,
  );
}


/**
 * Validate the source service result and its relationship to the request.
 */
function validateServiceResult(
  result:
    IAMServiceResult<
      IAMIdentity,
      IAMAuthority,
      IAMDelegation
    >,

  request:
    IAMServiceVerifyRequest,
): void {
  if (
    !isOrdinaryRecord(
      result,
    )
  ) {
    throw verificationError(
      "INVALID_IAM_VERIFICATION_RESULT",
      "IAM service result must be an ordinary object.",
    );
  }

  validateRequiredString(
    result.id,
    "verification.result.id",
  );

  validateRequiredString(
    result.requestId,
    "verification.result.requestId",
  );

  if (
    result.requestId
    !== request.id
  ) {
    throw verificationError(
      "IAM_VERIFICATION_REQUEST_MISMATCH",
      "IAM service result belongs to another request.",
      "verification.result.requestId",
      [
        result.requestId,
        request.id,
      ],
    );
  }

  validateStringCollection(
    result.evidenceIds,
    "verification.result.evidenceIds",
  );

  validateStringCollection(
    result.unknowns,
    "verification.result.unknowns",
  );

  validateStringCollection(
    result.conflicts,
    "verification.result.conflicts",
  );

  validateTimestamp(
    result.evaluatedAt,
    "verification.result.evaluatedAt",
  );

  if (
    Date.parse(
      result.evaluatedAt,
    ) < Date.parse(
      request.requestedAt,
    )
  ) {
    throw verificationError(
      "IAM_VERIFICATION_BEFORE_REQUEST",
      "IAM verification cannot precede its request.",
      "verification.result.evaluatedAt",
    );
  }

  if (
    isIAMAllowed(
      result,
    )
  ) {
    validateAllowedResult(
      result,
      request,
    );

    return;
  }

  if (
    !isIAMDenied(
      result,
    )
    && !isIAMDeferred(
      result,
    )
  ) {
    throw verificationError(
      "INVALID_IAM_VERIFICATION_DECISION",
      "IAM service result has an unsupported decision.",
      "verification.result.decision",
    );
  }

  validateStoppedResult(
    result,
    request,
  );
}


/**
 * Validate an allowed result.
 */
function validateAllowedResult(
  result:
    IAMServiceAllowedResult<
      IAMIdentity,
      IAMAuthority,
      IAMDelegation
    >,

  request:
    IAMServiceVerifyRequest,
): void {
  assertIAMIdentity(
    result.identity,
  );

  assertIAMAuthority(
    result.authority,
  );

  if (
    result.identityId
    !== result.identity.id
  ) {
    throw verificationError(
      "IAM_VERIFICATION_IDENTITY_MISMATCH",
      "IAM allowed result identity does not match its identity ID.",
      "verification.result.identityId",
    );
  }

  if (
    result.authorityId
    !== result.authority.id
  ) {
    throw verificationError(
      "IAM_VERIFICATION_AUTHORITY_MISMATCH",
      "IAM allowed result authority does not match its authority ID.",
      "verification.result.authorityId",
    );
  }

  if (
    result.authority.identityId
    !== result.identity.id
  ) {
    throw verificationError(
      "IAM_VERIFICATION_AUTHORITY_HOLDER_MISMATCH",
      "IAM allowed result authority belongs to another identity.",
      "verification.result.authority",
    );
  }

  if (
    request.delegationId
    === undefined
  ) {
    if (
      result.delegationId
      !== undefined
      || result.delegation
      !== undefined
    ) {
      throw verificationError(
        "UNREQUESTED_IAM_DELEGATION",
        "IAM result contains delegation although the request did not declare one.",
        "verification.result.delegation",
      );
    }

    return;
  }

  if (
    result.delegationId
    !== request.delegationId
    || result.delegation
    === undefined
  ) {
    throw verificationError(
      "IAM_VERIFICATION_DELEGATION_MISMATCH",
      "IAM allowed result does not preserve the requested delegation.",
      "verification.result.delegationId",
    );
  }

  assertIAMDelegation(
    result.delegation,
  );

  if (
    result.delegation.id
    !== result.delegationId
  ) {
    throw verificationError(
      "IAM_VERIFICATION_DELEGATION_MISMATCH",
      "IAM delegation object does not match its delegation ID.",
      "verification.result.delegation",
    );
  }

  if (
    result.delegation.authorityId
    !== result.authority.id
  ) {
    throw verificationError(
      "IAM_VERIFICATION_DELEGATION_AUTHORITY_MISMATCH",
      "IAM delegation refers to another authority.",
      "verification.result.delegation.authorityId",
    );
  }
}


/**
 * Validate a denied/deferred service result.
 */
function validateStoppedResult(
  result:
    IAMServiceStoppedResult,

  request:
    IAMServiceVerifyRequest,
): void {
  validateRequiredString(
    result.reason,
    "verification.result.reason",
  );

  if (
    result.identityId !== undefined
  ) {
    validateRequiredString(
      result.identityId,
      "verification.result.identityId",
    );
  }

  if (
    result.authorityId !== undefined
  ) {
    validateRequiredString(
      result.authorityId,
      "verification.result.authorityId",
    );
  }

  if (
    result.delegationId !== undefined
  ) {
    validateRequiredString(
      result.delegationId,
      "verification.result.delegationId",
    );

    if (
      request.delegationId
      === undefined
      || result.delegationId
      !== request.delegationId
    ) {
      throw verificationError(
        "IAM_VERIFICATION_DELEGATION_MISMATCH",
        "Stopped IAM result refers to an undeclared or different delegation.",
        "verification.result.delegationId",
      );
    }
  }
}


/**
 * Validate cross-field verification semantics.
 */
function validateVerificationSemantics(
  verification:
    IAMVerification,
): void {
  if (
    verification.decision
    === "allowed"
  ) {
    if (
      verification.reason
      !== undefined
      || verification.identity
      === undefined
      || verification.authority
      === undefined
      || verification.identityId
      === undefined
      || verification.authorityId
      === undefined
    ) {
      throw verificationError(
        "INCOMPLETE_ALLOWED_IAM_VERIFICATION",
        "Allowed IAM verification requires resolved identity and authority and cannot carry a stop reason.",
        "verification",
      );
    }

    if (
      verification.identity.id
      !== verification.identityId
    ) {
      throw verificationError(
        "IAM_VERIFICATION_IDENTITY_MISMATCH",
        "Stored IAM identity does not match verification identity ID.",
        "verification.identityId",
      );
    }

    if (
      verification.authority.id
      !== verification.authorityId
    ) {
      throw verificationError(
        "IAM_VERIFICATION_AUTHORITY_MISMATCH",
        "Stored IAM authority does not match verification authority ID.",
        "verification.authorityId",
      );
    }

    if (
      verification.delegationId
      !== undefined
    ) {
      if (
        verification.delegation
        === undefined
        || verification.delegation.id
        !== verification.delegationId
      ) {
        throw verificationError(
          "IAM_VERIFICATION_DELEGATION_MISMATCH",
          "Stored IAM delegation does not match verification delegation ID.",
          "verification.delegationId",
        );
      }
    } else if (
      verification.delegation
      !== undefined
    ) {
      throw verificationError(
        "IAM_VERIFICATION_DELEGATION_MISMATCH",
        "Stored IAM delegation requires a delegation ID.",
        "verification.delegation",
      );
    }
  } else {
    if (
      verification.reason
      === undefined
    ) {
      throw verificationError(
        "STOPPED_IAM_VERIFICATION_WITHOUT_REASON",
        "Denied or deferred IAM verification requires an explicit reason.",
        "verification.reason",
      );
    }

    if (
      verification.identity
      !== undefined
      || verification.authority
      !== undefined
      || verification.delegation
      !== undefined
    ) {
      throw verificationError(
        "STOPPED_IAM_VERIFICATION_WITH_RESOLVED_OBJECTS",
        "Denied or deferred IAM verification records identifiers only, not partially resolved IAM objects.",
        "verification",
      );
    }
  }

  if (
    verification.validUntil
    !== undefined
    && Date.parse(
      verification.validUntil,
    ) <= Date.parse(
      verification.evaluatedAt,
    )
  ) {
    throw verificationError(
      "INVALID_IAM_VERIFICATION_VALIDITY",
      "IAM verification validity must extend beyond evaluation time.",
      "verification.validUntil",
    );
  }

  if (
    verification.status === "expired"
    && verification.validUntil
    === undefined
  ) {
    throw verificationError(
      "EXPIRED_IAM_VERIFICATION_WITHOUT_BOUNDARY",
      "Expired IAM verification requires a validity boundary.",
      "verification.validUntil",
    );
  }

  if (
    verification.supersedes.includes(
      verification.id,
    )
    || verification.supersededBy
      .includes(
        verification.id,
      )
  ) {
    throw verificationError(
      "SELF_SUPERSESSION",
      "IAM verification cannot supersede itself.",
      "verification",
      [
        verification.id,
      ],
    );
  }

  assertNoOverlap(
    verification.supersedes,
    verification.supersededBy,
    "IAM verification cannot both supersede and be superseded by the same record.",
    "verification",
  );

  if (
    verification.status === "superseded"
    && verification.supersededBy.length
    === 0
  ) {
    throw verificationError(
      "SUPERSEDED_IAM_VERIFICATION_WITHOUT_SUCCESSOR",
      "Superseded IAM verification must identify a successor.",
      "verification.supersededBy",
    );
  }

  if (
    verification.status !== "superseded"
    && verification.supersededBy.length
    > 0
  ) {
    throw verificationError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only superseded IAM verification may identify a successor.",
      "verification.status",
    );
  }
}


/**
 * Freeze the request snapshot.
 */
function freezeRequest(
  request:
    IAMServiceVerifyRequest,
): IAMVerificationRequest {
  return Object.freeze({
    id:
      request.id,

    subjectId:
      request.subjectId,

    action:
      request.action,

    ...(request.resource
      !== undefined
      ? {
          resource:
            request.resource,
        }
      : {}),

    scope:
      frozenStrings(
        request.scope,
      ),

    ...(request.delegationId
      !== undefined
      ? {
          delegationId:
            request.delegationId,
        }
      : {}),

    ...(request.contextId
      !== undefined
      ? {
          contextId:
            request.contextId,
        }
      : {}),

    ...(request.operationId
      !== undefined
      ? {
          operationId:
            request.operationId,
        }
      : {}),

    requestedAt:
      request.requestedAt,
  });
}


/**
 * Validate attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is IAMVerificationAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw verificationError(
      "INVALID_IAM_VERIFICATION_ATTRIBUTION",
      "IAM verification attribution must be an ordinary object.",
      "verification.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "verification.attribution.observerContextId",
  );

  if (
    value.operationId !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "verification.attribution.operationId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "verification.attribution.contextId",
    );
  }
}


/**
 * Freeze attribution.
 */
function freezeAttribution(
  value:
    IAMVerificationAttribution,
): IAMVerificationAttribution {
  return Object.freeze({
    observerContextId:
      value.observerContextId,

    ...(value.operationId
      !== undefined
      ? {
          operationId:
            value.operationId,
        }
      : {}),

    ...(value.contextId
      !== undefined
      ? {
          contextId:
            value.contextId,
        }
      : {}),
  });
}


/**
 * Verification structural failure vocabulary.
 *
 * These failures describe malformed verification history.
 *
 * They do NOT mean:
 *
 *   - IAM denied the operation;
 *   - OpenRisk denied execution;
 *   - SAI execution failed;
 *   - an identity is deceptive;
 *   - an authority is unsafe.
 */
export type IAMVerificationErrorCode =
  | "INVALID_IAM_VERIFICATION_INPUT"
  | "INVALID_IAM_VERIFICATION"
  | "INVALID_IAM_VERIFICATION_TYPE"
  | "INVALID_IAM_VERIFICATION_STATUS"
  | "INVALID_IAM_VERIFICATION_DECISION"
  | "INVALID_IAM_VERIFICATION_REQUEST"
  | "INVALID_IAM_VERIFICATION_RESULT"
  | "IAM_VERIFICATION_REQUEST_MISMATCH"
  | "IAM_VERIFICATION_BEFORE_REQUEST"
  | "IAM_VERIFICATION_IDENTITY_MISMATCH"
  | "IAM_VERIFICATION_AUTHORITY_MISMATCH"
  | "IAM_VERIFICATION_AUTHORITY_HOLDER_MISMATCH"
  | "IAM_VERIFICATION_DELEGATION_MISMATCH"
  | "IAM_VERIFICATION_DELEGATION_AUTHORITY_MISMATCH"
  | "UNREQUESTED_IAM_DELEGATION"
  | "INCOMPLETE_ALLOWED_IAM_VERIFICATION"
  | "STOPPED_IAM_VERIFICATION_WITHOUT_REASON"
  | "STOPPED_IAM_VERIFICATION_WITH_RESOLVED_OBJECTS"
  | "INVALID_IAM_VERIFICATION_ATTRIBUTION"
  | "INVALID_IAM_VERIFICATION_VALIDITY"
  | "EXPIRED_IAM_VERIFICATION_WITHOUT_BOUNDARY"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_IAM_VERIFICATION_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "INVALID_IAM_VERIFICATION_TIMESTAMP"
  | "INVALID_IAM_VERIFICATION_VALUE"
  | "DUPLICATE_IAM_VERIFICATION_VALUE"
  | "OVERLAPPING_IAM_VERIFICATION_VALUES";


export interface IAMVerificationErrorOptions {
  readonly code:
    IAMVerificationErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  readonly cause?:
    unknown;
}


/**
 * Canonical IAM verification structural failure.
 */
export class IAMVerificationError
  extends Error {

  readonly code:
    IAMVerificationErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      IAMVerificationErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "IAMVerificationError";

    this.code =
      options.code;

    if (
      options.path !== undefined
    ) {
      this.path =
        options.path;
    }

    if (
      options.identifiers
      !== undefined
    ) {
      this.identifiers =
        Object.freeze([
          ...options.identifiers,
        ]);
    }

    if (
      options.cause !== undefined
    ) {
      this.cause =
        options.cause;
    }
  }
}


/**
 * Construct a bounded verification error.
 */
function verificationError(
  code:
    IAMVerificationErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): IAMVerificationError {
  return new IAMVerificationError({
    code,
    message,

    ...(path !== undefined
      ? {
          path,
        }
      : {}),

    ...(identifiers !== undefined
      ? {
          identifiers:
            Object.freeze([
              ...identifiers,
            ]),
        }
      : {}),
  });
}


/**
 * Validate string collection.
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
    throw verificationError(
      "INVALID_IAM_VERIFICATION_VALUE",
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


/**
 * Validate required string.
 */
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
    throw verificationError(
      "INVALID_IAM_VERIFICATION_VALUE",
      `${path} cannot be empty.`,
      path,
    );
  }
}


/**
 * Validate timestamp.
 */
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
    throw verificationError(
      "INVALID_IAM_VERIFICATION_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


/**
 * Ensure values are unique.
 */
function assertUniqueStrings(
  values:
    readonly string[],

  path:
    string,
): void {
  const duplicates =
    duplicateValues(
      values,
    );

  if (
    duplicates.length > 0
  ) {
    throw verificationError(
      "DUPLICATE_IAM_VERIFICATION_VALUE",
      `${path} contains duplicate values.`,
      path,
      duplicates,
    );
  }
}


/**
 * Ensure collections do not overlap.
 */
function assertNoOverlap(
  first:
    readonly string[],

  second:
    readonly string[],

  message:
    string,

  path:
    string,
): void {
  const secondSet =
    new Set(
      second,
    );

  const overlap =
    [
      ...new Set(
        first.filter(
          identifier =>
            secondSet.has(
              identifier,
            ),
        ),
      ),
    ];

  if (
    overlap.length > 0
  ) {
    throw verificationError(
      "OVERLAPPING_IAM_VERIFICATION_VALUES",
      message,
      path,
      overlap,
    );
  }
}


/**
 * Return duplicate values while preserving first duplicate order.
 */
function duplicateValues(
  values:
    readonly string[],
): readonly string[] {
  const seen =
    new Set<string>();

  const duplicates:
    string[] = [];

  for (
    const value
    of values
  ) {
    if (
      seen.has(
        value,
      )
      && !duplicates.includes(
        value,
      )
    ) {
      duplicates.push(
        value,
      );
    }

    seen.add(
      value,
    );
  }

  return duplicates;
}


/**
 * Compare two ordered string collections exactly.
 */
function sameStrings(
  first:
    readonly string[],

  second:
    readonly string[],
): boolean {
  return (
    first.length === second.length
    && first.every(
      (
        value,
        index,
      ) =>
        value === second[index],
    )
  );
}


/**
 * Copy and freeze validated strings.
 */
function frozenStrings(
  values:
    readonly string[],
): readonly string[] {
  return Object.freeze([
    ...values,
  ]);
}


/**
 * Generic tuple-membership guard.
 */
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
      vocabulary as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Ordinary-object guard.
 */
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


/**
 * Freeze ordinary verification-owned values.
 *
 * Identity, authority, and delegation records are already immutable
 * canonical IAM structures. The recursive freeze preserves that
 * immutability without changing their semantics.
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
