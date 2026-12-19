/**
 * NIMMS / OpenLoop IAM
 * Canonical identity record.
 *
 * An IAMIdentity records an attributable identity representation used by
 * OpenLoop IAM.
 *
 * It describes:
 *
 *   - the subject represented by the identity;
 *   - the identity kind;
 *   - lifecycle and verification posture;
 *   - provider-bound identifiers;
 *   - aliases and claims;
 *   - credential references;
 *   - evidence, conflicts, and unknowns;
 *   - attribution and temporal validity;
 *   - non-destructive supersession.
 *
 * It does NOT:
 *
 *   - authenticate a subject;
 *   - store passwords, tokens, private keys, or secret material;
 *   - grant authority;
 *   - infer authority from identity;
 *   - create delegation;
 *   - determine revocation;
 *   - evaluate OpenRisk;
 *   - authorize SAI execution;
 *   - prove that every claim is true;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   identity represented != identity authenticated
 *   identity verified    != authority granted
 *   subject identifier   != credential
 *   claim present        != claim verified
 *   alias                != canonical identity
 *   provider identifier  != provider trust
 *   credential reference != credential material
 *   active identity      != operation permitted
 *   superseded identity  != erased identity
 */


/**
 * Structural discriminator.
 */
export const IAM_IDENTITY_TYPE =
  "openloop-iam-identity" as const;


/**
 * Stable IAM identity identifier.
 */
export type IAMIdentityId =
  string;


/**
 * Identity lifecycle.
 *
 * `declared`
 *     Identity has been structurally declared.
 *
 * `active`
 *     Identity is represented as currently active.
 *
 * `suspended`
 *     Identity remains attributable but is temporarily inactive.
 *
 * `expired`
 *     Identity is outside its declared validity interval.
 *
 * `revoked`
 *     Identity was explicitly revoked.
 *
 * `superseded`
 *     A later identity representation replaced this record.
 *
 * `retired`
 *     Identity was intentionally withdrawn from active use.
 *
 * `historical`
 *     Identity remains available as attributable history.
 *
 * Lifecycle is not authority.
 */
export const IAM_IDENTITY_STATUSES =
  Object.freeze([
    "declared",
    "active",
    "suspended",
    "expired",
    "revoked",
    "superseded",
    "retired",
    "historical",
  ] as const);


export type IAMIdentityStatus =
  typeof IAM_IDENTITY_STATUSES[number];


/**
 * Kind of subject represented by the identity.
 */
export const IAM_IDENTITY_KINDS =
  Object.freeze([
    "person",
    "service",
    "application",
    "agent",
    "device",
    "workload",
    "organization",
    "group",
    "system",
    "external",
    "unknown",
  ] as const);


export type IAMIdentityKind =
  typeof IAM_IDENTITY_KINDS[number];


/**
 * Identity verification posture.
 *
 * `unverified`
 *     Identity is declared without attributable verification.
 *
 * `self-asserted`
 *     Subject or originating system asserted the identity.
 *
 * `provider-verified`
 *     An identified provider reported successful verification.
 *
 * `evidence-verified`
 *     Verification is supported by explicit evidence references.
 *
 * `conflicted`
 *     Available identity evidence conflicts.
 *
 * `unknown`
 *     Verification posture cannot currently be determined.
 *
 * Verification is not authorization.
 */
export const IAM_IDENTITY_VERIFICATION_STATES =
  Object.freeze([
    "unverified",
    "self-asserted",
    "provider-verified",
    "evidence-verified",
    "conflicted",
    "unknown",
  ] as const);


export type IAMIdentityVerificationState =
  typeof IAM_IDENTITY_VERIFICATION_STATES[number];


/**
 * Claim verification posture.
 *
 * A claim may have a different verification posture from the identity as
 * a whole.
 */
export const IAM_IDENTITY_CLAIM_STATES =
  Object.freeze([
    "asserted",
    "verified",
    "conflicted",
    "expired",
    "unknown",
  ] as const);


export type IAMIdentityClaimState =
  typeof IAM_IDENTITY_CLAIM_STATES[number];


/**
 * Credential-reference kinds.
 *
 * A credential reference identifies an external credential container,
 * binding, certificate, or key record.
 *
 * Credential material must never be embedded in IAMIdentity.
 */
export const IAM_CREDENTIAL_REFERENCE_KINDS =
  Object.freeze([
    "certificate",
    "public-key",
    "passkey",
    "federated",
    "managed-identity",
    "service-binding",
    "device-attestation",
    "external",
  ] as const);


export type IAMCredentialReferenceKind =
  typeof IAM_CREDENTIAL_REFERENCE_KINDS[number];


/**
 * Subject represented by the IAM identity.
 *
 * Subject identity remains distinct from the IAM record identity.
 */
export interface IAMIdentitySubject {
  readonly id:
    string;

  readonly kind:
    IAMIdentityKind;

  /**
   * Application-level or external subject reference.
   */
  readonly reference?:
    string;

  /**
   * Human-readable label.
   *
   * Display names are not stable identifiers.
   */
  readonly displayName?:
    string;
}


/**
 * Provider-bound identifier.
 *
 * Namespace and value together identify the subject within one provider
 * or identity domain.
 */
export interface IAMProviderIdentifier {
  readonly providerId:
    string;

  readonly namespace:
    string;

  readonly value:
    string;

  readonly primary:
    boolean;

  readonly verifiedAt?:
    string;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Input accepted for one provider-bound identifier.
 */
export interface CreateIAMProviderIdentifierInput {
  readonly providerId:
    string;

  readonly namespace:
    string;

  readonly value:
    string;

  readonly primary?:
    boolean;

  readonly verifiedAt?:
    string;

  readonly evidenceIds?:
    readonly string[];
}


/**
 * Identity alias.
 *
 * Aliases assist lookup and reconciliation. They are not credentials and
 * do not replace stable identity.
 */
export interface IAMIdentityAlias {
  readonly namespace:
    string;

  readonly value:
    string;

  readonly providerId?:
    string;

  readonly verified:
    boolean;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Input accepted for one alias.
 */
export interface CreateIAMIdentityAliasInput {
  readonly namespace:
    string;

  readonly value:
    string;

  readonly providerId?:
    string;

  readonly verified?:
    boolean;

  readonly evidenceIds?:
    readonly string[];
}


/**
 * Bounded identity-claim value.
 *
 * Secret-bearing values must not be used as claims.
 */
export type IAMIdentityClaimValue =
  | string
  | number
  | boolean;


/**
 * Attributable identity claim.
 *
 * Claims describe the identity but do not grant authority.
 */
export interface IAMIdentityClaim {
  readonly id:
    string;

  readonly name:
    string;

  readonly value:
    IAMIdentityClaimValue;

  readonly state:
    IAMIdentityClaimState;

  readonly issuerId?:
    string;

  readonly issuedAt?:
    string;

  readonly expiresAt?:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Input accepted for one claim.
 */
export interface CreateIAMIdentityClaimInput {
  readonly id:
    string;

  readonly name:
    string;

  readonly value:
    IAMIdentityClaimValue;

  readonly state?:
    IAMIdentityClaimState;

  readonly issuerId?:
    string;

  readonly issuedAt?:
    string;

  readonly expiresAt?:
    string;

