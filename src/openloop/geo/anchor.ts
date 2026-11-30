/**
 * NIMMS / OpenLoop Geo
 * Canonical geographic/spatial anchor.
 *
 * A GeoAnchor associates one subject with one explicit spatial position
 * inside one declared reference frame.
 *
 * It preserves:
 *
 *   - stable anchor identity;
 *   - subject identity and kind;
 *   - spatial reference frame;
 *   - coordinate representation;
 *   - altitude/elevation when explicitly known;
 *   - positional uncertainty;
 *   - source and method;
 *   - evidence, assumptions, unknowns, and conflicts;
 *   - attribution and observation time;
 *   - optional validity interval;
 *   - immutable supersession history.
 *
 * It does NOT:
 *
 *   - infer where a subject is located;
 *   - geocode names or addresses;
 *   - reverse-geocode coordinates;
 *   - calculate routes;
 *   - infer containment;
 *   - infer jurisdiction;
 *   - infer proximity;
 *   - establish topology;
 *   - transform coordinate systems;
 *   - claim measurement precision beyond supplied uncertainty;
 *   - establish that a coordinate observation is true;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   anchor              != subject
 *   coordinate          != place
 *   observed position   != exact position
 *   precision           != accuracy
 *   uncertainty         != error
 *   reference frame     != jurisdiction
 *   proximity           != containment
 *   altitude            != terrain elevation
 *   source identified   != source trusted
 *   evidence attached   != evidence true
 *   superseded          != erased
 */


/**
 * Structural discriminator.
 */
export const GEO_ANCHOR_TYPE =
  "openloop-geo-anchor" as const;


/**
 * Stable anchor identifier.
 */
export type GeoAnchorId =
  string;


/**
 * Anchor lifecycle.
 */
export const GEO_ANCHOR_STATUSES =
  Object.freeze([
    "active",
    "expired",
    "superseded",
    "retired",
    "historical",
  ] as const);


export type GeoAnchorStatus =
  typeof GEO_ANCHOR_STATUSES[number];


/**
 * Subject kinds admitted at the universal Geo boundary.
 *
 * These describe what is being spatially anchored rather than how its
 * position was obtained.
 */
export const GEO_ANCHOR_SUBJECT_KINDS =
  Object.freeze([
    "person",
    "device",
    "vehicle",
    "asset",
    "resource",
    "event",
    "observation",
    "operation",
    "facility",
    "place",
    "region",
    "service",
    "system",
    "external",
    "unknown",
  ] as const);


export type GeoAnchorSubjectKind =
  typeof GEO_ANCHOR_SUBJECT_KINDS[number];


/**
 * Coordinate representations supported by the canonical anchor.
 *
 * `geographic`
 *     Longitude / latitude expressed in angular units.
 *
 * `projected`
 *     Planar x / y coordinates in a declared coordinate reference
 *     system.
 *
 * `cartesian`
 *     Generic x / y / optional z coordinates in a declared frame.
 *
 * `local`
 *     Coordinates relative to an explicitly declared local origin.
 *
 * `external`
 *     Spatial position is represented externally and referenced here.
 *
 * `unknown`
 *     Representation cannot currently be determined.
 */
export const GEO_COORDINATE_REPRESENTATIONS =
  Object.freeze([
    "geographic",
    "projected",
    "cartesian",
    "local",
    "external",
    "unknown",
  ] as const);


export type GeoCoordinateRepresentation =
  typeof GEO_COORDINATE_REPRESENTATIONS[number];


/**
 * Units admitted by the universal anchor.
 */
export const GEO_LINEAR_UNITS =
  Object.freeze([
    "millimeter",
    "centimeter",
    "meter",
    "kilometer",
    "inch",
    "foot",
    "yard",
    "mile",
    "nautical-mile",
    "unknown",
  ] as const);


export type GeoLinearUnit =
  typeof GEO_LINEAR_UNITS[number];


export const GEO_ANGULAR_UNITS =
  Object.freeze([
    "degree",
    "radian",
  ] as const);


export type GeoAngularUnit =
  typeof GEO_ANGULAR_UNITS[number];


/**
 * Source/method vocabulary.
 *
 * These values describe how the anchor was established. They do not
 * themselves establish accuracy.
 */
export const GEO_ANCHOR_METHODS =
  Object.freeze([
    "declared",
    "measured",
    "surveyed",
    "gnss",
    "network",
    "sensor",
    "map",
    "geocoded",
    "derived",
    "imported",
    "external",
    "unknown",
  ] as const);


export type GeoAnchorMethod =
  typeof GEO_ANCHOR_METHODS[number];


/**
 * Altitude/elevation reference.
 *
 * `ellipsoid`
 *     Height relative to a declared reference ellipsoid.
 *
 * `mean-sea-level`
 *     Height relative to a mean-sea-level datum.
 *
 * `terrain`
 *     Height relative to local terrain.
 *
 * `local`
 *     Height relative to a declared local origin.
 *
 * `unknown`
 *     Vertical reference is not known.
 */
