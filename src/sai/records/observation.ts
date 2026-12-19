/**
 * NIMMS / SAI
 * Canonical observation record.
 *
 * An ObservationRecord preserves attributable material admitted
 * through OBSERVE.
 *
 * It records:
 *
 *   - what material was submitted;
 *   - where that material originated;
 *   - which observer admitted it;
 *   - its epistemic posture;
 *   - its evidence boundary;
 *   - its operation and context attribution;
 *   - its historical and supersession relationships;
 *   - when it was observed and recorded.
 *
 * It does NOT determine:
 *
 *   - whether the content is true;
 *   - whether the source is trustworthy;
 *   - whether the observation supports an inference;
 *   - whether conflicting observations should be resolved;
 *   - whether the observation belongs in a stabilized state;
 *   - whether the observation grants authority;
 *   - whether model-generated material is verified evidence.
 *
 * Core invariants:
 *
 *   observation       != truth
 *   source identity   != observer identity
 *   observer identity != authority
 *   generated         != observed
 *   recorded          != stabilized
 *   superseded        != deleted
 *   corrected         != rewritten
 *   metadata          != evidence
 *   reference         != lineage
 */

import type {
  SaiEpistemicState,
  SaiObserverKind,
} from "../vocabulary";

import {
  isSaiEpistemicState,
  isSaiObserverKind,
} from "../vocabulary";


/**
 * Record discriminator.
 */
export const OBSERVATION_RECORD_TYPE =
  "observation" as const;


/**
 * Lifecycle states admitted by an observation record.
 *
 * `recorded`
 *     Observation is active structural material.
 *
 * `historical`
 *     Observation remains attributable but is not part of the current
 *     working view.
 *
 * `superseded`
 *     A later observation or correction replaced its active role.
 *
 * `rejected`
 *     Candidate observation remains in lineage but was not admitted as
 *     active structural material.
 */
export const OBSERVATION_STATUSES =
  Object.freeze([
    "recorded",
    "historical",
    "superseded",
    "rejected",
  ] as const);


export type ObservationStatus =
  typeof OBSERVATION_STATUSES[number];


/**
 * Source kinds accepted by an observation.
 *
 * `external` is retained here because an imported source can exist
 * outside the set of active SAI observers.
 *
 * Source kind identifies origin. It grants no authority.
 */
export const OBSERVATION_SOURCE_KINDS =
  Object.freeze([
    "human",
    "service",
    "tool",
    "model",
    "system",
    "external",
    "unknown",
  ] as const);


export type ObservationSourceKind =
  typeof OBSERVATION_SOURCE_KINDS[number];


/**
 * OBSERVE admits these epistemic states.
 *
 * `inferred` is intentionally excluded.
 *
 * Inference must be produced through an attributable reasoning
 * operation rather than relabeled as observation.
 */
export const OBSERVATION_EPISTEMIC_STATES =
  Object.freeze([
    "observed",
    "declared",
    "generated",
    "unknown",
  ] as const);


export type ObservationEpistemicStatus =
  Extract<
    SaiEpistemicState,
    | "observed"
    | "declared"
    | "generated"
    | "unknown"
  >;


/**
 * Source of the submitted material.
 *
 * This is not necessarily the authenticated observer.
 *
 * Example:
 *
 *   observer = human operator
 *   source   = external sensor
 */
export interface ObservationSource {
  readonly kind:
    ObservationSourceKind;

  readonly id:
    string;

  /**
   * Optional source-owned reference, URI, message identifier, device
   * identifier, or import reference.
   *
   * A reference is descriptive. It is not lineage by itself.
   */
  readonly reference?:
    string;
}


/**
 * Observer that admitted the source material into SAI.
 *
 * Observer identity remains separate from source identity and
 * authority.
 */
export interface ObservationObserver {
  readonly id:
    string;

  readonly kind:
    SaiObserverKind;

  readonly source:
    string;

  readonly label?:
    string;
}


