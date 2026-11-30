/**
 * NIMMS / OpenLoop IAM
 * Canonical delegation record.
 *
 * An IAMDelegation records an explicit transfer of a bounded subset of
 * authority from one IAM identity to another.
 *
 * It describes:
 *
 *   - the source authority being delegated;
 *   - the delegating identity;
 *   - the receiving identity;
 *   - delegated actions;
 *   - delegated resources and scopes;
 *   - delegation depth;
 *   - lifecycle and temporal validity;
 *   - evidence, unknowns, and conflicts;
 *   - attribution and non-destructive supersession.
 *
 * It does NOT:
 *
 *   - create authority from nothing;
 *   - widen the source authority;
 *   - infer delegation from relationships;
 *   - infer delegation from roles;
 *   - authenticate either identity;
 *   - determine revocation outside this record;
 *   - evaluate OpenRisk;
 *   - execute an operation;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   authority delegable      != authority delegated
 *   delegation declared      != delegation active
 *   delegation active        != delegation valid
 *   delegated action         <= source action
 *   delegated scope          <= source scope
 *   delegated resource       <= source resource
 *   delegation depth         <= source maximum depth
 *   delegate identity        != delegator identity
 *   delegation valid         != operation safe
 *   delegation valid         != risk allowed
 *   superseded delegation    != erased delegation
 */

import type {
  IAMIdentity,
  IAMIdentityId,
} from "./identity";

import {
  assertIAMIdentity,
  isIAMIdentityActive,
} from "./identity";

import type {
  IAMAuthority,
  IAMAuthorityAction,
  IAMAuthorityId,
  IAMAuthorityResource,
} from "./authority";

import {
  assertIAMAuthority,
  isIAMAuthorityActive,
} from "./authority";


/**
 * Structural discriminator.
 */
export const IAM_DELEGATION_TYPE =
  "openloop-iam-delegation" as const;


/**
 * Stable delegation identity.
 */
export type IAMDelegationId =
  string;


/**
 * Delegation lifecycle.
 */
export const IAM_DELEGATION_STATUSES =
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


export type IAMDelegationStatus =
  typeof IAM_DELEGATION_STATUSES[number];


/**
 * Delegation source.
 *
 * Source describes how the delegation declaration entered IAM. It does
 * not independently establish validity.
 */
export const IAM_DELEGATION_SOURCES =
  Object.freeze([
    "direct",
    "policy",
    "workflow",
    "contract",
    "system",
    "manual",
    "external",
    "unknown",
  ] as const);


export type IAMDelegationSource =
  typeof IAM_DELEGATION_SOURCES[number];


/**
 * One delegated action.
 *
 * Scopes and resourceIds may narrow the corresponding source action.
 * They may never widen it.
 */
export interface IAMDelegatedAction {
  readonly name:
    string;

  readonly scopes:
    readonly string[];

  readonly resourceIds:
    readonly string[];

  readonly evidenceIds:
    readonly string[];
}


/**
 * Input accepted for one delegated action.
 */
export interface CreateIAMDelegatedActionInput {
  readonly name:
    string;

  readonly scopes?:
    readonly string[];

  readonly resourceIds?:
    readonly string[];

  readonly evidenceIds?:
    readonly string[];
}


/**
 * Delegation attribution.
 */
export interface IAMDelegationAttribution {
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
 * Canonical immutable delegation record.
 */
export interface IAMDelegation {
  readonly id:
    IAMDelegationId;

  readonly type:
    typeof IAM_DELEGATION_TYPE;

  readonly status:
    IAMDelegationStatus;

  readonly source:
    IAMDelegationSource;

  /**
   * Authority from which this delegation is derived.
   *
   * The authority record remains canonical. Delegation does not copy or
   * replace it.
   */
  readonly authorityId:
    IAMAuthorityId;

  /**
   * Identity currently holding the source authority and explicitly
   * making the delegation.
   */
  readonly delegatorIdentityId:
    IAMIdentityId;

  /**
   * Identity receiving the delegated subset.
   */
  readonly delegateIdentityId:
    IAMIdentityId;

  /**
   * Delegation depth represented by this record.
   *
   * A direct delegation from the source authority has depth 1.
   */
  readonly depth:
    number;

  /**
   * Optional parent delegation for chained delegation.
   *
   * Parent identifiers preserve lineage without embedding another
   * delegation object.
   */
  readonly parentDelegationId?:
    IAMDelegationId;

  /**
   * Explicit delegated actions.
   *
   * Every action must exist in the source authority.
   */
  readonly actions:
    readonly IAMDelegatedAction[];

  /**
   * General delegated scope.
   *
   * This must remain a subset of the source authority scope.
   */
  readonly scopes:
    readonly string[];

  /**
   * Resource identifiers copied by reference from source authority.
   *
   * This record never creates new resource definitions.
   */
  readonly resourceIds:
    readonly string[];

  /**
   * Whether this delegation may itself be delegated.
   *
   * Redelegation remains bounded by the source authority's
   * maximumDelegationDepth.
   */
  readonly redelegable:
    boolean;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly labels:
    readonly string[];

  readonly attribution:
    IAMDelegationAttribution;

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
    readonly IAMDelegationId[];

  readonly supersededBy:
    readonly IAMDelegationId[];
}


/**
 * Input accepted by createIAMDelegation().
 *
 * Source authority is supplied explicitly so the factory can prove that
 * the delegation does not widen it.
 */
export interface CreateIAMDelegationInput {
  readonly id:
    IAMDelegationId;

  readonly status?:
    IAMDelegationStatus;

  readonly source:
    IAMDelegationSource;

