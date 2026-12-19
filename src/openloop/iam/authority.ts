/**
 * NIMMS / OpenLoop IAM
 * Canonical authority record.
 *
 * An IAMAuthority records an explicit grant of bounded authority to one
 * IAM identity.
 *
 * It describes:
 *
 *   - the identity receiving authority;
 *   - the issuer declaring the grant;
 *   - allowed actions;
 *   - bounded resources and scopes;
 *   - explicit constraints;
 *   - lifecycle and temporal validity;
 *   - evidence, conflicts, and unknowns;
 *   - attribution and non-destructive supersession.
 *
 * It does NOT:
 *
 *   - establish identity;
 *   - authenticate a subject;
 *   - infer authority from identity;
 *   - infer authority from role names;
 *   - create delegation;
 *   - determine revocation;
 *   - evaluate consequence;
 *   - evaluate OpenRisk;
 *   - execute an operation;
 *   - prove that an operation is safe or correct;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   identity verified     != authority granted
 *   authority recorded    != authority effective
 *   authority effective   != delegation valid
 *   action allowed        != consequence acceptable
 *   scope matched         != resource authorized
 *   resource matched      != operation safe
 *   issuer identified     != issuer authorized
 *   condition declared    != condition satisfied
 *   authority granted     != execution performed
 *   superseded authority  != erased authority
 */

import type {
  IAMIdentity,
  IAMIdentityId,
} from "./identity";

import {
  assertIAMIdentity,
  isIAMIdentityActive,
} from "./identity";


/**
 * Structural discriminator.
 */
export const IAM_AUTHORITY_TYPE =
  "openloop-iam-authority" as const;


/**
 * Stable authority-record identity.
 */
export type IAMAuthorityId =
  string;


/**
 * Authority lifecycle.
 *
 * `declared`
 *     Authority has been structurally declared but is not yet active.
 *
 * `active`
 *     Authority may participate in current IAM evaluation.
 *
 * `suspended`
 *     Authority remains attributable but is temporarily inactive.
 *
 * `expired`
 *     Authority is outside its declared validity interval.
 *
 * `revoked`
 *     Authority was explicitly withdrawn.
 *
 * `superseded`
 *     A later authority record replaced this representation.
 *
 * `retired`
 *     Authority was intentionally withdrawn from active use.
 *
 * `historical`
 *     Authority remains available as attributable history.
 */
export const IAM_AUTHORITY_STATUSES =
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


export type IAMAuthorityStatus =
  typeof IAM_AUTHORITY_STATUSES[number];


/**
 * Authority effect.
 *
 * `allow`
 *     The authority grants its declared actions within its declared
 *     resource and scope boundaries.
 *
 * `deny`
 *     The authority explicitly denies its declared actions within those
 *     boundaries.
 *
 * Deny records remain first-class authority structure. They are not
 * represented as malformed grants.
 */
export const IAM_AUTHORITY_EFFECTS =
  Object.freeze([
    "allow",
    "deny",
  ] as const);


export type IAMAuthorityEffect =
  typeof IAM_AUTHORITY_EFFECTS[number];


/**
 * Declared authority source.
 *
 * Source describes how the authority was established. It does not by
 * itself verify the issuer or grant.
 */
export const IAM_AUTHORITY_SOURCES =
  Object.freeze([
    "direct",
    "role",
    "group",
    "policy",
    "contract",
    "statute",
    "delegation",
    "system",
    "manual",
    "external",
    "unknown",
  ] as const);


export type IAMAuthoritySource =
  typeof IAM_AUTHORITY_SOURCES[number];


/**
 * Constraint behavior.
 *
 * Constraints are declarations. The universal authority module records
 * them but does not interpret provider-specific condition expressions.
 */
export const IAM_AUTHORITY_CONSTRAINT_KINDS =
  Object.freeze([
    "context",
    "time",
    "location",
    "network",
    "device",
    "purpose",
    "resource-state",
    "approval",
    "custom",
  ] as const);


export type IAMAuthorityConstraintKind =
  typeof IAM_AUTHORITY_CONSTRAINT_KINDS[number];


/**
 * Requirement for satisfying one authority constraint.
 *
 * `all`
 *     Every declared value must be satisfied.
 *
 * `any`
 *     At least one declared value must be satisfied.
 *
 * `none`
 *     No declared value may be present.
 *
 * The evaluator interpreting the constraint remains external.
 */
export const IAM_AUTHORITY_CONSTRAINT_MODES =
  Object.freeze([
    "all",
    "any",
    "none",
  ] as const);


export type IAMAuthorityConstraintMode =
  typeof IAM_AUTHORITY_CONSTRAINT_MODES[number];


/**
 * Bounded resource matcher.
 *
 * `exact`
 *     Requested resource must equal the declared value.
 *
 * `prefix`
 *     Requested resource must begin with the declared value.
 *
 * `any`
 *     Any supplied resource is admitted.
 *
 * Matching is deterministic and case-sensitive.
 */
export const IAM_AUTHORITY_RESOURCE_MATCHES =
  Object.freeze([
    "exact",
    "prefix",
    "any",
  ] as const);


export type IAMAuthorityResourceMatch =
  typeof IAM_AUTHORITY_RESOURCE_MATCHES[number];


/**
 * One action admitted or denied by the authority.
 *
 * Action names remain structural identifiers. This module does not
 * execute them.
 */