/**
 * Evidence boundary retained by the observation.
 *
 * `included`
 *     Records explicitly available to the OBSERVE operation.
 *
 * `excluded`
 *     Records explicitly outside the operation.
 *
 * `permittedDomains`
 *     Evidence domains the operation was allowed to inspect.
 *
 * `closed`
 *     Whether the evidence boundary was closed when the observation was
 *     recorded.
 */
export interface ObservationEvidenceScope {
  readonly included:
    readonly string[];

  readonly excluded:
    readonly string[];

  readonly permittedDomains:
    readonly string[];

  readonly closed:
    boolean;
}


/**
 * Recursive JSON-compatible metadata value.
 *
 * Metadata remains descriptive and cannot silently become evidence,
 * authority, or lineage.
 */
export type ObservationMetadataValue =
  | string
  | number
  | boolean
  | null
  | readonly ObservationMetadataValue[]
  | {
      readonly [
        key: string
      ]: ObservationMetadataValue;
    };


export type ObservationMetadata =
  Readonly<
    Record<
      string,
      ObservationMetadataValue
    >
  >;


/**
 * Parent relationship retained by the observation.
 *
 * Parentage is explicit and typed so source records, corrections,
 * imports, and transformation inputs are not collapsed into one
 * ambiguous identifier collection.
 */
export const OBSERVATION_PARENT_RELATIONS =
  Object.freeze([
    "observed-from",
    "generated-from",
    "imported-from",
    "corrects",
    "references",
  ] as const);


export type ObservationParentRelation =
  typeof OBSERVATION_PARENT_RELATIONS[number];


export interface ObservationParent {
  readonly id:
    string;

  readonly relation:
    ObservationParentRelation;
}


/**
 * Observation lineage.
 *
 * `recordId`
 *     Canonical lineage record describing this observation.
 *
 * `operationId`
 *     OBSERVE operation that produced the record.
 *
 * `contextId`
 *     Kernel context governing that operation.
 *
 * `parents`
 *     Explicitly typed upstream records.
 *
 * `supersedes`
 *     Earlier observations replaced by this record.
 *
 * `supersededBy`
 *     Later observations replacing this record.
 *
 * Historical records are never rewritten to make the current
 * observation appear inevitable.
 */
export interface ObservationLineage {
  readonly recordId:
    string;

  readonly operationId:
    string;

  readonly contextId:
    string;

  readonly parents:
    readonly ObservationParent[];

  readonly supersedes:
    readonly string[];

  readonly supersededBy:
    readonly string[];
}


/**
 * Canonical immutable observation.
 *
 * TContent remains generic because observations may contain text,
 * structured events, measurements, imported records, tool output, or
 * model-generated material.
 *
 * The record preserves the content. It does not interpret it.
 */
export interface ObservationRecord<
  TContent = unknown,
> {
  readonly id:
    string;

  readonly type:
    typeof OBSERVATION_RECORD_TYPE;

  readonly status:
    ObservationStatus;

  readonly epistemicStatus:
    ObservationEpistemicStatus;

  readonly source:
    ObservationSource;

  readonly observer:
    ObservationObserver;

  readonly content:
    TContent;

  readonly evidence:
    ObservationEvidenceScope;

  readonly metadata:
    ObservationMetadata;

  readonly labels:
    readonly string[];

  /**
   * Time attributed to the source material.
   *
   * This may be absent when the source cannot provide a reliable source
   * time.
   */
  readonly observedAt?:
    string;

  /**
   * Time SAI admitted the observation record.
   */
  readonly recordedAt:
    string;

  readonly lineage:
    ObservationLineage;
}


/**
 * Input used to construct an ObservationRecord.
 *
 * `type` is omitted because the record factory supplies the canonical
 * discriminator.
 *
 * Optional collections receive immutable empty defaults.
 */
export interface CreateObservationRecordInput<
  TContent = unknown,
