/**
 * NIMMS / OpenLoop Geo
 * Canonical temporal anchor for spatial observations.
 *
 * A GeoTemporalAnchor associates one canonical GeoAnchor with an
 * explicit temporal position or interval.
 *
 * It preserves:
 *
 *   - stable temporal-anchor identity;
 *   - the referenced spatial anchor;
 *   - subject identity;
 *   - temporal representation;
 *   - temporal reference system;
 *   - start, end, duration, or external temporal reference;
 *   - temporal uncertainty;
 *   - source and method;
 *   - evidence, assumptions, unknowns, and conflicts;
 *   - attribution and recording time;
 *   - immutable supersession history.
 *
 * It does NOT:
 *
 *   - modify the referenced spatial anchor;
 *   - infer movement between anchors;
 *   - interpolate missing positions;
 *   - establish event sequence beyond represented boundaries;
 *   - infer recurrence;
 *   - convert between calendar systems;
 *   - convert between time scales;
 *   - resolve clock drift;
 *   - establish simultaneity;
 *   - establish causality;
 *   - prove that a subject occupied a position;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   spatial anchor       != temporal anchor
 *   observation time     != occurrence time
 *   instant              != interval
 *   interval             != duration
 *   timestamp            != exact time
 *   clock precision      != clock accuracy
 *   overlapping time     != simultaneity
 *   sequence             != causality
 *   valid during         != continuously present
 *   source identified    != source trusted
 *   evidence attached    != evidence true
 *   superseded           != erased
 */

import type {
  GeoAnchor,
  GeoAnchorId,
  GeoAnchorSubject,
} from "./anchor";

import {
  assertGeoAnchor,
  hasUnresolvedGeoAnchor,
} from "./anchor";


/**
 * Structural discriminator.
 */
export const GEO_TEMPORAL_ANCHOR_TYPE =
  "openloop-geo-temporal-anchor" as const;


/**
 * Stable temporal-anchor identifier.
 */
export type GeoTemporalAnchorId =
  string;


/**
 * Temporal-anchor lifecycle.
 */
export const GEO_TEMPORAL_ANCHOR_STATUSES =
  Object.freeze([
    "active",
    "expired",
    "superseded",
    "retired",
    "historical",
  ] as const);


export type GeoTemporalAnchorStatus =
  typeof GEO_TEMPORAL_ANCHOR_STATUSES[number];


/**
 * Temporal representations.
 *
 * `instant`
 *     One represented temporal point.
 *
 * `interval`
 *     A bounded or partially bounded temporal interval.
 *
 * `duration`
 *     A duration associated with the anchor without claiming an
 *     absolute start or end.
 *
 * `external`
 *     Temporal structure is represented by an external reference.
 *
 * `unknown`
 *     Temporal representation cannot currently be determined.
 */
export const GEO_TEMPORAL_REPRESENTATIONS =
  Object.freeze([
    "instant",
    "interval",
    "duration",
    "external",
    "unknown",
  ] as const);


export type GeoTemporalRepresentation =
  typeof GEO_TEMPORAL_REPRESENTATIONS[number];


/**
 * Temporal-boundary inclusion.
 */
export const GEO_TEMPORAL_BOUNDARY_MODES =
  Object.freeze([
    "inclusive",
    "exclusive",
    "unknown",
  ] as const);


export type GeoTemporalBoundaryMode =
  typeof GEO_TEMPORAL_BOUNDARY_MODES[number];


/**
 * Temporal precision.
 *
 * Precision describes represented granularity, not accuracy.
 */
export const GEO_TEMPORAL_PRECISIONS =
  Object.freeze([
    "nanosecond",
    "microsecond",
    "millisecond",
    "second",
    "minute",
    "hour",
    "day",
    "month",
    "year",
    "unknown",
  ] as const);


export type GeoTemporalPrecision =
  typeof GEO_TEMPORAL_PRECISIONS[number];


/**
 * Duration units.
 */
export const GEO_TEMPORAL_DURATION_UNITS =
  Object.freeze([
    "nanosecond",
    "microsecond",
    "millisecond",
    "second",
    "minute",
    "hour",
    "day",
    "week",
    "month",
    "year",
    "unknown",
  ] as const);


export type GeoTemporalDurationUnit =
  typeof GEO_TEMPORAL_DURATION_UNITS[number];


/**
 * Temporal anchoring methods.
 *
 * These describe how temporal structure entered the record. They do not
 * independently establish accuracy or truth.
 */
export const GEO_TEMPORAL_ANCHOR_METHODS =
  Object.freeze([
    "declared",
    "observed",
    "measured",
    "clocked",
    "timestamped",
    "scheduled",
    "derived",
    "imported",
    "external",
    "unknown",
  ] as const);


export type GeoTemporalAnchorMethod =
  typeof GEO_TEMPORAL_ANCHOR_METHODS[number];


/**
 * Temporal uncertainty direction.
 *
 * `symmetric`
 *     The same uncertainty applies before and after the represented
 *     temporal value.
 *
 * `asymmetric`
 *     Separate before and after uncertainty values are supplied.
 *
 * `unknown`
 *     The uncertainty shape cannot currently be determined.
 */
export const GEO_TEMPORAL_UNCERTAINTY_MODES =
  Object.freeze([
    "symmetric",
    "asymmetric",
    "unknown",
  ] as const);


export type GeoTemporalUncertaintyMode =
  typeof GEO_TEMPORAL_UNCERTAINTY_MODES[number];


/**
 * Temporal reference system.
 *
 * `calendar` identifies the civil or application calendar interpretation.
 * `timeScale` identifies the declared time scale.
 * `timeZone` records the originating zone when relevant.
 *
 * This module performs no conversion between these systems.
 */
export interface GeoTemporalReference {
  readonly calendar:
    string;

  readonly timeScale:
    string;

  readonly timeZone?:
    string;

  readonly authority?:
    string;

