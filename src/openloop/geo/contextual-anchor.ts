/**
 * NIMMS / OpenLoop Geo
 * Canonical contextual anchor for spatiotemporal observations.
 *
 * A GeoContextualAnchor associates one canonical GeoTemporalAnchor with
 * an explicit bounded context.
 *
 * It preserves:
 *
 *   - stable contextual-anchor identity;
 *   - the referenced spatial and temporal anchors;
 *   - subject identity;
 *   - context kind and scope;
 *   - participants, resources, activities, and governing references;
 *   - applicability conditions;
 *   - source and method;
 *   - evidence, assumptions, unknowns, and conflicts;
 *   - attribution and recording time;
 *   - immutable supersession history.
 *
 * It does NOT:
 *
 *   - modify the referenced spatial or temporal anchors;
 *   - infer context from coordinates or time;
 *   - infer participant identity;
 *   - infer authority or permission;
 *   - establish jurisdiction;
 *   - establish legal applicability;
 *   - infer intent;
 *   - infer causality;
 *   - treat labels as truth;
 *   - execute an operation;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   spatial anchor       != temporal anchor
 *   temporal anchor      != contextual anchor
 *   context              != location
 *   context              != authority
 *   participant          != authorized participant
 *   governing reference != governing applicability
 *   condition declared   != condition satisfied
 *   context matched      != event proven
 *   context matched      != execution allowed
 *   evidence attached    != evidence true
 *   superseded           != erased
 */

import type {
  GeoAnchorId,
  GeoAnchorSubject,
} from "./anchor";

import type {
  GeoTemporalAnchor,
  GeoTemporalAnchorId,
} from "./temporal-anchor";

import {
  assertGeoTemporalAnchor,
  hasUnresolvedGeoTemporalAnchor,
} from "./temporal-anchor";


/**
 * Structural discriminator.
 */
export const GEO_CONTEXTUAL_ANCHOR_TYPE =
  "openloop-geo-contextual-anchor" as const;


/**
 * Stable contextual-anchor identity.
 */
export type GeoContextualAnchorId =
  string;


/**
 * Contextual-anchor lifecycle.
 */
export const GEO_CONTEXTUAL_ANCHOR_STATUSES =
  Object.freeze([
    "active",
    "expired",
    "superseded",
    "retired",
    "historical",
  ] as const);


export type GeoContextualAnchorStatus =
  typeof GEO_CONTEXTUAL_ANCHOR_STATUSES[number];


/**
 * Broad context kinds.
 *
 * Context kinds describe the declared frame of interpretation. They do
 * not independently establish authority, jurisdiction, or truth.
 */
export const GEO_CONTEXT_KINDS =
  Object.freeze([
    "operational",
    "environmental",
    "social",
    "organizational",
    "technical",
    "infrastructure",
    "administrative",
    "regulatory",
    "legal",
    "safety",
    "emergency",
    "research",
    "educational",
    "historical",
    "cultural",
    "economic",
    "external",
    "custom",
    "unknown",
  ] as const);


export type GeoContextKind =
  typeof GEO_CONTEXT_KINDS[number];


/**
 * Context scope.
 *
 * Scope describes the declared breadth of the context rather than a
 * geographic containment relationship.
 */
export const GEO_CONTEXT_SCOPES =
  Object.freeze([
    "subject",
    "local",
    "site",
    "facility",
    "organization",
    "network",
    "regional",
    "global",
    "external",
    "unknown",
  ] as const);


export type GeoContextScope =
  typeof GEO_CONTEXT_SCOPES[number];


/**
 * Context anchoring method.
 */
export const GEO_CONTEXTUAL_ANCHOR_METHODS =
  Object.freeze([
    "declared",
    "observed",
    "assigned",
    "measured",
    "derived",
    "imported",
    "policy",
    "external",
    "unknown",
  ] as const);


export type GeoContextualAnchorMethod =
  typeof GEO_CONTEXTUAL_ANCHOR_METHODS[number];


/**
 * Context participant kinds.
 *
 * Inclusion identifies contextual participation only.
 */
export const GEO_CONTEXT_PARTICIPANT_KINDS =
  Object.freeze([
    "person",
    "group",
    "organization",
    "device",
    "vehicle",
    "service",
    "system",
    "agent",
    "external",
    "unknown",
  ] as const);


export type GeoContextParticipantKind =
  typeof GEO_CONTEXT_PARTICIPANT_KINDS[number];


/**
 * Resource kinds associated with a context.
 */
export const GEO_CONTEXT_RESOURCE_KINDS =
  Object.freeze([
    "asset",
    "facility",
    "infrastructure",
    "data",
    "document",
    "service",
    "system",
    "network",
    "equipment",
    "external",
    "unknown",
  ] as const);


export type GeoContextResourceKind =
  typeof GEO_CONTEXT_RESOURCE_KINDS[number];


/**
 * Condition operators.
 *
 * Conditions are retained as declarations. This module does not resolve
 * external values or determine whether the conditions are satisfied.
 */
export const GEO_CONTEXT_CONDITION_OPERATORS =
  Object.freeze([
    "equals",
    "not-equals",
    "includes",
    "excludes",
    "exists",
    "not-exists",
    "greater-than",
    "greater-than-or-equal",
    "less-than",
    "less-than-or-equal",
    "external",
    "unknown",
  ] as const);


export type GeoContextConditionOperator =
  typeof GEO_CONTEXT_CONDITION_OPERATORS[number];


/**
 * Reference to a contextual participant.
 */
export interface GeoContextParticipant {
  readonly id:
    string;

  readonly kind:
    GeoContextParticipantKind;

  readonly role?:
    string;

  readonly reference?:
    string;
}


/**
 * Reference to a contextual resource.
 */
export interface GeoContextResource {
  readonly id:
    string;

  readonly kind:
    GeoContextResourceKind;

  readonly role?:
    string;

  readonly reference?:
    string;
}


/**
 * Activity represented by the context.
 *
 * An activity declaration does not prove that the activity occurred.
 */
export interface GeoContextActivity {
  readonly id:
    string;

  readonly kind:
    string;

  readonly status?:
    string;

  readonly reference?:
    string;
}


/**
 * Governing or explanatory reference.
 *
 * Applicability is kept explicit because merely naming a policy,
 * regulation, contract, or standard does not establish that it governs
 * the anchored subject.
 */
export interface GeoContextGoverningReference {
  readonly id:
    string;