> {
  readonly id:
    string;

  readonly status?:
    ObservationStatus;

  readonly epistemicStatus:
    ObservationEpistemicStatus;

  readonly source:
    ObservationSource;

  readonly observer:
    ObservationObserver;

  readonly content:
    TContent;

  readonly evidence?:
    PartialObservationEvidenceScope;

  readonly metadata?:
    ObservationMetadata;

  readonly labels?:
    readonly string[];

  readonly observedAt?:
    string;

  readonly recordedAt:
    string;

  readonly lineage:
    CreateObservationLineageInput;
}


/**
 * Partial evidence declaration accepted by the factory.
 */
export interface PartialObservationEvidenceScope {
  readonly included?:
    readonly string[];

  readonly excluded?:
    readonly string[];

  readonly permittedDomains?:
    readonly string[];

  readonly closed?:
    boolean;
}


/**
 * Lineage declaration accepted by the factory.
 */
export interface CreateObservationLineageInput {
  readonly recordId:
    string;

  readonly operationId:
    string;

  readonly contextId:
    string;

  readonly parents?:
    readonly ObservationParent[];

  readonly supersedes?:
    readonly string[];

  readonly supersededBy?:
    readonly string[];
}


/**
 * Create and validate one canonical immutable observation record.
 *
 * The factory copies and freezes application-owned arrays and ordinary
 * records so later caller mutation cannot alter the canonical record.
 */
export function createObservationRecord<
  TContent = unknown,
>(
  input:
    CreateObservationRecordInput<TContent>,
): ObservationRecord<TContent> {
  validateObservationInput(
    input,
  );

  const evidence:
    ObservationEvidenceScope =
    Object.freeze({
      included:
        uniqueFrozenStrings(
          input.evidence
            ?.included
          ?? [],
        ),

      excluded:
        uniqueFrozenStrings(
          input.evidence
            ?.excluded
          ?? [],
        ),

      permittedDomains:
        uniqueFrozenStrings(
          input.evidence
            ?.permittedDomains
          ?? [],
        ),

      closed:
        input.evidence
          ?.closed
        ?? true,
    });

  const lineage:
    ObservationLineage =
    Object.freeze({
      recordId:
        input.lineage.recordId,

      operationId:
        input.lineage.operationId,

      contextId:
        input.lineage.contextId,

      parents:
        Object.freeze(
          (
            input.lineage.parents
            ?? []
          ).map(
            parent =>
              Object.freeze({
                id:
                  parent.id,

                relation:
                  parent.relation,
              }),
          ),
        ),

      supersedes:
        uniqueFrozenStrings(
          input.lineage.supersedes
          ?? [],
        ),

      supersededBy:
        uniqueFrozenStrings(
          input.lineage.supersededBy
          ?? [],
        ),
    });

  const record:
    ObservationRecord<TContent> = {
      id:
        input.id,

      type:
        OBSERVATION_RECORD_TYPE,

      status:
        input.status
        ?? "recorded",

      epistemicStatus:
        input.epistemicStatus,

      source:
        Object.freeze({
          kind:
            input.source.kind,

          id:
            input.source.id,

          ...(input.source.reference
            !== undefined
            ? {
                reference:
                  input.source.reference,
              }
            : {}),
        }),

      observer:
        Object.freeze({
          id:
            input.observer.id,

          kind:
            input.observer.kind,

          source:
            input.observer.source,

          ...(input.observer.label
            !== undefined
            ? {
                label:
                  input.observer.label,
              }
            : {}),
        }),

      content:
        freezeOrdinaryValue(
          input.content,
        ),

      evidence,

      metadata:
        freezeOrdinaryValue(
          cloneMetadata(
            input.metadata
            ?? {},
          ),
        ),

      labels:
        uniqueFrozenStrings(
          input.labels
          ?? [],
        ),

      ...(input.observedAt
        !== undefined
        ? {
            observedAt:
              input.observedAt,
          }
        : {}),

      recordedAt:
        input.recordedAt,

      lineage,
    };

  return freezeOrdinaryValue(
    record,
  );
}