export const GEO_VERTICAL_REFERENCES =
  Object.freeze([
    "ellipsoid",
    "mean-sea-level",
    "terrain",
    "local",
    "unknown",
  ] as const);


export type GeoVerticalReference =
  typeof GEO_VERTICAL_REFERENCES[number];


/**
 * Subject represented by an anchor.
 */
export interface GeoAnchorSubject {
  readonly id:
    string;

  readonly kind:
    GeoAnchorSubjectKind;

  readonly reference?:
    string;

  readonly displayName?:
    string;
}


/**
 * Coordinate-reference-system declaration.
 *
 * No transformation is performed by this module.
 */
export interface GeoReferenceFrame {
  /**
   * Stable frame identifier.
   *
   * Examples may be authority identifiers, application-defined frame
   * IDs, or explicit local-frame IDs.
   */
  readonly id:
    string;

  /**
   * Optional external authority defining the frame.
   */
  readonly authority?:
    string;

  readonly version?:
    string;

  readonly reference?:
    string;
}


/**
 * Geographic coordinate.
 *
 * Canonical longitude and latitude bounds are enforced.
 */
export interface GeoGeographicCoordinate {
  readonly representation:
    "geographic";

  readonly longitude:
    number;

  readonly latitude:
    number;

  readonly angularUnit:
    GeoAngularUnit;
}


/**
 * Projected coordinate.
 */
export interface GeoProjectedCoordinate {
  readonly representation:
    "projected";

  readonly x:
    number;

  readonly y:
    number;

  readonly linearUnit:
    GeoLinearUnit;
}


/**
 * Cartesian coordinate.
 */
export interface GeoCartesianCoordinate {
  readonly representation:
    "cartesian";

  readonly x:
    number;

  readonly y:
    number;

  readonly z?:
    number;

  readonly linearUnit:
    GeoLinearUnit;
}


/**
 * Local coordinate.
 *
 * originAnchorId identifies the separate anchor establishing the local
 * coordinate origin.
 */
export interface GeoLocalCoordinate {
  readonly representation:
    "local";

  readonly x:
    number;

  readonly y:
    number;

  readonly z?:
    number;

  readonly linearUnit:
    GeoLinearUnit;

  readonly originAnchorId:
    GeoAnchorId;
}


/**
 * Externally represented coordinate.
 *
 * The canonical anchor retains the external reference without pretending
 * to interpret it.
 */
export interface GeoExternalCoordinate {
  readonly representation:
    "external";

  readonly reference:
    string;
}


/**
 * Unknown coordinate representation.
 */
export interface GeoUnknownCoordinate {
  readonly representation:
    "unknown";

  readonly description?:
    string;
}


/**
 * Canonical coordinate union.
 */
export type GeoCoordinate =
  | GeoGeographicCoordinate
  | GeoProjectedCoordinate
  | GeoCartesianCoordinate
  | GeoLocalCoordinate
  | GeoExternalCoordinate
  | GeoUnknownCoordinate;


/**
 * Optional vertical position.
 */
export interface GeoVerticalPosition {
  readonly value:
    number;

  readonly unit:
    GeoLinearUnit;

  readonly reference:
    GeoVerticalReference;

  readonly datum?:
    string;
}


/**
 * Positional uncertainty.
 *
 * Horizontal and vertical uncertainty are radii/tolerances around the
 * supplied position. They are not interpreted as calibrated statistical
 * confidence intervals by this module.
 */
export interface GeoAnchorUncertainty {
  readonly horizontal?:
    number;

  readonly vertical?:
    number;

  readonly unit:
    GeoLinearUnit;

  readonly confidence?:
    string;

  readonly method?:
    string;
}


/**
 * Anchor-source attribution.
 */
export interface GeoAnchorSource {
  readonly id:
    string;

  readonly method:
    GeoAnchorMethod;

  readonly providerId?:
    string;

  readonly reference?:
    string;
}


/**
 * Observer attribution.
 */
export interface GeoAnchorAttribution {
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
 * Canonical immutable anchor.
 */
export interface GeoAnchor {
  readonly id:
    GeoAnchorId;

  readonly type:
    typeof GEO_ANCHOR_TYPE;

  readonly status:
    GeoAnchorStatus;

  readonly subject:
    GeoAnchorSubject;

  readonly frame:
    GeoReferenceFrame;

  readonly coordinate:
    GeoCoordinate;

  readonly vertical?:
    GeoVerticalPosition;

  readonly uncertainty?:
    GeoAnchorUncertainty;

  readonly source:
    GeoAnchorSource;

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
    GeoAnchorAttribution;

  readonly observedAt:
    string;

  readonly validFrom?:
    string;

  readonly validUntil?:
    string;

  readonly supersedes:
    readonly GeoAnchorId[];

  readonly supersededBy:
    readonly GeoAnchorId[];
}


/**
 * Input accepted by createGeoAnchor().
 */
export interface CreateGeoAnchorInput {
  readonly id:
    GeoAnchorId;

  readonly status?:
    GeoAnchorStatus;

  readonly subject:
    GeoAnchorSubject;

  readonly frame:
    GeoReferenceFrame;

  readonly coordinate:
    GeoCoordinate;