  readonly evidenceIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];
}


/**
 * External credential reference.
 *
 * The reference identifies credential metadata only.
 */
export interface IAMCredentialReference {
  readonly id:
    string;

  readonly kind:
    IAMCredentialReferenceKind;

  readonly providerId:
    string;

  readonly reference:
    string;

  readonly active:
    boolean;

  readonly validFrom?:
    string;

  readonly expiresAt?:
    string;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Input accepted for one credential reference.
 */
export interface CreateIAMCredentialReferenceInput {
  readonly id:
    string;

  readonly kind:
    IAMCredentialReferenceKind;

  readonly providerId:
    string;

  readonly reference:
    string;

  readonly active?:
    boolean;

  readonly validFrom?:
    string;

  readonly expiresAt?:
    string;

  readonly evidenceIds?:
    readonly string[];
}


/**
 * Identity attribution.
 *
 * Observer identity remains attribution rather than authority.
 */
export interface IAMIdentityAttribution {
  readonly observerContextId:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;

  readonly providerId?:
    string;
}


/**
 * Canonical immutable identity record.
 */
export interface IAMIdentity {
  readonly id:
    IAMIdentityId;

  readonly type:
    typeof IAM_IDENTITY_TYPE;

  readonly status:
    IAMIdentityStatus;

  readonly subject:
    IAMIdentitySubject;

  readonly verification:
    IAMIdentityVerificationState;

  readonly providerIdentifiers:
    readonly IAMProviderIdentifier[];

  readonly aliases:
    readonly IAMIdentityAlias[];

  readonly claims:
    readonly IAMIdentityClaim[];

  readonly credentialReferences:
    readonly IAMCredentialReference[];

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly labels:
    readonly string[];

  readonly attribution:
    IAMIdentityAttribution;

  readonly createdAt:
    string;

  readonly effectiveAt?:
    string;

  readonly expiresAt?:
    string;

  readonly suspendedAt?:
    string;

  readonly suspensionReason?:
    string;

  readonly revokedAt?:
    string;

  readonly revocationReason?:
    string;

  readonly supersedes:
    readonly IAMIdentityId[];

  readonly supersededBy:
    readonly IAMIdentityId[];
}


/**
 * Input accepted by createIAMIdentity().
 */
export interface CreateIAMIdentityInput {
  readonly id:
    IAMIdentityId;

  readonly status?:
    IAMIdentityStatus;

  readonly subject:
    IAMIdentitySubject;

  readonly verification?:
    IAMIdentityVerificationState;

  readonly providerIdentifiers?:
    readonly CreateIAMProviderIdentifierInput[];

  readonly aliases?:
    readonly CreateIAMIdentityAliasInput[];

  readonly claims?:
    readonly CreateIAMIdentityClaimInput[];

  readonly credentialReferences?:
    readonly CreateIAMCredentialReferenceInput[];

  readonly evidenceIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly labels?:
    readonly string[];

  readonly attribution:
    IAMIdentityAttribution;

  readonly createdAt:
    string;

  readonly effectiveAt?:
    string;

  readonly expiresAt?:
    string;

  readonly suspendedAt?:
    string;

  readonly suspensionReason?:
    string;

  readonly revokedAt?:
    string;

  readonly revocationReason?:
    string;

  readonly supersedes?:
    readonly IAMIdentityId[];

