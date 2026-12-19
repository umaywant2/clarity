/**
 * NIMMS / OpenLoop Data
 * Canonical data annotation.
 *
 * Data annotation attaches explicit, attributable metadata to validated
 * data without modifying or replacing that data.
 *
 * It preserves:
 *
 *   - stable annotation identity;
 *   - the validated data being annotated;
 *   - annotation kind, target, and value;
 *   - annotator identity;
 *   - annotation policy identity;
 *   - confidence description when explicitly supplied;
 *   - evidence, assumptions, unknowns, and conflicts;
 *   - attribution and creation time;
 *   - immutable supersession history.
 *
 * It does NOT:
 *
 *   - retrieve or ingest data;
 *   - validate data;
 *   - mutate validated data;
 *   - silently normalize data;
 *   - establish semantic truth;
 *   - establish source trust;
 *   - infer annotations by itself;
 *   - index data;
 *   - grant authority;
 *   - evaluate OpenRisk;
 *   - invoke SAI or an LLM;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   validated data      != annotation
 *   annotation          != source data
 *   label               != truth
 *   assertion           != proven fact
 *   confidence label    != calibrated probability
 *   evidence attached   != evidence true
 *   machine annotation  != autonomous truth
 *   human annotation    != infallible truth
 *   deferred            != rejected
 *   superseded          != erased
 */

import type {
  DataAnnotateRequest,
  DataAnnotationProvider,
  DataAnnotationResult,
  DataSource,
} from "./service";

import {
  isDataSourceKind,
} from "./service";


/**
 * Structural discriminator.
 */
export const DATA_ANNOTATION_TYPE =
  "openloop-data-annotation" as const;


/**
 * Stable annotation identity.
 */
export type DataAnnotationId =
  string;


/**
 * Annotation lifecycle.
 */
export const DATA_ANNOTATION_STATUSES =
  Object.freeze([
    "active",
    "superseded",
    "retired",
    "historical",
  ] as const);


export type DataAnnotationStatus =
  typeof DATA_ANNOTATION_STATUSES[number];


/**
 * Annotation kinds.
 *
 * These describe annotation intent rather than truth status.
 */
export const DATA_ANNOTATION_KINDS =
  Object.freeze([
    "label",
    "category",
    "tag",
    "description",
    "note",
    "classification",
    "relation",
    "entity",
    "quality",
    "provenance",
    "review",
    "assertion",
    "custom",
    "unknown",
  ] as const);


export type DataAnnotationKind =
  typeof DATA_ANNOTATION_KINDS[number];


/**
 * Annotation value representations.
 */
export const DATA_ANNOTATION_VALUE_TYPES =
  Object.freeze([
    "string",
    "number",
    "boolean",
    "strings",
    "reference",
    "json",
    "null",
  ] as const);


export type DataAnnotationValueType =
  typeof DATA_ANNOTATION_VALUE_TYPES[number];


/**
 * Annotator kinds.
 */
export const DATA_ANNOTATOR_KINDS =
  Object.freeze([
    "human",
    "rule",
    "system",
    "model",
    "service",
    "external",
    "unknown",
  ] as const);


export type DataAnnotatorKind =
  typeof DATA_ANNOTATOR_KINDS[number];


/**
 * Qualitative confidence.
 *
 * This vocabulary is intentionally ordinal and descriptive.
 * It does not imply calibrated probability.
 */
export const DATA_ANNOTATION_CONFIDENCE_LEVELS =
  Object.freeze([
    "low",
    "moderate",
    "high",
    "unknown",
  ] as const);


export type DataAnnotationConfidenceLevel =
  typeof DATA_ANNOTATION_CONFIDENCE_LEVELS[number];


/**
 * Annotation target.
 *
 * `path` may identify a field or element within the validated data.
 * Absence of a path means the annotation applies to the data record as a
 * whole.
 */
export interface DataAnnotationTarget {
  readonly dataId:
    string;

  readonly path?:
    string;

  readonly reference?:
    string;
}


/**
 * Canonical annotation value.
 *
 * JSON values remain intentionally bounded to portable data.
 */
export type DataAnnotationJsonValue =
  | null
  | boolean
  | number
  | string
  | readonly DataAnnotationJsonValue[]
  | {
      readonly [
        key:
          string
      ]:
        DataAnnotationJsonValue;
    };


export type DataAnnotationValue =
  | {
      readonly type:
        "string";

      readonly value:
        string;
    }
  | {
      readonly type:
        "number";

      readonly value:
        number;
    }
  | {
      readonly type:
        "boolean";

      readonly value:
        boolean;
    }
  | {
      readonly type:
        "strings";

      readonly value:
        readonly string[];
    }
  | {
      readonly type:
        "reference";

      readonly value:
        string;
    }
  | {
      readonly type:
        "json";

      readonly value:
        DataAnnotationJsonValue;
    }
  | {
      readonly type:
        "null";

      readonly value:
        null;
    };