  readonly vertical?:
    GeoVerticalPosition;

  readonly uncertainty?:
    GeoAnchorUncertainty;

  readonly source:
    GeoAnchorSource;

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
    GeoAnchorAttribution;

  readonly observedAt:
    string;

  readonly validFrom?:
    string;

  readonly validUntil?:
    string;

  readonly supersedes?:
    readonly GeoAnchorId[];

  readonly supersededBy?:
    readonly GeoAnchorId[];
}


/**
 * Create one canonical immutable spatial anchor.
 *
 * The factory validates and preserves supplied spatial structure. It
 * performs no coordinate transformation, geocoding, or spatial
 * inference.
 */
export function createGeoAnchor(
  input:
    CreateGeoAnchorInput,
): GeoAnchor {
  validateCreateInput(
    input,
  );

  const anchor:
    GeoAnchor = {
      id:
        input.id,

      type:
        GEO_ANCHOR_TYPE,

      status:
        input.status
        ?? "active",

      subject:
        freezeSubject(
          input.subject,
        ),

      frame:
        freezeFrame(
          input.frame,
        ),

      coordinate:
        freezeCoordinate(
          input.coordinate,
        ),

      ...(input.vertical !== undefined
        ? {
            vertical:
              freezeVertical(
                input.vertical,
              ),
          }
        : {}),

      ...(input.uncertainty !== undefined
        ? {
            uncertainty:
              freezeUncertainty(
                input.uncertainty,
              ),
          }
        : {}),

      source:
        freezeSource(
          input.source,
        ),

      evidenceIds:
        frozenStrings(
          input.evidenceIds
          ?? [],
        ),

      assumptions:
        frozenStrings(
          input.assumptions
          ?? [],
        ),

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

      observedAt:
        input.observedAt,

      ...(input.validFrom !== undefined
        ? {
            validFrom:
              input.validFrom,
          }
        : {}),

      ...(input.validUntil !== undefined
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

  assertGeoAnchor(
    anchor,
  );

  return deepFreeze(
    anchor,
  );
}


/**
 * Validate an anchor crossing provider, repository, transport,
 * composition, or test boundaries.
 */
export function assertGeoAnchor(
  value:
    unknown,
): asserts value is GeoAnchor {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw anchorError(
      "INVALID_GEO_ANCHOR",
      "Geo anchor must be an ordinary object.",
    );
  }

  if (
    value.type !== GEO_ANCHOR_TYPE
  ) {
    throw anchorError(
      "INVALID_GEO_ANCHOR_TYPE",
      "Geo anchor has an invalid type discriminator.",
      "geoAnchor.type",
    );
  }

  validateRequiredString(
    value.id,
    "geoAnchor.id",
  );

  if (
    !isGeoAnchorStatus(
      value.status,
    )
  ) {
    throw anchorError(
      "INVALID_GEO_ANCHOR_STATUS",
      "Geo anchor has an unsupported lifecycle status.",
      "geoAnchor.status",
    );
  }

  validateSubject(
    value.subject,
  );

  validateFrame(
    value.frame,
  );

  validateCoordinate(
    value.coordinate,
  );

  if (
    value.vertical !== undefined
  ) {
    validateVertical(
      value.vertical,
    );
  }

  if (
    value.uncertainty !== undefined
  ) {
    validateUncertainty(
      value.uncertainty,
    );
  }

  validateSource(
    value.source,
  );

  validateStringCollection(
    value.evidenceIds,
    "geoAnchor.evidenceIds",
  );

  validateStringCollection(
    value.assumptions,
    "geoAnchor.assumptions",
  );

  validateStringCollection(
    value.unknowns,
    "geoAnchor.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "geoAnchor.conflicts",
  );

  validateStringCollection(
    value.labels,
    "geoAnchor.labels",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.observedAt,
    "geoAnchor.observedAt",
  );

  if (
    value.validFrom !== undefined
  ) {
    validateTimestamp(
      value.validFrom,
      "geoAnchor.validFrom",
    );
  }

  if (
    value.validUntil !== undefined
  ) {
    validateTimestamp(
      value.validUntil,
      "geoAnchor.validUntil",
    );
  }

  validateStringCollection(
    value.supersedes,
    "geoAnchor.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "geoAnchor.supersededBy",
  );

  validateAnchorSemantics(
    value as unknown as
      GeoAnchor,
  );
}


/**
 * Non-throwing anchor guard.
 */
export function isGeoAnchor(
  value:
    unknown,
): value is GeoAnchor {
  try {
    assertGeoAnchor(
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
export function isGeoAnchorStatus(
  value:
    unknown,
): value is GeoAnchorStatus {
  return includesString(
    GEO_ANCHOR_STATUSES,
    value,
  );
}


export function isGeoAnchorSubjectKind(
  value:
    unknown,
): value is GeoAnchorSubjectKind {
  return includesString(
    GEO_ANCHOR_SUBJECT_KINDS,
    value,
  );
}


export function isGeoCoordinateRepresentation(
  value:
    unknown,
): value is GeoCoordinateRepresentation {
  return includesString(
    GEO_COORDINATE_REPRESENTATIONS,
    value,
  );
}


export function isGeoLinearUnit(
  value:
    unknown,
): value is GeoLinearUnit {
  return includesString(
    GEO_LINEAR_UNITS,
    value,
  );
}


export function isGeoAngularUnit(
  value:
    unknown,
): value is GeoAngularUnit {
  return includesString(
    GEO_ANGULAR_UNITS,
    value,
  );
}


export function isGeoAnchorMethod(
  value:
    unknown,
): value is GeoAnchorMethod {
  return includesString(
    GEO_ANCHOR_METHODS,
    value,
  );
}


export function isGeoVerticalReference(
  value:
    unknown,
): value is GeoVerticalReference {
  return includesString(
    GEO_VERTICAL_REFERENCES,
    value,
  );
}


/**
 * Return whether an anchor is current at one timestamp.
 *
 * Current means lifecycle + validity only. It does not establish that
 * the subject remains physically present at that position.
 */
export function isGeoAnchorCurrent(
  anchor:
    GeoAnchor,

  at:
    string,
): boolean {
  assertGeoAnchor(
    anchor,
  );

  validateTimestamp(
    at,
    "geoAnchor evaluation time",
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

  const start =
    anchor.validFrom
    ?? anchor.observedAt;

  return (
    time >= Date.parse(
      start,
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
 * Return whether unresolved anchor structure remains.
 */
export function hasUnresolvedGeoAnchor(
  anchor:
    GeoAnchor,
): boolean {
  assertGeoAnchor(
    anchor,
  );

  return (
    anchor.subject.kind
      === "unknown"
    || anchor.coordinate
      .representation === "unknown"
    || anchor.source.method
      === "unknown"
    || anchor.vertical?.reference
      === "unknown"
    || anchor.uncertainty?.unit
      === "unknown"
    || anchor.unknowns.length > 0
    || anchor.conflicts.length > 0
  );
}


/**
 * Return whether two anchors use the same explicitly declared spatial
 * frame.
 *
 * This function does NOT transform coordinates.
 */
export function shareGeoReferenceFrame(
  first:
    GeoAnchor,

  second:
    GeoAnchor,
): boolean {
  assertGeoAnchor(
    first,
  );

  assertGeoAnchor(
    second,
  );

  return (
    first.frame.id
      === second.frame.id
    && first.frame.authority
      === second.frame.authority
    && first.frame.version
      === second.frame.version
  );
}


/**
 * Return longitude/latitude only when the anchor actually contains a
 * geographic coordinate.
 */
export function getGeoGeographicCoordinate(
  anchor:
    GeoAnchor,
): GeoGeographicCoordinate
  | undefined {
  assertGeoAnchor(
    anchor,
  );

  return anchor.coordinate
    .representation === "geographic"
      ? anchor.coordinate
      : undefined;
}


/**
 * Validate factory input.
 */
function validateCreateInput(
  input:
    CreateGeoAnchorInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw anchorError(
      "INVALID_GEO_ANCHOR_INPUT",
      "Geo anchor input must be an ordinary object.",
    );
  }

  const normalized:
    GeoAnchor = {
      id:
        input.id,

      type:
        GEO_ANCHOR_TYPE,

      status:
        input.status
        ?? "active",

      subject:
        input.subject,

      frame:
        input.frame,

      coordinate:
        input.coordinate,

      ...(input.vertical !== undefined
        ? {
            vertical:
              input.vertical,
          }
        : {}),

      ...(input.uncertainty !== undefined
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

      observedAt:
        input.observedAt,

      ...(input.validFrom !== undefined
        ? {
            validFrom:
              input.validFrom,
          }
        : {}),

      ...(input.validUntil !== undefined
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

  assertGeoAnchor(
    normalized,
  );
}


/**
 * Validate subject.
 */
function validateSubject(
  value:
    unknown,
): asserts value is GeoAnchorSubject {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw anchorError(
      "INVALID_GEO_ANCHOR_SUBJECT",
      "Geo anchor subject must be an ordinary object.",
      "geoAnchor.subject",
    );
  }

  validateRequiredString(
    value.id,
    "geoAnchor.subject.id",
  );

  if (
    !isGeoAnchorSubjectKind(
      value.kind,
    )
  ) {
    throw anchorError(
      "INVALID_GEO_ANCHOR_SUBJECT_KIND",
      "Geo anchor subject has an unsupported kind.",
      "geoAnchor.subject.kind",
    );
  }

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "geoAnchor.subject.reference",
    );
  }

  if (
    value.displayName !== undefined
  ) {
    validateRequiredString(
      value.displayName,
      "geoAnchor.subject.displayName",
    );
  }
}


/**
 * Validate coordinate-reference frame.
 */
function validateFrame(
  value:
    unknown,
): asserts value is GeoReferenceFrame {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw anchorError(
      "INVALID_GEO_REFERENCE_FRAME",
      "Geo reference frame must be an ordinary object.",
      "geoAnchor.frame",
    );
  }

  validateRequiredString(
    value.id,
    "geoAnchor.frame.id",
  );

  if (
    value.authority !== undefined
  ) {
    validateRequiredString(
      value.authority,
      "geoAnchor.frame.authority",
    );
  }

  if (
    value.version !== undefined
  ) {
    validateRequiredString(
      value.version,
      "geoAnchor.frame.version",
    );
  }

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "geoAnchor.frame.reference",
    );
  }
}


/**
 * Validate coordinate union.
 */
function validateCoordinate(
  value:
    unknown,
): asserts value is GeoCoordinate {
  if (
    !isOrdinaryRecord(
      value,
    )
    || !isGeoCoordinateRepresentation(
      value.representation,
    )
  ) {
    throw anchorError(
      "INVALID_GEO_COORDINATE",
      "Geo coordinate is invalid.",
      "geoAnchor.coordinate",
    );
  }

  switch (
    value.representation
  ) {
    case "geographic": {
      validateFiniteNumber(
        value.longitude,
        "geoAnchor.coordinate.longitude",
      );

      validateFiniteNumber(
        value.latitude,
        "geoAnchor.coordinate.latitude",
      );

      if (
        !isGeoAngularUnit(
          value.angularUnit,
        )
      ) {
        throw anchorError(
          "INVALID_GEO_ANGULAR_UNIT",
          "Geographic coordinate has an unsupported angular unit.",
          "geoAnchor.coordinate.angularUnit",
        );
      }

      if (
        value.angularUnit === "degree"
      ) {
        if (
          value.longitude < -180
          || value.longitude > 180
        ) {
          throw anchorError(
            "INVALID_GEO_LONGITUDE",
            "Longitude in degrees must be between -180 and 180.",
            "geoAnchor.coordinate.longitude",
          );
        }

        if (
          value.latitude < -90
          || value.latitude > 90
        ) {
          throw anchorError(
            "INVALID_GEO_LATITUDE",
            "Latitude in degrees must be between -90 and 90.",
            "geoAnchor.coordinate.latitude",
          );
        }
      } else {
        if (
          value.longitude < -Math.PI
          || value.longitude > Math.PI
        ) {
          throw anchorError(
            "INVALID_GEO_LONGITUDE",
            "Longitude in radians must be between -PI and PI.",
            "geoAnchor.coordinate.longitude",
          );
        }

        if (
          value.latitude
          < -(Math.PI / 2)
          || value.latitude
          > Math.PI / 2
        ) {
          throw anchorError(
            "INVALID_GEO_LATITUDE",
            "Latitude in radians must be between -PI/2 and PI/2.",
            "geoAnchor.coordinate.latitude",
          );
        }
      }

      return;
    }

    case "projected": {
      validateFiniteNumber(
        value.x,
        "geoAnchor.coordinate.x",
      );

      validateFiniteNumber(
        value.y,
        "geoAnchor.coordinate.y",
      );

      validateKnownLinearUnit(
        value.linearUnit,
        "geoAnchor.coordinate.linearUnit",
      );

      return;
    }

    case "cartesian": {
      validateFiniteNumber(
        value.x,
        "geoAnchor.coordinate.x",
      );

      validateFiniteNumber(
        value.y,
        "geoAnchor.coordinate.y",
      );

      if (
        value.z !== undefined
      ) {
        validateFiniteNumber(
          value.z,
          "geoAnchor.coordinate.z",
        );
      }

      validateKnownLinearUnit(
        value.linearUnit,
        "geoAnchor.coordinate.linearUnit",
      );

      return;
    }

    case "local": {
      validateFiniteNumber(
        value.x,
        "geoAnchor.coordinate.x",
      );

      validateFiniteNumber(
        value.y,
        "geoAnchor.coordinate.y",
      );

      if (
        value.z !== undefined
      ) {
        validateFiniteNumber(
          value.z,
          "geoAnchor.coordinate.z",
        );
      }

      validateKnownLinearUnit(
        value.linearUnit,
        "geoAnchor.coordinate.linearUnit",
      );

      validateRequiredString(
        value.originAnchorId,
        "geoAnchor.coordinate.originAnchorId",
      );

      return;
    }

    case "external":
      validateRequiredString(
        value.reference,
        "geoAnchor.coordinate.reference",
      );

      return;

    case "unknown":
      if (
        value.description !== undefined
      ) {
        validateRequiredString(
          value.description,
          "geoAnchor.coordinate.description",
        );
      }

      return;
  }
}


/**
 * Validate vertical position.
 */
function validateVertical(
  value:
    unknown,
): asserts value is GeoVerticalPosition {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw anchorError(
      "INVALID_GEO_VERTICAL_POSITION",
      "Geo vertical position must be an ordinary object.",
      "geoAnchor.vertical",
    );
  }

  validateFiniteNumber(
    value.value,
    "geoAnchor.vertical.value",
  );

  validateKnownLinearUnit(
    value.unit,
    "geoAnchor.vertical.unit",
  );

  if (
    !isGeoVerticalReference(
      value.reference,
    )
  ) {
    throw anchorError(
      "INVALID_GEO_VERTICAL_REFERENCE",
      "Geo vertical position has an unsupported reference.",
      "geoAnchor.vertical.reference",
    );
  }

  if (
    value.datum !== undefined
  ) {
    validateRequiredString(
      value.datum,
      "geoAnchor.vertical.datum",
    );
  }
}


/**
 * Validate uncertainty.
 */
function validateUncertainty(
  value:
    unknown,
): asserts value is GeoAnchorUncertainty {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw anchorError(
      "INVALID_GEO_ANCHOR_UNCERTAINTY",
      "Geo anchor uncertainty must be an ordinary object.",
      "geoAnchor.uncertainty",
    );
  }

  if (
    value.horizontal === undefined
    && value.vertical === undefined
  ) {
    throw anchorError(
      "EMPTY_GEO_ANCHOR_UNCERTAINTY",
      "Geo anchor uncertainty requires a horizontal or vertical value.",
      "geoAnchor.uncertainty",
    );
  }

  if (
    value.horizontal !== undefined
  ) {
    validateNonNegativeNumber(
      value.horizontal,
      "geoAnchor.uncertainty.horizontal",
    );
  }

  if (
    value.vertical !== undefined
  ) {
    validateNonNegativeNumber(
      value.vertical,
      "geoAnchor.uncertainty.vertical",
    );
  }

  if (
    !isGeoLinearUnit(
      value.unit,
    )
  ) {
    throw anchorError(
      "INVALID_GEO_LINEAR_UNIT",
      "Geo anchor uncertainty has an unsupported unit.",
      "geoAnchor.uncertainty.unit",
    );
  }

  if (
    value.confidence !== undefined
  ) {
    validateRequiredString(
      value.confidence,
      "geoAnchor.uncertainty.confidence",
    );
  }

  if (
    value.method !== undefined
  ) {
    validateRequiredString(
      value.method,
      "geoAnchor.uncertainty.method",
    );
  }
}


/**
 * Validate source.
 */
function validateSource(
  value:
    unknown,
): asserts value is GeoAnchorSource {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw anchorError(
      "INVALID_GEO_ANCHOR_SOURCE",
      "Geo anchor source must be an ordinary object.",
      "geoAnchor.source",
    );
  }

  validateRequiredString(
    value.id,
    "geoAnchor.source.id",
  );

  if (
    !isGeoAnchorMethod(
      value.method,
    )
  ) {
    throw anchorError(
      "INVALID_GEO_ANCHOR_METHOD",
      "Geo anchor source has an unsupported method.",
      "geoAnchor.source.method",
    );
  }

  if (
    value.providerId !== undefined
  ) {
    validateRequiredString(
      value.providerId,
      "geoAnchor.source.providerId",
    );
  }

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "geoAnchor.source.reference",
    );
  }
}


