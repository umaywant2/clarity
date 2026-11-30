/**
 * NIMMS / OpenLoop Geo
 * Canonical Geo public boundary.
 *
 * OpenLoop Geo exposes three progressively contextualized anchor layers:
 *
 *   GeoAnchor
 *       Spatial anchoring.
 *
 *       "Where is the subject explicitly anchored?"
 *
 *   GeoTemporalAnchor
 *       Temporal anchoring over one canonical GeoAnchor.
 *
 *       "When does that spatial anchor apply?"
 *
 *   GeoContextualAnchor
 *       Contextual anchoring over one canonical GeoTemporalAnchor.
 *
 *       "Within which declared context does that spatiotemporal
 *        anchor have meaning?"
 *
 * The layers are intentionally cumulative:
 *
 *   spatial
 *       ↓
 *   temporal
 *       ↓
 *   contextual
 *
 * They remain structurally distinct:
 *
 *   coordinate
 *       != place
 *
 *   spatial anchor
 *       != temporal anchor
 *
 *   temporal anchor
 *       != contextual anchor
 *
 *   observation time
 *       != occurrence time
 *
 *   temporal overlap
 *       != simultaneity
 *
 *   context
 *       != authority
 *
 *   context match
 *       != event proof
 *
 *   context match
 *       != execution permission
 *
 *   evidence
 *       != truth
 *
 * This barrel introduces no new spatial, temporal, contextual,
 * authorization, jurisdictional, or truth semantics. It exposes only
 * contracts implemented by the Geo modules below.
 */


/**
 * SPATIAL ANCHOR
 *
 * Canonical explicit spatial position inside one declared reference
 * frame.
 */
export {
  GEO_ANCHOR_TYPE,

  GEO_ANCHOR_STATUSES,
  GEO_ANCHOR_SUBJECT_KINDS,
  GEO_COORDINATE_REPRESENTATIONS,
  GEO_LINEAR_UNITS,
  GEO_ANGULAR_UNITS,
  GEO_ANCHOR_METHODS,
  GEO_VERTICAL_REFERENCES,

  createGeoAnchor,

  assertGeoAnchor,
  isGeoAnchor,

  isGeoAnchorStatus,
  isGeoAnchorSubjectKind,
  isGeoCoordinateRepresentation,
  isGeoLinearUnit,
  isGeoAngularUnit,
  isGeoAnchorMethod,
  isGeoVerticalReference,

  isGeoAnchorCurrent,
  hasUnresolvedGeoAnchor,
  shareGeoReferenceFrame,
  getGeoGeographicCoordinate,

  GeoAnchorError,
} from "./anchor";

export type {
  GeoAnchorId,
  GeoAnchorStatus,
  GeoAnchorSubjectKind,

  GeoCoordinateRepresentation,

  GeoLinearUnit,
  GeoAngularUnit,

  GeoAnchorMethod,
  GeoVerticalReference,

  GeoAnchorSubject,
  GeoReferenceFrame,

  GeoGeographicCoordinate,
  GeoProjectedCoordinate,
  GeoCartesianCoordinate,
  GeoLocalCoordinate,
  GeoExternalCoordinate,
  GeoUnknownCoordinate,
  GeoCoordinate,

  GeoVerticalPosition,
  GeoAnchorUncertainty,

  GeoAnchorSource,
  GeoAnchorAttribution,

  GeoAnchor,
  CreateGeoAnchorInput,

  GeoAnchorErrorCode,
  GeoAnchorErrorOptions,
} from "./anchor";


/**
 * TEMPORAL ANCHOR
 *
 * Canonical explicit temporal position associated with one canonical
 * spatial anchor.
 */