/**
 * Annotator attribution.
 *
 * `id` identifies the human, rule, model, service, or external actor
 * reported as producing the annotation.
 */
export interface DataAnnotator {
  readonly id:
    string;

  readonly kind:
    DataAnnotatorKind;

  readonly providerId?:
    string;

  readonly reference?:
    string;
}


/**
 * Annotation-policy identity.
 */
export interface DataAnnotationPolicy {
  readonly id:
    string;

  readonly version:
    string;

  readonly reference?:
    string;
}


/**
 * Source snapshot retained by annotation.
 */
export interface DataAnnotationSource {
  readonly id:
    string;

  readonly kind:
    DataSource["kind"];

  readonly reference?:
    string;

  readonly mediaType?:
    string;

  readonly providerId?:
    string;
}


/**
 * Annotation attribution.
 */
export interface DataAnnotationAttribution {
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
 * Canonical immutable annotation.
 */
export interface DataAnnotation {
  readonly id:
    DataAnnotationId;

  readonly type:
    typeof DATA_ANNOTATION_TYPE;

  readonly status:
    DataAnnotationStatus;

  readonly requestId:
    string;

  readonly target:
    DataAnnotationTarget;

  readonly source:
    DataAnnotationSource;

  readonly kind:
    DataAnnotationKind;

  /**
   * Required for custom annotation kinds.
   */
  readonly name?:
    string;

  readonly value:
    DataAnnotationValue;

  readonly annotator:
    DataAnnotator;

  readonly policy:
    DataAnnotationPolicy;

  readonly confidence?:
    DataAnnotationConfidenceLevel;

  readonly rationale?:
    string;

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
    DataAnnotationAttribution;

  readonly annotatedAt:
    string;

  readonly supersedes:
    readonly DataAnnotationId[];

  readonly supersededBy:
    readonly DataAnnotationId[];
}


/**
 * Input accepted by createDataAnnotation().
 */
export interface CreateDataAnnotationInput {
  readonly id:
    DataAnnotationId;

  readonly status?:
    DataAnnotationStatus;

  readonly requestId:
    string;

  readonly target:
    DataAnnotationTarget;

  readonly source:
    DataSource;

  readonly kind:
    DataAnnotationKind;

  readonly name?:
    string;

  readonly value:
    DataAnnotationValue;

  readonly annotator:
    DataAnnotator;

  readonly policy:
    DataAnnotationPolicy;

  readonly confidence?:
    DataAnnotationConfidenceLevel;

  readonly rationale?:
    string;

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
    DataAnnotationAttribution;

  readonly annotatedAt:
    string;

  readonly supersedes?:
    readonly DataAnnotationId[];

