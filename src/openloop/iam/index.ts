/**
 * NIMMS / OpenLoop IAM
 * Canonical IAM public boundary.
 *
 * This module is the internal public entry point for OpenLoop identity
 * and access management.
 *
 * IAM exposes five deliberately separate structural concerns plus one
 * composition service:
 *
 *   identity
 *       Represents who or what participates in IAM.
 *
 *   authority
 *       Represents explicit bounded permission or denial associated with
 *       an identity.
 *
 *   delegation
 *       Represents explicit narrowing transfer of existing authority.
 *
 *   revocation
 *       Represents explicit withdrawal of identity, authority, or
 *       delegation.
 *
 *   verify
 *       Preserves an immutable attributable record of a composed IAM
 *       conclusion.
 *
 *   service
 *       Coordinates identity, authority, optional delegation, and
 *       revocation providers to produce an IAM decision.
 *
 * IAM does NOT:
 *
 *   - perform SAI structural reasoning;
 *   - evaluate consequence;
 *   - replace OpenRisk;
 *   - equate identity with authority;
 *   - invent authority from roles or identity;
 *   - widen authority through delegation;
 *   - equate absence of revocation evidence with universal validity;
 *   - treat successful IAM verification as execution approval;
 *   - execute an operation;
 *   - persist application state.
 *
 * Dependency direction:
 *
 *   identity.ts
 *       ↑
 *   authority.ts
 *       ↑
 *   delegation.ts
 *       ↑
 *   revocation.ts
 *       ↑
 *   service.ts
 *       ↑
 *   verify.ts
 *       ↑
 *   iam/index.ts
 *       ↑
 *   OpenLoop composition
 *
 * Core invariants:
 *
 *   identity represented != identity authenticated
 *   identity verified    != authority granted
 *   authority granted    != delegation valid
 *   delegation valid     != not revoked
 *   not revoked          != risk allowed
 *   IAM allowed          != execution performed
 *   IAM denied           != runtime failure
 *   IAM deferred         != runtime failure
 *   verification record  != verification execution
 *   evidence retained    != evidence true
 */


/**
 * IDENTITY
 *
 * Canonical representation of who or what participates in IAM.
 *
 * Identity keeps subject representation, provider identifiers, aliases,
 * claims, and credential references distinct from authority.
 */
export {
  IAM_IDENTITY_TYPE,

  IAM_IDENTITY_STATUSES,
  IAM_IDENTITY_KINDS,
  IAM_IDENTITY_VERIFICATION_STATES,
  IAM_IDENTITY_CLAIM_STATES,
  IAM_CREDENTIAL_REFERENCE_KINDS,

  createIAMIdentity,

  activateIAMIdentity,
  suspendIAMIdentity,
  revokeIAMIdentity,

  assertIAMIdentity,
  isIAMIdentity,

  isIAMIdentityStatus,
  isIAMIdentityKind,
  isIAMIdentityVerificationState,
  isIAMIdentityClaimState,
  isIAMCredentialReferenceKind,

  isIAMIdentityActive,
  hasIAMProviderIdentifier,
  getIAMIdentityClaims,
  getActiveIAMCredentialReferences,

  toIAMIdentityResolution,

  IAMIdentityError,
} from "./identity";

export type {
  IAMIdentityId,
  IAMIdentityStatus,
  IAMIdentityKind,
  IAMIdentityVerificationState,
  IAMIdentityClaimState,

  IAMCredentialReferenceKind,

  IAMIdentitySubject,

  IAMProviderIdentifier,
  CreateIAMProviderIdentifierInput,

  IAMIdentityAlias,
  CreateIAMIdentityAliasInput,

  IAMIdentityClaimValue,
  IAMIdentityClaim,
  CreateIAMIdentityClaimInput,

  IAMCredentialReference,
  CreateIAMCredentialReferenceInput,

  IAMIdentityAttribution,

  IAMIdentity,
  CreateIAMIdentityInput,

  IAMIdentityErrorCode,
  IAMIdentityErrorOptions,
} from "./identity";


/**
 * AUTHORITY
 *
 * Canonical representation of explicitly bounded authority.
 *
 * Authority binds an identity to actions, resources, scopes, constraints,
 * temporal validity, and delegation limits.
 */
export {
  IAM_AUTHORITY_TYPE,

  IAM_AUTHORITY_STATUSES,
  IAM_AUTHORITY_EFFECTS,
  IAM_AUTHORITY_SOURCES,
  IAM_AUTHORITY_CONSTRAINT_KINDS,
  IAM_AUTHORITY_CONSTRAINT_MODES,
  IAM_AUTHORITY_RESOURCE_MATCHES,

  createIAMAuthority,

  assertIAMAuthority,
  isIAMAuthority,

  isIAMAuthorityStatus,
  isIAMAuthorityEffect,
  isIAMAuthoritySource,
  isIAMAuthorityConstraintKind,
  isIAMAuthorityConstraintMode,
  isIAMAuthorityResourceMatch,

  isIAMAuthorityActive,
  matchIAMAuthority,

  toIAMAuthorityResolution,

  IAMAuthorityError,
} from "./authority";

export type {
  IAMAuthorityId,
  IAMAuthorityStatus,
  IAMAuthorityEffect,
  IAMAuthoritySource,

  IAMAuthorityConstraintKind,
  IAMAuthorityConstraintMode,
  IAMAuthorityResourceMatch,

  IAMAuthorityAction,
  CreateIAMAuthorityActionInput,

  IAMAuthorityResource,
  CreateIAMAuthorityResourceInput,

  IAMAuthorityConstraint,
  CreateIAMAuthorityConstraintInput,

  IAMAuthorityIssuer,
  CreateIAMAuthorityIssuerInput,

  IAMAuthorityAttribution,

  IAMAuthority,
  CreateIAMAuthorityInput,

  IAMAuthorityMatchRequest,
  IAMAuthorityMatchResult,

  IAMAuthorityErrorCode,
  IAMAuthorityErrorOptions,
} from "./authority";