/**
 * Validate an existing observation record.
 *
 * This is useful at repository, serialization, recall, and test
 * boundaries where data may not have been created by the factory.
 */
export function assertObservationRecord(
  value:
    unknown,
): asserts value is ObservationRecord {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_RECORD",
      "Observation record must be an ordinary object.",
    );
  }

  if (
    value.type
    !== OBSERVATION_RECORD_TYPE
  ) {
    throw observationError(
      "INVALID_OBSERVATION_TYPE",
      "Observation record has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "observation.id",
  );

  if (
    !isObservationStatus(
      value.status,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_STATUS",
      "Observation record has an unsupported lifecycle status.",
      "observation.status",
    );
  }

  if (
    !isObservationEpistemicStatus(
      value.epistemicStatus,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_EPISTEMIC_STATUS",
      "Observation record has an unsupported epistemic status.",
      "observation.epistemicStatus",
    );
  }

  validateSource(
    value.source,
  );

  validateObserver(
    value.observer,
  );

  validateEvidenceScope(
    value.evidence,
  );

  validateMetadata(
    value.metadata,
  );

  validateStringCollection(
    value.labels,
    "observation.labels",
  );

  if (
    value.observedAt
    !== undefined
  ) {
    validateTimestamp(
      value.observedAt,
      "observation.observedAt",
    );
  }

  validateTimestamp(
    value.recordedAt,
    "observation.recordedAt",
  );

  validateLineage(
    value.lineage,
    value.id,
  );

  validateObservationSemantics({
    id:
      value.id as string,

    status:
      value.status as ObservationStatus,

    epistemicStatus:
      value.epistemicStatus as
        ObservationEpistemicStatus,

    source:
      value.source as
        unknown as ObservationSource,

    ...(typeof value.observedAt === "string"
      ? { observedAt: value.observedAt }
      : {}),

    recordedAt:
      value.recordedAt as string,

    lineage:
      value.lineage as
        unknown as ObservationLineage,
  });
}


/**
 * Non-throwing observation-record guard.
 */