/**
 * Validate observer attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is GeoAnchorAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw anchorError(
      "INVALID_GEO_ANCHOR_ATTRIBUTION",
      "Geo anchor attribution must be an ordinary object.",
      "geoAnchor.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "geoAnchor.attribution.observerContextId",
  );

  if (
    value.operationId !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "geoAnchor.attribution.operationId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "geoAnchor.attribution.contextId",
    );
  }

  if (
    value.providerId !== undefined
  ) {
    validateRequiredString(
      value.providerId,
      "geoAnchor.attribution.providerId",
    );
  }
}


/**
 * Validate cross-field anchor semantics.
 */
function validateAnchorSemantics(
  anchor:
    GeoAnchor,
): void {
  if (
    anchor.id === anchor.subject.id
  ) {
    throw anchorError(
      "ANCHOR_SUBJECT_ID_COLLISION",
      "Geo anchor and subject require distinct identifiers.",
      "geoAnchor.subject.id",
    );
  }

  if (
    anchor.subject.kind === "unknown"
    && anchor.unknowns.length === 0
  ) {
    throw anchorError(
      "UNKNOWN_GEO_SUBJECT_WITHOUT_UNKNOWN",
      "Unknown subject kind requires an explicit unknown.",
      "geoAnchor.unknowns",
    );
  }

  if (
    anchor.coordinate
      .representation === "unknown"
    && anchor.unknowns.length === 0
  ) {
    throw anchorError(
      "UNKNOWN_COORDINATE_WITHOUT_UNKNOWN",
      "Unknown coordinate representation requires an explicit unknown.",
      "geoAnchor.unknowns",
    );
  }

  if (
    anchor.source.method === "unknown"
    && anchor.unknowns.length === 0
  ) {
    throw anchorError(
      "UNKNOWN_ANCHOR_METHOD_WITHOUT_UNKNOWN",
      "Unknown anchor method requires an explicit unknown.",
      "geoAnchor.unknowns",
    );
  }

  if (
    anchor.vertical?.reference
      === "unknown"
    && anchor.unknowns.length === 0
  ) {
    throw anchorError(
      "UNKNOWN_VERTICAL_REFERENCE_WITHOUT_UNKNOWN",
      "Unknown vertical reference requires an explicit unknown.",
      "geoAnchor.unknowns",
    );
  }

  if (
    anchor.uncertainty?.unit
      === "unknown"
    && anchor.unknowns.length === 0
  ) {
    throw anchorError(
      "UNKNOWN_UNCERTAINTY_UNIT_WITHOUT_UNKNOWN",
      "Unknown uncertainty unit requires an explicit unknown.",
      "geoAnchor.unknowns",
    );
  }

  if (
    anchor.coordinate
      .representation === "local"
    && anchor.coordinate
      .originAnchorId === anchor.id
  ) {
    throw anchorError(
      "SELF_REFERENTIAL_LOCAL_ORIGIN",
      "A local coordinate cannot use its own anchor as the origin.",
      "geoAnchor.coordinate.originAnchorId",
    );
  }

  const effectiveStart =
    anchor.validFrom
    ?? anchor.observedAt;

  if (
    anchor.validFrom !== undefined
    && Date.parse(
      anchor.validFrom,
    ) < Date.parse(
      anchor.observedAt,
    )
  ) {
    throw anchorError(
      "ANCHOR_VALID_BEFORE_OBSERVATION",
      "Geo anchor cannot become valid before its recorded observation.",
      "geoAnchor.validFrom",
    );
  }

  if (
    anchor.validUntil !== undefined
    && Date.parse(
      anchor.validUntil,
    ) <= Date.parse(
      effectiveStart,
    )
  ) {
    throw anchorError(
      "INVALID_GEO_ANCHOR_VALIDITY",
      "Geo anchor validity must extend beyond its effective start.",
      "geoAnchor.validUntil",
    );
  }

  if (
    anchor.status === "expired"
    && anchor.validUntil === undefined
  ) {
    throw anchorError(
      "EXPIRED_ANCHOR_WITHOUT_VALIDITY_BOUNDARY",
      "Expired geo anchor requires a validity boundary.",
      "geoAnchor.validUntil",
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
    throw anchorError(
      "SELF_SUPERSESSION",
      "Geo anchor cannot supersede itself.",
      "geoAnchor",
    );
  }

  assertNoOverlap(
    anchor.supersedes,
    anchor.supersededBy,
    "Geo anchor cannot both supersede and be superseded by the same record.",
    "geoAnchor",
  );

  if (
    anchor.status === "superseded"
    && anchor.supersededBy.length === 0
  ) {
    throw anchorError(
      "SUPERSEDED_ANCHOR_WITHOUT_SUCCESSOR",
      "Superseded geo anchor must identify a successor.",
      "geoAnchor.supersededBy",
    );
  }

  if (
    anchor.status !== "superseded"
    && anchor.supersededBy.length > 0
  ) {
    throw anchorError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only a superseded geo anchor may identify a successor.",
      "geoAnchor.status",
    );
  }
}