export interface IAMAuthorityAction {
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
 * Input accepted for one authority action.
 */
export interface CreateIAMAuthorityActionInput {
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
 * Resource boundary attached to authority.
 */
export interface IAMAuthorityResource {
  readonly id:
    string;

  readonly match:
    IAMAuthorityResourceMatch;

  /**
   * Resource identifier, path, namespace, or prefix.
   *
   * Required for exact and prefix matching.
   */
  readonly value?:
    string;

  readonly resourceType?:
    string;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Input accepted for one resource boundary.
 */
export interface CreateIAMAuthorityResourceInput {
  readonly id:
    string;

  readonly match:
    IAMAuthorityResourceMatch;

  readonly value?:
    string;

  readonly resourceType?:
    string;

  readonly evidenceIds?:
    readonly string[];
}


/**
 * One explicit authority constraint.
 *
 * Constraints remain opaque to this universal record. Application or
 * provider evaluators determine whether they are satisfied.
 */
export interface IAMAuthorityConstraint {
  readonly id:
    string;

  readonly kind:
    IAMAuthorityConstraintKind;

  readonly key:
    string;

  readonly mode:
    IAMAuthorityConstraintMode;

  readonly values:
    readonly string[];

  readonly required:
    boolean;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Input accepted for one constraint.
 */
export interface CreateIAMAuthorityConstraintInput {
  readonly id:
    string;

  readonly kind:
    IAMAuthorityConstraintKind;

  readonly key:
    string;

  readonly mode?:
    IAMAuthorityConstraintMode;

  readonly values:
    readonly string[];

  readonly required?:
    boolean;

  readonly evidenceIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];
}


/**
 * Authority issuer.
 *
 * Issuer attribution does not independently prove that the issuer had
 * authority to create the grant.
 */
export interface IAMAuthorityIssuer {
  readonly identityId:
    IAMIdentityId;

  readonly providerId?:
    string;

  readonly reference?:
    string;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Input accepted for authority issuer.
 */
export interface CreateIAMAuthorityIssuerInput {
  readonly identityId:
    IAMIdentityId;

  readonly providerId?:
    string;

  readonly reference?:
    string;

  readonly evidenceIds?:
    readonly string[];
}


/**
 * Authority attribution.
 */
export interface IAMAuthorityAttribution {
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
 * Canonical immutable authority record.
 */
export interface IAMAuthority {
  readonly id:
    IAMAuthorityId;

  readonly type:
    typeof IAM_AUTHORITY_TYPE;

  readonly status:
    IAMAuthorityStatus;

  readonly effect:
    IAMAuthorityEffect;

  readonly source:
    IAMAuthoritySource;

  /**
   * Identity receiving the authority.
   */
  readonly identityId:
    IAMIdentityId;

  readonly issuer:
    IAMAuthorityIssuer;

  readonly actions:
    readonly IAMAuthorityAction[];

  readonly resources:
    readonly IAMAuthorityResource[];

  /**
   * General scopes applying across the authority.
   *
   * Action-level scopes may narrow this set. They never widen it.
   */
  readonly scopes:
    readonly string[];

  readonly constraints:
    readonly IAMAuthorityConstraint[];

  /**
   * Whether the authority may be delegated.
   *
   * This flag permits a delegation record to be considered. It does not
   * create or validate delegation.
   */
  readonly delegable:
    boolean;

  /**
   * Maximum delegation depth admitted by this authority.
   *
   * Zero means no downstream delegation.
   */
  readonly maximumDelegationDepth:
    number;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly labels:
    readonly string[];

  readonly attribution:
    IAMAuthorityAttribution;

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
    readonly IAMAuthorityId[];

  readonly supersededBy:
    readonly IAMAuthorityId[];
}


/**
 * Input accepted by createIAMAuthority().
 */
export interface CreateIAMAuthorityInput {
  readonly id:
    IAMAuthorityId;

  readonly status?:
    IAMAuthorityStatus;

  readonly effect?:
    IAMAuthorityEffect;

  readonly source:
    IAMAuthoritySource;

  readonly identityId:
    IAMIdentityId;

  readonly issuer:
    CreateIAMAuthorityIssuerInput;

  readonly actions:
    readonly CreateIAMAuthorityActionInput[];

  readonly resources?:
    readonly CreateIAMAuthorityResourceInput[];

  readonly scopes?:
    readonly string[];

  readonly constraints?:
    readonly CreateIAMAuthorityConstraintInput[];

  readonly delegable?:
    boolean;

  readonly maximumDelegationDepth?:
    number;

  readonly evidenceIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly labels?:
    readonly string[];

  readonly attribution:
    IAMAuthorityAttribution;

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
    readonly IAMAuthorityId[];

  readonly supersededBy?:
    readonly IAMAuthorityId[];
}


/**
 * Input used to inspect whether authority matches a requested operation.
 *
 * Constraint satisfaction is explicit. The authority module will not
 * infer provider-specific constraint semantics.
 */
export interface IAMAuthorityMatchRequest {
  readonly identity:
    IAMIdentity;

  readonly action:
    string;

  readonly resource?:
    string;

  readonly scope:
    readonly string[];

  readonly satisfiedConstraintIds?:
    readonly string[];

  readonly at:
    string;
}


/**
 * Result from deterministic authority matching.
 *
 * A structural match does not evaluate revocation outside the authority
 * record, OpenRisk, consequence, or operation safety.
 */
export interface IAMAuthorityMatchResult {
  readonly authorityId:
    IAMAuthorityId;

  readonly status:
    "granted"
    | "denied"
    | "unknown";

  readonly reason:
    string;