  readonly version?:
    string;

  readonly reference?:
    string;
}


/**
 * One temporal boundary.
 */
export interface GeoTemporalBoundary {
  readonly at:
    string;

  readonly mode:
    GeoTemporalBoundaryMode;

  readonly precision:
    GeoTemporalPrecision;
}


/**
 * One temporal instant.
 */
export interface GeoTemporalInstant {
  readonly representation:
    "instant";

  readonly instant:
    GeoTemporalBoundary;
}


/**
 * One temporal interval.
 *
 * At least one boundary must be present. An interval with only a start
 * or only an end is explicitly open on the missing side.
 */
export interface GeoTemporalInterval {
  readonly representation:
    "interval";

  readonly start?:
    GeoTemporalBoundary;

  readonly end?:
    GeoTemporalBoundary;
}


/**
 * One explicit duration.
 *
 * Duration is descriptive and does not establish a start or end.
 */
export interface GeoTemporalDuration {
  readonly representation:
    "duration";

  readonly value:
    number;

  readonly unit:
    GeoTemporalDurationUnit;

  readonly approximate:
    boolean;
}


/**
 * External temporal representation.
 */
export interface GeoExternalTemporalPosition {
  readonly representation:
    "external";

  readonly reference:
    string;
}


/**
 * Unknown temporal representation.
 */
export interface GeoUnknownTemporalPosition {
  readonly representation:
    "unknown";

  readonly description?:
    string;
}


/**
 * Canonical temporal-position union.
 */
export type GeoTemporalPosition =
  | GeoTemporalInstant
  | GeoTemporalInterval
  | GeoTemporalDuration
  | GeoExternalTemporalPosition
  | GeoUnknownTemporalPosition;


/**
 * Symmetric temporal uncertainty.
 */
export interface GeoSymmetricTemporalUncertainty {
  readonly mode:
    "symmetric";

  readonly value:
    number;

  readonly unit:
    GeoTemporalDurationUnit;

  readonly confidence?:
    string;

  readonly method?:
    string;
}


/**
 * Asymmetric temporal uncertainty.
 */
export interface GeoAsymmetricTemporalUncertainty {
  readonly mode:
    "asymmetric";

  readonly before:
    number;

  readonly after:
    number;

  readonly unit:
    GeoTemporalDurationUnit;

  readonly confidence?:
    string;

  readonly method?:
    string;
}


/**
 * Unknown temporal uncertainty.
 */
export interface GeoUnknownTemporalUncertainty {
  readonly mode:
    "unknown";

  readonly description?:
    string;
}


/**
 * Canonical temporal uncertainty.
 */
export type GeoTemporalUncertainty =
  | GeoSymmetricTemporalUncertainty
  | GeoAsymmetricTemporalUncertainty
  | GeoUnknownTemporalUncertainty;


/**
 * Temporal-source attribution.
 */
export interface GeoTemporalAnchorSource {
  readonly id:
    string;

  readonly method:
    GeoTemporalAnchorMethod;

  readonly providerId?:
    string;

  readonly clockId?:
    string;

  readonly reference?:
    string;
}


/**
 * Observer attribution.
 */
export interface GeoTemporalAnchorAttribution {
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
 * Canonical immutable temporal anchor.
 *
 * The complete GeoAnchor is retained to preserve the exact spatial
 * observation associated with the temporal structure.
 */
export interface GeoTemporalAnchor {
  readonly id:
    GeoTemporalAnchorId;

  readonly type:
    typeof GEO_TEMPORAL_ANCHOR_TYPE;

  readonly status:
    GeoTemporalAnchorStatus;

  readonly anchorId:
    GeoAnchorId;

  readonly anchor:
    GeoAnchor;

  readonly subject:
    GeoAnchorSubject;

  readonly temporal:
    GeoTemporalPosition;

  readonly reference:
    GeoTemporalReference;

  readonly uncertainty?:
    GeoTemporalUncertainty;

  readonly source:
    GeoTemporalAnchorSource;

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
    GeoTemporalAnchorAttribution;

  /**
   * Time at which this temporal association was recorded.
   *
   * This is distinct from the temporal position represented above.
   */
  readonly recordedAt:
    string;

  readonly supersedes:
    readonly GeoTemporalAnchorId[];

  readonly supersededBy:
    readonly GeoTemporalAnchorId[];
}


/**
 * Input accepted by createGeoTemporalAnchor().
 */
export interface CreateGeoTemporalAnchorInput {
  readonly id:
    GeoTemporalAnchorId;

  readonly status?:
    GeoTemporalAnchorStatus;

  readonly anchor:
    GeoAnchor;

  readonly temporal:
    GeoTemporalPosition;

  readonly reference:
    GeoTemporalReference;

  readonly uncertainty?:
    GeoTemporalUncertainty;

  readonly source:
    GeoTemporalAnchorSource;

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
    GeoTemporalAnchorAttribution;

  readonly recordedAt:
    string;

  readonly supersedes?:
    readonly GeoTemporalAnchorId[];

  readonly supersededBy?:
    readonly GeoTemporalAnchorId[];
}


/**
 * Result of testing one timestamp against a temporal anchor.
 *
 * `matched`
 *     The timestamp falls within the explicitly represented instant or
 *     interval boundary.
 *
 * `not-matched`
 *     The timestamp falls outside the represented boundary.
 *
 * `unknown`
 *     The temporal representation cannot support the comparison.
 *
 * Matching does not establish that the anchored subject was physically
 * present.
 */
export interface GeoTemporalMatchResult {
  readonly temporalAnchorId:
    GeoTemporalAnchorId;

  readonly status:
    "matched"
    | "not-matched"
    | "unknown";