  readonly supersededBy?:
    readonly DataAnnotationId[];
}


/**
 * Canonical annotation decision.
 *
 * Deferral means the annotation stage could not safely complete. It is
 * not a claim that the validated source data is invalid.
 */
export type DataAnnotationDecision =
  | {
      readonly status:
        "annotated";

      readonly annotations:
        readonly DataAnnotation[];

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    }
  | {
      readonly status:
        "deferred";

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
 * Adapter responsible for producing annotations from validated data.
 *
 * The canonical module does not infer annotation values itself.
 */
export interface DataAnnotationAdapter<
  TValidated,
> {
  annotate(
    request:
      DataAnnotateRequest<
        TValidated
      >,
  ):
    | DataAnnotationDecision
    | Promise<
        DataAnnotationDecision
      >;
}


/**
 * Create one canonical immutable annotation.
 */
export function createDataAnnotation(
  input:
    CreateDataAnnotationInput,
): DataAnnotation {
  validateCreateInput(
    input,
  );

  const annotation:
    DataAnnotation = {
      id:
        input.id,

      type:
        DATA_ANNOTATION_TYPE,

      status:
        input.status
        ?? "active",

      requestId:
        input.requestId,

      target:
        freezeTarget(
          input.target,
        ),

      source:
        freezeSource(
          input.source,
        ),

      kind:
        input.kind,

      ...(input.name
        !== undefined
        ? {
            name:
              input.name,
          }
        : {}),

      value:
        freezeValue(
          input.value,
        ),

      annotator:
        freezeAnnotator(
          input.annotator,
        ),

      policy:
        freezePolicy(
          input.policy,
        ),

      ...(input.confidence
        !== undefined
        ? {
            confidence:
              input.confidence,
          }
        : {}),

      ...(input.rationale
        !== undefined
        ? {
            rationale:
              input.rationale,
          }
        : {}),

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

      annotatedAt:
        input.annotatedAt,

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

  assertDataAnnotation(
    annotation,
  );

  return deepFreeze(
    annotation,
  );
}


/**
 * Validate an annotation crossing provider, repository, transport,
 * composition, or test boundaries.
 */
export function assertDataAnnotation(
  value:
    unknown,
): asserts value is DataAnnotation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw annotationError(
      "INVALID_DATA_ANNOTATION",
      "Data annotation must be an ordinary object.",
    );
  }

  if (
    value.type !== DATA_ANNOTATION_TYPE
  ) {
    throw annotationError(
      "INVALID_DATA_ANNOTATION_TYPE",
      "Data annotation has an invalid type discriminator.",
      "dataAnnotation.type",
    );
  }

  validateRequiredString(
    value.id,
    "dataAnnotation.id",
  );

  if (
    !isDataAnnotationStatus(
      value.status,
    )
  ) {
    throw annotationError(
      "INVALID_DATA_ANNOTATION_STATUS",
      "Data annotation has an unsupported lifecycle status.",
      "dataAnnotation.status",
    );
  }

  validateRequiredString(
    value.requestId,
    "dataAnnotation.requestId",
  );

  validateTarget(
    value.target,
  );

  validateSource(
    value.source,
  );

  if (
    !isDataAnnotationKind(
      value.kind,
    )
  ) {
    throw annotationError(
      "INVALID_DATA_ANNOTATION_KIND",
      "Data annotation has an unsupported kind.",
      "dataAnnotation.kind",
    );
  }

  if (
    value.name !== undefined
  ) {
    validateRequiredString(
      value.name,
      "dataAnnotation.name",
    );
  }

  validateValue(
    value.value,
  );

  validateAnnotator(
    value.annotator,
  );

  validatePolicy(
    value.policy,
  );

  if (
    value.confidence !== undefined
    && !isDataAnnotationConfidenceLevel(
      value.confidence,
    )
  ) {
    throw annotationError(
      "INVALID_DATA_ANNOTATION_CONFIDENCE",
      "Data annotation has an unsupported confidence level.",
      "dataAnnotation.confidence",
    );
  }

  if (
    value.rationale !== undefined
  ) {
    validateRequiredString(
      value.rationale,
      "dataAnnotation.rationale",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "dataAnnotation.evidenceIds",
  );

  validateStringCollection(
    value.assumptions,
    "dataAnnotation.assumptions",
  );

  validateStringCollection(
    value.unknowns,
    "dataAnnotation.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "dataAnnotation.conflicts",
  );

  validateStringCollection(
    value.labels,
    "dataAnnotation.labels",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.annotatedAt,
    "dataAnnotation.annotatedAt",
  );

  validateStringCollection(
    value.supersedes,
    "dataAnnotation.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "dataAnnotation.supersededBy",
  );

  validateAnnotationSemantics(
    value as unknown as
      DataAnnotation,
  );
}


/**
 * Non-throwing annotation guard.
 */
export function isDataAnnotation(
  value:
    unknown,
): value is DataAnnotation {
  try {
    assertDataAnnotation(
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
export function isDataAnnotationStatus(
  value:
    unknown,
): value is DataAnnotationStatus {
  return includesString(
    DATA_ANNOTATION_STATUSES,
    value,
  );
}


export function isDataAnnotationKind(
  value:
    unknown,
): value is DataAnnotationKind {
  return includesString(
    DATA_ANNOTATION_KINDS,
    value,
  );
}


export function isDataAnnotationValueType(
  value:
    unknown,
): value is DataAnnotationValueType {
  return includesString(
    DATA_ANNOTATION_VALUE_TYPES,
    value,
  );
}


export function isDataAnnotatorKind(
  value:
    unknown,
): value is DataAnnotatorKind {
  return includesString(
    DATA_ANNOTATOR_KINDS,
    value,
  );
}


export function isDataAnnotationConfidenceLevel(
  value:
    unknown,
): value is DataAnnotationConfidenceLevel {
  return includesString(
    DATA_ANNOTATION_CONFIDENCE_LEVELS,
    value,
  );
}


/**
 * Return whether unresolved annotation structure remains.
 */
export function hasUnresolvedDataAnnotation(
  annotation:
    DataAnnotation,
): boolean {
  assertDataAnnotation(
    annotation,
  );

  return (
    annotation.kind === "unknown"
    || annotation.annotator.kind
      === "unknown"
    || annotation.confidence
      === "unknown"
    || annotation.unknowns.length > 0
    || annotation.conflicts.length > 0
  );
}


/**
 * Return whether this annotation applies to a specific data path.
 */
export function matchesDataAnnotationTarget(
  annotation:
    DataAnnotation,

  dataId:
    string,

  path?:
    string,
): boolean {
  assertDataAnnotation(
    annotation,
  );

  validateRequiredString(
    dataId,
    "dataId",
  );

  if (
    path !== undefined
  ) {
    validateRequiredString(
      path,
      "path",
    );
  }

  return (
    annotation.target.dataId
      === dataId
    && (
      path === undefined
        ? annotation.target.path
          === undefined
        : annotation.target.path
          === path
    )
  );
}


/**
 * Convert canonical annotations into the result expected by DataService.
 *
 * Only active annotations may cross this boundary.
 */
export function toDataAnnotationResult(
  annotations:
    readonly DataAnnotation[],
): Extract<
  DataAnnotationResult<DataAnnotation>,
  { readonly status: "annotated" }
> {
  validateAnnotationCollection(
    annotations,
  );

  if (
    annotations.some(
      annotation =>
        annotation.status !== "active",
    )
  ) {
    throw annotationError(
      "INACTIVE_ANNOTATION_RESULT",
      "Only active annotations may become a successful service-stage result.",
      "annotations",
    );
  }

  return Object.freeze({
    status:
      "annotated",

    annotations:
      Object.freeze([
        ...annotations,
      ]),

    evidenceIds:
      uniqueStrings(
        annotations.flatMap(
          annotation =>
            annotation.evidenceIds,
        ),
      ),

    unknowns:
      uniqueStrings(
        annotations.flatMap(
          annotation =>
            annotation.unknowns,
        ),
      ),

    conflicts:
      uniqueStrings(
        annotations.flatMap(
          annotation =>
            annotation.conflicts,
        ),
      ),
  });
}


/**
 * Convert a canonical annotation decision into the service shape.
 */
export function toDataServiceAnnotationResult(
  decision:
    DataAnnotationDecision,
): DataAnnotationResult<
  DataAnnotation
> {
  validateDecision(
    decision,
  );

  if (
    decision.status === "deferred"
  ) {
    return Object.freeze({
      status:
        "deferred",

      reason:
        decision.reason,

      evidenceIds:
        frozenStrings(
          decision.evidenceIds,
        ),

      unknowns:
        frozenStrings(
          decision.unknowns,
        ),

      conflicts:
        frozenStrings(
          decision.conflicts,
        ),
    });
  }

  const base =
    toDataAnnotationResult(
      decision.annotations,
    );

  return Object.freeze({
    status:
      "annotated",

    annotations:
      base.annotations,

    evidenceIds:
      uniqueStrings([
        ...base.evidenceIds,
        ...decision.evidenceIds,
      ]),

    unknowns:
      uniqueStrings([
        ...base.unknowns,
        ...decision.unknowns,
      ]),

    conflicts:
      uniqueStrings([
        ...base.conflicts,
        ...decision.conflicts,
      ]),
  });
}


/**
 * Create a DataService-compatible provider from a canonical annotation
 * adapter.
 *
 * The provider verifies request/data lineage before exposing canonical
 * annotations to DataService.
 */
export function createDataAnnotationProvider<
  TValidated,
>(
  adapter:
    DataAnnotationAdapter<
      TValidated
    >,
): DataAnnotationProvider<
  TValidated,
  DataAnnotation
> {
  if (
    !isOrdinaryRecord(
      adapter,
    )
    || typeof adapter.annotate
    !== "function"
  ) {
    throw annotationError(
      "INVALID_DATA_ANNOTATION_ADAPTER",
      "Data annotation provider requires an adapter.",
    );
  }

  return Object.freeze({
    async annotate(
      request:
        DataAnnotateRequest<
          TValidated
        >,
    ): Promise<
      DataAnnotationResult<
        DataAnnotation
      >
    > {
      validateServiceRequest(
        request,
      );

      const decision =
        await adapter.annotate(
          request,
        );

      validateDecision(
        decision,
      );

      if (
        decision.status
        === "annotated"
      ) {
        for (
          const annotation
          of decision.annotations
        ) {
          if (
            annotation.requestId
            !== request.requestId
          ) {
            throw annotationError(
              "ANNOTATION_REQUEST_MISMATCH",
              "Annotation belongs to a different service request.",
              "dataAnnotation.requestId",
            );
          }

          if (
            annotation.target.dataId
            !== request.dataId
          ) {
            throw annotationError(
              "ANNOTATION_DATA_MISMATCH",
              "Annotation targets different validated data.",
              "dataAnnotation.target.dataId",
            );
          }

          if (
            !sameSource(
              annotation.source,
              request.source,
            )
          ) {
            throw annotationError(
              "ANNOTATION_SOURCE_MISMATCH",
              "Annotation source does not match the service request source.",
              "dataAnnotation.source",
            );
          }
        }
      }

      return toDataServiceAnnotationResult(
        decision,
      );
    },
  });
}


/**
 * Validate factory input.
 */
function validateCreateInput(
  input:
    CreateDataAnnotationInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw annotationError(
      "INVALID_DATA_ANNOTATION_INPUT",
      "Data annotation input must be an ordinary object.",
    );
  }

  const normalized:
    DataAnnotation = {
      id:
        input.id,

      type:
        DATA_ANNOTATION_TYPE,

      status:
        input.status
        ?? "active",

      requestId:
        input.requestId,

      target:
        input.target,

      source:
        input.source,

      kind:
        input.kind,

      ...(input.name
        !== undefined
        ? {
            name:
              input.name,
          }
        : {}),

      value:
        input.value,

      annotator:
        input.annotator,

      policy:
        input.policy,

      ...(input.confidence
        !== undefined
        ? {
            confidence:
              input.confidence,
          }
        : {}),

      ...(input.rationale
        !== undefined
        ? {
            rationale:
              input.rationale,
          }
        : {}),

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

      annotatedAt:
        input.annotatedAt,

      supersedes:
        input.supersedes
        ?? [],

      supersededBy:
        input.supersededBy
        ?? [],
    };

  assertDataAnnotation(
    normalized,
  );
}


/**
 * Validate target.
 */
function validateTarget(
  value:
    unknown,
): asserts value is DataAnnotationTarget {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw annotationError(
      "INVALID_DATA_ANNOTATION_TARGET",
      "Data annotation target must be an ordinary object.",
      "dataAnnotation.target",
    );
  }

  validateRequiredString(
    value.dataId,
    "dataAnnotation.target.dataId",
  );

  if (
    value.path !== undefined
  ) {
    validateRequiredString(
      value.path,
      "dataAnnotation.target.path",
    );
  }

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "dataAnnotation.target.reference",
    );
  }
}


/**
 * Validate source snapshot.
 */
function validateSource(
  value:
    unknown,
): asserts value is DataAnnotationSource {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw annotationError(
      "INVALID_DATA_ANNOTATION_SOURCE",
      "Data annotation source must be an ordinary object.",
      "dataAnnotation.source",
    );
  }