  readonly matchedAction?:
    string;

  readonly matchedResourceIds:
    readonly string[];

  readonly missingScope:
    readonly string[];

  readonly unsatisfiedConstraintIds:
    readonly string[];

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Create one canonical immutable authority record.
 */
export function createIAMAuthority(
  input:
    CreateIAMAuthorityInput,
): IAMAuthority {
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
                action.scopes
                ?? [],
              ),

            resourceIds:
              frozenStrings(
                action.resourceIds
                ?? [],
              ),

            evidenceIds:
              frozenStrings(
                action.evidenceIds
                ?? [],
              ),
          }),
      ),
    );

  const resources =
    Object.freeze(
      (
        input.resources
        ?? []
      ).map(
        resource =>
          Object.freeze({
            id:
              resource.id,

            match:
              resource.match,

            ...(resource.value
              !== undefined
              ? {
                  value:
                    resource.value,
                }
              : {}),

            ...(resource.resourceType
              !== undefined
              ? {
                  resourceType:
                    resource.resourceType,
                }
              : {}),

            evidenceIds:
              frozenStrings(
                resource.evidenceIds
                ?? [],
              ),
          }),
      ),
    );

  const constraints =
    Object.freeze(
      (
        input.constraints
        ?? []
      ).map(
        constraint =>
          Object.freeze({
            id:
              constraint.id,

            kind:
              constraint.kind,

            key:
              constraint.key,

            mode:
              constraint.mode
              ?? "all",

            values:
              frozenStrings(
                constraint.values,
              ),

            required:
              constraint.required
              ?? true,

            evidenceIds:
              frozenStrings(
                constraint.evidenceIds
                ?? [],
              ),

            unknowns:
              frozenStrings(
                constraint.unknowns
                ?? [],
              ),

            conflicts:
              frozenStrings(
                constraint.conflicts
                ?? [],
              ),
          }),
      ),
    );