export function isObservationRecord(
  value:
    unknown,
): value is ObservationRecord {
  try {
    assertObservationRecord(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Observation lifecycle guard.
 */
export function isObservationStatus(
  value:
    unknown,
): value is ObservationStatus {
  return (
    typeof value
    === "string"
    && (
      OBSERVATION_STATUSES as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Observation source-kind guard.
 */
export function isObservationSourceKind(
  value:
    unknown,
): value is ObservationSourceKind {
  return (
    typeof value
    === "string"
    && (
      OBSERVATION_SOURCE_KINDS as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Observation epistemic-status guard.
 */
export function isObservationEpistemicStatus(
  value:
    unknown,
): value is ObservationEpistemicStatus {
  return (
    isSaiEpistemicState(
      value,
    )
    && (
      OBSERVATION_EPISTEMIC_STATES as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Observation parent-relation guard.
 */
export function isObservationParentRelation(
  value:
    unknown,
): value is ObservationParentRelation {
  return (
    typeof value
    === "string"
    && (
      OBSERVATION_PARENT_RELATIONS as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Validate factory input.
 */
function validateObservationInput<
  TContent,
>(
  input:
    CreateObservationRecordInput<TContent>,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_INPUT",
      "Observation input must be an ordinary object.",
    );
  }

  validateRequiredString(
    input.id,
    "observation.id",
  );

  if (
    input.status !== undefined
    && !isObservationStatus(
      input.status,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_STATUS",
      "Observation input has an unsupported lifecycle status.",
      "observation.status",
    );
  }

  if (
    !isObservationEpistemicStatus(
      input.epistemicStatus,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_EPISTEMIC_STATUS",
      "Observation input has an unsupported epistemic status.",
      "observation.epistemicStatus",
    );
  }

  validateSource(
    input.source,
  );

  validateObserver(
    input.observer,
  );

  if (
    !Object.prototype
      .hasOwnProperty
      .call(
        input,
        "content",
      )
  ) {
    throw observationError(
      "OBSERVATION_CONTENT_REQUIRED",
      "Observation content is required.",
      "observation.content",
    );
  }

  validateEvidenceScope({
    included:
      input.evidence
        ?.included
      ?? [],

    excluded:
      input.evidence
        ?.excluded
      ?? [],

    permittedDomains:
      input.evidence
        ?.permittedDomains
      ?? [],

    closed:
      input.evidence
        ?.closed
      ?? true,
  });

  validateMetadata(
    input.metadata
    ?? {},
  );

  validateStringCollection(
    input.labels
    ?? [],
    "observation.labels",
  );

  if (
    input.observedAt
    !== undefined
  ) {
    validateTimestamp(
      input.observedAt,
      "observation.observedAt",
    );
  }

  validateTimestamp(
    input.recordedAt,
    "observation.recordedAt",
  );

  validateLineage(
    {
      recordId:
        input.lineage.recordId,

      operationId:
        input.lineage.operationId,

      contextId:
        input.lineage.contextId,

      parents:
        input.lineage.parents
        ?? [],

      supersedes:
        input.lineage.supersedes
        ?? [],

      supersededBy:
        input.lineage.supersededBy
        ?? [],
    },
    input.id,
  );

  validateObservationSemantics({
    id:
      input.id,

    status:
      input.status
      ?? "recorded",

    epistemicStatus:
      input.epistemicStatus,

    source:
      input.source,

    ...(input.observedAt !== undefined
      ? { observedAt: input.observedAt }
      : {}),

    recordedAt:
      input.recordedAt,

    lineage: {
      recordId:
        input.lineage.recordId,

      operationId:
        input.lineage.operationId,

      contextId:
        input.lineage.contextId,

      parents:
        input.lineage.parents
        ?? [],

      supersedes:
        input.lineage.supersedes
        ?? [],

      supersededBy:
        input.lineage.supersededBy
        ?? [],
    },
  });
}


/**
 * Validate cross-field observation semantics.
 */
function validateObservationSemantics(
  value: {
    readonly id:
      string;

    readonly status:
      ObservationStatus;

    readonly epistemicStatus:
      ObservationEpistemicStatus;

    readonly source:
      ObservationSource;

    readonly observedAt?:
      string;

    readonly recordedAt:
      string;

    readonly lineage:
      ObservationLineage;
  },
): void {
  if (
    value.source.kind
    === "model"
    && value.epistemicStatus
    !== "generated"
  ) {
    throw observationError(
      "MODEL_SOURCE_NOT_GENERATED",
      "Model-sourced material must retain generated epistemic status.",
      "observation.epistemicStatus",
    );
  }

  if (
    value.observedAt
    !== undefined
    && Date.parse(
      value.observedAt,
    )
    > Date.parse(
      value.recordedAt,
    )
  ) {
    throw observationError(
      "OBSERVATION_TIME_AFTER_RECORDING",
      "Observation source time cannot follow its recording time.",
      "observation.observedAt",
    );
  }

  if (
    value.lineage.supersedes.includes(
      value.id,
    )
    || value.lineage.supersededBy.includes(
      value.id,
    )
  ) {
    throw observationError(
      "SELF_SUPERSESSION",
      "An observation cannot supersede itself.",
      "observation.lineage",
    );
  }

  assertNoOverlap(
    value.lineage.supersedes,
    value.lineage.supersededBy,
    "An observation cannot both supersede and be superseded by the same record.",
    "observation.lineage",
  );

  if (
    value.status
    === "superseded"
    && value.lineage
      .supersededBy
      .length === 0
  ) {
    throw observationError(
      "SUPERSEDED_WITHOUT_SUCCESSOR",
      "A superseded observation must identify at least one superseding observation.",
      "observation.lineage.supersededBy",
    );
  }

  if (
    value.status
    !== "superseded"
    && value.lineage
      .supersededBy
      .length > 0
  ) {
    throw observationError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "An observation with superseding records must retain superseded status.",
      "observation.status",
    );
  }
}


/**
 * Validate source structure.
 */
function validateSource(
  value:
    unknown,
): asserts value is ObservationSource {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_SOURCE",
      "Observation source must be an ordinary object.",
      "observation.source",
    );
  }

  if (
    !isObservationSourceKind(
      value.kind,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_SOURCE_KIND",
      "Observation source has an unsupported kind.",
      "observation.source.kind",
    );
  }

  validateRequiredString(
    value.id,
    "observation.source.id",
  );

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "observation.source.reference",
    );
  }
}


/**
 * Validate observer structure.
 */
function validateObserver(
  value:
    unknown,
): asserts value is ObservationObserver {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_OBSERVER",
      "Observation observer must be an ordinary object.",
      "observation.observer",
    );
  }

  validateRequiredString(
    value.id,
    "observation.observer.id",
  );

  if (
    !isSaiObserverKind(
      value.kind,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_OBSERVER_KIND",
      "Observation observer has an unsupported kind.",
      "observation.observer.kind",
    );
  }

  validateRequiredString(
    value.source,
    "observation.observer.source",
  );

  if (
    value.label !== undefined
  ) {
    validateRequiredString(
      value.label,
      "observation.observer.label",
    );
  }
}


/**
 * Validate evidence scope.
 */
function validateEvidenceScope(
  value:
    unknown,
): asserts value is ObservationEvidenceScope {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_EVIDENCE",
      "Observation evidence scope must be an ordinary object.",
      "observation.evidence",
    );
  }

  validateStringCollection(
    value.included,
    "observation.evidence.included",
  );

  validateStringCollection(
    value.excluded,
    "observation.evidence.excluded",
  );

  validateStringCollection(
    value.permittedDomains,
    "observation.evidence.permittedDomains",
  );

  if (
    typeof value.closed
    !== "boolean"
  ) {
    throw observationError(
      "INVALID_OBSERVATION_EVIDENCE",
      "Observation evidence closure must be boolean.",
      "observation.evidence.closed",
    );
  }

  assertNoOverlap(
    value.included as readonly string[],
    value.excluded as readonly string[],
    "Evidence cannot be both included and excluded.",
    "observation.evidence",
  );
}


/**
 * Validate lineage structure.
 */
function validateLineage(
  value:
    unknown,

  observationId:
    string,
): asserts value is ObservationLineage {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_LINEAGE",
      "Observation lineage must be an ordinary object.",
      "observation.lineage",
    );
  }

  validateRequiredString(
    value.recordId,
    "observation.lineage.recordId",
  );

  validateRequiredString(
    value.operationId,
    "observation.lineage.operationId",
  );

  validateRequiredString(
    value.contextId,
    "observation.lineage.contextId",
  );

  if (
    !Array.isArray(
      value.parents,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_PARENTS",
      "Observation lineage parents must be an array.",
      "observation.lineage.parents",
    );
  }

  const parentIds: string[] = [];

  for (
    const parent
    of value.parents
  ) {
    if (
      !isOrdinaryRecord(
        parent,
      )
    ) {
      throw observationError(
        "INVALID_OBSERVATION_PARENT",
        "Observation parent must be an ordinary object.",
        "observation.lineage.parents",
      );
    }

    validateRequiredString(
      parent.id,
      "observation.lineage.parent.id",
    );

    if (
      !isObservationParentRelation(
        parent.relation,
      )
    ) {
      throw observationError(
        "INVALID_OBSERVATION_PARENT_RELATION",
        "Observation parent has an unsupported relationship.",
        "observation.lineage.parent.relation",
      );
    }

    if (
      parent.id
      === observationId
    ) {
      throw observationError(
        "SELF_PARENT_OBSERVATION",
        "An observation cannot be its own parent.",
        "observation.lineage.parents",
      );
    }

    parentIds.push(
      parent.id,
    );
  }

  assertUniqueStrings(
    parentIds,
    "observation.lineage.parents",
  );

  validateStringCollection(
    value.supersedes,
    "observation.lineage.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "observation.lineage.supersededBy",
  );
}


/**
 * Validate recursive JSON-compatible metadata.
 */
function validateMetadata(
  value:
    unknown,

  path:
    string =
      "observation.metadata",

  seen:
    WeakSet<object> =
      new WeakSet<object>(),
): asserts value is ObservationMetadata {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_METADATA",
      "Observation metadata must be an ordinary object.",
      path,
    );
  }

  validateMetadataValue(
    value,
    path,
    seen,
  );
}