  readonly supersededBy?:
    readonly IAMIdentityId[];
}


/**
 * Create one canonical immutable identity.
 *
 * The factory copies and freezes identity-owned values. It does not
 * authenticate the subject, retrieve credentials, evaluate authority,
 * or persist the record.
 */
export function createIAMIdentity(
  input:
    CreateIAMIdentityInput,
): IAMIdentity {
  validateCreateInput(
    input,
  );

  const providerIdentifiers =
    Object.freeze(
      (
        input.providerIdentifiers
        ?? []
      ).map(
        identifier =>
          Object.freeze({
            providerId:
              identifier.providerId,

            namespace:
              identifier.namespace,

            value:
              identifier.value,

            primary:
              identifier.primary
              ?? false,

            ...(identifier.verifiedAt
              !== undefined
              ? {
                  verifiedAt:
                    identifier
                      .verifiedAt,
                }
              : {}),

            evidenceIds:
              frozenStrings(
                identifier.evidenceIds
                ?? [],
              ),
          }),
      ),
    );

  const aliases =
    Object.freeze(
      (
        input.aliases
        ?? []
      ).map(
        alias =>
          Object.freeze({
            namespace:
              alias.namespace,

            value:
              alias.value,

            ...(alias.providerId
              !== undefined
              ? {
                  providerId:
                    alias.providerId,
                }
              : {}),

            verified:
              alias.verified
              ?? false,

            evidenceIds:
              frozenStrings(
                alias.evidenceIds
                ?? [],
              ),
          }),
      ),
    );

  const claims =
    Object.freeze(
      (
        input.claims
        ?? []
      ).map(
        claim =>
          Object.freeze({
            id:
              claim.id,

            name:
              claim.name,

            value:
              claim.value,

            state:
              claim.state
              ?? "asserted",

            ...(claim.issuerId
              !== undefined
              ? {
                  issuerId:
                    claim.issuerId,
                }
              : {}),

            ...(claim.issuedAt
              !== undefined
              ? {
                  issuedAt:
                    claim.issuedAt,
                }
              : {}),

            ...(claim.expiresAt
              !== undefined
              ? {
                  expiresAt:
                    claim.expiresAt,
                }
              : {}),

            evidenceIds:
              frozenStrings(
                claim.evidenceIds
                ?? [],
              ),

            unknowns:
              frozenStrings(
                claim.unknowns
                ?? [],
              ),

            conflicts:
              frozenStrings(
                claim.conflicts
                ?? [],
              ),
          }),
      ),
    );

  const credentialReferences =
    Object.freeze(
      (
        input.credentialReferences
        ?? []
      ).map(
        credential =>
          Object.freeze({
            id:
              credential.id,

            kind:
              credential.kind,

            providerId:
              credential.providerId,

            reference:
              credential.reference,

            active:
              credential.active
              ?? true,

            ...(credential.validFrom
              !== undefined
              ? {
                  validFrom:
                    credential.validFrom,
                }
              : {}),

            ...(credential.expiresAt
              !== undefined
              ? {
                  expiresAt:
                    credential.expiresAt,
                }
              : {}),

            evidenceIds:
              frozenStrings(
                credential.evidenceIds
                ?? [],
              ),
          }),
      ),
    );

  const identity:
    IAMIdentity = {
      id:
        input.id,

      type:
        IAM_IDENTITY_TYPE,

      status:
        input.status
        ?? "declared",

      subject:
        Object.freeze({
          id:
            input.subject.id,

          kind:
            input.subject.kind,

          ...(input.subject.reference
            !== undefined
            ? {
                reference:
                  input.subject
                    .reference,
              }
            : {}),

          ...(input.subject.displayName
            !== undefined
            ? {
                displayName:
                  input.subject
                    .displayName,
              }
            : {}),
        }),

      verification:
        input.verification
        ?? "unverified",

      providerIdentifiers,

      aliases,

      claims,

      credentialReferences,

      evidenceIds:
        uniqueStrings([
          ...(input.evidenceIds
            ?? []),

          ...providerIdentifiers
            .flatMap(
              identifier =>
                identifier.evidenceIds,
            ),

          ...aliases.flatMap(
            alias =>
              alias.evidenceIds,
          ),

          ...claims.flatMap(
            claim =>
              claim.evidenceIds,
          ),

          ...credentialReferences
            .flatMap(
              credential =>
                credential.evidenceIds,
            ),
        ]),

      unknowns:
        uniqueStrings([
          ...(input.unknowns
            ?? []),

          ...claims.flatMap(
            claim =>
              claim.unknowns,
          ),
        ]),

      conflicts:
        uniqueStrings([
          ...(input.conflicts
            ?? []),

          ...claims.flatMap(
            claim =>
              claim.conflicts,
          ),
        ]),

      labels:
        frozenStrings(
          input.labels
          ?? [],
        ),

      attribution:
        freezeAttribution(
          input.attribution,
        ),

      createdAt:
        input.createdAt,

      ...(input.effectiveAt
        !== undefined
        ? {
            effectiveAt:
              input.effectiveAt,
          }
        : {}),

      ...(input.expiresAt
        !== undefined
        ? {
            expiresAt:
              input.expiresAt,
          }
        : {}),

      ...(input.suspendedAt
        !== undefined
        ? {
            suspendedAt:
              input.suspendedAt,
          }
        : {}),

      ...(input.suspensionReason
        !== undefined
        ? {
            suspensionReason:
              input.suspensionReason,
          }
        : {}),

      ...(input.revokedAt
        !== undefined
        ? {
            revokedAt:
              input.revokedAt,
          }
        : {}),

      ...(input.revocationReason
        !== undefined
        ? {
            revocationReason:
              input.revocationReason,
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
    };

  assertIAMIdentity(
    identity,
  );

  return deepFreeze(
    identity,
  );
}


/**
 * Create a new immutable active representation.
 *
 * Activation does not authenticate the subject or grant authority.
 */
export function activateIAMIdentity(
  identity:
    IAMIdentity,

  effectiveAt:
    string,
): IAMIdentity {
  assertIAMIdentity(
    identity,
  );

  validateTimestamp(
    effectiveAt,
    "identity.effectiveAt",
  );

  if (
    identity.status
    !== "declared"
    && identity.status
    !== "suspended"
  ) {
    throw identityError(
      "IDENTITY_NOT_ACTIVATABLE",
      "Only a declared or suspended identity may become active.",
      "identity.status",
      [
        identity.id,
      ],
    );
  }

  const copied = copyIdentityInput(identity);

  const {
    suspendedAt: _suspendedAt,
    suspensionReason: _suspensionReason,
    ...rest
  } = copied;

  return createIAMIdentity({
    ...rest,
    status: "active",
    effectiveAt,
  });
}


/**
 * Create a new immutable suspended representation.
 */
export function suspendIAMIdentity(
  identity:
    IAMIdentity,

  reason:
    string,

  suspendedAt:
    string,
): IAMIdentity {
  assertIAMIdentity(
    identity,
  );

  validateRequiredString(
    reason,
    "identity.suspensionReason",
  );

  validateTimestamp(
    suspendedAt,
    "identity.suspendedAt",
  );

  if (
    identity.status !== "active"
  ) {
    throw identityError(
      "IDENTITY_NOT_SUSPENDABLE",
      "Only an active identity may be suspended.",
      "identity.status",
      [
        identity.id,
      ],
    );
  }

  return createIAMIdentity({
    ...copyIdentityInput(
      identity,
    ),

    status:
      "suspended",

    suspendedAt,

    suspensionReason:
      reason,
  });
}


/**
 * Create a new immutable revoked representation.
 *
 * This identity status does not replace dedicated revocation records.
 * The neighboring revocation module may retain additional event,
 * authority, and scope structure.
 */
export function revokeIAMIdentity(
  identity:
    IAMIdentity,

  reason:
    string,

  revokedAt:
    string,
): IAMIdentity {
  assertIAMIdentity(
    identity,
  );

  validateRequiredString(
    reason,
    "identity.revocationReason",
  );

  validateTimestamp(
    revokedAt,
    "identity.revokedAt",
  );

  if (
    identity.status === "revoked"
    || identity.status
    === "superseded"
    || identity.status
    === "historical"
  ) {
    throw identityError(
      "IDENTITY_NOT_REVOCABLE",
      "The identity cannot receive a new revocation lifecycle.",
      "identity.status",
      [
        identity.id,
      ],
    );
  }

  const copied = copyIdentityInput(identity);

  const {
    suspendedAt: _suspendedAt,
    suspensionReason: _suspensionReason,
    ...rest
  } = copied;

  return createIAMIdentity({
    ...rest,
    status: "revoked",
    revokedAt,
    revocationReason: reason,
  });
}


/**
 * Validate an identity crossing provider, repository, transport,
 * composition, or test boundaries.
 */
export function assertIAMIdentity(
  value:
    unknown,
): asserts value is IAMIdentity {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw identityError(
      "INVALID_IAM_IDENTITY",
      "IAM identity must be an ordinary object.",
    );
  }

  if (
    value.type !== IAM_IDENTITY_TYPE
  ) {
    throw identityError(
      "INVALID_IAM_IDENTITY_TYPE",
      "IAM identity has an invalid type discriminator.",
      "identity.type",
    );
  }

  validateRequiredString(
    value.id,
    "identity.id",
  );

  if (
    !isIAMIdentityStatus(
      value.status,
    )
  ) {
    throw identityError(
      "INVALID_IAM_IDENTITY_STATUS",
      "IAM identity has an unsupported lifecycle status.",
      "identity.status",
    );
  }

  validateSubject(
    value.subject,
  );

  if (
    !isIAMIdentityVerificationState(
      value.verification,
    )
  ) {
    throw identityError(
      "INVALID_IAM_IDENTITY_VERIFICATION",
      "IAM identity has an unsupported verification state.",
      "identity.verification",
    );
  }

  validateProviderIdentifiers(
    value.providerIdentifiers,
  );

  validateAliases(
    value.aliases,
  );

  validateClaims(
    value.claims,
  );

  validateCredentialReferences(
    value.credentialReferences,
  );

  validateStringCollection(
    value.evidenceIds,
    "identity.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "identity.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "identity.conflicts",
  );

  validateStringCollection(
    value.labels,
    "identity.labels",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.createdAt,
    "identity.createdAt",
  );

  for (
    const [
      name,
      timestamp,
    ]
    of [
      [
        "effectiveAt",
        value.effectiveAt,
      ],
      [
        "expiresAt",
        value.expiresAt,
      ],
      [
        "suspendedAt",
        value.suspendedAt,
      ],
      [
        "revokedAt",
        value.revokedAt,
      ],
    ] as const
  ) {
    if (
      timestamp !== undefined
    ) {
      validateTimestamp(
        timestamp,
        `identity.${name}`,
      );
    }
  }

  if (
    value.suspensionReason
    !== undefined
  ) {
    validateRequiredString(
      value.suspensionReason,
      "identity.suspensionReason",
    );
  }

  if (
    value.revocationReason
    !== undefined
  ) {
    validateRequiredString(
      value.revocationReason,
      "identity.revocationReason",
    );
  }

  validateStringCollection(
    value.supersedes,
    "identity.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "identity.supersededBy",
  );

  validateIdentitySemantics(
    value as unknown as
      IAMIdentity,
  );
}


/**
 * Non-throwing identity guard.
 */
export function isIAMIdentity(
  value:
    unknown,
): value is IAMIdentity {
  try {
    assertIAMIdentity(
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
export function isIAMIdentityStatus(
  value:
    unknown,
): value is IAMIdentityStatus {
  return includesString(
    IAM_IDENTITY_STATUSES,
    value,
  );
}


export function isIAMIdentityKind(
  value:
    unknown,
): value is IAMIdentityKind {
  return includesString(
    IAM_IDENTITY_KINDS,
    value,
  );
}


export function isIAMIdentityVerificationState(
  value:
    unknown,
): value is IAMIdentityVerificationState {
  return includesString(
    IAM_IDENTITY_VERIFICATION_STATES,
    value,
  );
}


export function isIAMIdentityClaimState(
  value:
    unknown,
): value is IAMIdentityClaimState {
  return includesString(
    IAM_IDENTITY_CLAIM_STATES,
    value,
  );
}


export function isIAMCredentialReferenceKind(
  value:
    unknown,
): value is IAMCredentialReferenceKind {
  return includesString(
    IAM_CREDENTIAL_REFERENCE_KINDS,
    value,
  );
}


/**
 * Return whether the identity is represented as currently active at one
 * timestamp.
 *
 * This checks lifecycle and validity interval only. It does not
 * authenticate the subject or grant authority.
 */
export function isIAMIdentityActive(
  identity:
    IAMIdentity,

  at:
    string,
): boolean {
  assertIAMIdentity(
    identity,
  );

  validateTimestamp(
    at,
    "identity evaluation time",
  );

  if (
    identity.status !== "active"
  ) {
    return false;
  }

  const time =
    Date.parse(
      at,
    );

  const effective =
    identity.effectiveAt
    ?? identity.createdAt;

  return (
    time >= Date.parse(
      effective,
    )
    && (
      identity.expiresAt
      === undefined
      || time < Date.parse(
        identity.expiresAt,
      )
    )
  );
}


/**
 * Return whether the identity has a provider-bound identifier.
 *
 * Matching is strict and does not normalize identifiers.
 */
export function hasIAMProviderIdentifier(
  identity:
    IAMIdentity,

  providerId:
    string,

  namespace:
    string,

  value:
    string,
): boolean {
  assertIAMIdentity(
    identity,
  );

  validateRequiredString(
    providerId,
    "providerId",
  );

  validateRequiredString(
    namespace,
    "namespace",
  );

  validateRequiredString(
    value,
    "value",
  );

  return identity.providerIdentifiers
    .some(
      identifier =>
        identifier.providerId
        === providerId
        && identifier.namespace
        === namespace
        && identifier.value
        === value,
    );
}


/**
 * Return claims carrying one name.
 *
 * Claim names may occur more than once when issuers or claim histories
 * differ.
 */
export function getIAMIdentityClaims(
  identity:
    IAMIdentity,

  name:
    string,
): readonly IAMIdentityClaim[] {
  assertIAMIdentity(
    identity,
  );

  validateStructuralName(
    name,
    "claim name",
  );

  return Object.freeze(
    identity.claims.filter(
      claim =>
        claim.name === name,
    ),
  );
}


/**
 * Return active credential references at one timestamp.
 *
 * The function returns references only. It never retrieves credential
 * material.
 */
export function getActiveIAMCredentialReferences(
  identity:
    IAMIdentity,

  at:
    string,
): readonly IAMCredentialReference[] {
  assertIAMIdentity(
    identity,
  );

  validateTimestamp(
    at,
    "credential evaluation time",
  );

  const time =
    Date.parse(
      at,
    );

  return Object.freeze(
    identity.credentialReferences
      .filter(
        credential =>
          credential.active
          && (
            credential.validFrom
            === undefined
            || time >= Date.parse(
              credential.validFrom,
            )
          )
          && (
            credential.expiresAt
            === undefined
            || time < Date.parse(
              credential.expiresAt,
            )
          ),
      ),
  );
}


/**
 * Return an IAM-service-compatible successful identity resolution.
 *
 * This adapter preserves the service's current generic provider
 * boundary without creating a dependency from identity.ts to service.ts.
 */
export function toIAMIdentityResolution(
  identity:
    IAMIdentity,
): {
  readonly status:
    "resolved";

  readonly identity:
    IAMIdentity;

  readonly identityId:
    IAMIdentityId;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
} {
  assertIAMIdentity(
    identity,
  );

  return Object.freeze({
    status:
      "resolved",

    identity,

    identityId:
      identity.id,

    evidenceIds:
      identity.evidenceIds,

    unknowns:
      identity.unknowns,

    conflicts:
      identity.conflicts,
  });
}


/**
 * Validate factory input.
 */
function validateCreateInput(
  input:
    CreateIAMIdentityInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw identityError(
      "INVALID_IAM_IDENTITY_INPUT",
      "IAM identity input must be an ordinary object.",
    );
  }

  const normalized:
    IAMIdentity = {
      id:
        input.id,

      type:
        IAM_IDENTITY_TYPE,

      status:
        input.status
        ?? "declared",

      subject:
        input.subject,

      verification:
        input.verification
        ?? "unverified",

      providerIdentifiers:
        (
          input.providerIdentifiers
          ?? []
        ).map(
          identifier => ({
            providerId:
              identifier.providerId,

            namespace:
              identifier.namespace,

            value:
              identifier.value,

            primary:
              identifier.primary
              ?? false,

            ...(identifier.verifiedAt
              !== undefined
              ? {
                  verifiedAt:
                    identifier
                      .verifiedAt,
                }
              : {}),

            evidenceIds:
              identifier.evidenceIds
              ?? [],
          }),
        ),

      aliases:
        (
          input.aliases
          ?? []
        ).map(
          alias => ({
            namespace:
              alias.namespace,

            value:
              alias.value,

            ...(alias.providerId
              !== undefined
              ? {
                  providerId:
                    alias.providerId,
                }
              : {}),

            verified:
              alias.verified
              ?? false,

            evidenceIds:
              alias.evidenceIds
              ?? [],
          }),
        ),

      claims:
        (
          input.claims
          ?? []
        ).map(
          claim => ({
            id:
              claim.id,

            name:
              claim.name,

            value:
              claim.value,

            state:
              claim.state
              ?? "asserted",

            ...(claim.issuerId
              !== undefined
              ? {
                  issuerId:
                    claim.issuerId,
                }
              : {}),

            ...(claim.issuedAt
              !== undefined
              ? {
                  issuedAt:
                    claim.issuedAt,
                }
              : {}),

            ...(claim.expiresAt
              !== undefined
              ? {
                  expiresAt:
                    claim.expiresAt,
                }
              : {}),

            evidenceIds:
              claim.evidenceIds
              ?? [],

            unknowns:
              claim.unknowns
              ?? [],

            conflicts:
              claim.conflicts
              ?? [],
          }),
        ),

      credentialReferences:
        (
          input.credentialReferences
          ?? []
        ).map(
          credential => ({
            id:
              credential.id,

            kind:
              credential.kind,

            providerId:
              credential.providerId,

            reference:
              credential.reference,

            active:
              credential.active
              ?? true,

            ...(credential.validFrom
              !== undefined
              ? {
                  validFrom:
                    credential.validFrom,
                }
              : {}),

            ...(credential.expiresAt
              !== undefined
              ? {
                  expiresAt:
                    credential.expiresAt,
                }
              : {}),

            evidenceIds:
              credential.evidenceIds
              ?? [],
          }),
        ),

      evidenceIds:
        input.evidenceIds
        ?? [],

      unknowns:
        input.unknowns
        ?? [],

      conflicts:
        input.conflicts
        ?? [],

      labels:
        input.labels
        ?? [],

      attribution:
        input.attribution,

      createdAt:
        input.createdAt,

      ...(input.effectiveAt
        !== undefined
        ? {
            effectiveAt:
              input.effectiveAt,
          }
        : {}),

      ...(input.expiresAt
        !== undefined
        ? {
            expiresAt:
              input.expiresAt,
          }
        : {}),

      ...(input.suspendedAt
        !== undefined
        ? {
            suspendedAt:
              input.suspendedAt,
          }
        : {}),

      ...(input.suspensionReason
        !== undefined
        ? {
            suspensionReason:
              input.suspensionReason,
          }
        : {}),

      ...(input.revokedAt
        !== undefined
        ? {
            revokedAt:
              input.revokedAt,
          }
        : {}),

      ...(input.revocationReason
        !== undefined
        ? {
            revocationReason:
              input.revocationReason,
          }
        : {}),

      supersedes:
        input.supersedes
        ?? [],

      supersededBy:
        input.supersededBy
        ?? [],
    };

  assertIAMIdentity(
    normalized,
  );
}


/**
 * Validate identity subject.
 */
function validateSubject(
  value:
    unknown,
): asserts value is IAMIdentitySubject {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw identityError(
      "INVALID_IAM_IDENTITY_SUBJECT",
      "IAM identity subject must be an ordinary object.",
      "identity.subject",
    );
  }

  validateRequiredString(
    value.id,
    "identity.subject.id",
  );

  if (
    !isIAMIdentityKind(
      value.kind,
    )
  ) {
    throw identityError(
      "INVALID_IAM_IDENTITY_KIND",
      "IAM identity subject has an unsupported kind.",
      "identity.subject.kind",
    );
  }

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "identity.subject.reference",
    );
  }

  if (
    value.displayName !== undefined
  ) {
    validateRequiredString(
      value.displayName,
      "identity.subject.displayName",
    );
  }
}


/**
 * Validate provider identifiers.
 */
function validateProviderIdentifiers(
  value:
    unknown,
): asserts value is readonly IAMProviderIdentifier[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw identityError(
      "INVALID_IAM_PROVIDER_IDENTIFIERS",
      "IAM provider identifiers must be an array.",
      "identity.providerIdentifiers",
    );
  }