  const authority:
    IAMAuthority = {
      id:
        input.id,

      type:
        IAM_AUTHORITY_TYPE,

      status:
        input.status
        ?? "declared",

      effect:
        input.effect
        ?? "allow",

      source:
        input.source,

      identityId:
        input.identityId,

      issuer:
        Object.freeze({
          identityId:
            input.issuer.identityId,

          ...(input.issuer.providerId
            !== undefined
            ? {
                providerId:
                  input.issuer.providerId,
              }
            : {}),

          ...(input.issuer.reference
            !== undefined
            ? {
                reference:
                  input.issuer.reference,
              }
            : {}),

          evidenceIds:
            frozenStrings(
              input.issuer.evidenceIds
              ?? [],
            ),
        }),

      actions,

      resources,

      scopes:
        frozenStrings(
          input.scopes
          ?? [],
        ),

      constraints,

      delegable:
        input.delegable
        ?? false,

      maximumDelegationDepth:
        input.maximumDelegationDepth
        ?? 0,

      evidenceIds:
        uniqueStrings([
          ...(input.evidenceIds
            ?? []),

          ...(input.issuer.evidenceIds
            ?? []),

          ...actions.flatMap(
            action =>
              action.evidenceIds,
          ),

          ...resources.flatMap(
            resource =>
              resource.evidenceIds,
          ),

          ...constraints.flatMap(
            constraint =>
              constraint.evidenceIds,
          ),
        ]),

      unknowns:
        uniqueStrings([
          ...(input.unknowns
            ?? []),

          ...constraints.flatMap(
            constraint =>
              constraint.unknowns,
          ),
        ]),

      conflicts:
        uniqueStrings([
          ...(input.conflicts
            ?? []),

          ...constraints.flatMap(
            constraint =>
              constraint.conflicts,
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

  assertIAMAuthority(
    authority,
  );

  return deepFreeze(
    authority,
  );
}


/**
 * Validate an authority record crossing provider, repository, transport,
 * composition, or test boundaries.
 */
export function assertIAMAuthority(
  value:
    unknown,
): asserts value is IAMAuthority {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw authorityError(
      "INVALID_IAM_AUTHORITY",
      "IAM authority must be an ordinary object.",
    );
  }

  if (
    value.type !== IAM_AUTHORITY_TYPE
  ) {
    throw authorityError(
      "INVALID_IAM_AUTHORITY_TYPE",
      "IAM authority has an invalid type discriminator.",
      "authority.type",
    );
  }

  validateRequiredString(
    value.id,
    "authority.id",
  );

  if (
    !isIAMAuthorityStatus(
      value.status,
    )
  ) {
    throw authorityError(
      "INVALID_IAM_AUTHORITY_STATUS",
      "IAM authority has an unsupported lifecycle status.",
      "authority.status",
    );
  }

  if (
    !isIAMAuthorityEffect(
      value.effect,
    )
  ) {
    throw authorityError(
      "INVALID_IAM_AUTHORITY_EFFECT",
      "IAM authority has an unsupported effect.",
      "authority.effect",
    );
  }

  if (
    !isIAMAuthoritySource(
      value.source,
    )
  ) {
    throw authorityError(
      "INVALID_IAM_AUTHORITY_SOURCE",
      "IAM authority has an unsupported source.",
      "authority.source",
    );
  }

  validateRequiredString(
    value.identityId,
    "authority.identityId",
  );

  validateIssuer(
    value.issuer,
  );

  validateActions(
    value.actions,
  );

  validateResources(
    value.resources,
  );

  validateStringCollection(
    value.scopes,
    "authority.scopes",
  );

  validateConstraints(
    value.constraints,
  );

  if (
    typeof value.delegable
    !== "boolean"
  ) {
    throw authorityError(
      "INVALID_IAM_AUTHORITY_VALUE",
      "Authority delegable flag must be boolean.",
      "authority.delegable",
    );
  }

  validateNonNegativeInteger(
    value.maximumDelegationDepth,
    "authority.maximumDelegationDepth",
  );

  validateStringCollection(
    value.evidenceIds,
    "authority.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "authority.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "authority.conflicts",
  );

  validateStringCollection(
    value.labels,
    "authority.labels",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.createdAt,
    "authority.createdAt",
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
        `authority.${name}`,
      );
    }
  }

  if (
    value.suspensionReason
    !== undefined
  ) {
    validateRequiredString(
      value.suspensionReason,
      "authority.suspensionReason",
    );
  }

  if (
    value.revocationReason
    !== undefined
  ) {
    validateRequiredString(
      value.revocationReason,
      "authority.revocationReason",
    );
  }

  validateStringCollection(
    value.supersedes,
    "authority.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "authority.supersededBy",
  );

  validateAuthoritySemantics(
    value as unknown as
      IAMAuthority,
  );
}


/**
 * Non-throwing authority guard.
 */
export function isIAMAuthority(
  value:
    unknown,
): value is IAMAuthority {
  try {
    assertIAMAuthority(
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
export function isIAMAuthorityStatus(
  value:
    unknown,
): value is IAMAuthorityStatus {
  return includesString(
    IAM_AUTHORITY_STATUSES,
    value,
  );
}


export function isIAMAuthorityEffect(
  value:
    unknown,
): value is IAMAuthorityEffect {
  return includesString(
    IAM_AUTHORITY_EFFECTS,
    value,
  );
}


export function isIAMAuthoritySource(
  value:
    unknown,
): value is IAMAuthoritySource {
  return includesString(
    IAM_AUTHORITY_SOURCES,
    value,
  );
}


export function isIAMAuthorityConstraintKind(
  value:
    unknown,
): value is IAMAuthorityConstraintKind {
  return includesString(
    IAM_AUTHORITY_CONSTRAINT_KINDS,
    value,
  );
}


export function isIAMAuthorityConstraintMode(
  value:
    unknown,
): value is IAMAuthorityConstraintMode {
  return includesString(
    IAM_AUTHORITY_CONSTRAINT_MODES,
    value,
  );
}


export function isIAMAuthorityResourceMatch(
  value:
    unknown,
): value is IAMAuthorityResourceMatch {
  return includesString(
    IAM_AUTHORITY_RESOURCE_MATCHES,
    value,
  );
}


/**
 * Return whether authority is active at one timestamp.
 *
 * This checks the authority record only. It does not inspect a dedicated
 * revocation repository or evaluate OpenRisk.
 */
export function isIAMAuthorityActive(
  authority:
    IAMAuthority,

  at:
    string,
): boolean {
  assertIAMAuthority(
    authority,
  );

  validateTimestamp(
    at,
    "authority evaluation time",
  );

  if (
    authority.status !== "active"
  ) {
    return false;
  }

  const time =
    Date.parse(
      at,
    );

  const effective =
    authority.effectiveAt
    ?? authority.createdAt;

  return (
    time >= Date.parse(
      effective,
    )
    && (
      authority.expiresAt
      === undefined
      || time < Date.parse(
        authority.expiresAt,
      )
    )
  );
}


/**
 * Deterministically compare one request with an authority record.
 *
 * Constraint satisfaction must be supplied explicitly.
 */
export function matchIAMAuthority(
  authority:
    IAMAuthority,

  request:
    IAMAuthorityMatchRequest,
): IAMAuthorityMatchResult {
  assertIAMAuthority(
    authority,
  );

  assertIAMIdentity(
    request.identity,
  );

  validateRequiredString(
    request.action,
    "authority request action",
  );

  if (
    request.resource !== undefined
  ) {
    validateRequiredString(
      request.resource,
      "authority request resource",
    );
  }

  validateStringCollection(
    request.scope,
    "authority request scope",
  );

  validateStringCollection(
    request.satisfiedConstraintIds
    ?? [],
    "authority satisfied constraints",
  );

  validateTimestamp(
    request.at,
    "authority request time",
  );

  const base = {
    authorityId:
      authority.id,

    evidenceIds:
      authority.evidenceIds,

    unknowns:
      authority.unknowns,

    conflicts:
      authority.conflicts,
  };

  if (
    request.identity.id
    !== authority.identityId
  ) {
    return freezeMatchResult({
      ...base,
      status:
        "denied",
      reason:
        "identity-mismatch",
      matchedResourceIds: [],
      missingScope: [],
      unsatisfiedConstraintIds: [],
    });
  }

  if (
    !isIAMIdentityActive(
      request.identity,
      request.at,
    )
  ) {
    return freezeMatchResult({
      ...base,
      status:
        "denied",
      reason:
        "identity-not-active",
      matchedResourceIds: [],
      missingScope: [],
      unsatisfiedConstraintIds: [],
    });
  }

  if (
    !isIAMAuthorityActive(
      authority,
      request.at,
    )
  ) {
    return freezeMatchResult({
      ...base,
      status:
        "denied",
      reason:
        "authority-not-active",
      matchedResourceIds: [],
      missingScope: [],
      unsatisfiedConstraintIds: [],
    });
  }

  const action =
    authority.actions.find(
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
        authority.effect === "deny"
          ? "granted"
          : "denied",
      reason:
        "action-not-declared",
      matchedResourceIds: [],
      missingScope: [],
      unsatisfiedConstraintIds: [],
    });
  }

  const admittedScopes =
    action.scopes.length > 0
      ? action.scopes.filter(
          scope =>
            authority.scopes
              .length === 0
            || authority.scopes
              .includes(
                scope,
              ),
        )
      : authority.scopes;

  const missingScope =
    request.scope.filter(
      scope =>
        !admittedScopes.includes(
          scope,
        ),
    );

  const resourceCandidates =
    action.resourceIds.length > 0
      ? authority.resources
          .filter(
            resource =>
              action.resourceIds
                .includes(
                  resource.id,
                ),
          )
      : authority.resources;

  const matchedResources =
    request.resource === undefined
      ? resourceCandidates
          .filter(
            resource =>
              resource.match === "any",
          )
      : resourceCandidates
          .filter(
            resource =>
              matchesResource(
                resource,
                request.resource as string,
              ),
          );

  const satisfied =
    new Set(
      request.satisfiedConstraintIds
      ?? [],
    );

  const unsatisfiedConstraintIds =
    authority.constraints
      .filter(
        constraint =>
          constraint.required
          && !satisfied.has(
            constraint.id,
          ),
      )
      .map(
        constraint =>
          constraint.id,
      );

  if (
    authority.unknowns.length > 0
    || authority.conflicts.length > 0
  ) {
    return freezeMatchResult({
      ...base,
      status:
        "unknown",
      reason:
        "authority-has-unresolved-structure",
      matchedAction:
        action.name,
      matchedResourceIds:
        matchedResources.map(
          resource =>
            resource.id,
        ),
      missingScope,
      unsatisfiedConstraintIds,
    });
  }

  const resourceRequired =
    request.resource !== undefined
    || resourceCandidates.length > 0;

  const structurallyMatched =
    missingScope.length === 0
    && unsatisfiedConstraintIds
      .length === 0
    && (
      !resourceRequired
      || matchedResources.length > 0
    );

  const granted =
    authority.effect === "allow"
      ? structurallyMatched
      : !structurallyMatched;

  return freezeMatchResult({
    ...base,
    status:
      granted
        ? "granted"
        : "denied",
    reason:
      granted
        ? "authority-matched"
        : "authority-not-matched",
    matchedAction:
      action.name,
    matchedResourceIds:
      matchedResources.map(
        resource =>
          resource.id,
      ),
    missingScope,
    unsatisfiedConstraintIds,
  });
}


/**
 * Create a service-compatible authority resolution.
 */
export function toIAMAuthorityResolution(
  authority:
    IAMAuthority,

  request:
    IAMAuthorityMatchRequest,
):
  | {
      readonly status:
        "granted";

      readonly authority:
        IAMAuthority;

      readonly authorityId:
        IAMAuthorityId;

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    }
  | {
      readonly status:
        "denied"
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
    matchIAMAuthority(
      authority,
      request,
    );

  if (
    match.status === "granted"
  ) {
    return Object.freeze({
      status:
        "granted",
      authority,
      authorityId:
        authority.id,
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
    CreateIAMAuthorityInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw authorityError(
      "INVALID_IAM_AUTHORITY_INPUT",
      "IAM authority input must be an ordinary object.",
    );
  }

  const normalized:
    IAMAuthority = {
      id:
        input.id,

      type:
        IAM_AUTHORITY_TYPE,

      status:
        input.status
        ?? "declared",

      effect:
        input.effect
        ?? "allow",

      source:
        input.source,

      identityId:
        input.identityId,

      issuer: {
        identityId:
          input.issuer.identityId,

        ...(input.issuer.providerId
          !== undefined
          ? {
              providerId:
                input.issuer.providerId,
            }
          : {}),

        ...(input.issuer.reference
          !== undefined
          ? {
              reference:
                input.issuer.reference,
            }
          : {}),

        evidenceIds:
          input.issuer.evidenceIds
          ?? [],
      },

      actions:
        input.actions.map(
          action => ({
            name:
              action.name,
            scopes:
              action.scopes
              ?? [],
            resourceIds:
              action.resourceIds
              ?? [],
            evidenceIds:
              action.evidenceIds
              ?? [],
          }),
        ),

      resources:
        (
          input.resources
          ?? []
        ).map(
          resource => ({
            id:
              resource.id,
            match:
              resource.match,
            ...(resource.value
              !== undefined
              ? {
                  value:
                    resource.value,
                }
              : {}),
            ...(resource.resourceType
              !== undefined
              ? {
                  resourceType:
                    resource.resourceType,
                }
              : {}),
            evidenceIds:
              resource.evidenceIds
              ?? [],
          }),
        ),

      scopes:
        input.scopes
        ?? [],

      constraints:
        (
          input.constraints
          ?? []
        ).map(
          constraint => ({
            id:
              constraint.id,
            kind:
              constraint.kind,
            key:
              constraint.key,
            mode:
              constraint.mode
              ?? "all",
            values:
              constraint.values,
            required:
              constraint.required
              ?? true,
            evidenceIds:
              constraint.evidenceIds
              ?? [],
            unknowns:
              constraint.unknowns
              ?? [],
            conflicts:
              constraint.conflicts
              ?? [],
          }),
        ),

      delegable:
        input.delegable
        ?? false,

      maximumDelegationDepth:
        input.maximumDelegationDepth
        ?? 0,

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

  assertIAMAuthority(
    normalized,
  );
}


/**
 * Validate issuer.
 */
function validateIssuer(
  value:
    unknown,
): asserts value is IAMAuthorityIssuer {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw authorityError(
      "INVALID_IAM_AUTHORITY_ISSUER",
      "IAM authority issuer must be an ordinary object.",
      "authority.issuer",
    );
  }

  validateRequiredString(
    value.identityId,
    "authority.issuer.identityId",
  );

  if (
    value.providerId !== undefined
  ) {
    validateStructuralName(
      value.providerId,
      "authority.issuer.providerId",
    );
  }

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "authority.issuer.reference",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "authority.issuer.evidenceIds",
  );
}


/**
 * Validate actions.
 */
function validateActions(
  value:
    unknown,
): asserts value is readonly IAMAuthorityAction[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw authorityError(
      "EMPTY_IAM_AUTHORITY_ACTIONS",
      "IAM authority requires at least one action.",
      "authority.actions",
    );
  }

  const names:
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
      throw authorityError(
        "INVALID_IAM_AUTHORITY_ACTION",
        "IAM authority action must be an ordinary object.",
        "authority.actions",
      );
    }

    validateStructuralName(
      action.name,
      "authority.actions.name",
    );

    validateStringCollection(
      action.scopes,
      "authority.actions.scopes",
    );

    validateStringCollection(
      action.resourceIds,
      "authority.actions.resourceIds",
    );

    validateStringCollection(
      action.evidenceIds,
      "authority.actions.evidenceIds",
    );

    names.push(
      action.name as string,
    );
  }