  validateRequiredString(
    value.id,
    "dataAnnotation.source.id",
  );

  if (
    !isDataSourceKind(
      value.kind,
    )
  ) {
    throw annotationError(
      "INVALID_DATA_ANNOTATION_SOURCE_KIND",
      "Data annotation source has an unsupported kind.",
      "dataAnnotation.source.kind",
    );
  }

  if (
    value.kind === "unknown"
    && value.reference === undefined
  ) {
    throw annotationError(
      "UNKNOWN_DATA_SOURCE_WITHOUT_REFERENCE",
      "Unknown annotation source requires an explicit reference.",
      "dataAnnotation.source.reference",
    );
  }

  for (
    const [
      name,
      item,
    ]
    of [
      [
        "reference",
        value.reference,
      ],
      [
        "mediaType",
        value.mediaType,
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
        `dataAnnotation.source.${name}`,
      );
    }
  }
}


/**
 * Validate value.
 */
function validateValue(
  value:
    unknown,
): asserts value is DataAnnotationValue {
  if (
    !isOrdinaryRecord(
      value,
    )
    || !isDataAnnotationValueType(
      value.type,
    )
  ) {
    throw annotationError(
      "INVALID_DATA_ANNOTATION_VALUE",
      "Data annotation value is invalid.",
      "dataAnnotation.value",
    );
  }

  switch (
    value.type
  ) {
    case "string":
    case "reference":
      validateRequiredString(
        value.value,
        "dataAnnotation.value.value",
      );
      return;

    case "number":
      if (
        typeof value.value
        !== "number"
        || !Number.isFinite(
          value.value,
        )
      ) {
        throw annotationError(
          "INVALID_DATA_ANNOTATION_VALUE",
          "Numeric annotation value must be finite.",
          "dataAnnotation.value.value",
        );
      }
      return;

    case "boolean":
      if (
        typeof value.value
        !== "boolean"
      ) {
        throw annotationError(
          "INVALID_DATA_ANNOTATION_VALUE",
          "Boolean annotation value must be boolean.",
          "dataAnnotation.value.value",
        );
      }
      return;

    case "strings":
      validateStringCollection(
        value.value,
        "dataAnnotation.value.value",
      );
      return;

    case "json":
      if (
        !isJsonValue(
          value.value,
        )
      ) {
        throw annotationError(
          "INVALID_DATA_ANNOTATION_JSON",
          "JSON annotation value must be portable JSON data.",
          "dataAnnotation.value.value",
        );
      }
      return;

    case "null":
      if (
        value.value !== null
      ) {
        throw annotationError(
          "INVALID_DATA_ANNOTATION_VALUE",
          "Null annotation value must contain null.",
          "dataAnnotation.value.value",
        );
      }
      return;
  }
}