  const keys:
    string[] = [];

  for (
    const identifier
    of value
  ) {
    if (
      !isOrdinaryRecord(
        identifier,
      )
    ) {
      throw identityError(
        "INVALID_IAM_PROVIDER_IDENTIFIER",
        "IAM provider identifier must be an ordinary object.",
        "identity.providerIdentifiers",
      );
    }

    validateStructuralName(
      identifier.providerId,
      "identity.providerIdentifiers.providerId",
    );

    validateStructuralName(
      identifier.namespace,
      "identity.providerIdentifiers.namespace",
    );

    validateRequiredString(
      identifier.value,
      "identity.providerIdentifiers.value",
    );

    if (
      typeof identifier.primary
      !== "boolean"
    ) {
      throw identityError(
        "INVALID_IAM_PROVIDER_IDENTIFIER",
        "IAM provider identifier primary flag must be boolean.",
        "identity.providerIdentifiers.primary",
      );
    }

    if (
      identifier.verifiedAt
      !== undefined
    ) {
      validateTimestamp(
        identifier.verifiedAt,
        "identity.providerIdentifiers.verifiedAt",
      );
    }

    validateStringCollection(
      identifier.evidenceIds,
      "identity.providerIdentifiers.evidenceIds",
    );

    if (
      identifier.verifiedAt
      !== undefined
      && identifier.evidenceIds
        .length === 0
    ) {
      throw identityError(
        "VERIFIED_PROVIDER_IDENTIFIER_WITHOUT_EVIDENCE",
        "Verified provider identifier requires attributable evidence.",
        "identity.providerIdentifiers.evidenceIds",
      );
    }

    keys.push(
      [
        identifier.providerId,
        identifier.namespace,
        identifier.value,
      ].join(
        "::",
      ),
    );
  }