export {
  GEO_TEMPORAL_ANCHOR_TYPE,

  GEO_TEMPORAL_ANCHOR_STATUSES,
  GEO_TEMPORAL_REPRESENTATIONS,
  GEO_TEMPORAL_BOUNDARY_MODES,
  GEO_TEMPORAL_PRECISIONS,
  GEO_TEMPORAL_DURATION_UNITS,
  GEO_TEMPORAL_ANCHOR_METHODS,
  GEO_TEMPORAL_UNCERTAINTY_MODES,

  createGeoTemporalAnchor,

  assertGeoTemporalAnchor,
  isGeoTemporalAnchor,

  isGeoTemporalAnchorStatus,
  isGeoTemporalRepresentation,
  isGeoTemporalBoundaryMode,
  isGeoTemporalPrecision,
  isGeoTemporalDurationUnit,
  isGeoTemporalAnchorMethod,
  isGeoTemporalUncertaintyMode,

  hasUnresolvedGeoTemporalAnchor,
  isGeoTemporalAnchorCurrent,

  matchGeoTemporalAnchor,
  doGeoTemporalAnchorsOverlap,
  shareGeoSpatialAnchor,

  GeoTemporalAnchorError,
} from "./temporal-anchor";

export type {
  GeoTemporalAnchorId,
  GeoTemporalAnchorStatus,

  GeoTemporalRepresentation,
  GeoTemporalBoundaryMode,
  GeoTemporalPrecision,
  GeoTemporalDurationUnit,
  GeoTemporalAnchorMethod,
  GeoTemporalUncertaintyMode,

  GeoTemporalReference,
  GeoTemporalBoundary,

  GeoTemporalInstant,
  GeoTemporalInterval,
  GeoTemporalDuration,
  GeoExternalTemporalPosition,
  GeoUnknownTemporalPosition,
  GeoTemporalPosition,

  GeoSymmetricTemporalUncertainty,
  GeoAsymmetricTemporalUncertainty,
  GeoUnknownTemporalUncertainty,
  GeoTemporalUncertainty,

  GeoTemporalAnchorSource,
  GeoTemporalAnchorAttribution,

  GeoTemporalAnchor,
  CreateGeoTemporalAnchorInput,

  GeoTemporalMatchResult,

  GeoTemporalAnchorErrorCode,
  GeoTemporalAnchorErrorOptions,
} from "./temporal-anchor";


/**
 * CONTEXTUAL ANCHOR
 *
 * Canonical explicit context associated with one canonical temporal
 * anchor and its retained spatial anchor.
 */
export {
  GEO_CONTEXTUAL_ANCHOR_TYPE,

  GEO_CONTEXTUAL_ANCHOR_STATUSES,
  GEO_CONTEXT_KINDS,
  GEO_CONTEXT_SCOPES,
  GEO_CONTEXTUAL_ANCHOR_METHODS,
  GEO_CONTEXT_PARTICIPANT_KINDS,
  GEO_CONTEXT_RESOURCE_KINDS,
  GEO_CONTEXT_CONDITION_OPERATORS,

  createGeoContextualAnchor,

  assertGeoContextualAnchor,
  isGeoContextualAnchor,

  isGeoContextualAnchorStatus,
  isGeoContextKind,
  isGeoContextScope,
  isGeoContextualAnchorMethod,
  isGeoContextParticipantKind,
  isGeoContextResourceKind,
  isGeoContextConditionOperator,

  hasUnresolvedGeoContextualAnchor,
  isGeoContextualAnchorCurrent,

  matchGeoContext,
  getGeoContextAttribute,
  shareGeoTemporalAnchor,

  GeoContextualAnchorError,
} from "./contextual-anchor";

export type {
  GeoContextualAnchorId,
  GeoContextualAnchorStatus,

  GeoContextKind,
  GeoContextScope,
  GeoContextualAnchorMethod,
  GeoContextParticipantKind,
  GeoContextResourceKind,
  GeoContextConditionOperator,

  GeoContextParticipant,
  GeoContextResource,
  GeoContextActivity,
  GeoContextGoverningReference,

  GeoContextValue,
  GeoContextCondition,
  GeoContextAttribute,
  GeoContextDefinition,

  GeoContextualAnchorSource,
  GeoContextualAnchorAttribution,

  GeoContextualAnchor,
  CreateGeoContextualAnchorInput,

  GeoContextMatchRequest,
  GeoContextMatchResult,

  GeoContextualAnchorErrorCode,
  GeoContextualAnchorErrorOptions,
} from "./contextual-anchor";