function validateMetadataValue(
  value:
    unknown,

  path:
    string,

  seen:
    WeakSet<object>,
): void {
  if (
    value === null
    || typeof value
    === "string"
    || typeof value
    === "boolean"
  ) {
    return;
  }

  if (
    typeof value
    === "number"
  ) {
    if (
      !Number.isFinite(
        value,
      )
    ) {
      throw observationError(
        "INVALID_OBSERVATION_METADATA",
        "Observation metadata numbers must be finite.",
        path,
      );
    }

    return;
  }

  if (
    typeof value
    !== "object"
  ) {
    throw observationError(
      "INVALID_OBSERVATION_METADATA",
      "Observation metadata must be JSON-compatible.",
      path,
    );
  }

  if (
    seen.has(
      value,
    )
  ) {
    throw observationError(
      "CYCLIC_OBSERVATION_METADATA",
      "Observation metadata cannot contain cycles.",
      path,
    );
  }

  seen.add(
    value,
  );

  if (
    Array.isArray(
      value,
    )
  ) {
    for (
      const [
        index,
        item,
      ]
      of value.entries()
    ) {
      validateMetadataValue(
        item,
        `${path}[${index}]`,
        seen,
      );
    }

    seen.delete(
      value,
    );

    return;
  }

  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_METADATA",
      "Observation metadata cannot contain host or provider objects.",
      path,
    );
  }

  for (
    const [
      key,
      item,
    ]
    of Object.entries(
      value,
    )
  ) {
    validateRequiredString(
      key,
      `${path} key`,
    );

    validateMetadataValue(
      item,
      `${path}.${key}`,
      seen,
    );
  }

  seen.delete(
    value,
  );
}


