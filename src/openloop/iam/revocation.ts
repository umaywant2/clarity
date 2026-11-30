/**
 * NIMMS / OpenLoop IAM
 * Canonical revocation record and resolver.
 *
 * An IAMRevocation records the explicit withdrawal of an identity,
 * authority, or delegation.
 *
 * It describes:
 *
 *   - what IAM object was revoked;
 *   - why it was revoked;
 *   - who or what issued the revocation;
 *   - when the revocation becomes effective;
 *   - whether it expires or was superseded;
 *   - evidence, unknowns, and conflicts;
 *   - attribution and lineage.
 *
 * It does NOT:
 *
 *   - delete the revoked object;
 *   - rewrite identity, authority, or delegation history;
 *   - infer revocation from inactivity;
 *   - infer revocation from expiration;
 *   - establish identity;
 *   - grant or deny authority by itself;
 *   - evaluate OpenRisk;
 *   - execute an operation;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   revoked              != deleted
 *   inactive             != revoked
 *   expired              != revoked
 *   revocation declared  != revocation effective
 *   revocation effective != revocation permanent
 *   clear lookup         != universally valid
 *   no matching record   != proof of non-revocation
 *   superseded record    != erased record
 */

import type {
  IAMAuthorityId,
} from "./authority";

import type {
  IAMDelegationId,
} from "./delegation";

import type {
  IAMIdentityId,
} from "./identity";


/**
 * Structural discriminator.
 */
export const IAM_REVOCATION_TYPE =
  "openloop-iam-revocation" as const;


/**
 * Stable revocation identity.
 */
export type IAMRevocationId =
  string;


/**
 * Revocation lifecycle.
 *
 * `declared`
 *     The revocation exists but is not yet effective.
 *
 * `active`
 *     The revocation is effective.
 *
 * `expired`
 *     A temporary revocation has passed its expiration boundary.
 *
 * `superseded`
 *     A later revocation record replaced this representation.
 *
 * `withdrawn`
 *     The revocation was explicitly withdrawn.
 *
 * `historical`
 *     The record remains available as attributable history.
 */
export const IAM_REVOCATION_STATUSES =
  Object.freeze([
    "declared",
    "active",
    "expired",
    "superseded",
    "withdrawn",
    "historical",
  ] as const);


export type IAMRevocationStatus =
  typeof IAM_REVOCATION_STATUSES[number];


/**
 * Revocable IAM object kinds.
 */
export const IAM_REVOCATION_TARGET_KINDS =
  Object.freeze([
    "identity",
    "authority",
    "delegation",
  ] as const);


export type IAMRevocationTargetKind =
  typeof IAM_REVOCATION_TARGET_KINDS[number];


/**
 * Revocation source.
 *
 * Source describes how the revocation entered IAM. It does not by itself
 * prove that the issuer had authority to revoke the target.
 */
export const IAM_REVOCATION_SOURCES =
  Object.freeze([
    "manual",
    "policy",
    "provider",
    "security-event",
    "credential-event",
    "administrative",
    "contract",
    "system",
    "external",
    "unknown",
  ] as const);


export type IAMRevocationSource =
  typeof IAM_REVOCATION_SOURCES[number];


/**
 * Revocation severity.
 *
 * Severity supports policy and review without changing the binary fact
 * that an effective matching revocation blocks the target.
 */
export const IAM_REVOCATION_SEVERITIES =
  Object.freeze([
    "routine",
    "elevated",
    "critical",
    "unknown",
  ] as const);


export type IAMRevocationSeverity =
  typeof IAM_REVOCATION_SEVERITIES[number];


/**
 * One typed revocation target.
 *
 * Related identifiers preserve enough lineage for a resolver to ensure
 * that an authority or delegation belongs to the identity chain under
 * evaluation.
 */
export type IAMRevocationTarget =
  | {
      readonly kind:
        "identity";

      readonly identityId:
        IAMIdentityId;
    }
  | {
      readonly kind:
        "authority";

      readonly identityId:
        IAMIdentityId;

      readonly authorityId:
        IAMAuthorityId;
    }
  | {
      readonly kind:
        "delegation";

      readonly identityId:
        IAMIdentityId;

      readonly authorityId:
        IAMAuthorityId;

      readonly delegationId:
        IAMDelegationId;
    };


/**
 * Input accepted for one revocation target.
 */
export type CreateIAMRevocationTargetInput =
  IAMRevocationTarget;


/**
 * Issuer attribution.
 *
 * Identifying the issuer does not independently establish issuer
 * authority.
 */
export interface IAMRevocationIssuer {
  readonly identityId?:
    IAMIdentityId;

  readonly providerId?:
    string;

