/**
 * NIMMS / SAI
 * Canonical structural supersession.
 *
 * A Supersession records that one or more explicit successor structures
 * replace one or more explicit predecessor structures for a declared
 * purpose and scope.
 *
 * Supersession preserves both sides:
 *
 *   predecessor structure
 *       +
 *   successor structure
 *       +
 *   reason, scope, evidence, and attribution
 *       ↓
 *   Supersession
 *
 * It records:
 *
 *   - the structures being superseded;
 *   - the structures that supersede them;
 *   - the reason and declared scope;
 *   - whether replacement is complete or partial;
 *   - optional transition and branch attribution;
 *   - evidence, conflicts, unknowns, and conditions;
 *   - observer, operation, context, and temporal attribution;
 *   - optional integrity metadata.
 *
 * It does NOT:
 *
 *   - mutate a predecessor;
 *   - mutate a successor;
 *   - delete historical structure;
 *   - rewrite lineage;
 *   - prove the successor correct;
 *   - prove the predecessor false;
 *   - infer causation;
 *   - infer authority;
 *   - apply a transition;
 *   - select a branch;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   superseded       != erased
 *   successor        != truth
 *   predecessor      != falsehood
 *   replacement      != derivation
 *   replacement      != equivalence
 *   later            != better
 *   applied          != persisted
 *   partial          != complete
 *   scoped           != global
 *   authority cited  != authority verified
 */

import type {
  SaiRecordType,
} from "../vocabulary";

import {
  isSaiRecordType,
} from "../vocabulary";

import type {
  LineageAttribution,
  LineageIntegrity,
  LineageReference,
} from "./lineage";

import {
  assertLineageReference,
  isLineageIntegrityAlgorithm,
} from "./lineage";


/**
 * Structural discriminator.
 *
 * Supersession is lineage context rather than a canonical SaiRecord.
 */
export const SUPERSESSION_TYPE =
  "lineage-supersession" as const;


/**
 * Supersession identity.
 */
export type SupersessionId =
  string;


/**
 * Supersession lifecycle.
 *
 * `declared`
 *     Supersession has been explicitly described but is not represented
 *     as effective.
 *
 * `effective`
 *     Supersession is represented as currently effective.
 *
 * `revoked`
 *     The supersession relationship was explicitly revoked.
 *
 * `superseded`
 *     A later supersession record replaced this representation.
 *
 * `historical`
 *     The supersession remains as attributable history.
 *
 * Lifecycle describes this relationship only. It does not mutate or
 * delete referenced structures.
 */
export const SUPERSESSION_STATUSES =
  Object.freeze([
    "declared",
    "effective",
    "revoked",
    "superseded",
    "historical",
  ] as const);


export type SupersessionStatus =
  typeof SUPERSESSION_STATUSES[number];


/**
 * Why supersession was declared.
 *
 * Reasons describe the asserted structural motivation. They do not prove
 * that supersession was necessary, correct, or authorized.
 */
export const SUPERSESSION_REASONS =
  Object.freeze([
    "correction",
    "revision",
    "refinement",
    "replacement",
    "consolidation",
    "resolution",
    "stabilization",
    "policy-change",
    "regime-change",
    "expiration",
    "retirement",
    "migration",
    "deprecation",
    "manual",
    "unknown",
  ] as const);


export type SupersessionReason =
  typeof SUPERSESSION_REASONS[number];


/**
 * Completeness of replacement.
 *
 * `complete`
 *     Successor structures replace each predecessor across the complete
 *     declared scope.
 *
 * `partial`
 *     Successor structures replace only part of the declared predecessor
 *     scope.
 *
 * `conditional`
 *     Replacement applies only when explicit conditions hold.
 *
 * `unknown`
 *     Available structure cannot determine replacement completeness.
 */
export const SUPERSESSION_MODES =
  Object.freeze([
    "complete",
    "partial",
    "conditional",
    "unknown",
  ] as const);


export type SupersessionMode =
  typeof SUPERSESSION_MODES[number];


/**
 * Structural domain in which supersession applies.
 *
 * Scope remains explicit so replacement cannot silently become global.
 */
export const SUPERSESSION_SCOPE_KINDS =
  Object.freeze([
    "record",
    "lineage",
    "branch",
    "transition",
    "regime",
    "consequence",
    "operation",
    "context",
    "external",
  ] as const);


export type SupersessionScopeKind =
  typeof SUPERSESSION_SCOPE_KINDS[number];


/**
 * One predecessor or successor endpoint.
 *
 * The canonical LineageReference remains the shared reference grammar.
 * `recordType` is therefore already available when the reference kind is
 * "record".
 */
export interface SupersessionEndpoint {
  readonly reference:
    LineageReference;

  /**
   * Structural portion represented by this endpoint.
   *
   * Paths are attribution only. This module does not dereference them.
   */
  readonly paths:
    readonly string[];
}


/**
 * Partial endpoint accepted by createSupersession().
 */
export interface CreateSupersessionEndpointInput {
  readonly reference:
    LineageReference;

  readonly paths?:
    readonly string[];
}


/**
 * Explicit supersession scope.
 */
export interface SupersessionScope {
  readonly kind:
    SupersessionScopeKind;

  /**
   * Optional canonical type when the scope applies to SAI records.
   */
  readonly recordType?:
    SaiRecordType;