/**
 * Freeze subject.
 */
function freezeSubject(
  value:
    GeoAnchorSubject,
): GeoAnchorSubject {
  return Object.freeze({
    id:
      value.id,

    kind:
      value.kind,

    ...(value.reference !== undefined
      ? {
          reference:
            value.reference,
        }
      : {}),

    ...(value.displayName !== undefined
      ? {
          displayName:
            value.displayName,
        }
      : {}),
  });
}


/**
 * Freeze reference frame.
 */
function freezeFrame(
  value:
    GeoReferenceFrame,
): GeoReferenceFrame {
  return Object.freeze({
    id:
      value.id,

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
 * Freeze coordinate union.
 */
function freezeCoordinate(
  value:
    GeoCoordinate,
): GeoCoordinate {
  switch (
    value.representation
  ) {
    case "geographic":
      return Object.freeze({
        representation:
          "geographic",

        longitude:
          value.longitude,

        latitude:
          value.latitude,

        angularUnit:
          value.angularUnit,
      });

    case "projected":
      return Object.freeze({
        representation:
          "projected",

        x:
          value.x,

        y:
          value.y,

        linearUnit:
          value.linearUnit,
      });

    case "cartesian":
      return Object.freeze({
        representation:
          "cartesian",

        x:
          value.x,

        y:
          value.y,

        ...(value.z !== undefined
          ? {
              z:
                value.z,
            }
          : {}),

        linearUnit:
          value.linearUnit,
      });

    case "local":
      return Object.freeze({
        representation:
          "local",

        x:
          value.x,

        y:
          value.y,

        ...(value.z !== undefined
          ? {
              z:
                value.z,
            }
          : {}),

        linearUnit:
          value.linearUnit,

        originAnchorId:
          value.originAnchorId,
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

        ...(value.description !== undefined
          ? {
              description:
                value.description,
            }
          : {}),
      });
  }
}


/**
 * Freeze vertical position.
 */
function freezeVertical(
  value:
    GeoVerticalPosition,
): GeoVerticalPosition {
  return Object.freeze({
    value:
      value.value,

    unit:
      value.unit,

    reference:
      value.reference,

    ...(value.datum !== undefined
      ? {
          datum:
            value.datum,
        }
      : {}),
  });
}


/**
 * Freeze uncertainty.
 */
function freezeUncertainty(
  value:
    GeoAnchorUncertainty,
): GeoAnchorUncertainty {
  return Object.freeze({
    ...(value.horizontal !== undefined
      ? {
          horizontal:
            value.horizontal,
        }
      : {}),

    ...(value.vertical !== undefined
      ? {
          vertical:
            value.vertical,
        }
      : {}),

    unit:
      value.unit,

    ...(value.confidence !== undefined
      ? {
          confidence:
            value.confidence,
        }
      : {}),

    ...(value.method !== undefined
      ? {
          method:
            value.method,
        }
      : {}),
  });
}


/**
 * Freeze anchor source.
 */
function freezeSource(
  value:
    GeoAnchorSource,
): GeoAnchorSource {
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
 * Freeze observer attribution.
 */
function freezeAttribution(
  value:
    GeoAnchorAttribution,
): GeoAnchorAttribution {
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
 * Geo-anchor structural failure vocabulary.
 */
export type GeoAnchorErrorCode =
  | "INVALID_GEO_ANCHOR_INPUT"
  | "INVALID_GEO_ANCHOR"
  | "INVALID_GEO_ANCHOR_TYPE"
  | "INVALID_GEO_ANCHOR_STATUS"
  | "INVALID_GEO_ANCHOR_SUBJECT"
  | "INVALID_GEO_ANCHOR_SUBJECT_KIND"
  | "INVALID_GEO_REFERENCE_FRAME"
  | "INVALID_GEO_COORDINATE"
  | "INVALID_GEO_LONGITUDE"
  | "INVALID_GEO_LATITUDE"
  | "INVALID_GEO_LINEAR_UNIT"
  | "INVALID_GEO_ANGULAR_UNIT"
  | "INVALID_GEO_VERTICAL_POSITION"
  | "INVALID_GEO_VERTICAL_REFERENCE"
  | "INVALID_GEO_ANCHOR_UNCERTAINTY"
  | "EMPTY_GEO_ANCHOR_UNCERTAINTY"
  | "INVALID_GEO_ANCHOR_SOURCE"
  | "INVALID_GEO_ANCHOR_METHOD"
  | "INVALID_GEO_ANCHOR_ATTRIBUTION"
  | "ANCHOR_SUBJECT_ID_COLLISION"
  | "UNKNOWN_GEO_SUBJECT_WITHOUT_UNKNOWN"
  | "UNKNOWN_COORDINATE_WITHOUT_UNKNOWN"
  | "UNKNOWN_ANCHOR_METHOD_WITHOUT_UNKNOWN"
  | "UNKNOWN_VERTICAL_REFERENCE_WITHOUT_UNKNOWN"
  | "UNKNOWN_UNCERTAINTY_UNIT_WITHOUT_UNKNOWN"
  | "SELF_REFERENTIAL_LOCAL_ORIGIN"
  | "ANCHOR_VALID_BEFORE_OBSERVATION"
  | "INVALID_GEO_ANCHOR_VALIDITY"
  | "EXPIRED_ANCHOR_WITHOUT_VALIDITY_BOUNDARY"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_ANCHOR_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "INVALID_GEO_TIMESTAMP"
  | "INVALID_GEO_VALUE"
  | "DUPLICATE_GEO_VALUE"
  | "OVERLAPPING_GEO_VALUES";


export interface GeoAnchorErrorOptions {
  readonly code:
    GeoAnchorErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical anchor structural failure.
 */
export class GeoAnchorError
  extends Error {

  readonly code:
    GeoAnchorErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      GeoAnchorErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "GeoAnchorError";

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
 * Construct bounded anchor error.
 */
function anchorError(
  code:
    GeoAnchorErrorCode,

  message:
    string,

  path?:
    string,
): GeoAnchorError {
  return new GeoAnchorError({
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
 * Validate only known linear units.
 *
 * Coordinates cannot use unknown units because their numeric values
 * would become uninterpretable. Uncertainty may retain an unknown unit
 * explicitly because unresolved uncertainty is itself useful structure.
 */
function validateKnownLinearUnit(
  value:
    unknown,

  path:
    string,
): asserts value is Exclude<
  GeoLinearUnit,
  "unknown"
> {
  if (
    !isGeoLinearUnit(
      value,
    )
    || value === "unknown"
  ) {
    throw anchorError(
      "INVALID_GEO_LINEAR_UNIT",
      `${path} must use a known linear unit.`,
      path,
    );
  }
}


/**
 * Validate finite number.
 */
function validateFiniteNumber(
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
  ) {
    throw anchorError(
      "INVALID_GEO_VALUE",
      `${path} must be a finite number.`,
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
  validateFiniteNumber(
    value,
    path,
  );

  if (
    value < 0
  ) {
    throw anchorError(
      "INVALID_GEO_VALUE",
      `${path} must be non-negative.`,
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
    throw anchorError(
      "INVALID_GEO_VALUE",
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
    throw anchorError(
      "INVALID_GEO_VALUE",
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
    throw anchorError(
      "INVALID_GEO_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


/**
 * Ensure strings are unique.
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
      throw anchorError(
        "DUPLICATE_GEO_VALUE",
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
    throw anchorError(
      "OVERLAPPING_GEO_VALUES",
      message,
      path,
    );
  }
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
 * Freeze ordinary anchor-owned structure.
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