  assertUniqueStrings(
    keys,
    "identity.providerIdentifiers",
  );

  if (
    value.filter(
      identifier =>
        identifier.primary,
    ).length > 1
  ) {
    throw identityError(
      "MULTIPLE_PRIMARY_PROVIDER_IDENTIFIERS",
      "IAM identity may declare at most one primary provider identifier.",
      "identity.providerIdentifiers",
    );
  }
}


/**
 * Validate aliases.
 */
function validateAliases(
  value:
    unknown,
): asserts value is readonly IAMIdentityAlias[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw identityError(
      "INVALID_IAM_IDENTITY_ALIASES",
      "IAM identity aliases must be an array.",
      "identity.aliases",
    );
  }

  const keys:
    string[] = [];

  for (
    const alias
    of value
  ) {
    if (
      !isOrdinaryRecord(
        alias,
      )
    ) {
      throw identityError(
        "INVALID_IAM_IDENTITY_ALIAS",
        "IAM identity alias must be an ordinary object.",
        "identity.aliases",
      );
    }

    validateStructuralName(
      alias.namespace,
      "identity.aliases.namespace",
    );

    validateRequiredString(
      alias.value,
      "identity.aliases.value",
    );

    if (
      alias.providerId !== undefined
    ) {
      validateStructuralName(
        alias.providerId,
        "identity.aliases.providerId",
      );
    }

    if (
      typeof alias.verified
      !== "boolean"
    ) {
      throw identityError(
        "INVALID_IAM_IDENTITY_ALIAS",
        "IAM identity alias verified flag must be boolean.",
        "identity.aliases.verified",
      );
    }

    validateStringCollection(
      alias.evidenceIds,
      "identity.aliases.evidenceIds",
    );

    if (
      alias.verified
      && alias.evidenceIds.length
      === 0
    ) {
      throw identityError(
        "VERIFIED_ALIAS_WITHOUT_EVIDENCE",
        "Verified identity alias requires attributable evidence.",
        "identity.aliases.evidenceIds",
      );
    }

    keys.push(
      [
        alias.providerId
        ?? "",
        alias.namespace,
        alias.value,
      ].join(
        "::",
      ),
    );
  }