  assertUniqueStrings(
    names,
    "authority.actions",
  );
}


/**
 * Validate resources.
 */
function validateResources(
  value:
    unknown,
): asserts value is readonly IAMAuthorityResource[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw authorityError(
      "INVALID_IAM_AUTHORITY_RESOURCES",
      "IAM authority resources must be an array.",
      "authority.resources",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const resource
    of value
  ) {
    if (
      !isOrdinaryRecord(
        resource,
      )
    ) {
      throw authorityError(
        "INVALID_IAM_AUTHORITY_RESOURCE",
        "IAM authority resource must be an ordinary object.",
        "authority.resources",
      );
    }

    validateRequiredString(
      resource.id,
      "authority.resources.id",
    );

    if (
      !isIAMAuthorityResourceMatch(
        resource.match,
      )
    ) {
      throw authorityError(
        "INVALID_IAM_AUTHORITY_RESOURCE_MATCH",
        "IAM authority resource has an unsupported match mode.",
        "authority.resources.match",
      );
    }

    if (
      resource.match === "any"
    ) {
      if (
        resource.value !== undefined
      ) {
        throw authorityError(
          "ANY_RESOURCE_WITH_VALUE",
          "Any-resource matcher cannot declare a resource value.",
          "authority.resources.value",
        );
      }
    } else {
      validateRequiredString(
        resource.value,
        "authority.resources.value",
      );
    }

    if (
      resource.resourceType
      !== undefined
    ) {
      validateStructuralName(
        resource.resourceType,
        "authority.resources.resourceType",
      );
    }

    validateStringCollection(
      resource.evidenceIds,
      "authority.resources.evidenceIds",
    );

    identifiers.push(
      resource.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "authority.resources",
  );
}


/**
 * Validate constraints.
 */
function validateConstraints(
  value:
    unknown,
): asserts value is readonly IAMAuthorityConstraint[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw authorityError(
      "INVALID_IAM_AUTHORITY_CONSTRAINTS",
      "IAM authority constraints must be an array.",
      "authority.constraints",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const constraint
    of value
  ) {
    if (
      !isOrdinaryRecord(
        constraint,
      )
    ) {
      throw authorityError(
        "INVALID_IAM_AUTHORITY_CONSTRAINT",
        "IAM authority constraint must be an ordinary object.",
        "authority.constraints",
      );
    }

    validateRequiredString(
      constraint.id,
      "authority.constraints.id",
    );

    if (
      !isIAMAuthorityConstraintKind(
        constraint.kind,
      )
    ) {
      throw authorityError(
        "INVALID_IAM_AUTHORITY_CONSTRAINT_KIND",
        "IAM authority constraint has an unsupported kind.",
        "authority.constraints.kind",
      );
    }

    validateStructuralName(
      constraint.key,
      "authority.constraints.key",
    );

    if (
      !isIAMAuthorityConstraintMode(
        constraint.mode,
      )
    ) {
      throw authorityError(
        "INVALID_IAM_AUTHORITY_CONSTRAINT_MODE",
        "IAM authority constraint has an unsupported mode.",
        "authority.constraints.mode",
      );
    }

    validateStringCollection(
      constraint.values,
      "authority.constraints.values",
    );

    if (
      constraint.values.length === 0
    ) {
      throw authorityError(
        "EMPTY_IAM_AUTHORITY_CONSTRAINT",
        "IAM authority constraint requires at least one value.",
        "authority.constraints.values",
      );
    }

    if (
      typeof constraint.required
      !== "boolean"
    ) {
      throw authorityError(
        "INVALID_IAM_AUTHORITY_CONSTRAINT",
        "Authority constraint required flag must be boolean.",
        "authority.constraints.required",
      );
    }

    validateStringCollection(
      constraint.evidenceIds,
      "authority.constraints.evidenceIds",
    );

    validateStringCollection(
      constraint.unknowns,
      "authority.constraints.unknowns",
    );

    validateStringCollection(
      constraint.conflicts,
      "authority.constraints.conflicts",
    );

    identifiers.push(
      constraint.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "authority.constraints",
  );
}


/**
 * Validate cross-field semantics.
 */
function validateAuthoritySemantics(
  authority:
    IAMAuthority,
): void {
  if (
    authority.id
    === authority.identityId
  ) {
    throw authorityError(
      "AUTHORITY_IDENTITY_ID_COLLISION",
      "Authority record and receiving identity require distinct identifiers.",
      "authority.identityId",
    );
  }

  if (
    authority.source === "unknown"
    && authority.unknowns.length
    === 0
  ) {
    throw authorityError(
      "UNKNOWN_AUTHORITY_SOURCE_WITHOUT_UNKNOWN",
      "Unknown authority source requires an explicit unknown.",
      "authority.unknowns",
    );
  }

  const resourceIds =
    new Set(
      authority.resources.map(
        resource =>
          resource.id,
      ),
    );

  for (
    const action
    of authority.actions
  ) {
    const missingResources =
      action.resourceIds.filter(
        resourceId =>
          !resourceIds.has(
            resourceId,
          ),
      );

    if (
      missingResources.length > 0
    ) {
      throw authorityError(
        "ACTION_REFERENCES_UNKNOWN_RESOURCE",
        "Authority action references an undeclared resource.",
        "authority.actions.resourceIds",
        missingResources,
      );
    }

    const widenedScopes =
      action.scopes.filter(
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
      throw authorityError(
        "ACTION_SCOPE_OUTSIDE_AUTHORITY",
        "Action-level scope cannot widen the authority scope.",
        "authority.actions.scopes",
        widenedScopes,
      );
    }
  }

  if (
    !authority.delegable
    && authority.maximumDelegationDepth
    !== 0
  ) {
    throw authorityError(
      "NONDELEGABLE_AUTHORITY_WITH_DEPTH",
      "Non-delegable authority must have zero delegation depth.",
      "authority.maximumDelegationDepth",
    );
  }

  if (
    authority.delegable
    && authority.maximumDelegationDepth
    < 1
  ) {
    throw authorityError(
      "DELEGABLE_AUTHORITY_WITHOUT_DEPTH",
      "Delegable authority requires a positive delegation depth.",
      "authority.maximumDelegationDepth",
    );
  }

  if (
    authority.status === "active"
    && authority.effectiveAt
    === undefined
  ) {
    throw authorityError(
      "ACTIVE_AUTHORITY_WITHOUT_EFFECTIVE_TIME",
      "Active authority requires an effective timestamp.",
      "authority.effectiveAt",
    );
  }

  if (
    authority.status === "suspended"
    && (
      authority.suspendedAt
      === undefined
      || authority.suspensionReason
      === undefined
    )
  ) {
    throw authorityError(
      "SUSPENDED_AUTHORITY_WITHOUT_HISTORY",
      "Suspended authority requires a time and reason.",
      "authority",
    );
  }

  if (
    authority.status !== "suspended"
    && (
      authority.suspendedAt
      !== undefined
      || authority.suspensionReason
      !== undefined
    )
  ) {
    throw authorityError(
      "NONSUSPENDED_AUTHORITY_WITH_SUSPENSION",
      "Only suspended authority may carry suspension structure.",
      "authority",
    );
  }

  if (
    authority.status === "revoked"
    && (
      authority.revokedAt
      === undefined
      || authority.revocationReason
      === undefined
    )
  ) {
    throw authorityError(
      "REVOKED_AUTHORITY_WITHOUT_HISTORY",
      "Revoked authority requires a time and reason.",
      "authority",
    );
  }

  if (
    authority.status !== "revoked"
    && (
      authority.revokedAt
      !== undefined
      || authority.revocationReason
      !== undefined
    )
  ) {
    throw authorityError(
      "NONREVOKED_AUTHORITY_WITH_REVOCATION",
      "Only revoked authority may carry revocation structure.",
      "authority",
    );
  }

  if (
    authority.supersedes.includes(
      authority.id,
    )
    || authority.supersededBy
      .includes(
        authority.id,
      )
  ) {
    throw authorityError(
      "SELF_SUPERSESSION",
      "Authority cannot supersede itself.",
      "authority",
    );
  }

  assertNoOverlap(
    authority.supersedes,
    authority.supersededBy,
    "Authority cannot both supersede and be superseded by the same record.",
    "authority",
  );

  if (
    authority.status === "superseded"
    && authority.supersededBy.length
    === 0
  ) {
    throw authorityError(
      "SUPERSEDED_AUTHORITY_WITHOUT_SUCCESSOR",
      "Superseded authority must identify a successor.",
      "authority.supersededBy",
    );
  }

  if (
    authority.status !== "superseded"
    && authority.supersededBy.length
    > 0
  ) {
    throw authorityError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only superseded authority may identify a successor.",
      "authority.status",
    );
  }

  if (
    authority.effectiveAt
    !== undefined
    && Date.parse(
      authority.effectiveAt,
    ) < Date.parse(
      authority.createdAt,
    )
  ) {
    throw authorityError(
      "AUTHORITY_EFFECTIVE_BEFORE_CREATION",
      "Authority cannot become effective before creation.",
      "authority.effectiveAt",
    );
  }

  if (
    authority.expiresAt
    !== undefined
    && Date.parse(
      authority.expiresAt,
    ) <= Date.parse(
      authority.effectiveAt
      ?? authority.createdAt,
    )
  ) {
    throw authorityError(
      "INVALID_AUTHORITY_EXPIRATION",
      "Authority expiration must follow its effective boundary.",
      "authority.expiresAt",
    );
  }
}


/**
 * Match a resource deterministically.
 */
function matchesResource(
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
 * Freeze a match result.
 */
function freezeMatchResult(
  value:
    IAMAuthorityMatchResult,
): IAMAuthorityMatchResult {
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

    unsatisfiedConstraintIds:
      frozenStrings(
        value.unsatisfiedConstraintIds,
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
 * Validate attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is IAMAuthorityAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw authorityError(
      "INVALID_IAM_AUTHORITY_ATTRIBUTION",
      "Authority attribution must be an ordinary object.",
      "authority.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "authority.attribution.observerContextId",
  );

  if (
    value.operationId !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "authority.attribution.operationId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "authority.attribution.contextId",
    );
  }

  if (
    value.providerId !== undefined
  ) {
    validateStructuralName(
      value.providerId,
      "authority.attribution.providerId",
    );
  }
}


/**
 * Freeze attribution.
 */
function freezeAttribution(
  value:
    IAMAuthorityAttribution,
): IAMAuthorityAttribution {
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
 * Authority error vocabulary.
 */
export type IAMAuthorityErrorCode =
  | "INVALID_IAM_AUTHORITY_INPUT"
  | "INVALID_IAM_AUTHORITY"
  | "INVALID_IAM_AUTHORITY_TYPE"
  | "INVALID_IAM_AUTHORITY_ATTRIBUTION"
  | "INVALID_IAM_AUTHORITY_STATUS"
  | "INVALID_IAM_AUTHORITY_EFFECT"
  | "INVALID_IAM_AUTHORITY_SOURCE"
  | "INVALID_IAM_AUTHORITY_ISSUER"
  | "EMPTY_IAM_AUTHORITY_ACTIONS"
  | "INVALID_IAM_AUTHORITY_ACTION"
  | "INVALID_IAM_AUTHORITY_RESOURCES"
  | "INVALID_IAM_AUTHORITY_RESOURCE"
  | "INVALID_IAM_AUTHORITY_RESOURCE_MATCH"
  | "ANY_RESOURCE_WITH_VALUE"
  | "INVALID_IAM_AUTHORITY_CONSTRAINTS"
  | "INVALID_IAM_AUTHORITY_CONSTRAINT"
  | "INVALID_IAM_AUTHORITY_CONSTRAINT_KIND"
  | "INVALID_IAM_AUTHORITY_CONSTRAINT_MODE"
  | "EMPTY_IAM_AUTHORITY_CONSTRAINT"
  | "AUTHORITY_IDENTITY_ID_COLLISION"
  | "UNKNOWN_AUTHORITY_SOURCE_WITHOUT_UNKNOWN"
  | "ACTION_REFERENCES_UNKNOWN_RESOURCE"
  | "ACTION_SCOPE_OUTSIDE_AUTHORITY"
  | "NONDELEGABLE_AUTHORITY_WITH_DEPTH"
  | "DELEGABLE_AUTHORITY_WITHOUT_DEPTH"
  | "ACTIVE_AUTHORITY_WITHOUT_EFFECTIVE_TIME"
  | "SUSPENDED_AUTHORITY_WITHOUT_HISTORY"
  | "NONSUSPENDED_AUTHORITY_WITH_SUSPENSION"
  | "REVOKED_AUTHORITY_WITHOUT_HISTORY"
  | "NONREVOKED_AUTHORITY_WITH_REVOCATION"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_AUTHORITY_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "AUTHORITY_EFFECTIVE_BEFORE_CREATION"
  | "INVALID_AUTHORITY_EXPIRATION"
  | "INVALID_IAM_AUTHORITY_TIMESTAMP"
  | "INVALID_IAM_AUTHORITY_VALUE"
  | "INVALID_IAM_AUTHORITY_COUNT"
  | "DUPLICATE_IAM_AUTHORITY_VALUE"
  | "OVERLAPPING_IAM_AUTHORITY_VALUES";


export interface IAMAuthorityErrorOptions {
  readonly code:
    IAMAuthorityErrorCode;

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
 * Canonical authority structural failure.
 */
export class IAMAuthorityError
  extends Error {

  readonly code:
    IAMAuthorityErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      IAMAuthorityErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "IAMAuthorityError";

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
 * Construct bounded authority error.
 */
function authorityError(
  code:
    IAMAuthorityErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): IAMAuthorityError {
  return new IAMAuthorityError({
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
 * Validate a non-negative integer.
 */
function validateNonNegativeInteger(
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
    || value < 0
  ) {
    throw authorityError(
      "INVALID_IAM_AUTHORITY_COUNT",
      `${path} must be a non-negative safe integer.`,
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
    throw authorityError(
      "INVALID_IAM_AUTHORITY_VALUE",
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
    throw authorityError(
      "INVALID_IAM_AUTHORITY_VALUE",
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
    throw authorityError(
      "INVALID_IAM_AUTHORITY_VALUE",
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
    throw authorityError(
      "INVALID_IAM_AUTHORITY_TIMESTAMP",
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
    throw authorityError(
      "DUPLICATE_IAM_AUTHORITY_VALUE",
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
    throw authorityError(
      "OVERLAPPING_IAM_AUTHORITY_VALUES",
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
 * Freeze ordinary authority-owned values.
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