/**
 * Validate annotator.
 */
function validateAnnotator(
  value:
    unknown,
): asserts value is DataAnnotator {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw annotationError(
      "INVALID_DATA_ANNOTATOR",
      "Data annotator must be an ordinary object.",
      "dataAnnotation.annotator",
    );
  }

  validateRequiredString(
    value.id,
    "dataAnnotation.annotator.id",
  );

  if (
    !isDataAnnotatorKind(
      value.kind,
    )
  ) {
    throw annotationError(
      "INVALID_DATA_ANNOTATOR_KIND",
      "Data annotator has an unsupported kind.",
      "dataAnnotation.annotator.kind",
    );
  }

  if (
    value.providerId !== undefined
  ) {
    validateRequiredString(
      value.providerId,
      "dataAnnotation.annotator.providerId",
    );
  }

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "dataAnnotation.annotator.reference",
    );
  }
}


/**
 * Validate annotation policy.
 */
function validatePolicy(
  value:
    unknown,
): asserts value is DataAnnotationPolicy {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw annotationError(
      "INVALID_DATA_ANNOTATION_POLICY",
      "Data annotation policy must be an ordinary object.",
      "dataAnnotation.policy",
    );
  }

  validateRequiredString(
    value.id,
    "dataAnnotation.policy.id",
  );

  validateVersion(
    value.version,
    "dataAnnotation.policy.version",
  );

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "dataAnnotation.policy.reference",
    );
  }
}