  /**
   * Structural paths covered by the supersession.
   *
   * An empty collection means the complete declared object scope rather
   * than an inferred global scope.
   */
  readonly paths:
    readonly string[];

  readonly branchIds:
    readonly string[];

  readonly contextIds:
    readonly string[];
}


/**
 * Partial scope accepted by the factory.
 */
export interface CreateSupersessionScopeInput {
  readonly kind:
    SupersessionScopeKind;

  readonly recordType?:
    SaiRecordType;

  readonly paths?:
    readonly string[];

  readonly branchIds?:
    readonly string[];

  readonly contextIds?:
    readonly string[];
}


/**
 * Optional authority attribution.
 *
 * This records a declared authority reference only. The lineage layer
 * does not verify that authority.
 */
export interface SupersessionAuthority {
  readonly authorityId:
    string;

  readonly role?:
    string;

  readonly decisionId?:
    string;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Partial authority input accepted by the factory.
 */
export interface CreateSupersessionAuthorityInput {
  readonly authorityId:
    string;

  readonly role?:
    string;

  readonly decisionId?:
    string;

  readonly evidenceIds?:
    readonly string[];
}


/**
 * Canonical immutable supersession relationship.
 */
export interface Supersession {
  readonly id:
    SupersessionId;

  readonly type:
    typeof SUPERSESSION_TYPE;

  readonly status:
    SupersessionStatus;

  readonly reason:
    SupersessionReason;

  readonly mode:
    SupersessionMode;

  readonly predecessors:
    readonly SupersessionEndpoint[];

  readonly successors:
    readonly SupersessionEndpoint[];

  readonly scope:
    SupersessionScope;

  /**
   * Transition that records or applies the replacement, when available.
   */
  readonly transitionId?:
    string;

  /**
   * Branch on which the supersession is effective, when scoped.
   */
  readonly branchId?:
    string;

  readonly rationale:
    string;

  readonly conditions:
    readonly string[];

  readonly evidenceIds:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly labels:
    readonly string[];

  readonly authority?:
    SupersessionAuthority;

  readonly attribution:
    LineageAttribution;

  readonly integrity?:
    LineageIntegrity;

  readonly declaredAt:
    string;

  /**
   * Required when status is effective.
   */
  readonly effectiveAt?:
    string;

  /**
   * Required when status is revoked.
   */
  readonly revokedAt?:
    string;

  /**
   * Required when status is revoked.
   */
  readonly revocationReason?:
    string;

  /**
   * Earlier supersession records replaced by this record.
   */
  readonly supersedes:
    readonly SupersessionId[];

  /**
   * Later supersession records replacing this representation.
   */
  readonly supersededBy:
    readonly SupersessionId[];
}


/**
 * Input accepted by createSupersession().
 */
export interface CreateSupersessionInput {
  readonly id:
    SupersessionId;

  readonly status?:
    SupersessionStatus;

  readonly reason:
    SupersessionReason;

  readonly mode:
    SupersessionMode;

  readonly predecessors:
    readonly CreateSupersessionEndpointInput[];

  readonly successors:
    readonly CreateSupersessionEndpointInput[];

  readonly scope:
    CreateSupersessionScopeInput;

  readonly transitionId?:
    string;

  readonly branchId?:
    string;

  readonly rationale:
    string;

  readonly conditions?:
    readonly string[];

  readonly evidenceIds?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly labels?:
    readonly string[];

  readonly authority?:
    CreateSupersessionAuthorityInput;

  readonly attribution:
    LineageAttribution;

  readonly integrity?:
    LineageIntegrity;

  readonly declaredAt:
    string;

  readonly effectiveAt?:
    string;

  readonly revokedAt?:
    string;

  readonly revocationReason?:
    string;

  readonly supersedes?:
    readonly SupersessionId[];

  readonly supersededBy?:
    readonly SupersessionId[];
}


/**
 * Result of projecting supersession onto immutable endpoint identities.
 *
 * This does not mutate the referenced records. It provides the exact
 * relationship information a repository or composition layer may use to
 * construct new historical representations.
 */
export interface SupersessionProjection {
  readonly supersessionId:
    SupersessionId;

  readonly predecessorIds:
    readonly string[];

  readonly successorIds:
    readonly string[];

  readonly effective:
    boolean;