  readonly reference?:
    string;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Input accepted for the issuer.
 */
export interface CreateIAMRevocationIssuerInput {
  readonly identityId?:
    IAMIdentityId;

  readonly providerId?:
    string;

  readonly reference?:
    string;

  readonly evidenceIds?:
    readonly string[];
}


/**
 * Revocation attribution.
 */
export interface IAMRevocationAttribution {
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
 * Canonical immutable revocation record.
 */
export interface IAMRevocation {
  readonly id:
    IAMRevocationId;

  readonly type:
    typeof IAM_REVOCATION_TYPE;

  readonly status:
    IAMRevocationStatus;

  readonly source:
    IAMRevocationSource;

  readonly severity:
    IAMRevocationSeverity;

  readonly target:
    IAMRevocationTarget;

  readonly issuer:
    IAMRevocationIssuer;

  readonly reason:
    string;

  /**
   * The revocation becomes effective at this time.
   */
  readonly effectiveAt:
    string;

  /**
   * Optional expiration for a temporary revocation.
   *
   * Expiration does not erase the revocation event.
   */
  readonly expiresAt?:
    string;

  /**
   * Optional withdrawal history.
   *
   * Withdrawal ends the revocation's effectiveness without deleting the
   * record.
   */
  readonly withdrawnAt?:
    string;

  readonly withdrawalReason?:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly labels:
    readonly string[];

  readonly attribution:
    IAMRevocationAttribution;

  readonly createdAt:
    string;

  readonly supersedes:
    readonly IAMRevocationId[];

  readonly supersededBy:
    readonly IAMRevocationId[];
}


/**
 * Input accepted by createIAMRevocation().
 */
export interface CreateIAMRevocationInput {
  readonly id:
    IAMRevocationId;

  readonly status?:
    IAMRevocationStatus;

  readonly source:
    IAMRevocationSource;

  readonly severity?:
    IAMRevocationSeverity;

  readonly target:
    CreateIAMRevocationTargetInput;

  readonly issuer:
    CreateIAMRevocationIssuerInput;

  readonly reason:
    string;

  readonly effectiveAt:
    string;

  readonly expiresAt?:
    string;

  readonly withdrawnAt?:
    string;

  readonly withdrawalReason?:
    string;

  readonly evidenceIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly labels?:
    readonly string[];

  readonly attribution:
    IAMRevocationAttribution;

  readonly createdAt:
    string;

  readonly supersedes?:
    readonly IAMRevocationId[];

  readonly supersededBy?:
    readonly IAMRevocationId[];
}


/**
 * Request to resolve revocation state.
 *
 * This shape is intentionally compatible with the IAM service's
 * IAMRevocationResolveRequest without importing service.ts.
 */
export interface IAMRevocationMatchRequest {
  readonly identityId:
    IAMIdentityId;

  readonly authorityId:
    IAMAuthorityId;

  readonly delegationId?:
    IAMDelegationId;

  readonly at:
    string;

  readonly contextId?:
    string;

  readonly operationId?:
    string;
}


/**
 * Canonical resolution result.
 *
 * `clear`
 *     The supplied complete record set contains no effective matching
 *     revocation.
 *
 * `revoked`
 *     At least one effective matching revocation exists.
 *
 * `unknown`
 *     The supplied set is incomplete, conflicted, or otherwise cannot
 *     safely establish revocation state.
 */
export type IAMRevocationMatchResult =
  | {
      readonly status:
        "clear";

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    }
  | {
      readonly status:
        "revoked";

      readonly revocationId:
        IAMRevocationId;

      readonly reason:
        string;

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    }
  | {
      readonly status:
        "unknown";

      readonly reason:
        string;

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    };


/**
 * Input used by resolveIAMRevocation().
 *
 * `complete` is explicit because absence of a match only means `clear`
 * when the caller affirms that the relevant revocation set is complete.
 */
export interface ResolveIAMRevocationInput {
  readonly records:
    readonly IAMRevocation[];

  readonly request:
    IAMRevocationMatchRequest;

  readonly complete:
    boolean;