/**
 * Clone metadata before freezing it.
 */
function cloneMetadata(
  value:
    ObservationMetadata,
): ObservationMetadata {
  return cloneMetadataValue(
    value,
  ) as ObservationMetadata;
}


function cloneMetadataValue(
  value:
    ObservationMetadataValue,
): ObservationMetadataValue {
  if (
    value === null
    || typeof value
    !== "object"
  ) {
    return value;
  }

  if (
    Array.isArray(
      value,
    )
  ) {
    return value.map(
      item =>
        cloneMetadataValue(
          item,
        ),
    );
  }

  return Object.fromEntries(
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
        cloneMetadataValue(
          item,
        ),
      ],
    ),
  );
}


/**
 * Observation-record error vocabulary.
 *
 * These errors represent malformed records or broken record
 * construction.
 *
 * They do not represent:
 *
 *   - a false observation;
 *   - a distrusted source;
 *   - insufficient evidence;
 *   - a rejected inference;
 *   - an OpenRisk gate;
 *   - an authority denial.
 */
export type ObservationRecordErrorCode =
  | "INVALID_OBSERVATION_INPUT"
  | "INVALID_OBSERVATION_RECORD"
  | "INVALID_OBSERVATION_TYPE"
  | "INVALID_OBSERVATION_STATUS"
  | "INVALID_OBSERVATION_EPISTEMIC_STATUS"
  | "INVALID_OBSERVATION_SOURCE"
  | "INVALID_OBSERVATION_SOURCE_KIND"
  | "INVALID_OBSERVATION_OBSERVER"
  | "INVALID_OBSERVATION_OBSERVER_KIND"
  | "OBSERVATION_CONTENT_REQUIRED"
  | "INVALID_OBSERVATION_EVIDENCE"
  | "INVALID_OBSERVATION_LINEAGE"
  | "INVALID_OBSERVATION_PARENTS"
  | "INVALID_OBSERVATION_PARENT"
  | "INVALID_OBSERVATION_PARENT_RELATION"
  | "SELF_PARENT_OBSERVATION"
  | "INVALID_OBSERVATION_METADATA"
  | "CYCLIC_OBSERVATION_METADATA"
  | "MODEL_SOURCE_NOT_GENERATED"
  | "OBSERVATION_TIME_AFTER_RECORDING"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "DUPLICATE_OBSERVATION_VALUE"
  | "OVERLAPPING_OBSERVATION_VALUES"
  | "INVALID_OBSERVATION_TIMESTAMP"
  | "INVALID_OBSERVATION_VALUE";