  assertUniqueStrings(
    keys,
    "identity.aliases",
  );
}


/**
 * Validate claims.
 */
function validateClaims(
  value:
    unknown,
): asserts value is readonly IAMIdentityClaim[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw identityError(
      "INVALID_IAM_IDENTITY_CLAIMS",
      "IAM identity claims must be an array.",
      "identity.claims",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const claim
    of value
  ) {
    if (
      !isOrdinaryRecord(
        claim,
      )
    ) {
      throw identityError(
        "INVALID_IAM_IDENTITY_CLAIM",
        "IAM identity claim must be an ordinary object.",
        "identity.claims",
      );
    }

    validateRequiredString(
      claim.id,
      "identity.claims.id",
    );

    validateStructuralName(
      claim.name,
      "identity.claims.name",
    );

    validateClaimValue(
      claim.value,
      "identity.claims.value",
    );

    if (
      !isIAMIdentityClaimState(
        claim.state,
      )
    ) {
      throw identityError(
        "INVALID_IAM_IDENTITY_CLAIM_STATE",
        "IAM identity claim has an unsupported state.",
        "identity.claims.state",
      );
    }

    if (
      claim.issuerId !== undefined
    ) {
      validateRequiredString(
        claim.issuerId,
        "identity.claims.issuerId",
      );
    }

    if (
      claim.issuedAt !== undefined
    ) {
      validateTimestamp(
        claim.issuedAt,
        "identity.claims.issuedAt",
      );
    }

    if (
      claim.expiresAt !== undefined
    ) {
      validateTimestamp(
        claim.expiresAt,
        "identity.claims.expiresAt",
      );
    }

    validateStringCollection(
      claim.evidenceIds,
      "identity.claims.evidenceIds",
    );

    validateStringCollection(
      claim.unknowns,
      "identity.claims.unknowns",
    );

    validateStringCollection(
      claim.conflicts,
      "identity.claims.conflicts",
    );

    validateClaimSemantics(
      claim as unknown as
        IAMIdentityClaim,
    );

    identifiers.push(
      claim.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "identity.claims",
  );
}


/**
 * Validate one claim's cross-field semantics.
 */
function validateClaimSemantics(
  claim:
    IAMIdentityClaim,
): void {
  if (
    claim.state === "verified"
    && claim.evidenceIds.length
    === 0
  ) {
    throw identityError(
      "VERIFIED_CLAIM_WITHOUT_EVIDENCE",
      "Verified identity claim requires attributable evidence.",
      "identity.claims.evidenceIds",
      [
        claim.id,
      ],
    );
  }

  if (
    claim.state === "conflicted"
    && claim.conflicts.length === 0
  ) {
    throw identityError(
      "CONFLICTED_CLAIM_WITHOUT_CONFLICT",
      "Conflicted identity claim requires an explicit conflict.",
      "identity.claims.conflicts",
      [
        claim.id,
      ],
    );
  }

  if (
    claim.state === "unknown"
    && claim.unknowns.length === 0
  ) {
    throw identityError(
      "UNKNOWN_CLAIM_WITHOUT_UNKNOWN",
      "Unknown identity claim requires an explicit unknown.",
      "identity.claims.unknowns",
      [
        claim.id,
      ],
    );
  }

  if (
    claim.expiresAt !== undefined
    && claim.issuedAt !== undefined
    && Date.parse(
      claim.expiresAt,
    ) <= Date.parse(
      claim.issuedAt,
    )
  ) {
    throw identityError(
      "INVALID_CLAIM_EXPIRATION",
      "Identity claim expiration must follow issue time.",
      "identity.claims.expiresAt",
      [
        claim.id,
      ],
    );
  }
}


/**
 * Validate credential references.
 */
function validateCredentialReferences(
  value:
    unknown,
): asserts value is readonly IAMCredentialReference[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw identityError(
      "INVALID_IAM_CREDENTIAL_REFERENCES",
      "IAM credential references must be an array.",
      "identity.credentialReferences",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const credential
    of value
  ) {
    if (
      !isOrdinaryRecord(
        credential,
      )
    ) {
      throw identityError(
        "INVALID_IAM_CREDENTIAL_REFERENCE",
        "IAM credential reference must be an ordinary object.",
        "identity.credentialReferences",
      );
    }

    validateRequiredString(
      credential.id,
      "identity.credentialReferences.id",
    );

    if (
      !isIAMCredentialReferenceKind(
        credential.kind,
      )
    ) {
      throw identityError(
        "INVALID_IAM_CREDENTIAL_REFERENCE_KIND",
        "IAM credential reference has an unsupported kind.",
        "identity.credentialReferences.kind",
      );
    }

    validateStructuralName(
      credential.providerId,
      "identity.credentialReferences.providerId",
    );

    validateRequiredString(
      credential.reference,
      "identity.credentialReferences.reference",
    );

    validateCredentialReferenceSafety(
      credential.reference,
    );

    if (
      typeof credential.active
      !== "boolean"
    ) {
      throw identityError(
        "INVALID_IAM_CREDENTIAL_REFERENCE",
        "IAM credential reference active flag must be boolean.",
        "identity.credentialReferences.active",
      );
    }

    if (
      credential.validFrom
      !== undefined
    ) {
      validateTimestamp(
        credential.validFrom,
        "identity.credentialReferences.validFrom",
      );
    }

    if (
      credential.expiresAt
      !== undefined
    ) {
      validateTimestamp(
        credential.expiresAt,
        "identity.credentialReferences.expiresAt",
      );
    }

    if (
      credential.validFrom
      !== undefined
      && credential.expiresAt
      !== undefined
      && Date.parse(
        credential.expiresAt,
      ) <= Date.parse(
        credential.validFrom,
      )
    ) {
      throw identityError(
        "INVALID_CREDENTIAL_EXPIRATION",
        "Credential reference expiration must follow its validity boundary.",
        "identity.credentialReferences.expiresAt",
        [
          credential.id as string,
        ],
      );
    }

    validateStringCollection(
      credential.evidenceIds,
      "identity.credentialReferences.evidenceIds",
    );

    identifiers.push(
      credential.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "identity.credentialReferences",
  );
}


/**
 * Prevent obvious credential material from entering a reference field.
 *
 * This is a bounded structural safeguard, not secret scanning.
 */
function validateCredentialReferenceSafety(
  reference:
    string,
): void {
  if (
    reference.includes(
      "-----BEGIN ",
    )
    || /^Bearer\s+/i.test(
      reference,
    )
    || /^eyJ[A-Za-z0-9_-]+\./.test(
      reference,
    )
  ) {
    throw identityError(
      "CREDENTIAL_MATERIAL_IN_REFERENCE",
      "Credential reference appears to contain credential material.",
      "identity.credentialReferences.reference",
    );
  }
}


/**
 * Validate identity attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is IAMIdentityAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw identityError(
      "INVALID_IAM_IDENTITY_ATTRIBUTION",
      "IAM identity attribution must be an ordinary object.",
      "identity.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "identity.attribution.observerContextId",
  );

  if (
    value.operationId !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "identity.attribution.operationId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "identity.attribution.contextId",
    );
  }

  if (
    value.providerId !== undefined
  ) {
    validateStructuralName(
      value.providerId,
      "identity.attribution.providerId",
    );
  }
}


/**
 * Validate cross-field identity semantics.
 */
function validateIdentitySemantics(
  identity:
    IAMIdentity,
): void {
  if (
    identity.id === identity.subject.id
  ) {
    throw identityError(
      "IDENTITY_SUBJECT_ID_COLLISION",
      "IAM identity record and subject require distinct identifiers.",
      "identity.subject.id",
      [
        identity.id,
      ],
    );
  }

  if (
    identity.subject.kind === "unknown"
    && identity.unknowns.length
    === 0
  ) {
    throw identityError(
      "UNKNOWN_IDENTITY_KIND_WITHOUT_UNKNOWN",
      "Unknown identity kind requires an explicit unknown.",
      "identity.unknowns",
    );
  }

  if (
    identity.verification
    === "provider-verified"
    && !identity
      .providerIdentifiers
      .some(
        identifier =>
          identifier.verifiedAt
          !== undefined,
      )
  ) {
    throw identityError(
      "PROVIDER_VERIFIED_WITHOUT_VERIFIED_IDENTIFIER",
      "Provider-verified identity requires a verified provider identifier.",
      "identity.providerIdentifiers",
    );
  }

  if (
    identity.verification
    === "evidence-verified"
    && identity.evidenceIds.length
    === 0
  ) {
    throw identityError(
      "EVIDENCE_VERIFIED_WITHOUT_EVIDENCE",
      "Evidence-verified identity requires attributable evidence.",
      "identity.evidenceIds",
    );
  }

  if (
    identity.verification
    === "conflicted"
    && identity.conflicts.length
    === 0
  ) {
    throw identityError(
      "CONFLICTED_IDENTITY_WITHOUT_CONFLICT",
      "Conflicted identity requires an explicit conflict.",
      "identity.conflicts",
    );
  }

  if (
    identity.verification === "unknown"
    && identity.unknowns.length
    === 0
  ) {
    throw identityError(
      "UNKNOWN_VERIFICATION_WITHOUT_UNKNOWN",
      "Unknown identity verification requires an explicit unknown.",
      "identity.unknowns",
    );
  }

  if (
    identity.status === "active"
    && identity.effectiveAt
    === undefined
  ) {
    throw identityError(
      "ACTIVE_IDENTITY_WITHOUT_EFFECTIVE_TIME",
      "Active identity requires an effective timestamp.",
      "identity.effectiveAt",
    );
  }

  if (
    identity.status === "suspended"
    && (
      identity.suspendedAt
      === undefined
      || identity.suspensionReason
      === undefined
    )
  ) {
    throw identityError(
      "SUSPENDED_IDENTITY_WITHOUT_HISTORY",
      "Suspended identity requires a suspension time and reason.",
      "identity",
    );
  }

  if (
    identity.status !== "suspended"
    && (
      identity.suspendedAt
      !== undefined
      || identity.suspensionReason
      !== undefined
    )
  ) {
    throw identityError(
      "NONSUSPENDED_IDENTITY_WITH_SUSPENSION",
      "Only a suspended identity may carry suspension structure.",
      "identity",
    );
  }

  if (
    identity.status === "revoked"
    && (
      identity.revokedAt
      === undefined
      || identity.revocationReason
      === undefined
    )
  ) {
    throw identityError(
      "REVOKED_IDENTITY_WITHOUT_HISTORY",
      "Revoked identity requires a revocation time and reason.",
      "identity",
    );
  }

  if (
    identity.status !== "revoked"
    && (
      identity.revokedAt
      !== undefined
      || identity.revocationReason
      !== undefined
    )
  ) {
    throw identityError(
      "NONREVOKED_IDENTITY_WITH_REVOCATION",
      "Only a revoked identity may carry revocation structure.",
      "identity",
    );
  }

  if (
    identity.status === "expired"
    && identity.expiresAt
    === undefined
  ) {
    throw identityError(
      "EXPIRED_IDENTITY_WITHOUT_EXPIRATION",
      "Expired identity requires an expiration timestamp.",
      "identity.expiresAt",
    );
  }

  if (
    identity.supersedes.includes(
      identity.id,
    )
    || identity.supersededBy
      .includes(
        identity.id,
      )
  ) {
    throw identityError(
      "SELF_SUPERSESSION",
      "IAM identity cannot supersede itself.",
      "identity",
      [
        identity.id,
      ],
    );
  }

  assertNoOverlap(
    identity.supersedes,
    identity.supersededBy,
    "IAM identity cannot both supersede and be superseded by the same identity.",
    "identity",
  );

  if (
    identity.status === "superseded"
    && identity.supersededBy.length
    === 0
  ) {
    throw identityError(
      "SUPERSEDED_IDENTITY_WITHOUT_SUCCESSOR",
      "Superseded identity must identify a successor.",
      "identity.supersededBy",
    );
  }

  if (
    identity.status !== "superseded"
    && identity.supersededBy.length
    > 0
  ) {
    throw identityError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only a superseded identity may identify a successor.",
      "identity.status",
    );
  }

  if (
    identity.effectiveAt
    !== undefined
    && Date.parse(
      identity.effectiveAt,
    ) < Date.parse(
      identity.createdAt,
    )
  ) {
    throw identityError(
      "IDENTITY_EFFECTIVE_BEFORE_CREATION",
      "IAM identity cannot become effective before creation.",
      "identity.effectiveAt",
    );
  }

  if (
    identity.expiresAt
    !== undefined
    && Date.parse(
      identity.expiresAt,
    ) <= Date.parse(
      identity.effectiveAt
      ?? identity.createdAt,
    )
  ) {
    throw identityError(
      "INVALID_IDENTITY_EXPIRATION",
      "IAM identity expiration must follow its effective boundary.",
      "identity.expiresAt",
    );
  }

  if (
    identity.suspendedAt
    !== undefined
    && Date.parse(
      identity.suspendedAt,
    ) < Date.parse(
      identity.effectiveAt
      ?? identity.createdAt,
    )
  ) {
    throw identityError(
      "IDENTITY_SUSPENDED_BEFORE_EFFECTIVE",
      "IAM identity cannot be suspended before its effective boundary.",
      "identity.suspendedAt",
    );
  }

  if (
    identity.revokedAt
    !== undefined
    && Date.parse(
      identity.revokedAt,
    ) < Date.parse(
      identity.effectiveAt
      ?? identity.createdAt,
    )
  ) {
    throw identityError(
      "IDENTITY_REVOKED_BEFORE_EFFECTIVE",
      "IAM identity cannot be revoked before its effective boundary.",
      "identity.revokedAt",
    );
  }
}


/**
 * Copy a canonical identity into factory-input form.
 */
function copyIdentityInput(
  identity:
    IAMIdentity,
): CreateIAMIdentityInput {
  return {
    id:
      identity.id,

    status:
      identity.status,

    subject:
      identity.subject,

    verification:
      identity.verification,

    providerIdentifiers:
      identity.providerIdentifiers,

    aliases:
      identity.aliases,

    claims:
      identity.claims,

    credentialReferences:
      identity.credentialReferences,

    evidenceIds:
      identity.evidenceIds,

    unknowns:
      identity.unknowns,

    conflicts:
      identity.conflicts,

    labels:
      identity.labels,

    attribution:
      identity.attribution,

    createdAt:
      identity.createdAt,

    ...(identity.effectiveAt
      !== undefined
      ? {
          effectiveAt:
            identity.effectiveAt,
        }
      : {}),

    ...(identity.expiresAt
      !== undefined
      ? {
          expiresAt:
            identity.expiresAt,
        }
      : {}),

    ...(identity.suspendedAt
      !== undefined
      ? {
          suspendedAt:
            identity.suspendedAt,
        }
      : {}),

    ...(identity.suspensionReason
      !== undefined
      ? {
          suspensionReason:
            identity.suspensionReason,
        }
      : {}),

    ...(identity.revokedAt
      !== undefined
      ? {
          revokedAt:
            identity.revokedAt,
        }
      : {}),

    ...(identity.revocationReason
      !== undefined
      ? {
          revocationReason:
            identity.revocationReason,
        }
      : {}),

    supersedes:
      identity.supersedes,

    supersededBy:
      identity.supersededBy,
  };
}


/**
 * Freeze attribution.
 */
function freezeAttribution(
  value:
    IAMIdentityAttribution,
): IAMIdentityAttribution {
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

    ...(value.providerId
      !== undefined
      ? {
          providerId:
            value.providerId,
        }
      : {}),
  });
}