  readonly evidenceIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];
}


/**
 * Create one canonical immutable revocation record.
 */
export function createIAMRevocation(
  input:
    CreateIAMRevocationInput,
): IAMRevocation {
  validateCreateInput(
    input,
  );

  const revocation:
    IAMRevocation = {
      id:
        input.id,

      type:
        IAM_REVOCATION_TYPE,

      status:
        input.status
        ?? "declared",

      source:
        input.source,

      severity:
        input.severity
        ?? "routine",

      target:
        freezeTarget(
          input.target,
        ),

      issuer:
        Object.freeze({
          ...(input.issuer.identityId
            !== undefined
            ? {
                identityId:
                  input.issuer
                    .identityId,
              }
            : {}),

          ...(input.issuer.providerId
            !== undefined
            ? {
                providerId:
                  input.issuer
                    .providerId,
              }
            : {}),

          ...(input.issuer.reference
            !== undefined
            ? {
                reference:
                  input.issuer
                    .reference,
              }
            : {}),

          evidenceIds:
            frozenStrings(
              input.issuer.evidenceIds
              ?? [],
            ),
        }),

      reason:
        input.reason,

      effectiveAt:
        input.effectiveAt,

      ...(input.expiresAt
        !== undefined
        ? {
            expiresAt:
              input.expiresAt,
          }
        : {}),

      ...(input.withdrawnAt
        !== undefined
        ? {
            withdrawnAt:
              input.withdrawnAt,
          }
        : {}),

      ...(input.withdrawalReason
        !== undefined
        ? {
            withdrawalReason:
              input.withdrawalReason,
          }
        : {}),

      evidenceIds:
        uniqueStrings([
          ...(input.evidenceIds
            ?? []),

          ...(input.issuer.evidenceIds
            ?? []),
        ]),

      unknowns:
        frozenStrings(
          input.unknowns
          ?? [],
        ),

      conflicts:
        frozenStrings(
          input.conflicts
          ?? [],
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

      createdAt:
        input.createdAt,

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

  assertIAMRevocation(
    revocation,
  );

  return deepFreeze(
    revocation,
  );
}


/**
 * Validate a revocation crossing provider, repository, transport,
 * composition, or test boundaries.
 */
export function assertIAMRevocation(
  value:
    unknown,
): asserts value is IAMRevocation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw revocationError(
      "INVALID_IAM_REVOCATION",
      "IAM revocation must be an ordinary object.",
    );
  }

  if (
    value.type
    !== IAM_REVOCATION_TYPE
  ) {
    throw revocationError(
      "INVALID_IAM_REVOCATION_TYPE",
      "IAM revocation has an invalid type discriminator.",
      "revocation.type",
    );
  }

  validateRequiredString(
    value.id,
    "revocation.id",
  );

  if (
    !isIAMRevocationStatus(
      value.status,
    )
  ) {
    throw revocationError(
      "INVALID_IAM_REVOCATION_STATUS",
      "IAM revocation has an unsupported lifecycle status.",
      "revocation.status",
    );
  }

  if (
    !isIAMRevocationSource(
      value.source,
    )
  ) {
    throw revocationError(
      "INVALID_IAM_REVOCATION_SOURCE",
      "IAM revocation has an unsupported source.",
      "revocation.source",
    );
  }

  if (
    !isIAMRevocationSeverity(
      value.severity,
    )
  ) {
    throw revocationError(
      "INVALID_IAM_REVOCATION_SEVERITY",
      "IAM revocation has an unsupported severity.",
      "revocation.severity",
    );
  }

  validateTarget(
    value.target,
  );

  validateIssuer(
    value.issuer,
  );

  validateRequiredString(
    value.reason,
    "revocation.reason",
  );

  validateTimestamp(
    value.effectiveAt,
    "revocation.effectiveAt",
  );

  if (
    value.expiresAt
    !== undefined
  ) {
    validateTimestamp(
      value.expiresAt,
      "revocation.expiresAt",
    );
  }

  if (
    value.withdrawnAt
    !== undefined
  ) {
    validateTimestamp(
      value.withdrawnAt,
      "revocation.withdrawnAt",
    );
  }

  if (
    value.withdrawalReason
    !== undefined
  ) {
    validateRequiredString(
      value.withdrawalReason,
      "revocation.withdrawalReason",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "revocation.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "revocation.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "revocation.conflicts",
  );

  validateStringCollection(
    value.labels,
    "revocation.labels",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.createdAt,
    "revocation.createdAt",
  );

  validateStringCollection(
    value.supersedes,
    "revocation.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "revocation.supersededBy",
  );

  validateRevocationSemantics(
    value as unknown as
      IAMRevocation,
  );
}


/**
 * Non-throwing revocation guard.
 */
export function isIAMRevocation(
  value:
    unknown,
): value is IAMRevocation {
  try {
    assertIAMRevocation(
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
export function isIAMRevocationStatus(
  value:
    unknown,
): value is IAMRevocationStatus {
  return includesString(
    IAM_REVOCATION_STATUSES,
    value,
  );
}


export function isIAMRevocationTargetKind(
  value:
    unknown,
): value is IAMRevocationTargetKind {
  return includesString(
    IAM_REVOCATION_TARGET_KINDS,
    value,
  );
}


export function isIAMRevocationSource(
  value:
    unknown,
): value is IAMRevocationSource {
  return includesString(
    IAM_REVOCATION_SOURCES,
    value,
  );
}


export function isIAMRevocationSeverity(
  value:
    unknown,
): value is IAMRevocationSeverity {
  return includesString(
    IAM_REVOCATION_SEVERITIES,
    value,
  );
}


/**
 * Return whether a revocation is effective at one timestamp.
 *
 * Superseded, withdrawn, expired, declared, and historical records do
 * not independently block a target.
 */
export function isIAMRevocationEffective(
  revocation:
    IAMRevocation,

  at:
    string,
): boolean {
  assertIAMRevocation(
    revocation,
  );

  validateTimestamp(
    at,
    "revocation evaluation time",
  );

  if (
    revocation.status !== "active"
  ) {
    return false;
  }

  const time =
    Date.parse(
      at,
    );

  return (
    time >= Date.parse(
      revocation.effectiveAt,
    )
    && (
      revocation.expiresAt
      === undefined
      || time < Date.parse(
        revocation.expiresAt,
      )
    )
    && (
      revocation.withdrawnAt
      === undefined
      || time < Date.parse(
        revocation.withdrawnAt,
      )
    )
  );
}


/**
 * Return whether one revocation targets the IAM chain in a request.
 *
 * An identity revocation affects the entire chain.
 * An authority revocation affects that authority and its delegation.
 * A delegation revocation affects only the matching delegation.
 */
export function matchesIAMRevocationTarget(
  revocation:
    IAMRevocation,

  request:
    IAMRevocationMatchRequest,
): boolean {
  assertIAMRevocation(
    revocation,
  );

  validateMatchRequest(
    request,
  );

  const target =
    revocation.target;

  if (
    target.identityId
    !== request.identityId
  ) {
    return false;
  }

  switch (
    target.kind
  ) {
    case "identity":
      return true;

    case "authority":
      return target.authorityId
        === request.authorityId;

    case "delegation":
      return (
        target.authorityId
        === request.authorityId
        && request.delegationId
        !== undefined
        && target.delegationId
        === request.delegationId
      );
  }
}


/**
 * Resolve revocation state from an explicitly bounded record set.
 *
 * Active matching revocations dominate clear results.
 * Unresolved matching records produce unknown unless another effective
 * matching record already proves revocation.
 */
export function resolveIAMRevocation(
  input:
    ResolveIAMRevocationInput,
): IAMRevocationMatchResult {
  validateResolveInput(
    input,
  );

  const matching =
    input.records.filter(
      record =>
        matchesIAMRevocationTarget(
          record,
          input.request,
        ),
    );

  const evidenceIds =
    uniqueStrings([
      ...(input.evidenceIds
        ?? []),

      ...matching.flatMap(
        record =>
          record.evidenceIds,
      ),
    ]);

  const unknowns =
    uniqueStrings([
      ...(input.unknowns
        ?? []),

      ...matching.flatMap(
        record =>
          record.unknowns,
      ),
    ]);

  const conflicts =
    uniqueStrings([
      ...(input.conflicts
        ?? []),

      ...matching.flatMap(
        record =>
          record.conflicts,
      ),
    ]);

  const effective =
    matching
      .filter(
        record =>
          isIAMRevocationEffective(
            record,
            input.request.at,
          ),
      )
      .sort(
        compareRevocationPriority,
      );

  if (
    effective.length > 0
  ) {
    const selected =
      effective[0];

    return Object.freeze({
      status:
        "revoked",

      revocationId:
        selected.id,

      reason:
        selected.reason,

      evidenceIds,

      unknowns,

      conflicts,
    });
  }

  if (
    !input.complete
  ) {
    return Object.freeze({
      status:
        "unknown",

      reason:
        "revocation-record-set-incomplete",

      evidenceIds,

      unknowns:
        uniqueStrings([
          ...unknowns,
          "Revocation record set is incomplete.",
        ]),

      conflicts,
    });
  }

  if (
    unknowns.length > 0
    || conflicts.length > 0
  ) {
    return Object.freeze({
      status:
        "unknown",

      reason:
        "revocation-state-unresolved",

      evidenceIds,

      unknowns,

      conflicts,
    });
  }

  return Object.freeze({
    status:
      "clear",

    evidenceIds,

    unknowns:
      Object.freeze([]),

    conflicts:
      Object.freeze([]),
  });
}


/**
 * Create an IAM-service-compatible revocation provider over a supplied
 * record source.
 *
 * The source returns both records and an explicit completeness claim.
 */
export interface IAMRevocationRecordSource {
  findRevocations(
    request:
      IAMRevocationMatchRequest,
  ):
    | {
        readonly records:
          readonly IAMRevocation[];

        readonly complete:
          boolean;

        readonly evidenceIds?:
          readonly string[];

        readonly unknowns?:
          readonly string[];

        readonly conflicts?:
          readonly string[];
      }
    | Promise<{
        readonly records:
          readonly IAMRevocation[];

        readonly complete:
          boolean;

        readonly evidenceIds?:
          readonly string[];

        readonly unknowns?:
          readonly string[];

        readonly conflicts?:
          readonly string[];
      }>;
}


/**
 * Provider shape compatible with IAMService's revocation boundary.
 */
export interface CanonicalIAMRevocationProvider {
  resolveRevocation(
    request:
      IAMRevocationMatchRequest,
  ): Promise<
    IAMRevocationMatchResult
  >;
}


/**
 * Create a canonical provider backed by an explicit record source.
 */
export function createIAMRevocationProvider(
  source:
    IAMRevocationRecordSource,
): CanonicalIAMRevocationProvider {
  if (
    !isOrdinaryRecord(
      source,
    )
    || typeof source.findRevocations
    !== "function"
  ) {
    throw revocationError(
      "INVALID_IAM_REVOCATION_SOURCE_PROVIDER",
      "IAM revocation provider requires a record source.",
    );
  }

  return Object.freeze({
    async resolveRevocation(
      request:
        IAMRevocationMatchRequest,
    ) {
      validateMatchRequest(
        request,
      );

      const result =
        await source.findRevocations(
          request,
        );

      if (
        !isOrdinaryRecord(
          result,
        )
        || !Array.isArray(
          result.records,
        )
        || typeof result.complete
        !== "boolean"
      ) {
        throw revocationError(
          "INVALID_IAM_REVOCATION_SOURCE_RESULT",
          "IAM revocation record source returned an invalid result.",
        );
      }

      return resolveIAMRevocation({
        records:
          result.records,

        request,

        complete:
          result.complete,

        evidenceIds:
          result.evidenceIds
          ?? [],

        unknowns:
          result.unknowns
          ?? [],

        conflicts:
          result.conflicts
          ?? [],
      });
    },
  });
}


/**
 * Validate factory input.
 */
function validateCreateInput(
  input:
    CreateIAMRevocationInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw revocationError(
      "INVALID_IAM_REVOCATION_INPUT",
      "IAM revocation input must be an ordinary object.",
    );
  }

  const normalized:
    IAMRevocation = {
      id:
        input.id,

      type:
        IAM_REVOCATION_TYPE,

      status:
        input.status
        ?? "declared",

      source:
        input.source,

      severity:
        input.severity
        ?? "routine",

      target:
        input.target,

      issuer: {
        ...(input.issuer.identityId
          !== undefined
          ? {
              identityId:
                input.issuer
                  .identityId,
            }
          : {}),

        ...(input.issuer.providerId
          !== undefined
          ? {
              providerId:
                input.issuer
                  .providerId,
            }
          : {}),

        ...(input.issuer.reference
          !== undefined
          ? {
              reference:
                input.issuer
                  .reference,
            }
          : {}),

        evidenceIds:
          input.issuer.evidenceIds
          ?? [],
      },

      reason:
        input.reason,

      effectiveAt:
        input.effectiveAt,

      ...(input.expiresAt
        !== undefined
        ? {
            expiresAt:
              input.expiresAt,
          }
        : {}),

      ...(input.withdrawnAt
        !== undefined
        ? {
            withdrawnAt:
              input.withdrawnAt,
          }
        : {}),

      ...(input.withdrawalReason
        !== undefined
        ? {
            withdrawalReason:
              input.withdrawalReason,
          }
        : {}),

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

      supersedes:
        input.supersedes
        ?? [],

      supersededBy:
        input.supersededBy
        ?? [],
    };

  assertIAMRevocation(
    normalized,
  );
}


/**
 * Validate a typed target.
 */
function validateTarget(
  value:
    unknown,
): asserts value is IAMRevocationTarget {
  if (
    !isOrdinaryRecord(
      value,
    )
    || !isIAMRevocationTargetKind(
      value.kind,
    )
  ) {
    throw revocationError(
      "INVALID_IAM_REVOCATION_TARGET",
      "IAM revocation target is invalid.",
      "revocation.target",
    );
  }

  validateRequiredString(
    value.identityId,
    "revocation.target.identityId",
  );

  if (
    value.kind === "identity"
  ) {
    if (
      value.authorityId
      !== undefined
      || value.delegationId
      !== undefined
    ) {
      throw revocationError(
        "IDENTITY_TARGET_WITH_DESCENDANT",
        "Identity revocation target cannot declare authority or delegation identifiers.",
        "revocation.target",
      );
    }

    return;
  }

  validateRequiredString(
    value.authorityId,
    "revocation.target.authorityId",
  );

  if (
    value.kind === "authority"
  ) {
    if (
      value.delegationId
      !== undefined
    ) {
      throw revocationError(
        "AUTHORITY_TARGET_WITH_DELEGATION",
        "Authority revocation target cannot declare a delegation identifier.",
        "revocation.target",
      );
    }

    return;
  }

  validateRequiredString(
    value.delegationId,
    "revocation.target.delegationId",
  );
}


/**
 * Validate issuer metadata.
 */
function validateIssuer(
  value:
    unknown,
): asserts value is IAMRevocationIssuer {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw revocationError(
      "INVALID_IAM_REVOCATION_ISSUER",
      "IAM revocation issuer must be an ordinary object.",
      "revocation.issuer",
    );
  }

  if (
    value.identityId
    !== undefined
  ) {
    validateRequiredString(
      value.identityId,
      "revocation.issuer.identityId",
    );
  }

  if (
    value.providerId
    !== undefined
  ) {
    validateStructuralName(
      value.providerId,
      "revocation.issuer.providerId",
    );
  }

  if (
    value.reference
    !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "revocation.issuer.reference",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "revocation.issuer.evidenceIds",
  );

  if (
    value.identityId
    === undefined
    && value.providerId
    === undefined
    && value.reference
    === undefined
  ) {
    throw revocationError(
      "REVOCATION_WITHOUT_ISSUER",
      "IAM revocation requires attributable issuer metadata.",
      "revocation.issuer",
    );
  }
}


/**
 * Validate attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is IAMRevocationAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw revocationError(
      "INVALID_IAM_REVOCATION_ATTRIBUTION",
      "IAM revocation attribution must be an ordinary object.",
      "revocation.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "revocation.attribution.observerContextId",
  );

  if (
    value.operationId
    !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "revocation.attribution.operationId",
    );
  }

  if (
    value.contextId
    !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "revocation.attribution.contextId",
    );
  }

  if (
    value.providerId
    !== undefined
  ) {
    validateStructuralName(
      value.providerId,
      "revocation.attribution.providerId",
    );
  }
}


/**
 * Validate local revocation semantics.
 */
function validateRevocationSemantics(
  revocation:
    IAMRevocation,
): void {
  if (
    revocation.source === "unknown"
    && revocation.unknowns.length
    === 0
  ) {
    throw revocationError(
      "UNKNOWN_REVOCATION_SOURCE_WITHOUT_UNKNOWN",
      "Unknown revocation source requires an explicit unknown.",
      "revocation.unknowns",
    );
  }

  if (
    revocation.severity === "unknown"
    && revocation.unknowns.length
    === 0
  ) {
    throw revocationError(
      "UNKNOWN_REVOCATION_SEVERITY_WITHOUT_UNKNOWN",
      "Unknown revocation severity requires an explicit unknown.",
      "revocation.unknowns",
    );
  }

  if (
    revocation.status === "active"
    && revocation.evidenceIds.length
    === 0
  ) {
    throw revocationError(
      "ACTIVE_REVOCATION_WITHOUT_EVIDENCE",
      "Active revocation requires attributable evidence.",
      "revocation.evidenceIds",
    );
  }

  if (
    revocation.status === "expired"
    && revocation.expiresAt
    === undefined
  ) {
    throw revocationError(
      "EXPIRED_REVOCATION_WITHOUT_EXPIRATION",
      "Expired revocation requires an expiration timestamp.",
      "revocation.expiresAt",
    );
  }

  if (
    revocation.status === "withdrawn"
    && (
      revocation.withdrawnAt
      === undefined
      || revocation.withdrawalReason
      === undefined
    )
  ) {
    throw revocationError(
      "WITHDRAWN_REVOCATION_WITHOUT_HISTORY",
      "Withdrawn revocation requires a withdrawal time and reason.",
      "revocation",
    );
  }

  if (
    revocation.status !== "withdrawn"
    && (
      revocation.withdrawnAt
      !== undefined
      || revocation.withdrawalReason
      !== undefined
    )
  ) {
    throw revocationError(
      "NONWITHDRAWN_REVOCATION_WITH_WITHDRAWAL",
      "Only a withdrawn revocation may carry withdrawal structure.",
      "revocation",
    );
  }

  if (
    Date.parse(
      revocation.effectiveAt,
    ) < Date.parse(
      revocation.createdAt,
    )
  ) {
    throw revocationError(
      "REVOCATION_EFFECTIVE_BEFORE_CREATION",
      "Revocation cannot become effective before creation.",
      "revocation.effectiveAt",
    );
  }

  if (
    revocation.expiresAt
    !== undefined
    && Date.parse(
      revocation.expiresAt,
    ) <= Date.parse(
      revocation.effectiveAt,
    )
  ) {
    throw revocationError(
      "INVALID_REVOCATION_EXPIRATION",
      "Revocation expiration must follow its effective time.",
      "revocation.expiresAt",
    );
  }

  if (
    revocation.withdrawnAt
    !== undefined
    && Date.parse(
      revocation.withdrawnAt,
    ) <= Date.parse(
      revocation.effectiveAt,
    )
  ) {
    throw revocationError(
      "INVALID_REVOCATION_WITHDRAWAL",
      "Revocation withdrawal must follow its effective time.",
      "revocation.withdrawnAt",
    );
  }

  if (
    revocation.supersedes.includes(
      revocation.id,
    )
    || revocation.supersededBy
      .includes(
        revocation.id,
      )
  ) {
    throw revocationError(
      "SELF_SUPERSESSION",
      "IAM revocation cannot supersede itself.",
      "revocation",
    );
  }

  assertNoOverlap(
    revocation.supersedes,
    revocation.supersededBy,
    "IAM revocation cannot both supersede and be superseded by the same record.",
    "revocation",
  );

  if (
    revocation.status === "superseded"
    && revocation.supersededBy.length
    === 0
  ) {
    throw revocationError(
      "SUPERSEDED_REVOCATION_WITHOUT_SUCCESSOR",
      "Superseded revocation must identify a successor.",
      "revocation.supersededBy",
    );
  }

  if (
    revocation.status !== "superseded"
    && revocation.supersededBy.length
    > 0
  ) {
    throw revocationError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only a superseded revocation may identify a successor.",
      "revocation.status",
    );
  }
}


/**
 * Validate a resolution request.
 */
function validateMatchRequest(
  request:
    IAMRevocationMatchRequest,
): void {
  if (
    !isOrdinaryRecord(
      request,
    )
  ) {
    throw revocationError(
      "INVALID_IAM_REVOCATION_REQUEST",
      "IAM revocation request must be an ordinary object.",
    );
  }

  validateRequiredString(
    request.identityId,
    "revocationRequest.identityId",
  );

  validateRequiredString(
    request.authorityId,
    "revocationRequest.authorityId",
  );

  if (
    request.delegationId
    !== undefined
  ) {
    validateRequiredString(
      request.delegationId,
      "revocationRequest.delegationId",
    );
  }

  validateTimestamp(
    request.at,
    "revocationRequest.at",
  );

  if (
    request.contextId
    !== undefined
  ) {
    validateRequiredString(
      request.contextId,
      "revocationRequest.contextId",
    );
  }

  if (
    request.operationId
    !== undefined
  ) {
    validateRequiredString(
      request.operationId,
      "revocationRequest.operationId",
    );
  }
}


/**
 * Validate resolution input.
 */
function validateResolveInput(
  input:
    ResolveIAMRevocationInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
    || !Array.isArray(
      input.records,
    )
    || typeof input.complete
    !== "boolean"
  ) {
    throw revocationError(
      "INVALID_IAM_REVOCATION_RESOLUTION_INPUT",
      "IAM revocation resolution input is invalid.",
    );
  }

  validateMatchRequest(
    input.request,
  );

  const recordIds:
    string[] = [];

  for (
    const record
    of input.records
  ) {
    assertIAMRevocation(
      record,
    );

    recordIds.push(
      record.id,
    );
  }

  assertUniqueStrings(
    recordIds,
    "revocationResolution.records",
  );

  validateStringCollection(
    input.evidenceIds
    ?? [],
    "revocationResolution.evidenceIds",
  );

  validateStringCollection(
    input.unknowns
    ?? [],
    "revocationResolution.unknowns",
  );

  validateStringCollection(
    input.conflicts
    ?? [],
    "revocationResolution.conflicts",
  );
}


/**
 * Prefer the most specific, severe, and recent matching revocation.
 */
function compareRevocationPriority(
  first:
    IAMRevocation,

  second:
    IAMRevocation,
): number {
  const specificity = {
    identity:
      1,

    authority:
      2,

    delegation:
      3,
  } as const;

  const severity = {
    unknown:
      0,

    routine:
      1,

    elevated:
      2,

    critical:
      3,
  } as const;

  return (
    specificity[second.target.kind]
    - specificity[first.target.kind]
    || severity[second.severity]
    - severity[first.severity]
    || Date.parse(
      second.effectiveAt,
    )
    - Date.parse(
      first.effectiveAt,
    )
    || first.id.localeCompare(
      second.id,
    )
  );
}


/**
 * Freeze a typed target.
 */
function freezeTarget(
  target:
    IAMRevocationTarget,
): IAMRevocationTarget {
  switch (
    target.kind
  ) {
    case "identity":
      return Object.freeze({
        kind:
          "identity",

        identityId:
          target.identityId,
      });

    case "authority":
      return Object.freeze({
        kind:
          "authority",

        identityId:
          target.identityId,

        authorityId:
          target.authorityId,
      });

    case "delegation":
      return Object.freeze({
        kind:
          "delegation",

        identityId:
          target.identityId,

        authorityId:
          target.authorityId,

        delegationId:
          target.delegationId,
      });
  }
}


/**
 * Freeze attribution.
 */
function freezeAttribution(
  value:
    IAMRevocationAttribution,
): IAMRevocationAttribution {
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
 * Revocation structural failure vocabulary.
 *
 * These failures represent malformed revocation structure.
 *
 * They do NOT mean:
 *
 *   - authority was denied for another reason;
 *   - OpenRisk denied execution;
 *   - an operation failed;
 *   - the target record was deleted;
 *   - the issuer was malicious.
 */
export type IAMRevocationErrorCode =
  | "INVALID_IAM_REVOCATION_INPUT"
  | "INVALID_IAM_REVOCATION"
  | "INVALID_IAM_REVOCATION_TYPE"
  | "INVALID_IAM_REVOCATION_STATUS"
  | "INVALID_IAM_REVOCATION_SOURCE"
  | "INVALID_IAM_REVOCATION_SEVERITY"
  | "INVALID_IAM_REVOCATION_TARGET"
  | "IDENTITY_TARGET_WITH_DESCENDANT"
  | "AUTHORITY_TARGET_WITH_DELEGATION"
  | "INVALID_IAM_REVOCATION_ISSUER"
  | "REVOCATION_WITHOUT_ISSUER"
  | "INVALID_IAM_REVOCATION_ATTRIBUTION"
  | "UNKNOWN_REVOCATION_SOURCE_WITHOUT_UNKNOWN"
  | "UNKNOWN_REVOCATION_SEVERITY_WITHOUT_UNKNOWN"
  | "ACTIVE_REVOCATION_WITHOUT_EVIDENCE"
  | "EXPIRED_REVOCATION_WITHOUT_EXPIRATION"
  | "WITHDRAWN_REVOCATION_WITHOUT_HISTORY"
  | "NONWITHDRAWN_REVOCATION_WITH_WITHDRAWAL"
  | "REVOCATION_EFFECTIVE_BEFORE_CREATION"
  | "INVALID_REVOCATION_EXPIRATION"
  | "INVALID_REVOCATION_WITHDRAWAL"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_REVOCATION_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "INVALID_IAM_REVOCATION_REQUEST"
  | "INVALID_IAM_REVOCATION_RESOLUTION_INPUT"
  | "INVALID_IAM_REVOCATION_SOURCE_PROVIDER"
  | "INVALID_IAM_REVOCATION_SOURCE_RESULT"
  | "INVALID_IAM_REVOCATION_TIMESTAMP"
  | "INVALID_IAM_REVOCATION_VALUE"
  | "DUPLICATE_IAM_REVOCATION_VALUE"
  | "OVERLAPPING_IAM_REVOCATION_VALUES";


export interface IAMRevocationErrorOptions {
  readonly code:
    IAMRevocationErrorCode;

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
 * Canonical revocation structural failure.
 */
export class IAMRevocationError
  extends Error {

  readonly code:
    IAMRevocationErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      IAMRevocationErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "IAMRevocationError";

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
 * Construct a bounded revocation error.
 */
function revocationError(
  code:
    IAMRevocationErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): IAMRevocationError {
  return new IAMRevocationError({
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
 * Validate structural identifier.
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
    throw revocationError(
      "INVALID_IAM_REVOCATION_VALUE",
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
    throw revocationError(
      "INVALID_IAM_REVOCATION_VALUE",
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
    throw revocationError(
      "INVALID_IAM_REVOCATION_VALUE",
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
    throw revocationError(
      "INVALID_IAM_REVOCATION_TIMESTAMP",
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
    throw revocationError(
      "DUPLICATE_IAM_REVOCATION_VALUE",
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
    throw revocationError(
      "OVERLAPPING_IAM_REVOCATION_VALUES",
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
 * Freeze ordinary revocation-owned values.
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