/**
 * Validate attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is DataAnnotationAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw annotationError(
      "INVALID_DATA_ANNOTATION_ATTRIBUTION",
      "Data annotation attribution must be an ordinary object.",
      "dataAnnotation.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "dataAnnotation.attribution.observerContextId",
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
        `dataAnnotation.attribution.${name}`,
      );
    }
  }
}


/**
 * Validate annotation semantics.
 */
function validateAnnotationSemantics(
  annotation:
    DataAnnotation,
): void {
  if (
    annotation.kind === "custom"
    && annotation.name === undefined
  ) {
    throw annotationError(
      "CUSTOM_ANNOTATION_WITHOUT_NAME",
      "Custom annotation requires an explicit name.",
      "dataAnnotation.name",
    );
  }

  if (
    annotation.kind !== "custom"
    && annotation.name !== undefined
  ) {
    throw annotationError(
      "NAMED_NONCUSTOM_ANNOTATION",
      "Only custom annotations may declare a custom name.",
      "dataAnnotation.name",
    );
  }

  if (
    annotation.kind === "unknown"
    && annotation.unknowns.length
    === 0
  ) {
    throw annotationError(
      "UNKNOWN_ANNOTATION_KIND_WITHOUT_UNKNOWN",
      "Unknown annotation kind requires an explicit unknown.",
      "dataAnnotation.unknowns",
    );
  }

  if (
    annotation.annotator.kind
    === "unknown"
    && annotation.unknowns.length
    === 0
  ) {
    throw annotationError(
      "UNKNOWN_ANNOTATOR_WITHOUT_UNKNOWN",
      "Unknown annotator kind requires an explicit unknown.",
      "dataAnnotation.unknowns",
    );
  }

  if (
    annotation.confidence === "unknown"
    && annotation.unknowns.length
    === 0
    && annotation.conflicts.length
    === 0
  ) {
    throw annotationError(
      "UNKNOWN_CONFIDENCE_WITHOUT_UNRESOLVED_STRUCTURE",
      "Unknown annotation confidence requires an unknown or conflict.",
      "dataAnnotation.confidence",
    );
  }

  if (
    (
      annotation.kind === "assertion"
      || annotation.kind === "classification"
      || annotation.kind === "review"
    )
    && annotation.rationale === undefined
  ) {
    throw annotationError(
      "ANNOTATION_WITHOUT_RATIONALE",
      "Assertion, classification, and review annotations require a rationale.",
      "dataAnnotation.rationale",
    );
  }

  if (
    annotation.supersedes.includes(
      annotation.id,
    )
    || annotation.supersededBy
      .includes(
        annotation.id,
      )
  ) {
    throw annotationError(
      "SELF_SUPERSESSION",
      "Data annotation cannot supersede itself.",
      "dataAnnotation",
    );
  }

  assertNoOverlap(
    annotation.supersedes,
    annotation.supersededBy,
    "Data annotation cannot both supersede and be superseded by the same record.",
    "dataAnnotation",
  );

  if (
    annotation.status === "superseded"
    && annotation.supersededBy.length
    === 0
  ) {
    throw annotationError(
      "SUPERSEDED_ANNOTATION_WITHOUT_SUCCESSOR",
      "Superseded annotation must identify a successor.",
      "dataAnnotation.supersededBy",
    );
  }

  if (
    annotation.status !== "superseded"
    && annotation.supersededBy.length
    > 0
  ) {
    throw annotationError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only superseded annotation may identify a successor.",
      "dataAnnotation.status",
    );
  }
}


/**
 * Validate annotation collection.
 */
function validateAnnotationCollection(
  value:
    readonly DataAnnotation[],
): void {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw annotationError(
      "INVALID_DATA_ANNOTATIONS",
      "Annotations must be an array.",
      "annotations",
    );
  }

  const ids:
    string[] = [];

  for (
    const annotation
    of value
  ) {
    assertDataAnnotation(
      annotation,
    );

    ids.push(
      annotation.id,
    );
  }

  assertUniqueStrings(
    ids,
    "annotations",
  );
}