/**
 * DELEGATION
 *
 * Canonical representation of explicit authority transfer.
 *
 * Delegation may narrow existing authority. It can never manufacture or
 * widen authority.
 */
export {
  IAM_DELEGATION_TYPE,

  IAM_DELEGATION_STATUSES,
  IAM_DELEGATION_SOURCES,

  createIAMDelegation,

  assertIAMDelegation,
  isIAMDelegation,

  isIAMDelegationStatus,
  isIAMDelegationSource,

  isIAMDelegationActive,

  validateDelegationAgainstAuthority,
  matchIAMDelegation,

  toIAMDelegationResolution,

  IAMDelegationError,
} from "./delegation";

export type {
  IAMDelegationId,
  IAMDelegationStatus,
  IAMDelegationSource,

  IAMDelegatedAction,
  CreateIAMDelegatedActionInput,

  IAMDelegationAttribution,

  IAMDelegation,
  CreateIAMDelegationInput,

  IAMDelegationMatchRequest,
  IAMDelegationMatchResult,

  IAMDelegationErrorCode,
  IAMDelegationErrorOptions,
} from "./delegation";


/**
 * REVOCATION
 *
 * Canonical representation and resolution of explicit IAM withdrawal.
 *
 * Revocation preserves history. It does not delete identities,
 * authorities, or delegations.
 */
export {
  IAM_REVOCATION_TYPE,

  IAM_REVOCATION_STATUSES,
  IAM_REVOCATION_TARGET_KINDS,
  IAM_REVOCATION_SOURCES,
  IAM_REVOCATION_SEVERITIES,

  createIAMRevocation,

  assertIAMRevocation,
  isIAMRevocation,

  isIAMRevocationStatus,
  isIAMRevocationTargetKind,
  isIAMRevocationSource,
  isIAMRevocationSeverity,

  isIAMRevocationEffective,
  matchesIAMRevocationTarget,
  resolveIAMRevocation,

  createIAMRevocationProvider,

  IAMRevocationError,
} from "./revocation";

export type {
  IAMRevocationId,
  IAMRevocationStatus,
  IAMRevocationTargetKind,
  IAMRevocationSource,
  IAMRevocationSeverity,

  IAMRevocationTarget,
  CreateIAMRevocationTargetInput,

  IAMRevocationIssuer,
  CreateIAMRevocationIssuerInput,

  IAMRevocationAttribution,

  IAMRevocation,
  CreateIAMRevocationInput,

  IAMRevocationMatchRequest,
  IAMRevocationMatchResult,

  ResolveIAMRevocationInput,

  IAMRevocationRecordSource,
  CanonicalIAMRevocationProvider,

  IAMRevocationErrorCode,
  IAMRevocationErrorOptions,
} from "./revocation";


/**
 * IAM SERVICE
 *
 * Application-facing IAM composition boundary.
 *
 * The service coordinates:
 *
 *   identity
 *       ↓
 *   authority
 *       ↓
 *   optional explicit delegation
 *       ↓
 *   revocation
 *       ↓
 *   allowed / denied / deferred
 *
 * Denial and deferral are ordinary structural outcomes.
 */
export {
  IAM_SERVICE_RESULT_TYPE,
  IAM_SERVICE_DECISIONS,

  createIAMService,

  isIAMAllowed,
  isIAMDenied,
  isIAMDeferred,

  isIAMServiceDecision,

  IAMServiceError,
} from "./service";

export type {
  IAMServiceDecision,

  IAMIdentityResolution,
  IAMAuthorityResolution,
  IAMDelegationResolution,
  IAMRevocationResolution,

  IAMIdentityResolveRequest,
  IAMAuthorityResolveRequest,
  IAMDelegationResolveRequest,
  IAMRevocationResolveRequest,

  IAMIdentityProvider,
  IAMAuthorityProvider,
  IAMDelegationProvider,
  IAMRevocationProvider,

  IAMServiceRuntime,
  CreateIAMServiceOptions,

  IAMServiceVerifyRequest,

  IAMServiceAllowedResult,
  IAMServiceStoppedResult,
  IAMServiceResult,

  IAMService,

  IAMServiceErrorCode,
  IAMServiceErrorOptions,
} from "./service";


/**
 * VERIFICATION
 *
 * Immutable audit/provenance representation of an IAM service
 * conclusion.
 *
 * Verification records a decision already produced by IAMService. It
 * does not repeat provider evaluation.
 */
export {
  IAM_VERIFICATION_TYPE,

  IAM_VERIFICATION_STATUSES,
  IAM_VERIFICATION_DECISIONS,

  createIAMVerification,

  assertIAMVerification,
  isIAMVerification,

  isIAMVerificationStatus,
  isIAMVerificationDecision,

  isIAMVerificationAllowed,
  isIAMVerificationDenied,
  isIAMVerificationDeferred,

  isIAMVerificationCurrent,
  matchesIAMVerificationSource,

  IAMVerificationError,
} from "./verify";

export type {
  IAMVerificationId,
  IAMVerificationStatus,
  IAMVerificationDecision,

  IAMVerificationAttribution,
  IAMVerificationRequest,

  IAMVerification,
  CreateIAMVerificationInput,

  IAMVerificationErrorCode,
  IAMVerificationErrorOptions,
} from "./verify";