  readonly reason:
    string;
}


/**
 * Create one canonical immutable temporal anchor.
 */
export function createGeoTemporalAnchor(
  input:
    CreateGeoTemporalAnchorInput,
): GeoTemporalAnchor {
  validateCreateInput(
    input,
  );

  const temporalAnchor:
    GeoTemporalAnchor = {
      id:
        input.id,

      type:
        GEO_TEMPORAL_ANCHOR_TYPE,

      status:
        input.status
        ?? "active",

      anchorId:
        input.anchor.id,

      anchor:
        input.anchor,

      subject:
        input.anchor.subject,

      temporal:
        freezeTemporalPosition(
          input.temporal,
        ),

      reference:
        freezeTemporalReference(
          input.reference,
        ),

      ...(input.uncertainty
        !== undefined
        ? {
            uncertainty:
              freezeTemporalUncertainty(
                input.uncertainty,
              ),
          }
        : {}),

      source:
        freezeSource(
          input.source,
        ),

      evidenceIds:
        uniqueStrings([
          ...input.anchor.evidenceIds,
          ...(input.evidenceIds
            ?? []),
        ]),

      assumptions:
        uniqueStrings([
          ...input.anchor.assumptions,
          ...(input.assumptions
            ?? []),
        ]),

      unknowns:
        uniqueStrings([
          ...input.anchor.unknowns,
          ...(input.unknowns
            ?? []),
        ]),

      conflicts:
        uniqueStrings([
          ...input.anchor.conflicts,
          ...(input.conflicts
            ?? []),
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

  assertGeoTemporalAnchor(
    temporalAnchor,
  );

  return deepFreeze(
    temporalAnchor,
  );
}


/**
 * Validate a temporal anchor crossing provider, repository, transport,
 * composition, or test boundaries.
 */
export function assertGeoTemporalAnchor(
  value:
    unknown,
): asserts value is GeoTemporalAnchor {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw temporalAnchorError(
      "INVALID_GEO_TEMPORAL_ANCHOR",
      "Geo temporal anchor must be an ordinary object.",
    );
  }

  if (
    value.type
    !== GEO_TEMPORAL_ANCHOR_TYPE
  ) {
    throw temporalAnchorError(
      "INVALID_GEO_TEMPORAL_ANCHOR_TYPE",
      "Geo temporal anchor has an invalid type discriminator.",
      "geoTemporalAnchor.type",
    );
  }

  validateRequiredString(
    value.id,
    "geoTemporalAnchor.id",
  );

  if (
    !isGeoTemporalAnchorStatus(
      value.status,
    )
  ) {
    throw temporalAnchorError(
      "INVALID_GEO_TEMPORAL_ANCHOR_STATUS",
      "Geo temporal anchor has an unsupported lifecycle status.",
      "geoTemporalAnchor.status",
    );
  }

  validateRequiredString(
    value.anchorId,
    "geoTemporalAnchor.anchorId",
  );

  assertGeoAnchor(
    value.anchor,
  );

  validateSubjectSnapshot(
    value.subject,
  );

  validateTemporalPosition(
    value.temporal,
  );

  validateTemporalReference(
    value.reference,
  );

  if (
    value.uncertainty !== undefined
  ) {
    validateTemporalUncertainty(
      value.uncertainty,
    );
  }

  validateSource(
    value.source,
  );

  validateStringCollection(
    value.evidenceIds,
    "geoTemporalAnchor.evidenceIds",
  );

  validateStringCollection(
    value.assumptions,
    "geoTemporalAnchor.assumptions",
  );

  validateStringCollection(
    value.unknowns,
    "geoTemporalAnchor.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "geoTemporalAnchor.conflicts",
  );

  validateStringCollection(
    value.labels,
    "geoTemporalAnchor.labels",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.recordedAt,
    "geoTemporalAnchor.recordedAt",
  );

  validateStringCollection(
    value.supersedes,
    "geoTemporalAnchor.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "geoTemporalAnchor.supersededBy",
  );

  validateTemporalAnchorSemantics(
    value as unknown as
      GeoTemporalAnchor,
  );
}


/**
 * Non-throwing temporal-anchor guard.
 */
export function isGeoTemporalAnchor(
  value:
    unknown,
): value is GeoTemporalAnchor {
  try {
    assertGeoTemporalAnchor(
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
export function isGeoTemporalAnchorStatus(
  value:
    unknown,
): value is GeoTemporalAnchorStatus {
  return includesString(
    GEO_TEMPORAL_ANCHOR_STATUSES,
    value,
  );
}


export function isGeoTemporalRepresentation(
  value:
    unknown,
): value is GeoTemporalRepresentation {
  return includesString(
    GEO_TEMPORAL_REPRESENTATIONS,
    value,
  );
}


export function isGeoTemporalBoundaryMode(
  value:
    unknown,
): value is GeoTemporalBoundaryMode {
  return includesString(
    GEO_TEMPORAL_BOUNDARY_MODES,
    value,
  );
}


export function isGeoTemporalPrecision(
  value:
    unknown,
): value is GeoTemporalPrecision {
  return includesString(
    GEO_TEMPORAL_PRECISIONS,
    value,
  );
}


export function isGeoTemporalDurationUnit(
  value:
    unknown,
): value is GeoTemporalDurationUnit {
  return includesString(
    GEO_TEMPORAL_DURATION_UNITS,
    value,
  );
}


export function isGeoTemporalAnchorMethod(
  value:
    unknown,
): value is GeoTemporalAnchorMethod {
  return includesString(
    GEO_TEMPORAL_ANCHOR_METHODS,
    value,
  );
}


export function isGeoTemporalUncertaintyMode(
  value:
    unknown,
): value is GeoTemporalUncertaintyMode {
  return includesString(
    GEO_TEMPORAL_UNCERTAINTY_MODES,
    value,
  );
}


/**
 * Return whether unresolved temporal-anchor structure remains.
 */
export function hasUnresolvedGeoTemporalAnchor(
  temporalAnchor:
    GeoTemporalAnchor,
): boolean {
  assertGeoTemporalAnchor(
    temporalAnchor,
  );

  return (
    hasUnresolvedGeoAnchor(
      temporalAnchor.anchor,
    )
    || temporalAnchor.temporal
      .representation === "unknown"
    || temporalAnchor.source.method
      === "unknown"
    || temporalAnchor.uncertainty
      ?.mode === "unknown"
    || temporalAnchor.unknowns.length
      > 0
    || temporalAnchor.conflicts.length
      > 0
  );
}


/**
 * Return whether a temporal anchor is represented as current at one
 * timestamp.
 *
 * For an instant, current means the supplied timestamp equals the
 * represented timestamp exactly after Date.parse normalization.
 *
 * For an interval, the declared boundary modes are honored.
 *
 * Duration, external, and unknown representations cannot independently
 * establish currentness and return false.
 */
export function isGeoTemporalAnchorCurrent(
  temporalAnchor:
    GeoTemporalAnchor,

  at:
    string,
): boolean {
  assertGeoTemporalAnchor(
    temporalAnchor,
  );

  validateTimestamp(
    at,
    "geoTemporalAnchor evaluation time",
  );

  if (
    temporalAnchor.status !== "active"
  ) {
    return false;
  }

  return matchGeoTemporalAnchor(
    temporalAnchor,
    at,
  ).status === "matched";
}


/**
 * Match one timestamp against the represented temporal position.
 */
export function matchGeoTemporalAnchor(
  temporalAnchor:
    GeoTemporalAnchor,

  at:
    string,
): GeoTemporalMatchResult {
  assertGeoTemporalAnchor(
    temporalAnchor,
  );

  validateTimestamp(
    at,
    "geoTemporalAnchor match time",
  );

  if (
    temporalAnchor.status !== "active"
  ) {
    return Object.freeze({
      temporalAnchorId:
        temporalAnchor.id,

      status:
        "not-matched",

      reason:
        "temporal-anchor-not-active",
    });
  }

  const time =
    Date.parse(
      at,
    );

  const temporal =
    temporalAnchor.temporal;

  switch (
    temporal.representation
  ) {
    case "instant":
      return Object.freeze({
        temporalAnchorId:
          temporalAnchor.id,

        status:
          time === Date.parse(
            temporal.instant.at,
          )
            ? "matched"
            : "not-matched",

        reason:
          time === Date.parse(
            temporal.instant.at,
          )
            ? "temporal-instant-matched"
            : "temporal-instant-not-matched",
      });

    case "interval": {
      const starts =
        temporal.start === undefined
        || boundaryAdmitsLowerValue(
          time,
          temporal.start,
        );

      const ends =
        temporal.end === undefined
        || boundaryAdmitsUpperValue(
          time,
          temporal.end,
        );

      return Object.freeze({
        temporalAnchorId:
          temporalAnchor.id,

        status:
          starts && ends
            ? "matched"
            : "not-matched",

        reason:
          starts && ends
            ? "temporal-interval-matched"
            : "temporal-interval-not-matched",
      });
    }

    case "duration":
      return Object.freeze({
        temporalAnchorId:
          temporalAnchor.id,

        status:
          "unknown",

        reason:
          "duration-has-no-absolute-boundary",
      });

    case "external":
      return Object.freeze({
        temporalAnchorId:
          temporalAnchor.id,

        status:
          "unknown",

        reason:
          "external-temporal-reference-not-resolved",
      });

    case "unknown":
      return Object.freeze({
        temporalAnchorId:
          temporalAnchor.id,

        status:
          "unknown",

        reason:
          "temporal-position-unknown",
      });
  }
}


/**
 * Return whether two temporal intervals explicitly overlap.
 *
 * Only interval representations can establish overlap. This operation
 * does not account for temporal uncertainty and does not establish
 * simultaneity.
 */
export function doGeoTemporalAnchorsOverlap(
  first:
    GeoTemporalAnchor,

  second:
    GeoTemporalAnchor,
): boolean
  | undefined {
  assertGeoTemporalAnchor(
    first,
  );

  assertGeoTemporalAnchor(
    second,
  );

  if (
    first.temporal.representation
    !== "interval"
    || second.temporal.representation
    !== "interval"
  ) {
    return undefined;
  }

  const firstStart =
    first.temporal.start === undefined
      ? Number.NEGATIVE_INFINITY
      : Date.parse(
          first.temporal.start.at,
        );

  const firstEnd =
    first.temporal.end === undefined
      ? Number.POSITIVE_INFINITY
      : Date.parse(
          first.temporal.end.at,
        );

  const secondStart =
    second.temporal.start === undefined
      ? Number.NEGATIVE_INFINITY
      : Date.parse(
          second.temporal.start.at,
        );

  const secondEnd =
    second.temporal.end === undefined
      ? Number.POSITIVE_INFINITY
      : Date.parse(
          second.temporal.end.at,
        );

  if (
    firstEnd < secondStart
    || secondEnd < firstStart
  ) {
    return false;
  }

  if (
    firstEnd === secondStart
  ) {
    return (
      first.temporal.end?.mode
      === "inclusive"
      && second.temporal.start?.mode
      === "inclusive"
    );
  }

  if (
    secondEnd === firstStart
  ) {
    return (
      second.temporal.end?.mode
      === "inclusive"
      && first.temporal.start?.mode
      === "inclusive"
    );
  }

  return true;
}


/**
 * Return whether both temporal anchors refer to the same spatial anchor.
 */
export function shareGeoSpatialAnchor(
  first:
    GeoTemporalAnchor,

  second:
    GeoTemporalAnchor,
): boolean {
  assertGeoTemporalAnchor(
    first,
  );

  assertGeoTemporalAnchor(
    second,
  );

  return first.anchorId
    === second.anchorId;
}


/**
 * Validate factory input.
 */
function validateCreateInput(
  input:
    CreateGeoTemporalAnchorInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw temporalAnchorError(
      "INVALID_GEO_TEMPORAL_ANCHOR_INPUT",
      "Geo temporal-anchor input must be an ordinary object.",
    );
  }

  const normalized:
    GeoTemporalAnchor = {
      id:
        input.id,

      type:
        GEO_TEMPORAL_ANCHOR_TYPE,

      status:
        input.status
        ?? "active",

      anchorId:
        input.anchor.id,

      anchor:
        input.anchor,

      subject:
        input.anchor.subject,

      temporal:
        input.temporal,

      reference:
        input.reference,

      ...(input.uncertainty
        !== undefined
        ? {
            uncertainty:
              input.uncertainty,
          }
        : {}),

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

      supersedes:
        input.supersedes
        ?? [],

      supersededBy:
        input.supersededBy
        ?? [],
    };

  assertGeoTemporalAnchor(
    normalized,
  );
}


/**
 * Validate the retained subject snapshot.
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
    throw temporalAnchorError(
      "INVALID_GEO_TEMPORAL_SUBJECT",
      "Geo temporal subject must be an ordinary object.",
      "geoTemporalAnchor.subject",
    );
  }

  validateRequiredString(
    value.id,
    "geoTemporalAnchor.subject.id",
  );

  validateRequiredString(
    value.kind,
    "geoTemporalAnchor.subject.kind",
  );

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "geoTemporalAnchor.subject.reference",
    );
  }

  if (
    value.displayName !== undefined
  ) {
    validateRequiredString(
      value.displayName,
      "geoTemporalAnchor.subject.displayName",
    );
  }
}


/**
 * Validate temporal-position union.
 */
function validateTemporalPosition(
  value:
    unknown,
): asserts value is GeoTemporalPosition {
  if (
    !isOrdinaryRecord(
      value,
    )
    || !isGeoTemporalRepresentation(
      value.representation,
    )
  ) {
    throw temporalAnchorError(
      "INVALID_GEO_TEMPORAL_POSITION",
      "Geo temporal position is invalid.",
      "geoTemporalAnchor.temporal",
    );
  }

  switch (
    value.representation
  ) {
    case "instant":
      validateBoundary(
        value.instant,
        "geoTemporalAnchor.temporal.instant",
      );
      return;

    case "interval":
      if (
        value.start === undefined
        && value.end === undefined
      ) {
        throw temporalAnchorError(
          "EMPTY_GEO_TEMPORAL_INTERVAL",
          "Geo temporal interval requires a start or end boundary.",
          "geoTemporalAnchor.temporal",
        );
      }

      if (
        value.start !== undefined
      ) {
        validateBoundary(
          value.start,
          "geoTemporalAnchor.temporal.start",
        );
      }

      if (
        value.end !== undefined
      ) {
        validateBoundary(
          value.end,
          "geoTemporalAnchor.temporal.end",
        );
      }

      if (
        value.start !== undefined
        && value.end !== undefined
        && Date.parse(
          value.end.at,
        ) < Date.parse(
          value.start.at,
        )
      ) {
        throw temporalAnchorError(
          "TEMPORAL_INTERVAL_END_BEFORE_START",
          "Geo temporal interval cannot end before it starts.",
          "geoTemporalAnchor.temporal.end",
        );
      }

      if (
        value.start !== undefined
        && value.end !== undefined
        && Date.parse(
          value.end.at,
        ) === Date.parse(
          value.start.at,
        )
        && (
          value.start.mode
          === "exclusive"
          || value.end.mode
          === "exclusive"
        )
      ) {
        throw temporalAnchorError(
          "EMPTY_EXCLUSIVE_TEMPORAL_INTERVAL",
          "Equal temporal boundaries cannot form an exclusive interval.",
          "geoTemporalAnchor.temporal",
        );
      }

      return;

    case "duration":
      validateNonNegativeNumber(
        value.value,
        "geoTemporalAnchor.temporal.value",
      );

      if (
        !isGeoTemporalDurationUnit(
          value.unit,
        )
        || value.unit === "unknown"
      ) {
        throw temporalAnchorError(
          "INVALID_GEO_TEMPORAL_DURATION_UNIT",
          "Duration requires a known temporal unit.",
          "geoTemporalAnchor.temporal.unit",
        );
      }

      if (
        typeof value.approximate
        !== "boolean"
      ) {
        throw temporalAnchorError(
          "INVALID_GEO_TEMPORAL_VALUE",
          "Duration approximate flag must be boolean.",
          "geoTemporalAnchor.temporal.approximate",
        );
      }

      return;

    case "external":
      validateRequiredString(
        value.reference,
        "geoTemporalAnchor.temporal.reference",
      );
      return;

    case "unknown":
      if (
        value.description !== undefined
      ) {
        validateRequiredString(
          value.description,
          "geoTemporalAnchor.temporal.description",
        );
      }
      return;
  }
}


/**
 * Validate one temporal boundary.
 */
function validateBoundary(
  value:
    unknown,

  path:
    string,
): asserts value is GeoTemporalBoundary {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw temporalAnchorError(
      "INVALID_GEO_TEMPORAL_BOUNDARY",
      "Geo temporal boundary must be an ordinary object.",
      path,
    );
  }

  validateTimestamp(
    value.at,
    `${path}.at`,
  );

  if (
    !isGeoTemporalBoundaryMode(
      value.mode,
    )
  ) {
    throw temporalAnchorError(
      "INVALID_GEO_TEMPORAL_BOUNDARY_MODE",
      "Geo temporal boundary has an unsupported mode.",
      `${path}.mode`,
    );
  }

  if (
    !isGeoTemporalPrecision(
      value.precision,
    )
  ) {
    throw temporalAnchorError(
      "INVALID_GEO_TEMPORAL_PRECISION",
      "Geo temporal boundary has unsupported precision.",
      `${path}.precision`,
    );
  }
}


/**
 * Validate temporal reference.
 */
function validateTemporalReference(
  value:
    unknown,
): asserts value is GeoTemporalReference {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw temporalAnchorError(
      "INVALID_GEO_TEMPORAL_REFERENCE",
      "Geo temporal reference must be an ordinary object.",
      "geoTemporalAnchor.reference",
    );
  }

  validateRequiredString(
    value.calendar,
    "geoTemporalAnchor.reference.calendar",
  );

  validateRequiredString(
    value.timeScale,
    "geoTemporalAnchor.reference.timeScale",
  );

  for (
    const [
      name,
      item,
    ]
    of [
      [
        "timeZone",
        value.timeZone,
      ],
      [
        "authority",
        value.authority,
      ],
      [
        "version",
        value.version,
      ],
      [
        "reference",
        value.reference,
      ],
    ] as const
  ) {
    if (
      item !== undefined
    ) {
      validateRequiredString(
        item,
        `geoTemporalAnchor.reference.${name}`,
      );
    }
  }
}


/**
 * Validate temporal uncertainty.
 */
function validateTemporalUncertainty(
  value:
    unknown,
): asserts value is GeoTemporalUncertainty {
  if (
    !isOrdinaryRecord(
      value,
    )
    || !isGeoTemporalUncertaintyMode(
      value.mode,
    )
  ) {
    throw temporalAnchorError(
      "INVALID_GEO_TEMPORAL_UNCERTAINTY",
      "Geo temporal uncertainty is invalid.",
      "geoTemporalAnchor.uncertainty",
    );
  }

  switch (
    value.mode
  ) {
    case "symmetric":
      validateNonNegativeNumber(
        value.value,
        "geoTemporalAnchor.uncertainty.value",
      );

      validateDurationUnit(
        value.unit,
        "geoTemporalAnchor.uncertainty.unit",
      );

      validateOptionalUncertaintyText(
        value,
      );
      return;

    case "asymmetric":
      validateNonNegativeNumber(
        value.before,
        "geoTemporalAnchor.uncertainty.before",
      );

      validateNonNegativeNumber(
        value.after,
        "geoTemporalAnchor.uncertainty.after",
      );

      validateDurationUnit(
        value.unit,
        "geoTemporalAnchor.uncertainty.unit",
      );

      validateOptionalUncertaintyText(
        value,
      );
      return;

    case "unknown":
      if (
        value.description !== undefined
      ) {
        validateRequiredString(
          value.description,
          "geoTemporalAnchor.uncertainty.description",
        );
      }
      return;
  }
}


/**
 * Validate optional uncertainty metadata.
 */
function validateOptionalUncertaintyText(
  value:
    {
      readonly confidence?:
        unknown;

      readonly method?:
        unknown;
    },
): void {
  if (
    value.confidence !== undefined
  ) {
    validateRequiredString(
      value.confidence,
      "geoTemporalAnchor.uncertainty.confidence",
    );
  }

  if (
    value.method !== undefined
  ) {
    validateRequiredString(
      value.method,
      "geoTemporalAnchor.uncertainty.method",
    );
  }
}


/**
 * Validate temporal source.
 */
function validateSource(
  value:
    unknown,
): asserts value is GeoTemporalAnchorSource {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw temporalAnchorError(
      "INVALID_GEO_TEMPORAL_SOURCE",
      "Geo temporal source must be an ordinary object.",
      "geoTemporalAnchor.source",
    );
  }

  validateRequiredString(
    value.id,
    "geoTemporalAnchor.source.id",
  );

  if (
    !isGeoTemporalAnchorMethod(
      value.method,
    )
  ) {
    throw temporalAnchorError(
      "INVALID_GEO_TEMPORAL_ANCHOR_METHOD",
      "Geo temporal source has an unsupported method.",
      "geoTemporalAnchor.source.method",
    );
  }

  for (
    const [
      name,
      item,
    ]
    of [
      [
        "providerId",
        value.providerId,
      ],
      [
        "clockId",
        value.clockId,
      ],
      [
        "reference",
        value.reference,
      ],
    ] as const
  ) {
    if (
      item !== undefined
    ) {
      validateRequiredString(
        item,
        `geoTemporalAnchor.source.${name}`,
      );
    }
  }
}


/**
 * Validate attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is GeoTemporalAnchorAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw temporalAnchorError(
      "INVALID_GEO_TEMPORAL_ATTRIBUTION",
      "Geo temporal attribution must be an ordinary object.",
      "geoTemporalAnchor.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "geoTemporalAnchor.attribution.observerContextId",
  );

  for (
    const [
      name,
      item,
    ]
    of [
      [
        "operationId",
        value.operationId,
      ],
      [
        "contextId",
        value.contextId,
      ],
      [
        "providerId",
        value.providerId,
      ],
    ] as const
  ) {
    if (
      item !== undefined
    ) {
      validateRequiredString(
        item,
        `geoTemporalAnchor.attribution.${name}`,
      );
    }
  }
}


/**
 * Validate cross-field semantics.
 */
function validateTemporalAnchorSemantics(
  temporalAnchor:
    GeoTemporalAnchor,
): void {
  if (
    temporalAnchor.id
    === temporalAnchor.anchorId
  ) {
    throw temporalAnchorError(
      "TEMPORAL_SPATIAL_ANCHOR_ID_COLLISION",
      "Temporal and spatial anchors require distinct identifiers.",
      "geoTemporalAnchor.anchorId",
    );
  }

  if (
    temporalAnchor.anchorId
    !== temporalAnchor.anchor.id
  ) {
    throw temporalAnchorError(
      "TEMPORAL_ANCHOR_REFERENCE_MISMATCH",
      "Temporal anchor ID does not match the retained spatial anchor.",
      "geoTemporalAnchor.anchorId",
    );
  }

  if (
    temporalAnchor.subject.id
    !== temporalAnchor.anchor.subject.id
    || temporalAnchor.subject.kind
    !== temporalAnchor.anchor.subject.kind
  ) {
    throw temporalAnchorError(
      "TEMPORAL_ANCHOR_SUBJECT_MISMATCH",
      "Temporal subject does not match the spatial anchor subject.",
      "geoTemporalAnchor.subject",
    );
  }

  if (
    temporalAnchor.temporal
      .representation === "unknown"
    && temporalAnchor.unknowns.length
    === 0
  ) {
    throw temporalAnchorError(
      "UNKNOWN_TEMPORAL_POSITION_WITHOUT_UNKNOWN",
      "Unknown temporal position requires an explicit unknown.",
      "geoTemporalAnchor.unknowns",
    );
  }

  if (
    temporalAnchor.source.method
    === "unknown"
    && temporalAnchor.unknowns.length
    === 0
  ) {
    throw temporalAnchorError(
      "UNKNOWN_TEMPORAL_METHOD_WITHOUT_UNKNOWN",
      "Unknown temporal anchoring method requires an explicit unknown.",
      "geoTemporalAnchor.unknowns",
    );
  }

  if (
    temporalAnchor.uncertainty?.mode
    === "unknown"
    && temporalAnchor.unknowns.length
    === 0
  ) {
    throw temporalAnchorError(
      "UNKNOWN_TEMPORAL_UNCERTAINTY_WITHOUT_UNKNOWN",
      "Unknown temporal uncertainty requires an explicit unknown.",
      "geoTemporalAnchor.unknowns",
    );
  }

  if (
    temporalAnchor.temporal
      .representation === "instant"
    && Date.parse(
      temporalAnchor.temporal
        .instant.at,
    ) > Date.parse(
      temporalAnchor.recordedAt,
    )
    && temporalAnchor.source.method
      === "observed"
  ) {
    throw temporalAnchorError(
      "OBSERVED_TEMPORAL_INSTANT_AFTER_RECORDING",
      "An observed temporal instant cannot occur after it was recorded.",
      "geoTemporalAnchor.temporal.instant.at",
    );
  }

  if (
    temporalAnchor.supersedes.includes(
      temporalAnchor.id,
    )
    || temporalAnchor.supersededBy
      .includes(
        temporalAnchor.id,
      )
  ) {
    throw temporalAnchorError(
      "SELF_SUPERSESSION",
      "Geo temporal anchor cannot supersede itself.",
      "geoTemporalAnchor",
    );
  }

  assertNoOverlap(
    temporalAnchor.supersedes,
    temporalAnchor.supersededBy,
    "Geo temporal anchor cannot both supersede and be superseded by the same record.",
    "geoTemporalAnchor",
  );

  if (
    temporalAnchor.status === "superseded"
    && temporalAnchor.supersededBy
      .length === 0
  ) {
    throw temporalAnchorError(
      "SUPERSEDED_TEMPORAL_ANCHOR_WITHOUT_SUCCESSOR",
      "Superseded temporal anchor must identify a successor.",
      "geoTemporalAnchor.supersededBy",
    );
  }

  if (
    temporalAnchor.status !== "superseded"
    && temporalAnchor.supersededBy
      .length > 0
  ) {
    throw temporalAnchorError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only a superseded temporal anchor may identify a successor.",
      "geoTemporalAnchor.status",
    );
  }
}


/**
 * Boundary comparison helpers.
 */
function boundaryAdmitsLowerValue(
  time:
    number,

  boundary:
    GeoTemporalBoundary,
): boolean {
  const value =
    Date.parse(
      boundary.at,
    );

  if (
    boundary.mode === "unknown"
  ) {
    return false;
  }

  return boundary.mode === "inclusive"
    ? time >= value
    : time > value;
}


function boundaryAdmitsUpperValue(
  time:
    number,

  boundary:
    GeoTemporalBoundary,
): boolean {
  const value =
    Date.parse(
      boundary.at,
    );

  if (
    boundary.mode === "unknown"
  ) {
    return false;
  }

  return boundary.mode === "inclusive"
    ? time <= value
    : time < value;
}


/**
 * Freeze temporal position.
 */
function freezeTemporalPosition(
  value:
    GeoTemporalPosition,
): GeoTemporalPosition {
  switch (
    value.representation
  ) {
    case "instant":
      return Object.freeze({
        representation:
          "instant",

        instant:
          freezeBoundary(
            value.instant,
          ),
      });

    case "interval":
      return Object.freeze({
        representation:
          "interval",

        ...(value.start !== undefined
          ? {
              start:
                freezeBoundary(
                  value.start,
                ),
            }
          : {}),

        ...(value.end !== undefined
          ? {
              end:
                freezeBoundary(
                  value.end,
                ),
            }
          : {}),
      });

    case "duration":
      return Object.freeze({
        representation:
          "duration",

        value:
          value.value,

        unit:
          value.unit,

        approximate:
          value.approximate,
      });

    case "external":
      return Object.freeze({
        representation:
          "external",

        reference:
          value.reference,
      });

    case "unknown":
      return Object.freeze({
        representation:
          "unknown",

        ...(value.description
          !== undefined
          ? {
              description:
                value.description,
            }
          : {}),
      });
  }
}


/**
 * Freeze temporal boundary.
 */
function freezeBoundary(
  value:
    GeoTemporalBoundary,
): GeoTemporalBoundary {
  return Object.freeze({
    at:
      value.at,

    mode:
      value.mode,

    precision:
      value.precision,
  });
}


/**
 * Freeze temporal reference.
 */
function freezeTemporalReference(
  value:
    GeoTemporalReference,
): GeoTemporalReference {
  return Object.freeze({
    calendar:
      value.calendar,

    timeScale:
      value.timeScale,

    ...(value.timeZone !== undefined
      ? {
          timeZone:
            value.timeZone,
        }
      : {}),

    ...(value.authority !== undefined
      ? {
          authority:
            value.authority,
        }
      : {}),

    ...(value.version !== undefined
      ? {
          version:
            value.version,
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
 * Freeze temporal uncertainty.
 */
function freezeTemporalUncertainty(
  value:
    GeoTemporalUncertainty,
): GeoTemporalUncertainty {
  switch (
    value.mode
  ) {
    case "symmetric":
      return Object.freeze({
        mode:
          "symmetric",

        value:
          value.value,

        unit:
          value.unit,

        ...(value.confidence
          !== undefined
          ? {
              confidence:
                value.confidence,
            }
          : {}),

        ...(value.method
          !== undefined
          ? {
              method:
                value.method,
            }
          : {}),
      });

    case "asymmetric":
      return Object.freeze({
        mode:
          "asymmetric",

        before:
          value.before,

        after:
          value.after,

        unit:
          value.unit,

        ...(value.confidence
          !== undefined
          ? {
              confidence:
                value.confidence,
            }
          : {}),

        ...(value.method
          !== undefined
          ? {
              method:
                value.method,
            }
          : {}),
      });

    case "unknown":
      return Object.freeze({
        mode:
          "unknown",

        ...(value.description
          !== undefined
          ? {
              description:
                value.description,
            }
          : {}),
      });
  }
}


/**
 * Freeze temporal source.
 */
function freezeSource(
  value:
    GeoTemporalAnchorSource,
): GeoTemporalAnchorSource {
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

    ...(value.clockId !== undefined
      ? {
          clockId:
            value.clockId,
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
    GeoTemporalAnchorAttribution,
): GeoTemporalAnchorAttribution {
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
 * Temporal-anchor structural failure vocabulary.
 */
export type GeoTemporalAnchorErrorCode =
  | "INVALID_GEO_TEMPORAL_ANCHOR_INPUT"
  | "INVALID_GEO_TEMPORAL_ANCHOR"
  | "INVALID_GEO_TEMPORAL_ANCHOR_TYPE"
  | "INVALID_GEO_TEMPORAL_ANCHOR_STATUS"
  | "INVALID_GEO_TEMPORAL_SUBJECT"
  | "INVALID_GEO_TEMPORAL_POSITION"
  | "INVALID_GEO_TEMPORAL_BOUNDARY"
  | "INVALID_GEO_TEMPORAL_BOUNDARY_MODE"
  | "INVALID_GEO_TEMPORAL_PRECISION"
  | "EMPTY_GEO_TEMPORAL_INTERVAL"
  | "TEMPORAL_INTERVAL_END_BEFORE_START"
  | "EMPTY_EXCLUSIVE_TEMPORAL_INTERVAL"
  | "INVALID_GEO_TEMPORAL_DURATION_UNIT"
  | "INVALID_GEO_TEMPORAL_REFERENCE"
  | "INVALID_GEO_TEMPORAL_UNCERTAINTY"
  | "INVALID_GEO_TEMPORAL_SOURCE"
  | "INVALID_GEO_TEMPORAL_ANCHOR_METHOD"
  | "INVALID_GEO_TEMPORAL_ATTRIBUTION"
  | "TEMPORAL_SPATIAL_ANCHOR_ID_COLLISION"
  | "TEMPORAL_ANCHOR_REFERENCE_MISMATCH"
  | "TEMPORAL_ANCHOR_SUBJECT_MISMATCH"
  | "UNKNOWN_TEMPORAL_POSITION_WITHOUT_UNKNOWN"
  | "UNKNOWN_TEMPORAL_METHOD_WITHOUT_UNKNOWN"
  | "UNKNOWN_TEMPORAL_UNCERTAINTY_WITHOUT_UNKNOWN"
  | "OBSERVED_TEMPORAL_INSTANT_AFTER_RECORDING"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_TEMPORAL_ANCHOR_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "INVALID_GEO_TEMPORAL_TIMESTAMP"
  | "INVALID_GEO_TEMPORAL_VALUE"
  | "DUPLICATE_GEO_TEMPORAL_VALUE"
  | "OVERLAPPING_GEO_TEMPORAL_VALUES";


export interface GeoTemporalAnchorErrorOptions {
  readonly code:
    GeoTemporalAnchorErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical temporal-anchor structural failure.
 */
export class GeoTemporalAnchorError
  extends Error {

  readonly code:
    GeoTemporalAnchorErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      GeoTemporalAnchorErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "GeoTemporalAnchorError";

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
 * Construct bounded temporal-anchor error.
 */
function temporalAnchorError(
  code:
    GeoTemporalAnchorErrorCode,

  message:
    string,

  path?:
    string,
): GeoTemporalAnchorError {
  return new GeoTemporalAnchorError({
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
 * Validate a known duration unit.
 */
function validateDurationUnit(
  value:
    unknown,

  path:
    string,
): asserts value is Exclude<
  GeoTemporalDurationUnit,
  "unknown"
> {
  if (
    !isGeoTemporalDurationUnit(
      value,
    )
    || value === "unknown"
  ) {
    throw temporalAnchorError(
      "INVALID_GEO_TEMPORAL_DURATION_UNIT",
      `${path} must use a known temporal duration unit.`,
      path,
    );
  }
}


/**
 * Validate non-negative finite number.
 */
function validateNonNegativeNumber(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isFinite(
      value,
    )
    || value < 0
  ) {
    throw temporalAnchorError(
      "INVALID_GEO_TEMPORAL_VALUE",
      `${path} must be a non-negative finite number.`,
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
    throw temporalAnchorError(
      "INVALID_GEO_TEMPORAL_VALUE",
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
    throw temporalAnchorError(
      "INVALID_GEO_TEMPORAL_VALUE",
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
    throw temporalAnchorError(
      "INVALID_GEO_TEMPORAL_TIMESTAMP",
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
      throw temporalAnchorError(
        "DUPLICATE_GEO_TEMPORAL_VALUE",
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
    throw temporalAnchorError(
      "OVERLAPPING_GEO_TEMPORAL_VALUES",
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
 * Freeze ordinary temporal-anchor-owned structure.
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