/**
 * Identity structural failure vocabulary.
 *
 * These failures represent malformed identity structure.
 *
 * They do NOT mean:
 *
 *   - authentication failed;
 *   - authority was denied;
 *   - OpenRisk denied execution;
 *   - a credential was invalid;
 *   - a subject is deceptive;
 *   - a provider is untrusted.
 */
export type IAMIdentityErrorCode =
  | "INVALID_IAM_IDENTITY_INPUT"
  | "INVALID_IAM_IDENTITY"
  | "INVALID_IAM_IDENTITY_TYPE"
  | "INVALID_IAM_IDENTITY_STATUS"
  | "INVALID_IAM_IDENTITY_SUBJECT"
  | "INVALID_IAM_IDENTITY_KIND"
  | "INVALID_IAM_IDENTITY_VERIFICATION"
  | "INVALID_IAM_PROVIDER_IDENTIFIERS"
  | "INVALID_IAM_PROVIDER_IDENTIFIER"
  | "MULTIPLE_PRIMARY_PROVIDER_IDENTIFIERS"
  | "VERIFIED_PROVIDER_IDENTIFIER_WITHOUT_EVIDENCE"
  | "INVALID_IAM_IDENTITY_ALIASES"
  | "INVALID_IAM_IDENTITY_ALIAS"
  | "VERIFIED_ALIAS_WITHOUT_EVIDENCE"
  | "INVALID_IAM_IDENTITY_CLAIMS"
  | "INVALID_IAM_IDENTITY_CLAIM"
  | "INVALID_IAM_IDENTITY_CLAIM_STATE"
  | "VERIFIED_CLAIM_WITHOUT_EVIDENCE"
  | "CONFLICTED_CLAIM_WITHOUT_CONFLICT"
  | "UNKNOWN_CLAIM_WITHOUT_UNKNOWN"
  | "INVALID_CLAIM_EXPIRATION"
  | "INVALID_IAM_CREDENTIAL_REFERENCES"
  | "INVALID_IAM_CREDENTIAL_REFERENCE"
  | "INVALID_IAM_CREDENTIAL_REFERENCE_KIND"
  | "CREDENTIAL_MATERIAL_IN_REFERENCE"
  | "INVALID_CREDENTIAL_EXPIRATION"
  | "INVALID_IAM_IDENTITY_ATTRIBUTION"
  | "IDENTITY_SUBJECT_ID_COLLISION"
  | "UNKNOWN_IDENTITY_KIND_WITHOUT_UNKNOWN"
  | "PROVIDER_VERIFIED_WITHOUT_VERIFIED_IDENTIFIER"
  | "EVIDENCE_VERIFIED_WITHOUT_EVIDENCE"
  | "CONFLICTED_IDENTITY_WITHOUT_CONFLICT"
  | "UNKNOWN_VERIFICATION_WITHOUT_UNKNOWN"
  | "ACTIVE_IDENTITY_WITHOUT_EFFECTIVE_TIME"
  | "SUSPENDED_IDENTITY_WITHOUT_HISTORY"
  | "NONSUSPENDED_IDENTITY_WITH_SUSPENSION"
  | "REVOKED_IDENTITY_WITHOUT_HISTORY"
  | "NONREVOKED_IDENTITY_WITH_REVOCATION"
  | "EXPIRED_IDENTITY_WITHOUT_EXPIRATION"
  | "IDENTITY_NOT_ACTIVATABLE"
  | "IDENTITY_NOT_SUSPENDABLE"
  | "IDENTITY_NOT_REVOCABLE"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_IDENTITY_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "IDENTITY_EFFECTIVE_BEFORE_CREATION"
  | "INVALID_IDENTITY_EXPIRATION"
  | "IDENTITY_SUSPENDED_BEFORE_EFFECTIVE"
  | "IDENTITY_REVOKED_BEFORE_EFFECTIVE"
  | "INVALID_IAM_IDENTITY_CLAIM_VALUE"
  | "INVALID_IAM_IDENTITY_TIMESTAMP"
  | "INVALID_IAM_IDENTITY_VALUE"
  | "DUPLICATE_IAM_IDENTITY_VALUE"
  | "OVERLAPPING_IAM_IDENTITY_VALUES";