/**
 * Validate adapter decision.
 */
function validateDecision(
  value:
    DataAnnotationDecision,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw annotationError(
      "INVALID_DATA_ANNOTATION_DECISION",
      "Data annotation decision must be an ordinary object.",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "dataAnnotationDecision.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "dataAnnotationDecision.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "dataAnnotationDecision.conflicts",
  );

  if (
    value.status === "annotated"
  ) {
    validateAnnotationCollection(
      value.annotations,
    );

    return;
  }

  if (
    value.status === "deferred"
  ) {
    validateRequiredString(
      value.reason,
      "dataAnnotationDecision.reason",
    );

    if (
      value.unknowns.length === 0
      && value.conflicts.length === 0
    ) {
      throw annotationError(
        "DEFERRED_ANNOTATION_WITHOUT_UNRESOLVED_STRUCTURE",
        "Deferred annotation requires an unknown or conflict.",
        "dataAnnotationDecision",
      );
    }

    return;
  }

  throw annotationError(
    "INVALID_DATA_ANNOTATION_DECISION_STATUS",
    "Data annotation decision has an unsupported status.",
  );
}


/**
 * Validate request received from DataService.
 */
function validateServiceRequest<
  TValidated,
>(
  request:
    DataAnnotateRequest<
      TValidated
    >,
): void {
  if (
    !isOrdinaryRecord(
      request,
    )
  ) {
    throw annotationError(
      "INVALID_DATA_ANNOTATION_REQUEST",
      "Data annotation request must be an ordinary object.",
    );
  }

  validateRequiredString(
    request.requestId,
    "dataAnnotateRequest.requestId",
  );

  validateSource(
    request.source,
  );

  validateRequiredString(
    request.dataId,
    "dataAnnotateRequest.dataId",
  );

  if (
    !Object.prototype
      .hasOwnProperty
      .call(
        request,
        "data",
      )
  ) {
    throw annotationError(
      "MISSING_DATA_ANNOTATION_INPUT",
      "Data annotation request requires explicit validated data.",
      "dataAnnotateRequest.data",
    );
  }

  if (
    request.contextId !== undefined
  ) {
    validateRequiredString(
      request.contextId,
      "dataAnnotateRequest.contextId",
    );
  }

  if (
    request.operationId !== undefined
  ) {
    validateRequiredString(
      request.operationId,
      "dataAnnotateRequest.operationId",
    );
  }
}


/**
 * Compare source snapshots.
 */
function sameSource(
  annotation:
    DataAnnotationSource,

  request:
    DataSource,
): boolean {
  return (
    annotation.id === request.id
    && annotation.kind === request.kind
    && annotation.reference
      === request.reference
    && annotation.mediaType
      === request.mediaType
    && annotation.providerId
      === request.providerId
  );
}


/**
 * Freeze target.
 */
function freezeTarget(
  target:
    DataAnnotationTarget,
): DataAnnotationTarget {
  return Object.freeze({
    dataId:
      target.dataId,

    ...(target.path !== undefined
      ? {
          path:
            target.path,
        }
      : {}),

    ...(target.reference
      !== undefined
      ? {
          reference:
            target.reference,
        }
      : {}),
  });
}


/**
 * Freeze source.
 */
function freezeSource(
  source:
    DataSource,
): DataAnnotationSource {
  return Object.freeze({
    id:
      source.id,

    kind:
      source.kind,

    ...(source.reference
      !== undefined
      ? {
          reference:
            source.reference,
        }
      : {}),

    ...(source.mediaType
      !== undefined
      ? {
          mediaType:
            source.mediaType,
        }
      : {}),

    ...(source.providerId
      !== undefined
      ? {
          providerId:
            source.providerId,
        }
      : {}),
  });
}


/**
 * Freeze value.
 */
function freezeValue(
  value:
    DataAnnotationValue,
): DataAnnotationValue {
  switch (
    value.type
  ) {
    case "strings":
      return Object.freeze({
        type:
          "strings",

        value:
          frozenStrings(
            value.value,
          ),
      });

    case "json":
      return Object.freeze({
        type:
          "json",

        value:
          deepFreeze(
            cloneJsonValue(
              value.value,
            ),
          ),
      });

    default:
      return Object.freeze({
        ...value,
      });
  }
}


/**
 * Freeze annotator.
 */
function freezeAnnotator(
  value:
    DataAnnotator,
): DataAnnotator {
  return Object.freeze({
    id:
      value.id,

    kind:
      value.kind,

    ...(value.providerId
      !== undefined
      ? {
          providerId:
            value.providerId,
        }
      : {}),

    ...(value.reference
      !== undefined
      ? {
          reference:
            value.reference,
        }
      : {}),
  });
}


/**
 * Freeze policy.
 */