  readonly kind:
    "policy"
    | "regulation"
    | "law"
    | "contract"
    | "standard"
    | "procedure"
    | "agreement"
    | "external"
    | "unknown";

  readonly version?:
    string;

  readonly reference?:
    string;

  readonly applicability:
    "applicable"
    | "not-applicable"
    | "pending"
    | "unknown";

  readonly evidenceIds:
    readonly string[];
}


/**
 * Portable value used in contextual conditions and attributes.
 */
export type GeoContextValue =
  | null
  | boolean
  | number
  | string
  | readonly GeoContextValue[]
  | {
      readonly [
        key:
          string
      ]:
        GeoContextValue;
    };


/**
 * One explicit contextual applicability condition.
 */
export interface GeoContextCondition {
  readonly id:
    string;

  readonly field:
    string;

  readonly operator:
    GeoContextConditionOperator;

  readonly value?:
    GeoContextValue;

  readonly reference?:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * One contextual attribute.
 *
 * Attributes are descriptive metadata. They are not promoted to facts
 * outside the declared context.
 */
export interface GeoContextAttribute {
  readonly name:
    string;

  readonly value:
    GeoContextValue;

  readonly sourceId?:
    string;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Canonical context definition.
 */
export interface GeoContextDefinition {
  readonly id:
    string;

  readonly kind:
    GeoContextKind;

  /**
   * Required when kind is custom.
   */
  readonly name?:
    string;

  readonly scope:
    GeoContextScope;

  readonly description:
    string;

  readonly participants:
    readonly GeoContextParticipant[];

  readonly resources:
    readonly GeoContextResource[];

  readonly activities:
    readonly GeoContextActivity[];

  readonly governingReferences:
    readonly GeoContextGoverningReference[];

  readonly conditions:
    readonly GeoContextCondition[];

  readonly attributes:
    readonly GeoContextAttribute[];
}


/**
 * Contextual source attribution.
 */
export interface GeoContextualAnchorSource {
  readonly id:
    string;

  readonly method:
    GeoContextualAnchorMethod;

  readonly providerId?:
    string;

  readonly reference?:
    string;
}


/**
 * Observer attribution.
 */
export interface GeoContextualAnchorAttribution {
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
 * Canonical immutable contextual anchor.
 *
 * The complete temporal anchor is retained so the contextual statement
 * remains tied to the exact spatial and temporal records from which it
 * was constructed.
 */
export interface GeoContextualAnchor {
  readonly id:
    GeoContextualAnchorId;

  readonly type:
    typeof GEO_CONTEXTUAL_ANCHOR_TYPE;

  readonly status:
    GeoContextualAnchorStatus;

  readonly temporalAnchorId:
    GeoTemporalAnchorId;

  readonly spatialAnchorId:
    GeoAnchorId;

  readonly temporalAnchor:
    GeoTemporalAnchor;

  readonly subject:
    GeoAnchorSubject;

  readonly context:
    GeoContextDefinition;

  readonly source:
    GeoContextualAnchorSource;

  readonly evidenceIds:
    readonly string[];

  readonly assumptions:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly labels:
    readonly string[];

  readonly attribution:
    GeoContextualAnchorAttribution;

  /**
   * Time at which this contextual association was recorded.
   *
   * This is distinct from the temporal position represented by the
   * retained GeoTemporalAnchor.
   */
  readonly recordedAt:
    string;

  readonly validUntil?:
    string;

  readonly supersedes:
    readonly GeoContextualAnchorId[];

  readonly supersededBy:
    readonly GeoContextualAnchorId[];
}


/**
 * Input accepted by createGeoContextualAnchor().
 */
export interface CreateGeoContextualAnchorInput {
  readonly id:
    GeoContextualAnchorId;

  readonly status?:
    GeoContextualAnchorStatus;

  readonly temporalAnchor:
    GeoTemporalAnchor;

  readonly context:
    GeoContextDefinition;

  readonly source:
    GeoContextualAnchorSource;

  readonly evidenceIds?:
    readonly string[];

  readonly assumptions?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly labels?:
    readonly string[];

  readonly attribution:
    GeoContextualAnchorAttribution;

  readonly recordedAt:
    string;

  readonly validUntil?:
    string;

  readonly supersedes?:
    readonly GeoContextualAnchorId[];

  readonly supersededBy?:
    readonly GeoContextualAnchorId[];
}


/**
 * Request used to match explicit contextual dimensions.
 *
 * Matching checks only supplied fields. It does not evaluate conditions,
 * external references, authority, or governing applicability.
 */
export interface GeoContextMatchRequest {
  readonly kind?:
    GeoContextKind;

  readonly scope?:
    GeoContextScope;

  readonly participantIds?:
    readonly string[];

  readonly resourceIds?:
    readonly string[];

  readonly activityIds?:
    readonly string[];

  readonly governingReferenceIds?:
    readonly string[];
}


/**
 * Context-match result.
 */
export interface GeoContextMatchResult {
  readonly contextualAnchorId:
    GeoContextualAnchorId;

  readonly status:
    "matched"
    | "not-matched"
    | "unknown";

  readonly reason:
    string;

  readonly matchedDimensions:
    readonly string[];