export interface ObservationRecordErrorOptions {
  readonly code:
    ObservationRecordErrorCode;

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
 * Canonical observation-record failure.
 */
export class ObservationRecordError
  extends Error {

  readonly code:
    ObservationRecordErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      ObservationRecordErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "ObservationRecordError";

    this.code =
      options.code;

    if (
      options.path
      !== undefined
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
      options.cause
      !== undefined
    ) {
      this.cause =
        options.cause;
    }
  }
}


/**
 * Construct a bounded record error.
 */
function observationError(
  code:
    ObservationRecordErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): ObservationRecordError {
  return new ObservationRecordError({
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
 * Validate one immutable string collection.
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
    throw observationError(
      "INVALID_OBSERVATION_VALUE",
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
    typeof value
    !== "string"
    || value.trim().length
    === 0
  ) {
    throw observationError(
      "INVALID_OBSERVATION_VALUE",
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
    typeof value
    !== "string"
    || Number.isNaN(
      Date.parse(
        value,
      ),
    )
  ) {
    throw observationError(
      "INVALID_OBSERVATION_TIMESTAMP",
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
    throw observationError(
      "DUPLICATE_OBSERVATION_VALUE",
      `${path} contains duplicate values.`,
      path,
      duplicates,
    );
  }
}


/**
 * Ensure two structural collections do not overlap.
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
          value =>
            secondSet.has(
              value,
            ),
        ),
      ),
    ];

  if (
    overlap.length > 0
  ) {
    throw observationError(
      "OVERLAPPING_OBSERVATION_VALUES",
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
 * De-duplicate and freeze a string collection while preserving order.
 *
 * Input validation runs before this helper. The factory therefore does
 * not silently repair malformed duplicate input.
 */
function uniqueFrozenStrings(
  values:
    readonly string[],
): readonly string[] {
  return Object.freeze([
    ...values,
  ]);
}


/**
 * Test for an ordinary record.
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
    || typeof value
    !== "object"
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
    prototype
    === Object.prototype
    || prototype === null
  );
}


/**
 * Freeze ordinary record-owned values.
 *
 * Non-ordinary objects are left untouched rather than being mutated.
 * Such values should not appear in metadata, but opaque observation
 * content may use a domain-specific immutable representation.
 */
function freezeOrdinaryValue<T>(
  value:
    T,
): T {
  if (
    value === null
    || typeof value
    !== "object"
  ) {
    return value;
  }

  const prototype =
    Object.getPrototypeOf(
      value,
    );

  if (
    prototype
    !== Object.prototype
    && prototype
    !== Array.prototype
    && prototype
    !== null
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
    freezeOrdinaryValue(
      child,
    );
  }

  return Object.freeze(
    value,
  );
}