export interface IAMIdentityErrorOptions {
  readonly code:
    IAMIdentityErrorCode;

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
 * Canonical identity structural failure.
 */
export class IAMIdentityError
  extends Error {

  readonly code:
    IAMIdentityErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      IAMIdentityErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "IAMIdentityError";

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
 * Construct a bounded identity error.
 */
function identityError(
  code:
    IAMIdentityErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): IAMIdentityError {
  return new IAMIdentityError({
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
 * Validate bounded claim value.
 */
function validateClaimValue(
  value:
    unknown,

  path:
    string,
): asserts value is IAMIdentityClaimValue {
  if (
    typeof value !== "string"
    && typeof value !== "number"
    && typeof value !== "boolean"
  ) {
    throw identityError(
      "INVALID_IAM_IDENTITY_CLAIM_VALUE",
      `${path} must be a string, finite number, or boolean.`,
      path,
    );
  }

  if (
    typeof value === "number"
    && !Number.isFinite(
      value,
    )
  ) {
    throw identityError(
      "INVALID_IAM_IDENTITY_CLAIM_VALUE",
      `${path} must be finite.`,
      path,
    );
  }

  if (
    typeof value === "string"
    && value.trim().length === 0
  ) {
    throw identityError(
      "INVALID_IAM_IDENTITY_CLAIM_VALUE",
      `${path} cannot be empty.`,
      path,
    );
  }
}


/**
 * Validate a structural identifier.
 */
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
    throw identityError(
      "INVALID_IAM_IDENTITY_VALUE",
      `${path} contains unsupported characters.`,
      path,
    );
  }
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
    throw identityError(
      "INVALID_IAM_IDENTITY_VALUE",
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
    throw identityError(
      "INVALID_IAM_IDENTITY_VALUE",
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
    throw identityError(
      "INVALID_IAM_IDENTITY_TIMESTAMP",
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
    throw identityError(
      "DUPLICATE_IAM_IDENTITY_VALUE",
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
    throw identityError(
      "OVERLAPPING_IAM_IDENTITY_VALUES",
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
 * Return immutable de-duplicated strings.
 */
function uniqueStrings(
  values:
    readonly string[],
): readonly string[] {
  return Object.freeze([
    ...new Set(
      values,
    ),
  ]);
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
 * Freeze ordinary identity-owned values.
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