  readonly effectiveAt?:
    string;
}


/**
 * Create one canonical immutable supersession relationship.
 *
 * The factory validates and preserves the relationship only. It does not
 * modify predecessor or successor records.
 */
export function createSupersession(
  input:
    CreateSupersessionInput,
): Supersession {
  validateCreateSupersessionInput(
    input,
  );

  const predecessors =
    Object.freeze(
      input.predecessors.map(
        endpoint =>
          freezeEndpoint(
            endpoint,
          ),
      ),
    );

  const successors =
    Object.freeze(
      input.successors.map(
        endpoint =>
          freezeEndpoint(
            endpoint,
          ),
      ),
    );

  const scope =
    Object.freeze({
      kind:
        input.scope.kind,

      ...(input.scope.recordType
        !== undefined
        ? {
            recordType:
              input.scope.recordType,
          }
        : {}),

      paths:
        frozenStrings(
          input.scope.paths
          ?? [],
        ),

      branchIds:
        frozenStrings(
          input.scope.branchIds
          ?? [],
        ),

      contextIds:
        frozenStrings(
          input.scope.contextIds
          ?? [],
        ),
    });

  const authority =
    input.authority !== undefined
      ? freezeAuthority(
          input.authority,
        )
      : undefined;

  const supersession:
    Supersession = {
      id:
        input.id,

      type:
        SUPERSESSION_TYPE,

      status:
        input.status
        ?? "declared",

      reason:
        input.reason,

      mode:
        input.mode,

      predecessors,

      successors,

      scope,

      ...(input.transitionId
        !== undefined
        ? {
            transitionId:
              input.transitionId,
          }
        : {}),

      ...(input.branchId
        !== undefined
        ? {
            branchId:
              input.branchId,
          }
        : {}),

      rationale:
        input.rationale,

      conditions:
        frozenStrings(
          input.conditions
          ?? [],
        ),

      evidenceIds:
        uniqueStrings([
          ...(input.evidenceIds
            ?? []),

          ...predecessors.flatMap(
            endpoint =>
              endpoint.reference
                .evidenceIds,
          ),

          ...successors.flatMap(
            endpoint =>
              endpoint.reference
                .evidenceIds,
          ),

          ...(
            authority?.evidenceIds
            ?? []
          ),
        ]),

      conflicts:
        frozenStrings(
          input.conflicts
          ?? [],
        ),

      unknowns:
        frozenStrings(
          input.unknowns
          ?? [],
        ),

      labels:
        frozenStrings(
          input.labels
          ?? [],
        ),

      ...(authority !== undefined
        ? {
            authority,
          }
        : {}),

      attribution:
        freezeAttribution(
          input.attribution,
        ),

      ...(input.integrity
        !== undefined
        ? {
            integrity:
              freezeIntegrity(
                input.integrity,
              ),
          }
        : {}),

      declaredAt:
        input.declaredAt,

      ...(input.effectiveAt
        !== undefined
        ? {
            effectiveAt:
              input.effectiveAt,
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

  assertSupersession(
    supersession,
  );

  return deepFreeze(
    supersession,
  );
}


/**
 * Create a new immutable effective representation.
 *
 * The supplied supersession remains unchanged.
 */
export function activateSupersession(
  supersession:
    Supersession,

  effectiveAt:
    string,
): Supersession {
  assertSupersession(
    supersession,
  );

  validateTimestamp(
    effectiveAt,
    "supersession.effectiveAt",
  );

  if (
    supersession.status
    !== "declared"
  ) {
    throw supersessionError(
      "SUPERSESSION_NOT_ACTIVATABLE",
      "Only a declared supersession may become effective.",
      "supersession.status",
      [
        supersession.id,
      ],
    );
  }

  return createSupersession({
    ...copySupersessionInput(
      supersession,
    ),

    status:
      "effective",

    effectiveAt,

    revokedAt:
      undefined,

    revocationReason:
      undefined,
  });
}


/**
 * Create a new immutable revoked representation.
 *
 * Revocation ends this supersession relationship. It does not delete the
 * relationship or automatically restore predecessor structures.
 */
export function revokeSupersession(
  supersession:
    Supersession,

  reason:
    string,

  revokedAt:
    string,
): Supersession {
  assertSupersession(
    supersession,
  );

  validateRequiredString(
    reason,
    "supersession.revocationReason",
  );

  validateTimestamp(
    revokedAt,
    "supersession.revokedAt",
  );

  if (
    supersession.status
    !== "effective"
  ) {
    throw supersessionError(
      "SUPERSESSION_NOT_REVOCABLE",
      "Only an effective supersession may be revoked.",
      "supersession.status",
      [
        supersession.id,
      ],
    );
  }

  return createSupersession({
    ...copySupersessionInput(
      supersession,
    ),

    status:
      "revoked",

    effectiveAt:
      supersession.effectiveAt,

    revokedAt,

    revocationReason:
      reason,
  });
}


/**
 * Project the relationship into immutable endpoint identities.
 *
 * This is intentionally not named "apply". The function does not mutate
 * or persist any endpoint.
 */
export function projectSupersession(
  supersession:
    Supersession,
): SupersessionProjection {
  assertSupersession(
    supersession,
  );

  return Object.freeze({
    supersessionId:
      supersession.id,

    predecessorIds:
      Object.freeze(
        supersession.predecessors
          .map(
            endpoint =>
              endpoint.reference.id,
          ),
      ),

    successorIds:
      Object.freeze(
        supersession.successors
          .map(
            endpoint =>
              endpoint.reference.id,
          ),
      ),

    effective:
      supersession.status
      === "effective",

    ...(supersession.effectiveAt
      !== undefined
      ? {
          effectiveAt:
            supersession.effectiveAt,
        }
      : {}),
  });
}


/**
 * Validate a supersession crossing serialization, repository,
 * composition, or test boundaries.
 */
export function assertSupersession(
  value:
    unknown,
): asserts value is Supersession {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw supersessionError(
      "INVALID_SUPERSESSION",
      "Supersession must be an ordinary object.",
    );
  }

  if (
    value.type !== SUPERSESSION_TYPE
  ) {
    throw supersessionError(
      "INVALID_SUPERSESSION_TYPE",
      "Supersession has an invalid type discriminator.",
      "supersession.type",
    );
  }

  validateRequiredString(
    value.id,
    "supersession.id",
  );

  if (
    !isSupersessionStatus(
      value.status,
    )
  ) {
    throw supersessionError(
      "INVALID_SUPERSESSION_STATUS",
      "Supersession has an unsupported lifecycle status.",
      "supersession.status",
    );
  }

  if (
    !isSupersessionReason(
      value.reason,
    )
  ) {
    throw supersessionError(
      "INVALID_SUPERSESSION_REASON",
      "Supersession has an unsupported reason.",
      "supersession.reason",
    );
  }

  if (
    !isSupersessionMode(
      value.mode,
    )
  ) {
    throw supersessionError(
      "INVALID_SUPERSESSION_MODE",
      "Supersession has an unsupported replacement mode.",
      "supersession.mode",
    );
  }

  validateEndpoints(
    value.predecessors,
    "supersession.predecessors",
  );

  validateEndpoints(
    value.successors,
    "supersession.successors",
  );

  validateScope(
    value.scope,
  );

  if (
    value.transitionId !== undefined
  ) {
    validateRequiredString(
      value.transitionId,
      "supersession.transitionId",
    );
  }

  if (
    value.branchId !== undefined
  ) {
    validateRequiredString(
      value.branchId,
      "supersession.branchId",
    );
  }

  validateRequiredString(
    value.rationale,
    "supersession.rationale",
  );

  validateStringCollection(
    value.conditions,
    "supersession.conditions",
  );

  validateStringCollection(
    value.evidenceIds,
    "supersession.evidenceIds",
  );

  validateStringCollection(
    value.conflicts,
    "supersession.conflicts",
  );

  validateStringCollection(
    value.unknowns,
    "supersession.unknowns",
  );

  validateStringCollection(
    value.labels,
    "supersession.labels",
  );

  if (
    value.authority !== undefined
  ) {
    validateAuthority(
      value.authority,
    );
  }

  validateAttribution(
    value.attribution,
  );

  if (
    value.integrity !== undefined
  ) {
    validateIntegrity(
      value.integrity,
      "supersession.integrity",
    );
  }

  validateTimestamp(
    value.declaredAt,
    "supersession.declaredAt",
  );

  if (
    value.effectiveAt !== undefined
  ) {
    validateTimestamp(
      value.effectiveAt,
      "supersession.effectiveAt",
    );
  }

  if (
    value.revokedAt !== undefined
  ) {
    validateTimestamp(
      value.revokedAt,
      "supersession.revokedAt",
    );
  }

  if (
    value.revocationReason
    !== undefined
  ) {
    validateRequiredString(
      value.revocationReason,
      "supersession.revocationReason",
    );
  }

  validateStringCollection(
    value.supersedes,
    "supersession.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "supersession.supersededBy",
  );

  validateSupersessionSemantics(
    value as unknown as
      Supersession,
  );
}


/**
 * Non-throwing supersession guard.
 */
export function isSupersession(
  value:
    unknown,
): value is Supersession {
  try {
    assertSupersession(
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
export function isSupersessionStatus(
  value:
    unknown,
): value is SupersessionStatus {
  return includesString(
    SUPERSESSION_STATUSES,
    value,
  );
}


export function isSupersessionReason(
  value:
    unknown,
): value is SupersessionReason {
  return includesString(
    SUPERSESSION_REASONS,
    value,
  );
}


export function isSupersessionMode(
  value:
    unknown,
): value is SupersessionMode {
  return includesString(
    SUPERSESSION_MODES,
    value,
  );
}


export function isSupersessionScopeKind(
  value:
    unknown,
): value is SupersessionScopeKind {
  return includesString(
    SUPERSESSION_SCOPE_KINDS,
    value,
  );
}


/**
 * Return whether a structure is explicitly superseded.
 *
 * This checks direct endpoints only. It does not traverse a lineage
 * repository or infer transitive supersession.
 */
export function supersedesStructure(
  supersession:
    Supersession,

  identifier:
    string,
): boolean {
  assertSupersession(
    supersession,
  );

  validateRequiredString(
    identifier,
    "superseded structure identifier",
  );

  return supersession.predecessors
    .some(
      endpoint =>
        endpoint.reference.id
        === identifier,
    );
}


/**
 * Return whether a structure is an explicit successor.
 */
export function succeedsStructure(
  supersession:
    Supersession,

  identifier:
    string,
): boolean {
  assertSupersession(
    supersession,
  );

  validateRequiredString(
    identifier,
    "successor structure identifier",
  );

  return supersession.successors
    .some(
      endpoint =>
        endpoint.reference.id
        === identifier,
    );
}


/**
 * Return whether the supersession is currently represented as effective.
 *
 * This answers relationship lifecycle only. It does not verify
 * persistence, authority, or external execution.
 */
export function isEffectiveSupersession(
  supersession:
    Supersession,
): boolean {
  assertSupersession(
    supersession,
  );

  return supersession.status
    === "effective";
}


/**
 * Validate factory input through the canonical assertion boundary.
 */
function validateCreateSupersessionInput(
  input:
    CreateSupersessionInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw supersessionError(
      "INVALID_SUPERSESSION_INPUT",
      "Supersession input must be an ordinary object.",
    );
  }

  const normalized:
    Supersession = {
      id:
        input.id,

      type:
        SUPERSESSION_TYPE,

      status:
        input.status
        ?? "declared",

      reason:
        input.reason,

      mode:
        input.mode,

      predecessors:
        input.predecessors.map(
          endpoint => ({
            reference:
              endpoint.reference,

            paths:
              endpoint.paths
              ?? [],
          }),
        ),

      successors:
        input.successors.map(
          endpoint => ({
            reference:
              endpoint.reference,

            paths:
              endpoint.paths
              ?? [],
          }),
        ),

      scope: {
        kind:
          input.scope.kind,

        ...(input.scope.recordType
          !== undefined
          ? {
              recordType:
                input.scope.recordType,
            }
          : {}),

        paths:
          input.scope.paths
          ?? [],

        branchIds:
          input.scope.branchIds
          ?? [],

        contextIds:
          input.scope.contextIds
          ?? [],
      },

      ...(input.transitionId
        !== undefined
        ? {
            transitionId:
              input.transitionId,
          }
        : {}),

      ...(input.branchId
        !== undefined
        ? {
            branchId:
              input.branchId,
          }
        : {}),

      rationale:
        input.rationale,

      conditions:
        input.conditions
        ?? [],

      evidenceIds:
        input.evidenceIds
        ?? [],

      conflicts:
        input.conflicts
        ?? [],

      unknowns:
        input.unknowns
        ?? [],

      labels:
        input.labels
        ?? [],

      ...(input.authority
        !== undefined
        ? {
            authority: {
              authorityId:
                input.authority
                  .authorityId,

              ...(input.authority.role
                !== undefined
                ? {
                    role:
                      input.authority.role,
                  }
                : {}),

              ...(input.authority
                .decisionId
                !== undefined
                ? {
                    decisionId:
                      input.authority
                        .decisionId,
                  }
                : {}),

              evidenceIds:
                input.authority
                  .evidenceIds
                ?? [],
            },
          }
        : {}),

      attribution:
        input.attribution,

      ...(input.integrity
        !== undefined
        ? {
            integrity:
              input.integrity,
          }
        : {}),

      declaredAt:
        input.declaredAt,

      ...(input.effectiveAt
        !== undefined
        ? {
            effectiveAt:
              input.effectiveAt,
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

  assertSupersession(
    normalized,
  );
}


/**
 * Validate predecessor or successor endpoints.
 */
function validateEndpoints(
  value:
    unknown,

  path:
    string,
): asserts value is readonly SupersessionEndpoint[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw supersessionError(
      "EMPTY_SUPERSESSION_ENDPOINTS",
      `${path} requires at least one endpoint.`,
      path,
    );
  }

  const keys:
    string[] = [];

  for (
    const endpoint
    of value
  ) {
    if (
      !isOrdinaryRecord(
        endpoint,
      )
    ) {
      throw supersessionError(
        "INVALID_SUPERSESSION_ENDPOINT",
        "Supersession endpoint must be an ordinary object.",
        path,
      );
    }

    assertLineageReference(
      endpoint.reference,
    );

    validateStructuralPathCollection(
      endpoint.paths,
      `${path}.paths`,
    );

    const reference =
      endpoint.reference as
        LineageReference;

    keys.push(
      [
        reference.kind,
        reference.id,
        reference.recordType
        ?? "",
        reference.branchId
        ?? "",
      ].join(
        "::",
      ),
    );
  }

  assertUniqueStrings(
    keys,
    path,
  );
}


/**
 * Validate declared supersession scope.
 */
function validateScope(
  value:
    unknown,
): asserts value is SupersessionScope {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw supersessionError(
      "INVALID_SUPERSESSION_SCOPE",
      "Supersession scope must be an ordinary object.",
      "supersession.scope",
    );
  }

  if (
    !isSupersessionScopeKind(
      value.kind,
    )
  ) {
    throw supersessionError(
      "INVALID_SUPERSESSION_SCOPE_KIND",
      "Supersession scope has an unsupported kind.",
      "supersession.scope.kind",
    );
  }

  if (
    value.recordType !== undefined
    && !isSaiRecordType(
      value.recordType,
    )
  ) {
    throw supersessionError(
      "INVALID_SUPERSESSION_RECORD_TYPE",
      "Supersession scope has an unsupported record type.",
      "supersession.scope.recordType",
    );
  }

  if (
    value.kind === "record"
    && value.recordType === undefined
  ) {
    throw supersessionError(
      "RECORD_SCOPE_WITHOUT_TYPE",
      "Record supersession scope requires a canonical record type.",
      "supersession.scope.recordType",
    );
  }

  if (
    value.kind !== "record"
    && value.recordType !== undefined
  ) {
    throw supersessionError(
      "NONRECORD_SCOPE_WITH_RECORD_TYPE",
      "Only record supersession scope may declare a record type.",
      "supersession.scope.recordType",
    );
  }

  validateStructuralPathCollection(
    value.paths,
    "supersession.scope.paths",
  );

  validateStringCollection(
    value.branchIds,
    "supersession.scope.branchIds",
  );

  validateStringCollection(
    value.contextIds,
    "supersession.scope.contextIds",
  );
}


/**
 * Validate declared authority attribution.
 */
function validateAuthority(
  value:
    unknown,
): asserts value is SupersessionAuthority {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw supersessionError(
      "INVALID_SUPERSESSION_AUTHORITY",
      "Supersession authority must be an ordinary object.",
      "supersession.authority",
    );
  }

  validateRequiredString(
    value.authorityId,
    "supersession.authority.authorityId",
  );

  if (
    value.role !== undefined
  ) {
    validateRequiredString(
      value.role,
      "supersession.authority.role",
    );
  }

  if (
    value.decisionId !== undefined
  ) {
    validateRequiredString(
      value.decisionId,
      "supersession.authority.decisionId",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "supersession.authority.evidenceIds",
  );
}


/**
 * Validate observer/context attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is LineageAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw supersessionError(
      "INVALID_SUPERSESSION_ATTRIBUTION",
      "Supersession attribution must be an ordinary object.",
      "supersession.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "supersession.attribution.observerContextId",
  );

  if (
    value.operationId !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "supersession.attribution.operationId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "supersession.attribution.contextId",
    );
  }
}


/**
 * Validate optional integrity metadata.
 */
function validateIntegrity(
  value:
    unknown,

  path:
    string,
): asserts value is LineageIntegrity {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw supersessionError(
      "INVALID_SUPERSESSION_INTEGRITY",
      "Supersession integrity metadata must be an ordinary object.",
      path,
    );
  }

  if (
    !isLineageIntegrityAlgorithm(
      value.algorithm,
    )
  ) {
    throw supersessionError(
      "INVALID_SUPERSESSION_INTEGRITY_ALGORITHM",
      "Supersession integrity metadata has an unsupported algorithm.",
      `${path}.algorithm`,
    );
  }

  validateRequiredString(
    value.digest,
    `${path}.digest`,
  );

  const expectedLength =
    value.algorithm === "sha256"
      ? 64
      : value.algorithm === "sha384"
        ? 96
        : 128;

  if (
    !new RegExp(
      `^[A-Fa-f0-9]{${expectedLength}}$`,
    ).test(
      value.digest as string,
    )
  ) {
    throw supersessionError(
      "INVALID_SUPERSESSION_INTEGRITY_DIGEST",
      "Supersession integrity digest does not match the declared algorithm.",
      `${path}.digest`,
    );
  }
}


/**
 * Validate cross-field supersession semantics.
 */
function validateSupersessionSemantics(
  supersession:
    Supersession,
): void {
  const predecessorIds =
    supersession.predecessors
      .map(
        endpoint =>
          endpoint.reference.id,
      );

  const successorIds =
    supersession.successors
      .map(
        endpoint =>
          endpoint.reference.id,
      );

  assertNoOverlap(
    predecessorIds,
    successorIds,
    "A structure cannot be both predecessor and successor in the same supersession.",
    "supersession",
  );

  if (
    supersession.supersedes.includes(
      supersession.id,
    )
    || supersession.supersededBy
      .includes(
        supersession.id,
      )
  ) {
    throw supersessionError(
      "SELF_SUPERSESSION",
      "A supersession record cannot supersede itself.",
      "supersession",
      [
        supersession.id,
      ],
    );
  }

  assertNoOverlap(
    supersession.supersedes,
    supersession.supersededBy,
    "A supersession record cannot both supersede and be superseded by the same supersession record.",
    "supersession",
  );

  if (
    supersession.mode
    === "conditional"
    && supersession.conditions
      .length === 0
  ) {
    throw supersessionError(
      "CONDITIONAL_SUPERSESSION_WITHOUT_CONDITION",
      "Conditional supersession requires at least one explicit condition.",
      "supersession.conditions",
    );
  }

  if (
    supersession.mode === "unknown"
    && supersession.unknowns
      .length === 0
  ) {
    throw supersessionError(
      "UNKNOWN_SUPERSESSION_WITHOUT_UNKNOWN",
      "Unknown supersession mode requires an explicit unknown.",
      "supersession.unknowns",
    );
  }

  if (
    supersession.reason === "unknown"
    && supersession.unknowns
      .length === 0
  ) {
    throw supersessionError(
      "UNKNOWN_REASON_WITHOUT_UNKNOWN",
      "Unknown supersession reason requires an explicit unknown.",
      "supersession.unknowns",
    );
  }

  if (
    supersession.mode === "complete"
    && (
      supersession.predecessors.some(
        endpoint =>
          endpoint.paths.length > 0,
      )
      || supersession.successors.some(
        endpoint =>
          endpoint.paths.length > 0,
      )
    )
  ) {
    throw supersessionError(
      "COMPLETE_SUPERSESSION_WITH_ENDPOINT_PATHS",
      "Complete supersession cannot narrow individual endpoints with structural paths.",
      "supersession",
    );
  }

  if (
    supersession.mode === "partial"
    && supersession.scope.paths
      .length === 0
    && supersession.predecessors.every(
      endpoint =>
        endpoint.paths.length === 0,
    )
    && supersession.successors.every(
      endpoint =>
        endpoint.paths.length === 0,
    )
  ) {
    throw supersessionError(
      "PARTIAL_SUPERSESSION_WITHOUT_PATH",
      "Partial supersession requires an explicit structural path.",
      "supersession.scope.paths",
    );
  }

  if (
    supersession.branchId !== undefined
    && supersession.scope.branchIds
      .length > 0
    && !supersession.scope.branchIds
      .includes(
        supersession.branchId,
      )
  ) {
    throw supersessionError(
      "SUPERSESSION_BRANCH_OUTSIDE_SCOPE",
      "Supersession branch must be included in the declared branch scope.",
      "supersession.branchId",
      [
        supersession.branchId,
      ],
    );
  }

  if (
    supersession.status === "effective"
  ) {
    if (
      supersession.effectiveAt
      === undefined
    ) {
      throw supersessionError(
        "EFFECTIVE_SUPERSESSION_WITHOUT_TIMESTAMP",
        "Effective supersession requires an effective timestamp.",
        "supersession.effectiveAt",
      );
    }

    if (
      supersession.revokedAt
      !== undefined
      || supersession.revocationReason
      !== undefined
    ) {
      throw supersessionError(
        "EFFECTIVE_SUPERSESSION_WITH_REVOCATION",
        "Effective supersession cannot carry revocation structure.",
        "supersession",
      );
    }
  } else if (
    supersession.status === "revoked"
  ) {
    if (
      supersession.effectiveAt
      === undefined
      || supersession.revokedAt
      === undefined
      || supersession.revocationReason
      === undefined
    ) {
      throw supersessionError(
        "REVOKED_SUPERSESSION_WITHOUT_HISTORY",
        "Revoked supersession requires effective time, revocation time, and reason.",
        "supersession",
      );
    }
  } else if (
    supersession.effectiveAt
    !== undefined
    || supersession.revokedAt
    !== undefined
    || supersession.revocationReason
    !== undefined
  ) {
    throw supersessionError(
      "INACTIVE_SUPERSESSION_WITH_LIFECYCLE_TIMES",
      "Declared, superseded, or historical supersession cannot carry active or revoked lifecycle timestamps.",
      "supersession",
    );
  }

  if (
    supersession.status === "superseded"
    && supersession.supersededBy
      .length === 0
  ) {
    throw supersessionError(
      "SUPERSEDED_RELATIONSHIP_WITHOUT_SUCCESSOR",
      "A superseded relationship must identify its successor.",
      "supersession.supersededBy",
    );
  }

  if (
    supersession.status !== "superseded"
    && supersession.supersededBy
      .length > 0
  ) {
    throw supersessionError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only a superseded relationship may identify a successor.",
      "supersession.status",
    );
  }

  if (
    supersession.effectiveAt
    !== undefined
    && Date.parse(
      supersession.effectiveAt,
    ) < Date.parse(
      supersession.declaredAt,
    )
  ) {
    throw supersessionError(
      "SUPERSESSION_EFFECTIVE_BEFORE_DECLARATION",
      "Supersession cannot become effective before declaration.",
      "supersession.effectiveAt",
    );
  }

  if (
    supersession.revokedAt
    !== undefined
    && supersession.effectiveAt
    !== undefined
    && Date.parse(
      supersession.revokedAt,
    ) < Date.parse(
      supersession.effectiveAt,
    )
  ) {
    throw supersessionError(
      "SUPERSESSION_REVOKED_BEFORE_EFFECTIVE",
      "Supersession cannot be revoked before becoming effective.",
      "supersession.revokedAt",
    );
  }
}


/**
 * Copy a canonical supersession into factory-input form.
 */
function copySupersessionInput(
  supersession:
    Supersession,
): CreateSupersessionInput {
  return {
    id:
      supersession.id,

    status:
      supersession.status,

    reason:
      supersession.reason,

    mode:
      supersession.mode,

    predecessors:
      supersession.predecessors,

    successors:
      supersession.successors,

    scope:
      supersession.scope,

    ...(supersession.transitionId
      !== undefined
      ? {
          transitionId:
            supersession.transitionId,
        }
      : {}),

    ...(supersession.branchId
      !== undefined
      ? {
          branchId:
            supersession.branchId,
        }
      : {}),

    rationale:
      supersession.rationale,

    conditions:
      supersession.conditions,

    evidenceIds:
      supersession.evidenceIds,

    conflicts:
      supersession.conflicts,

    unknowns:
      supersession.unknowns,

    labels:
      supersession.labels,

    ...(supersession.authority
      !== undefined
      ? {
          authority:
            supersession.authority,
        }
      : {}),

    attribution:
      supersession.attribution,

    ...(supersession.integrity
      !== undefined
      ? {
          integrity:
            supersession.integrity,
        }
      : {}),

    declaredAt:
      supersession.declaredAt,

    ...(supersession.effectiveAt
      !== undefined
      ? {
          effectiveAt:
            supersession.effectiveAt,
        }
      : {}),

    ...(supersession.revokedAt
      !== undefined
      ? {
          revokedAt:
            supersession.revokedAt,
        }
      : {}),

    ...(supersession.revocationReason
      !== undefined
      ? {
          revocationReason:
            supersession.revocationReason,
        }
      : {}),

    supersedes:
      supersession.supersedes,

    supersededBy:
      supersession.supersededBy,
  };
}


/**
 * Freeze one endpoint.
 */
function freezeEndpoint(
  value:
    CreateSupersessionEndpointInput,
): SupersessionEndpoint {
  return Object.freeze({
    reference:
      value.reference,

    paths:
      frozenStrings(
        value.paths
        ?? [],
      ),
  });
}


/**
 * Freeze authority attribution.
 */
function freezeAuthority(
  value:
    CreateSupersessionAuthorityInput,
): SupersessionAuthority {
  return Object.freeze({
    authorityId:
      value.authorityId,

    ...(value.role !== undefined
      ? {
          role:
            value.role,
        }
      : {}),

    ...(value.decisionId
      !== undefined
      ? {
          decisionId:
            value.decisionId,
        }
      : {}),

    evidenceIds:
      frozenStrings(
        value.evidenceIds
        ?? [],
      ),
  });
}


/**
 * Freeze lineage attribution.
 */
function freezeAttribution(
  value:
    LineageAttribution,
): LineageAttribution {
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
 * Freeze integrity metadata.
 */
function freezeIntegrity(
  value:
    LineageIntegrity,
): LineageIntegrity {
  return Object.freeze({
    algorithm:
      value.algorithm,

    digest:
      value.digest.toLowerCase(),
  });
}


/**
 * Supersession error vocabulary.
 *
 * These failures represent malformed supersession structure.
 *
 * They do not mean:
 *
 *   - the predecessor is false;
 *   - the successor is correct;
 *   - authority was verified;
 *   - the relationship was persisted;
 *   - a referenced branch was selected;
 *   - historical structure was deleted.
 */
export type SupersessionErrorCode =
  | "INVALID_SUPERSESSION_INPUT"
  | "INVALID_SUPERSESSION"
  | "INVALID_SUPERSESSION_TYPE"
  | "INVALID_SUPERSESSION_STATUS"
  | "INVALID_SUPERSESSION_REASON"
  | "INVALID_SUPERSESSION_MODE"
  | "EMPTY_SUPERSESSION_ENDPOINTS"
  | "INVALID_SUPERSESSION_ENDPOINT"
  | "INVALID_SUPERSESSION_SCOPE"
  | "INVALID_SUPERSESSION_SCOPE_KIND"
  | "INVALID_SUPERSESSION_RECORD_TYPE"
  | "RECORD_SCOPE_WITHOUT_TYPE"
  | "NONRECORD_SCOPE_WITH_RECORD_TYPE"
  | "INVALID_SUPERSESSION_AUTHORITY"
  | "INVALID_SUPERSESSION_ATTRIBUTION"
  | "INVALID_SUPERSESSION_INTEGRITY"
  | "INVALID_SUPERSESSION_INTEGRITY_ALGORITHM"
  | "INVALID_SUPERSESSION_INTEGRITY_DIGEST"
  | "SELF_SUPERSESSION"
  | "CONDITIONAL_SUPERSESSION_WITHOUT_CONDITION"
  | "UNKNOWN_SUPERSESSION_WITHOUT_UNKNOWN"
  | "UNKNOWN_REASON_WITHOUT_UNKNOWN"
  | "COMPLETE_SUPERSESSION_WITH_ENDPOINT_PATHS"
  | "PARTIAL_SUPERSESSION_WITHOUT_PATH"
  | "SUPERSESSION_BRANCH_OUTSIDE_SCOPE"
  | "EFFECTIVE_SUPERSESSION_WITHOUT_TIMESTAMP"
  | "EFFECTIVE_SUPERSESSION_WITH_REVOCATION"
  | "REVOKED_SUPERSESSION_WITHOUT_HISTORY"
  | "INACTIVE_SUPERSESSION_WITH_LIFECYCLE_TIMES"
  | "SUPERSEDED_RELATIONSHIP_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "SUPERSESSION_EFFECTIVE_BEFORE_DECLARATION"
  | "SUPERSESSION_REVOKED_BEFORE_EFFECTIVE"
  | "SUPERSESSION_NOT_ACTIVATABLE"
  | "SUPERSESSION_NOT_REVOCABLE"
  | "INVALID_SUPERSESSION_PATH"
  | "INVALID_SUPERSESSION_TIMESTAMP"
  | "INVALID_SUPERSESSION_VALUE"
  | "DUPLICATE_SUPERSESSION_VALUE"
  | "OVERLAPPING_SUPERSESSION_VALUES";


export interface SupersessionErrorOptions {
  readonly code:
    SupersessionErrorCode;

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
 * Canonical supersession structural failure.
 */
export class SupersessionError
  extends Error {

  readonly code:
    SupersessionErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      SupersessionErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "SupersessionError";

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
 * Construct a bounded supersession error.
 */
function supersessionError(
  code:
    SupersessionErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): SupersessionError {
  return new SupersessionError({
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
 * Validate application-level structural paths.
 */
function validateStructuralPathCollection(
  value:
    unknown,

  path:
    string,
): asserts value is readonly string[] {
  validateStringCollection(
    value,
    path,
  );

  for (
    const item
    of value
  ) {
    if (
      !/^(\/|[A-Za-z0-9_$-])/.test(
        item,
      )
    ) {
      throw supersessionError(
        "INVALID_SUPERSESSION_PATH",
        `${path} contains an unsupported structural path.`,
        path,
        [
          item,
        ],
      );
    }
  }
}


/**
 * Validate a string collection.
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
    throw supersessionError(
      "INVALID_SUPERSESSION_VALUE",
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
 * Validate a required string.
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
    throw supersessionError(
      "INVALID_SUPERSESSION_VALUE",
      `${path} cannot be empty.`,
      path,
    );
  }
}


/**
 * Validate a timestamp.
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
    throw supersessionError(
      "INVALID_SUPERSESSION_TIMESTAMP",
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
    throw supersessionError(
      "DUPLICATE_SUPERSESSION_VALUE",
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
    throw supersessionError(
      "OVERLAPPING_SUPERSESSION_VALUES",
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
 * Return one immutable, de-duplicated collection.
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
 * Test for an ordinary structural object.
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
 * Freeze ordinary supersession-owned values.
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