  readonly authority:
    IAMAuthority;

  readonly delegatorIdentityId:
    IAMIdentityId;

  readonly delegateIdentityId:
    IAMIdentityId;

  readonly depth?:
    number;

  readonly parentDelegationId?:
    IAMDelegationId;

  readonly actions:
    readonly CreateIAMDelegatedActionInput[];

  readonly scopes?:
    readonly string[];

  readonly resourceIds?:
    readonly string[];

  readonly redelegable?:
    boolean;

  readonly evidenceIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly labels?:
    readonly string[];

  readonly attribution:
    IAMDelegationAttribution;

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
    readonly IAMDelegationId[];

  readonly supersededBy?:
    readonly IAMDelegationId[];
}


/**
 * Request to validate one delegation against actual authority,
 * identities, and operation structure.
 */
export interface IAMDelegationMatchRequest {
  readonly authority:
    IAMAuthority;

  /**
   * Holder of the source authority.
   */
  readonly delegator:
    IAMIdentity;

  /**
   * Identity attempting to act through delegated authority.
   */
  readonly delegate:
    IAMIdentity;

  readonly action:
    string;

  readonly resource?:
    string;

  readonly scope:
    readonly string[];

  readonly at:
    string;
}


/**
 * Deterministic delegation result.
 */
export interface IAMDelegationMatchResult {
  readonly delegationId:
    IAMDelegationId;

  readonly status:
    "valid"
    | "invalid"
    | "unknown";

  readonly reason:
    string;

  readonly matchedAction?:
    string;

  readonly matchedResourceIds:
    readonly string[];