function freezePolicy(
  value:
    DataAnnotationPolicy,
): DataAnnotationPolicy {
  return Object.freeze({
    id:
      value.id,

    version:
      value.version,

    ...(value.reference
      !== undefined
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
    DataAnnotationAttribution,
): DataAnnotationAttribution {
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
 * Annotation structural failure vocabulary.
 *
 * Deferral is an ordinary annotation-stage result.
 */
export type DataAnnotationErrorCode =
  | "INVALID_DATA_ANNOTATION_INPUT"
  | "INVALID_DATA_ANNOTATION"
  | "INVALID_DATA_ANNOTATION_TYPE"
  | "INVALID_DATA_ANNOTATION_STATUS"
  | "INVALID_DATA_ANNOTATION_KIND"
  | "INVALID_DATA_ANNOTATION_TARGET"
  | "INVALID_DATA_ANNOTATION_SOURCE"
  | "INVALID_DATA_ANNOTATION_SOURCE_KIND"
  | "UNKNOWN_DATA_SOURCE_WITHOUT_REFERENCE"
  | "INVALID_DATA_ANNOTATION_VALUE"
  | "INVALID_DATA_ANNOTATION_JSON"
  | "INVALID_DATA_ANNOTATOR"
  | "INVALID_DATA_ANNOTATOR_KIND"
  | "INVALID_DATA_ANNOTATION_POLICY"
  | "INVALID_DATA_ANNOTATION_CONFIDENCE"
  | "INVALID_DATA_ANNOTATION_ATTRIBUTION"
  | "CUSTOM_ANNOTATION_WITHOUT_NAME"
  | "NAMED_NONCUSTOM_ANNOTATION"
  | "UNKNOWN_ANNOTATION_KIND_WITHOUT_UNKNOWN"
  | "UNKNOWN_ANNOTATOR_WITHOUT_UNKNOWN"
  | "UNKNOWN_CONFIDENCE_WITHOUT_UNRESOLVED_STRUCTURE"
  | "ANNOTATION_WITHOUT_RATIONALE"
  | "INVALID_DATA_ANNOTATIONS"
  | "INACTIVE_ANNOTATION_RESULT"
  | "INVALID_DATA_ANNOTATION_ADAPTER"
  | "INVALID_DATA_ANNOTATION_DECISION"
  | "INVALID_DATA_ANNOTATION_DECISION_STATUS"
  | "DEFERRED_ANNOTATION_WITHOUT_UNRESOLVED_STRUCTURE"
  | "ANNOTATION_REQUEST_MISMATCH"
  | "ANNOTATION_DATA_MISMATCH"
  | "ANNOTATION_SOURCE_MISMATCH"
  | "INVALID_DATA_ANNOTATION_REQUEST"
  | "MISSING_DATA_ANNOTATION_INPUT"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_ANNOTATION_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "INVALID_DATA_ANNOTATION_VERSION"
  | "INVALID_DATA_ANNOTATION_TIMESTAMP"
  | "INVALID_DATA_ANNOTATION_FIELD"
  | "DUPLICATE_DATA_ANNOTATION_VALUE"
  | "OVERLAPPING_DATA_ANNOTATION_VALUES";


export interface DataAnnotationErrorOptions {
  readonly code:
    DataAnnotationErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical annotation structural failure.
 */
export class DataAnnotationError
  extends Error {

  readonly code:
    DataAnnotationErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      DataAnnotationErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "DataAnnotationError";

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
 * Construct bounded annotation error.
 */
function annotationError(
  code:
    DataAnnotationErrorCode,

  message:
    string,

  path?:
    string,
): DataAnnotationError {
  return new DataAnnotationError({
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
 * Validate semantic version.
 */
function validateVersion(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  if (
    typeof value !== "string"
    || !/^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(
      value,
    )
  ) {
    throw annotationError(
      "INVALID_DATA_ANNOTATION_VERSION",
      `${path} must use semantic version structure.`,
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
    throw annotationError(
      "INVALID_DATA_ANNOTATION_FIELD",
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
    throw annotationError(
      "INVALID_DATA_ANNOTATION_FIELD",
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
    throw annotationError(
      "INVALID_DATA_ANNOTATION_TIMESTAMP",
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
      throw annotationError(
        "DUPLICATE_DATA_ANNOTATION_VALUE",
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
    throw annotationError(
      "OVERLAPPING_DATA_ANNOTATION_VALUES",
      message,
      path,
    );
  }
}


/**
 * Portable JSON guard.
 */
function isJsonValue(
  value:
    unknown,
): value is DataAnnotationJsonValue {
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
        isJsonValue(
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
      isJsonValue(
        item,
      ),
  );
}


/**
 * Clone portable JSON without adding semantic interpretation.
 */
function cloneJsonValue(
  value:
    DataAnnotationJsonValue,
): DataAnnotationJsonValue {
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
          cloneJsonValue(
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
          cloneJsonValue(
            item,
          ),
        ],
      ),
    ),
  );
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
 * Freeze ordinary annotation-owned values.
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