  readonly missingDimensions:
    readonly string[];
}


/**
 * Create one canonical immutable contextual anchor.
 */
export function createGeoContextualAnchor(
  input:
    CreateGeoContextualAnchorInput,
): GeoContextualAnchor {
  validateCreateInput(
    input,
  );

  const contextualAnchor:
    GeoContextualAnchor = {
      id:
        input.id,

      type:
        GEO_CONTEXTUAL_ANCHOR_TYPE,

      status:
        input.status
        ?? "active",

      temporalAnchorId:
        input.temporalAnchor.id,

      spatialAnchorId:
        input.temporalAnchor.anchorId,

      temporalAnchor:
        input.temporalAnchor,

      subject:
        input.temporalAnchor.subject,

      context:
        freezeContext(
          input.context,
        ),

      source:
        freezeSource(
          input.source,
        ),

      evidenceIds:
        uniqueStrings([
          ...input.temporalAnchor
            .evidenceIds,

          ...(input.evidenceIds
            ?? []),

          ...input.context
            .governingReferences
            .flatMap(
              reference =>
                reference.evidenceIds,
            ),

          ...input.context
            .conditions
            .flatMap(
              condition =>
                condition.evidenceIds,
            ),

          ...input.context
            .attributes
            .flatMap(
              attribute =>
                attribute.evidenceIds,
            ),
        ]),

      assumptions:
        uniqueStrings([
          ...input.temporalAnchor
            .assumptions,

          ...(input.assumptions
            ?? []),
        ]),

      unknowns:
        uniqueStrings([
          ...input.temporalAnchor
            .unknowns,

          ...(input.unknowns
            ?? []),

          ...input.context
            .conditions
            .flatMap(
              condition =>
                condition.unknowns,
            ),
        ]),

      conflicts:
        uniqueStrings([
          ...input.temporalAnchor
            .conflicts,

          ...(input.conflicts
            ?? []),

          ...input.context
            .conditions
            .flatMap(
              condition =>
                condition.conflicts,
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

      recordedAt:
        input.recordedAt,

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
    };

  assertGeoContextualAnchor(
    contextualAnchor,
  );

  return deepFreeze(
    contextualAnchor,
  );
}


/**
 * Validate a contextual anchor crossing provider, repository, transport,
 * composition, or test boundaries.
 */
export function assertGeoContextualAnchor(
  value:
    unknown,
): asserts value is GeoContextualAnchor {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw contextualAnchorError(
      "INVALID_GEO_CONTEXTUAL_ANCHOR",
      "Geo contextual anchor must be an ordinary object.",
    );
  }

  if (
    value.type
    !== GEO_CONTEXTUAL_ANCHOR_TYPE
  ) {
    throw contextualAnchorError(
      "INVALID_GEO_CONTEXTUAL_ANCHOR_TYPE",
      "Geo contextual anchor has an invalid type discriminator.",
      "geoContextualAnchor.type",
    );
  }

  validateRequiredString(
    value.id,
    "geoContextualAnchor.id",
  );

  if (
    !isGeoContextualAnchorStatus(
      value.status,
    )
  ) {
    throw contextualAnchorError(
      "INVALID_GEO_CONTEXTUAL_ANCHOR_STATUS",
      "Geo contextual anchor has an unsupported lifecycle status.",
      "geoContextualAnchor.status",
    );
  }

  validateRequiredString(
    value.temporalAnchorId,
    "geoContextualAnchor.temporalAnchorId",
  );

  validateRequiredString(
    value.spatialAnchorId,
    "geoContextualAnchor.spatialAnchorId",
  );

  assertGeoTemporalAnchor(
    value.temporalAnchor,
  );

  validateSubjectSnapshot(
    value.subject,
  );

  validateContext(
    value.context,
  );

  validateSource(
    value.source,
  );

  validateStringCollection(
    value.evidenceIds,
    "geoContextualAnchor.evidenceIds",
  );

  validateStringCollection(
    value.assumptions,
    "geoContextualAnchor.assumptions",
  );

  validateStringCollection(
    value.unknowns,
    "geoContextualAnchor.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "geoContextualAnchor.conflicts",
  );

  validateStringCollection(
    value.labels,
    "geoContextualAnchor.labels",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.recordedAt,
    "geoContextualAnchor.recordedAt",
  );

  if (
    value.validUntil !== undefined
  ) {
    validateTimestamp(
      value.validUntil,
      "geoContextualAnchor.validUntil",
    );
  }

  validateStringCollection(
    value.supersedes,
    "geoContextualAnchor.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "geoContextualAnchor.supersededBy",
  );

  validateContextualAnchorSemantics(
    value as unknown as
      GeoContextualAnchor,
  );
}


/**
 * Non-throwing contextual-anchor guard.
 */
export function isGeoContextualAnchor(
  value:
    unknown,
): value is GeoContextualAnchor {
  try {
    assertGeoContextualAnchor(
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
export function isGeoContextualAnchorStatus(
  value:
    unknown,
): value is GeoContextualAnchorStatus {
  return includesString(
    GEO_CONTEXTUAL_ANCHOR_STATUSES,
    value,
  );
}


export function isGeoContextKind(
  value:
    unknown,
): value is GeoContextKind {
  return includesString(
    GEO_CONTEXT_KINDS,
    value,
  );
}


export function isGeoContextScope(
  value:
    unknown,
): value is GeoContextScope {
  return includesString(
    GEO_CONTEXT_SCOPES,
    value,
  );
}


export function isGeoContextualAnchorMethod(
  value:
    unknown,
): value is GeoContextualAnchorMethod {
  return includesString(
    GEO_CONTEXTUAL_ANCHOR_METHODS,
    value,
  );
}


export function isGeoContextParticipantKind(
  value:
    unknown,
): value is GeoContextParticipantKind {
  return includesString(
    GEO_CONTEXT_PARTICIPANT_KINDS,
    value,
  );
}


export function isGeoContextResourceKind(
  value:
    unknown,
): value is GeoContextResourceKind {
  return includesString(
    GEO_CONTEXT_RESOURCE_KINDS,
    value,
  );
}


export function isGeoContextConditionOperator(
  value:
    unknown,
): value is GeoContextConditionOperator {
  return includesString(
    GEO_CONTEXT_CONDITION_OPERATORS,
    value,
  );
}


/**
 * Return whether unresolved contextual structure remains.
 */
export function hasUnresolvedGeoContextualAnchor(
  anchor:
    GeoContextualAnchor,
): boolean {
  assertGeoContextualAnchor(
    anchor,
  );

  return (
    hasUnresolvedGeoTemporalAnchor(
      anchor.temporalAnchor,
    )
    || anchor.context.kind
      === "unknown"
    || anchor.context.scope
      === "unknown"
    || anchor.source.method
      === "unknown"
    || anchor.context.participants
      .some(
        participant =>
          participant.kind === "unknown",
      )
    || anchor.context.resources
      .some(
        resource =>
          resource.kind === "unknown",
      )
    || anchor.context
      .governingReferences
      .some(
        reference =>
          reference.kind === "unknown"
          || reference.applicability
            === "unknown"
          || reference.applicability
            === "pending",
      )
    || anchor.context.conditions
      .some(
        condition =>
          condition.operator
          === "unknown"
          || condition.unknowns.length
            > 0
          || condition.conflicts.length
            > 0,
      )
    || anchor.unknowns.length > 0
    || anchor.conflicts.length > 0
  );
}


/**
 * Return whether a contextual anchor is current at one timestamp.
 *
 * Current means lifecycle and contextual-record validity only. It does
 * not independently resolve the retained temporal anchor.
 */
export function isGeoContextualAnchorCurrent(
  anchor:
    GeoContextualAnchor,

  at:
    string,
): boolean {
  assertGeoContextualAnchor(
    anchor,
  );

  validateTimestamp(
    at,
    "geoContextualAnchor evaluation time",
  );

  if (
    anchor.status !== "active"
  ) {
    return false;
  }

  const time =
    Date.parse(
      at,
    );

  return (
    time >= Date.parse(
      anchor.recordedAt,
    )
    && (
      anchor.validUntil
      === undefined
      || time < Date.parse(
        anchor.validUntil,
      )
    )
  );
}


/**
 * Match explicit contextual dimensions.
 *
 * This helper performs identity/set matching only. It does not evaluate
 * contextual conditions or external governing references.
 */
export function matchGeoContext(
  anchor:
    GeoContextualAnchor,

  request:
    GeoContextMatchRequest,
): GeoContextMatchResult {
  assertGeoContextualAnchor(
    anchor,
  );

  validateMatchRequest(
    request,
  );

  if (
    anchor.status !== "active"
  ) {
    return frozenMatchResult(
      anchor.id,
      "not-matched",
      "contextual-anchor-not-active",
      [],
      [
        "status",
      ],
    );
  }

  if (
    hasUnresolvedGeoContextualAnchor(
      anchor,
    )
  ) {
    return frozenMatchResult(
      anchor.id,
      "unknown",
      "contextual-anchor-unresolved",
      [],
      [
        "context",
      ],
    );
  }

  const matched:
    string[] = [];

  const missing:
    string[] = [];

  if (
    request.kind !== undefined
  ) {
    (
      anchor.context.kind
      === request.kind
        ? matched
        : missing
    ).push(
      "kind",
    );
  }

  if (
    request.scope !== undefined
  ) {
    (
      anchor.context.scope
      === request.scope
        ? matched
        : missing
    ).push(
      "scope",
    );
  }

  compareRequestedIds(
    "participants",
    request.participantIds,
    anchor.context.participants
      .map(
        participant =>
          participant.id,
      ),
    matched,
    missing,
  );

  compareRequestedIds(
    "resources",
    request.resourceIds,
    anchor.context.resources
      .map(
        resource =>
          resource.id,
      ),
    matched,
    missing,
  );

  compareRequestedIds(
    "activities",
    request.activityIds,
    anchor.context.activities
      .map(
        activity =>
          activity.id,
      ),
    matched,
    missing,
  );

  compareRequestedIds(
    "governing-references",
    request.governingReferenceIds,
    anchor.context
      .governingReferences
      .map(
        reference =>
          reference.id,
      ),
    matched,
    missing,
  );

  return frozenMatchResult(
    anchor.id,
    missing.length === 0
      ? "matched"
      : "not-matched",
    missing.length === 0
      ? "context-dimensions-matched"
      : "context-dimensions-not-matched",
    matched,
    missing,
  );
}


/**
 * Return one contextual attribute by structural name.
 */
export function getGeoContextAttribute(
  anchor:
    GeoContextualAnchor,

  name:
    string,
): GeoContextAttribute
  | undefined {
  assertGeoContextualAnchor(
    anchor,
  );

  validateRequiredString(
    name,
    "attribute name",
  );

  return anchor.context.attributes
    .find(
      attribute =>
        attribute.name === name,
    );
}


/**
 * Return whether two contextual anchors refer to the same temporal
 * anchor.
 */
export function shareGeoTemporalAnchor(
  first:
    GeoContextualAnchor,

  second:
    GeoContextualAnchor,
): boolean {
  assertGeoContextualAnchor(
    first,
  );

  assertGeoContextualAnchor(
    second,
  );

  return first.temporalAnchorId
    === second.temporalAnchorId;
}


/**
 * Validate factory input.
 */
function validateCreateInput(
  input:
    CreateGeoContextualAnchorInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw contextualAnchorError(
      "INVALID_GEO_CONTEXTUAL_ANCHOR_INPUT",
      "Geo contextual-anchor input must be an ordinary object.",
    );
  }

  const normalized:
    GeoContextualAnchor = {
      id:
        input.id,

      type:
        GEO_CONTEXTUAL_ANCHOR_TYPE,

      status:
        input.status
        ?? "active",

      temporalAnchorId:
        input.temporalAnchor.id,

      spatialAnchorId:
        input.temporalAnchor.anchorId,

      temporalAnchor:
        input.temporalAnchor,

      subject:
        input.temporalAnchor.subject,

      context:
        input.context,

      source:
        input.source,

      evidenceIds:
        input.evidenceIds
        ?? [],

      assumptions:
        input.assumptions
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

      recordedAt:
        input.recordedAt,

      ...(input.validUntil
        !== undefined
        ? {
            validUntil:
              input.validUntil,
          }
        : {}),

      supersedes:
        input.supersedes
        ?? [],

      supersededBy:
        input.supersededBy
        ?? [],
    };

  assertGeoContextualAnchor(
    normalized,
  );
}


/**
 * Validate retained subject snapshot.
 */
function validateSubjectSnapshot(
  value:
    unknown,
): asserts value is GeoAnchorSubject {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw contextualAnchorError(
      "INVALID_GEO_CONTEXTUAL_SUBJECT",
      "Geo contextual subject must be an ordinary object.",
      "geoContextualAnchor.subject",
    );
  }

  validateRequiredString(
    value.id,
    "geoContextualAnchor.subject.id",
  );

  validateRequiredString(
    value.kind,
    "geoContextualAnchor.subject.kind",
  );

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "geoContextualAnchor.subject.reference",
    );
  }

  if (
    value.displayName !== undefined
  ) {
    validateRequiredString(
      value.displayName,
      "geoContextualAnchor.subject.displayName",
    );
  }
}


/**
 * Validate complete context definition.
 */
function validateContext(
  value:
    unknown,
): asserts value is GeoContextDefinition {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw contextualAnchorError(
      "INVALID_GEO_CONTEXT",
      "Geo context must be an ordinary object.",
      "geoContextualAnchor.context",
    );
  }

  validateRequiredString(
    value.id,
    "geoContextualAnchor.context.id",
  );

  if (
    !isGeoContextKind(
      value.kind,
    )
  ) {
    throw contextualAnchorError(
      "INVALID_GEO_CONTEXT_KIND",
      "Geo context has an unsupported kind.",
      "geoContextualAnchor.context.kind",
    );
  }

  if (
    value.name !== undefined
  ) {
    validateRequiredString(
      value.name,
      "geoContextualAnchor.context.name",
    );
  }

  if (
    !isGeoContextScope(
      value.scope,
    )
  ) {
    throw contextualAnchorError(
      "INVALID_GEO_CONTEXT_SCOPE",
      "Geo context has an unsupported scope.",
      "geoContextualAnchor.context.scope",
    );
  }

  validateRequiredString(
    value.description,
    "geoContextualAnchor.context.description",
  );

  validateParticipants(
    value.participants,
  );

  validateResources(
    value.resources,
  );

  validateActivities(
    value.activities,
  );

  validateGoverningReferences(
    value.governingReferences,
  );

  validateConditions(
    value.conditions,
  );

  validateAttributes(
    value.attributes,
  );
}


/**
 * Validate participant collection.
 */
function validateParticipants(
  value:
    unknown,
): asserts value is readonly GeoContextParticipant[] {
  validateObjectArray(
    value,
    "geoContextualAnchor.context.participants",
  );

  const ids:
    string[] = [];

  for (
    const participant
    of value
  ) {
    validateRequiredString(
      participant.id,
      "geoContextualAnchor.context.participants.id",
    );

    if (
      !isGeoContextParticipantKind(
        participant.kind,
      )
    ) {
      throw contextualAnchorError(
        "INVALID_GEO_CONTEXT_PARTICIPANT_KIND",
        "Context participant has an unsupported kind.",
        "geoContextualAnchor.context.participants.kind",
      );
    }

    validateOptionalStrings(
      participant,
      [
        "role",
        "reference",
      ],
      "geoContextualAnchor.context.participants",
    );

    ids.push(
      participant.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "geoContextualAnchor.context.participants",
  );
}


/**
 * Validate resource collection.
 */
function validateResources(
  value:
    unknown,
): asserts value is readonly GeoContextResource[] {
  validateObjectArray(
    value,
    "geoContextualAnchor.context.resources",
  );

  const ids:
    string[] = [];

  for (
    const resource
    of value
  ) {
    validateRequiredString(
      resource.id,
      "geoContextualAnchor.context.resources.id",
    );

    if (
      !isGeoContextResourceKind(
        resource.kind,
      )
    ) {
      throw contextualAnchorError(
        "INVALID_GEO_CONTEXT_RESOURCE_KIND",
        "Context resource has an unsupported kind.",
        "geoContextualAnchor.context.resources.kind",
      );
    }

    validateOptionalStrings(
      resource,
      [
        "role",
        "reference",
      ],
      "geoContextualAnchor.context.resources",
    );

    ids.push(
      resource.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "geoContextualAnchor.context.resources",
  );
}


/**
 * Validate activity collection.
 */
function validateActivities(
  value:
    unknown,
): asserts value is readonly GeoContextActivity[] {
  validateObjectArray(
    value,
    "geoContextualAnchor.context.activities",
  );

  const ids:
    string[] = [];

  for (
    const activity
    of value
  ) {
    validateRequiredString(
      activity.id,
      "geoContextualAnchor.context.activities.id",
    );

    validateRequiredString(
      activity.kind,
      "geoContextualAnchor.context.activities.kind",
    );

    validateOptionalStrings(
      activity,
      [
        "status",
        "reference",
      ],
      "geoContextualAnchor.context.activities",
    );

    ids.push(
      activity.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "geoContextualAnchor.context.activities",
  );
}


/**
 * Validate governing references.
 */
function validateGoverningReferences(
  value:
    unknown,
): asserts value is readonly GeoContextGoverningReference[] {
  validateObjectArray(
    value,
    "geoContextualAnchor.context.governingReferences",
  );

  const ids:
    string[] = [];

  for (
    const reference
    of value
  ) {
    validateRequiredString(
      reference.id,
      "geoContextualAnchor.context.governingReferences.id",
    );

    if (
      reference.kind !== "policy"
      && reference.kind !== "regulation"
      && reference.kind !== "law"
      && reference.kind !== "contract"
      && reference.kind !== "standard"
      && reference.kind !== "procedure"
      && reference.kind !== "agreement"
      && reference.kind !== "external"
      && reference.kind !== "unknown"
    ) {
      throw contextualAnchorError(
        "INVALID_GEO_CONTEXT_GOVERNING_KIND",
        "Governing reference has an unsupported kind.",
        "geoContextualAnchor.context.governingReferences.kind",
      );
    }

    if (
      reference.applicability
      !== "applicable"
      && reference.applicability
      !== "not-applicable"
      && reference.applicability
      !== "pending"
      && reference.applicability
      !== "unknown"
    ) {
      throw contextualAnchorError(
        "INVALID_GEO_CONTEXT_APPLICABILITY",
        "Governing reference has unsupported applicability.",
        "geoContextualAnchor.context.governingReferences.applicability",
      );
    }

    validateOptionalStrings(
      reference,
      [
        "version",
        "reference",
      ],
      "geoContextualAnchor.context.governingReferences",
    );

    validateStringCollection(
      reference.evidenceIds,
      "geoContextualAnchor.context.governingReferences.evidenceIds",
    );

    ids.push(
      reference.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "geoContextualAnchor.context.governingReferences",
  );
}


/**
 * Validate contextual conditions.
 */
function validateConditions(
  value:
    unknown,
): asserts value is readonly GeoContextCondition[] {
  validateObjectArray(
    value,
    "geoContextualAnchor.context.conditions",
  );

  const ids:
    string[] = [];

  for (
    const condition
    of value
  ) {
    validateRequiredString(
      condition.id,
      "geoContextualAnchor.context.conditions.id",
    );

    validateStructuralName(
      condition.field,
      "geoContextualAnchor.context.conditions.field",
    );

    if (
      !isGeoContextConditionOperator(
        condition.operator,
      )
    ) {
      throw contextualAnchorError(
        "INVALID_GEO_CONTEXT_CONDITION_OPERATOR",
        "Context condition has an unsupported operator.",
        "geoContextualAnchor.context.conditions.operator",
      );
    }

    if (
      condition.value !== undefined
      && !isContextValue(
        condition.value,
      )
    ) {
      throw contextualAnchorError(
        "INVALID_GEO_CONTEXT_VALUE",
        "Context condition contains a nonportable value.",
        "geoContextualAnchor.context.conditions.value",
      );
    }

    if (
      condition.reference !== undefined
    ) {
      validateRequiredString(
        condition.reference,
        "geoContextualAnchor.context.conditions.reference",
      );
    }

    validateStringCollection(
      condition.evidenceIds,
      "geoContextualAnchor.context.conditions.evidenceIds",
    );

    validateStringCollection(
      condition.unknowns,
      "geoContextualAnchor.context.conditions.unknowns",
    );

    validateStringCollection(
      condition.conflicts,
      "geoContextualAnchor.context.conditions.conflicts",
    );

    if (
      (
        condition.operator === "exists"
        || condition.operator
          === "not-exists"
      )
      && condition.value !== undefined
    ) {
      throw contextualAnchorError(
        "EXISTENCE_CONDITION_WITH_VALUE",
        "Existence conditions cannot carry a comparison value.",
        "geoContextualAnchor.context.conditions.value",
      );
    }

    if (
      condition.operator !== "exists"
      && condition.operator
        !== "not-exists"
      && condition.operator
        !== "external"
      && condition.operator
        !== "unknown"
      && condition.value === undefined
    ) {
      throw contextualAnchorError(
        "CONTEXT_CONDITION_WITHOUT_VALUE",
        "Comparison condition requires an explicit value.",
        "geoContextualAnchor.context.conditions.value",
      );
    }

    ids.push(
      condition.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "geoContextualAnchor.context.conditions",
  );
}


/**
 * Validate contextual attributes.
 */
function validateAttributes(
  value:
    unknown,
): asserts value is readonly GeoContextAttribute[] {
  validateObjectArray(
    value,
    "geoContextualAnchor.context.attributes",
  );

  const names:
    string[] = [];

  for (
    const attribute
    of value
  ) {
    validateStructuralName(
      attribute.name,
      "geoContextualAnchor.context.attributes.name",
    );

    if (
      !isContextValue(
        attribute.value,
      )
    ) {
      throw contextualAnchorError(
        "INVALID_GEO_CONTEXT_VALUE",
        "Context attribute contains a nonportable value.",
        "geoContextualAnchor.context.attributes.value",
      );
    }

    if (
      attribute.sourceId !== undefined
    ) {
      validateRequiredString(
        attribute.sourceId,
        "geoContextualAnchor.context.attributes.sourceId",
      );
    }

    validateStringCollection(
      attribute.evidenceIds,
      "geoContextualAnchor.context.attributes.evidenceIds",
    );

    names.push(
      attribute.name as string,
    );
  }

  assertUniqueStrings(
    names,
    "geoContextualAnchor.context.attributes",
  );
}


/**
 * Validate source.
 */
function validateSource(
  value:
    unknown,
): asserts value is GeoContextualAnchorSource {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw contextualAnchorError(
      "INVALID_GEO_CONTEXTUAL_SOURCE",
      "Geo contextual source must be an ordinary object.",
      "geoContextualAnchor.source",
    );
  }

  validateRequiredString(
    value.id,
    "geoContextualAnchor.source.id",
  );

  if (
    !isGeoContextualAnchorMethod(
      value.method,
    )
  ) {
    throw contextualAnchorError(
      "INVALID_GEO_CONTEXTUAL_ANCHOR_METHOD",
      "Geo contextual source has an unsupported method.",
      "geoContextualAnchor.source.method",
    );
  }

  validateOptionalStrings(
    value,
    [
      "providerId",
      "reference",
    ],
    "geoContextualAnchor.source",
  );
}


/**
 * Validate attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is GeoContextualAnchorAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw contextualAnchorError(
      "INVALID_GEO_CONTEXTUAL_ATTRIBUTION",
      "Geo contextual attribution must be an ordinary object.",
      "geoContextualAnchor.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "geoContextualAnchor.attribution.observerContextId",
  );

  validateOptionalStrings(
    value,
    [
      "operationId",
      "contextId",
      "providerId",
    ],
    "geoContextualAnchor.attribution",
  );
}


/**
 * Validate cross-field semantics.
 */
function validateContextualAnchorSemantics(
  anchor:
    GeoContextualAnchor,
): void {
  if (
    anchor.id === anchor.temporalAnchorId
    || anchor.id === anchor.spatialAnchorId
  ) {
    throw contextualAnchorError(
      "CONTEXTUAL_ANCHOR_ID_COLLISION",
      "Contextual, temporal, and spatial anchors require distinct identifiers.",
      "geoContextualAnchor.id",
    );
  }

  if (
    anchor.temporalAnchorId
    !== anchor.temporalAnchor.id
  ) {
    throw contextualAnchorError(
      "CONTEXTUAL_TEMPORAL_REFERENCE_MISMATCH",
      "Temporal-anchor ID does not match the retained temporal anchor.",
      "geoContextualAnchor.temporalAnchorId",
    );
  }

  if (
    anchor.spatialAnchorId
    !== anchor.temporalAnchor.anchorId
  ) {
    throw contextualAnchorError(
      "CONTEXTUAL_SPATIAL_REFERENCE_MISMATCH",
      "Spatial-anchor ID does not match the retained temporal anchor.",
      "geoContextualAnchor.spatialAnchorId",
    );
  }

  if (
    anchor.subject.id
    !== anchor.temporalAnchor.subject.id
    || anchor.subject.kind
    !== anchor.temporalAnchor.subject.kind
  ) {
    throw contextualAnchorError(
      "CONTEXTUAL_ANCHOR_SUBJECT_MISMATCH",
      "Contextual subject does not match the temporal-anchor subject.",
      "geoContextualAnchor.subject",
    );
  }

  if (
    anchor.context.kind === "custom"
    && anchor.context.name === undefined
  ) {
    throw contextualAnchorError(
      "CUSTOM_GEO_CONTEXT_WITHOUT_NAME",
      "Custom context requires an explicit name.",
      "geoContextualAnchor.context.name",
    );
  }

  if (
    anchor.context.kind !== "custom"
    && anchor.context.name !== undefined
  ) {
    throw contextualAnchorError(
      "NAMED_NONCUSTOM_GEO_CONTEXT",
      "Only custom context may declare a custom name.",
      "geoContextualAnchor.context.name",
    );
  }

  if (
    (
      anchor.context.kind === "unknown"
      || anchor.context.scope
        === "unknown"
      || anchor.source.method
        === "unknown"
      || anchor.context.participants
        .some(
          participant =>
            participant.kind === "unknown",
        )
      || anchor.context.resources
        .some(
          resource =>
            resource.kind === "unknown",
        )
      || anchor.context.conditions
        .some(
          condition =>
            condition.operator
            === "unknown",
        )
    )
    && anchor.unknowns.length === 0
  ) {
    throw contextualAnchorError(
      "UNKNOWN_CONTEXT_WITHOUT_UNKNOWN",
      "Unknown contextual structure requires an explicit unknown.",
      "geoContextualAnchor.unknowns",
    );
  }

  if (
    anchor.validUntil !== undefined
    && Date.parse(
      anchor.validUntil,
    ) <= Date.parse(
      anchor.recordedAt,
    )
  ) {
    throw contextualAnchorError(
      "INVALID_GEO_CONTEXTUAL_VALIDITY",
      "Contextual-anchor validity must extend beyond recording time.",
      "geoContextualAnchor.validUntil",
    );
  }

  if (
    anchor.status === "expired"
    && anchor.validUntil === undefined
  ) {
    throw contextualAnchorError(
      "EXPIRED_CONTEXTUAL_ANCHOR_WITHOUT_VALIDITY_BOUNDARY",
      "Expired contextual anchor requires a validity boundary.",
      "geoContextualAnchor.validUntil",
    );
  }

  if (
    anchor.supersedes.includes(
      anchor.id,
    )
    || anchor.supersededBy
      .includes(
        anchor.id,
      )
  ) {
    throw contextualAnchorError(
      "SELF_SUPERSESSION",
      "Geo contextual anchor cannot supersede itself.",
      "geoContextualAnchor",
    );
  }

  assertNoOverlap(
    anchor.supersedes,
    anchor.supersededBy,
    "Geo contextual anchor cannot both supersede and be superseded by the same record.",
    "geoContextualAnchor",
  );

  if (
    anchor.status === "superseded"
    && anchor.supersededBy.length === 0
  ) {
    throw contextualAnchorError(
      "SUPERSEDED_CONTEXTUAL_ANCHOR_WITHOUT_SUCCESSOR",
      "Superseded contextual anchor must identify a successor.",
      "geoContextualAnchor.supersededBy",
    );
  }

  if (
    anchor.status !== "superseded"
    && anchor.supersededBy.length > 0
  ) {
    throw contextualAnchorError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only a superseded contextual anchor may identify a successor.",
      "geoContextualAnchor.status",
    );
  }
}


/**
 * Validate context-match request.
 */
function validateMatchRequest(
  value:
    GeoContextMatchRequest,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw contextualAnchorError(
      "INVALID_GEO_CONTEXT_MATCH_REQUEST",
      "Geo context-match request must be an ordinary object.",
    );
  }

  if (
    value.kind !== undefined
    && !isGeoContextKind(
      value.kind,
    )
  ) {
    throw contextualAnchorError(
      "INVALID_GEO_CONTEXT_KIND",
      "Context-match request contains an unsupported kind.",
    );
  }

  if (
    value.scope !== undefined
    && !isGeoContextScope(
      value.scope,
    )
  ) {
    throw contextualAnchorError(
      "INVALID_GEO_CONTEXT_SCOPE",
      "Context-match request contains an unsupported scope.",
    );
  }

  for (
    const collection
    of [
      value.participantIds,
      value.resourceIds,
      value.activityIds,
      value.governingReferenceIds,
    ]
  ) {
    if (
      collection !== undefined
    ) {
      validateStringCollection(
        collection,
        "geoContextMatchRequest",
      );
    }
  }
}


/**
 * Compare requested IDs with one contextual collection.
 */
function compareRequestedIds(
  dimension:
    string,

  requested:
    readonly string[]
    | undefined,

  available:
    readonly string[],

  matched:
    string[],

  missing:
    string[],
): void {
  if (
    requested === undefined
  ) {
    return;
  }

  const availableSet =
    new Set(
      available,
    );

  if (
    requested.every(
      identifier =>
        availableSet.has(
          identifier,
        ),
    )
  ) {
    matched.push(
      dimension,
    );
  } else {
    missing.push(
      dimension,
    );
  }
}


/**
 * Freeze match result.
 */
function frozenMatchResult(
  contextualAnchorId:
    GeoContextualAnchorId,

  status:
    GeoContextMatchResult["status"],

  reason:
    string,

  matchedDimensions:
    readonly string[],

  missingDimensions:
    readonly string[],
): GeoContextMatchResult {
  return Object.freeze({
    contextualAnchorId,

    status,

    reason,

    matchedDimensions:
      frozenStrings(
        matchedDimensions,
      ),

    missingDimensions:
      frozenStrings(
        missingDimensions,
      ),
  });
}


/**
 * Freeze complete context.
 */
function freezeContext(
  value:
    GeoContextDefinition,
): GeoContextDefinition {
  return deepFreeze({
    id:
      value.id,

    kind:
      value.kind,

    ...(value.name !== undefined
      ? {
          name:
            value.name,
        }
      : {}),

    scope:
      value.scope,

    description:
      value.description,

    participants:
      value.participants.map(
        participant => ({
          ...participant,
        }),
      ),

    resources:
      value.resources.map(
        resource => ({
          ...resource,
        }),
      ),

    activities:
      value.activities.map(
        activity => ({
          ...activity,
        }),
      ),

    governingReferences:
      value.governingReferences.map(
        reference => ({
          ...reference,

          evidenceIds:
            [
              ...reference.evidenceIds,
            ],
        }),
      ),

    conditions:
      value.conditions.map(
        condition => ({
          ...condition,

          ...(condition.value !== undefined
            ? {
                value:
                  cloneContextValue(
                    condition.value,
                  ),
              }
            : {}),

          evidenceIds:
            [
              ...condition.evidenceIds,
            ],

          unknowns:
            [
              ...condition.unknowns,
            ],

          conflicts:
            [
              ...condition.conflicts,
            ],
        }),
      ),

    attributes:
      value.attributes.map(
        attribute => ({
          ...attribute,

          value:
            cloneContextValue(
              attribute.value,
            ),

          evidenceIds:
            [
              ...attribute.evidenceIds,
            ],
        }),
      ),
  });
}


/**
 * Freeze contextual source.
 */
function freezeSource(
  value:
    GeoContextualAnchorSource,
): GeoContextualAnchorSource {
  return Object.freeze({
    id:
      value.id,

    method:
      value.method,

    ...(value.providerId !== undefined
      ? {
          providerId:
            value.providerId,
        }
      : {}),

    ...(value.reference !== undefined
      ? {
          reference:
            value.reference,
        }
      : {}),
  });
}


/**
 * Freeze attribution.
 */
function freezeAttribution(
  value:
    GeoContextualAnchorAttribution,
): GeoContextualAnchorAttribution {
  return Object.freeze({
    observerContextId:
      value.observerContextId,

    ...(value.operationId !== undefined
      ? {
          operationId:
            value.operationId,
        }
      : {}),

    ...(value.contextId !== undefined
      ? {
          contextId:
            value.contextId,
        }
      : {}),

    ...(value.providerId !== undefined
      ? {
          providerId:
            value.providerId,
        }
      : {}),
  });
}


/**
 * Contextual-anchor structural failure vocabulary.
 */
export type GeoContextualAnchorErrorCode =
  | "INVALID_GEO_CONTEXTUAL_ANCHOR_INPUT"
  | "INVALID_GEO_CONTEXTUAL_ANCHOR"
  | "INVALID_GEO_CONTEXTUAL_ANCHOR_TYPE"
  | "INVALID_GEO_CONTEXTUAL_ANCHOR_STATUS"
  | "INVALID_GEO_CONTEXTUAL_SUBJECT"
  | "INVALID_GEO_CONTEXT"
  | "INVALID_GEO_CONTEXT_KIND"
  | "INVALID_GEO_CONTEXT_SCOPE"
  | "INVALID_GEO_CONTEXT_PARTICIPANT_KIND"
  | "INVALID_GEO_CONTEXT_RESOURCE_KIND"
  | "INVALID_GEO_CONTEXT_GOVERNING_KIND"
  | "INVALID_GEO_CONTEXT_APPLICABILITY"
  | "INVALID_GEO_CONTEXT_CONDITION_OPERATOR"
  | "INVALID_GEO_CONTEXT_VALUE"
  | "INVALID_GEO_CONTEXTUAL_SOURCE"
  | "INVALID_GEO_CONTEXTUAL_ANCHOR_METHOD"
  | "INVALID_GEO_CONTEXTUAL_ATTRIBUTION"
  | "CONTEXTUAL_ANCHOR_ID_COLLISION"
  | "CONTEXTUAL_TEMPORAL_REFERENCE_MISMATCH"
  | "CONTEXTUAL_SPATIAL_REFERENCE_MISMATCH"
  | "CONTEXTUAL_ANCHOR_SUBJECT_MISMATCH"
  | "CUSTOM_GEO_CONTEXT_WITHOUT_NAME"
  | "NAMED_NONCUSTOM_GEO_CONTEXT"
  | "UNKNOWN_CONTEXT_WITHOUT_UNKNOWN"
  | "EXISTENCE_CONDITION_WITH_VALUE"
  | "CONTEXT_CONDITION_WITHOUT_VALUE"
  | "INVALID_GEO_CONTEXTUAL_VALIDITY"
  | "EXPIRED_CONTEXTUAL_ANCHOR_WITHOUT_VALIDITY_BOUNDARY"
  | "INVALID_GEO_CONTEXT_MATCH_REQUEST"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_CONTEXTUAL_ANCHOR_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "INVALID_GEO_CONTEXTUAL_TIMESTAMP"
  | "INVALID_GEO_CONTEXTUAL_FIELD"
  | "DUPLICATE_GEO_CONTEXTUAL_VALUE"
  | "OVERLAPPING_GEO_CONTEXTUAL_VALUES";


export interface GeoContextualAnchorErrorOptions {
  readonly code:
    GeoContextualAnchorErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical contextual-anchor structural failure.
 */
export class GeoContextualAnchorError
  extends Error {

  readonly code:
    GeoContextualAnchorErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      GeoContextualAnchorErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "GeoContextualAnchorError";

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


/**
 * Construct bounded contextual-anchor error.
 */
function contextualAnchorError(
  code:
    GeoContextualAnchorErrorCode,

  message:
    string,

  path?:
    string,
): GeoContextualAnchorError {
  return new GeoContextualAnchorError({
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
 * Validate an array of ordinary objects.
 */
function validateObjectArray(
  value:
    unknown,

  path:
    string,
): asserts value is readonly Record<
  string,
  any
>[] {
  if (
    !Array.isArray(
      value,
    )
    || value.some(
      item =>
        !isOrdinaryRecord(
          item,
        ),
    )
  ) {
    throw contextualAnchorError(
      "INVALID_GEO_CONTEXTUAL_FIELD",
      `${path} must be an array of ordinary objects.`,
      path,
    );
  }
}


/**
 * Validate selected optional string properties.
 */
function validateOptionalStrings(
  value:
    Record<
      string,
      any
    >,

  names:
    readonly string[],

  path:
    string,
): void {
  for (
    const name
    of names
  ) {
    if (
      value[name] !== undefined
    ) {
      validateRequiredString(
        value[name],
        `${path}.${name}`,
      );
    }
  }
}


/**
 * Validate structural name.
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
    throw contextualAnchorError(
      "INVALID_GEO_CONTEXTUAL_FIELD",
      `${path} contains unsupported characters.`,
      path,
    );
  }
}


/**
 * Portable contextual-value guard.
 */
function isContextValue(
  value:
    unknown,
): value is GeoContextValue {
  if (
    value === null
    || typeof value === "string"
    || typeof value === "boolean"
  ) {
    return true;
  }

  if (
    typeof value === "number"
  ) {
    return Number.isFinite(
      value,
    );
  }

  if (
    Array.isArray(
      value,
    )
  ) {
    return value.every(
      item =>
        isContextValue(
          item,
        ),
    );
  }

  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    return false;
  }

  return Object.values(
    value,
  ).every(
    item =>
      isContextValue(
        item,
      ),
  );
}


/**
 * Clone portable contextual value.
 */
function cloneContextValue(
  value:
    GeoContextValue,
): GeoContextValue {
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
        item =>
          cloneContextValue(
            item,
          ),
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
          cloneContextValue(
            item,
          ),
        ],
      ),
    ),
  );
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
    throw contextualAnchorError(
      "INVALID_GEO_CONTEXTUAL_FIELD",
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
    throw contextualAnchorError(
      "INVALID_GEO_CONTEXTUAL_FIELD",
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
    throw contextualAnchorError(
      "INVALID_GEO_CONTEXTUAL_TIMESTAMP",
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
      throw contextualAnchorError(
        "DUPLICATE_GEO_CONTEXTUAL_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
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
  const right =
    new Set(
      second,
    );

  if (
    first.some(
      value =>
        right.has(
          value,
        ),
    )
  ) {
    throw contextualAnchorError(
      "OVERLAPPING_GEO_CONTEXTUAL_VALUES",
      message,
      path,
    );
  }
}


/**
 * Immutable de-duplicated strings.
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
 * Copy and freeze strings.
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


/**
 * Freeze ordinary contextual-anchor-owned structure.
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