  readonly missingScope:
    readonly string[];

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Create one canonical immutable delegation.
 *
 * The factory rejects any attempt to widen the supplied authority.
 */
export function createIAMDelegation(
  input:
    CreateIAMDelegationInput,
): IAMDelegation {
  validateCreateInput(
    input,
  );

  const actions =
    Object.freeze(
      input.actions.map(
        action =>
          Object.freeze({
            name:
              action.name,

            scopes:
              frozenStrings(
                effectiveDelegatedActionScopes(
                  input.authority,
                  action.name,
                  action.scopes
                  ?? [],
                ),
              ),

            resourceIds:
              frozenStrings(
                effectiveDelegatedActionResources(
                  input.authority,
                  action.name,
                  action.resourceIds
                  ?? [],
                ),
              ),

            evidenceIds:
              frozenStrings(
                action.evidenceIds
                ?? [],
              ),
          }),
      ),
    );

  const scopes =
    frozenStrings(
      effectiveDelegatedScopes(
        input.authority,
        input.scopes
        ?? [],
      ),
    );

  const resourceIds =
    frozenStrings(
      effectiveDelegatedResources(
        input.authority,
        input.resourceIds
        ?? [],
      ),
    );

  const delegation:
    IAMDelegation = {
      id:
        input.id,

      type:
        IAM_DELEGATION_TYPE,

      status:
        input.status
        ?? "declared",

      source:
        input.source,

      authorityId:
        input.authority.id,

      delegatorIdentityId:
        input.delegatorIdentityId,

      delegateIdentityId:
        input.delegateIdentityId,

      depth:
        input.depth
        ?? 1,

      ...(input.parentDelegationId
        !== undefined
        ? {
            parentDelegationId:
              input.parentDelegationId,
          }
        : {}),

      actions,

      scopes,

      resourceIds,

      redelegable:
        input.redelegable
        ?? false,

      evidenceIds:
        uniqueStrings([
          ...(input.evidenceIds
            ?? []),

          ...actions.flatMap(
            action =>
              action.evidenceIds,
          ),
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

  assertIAMDelegation(
    delegation,
  );

  validateDelegationAgainstAuthority(
    delegation,
    input.authority,
  );

  return deepFreeze(
    delegation,
  );
}


/**
 * Validate a delegation crossing provider, repository, transport,
 * composition, or test boundaries.
 *
 * This validator checks the delegation record by itself.
 *
 * Use matchIAMDelegation() or validateDelegationAgainstAuthority() when
 * the source authority is available.
 */
export function assertIAMDelegation(
  value:
    unknown,
): asserts value is IAMDelegation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw delegationError(
      "INVALID_IAM_DELEGATION",
      "IAM delegation must be an ordinary object.",
    );
  }

  if (
    value.type
    !== IAM_DELEGATION_TYPE
  ) {
    throw delegationError(
      "INVALID_IAM_DELEGATION_TYPE",
      "IAM delegation has an invalid type discriminator.",
      "delegation.type",
    );
  }

  validateRequiredString(
    value.id,
    "delegation.id",
  );

  if (
    !isIAMDelegationStatus(
      value.status,
    )
  ) {
    throw delegationError(
      "INVALID_IAM_DELEGATION_STATUS",
      "IAM delegation has an unsupported lifecycle status.",
      "delegation.status",
    );
  }

  if (
    !isIAMDelegationSource(
      value.source,
    )
  ) {
    throw delegationError(
      "INVALID_IAM_DELEGATION_SOURCE",
      "IAM delegation has an unsupported source.",
      "delegation.source",
    );
  }

  validateRequiredString(
    value.authorityId,
    "delegation.authorityId",
  );

  validateRequiredString(
    value.delegatorIdentityId,
    "delegation.delegatorIdentityId",
  );

  validateRequiredString(
    value.delegateIdentityId,
    "delegation.delegateIdentityId",
  );

  validatePositiveInteger(
    value.depth,
    "delegation.depth",
  );

  if (
    value.parentDelegationId
    !== undefined
  ) {
    validateRequiredString(
      value.parentDelegationId,
      "delegation.parentDelegationId",
    );
  }

  validateDelegatedActions(
    value.actions,
  );

  validateStringCollection(
    value.scopes,
    "delegation.scopes",
  );

  validateStringCollection(
    value.resourceIds,
    "delegation.resourceIds",
  );

  if (
    typeof value.redelegable
    !== "boolean"
  ) {
    throw delegationError(
      "INVALID_IAM_DELEGATION_VALUE",
      "Delegation redelegable flag must be boolean.",
      "delegation.redelegable",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "delegation.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "delegation.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "delegation.conflicts",
  );

  validateStringCollection(
    value.labels,
    "delegation.labels",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.createdAt,
    "delegation.createdAt",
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
        `delegation.${name}`,
      );
    }
  }

  if (
    value.suspensionReason
    !== undefined
  ) {
    validateRequiredString(
      value.suspensionReason,
      "delegation.suspensionReason",
    );
  }

  if (
    value.revocationReason
    !== undefined
  ) {
    validateRequiredString(
      value.revocationReason,
      "delegation.revocationReason",
    );
  }

  validateStringCollection(
    value.supersedes,
    "delegation.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "delegation.supersededBy",
  );

  validateDelegationSemantics(
    value as unknown as
      IAMDelegation,
  );
}


/**
 * Non-throwing delegation guard.
 */
export function isIAMDelegation(
  value:
    unknown,
): value is IAMDelegation {
  try {
    assertIAMDelegation(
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
export function isIAMDelegationStatus(
  value:
    unknown,
): value is IAMDelegationStatus {
  return includesString(
    IAM_DELEGATION_STATUSES,
    value,
  );
}


export function isIAMDelegationSource(
  value:
    unknown,
): value is IAMDelegationSource {
  return includesString(
    IAM_DELEGATION_SOURCES,
    value,
  );
}


/**
 * Return whether a delegation is active at one timestamp.
 *
 * This checks the delegation record only. Dedicated revocation lookup
 * remains the responsibility of the IAM service / revocation layer.
 */
export function isIAMDelegationActive(
  delegation:
    IAMDelegation,

  at:
    string,
): boolean {
  assertIAMDelegation(
    delegation,
  );

  validateTimestamp(
    at,
    "delegation evaluation time",
  );

  if (
    delegation.status !== "active"
  ) {
    return false;
  }

  const time =
    Date.parse(
      at,
    );

  const effective =
    delegation.effectiveAt
    ?? delegation.createdAt;

  return (
    time >= Date.parse(
      effective,
    )
    && (
      delegation.expiresAt
      === undefined
      || time < Date.parse(
        delegation.expiresAt,
      )
    )
  );
}


/**
 * Validate that a delegation cannot widen its source authority.
 *
 * This is the central structural invariant of the module.
 */
export function validateDelegationAgainstAuthority(
  delegation:
    IAMDelegation,

  authority:
    IAMAuthority,
): void {
  assertIAMDelegation(
    delegation,
  );

  assertIAMAuthority(
    authority,
  );

  if (
    delegation.authorityId
    !== authority.id
  ) {
    throw delegationError(
      "DELEGATION_AUTHORITY_MISMATCH",
      "Delegation references a different source authority.",
      "delegation.authorityId",
      [
        delegation.authorityId,
        authority.id,
      ],
    );
  }

  if (
    authority.effect !== "allow"
  ) {
    throw delegationError(
      "DENY_AUTHORITY_NOT_DELEGABLE",
      "A deny authority record cannot be delegated as positive authority.",
      "authority.effect",
      [
        authority.id,
      ],
    );
  }

  if (
    !authority.delegable
  ) {
    throw delegationError(
      "SOURCE_AUTHORITY_NOT_DELEGABLE",
      "Source authority does not permit delegation.",
      "authority.delegable",
      [
        authority.id,
      ],
    );
  }

  if (
    delegation.delegatorIdentityId
    !== authority.identityId
  ) {
    throw delegationError(
      "DELEGATOR_NOT_AUTHORITY_HOLDER",
      "Delegator does not hold the source authority.",
      "delegation.delegatorIdentityId",
      [
        delegation.delegatorIdentityId,
        authority.identityId,
      ],
    );
  }

  if (
    delegation.depth
    > authority.maximumDelegationDepth
  ) {
    throw delegationError(
      "DELEGATION_DEPTH_EXCEEDED",
      "Delegation depth exceeds the source authority boundary.",
      "delegation.depth",
      [
        delegation.id,
      ],
    );
  }

  if (
    delegation.redelegable
    && delegation.depth
    >= authority.maximumDelegationDepth
  ) {
    throw delegationError(
      "REDELEGATION_DEPTH_EXHAUSTED",
      "Delegation cannot permit redelegation after maximum depth is reached.",
      "delegation.redelegable",
      [
        delegation.id,
      ],
    );
  }

  const sourceActions =
    new Map(
      authority.actions.map(
        action =>
          [
            action.name,
            action,
          ] as const,
      ),
    );

  const sourceResources =
    new Map(
      authority.resources.map(
        resource =>
          [
            resource.id,
            resource,
          ] as const,
      ),
    );

  const widenedScopes =
    delegation.scopes.filter(
      scope =>
        authority.scopes.length > 0
        && !authority.scopes
          .includes(
            scope,
          ),
    );

  if (
    widenedScopes.length > 0
  ) {
    throw delegationError(
      "DELEGATED_SCOPE_OUTSIDE_AUTHORITY",
      "Delegation scope cannot widen source authority scope.",
      "delegation.scopes",
      widenedScopes,
    );
  }

  const unknownResources =
    delegation.resourceIds.filter(
      resourceId =>
        !sourceResources.has(
          resourceId,
        ),
    );

  if (
    unknownResources.length > 0
  ) {
    throw delegationError(
      "DELEGATED_RESOURCE_OUTSIDE_AUTHORITY",
      "Delegation references resources absent from source authority.",
      "delegation.resourceIds",
      unknownResources,
    );
  }

  for (
    const delegatedAction
    of delegation.actions
  ) {
    const sourceAction =
      sourceActions.get(
        delegatedAction.name,
      );

    if (
      sourceAction === undefined
    ) {
      throw delegationError(
        "DELEGATED_ACTION_OUTSIDE_AUTHORITY",
        "Delegation contains an action absent from source authority.",
        "delegation.actions.name",
        [
          delegatedAction.name,
        ],
      );
    }

    validateActionNarrowing(
      delegatedAction,
      sourceAction,
      authority,
    );
  }
}


/**
 * Deterministically validate delegation for one operation.
 *
 * This does not inspect the dedicated revocation repository.
 */
export function matchIAMDelegation(
  delegation:
    IAMDelegation,

  request:
    IAMDelegationMatchRequest,
): IAMDelegationMatchResult {
  assertIAMDelegation(
    delegation,
  );

  assertIAMAuthority(
    request.authority,
  );

  assertIAMIdentity(
    request.delegator,
  );

  assertIAMIdentity(
    request.delegate,
  );

  validateRequiredString(
    request.action,
    "delegation request action",
  );

  if (
    request.resource !== undefined
  ) {
    validateRequiredString(
      request.resource,
      "delegation request resource",
    );
  }

  validateStringCollection(
    request.scope,
    "delegation request scope",
  );

  validateTimestamp(
    request.at,
    "delegation request time",
  );

  const base = {
    delegationId:
      delegation.id,

    evidenceIds:
      uniqueStrings([
        ...request.authority
          .evidenceIds,
        ...delegation.evidenceIds,
      ]),

    unknowns:
      uniqueStrings([
        ...request.authority
          .unknowns,
        ...delegation.unknowns,
      ]),

    conflicts:
      uniqueStrings([
        ...request.authority
          .conflicts,
        ...delegation.conflicts,
      ]),
  };

  try {
    validateDelegationAgainstAuthority(
      delegation,
      request.authority,
    );
  } catch (
    error:
      unknown
  ) {
    if (
      error instanceof
      IAMDelegationError
    ) {
      return freezeMatchResult({
        ...base,

        status:
          "invalid",

        reason:
          error.code,

        matchedResourceIds:
          [],

        missingScope:
          [],
      });
    }

    throw error;
  }

  if (
    request.delegator.id
    !== delegation
      .delegatorIdentityId
  ) {
    return freezeMatchResult({
      ...base,

      status:
        "invalid",

      reason:
        "delegator-identity-mismatch",

      matchedResourceIds:
        [],

      missingScope:
        [],
    });
  }

  if (
    request.delegate.id
    !== delegation
      .delegateIdentityId
  ) {
    return freezeMatchResult({
      ...base,

      status:
        "invalid",

      reason:
        "delegate-identity-mismatch",

      matchedResourceIds:
        [],

      missingScope:
        [],
    });
  }

  if (
    !isIAMIdentityActive(
      request.delegator,
      request.at,
    )
  ) {
    return freezeMatchResult({
      ...base,

      status:
        "invalid",

      reason:
        "delegator-not-active",

      matchedResourceIds:
        [],

      missingScope:
        [],
    });
  }

  if (
    !isIAMIdentityActive(
      request.delegate,
      request.at,
    )
  ) {
    return freezeMatchResult({
      ...base,

      status:
        "invalid",

      reason:
        "delegate-not-active",

      matchedResourceIds:
        [],

      missingScope:
        [],
    });
  }

  if (
    !isIAMAuthorityActive(
      request.authority,
      request.at,
    )
  ) {
    return freezeMatchResult({
      ...base,

      status:
        "invalid",

      reason:
        "authority-not-active",

      matchedResourceIds:
        [],

      missingScope:
        [],
    });
  }

  if (
    !isIAMDelegationActive(
      delegation,
      request.at,
    )
  ) {
    return freezeMatchResult({
      ...base,

      status:
        "invalid",

      reason:
        "delegation-not-active",

      matchedResourceIds:
        [],

      missingScope:
        [],
    });
  }

  if (
    base.unknowns.length > 0
    || base.conflicts.length > 0
  ) {
    return freezeMatchResult({
      ...base,

      status:
        "unknown",

      reason:
        "delegation-has-unresolved-structure",

      matchedResourceIds:
        [],

      missingScope:
        [],
    });
  }

  const action =
    delegation.actions.find(
      candidate =>
        candidate.name
        === request.action,
    );

  if (
    action === undefined
  ) {
    return freezeMatchResult({
      ...base,

      status:
        "invalid",

      reason:
        "action-not-delegated",

      matchedResourceIds:
        [],

      missingScope:
        request.scope,
    });
  }

  const admittedScopes =
    action.scopes.length > 0
      ? action.scopes
      : delegation.scopes;

  const missingScope =
    request.scope.filter(
      scope =>
        !admittedScopes.includes(
          scope,
        ),
    );

  const candidateResourceIds =
    action.resourceIds.length > 0
      ? action.resourceIds
      : delegation.resourceIds;

  const matchedResourceIds =
    request.resource === undefined
      ? candidateResourceIds.filter(
          resourceId => {
            const resource =
              request.authority
                .resources
                .find(
                  candidate =>
                    candidate.id
                    === resourceId,
                );

            return resource?.match
              === "any";
          },
        )
      : candidateResourceIds.filter(
          resourceId => {
            const resource =
              request.authority
                .resources
                .find(
                  candidate =>
                    candidate.id
                    === resourceId,
                );

            return (
              resource !== undefined
              && matchesAuthorityResource(
                resource,
                request.resource as
                  string,
              )
            );
          },
        );

  const resourceRequired =
    request.resource !== undefined
    || candidateResourceIds.length > 0;

  if (
    missingScope.length > 0
    || (
      resourceRequired
      && matchedResourceIds.length
      === 0
    )
  ) {
    return freezeMatchResult({
      ...base,

      status:
        "invalid",

      reason:
        "delegation-boundary-not-matched",

      matchedAction:
        action.name,

      matchedResourceIds,

      missingScope,
    });
  }

  return freezeMatchResult({
    ...base,

    status:
      "valid",

    reason:
      "delegation-matched",

    matchedAction:
      action.name,

    matchedResourceIds,

    missingScope:
      [],
  });
}


/**
 * Return a service-compatible delegation resolution.
 *
 * This mirrors the existing generic IAM service contract without
 * importing service.ts and creating a reverse dependency.
 */
export function toIAMDelegationResolution(
  delegation:
    IAMDelegation,

  request:
    IAMDelegationMatchRequest,
):
  | {
      readonly status:
        "valid";

      readonly delegation:
        IAMDelegation;

      readonly delegationId:
        IAMDelegationId;

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    }
  | {
      readonly status:
        "invalid"
        | "unknown";

      readonly reason:
        string;

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    } {
  const match =
    matchIAMDelegation(
      delegation,
      request,
    );

  if (
    match.status === "valid"
  ) {
    return Object.freeze({
      status:
        "valid",

      delegation,

      delegationId:
        delegation.id,

      evidenceIds:
        match.evidenceIds,

      unknowns:
        match.unknowns,

      conflicts:
        match.conflicts,
    });
  }

  return Object.freeze({
    status:
      match.status,

    reason:
      match.reason,

    evidenceIds:
      match.evidenceIds,

    unknowns:
      match.unknowns,

    conflicts:
      match.conflicts,
  });
}


/**
 * Validate factory input.
 */
function validateCreateInput(
  input:
    CreateIAMDelegationInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw delegationError(
      "INVALID_IAM_DELEGATION_INPUT",
      "IAM delegation input must be an ordinary object.",
    );
  }

  assertIAMAuthority(
    input.authority,
  );

  validateRequiredString(
    input.id,
    "delegation.id",
  );

  if (
    !isIAMDelegationSource(
      input.source,
    )
  ) {
    throw delegationError(
      "INVALID_IAM_DELEGATION_SOURCE",
      "IAM delegation input has an unsupported source.",
      "delegation.source",
    );
  }

  validateRequiredString(
    input.delegatorIdentityId,
    "delegation.delegatorIdentityId",
  );

  validateRequiredString(
    input.delegateIdentityId,
    "delegation.delegateIdentityId",
  );

  validatePositiveInteger(
    input.depth
    ?? 1,
    "delegation.depth",
  );

  if (
    input.parentDelegationId
    !== undefined
  ) {
    validateRequiredString(
      input.parentDelegationId,
      "delegation.parentDelegationId",
    );
  }

  if (
    !Array.isArray(
      input.actions,
    )
    || input.actions.length === 0
  ) {
    throw delegationError(
      "EMPTY_IAM_DELEGATED_ACTIONS",
      "IAM delegation requires at least one delegated action.",
      "delegation.actions",
    );
  }

  validateStringCollection(
    input.scopes
    ?? [],
    "delegation.scopes",
  );

  validateStringCollection(
    input.resourceIds
    ?? [],
    "delegation.resourceIds",
  );

  /*
   * Validate narrowing before construction.
   */
  const sourceActionNames =
    new Set(
      input.authority.actions
        .map(
          action =>
            action.name,
        ),
    );

  for (
    const action
    of input.actions
  ) {
    validateStructuralName(
      action.name,
      "delegation.actions.name",
    );

    if (
      !sourceActionNames.has(
        action.name,
      )
    ) {
      throw delegationError(
        "DELEGATED_ACTION_OUTSIDE_AUTHORITY",
        "Delegation contains an action absent from source authority.",
        "delegation.actions.name",
        [
          action.name,
        ],
      );
    }

    validateStringCollection(
      action.scopes
      ?? [],
      "delegation.actions.scopes",
    );

    validateStringCollection(
      action.resourceIds
      ?? [],
      "delegation.actions.resourceIds",
    );

    validateStringCollection(
      action.evidenceIds
      ?? [],
      "delegation.actions.evidenceIds",
    );
  }

  const normalized:
    IAMDelegation = {
      id:
        input.id,

      type:
        IAM_DELEGATION_TYPE,

      status:
        input.status
        ?? "declared",

      source:
        input.source,

      authorityId:
        input.authority.id,

      delegatorIdentityId:
        input.delegatorIdentityId,

      delegateIdentityId:
        input.delegateIdentityId,

      depth:
        input.depth
        ?? 1,

      ...(input.parentDelegationId
        !== undefined
        ? {
            parentDelegationId:
              input.parentDelegationId,
          }
        : {}),

      actions:
        input.actions.map(
          action => ({
            name:
              action.name,

            scopes:
              effectiveDelegatedActionScopes(
                input.authority,
                action.name,
                action.scopes
                ?? [],
              ),

            resourceIds:
              effectiveDelegatedActionResources(
                input.authority,
                action.name,
                action.resourceIds
                ?? [],
              ),

            evidenceIds:
              action.evidenceIds
              ?? [],
          }),
        ),

      scopes:
        effectiveDelegatedScopes(
          input.authority,
          input.scopes
          ?? [],
        ),

      resourceIds:
        effectiveDelegatedResources(
          input.authority,
          input.resourceIds
          ?? [],
        ),

      redelegable:
        input.redelegable
        ?? false,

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

  assertIAMDelegation(
    normalized,
  );

  validateDelegationAgainstAuthority(
    normalized,
    input.authority,
  );
}


/**
 * Validate delegated actions.
 */
function validateDelegatedActions(
  value:
    unknown,
): asserts value is readonly IAMDelegatedAction[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw delegationError(
      "EMPTY_IAM_DELEGATED_ACTIONS",
      "IAM delegation requires at least one delegated action.",
      "delegation.actions",
    );
  }

  const actionNames:
    string[] = [];

  for (
    const action
    of value
  ) {
    if (
      !isOrdinaryRecord(
        action,
      )
    ) {
      throw delegationError(
        "INVALID_IAM_DELEGATED_ACTION",
        "IAM delegated action must be an ordinary object.",
        "delegation.actions",
      );
    }

    validateStructuralName(
      action.name,
      "delegation.actions.name",
    );

    validateStringCollection(
      action.scopes,
      "delegation.actions.scopes",
    );

    validateStringCollection(
      action.resourceIds,
      "delegation.actions.resourceIds",
    );

    validateStringCollection(
      action.evidenceIds,
      "delegation.actions.evidenceIds",
    );

    actionNames.push(
      action.name as string,
    );
  }

  assertUniqueStrings(
    actionNames,
    "delegation.actions",
  );
}


/**
 * Validate local delegation semantics.
 */
function validateDelegationSemantics(
  delegation:
    IAMDelegation,
): void {
  if (
    delegation.id
    === delegation.authorityId
  ) {
    throw delegationError(
      "DELEGATION_AUTHORITY_ID_COLLISION",
      "Delegation and source authority require distinct identifiers.",
      "delegation.authorityId",
    );
  }

  if (
    delegation.delegatorIdentityId
    === delegation.delegateIdentityId
  ) {
    throw delegationError(
      "SELF_DELEGATION",
      "An identity cannot delegate authority to itself.",
      "delegation.delegateIdentityId",
      [
        delegation.delegateIdentityId,
      ],
    );
  }

  if (
    delegation.parentDelegationId
    === delegation.id
  ) {
    throw delegationError(
      "SELF_PARENT_DELEGATION",
      "Delegation cannot identify itself as its parent.",
      "delegation.parentDelegationId",
    );
  }

  if (
    delegation.source === "unknown"
    && delegation.unknowns.length
    === 0
  ) {
    throw delegationError(
      "UNKNOWN_DELEGATION_SOURCE_WITHOUT_UNKNOWN",
      "Unknown delegation source requires an explicit unknown.",
      "delegation.unknowns",
    );
  }

  if (
    delegation.depth === 1
    && delegation.parentDelegationId
    !== undefined
  ) {
    throw delegationError(
      "DIRECT_DELEGATION_WITH_PARENT",
      "Depth-one delegation cannot declare a parent delegation.",
      "delegation.parentDelegationId",
    );
  }

  if (
    delegation.depth > 1
    && delegation.parentDelegationId
    === undefined
  ) {
    throw delegationError(
      "CHAINED_DELEGATION_WITHOUT_PARENT",
      "Delegation deeper than one requires a parent delegation.",
      "delegation.parentDelegationId",
    );
  }

  if (
    delegation.status === "active"
    && delegation.effectiveAt
    === undefined
  ) {
    throw delegationError(
      "ACTIVE_DELEGATION_WITHOUT_EFFECTIVE_TIME",
      "Active delegation requires an effective timestamp.",
      "delegation.effectiveAt",
    );
  }

  if (
    delegation.status === "suspended"
    && (
      delegation.suspendedAt
      === undefined
      || delegation.suspensionReason
      === undefined
    )
  ) {
    throw delegationError(
      "SUSPENDED_DELEGATION_WITHOUT_HISTORY",
      "Suspended delegation requires a suspension time and reason.",
      "delegation",
    );
  }

  if (
    delegation.status
    !== "suspended"
    && (
      delegation.suspendedAt
      !== undefined
      || delegation.suspensionReason
      !== undefined
    )
  ) {
    throw delegationError(
      "NONSUSPENDED_DELEGATION_WITH_SUSPENSION",
      "Only suspended delegation may carry suspension structure.",
      "delegation",
    );
  }

  if (
    delegation.status === "revoked"
    && (
      delegation.revokedAt
      === undefined
      || delegation.revocationReason
      === undefined
    )
  ) {
    throw delegationError(
      "REVOKED_DELEGATION_WITHOUT_HISTORY",
      "Revoked delegation requires a revocation time and reason.",
      "delegation",
    );
  }

  if (
    delegation.status !== "revoked"
    && (
      delegation.revokedAt
      !== undefined
      || delegation.revocationReason
      !== undefined
    )
  ) {
    throw delegationError(
      "NONREVOKED_DELEGATION_WITH_REVOCATION",
      "Only revoked delegation may carry revocation structure.",
      "delegation",
    );
  }

  if (
    delegation.status === "expired"
    && delegation.expiresAt
    === undefined
  ) {
    throw delegationError(
      "EXPIRED_DELEGATION_WITHOUT_EXPIRATION",
      "Expired delegation requires an expiration timestamp.",
      "delegation.expiresAt",
    );
  }

  if (
    delegation.supersedes.includes(
      delegation.id,
    )
    || delegation.supersededBy
      .includes(
        delegation.id,
      )
  ) {
    throw delegationError(
      "SELF_SUPERSESSION",
      "Delegation cannot supersede itself.",
      "delegation",
    );
  }

  assertNoOverlap(
    delegation.supersedes,
    delegation.supersededBy,
    "Delegation cannot both supersede and be superseded by the same record.",
    "delegation",
  );

  if (
    delegation.status === "superseded"
    && delegation.supersededBy.length
    === 0
  ) {
    throw delegationError(
      "SUPERSEDED_DELEGATION_WITHOUT_SUCCESSOR",
      "Superseded delegation must identify a successor.",
      "delegation.supersededBy",
    );
  }

  if (
    delegation.status !== "superseded"
    && delegation.supersededBy.length
    > 0
  ) {
    throw delegationError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only superseded delegation may identify a successor.",
      "delegation.status",
    );
  }

  if (
    delegation.effectiveAt
    !== undefined
    && Date.parse(
      delegation.effectiveAt,
    ) < Date.parse(
      delegation.createdAt,
    )
  ) {
    throw delegationError(
      "DELEGATION_EFFECTIVE_BEFORE_CREATION",
      "Delegation cannot become effective before creation.",
      "delegation.effectiveAt",
    );
  }

  if (
    delegation.expiresAt
    !== undefined
    && Date.parse(
      delegation.expiresAt,
    ) <= Date.parse(
      delegation.effectiveAt
      ?? delegation.createdAt,
    )
  ) {
    throw delegationError(
      "INVALID_DELEGATION_EXPIRATION",
      "Delegation expiration must follow its effective boundary.",
      "delegation.expiresAt",
    );
  }
}


/**
 * Validate that one delegated action narrows the source action.
 */
function validateActionNarrowing(
  delegated:
    IAMDelegatedAction,

  source:
    IAMAuthorityAction,

  authority:
    IAMAuthority,
): void {
  const sourceScopes =
    source.scopes.length > 0
      ? source.scopes
      : authority.scopes;

  const widenedScopes =
    delegated.scopes.filter(
      scope =>
        !sourceScopes.includes(
          scope,
        ),
    );

  if (
    widenedScopes.length > 0
  ) {
    throw delegationError(
      "DELEGATED_ACTION_SCOPE_OUTSIDE_AUTHORITY",
      "Delegated action scope cannot widen source action scope.",
      "delegation.actions.scopes",
      widenedScopes,
    );
  }

  const sourceResourceIds =
    source.resourceIds.length > 0
      ? source.resourceIds
      : authority.resources.map(
          resource =>
            resource.id,
        );

  const widenedResources =
    delegated.resourceIds.filter(
      resourceId =>
        !sourceResourceIds.includes(
          resourceId,
        ),
    );

  if (
    widenedResources.length > 0
  ) {
    throw delegationError(
      "DELEGATED_ACTION_RESOURCE_OUTSIDE_AUTHORITY",
      "Delegated action resource cannot widen source action resources.",
      "delegation.actions.resourceIds",
      widenedResources,
    );
  }
}


/**
 * Resolve default general delegated scope.
 *
 * Empty input means "inherit the source boundary", not "unbounded".
 */
function effectiveDelegatedScopes(
  authority:
    IAMAuthority,

  requested:
    readonly string[],
): readonly string[] {
  if (
    requested.length === 0
  ) {
    return authority.scopes;
  }

  return requested;
}


/**
 * Resolve default delegated resources.
 *
 * Empty input means "inherit the source resource set".
 */
function effectiveDelegatedResources(
  authority:
    IAMAuthority,

  requested:
    readonly string[],
): readonly string[] {
  if (
    requested.length === 0
  ) {
    return authority.resources.map(
      resource =>
        resource.id,
    );
  }

  return requested;
}


/**
 * Resolve default action-level scope.
 */
function effectiveDelegatedActionScopes(
  authority:
    IAMAuthority,

  actionName:
    string,

  requested:
    readonly string[],
): readonly string[] {
  if (
    requested.length > 0
  ) {
    return requested;
  }

  const action =
    authority.actions.find(
      candidate =>
        candidate.name
        === actionName,
    );

  if (
    action === undefined
  ) {
    return [];
  }

  return action.scopes.length > 0
    ? action.scopes
    : authority.scopes;
}


/**
 * Resolve default action-level resources.
 */
function effectiveDelegatedActionResources(
  authority:
    IAMAuthority,

  actionName:
    string,

  requested:
    readonly string[],
): readonly string[] {
  if (
    requested.length > 0
  ) {
    return requested;
  }

  const action =
    authority.actions.find(
      candidate =>
        candidate.name
        === actionName,
    );

  if (
    action === undefined
  ) {
    return [];
  }

  return action.resourceIds.length > 0
    ? action.resourceIds
    : authority.resources.map(
        resource =>
          resource.id,
      );
}


/**
 * Deterministically match a resource using the source authority's
 * canonical resource definition.
 */
function matchesAuthorityResource(
  resource:
    IAMAuthorityResource,

  requested:
    string,
): boolean {
  switch (
    resource.match
  ) {
    case "any":
      return true;

    case "exact":
      return resource.value
        === requested;

    case "prefix":
      return requested.startsWith(
        resource.value as string,
      );
  }
}


/**
 * Validate delegation attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is IAMDelegationAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw delegationError(
      "INVALID_IAM_DELEGATION_ATTRIBUTION",
      "Delegation attribution must be an ordinary object.",
      "delegation.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "delegation.attribution.observerContextId",
  );

  if (
    value.operationId
    !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "delegation.attribution.operationId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "delegation.attribution.contextId",
    );
  }

  if (
    value.providerId !== undefined
  ) {
    validateStructuralName(
      value.providerId,
      "delegation.attribution.providerId",
    );
  }
}


/**
 * Freeze attribution.
 */
function freezeAttribution(
  value:
    IAMDelegationAttribution,
): IAMDelegationAttribution {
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
 * Freeze a delegation-match result.
 */
function freezeMatchResult(
  value:
    IAMDelegationMatchResult,
): IAMDelegationMatchResult {
  return Object.freeze({
    ...value,

    matchedResourceIds:
      frozenStrings(
        value.matchedResourceIds,
      ),

    missingScope:
      frozenStrings(
        value.missingScope,
      ),

    evidenceIds:
      frozenStrings(
        value.evidenceIds,
      ),

    unknowns:
      frozenStrings(
        value.unknowns,
      ),

    conflicts:
      frozenStrings(
        value.conflicts,
      ),
  });
}


/**
 * Delegation structural failure vocabulary.
 *
 * These failures describe malformed delegation structure or attempts to
 * widen authority.
 *
 * They do NOT mean:
 *
 *   - OpenRisk denied execution;
 *   - the operation failed;
 *   - a provider authentication failed;
 *   - revocation was found in an external repository.
 */
export type IAMDelegationErrorCode =
  | "INVALID_IAM_DELEGATION_INPUT"
  | "INVALID_IAM_DELEGATION"
  | "INVALID_IAM_DELEGATION_TYPE"
  | "INVALID_IAM_DELEGATION_STATUS"
  | "INVALID_IAM_DELEGATION_SOURCE"
  | "EMPTY_IAM_DELEGATED_ACTIONS"
  | "INVALID_IAM_DELEGATED_ACTION"
  | "DELEGATION_AUTHORITY_ID_COLLISION"
  | "SELF_DELEGATION"
  | "SELF_PARENT_DELEGATION"
  | "UNKNOWN_DELEGATION_SOURCE_WITHOUT_UNKNOWN"
  | "DIRECT_DELEGATION_WITH_PARENT"
  | "CHAINED_DELEGATION_WITHOUT_PARENT"
  | "DELEGATION_AUTHORITY_MISMATCH"
  | "DENY_AUTHORITY_NOT_DELEGABLE"
  | "SOURCE_AUTHORITY_NOT_DELEGABLE"
  | "DELEGATOR_NOT_AUTHORITY_HOLDER"
  | "DELEGATION_DEPTH_EXCEEDED"
  | "REDELEGATION_DEPTH_EXHAUSTED"
  | "DELEGATED_ACTION_OUTSIDE_AUTHORITY"
  | "DELEGATED_SCOPE_OUTSIDE_AUTHORITY"
  | "DELEGATED_RESOURCE_OUTSIDE_AUTHORITY"
  | "DELEGATED_ACTION_SCOPE_OUTSIDE_AUTHORITY"
  | "DELEGATED_ACTION_RESOURCE_OUTSIDE_AUTHORITY"
  | "ACTIVE_DELEGATION_WITHOUT_EFFECTIVE_TIME"
  | "SUSPENDED_DELEGATION_WITHOUT_HISTORY"
  | "NONSUSPENDED_DELEGATION_WITH_SUSPENSION"
  | "REVOKED_DELEGATION_WITHOUT_HISTORY"
  | "NONREVOKED_DELEGATION_WITH_REVOCATION"
  | "EXPIRED_DELEGATION_WITHOUT_EXPIRATION"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_DELEGATION_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "DELEGATION_EFFECTIVE_BEFORE_CREATION"
  | "INVALID_DELEGATION_EXPIRATION"
  | "INVALID_IAM_DELEGATION_ATTRIBUTION"
  | "INVALID_IAM_DELEGATION_TIMESTAMP"
  | "INVALID_IAM_DELEGATION_VALUE"
  | "INVALID_IAM_DELEGATION_COUNT"
  | "DUPLICATE_IAM_DELEGATION_VALUE"
  | "OVERLAPPING_IAM_DELEGATION_VALUES";


export interface IAMDelegationErrorOptions {
  readonly code:
    IAMDelegationErrorCode;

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
 * Canonical delegation structural failure.
 */
export class IAMDelegationError
  extends Error {

  readonly code:
    IAMDelegationErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      IAMDelegationErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "IAMDelegationError";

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
 * Construct bounded delegation error.
 */
function delegationError(
  code:
    IAMDelegationErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): IAMDelegationError {
  return new IAMDelegationError({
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
 * Validate positive integer.
 */
function validatePositiveInteger(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isSafeInteger(
      value,
    )
    || value < 1
  ) {
    throw delegationError(
      "INVALID_IAM_DELEGATION_COUNT",
      `${path} must be a positive safe integer.`,
      path,
    );
  }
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
    throw delegationError(
      "INVALID_IAM_DELEGATION_VALUE",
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
    throw delegationError(
      "INVALID_IAM_DELEGATION_VALUE",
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
    throw delegationError(
      "INVALID_IAM_DELEGATION_VALUE",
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
    throw delegationError(
      "INVALID_IAM_DELEGATION_TIMESTAMP",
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
    throw delegationError(
      "DUPLICATE_IAM_DELEGATION_VALUE",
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
    throw delegationError(
      "OVERLAPPING_IAM_DELEGATION_VALUES",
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
 * Freeze ordinary delegation-owned values.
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
