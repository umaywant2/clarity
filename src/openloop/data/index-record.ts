/**
 * NIMMS / OpenLoop Data
 * Canonical data index record and provider adapter.
 *
 * A DataIndexRecord describes how validated data and its optional
 * annotations may be located through an explicit index.
 *
 * It preserves:
 *
 *   - stable index-record identity;
 *   - validated source-data identity;
 *   - source provenance;
 *   - index identity and version;
 *   - indexed fields and typed values;
 *   - annotation references;
 *   - optional location metadata;
 *   - evidence, assumptions, unknowns, and conflicts;
 *   - attribution and indexing time;
 *   - immutable supersession history.
 *
 * It does NOT:
 *
 *   - ingest or validate data;
 *   - create annotations;
 *   - replace the validated source record;
 *   - copy the entire validated payload by default;
 *   - claim universal discoverability;
 *   - guarantee search ranking or retrieval;
 *   - establish semantic truth;
 *   - grant authority;
 *   - evaluate OpenRisk;
 *   - invoke SAI or an LLM;
 *   - implement an index backend;
 *   - persist itself without an explicit adapter.
 *
 * Core invariants:
 *
 *   index record        != source record
 *   indexed             != universally discoverable
 *   indexed value       != source truth
 *   annotation reference != annotation content
 *   location recorded   != location available
 *   provider success    != persistence durability
 *   retrieval key       != authority
 *   deferred            != rejected
 *   superseded          != erased
 */

import type {
  DataAnnotationId,
} from "./annotate";

import {
  assertDataAnnotation,
} from "./annotate";

import type {
  DataIndexProvider,
  DataIndexRequest,
  DataIndexResult,
  DataSource,
} from "./service";

import {
  isDataSourceKind,
} from "./service";


/**
 * Structural discriminator.
 */
export const DATA_INDEX_RECORD_TYPE =
  "openloop-data-index-record" as const;


/**
 * Stable index-record identity.
 */
export type DataIndexRecordId =
  string;


/**
 * Index-record lifecycle.
 */
export const DATA_INDEX_RECORD_STATUSES =
  Object.freeze([
    "active",
    "superseded",
    "retired",
    "historical",
  ] as const);


export type DataIndexRecordStatus =
  typeof DATA_INDEX_RECORD_STATUSES[number];


/**
 * Index kinds.
 *
 * Kind describes retrieval structure rather than a specific backend.
 */
export const DATA_INDEX_KINDS =
  Object.freeze([
    "document",
    "record",
    "field",
    "keyword",
    "full-text",
    "metadata",
    "relationship",
    "temporal",
    "spatial",
    "vector",
    "custom",
    "unknown",
  ] as const);


export type DataIndexKind =
  typeof DATA_INDEX_KINDS[number];


/**
 * Indexed-value representations.
 *
 * Values remain portable and bounded. Arbitrary host objects are not
 * admitted into canonical index metadata.
 */
export const DATA_INDEX_VALUE_TYPES =
  Object.freeze([
    "string",
    "number",
    "boolean",
    "strings",
    "numbers",
    "timestamp",
    "reference",
    "json",
    "null",
  ] as const);


export type DataIndexValueType =
  typeof DATA_INDEX_VALUE_TYPES[number];


/**
 * Index-location kinds.
 *
 * This describes where an adapter reports the record was written.
 * It does not open or query the location.
 */
export const DATA_INDEX_LOCATION_KINDS =
  Object.freeze([
    "memory",
    "database",
    "search-index",
    "vector-store",
    "object-store",
    "repository",
    "service",
    "external",
    "unknown",
  ] as const);


export type DataIndexLocationKind =
  typeof DATA_INDEX_LOCATION_KINDS[number];


/**
 * Portable JSON value admitted for index metadata.
 */
export type DataIndexJsonValue =
  | null
  | boolean
  | number
  | string
  | readonly DataIndexJsonValue[]
  | {
      readonly [
        key:
          string
      ]:
        DataIndexJsonValue;
    };


/**
 * Canonical typed index value.
 */
export type DataIndexValue =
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
        "numbers";

      readonly value:
        readonly number[];
    }
  | {
      readonly type:
        "timestamp";

      readonly value:
        string;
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
        DataIndexJsonValue;
    }
  | {
      readonly type:
        "null";

      readonly value:
        null;
    };


/**
 * One indexed field.
 *
 * `sourcePath` identifies the validated-data path from which the indexed
 * value was obtained, when applicable.
 *
 * `annotationId` identifies the annotation from which the value was
 * obtained, when applicable.
 */
export interface DataIndexField {
  readonly name:
    string;

  readonly value:
    DataIndexValue;

  readonly sourcePath?:
    string;

  readonly annotationId?:
    DataAnnotationId;

  readonly searchable:
    boolean;

  readonly filterable:
    boolean;

  readonly sortable:
    boolean;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Input accepted for one indexed field.
 */
export interface CreateDataIndexFieldInput {
  readonly name:
    string;

  readonly value:
    DataIndexValue;

  readonly sourcePath?:
    string;

  readonly annotationId?:
    DataAnnotationId;

  readonly searchable?:
    boolean;

  readonly filterable?:
    boolean;

  readonly sortable?:
    boolean;

  readonly evidenceIds?:
    readonly string[];
}


/**
 * Index identity and policy.
 *
 * This identifies the logical index configuration that produced the
 * record. It does not instantiate a storage backend.
 */
export interface DataIndexDefinition {
  readonly id:
    string;

  readonly version:
    string;

  readonly kind:
    DataIndexKind;

  /**
   * Required when kind is custom.
   */
  readonly name?:
    string;

  readonly reference?:
    string;
}


/**
 * Source snapshot retained by the index record.
 */
export interface DataIndexSource {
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
 * Optional index-location metadata.
 */
export interface DataIndexLocation {
  readonly kind:
    DataIndexLocationKind;

  readonly providerId?:
    string;

  readonly namespace?:
    string;

  readonly collection?:
    string;

  readonly reference?:
    string;
}


/**
 * Input accepted for index-location metadata.
 */
export interface CreateDataIndexLocationInput {
  readonly kind:
    DataIndexLocationKind;

  readonly providerId?:
    string;

  readonly namespace?:
    string;

  readonly collection?:
    string;

  readonly reference?:
    string;
}


/**
 * Index-record attribution.
 */
export interface DataIndexRecordAttribution {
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
 * Canonical immutable index record.
 *
 * The record references validated data and annotations. It does not
 * replace or embed the complete validated source payload.
 */
export interface DataIndexRecord {
  readonly id:
    DataIndexRecordId;

  readonly type:
    typeof DATA_INDEX_RECORD_TYPE;

  readonly status:
    DataIndexRecordStatus;

  readonly requestId:
    string;

  readonly dataId:
    string;

  readonly source:
    DataIndexSource;

  readonly index:
    DataIndexDefinition;

  /**
   * Stable key used by the target index.
   *
   * This key is a retrieval identifier, not an authorization token.
   */
  readonly key:
    string;

  readonly fields:
    readonly DataIndexField[];

  readonly annotationIds:
    readonly DataAnnotationId[];

  readonly location?:
    DataIndexLocation;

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
    DataIndexRecordAttribution;

  readonly indexedAt:
    string;

  readonly supersedes:
    readonly DataIndexRecordId[];

  readonly supersededBy:
    readonly DataIndexRecordId[];
}


/**
 * Input accepted by createDataIndexRecord().
 */
export interface CreateDataIndexRecordInput {
  readonly id:
    DataIndexRecordId;

  readonly status?:
    DataIndexRecordStatus;

  readonly requestId:
    string;

  readonly dataId:
    string;

  readonly source:
    DataSource;

  readonly index:
    DataIndexDefinition;

  readonly key:
    string;

  readonly fields:
    readonly CreateDataIndexFieldInput[];

  readonly annotationIds?:
    readonly DataAnnotationId[];

  readonly location?:
    CreateDataIndexLocationInput;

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
    DataIndexRecordAttribution;

  readonly indexedAt:
    string;

  readonly supersedes?:
    readonly DataIndexRecordId[];

  readonly supersededBy?:
    readonly DataIndexRecordId[];
}


/**
 * Canonical indexing decision.
 *
 * Deferral means the indexing stage could not safely complete. It does
 * not invalidate the validated source data or its annotations.
 */
export type DataIndexDecision =
  | {
      readonly status:
        "indexed";

      readonly records:
        readonly DataIndexRecord[];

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
 * Adapter responsible for writing canonical index records.
 *
 * The adapter may interact with persistence. This module itself contains
 * no storage implementation.
 */
export interface DataIndexAdapter<
  TValidated,
  TAnnotation,
> {
  index(
    request:
      DataIndexRequest<
        TValidated,
        TAnnotation
      >,
  ):
    | DataIndexDecision
    | Promise<
        DataIndexDecision
      >;
}


/**
 * Create one canonical immutable index record.
 */
export function createDataIndexRecord(
  input:
    CreateDataIndexRecordInput,
): DataIndexRecord {
  validateCreateInput(
    input,
  );

  const fields =
    Object.freeze(
      input.fields.map(
        field =>
          Object.freeze({
            name:
              field.name,

            value:
              freezeValue(
                field.value,
              ),

            ...(field.sourcePath
              !== undefined
              ? {
                  sourcePath:
                    field.sourcePath,
                }
              : {}),

            ...(field.annotationId
              !== undefined
              ? {
                  annotationId:
                    field.annotationId,
                }
              : {}),

            searchable:
              field.searchable
              ?? true,

            filterable:
              field.filterable
              ?? false,

            sortable:
              field.sortable
              ?? false,

            evidenceIds:
              frozenStrings(
                field.evidenceIds
                ?? [],
              ),
          }),
      ),
    );

  const record:
    DataIndexRecord = {
      id:
        input.id,

      type:
        DATA_INDEX_RECORD_TYPE,

      status:
        input.status
        ?? "active",

      requestId:
        input.requestId,

      dataId:
        input.dataId,

      source:
        freezeSource(
          input.source,
        ),

      index:
        freezeDefinition(
          input.index,
        ),

      key:
        input.key,

      fields,

      annotationIds:
        frozenStrings(
          input.annotationIds
          ?? [],
        ),

      ...(input.location
        !== undefined
        ? {
            location:
              freezeLocation(
                input.location,
              ),
          }
        : {}),

      evidenceIds:
        uniqueStrings([
          ...(input.evidenceIds
            ?? []),

          ...fields.flatMap(
            field =>
              field.evidenceIds,
          ),
        ]),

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

      indexedAt:
        input.indexedAt,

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

  assertDataIndexRecord(
    record,
  );

  return deepFreeze(
    record,
  );
}


/**
 * Validate an index record crossing adapter, repository, transport,
 * composition, or test boundaries.
 */
export function assertDataIndexRecord(
  value:
    unknown,
): asserts value is DataIndexRecord {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw indexRecordError(
      "INVALID_DATA_INDEX_RECORD",
      "Data index record must be an ordinary object.",
    );
  }

  if (
    value.type !== DATA_INDEX_RECORD_TYPE
  ) {
    throw indexRecordError(
      "INVALID_DATA_INDEX_RECORD_TYPE",
      "Data index record has an invalid type discriminator.",
      "dataIndexRecord.type",
    );
  }

  validateRequiredString(
    value.id,
    "dataIndexRecord.id",
  );

  if (
    !isDataIndexRecordStatus(
      value.status,
    )
  ) {
    throw indexRecordError(
      "INVALID_DATA_INDEX_RECORD_STATUS",
      "Data index record has an unsupported lifecycle status.",
      "dataIndexRecord.status",
    );
  }

  validateRequiredString(
    value.requestId,
    "dataIndexRecord.requestId",
  );

  validateRequiredString(
    value.dataId,
    "dataIndexRecord.dataId",
  );

  validateSource(
    value.source,
  );

  validateDefinition(
    value.index,
  );

  validateRequiredString(
    value.key,
    "dataIndexRecord.key",
  );

  validateFields(
    value.fields,
  );

  validateStringCollection(
    value.annotationIds,
    "dataIndexRecord.annotationIds",
  );

  if (
    value.location !== undefined
  ) {
    validateLocation(
      value.location,
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "dataIndexRecord.evidenceIds",
  );

  validateStringCollection(
    value.assumptions,
    "dataIndexRecord.assumptions",
  );

  validateStringCollection(
    value.unknowns,
    "dataIndexRecord.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "dataIndexRecord.conflicts",
  );

  validateStringCollection(
    value.labels,
    "dataIndexRecord.labels",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.indexedAt,
    "dataIndexRecord.indexedAt",
  );

  validateStringCollection(
    value.supersedes,
    "dataIndexRecord.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "dataIndexRecord.supersededBy",
  );

  validateIndexRecordSemantics(
    value as unknown as
      DataIndexRecord,
  );
}


/**
 * Non-throwing index-record guard.
 */
export function isDataIndexRecord(
  value:
    unknown,
): value is DataIndexRecord {
  try {
    assertDataIndexRecord(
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
export function isDataIndexRecordStatus(
  value:
    unknown,
): value is DataIndexRecordStatus {
  return includesString(
    DATA_INDEX_RECORD_STATUSES,
    value,
  );
}


export function isDataIndexKind(
  value:
    unknown,
): value is DataIndexKind {
  return includesString(
    DATA_INDEX_KINDS,
    value,
  );
}


export function isDataIndexValueType(
  value:
    unknown,
): value is DataIndexValueType {
  return includesString(
    DATA_INDEX_VALUE_TYPES,
    value,
  );
}


export function isDataIndexLocationKind(
  value:
    unknown,
): value is DataIndexLocationKind {
  return includesString(
    DATA_INDEX_LOCATION_KINDS,
    value,
  );
}


/**
 * Return whether unresolved index structure remains.
 */
export function hasUnresolvedDataIndexRecord(
  record:
    DataIndexRecord,
): boolean {
  assertDataIndexRecord(
    record,
  );

  return (
    record.index.kind === "unknown"
    || record.location?.kind
      === "unknown"
    || record.unknowns.length > 0
    || record.conflicts.length > 0
  );
}


/**
 * Return an indexed field by canonical field name.
 */
export function getDataIndexField(
  record:
    DataIndexRecord,

  name:
    string,
): DataIndexField
  | undefined {
  assertDataIndexRecord(
    record,
  );

  validateRequiredString(
    name,
    "name",
  );

  return record.fields.find(
    field =>
      field.name === name,
  );
}


/**
 * Return all fields derived from one annotation.
 */
export function getDataIndexFieldsForAnnotation(
  record:
    DataIndexRecord,

  annotationId:
    DataAnnotationId,
): readonly DataIndexField[] {
  assertDataIndexRecord(
    record,
  );

  validateRequiredString(
    annotationId,
    "annotationId",
  );

  return Object.freeze(
    record.fields.filter(
      field =>
        field.annotationId
        === annotationId,
    ),
  );
}


/**
 * Return whether one index record targets the supplied source-data ID.
 */
export function matchesDataIndexRecord(
  record:
    DataIndexRecord,

  dataId:
    string,
): boolean {
  assertDataIndexRecord(
    record,
  );

  validateRequiredString(
    dataId,
    "dataId",
  );

  return record.dataId === dataId;
}


/**
 * Convert canonical active records into the result expected by
 * DataService.
 */
export function toDataIndexResult(
  records:
    readonly DataIndexRecord[],
): Extract<
  DataIndexResult<DataIndexRecord>,
  { readonly status: "indexed" }
> {
  validateRecordCollection(
    records,
  );

  if (
    records.some(
      record =>
        record.status !== "active",
    )
  ) {
    throw indexRecordError(
      "INACTIVE_INDEX_RECORD_RESULT",
      "Only active index records may become a successful service-stage result.",
      "records",
    );
  }

  return Object.freeze({
    status:
      "indexed",

    records:
      Object.freeze([
        ...records,
      ]),

    recordIds:
      Object.freeze(
        records.map(
          record =>
            record.id,
        ),
      ),

    evidenceIds:
      uniqueStrings(
        records.flatMap(
          record =>
            record.evidenceIds,
        ),
      ),

    unknowns:
      uniqueStrings(
        records.flatMap(
          record =>
            record.unknowns,
        ),
      ),

    conflicts:
      uniqueStrings(
        records.flatMap(
          record =>
            record.conflicts,
        ),
      ),
  });
}


/**
 * Convert one canonical indexing decision into the DataService shape.
 */
export function toDataServiceIndexResult(
  decision:
    DataIndexDecision,
): DataIndexResult<
  DataIndexRecord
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

  const result =
    toDataIndexResult(
      decision.records,
    );

  return Object.freeze({
    status:
      "indexed",

    records:
      result.records,

    recordIds:
      result.recordIds,

    evidenceIds:
      uniqueStrings([
        ...result.evidenceIds,
        ...decision.evidenceIds,
      ]),

    unknowns:
      uniqueStrings([
        ...result.unknowns,
        ...decision.unknowns,
      ]),

    conflicts:
      uniqueStrings([
        ...result.conflicts,
        ...decision.conflicts,
      ]),
  });
}


/**
 * Create a DataService-compatible indexing provider from a canonical
 * adapter.
 *
 * The provider verifies request, data, source, and annotation lineage
 * before returning index records to DataService.
 */
export function createDataIndexProvider<
  TValidated,
  TAnnotation,
>(
  adapter:
    DataIndexAdapter<
      TValidated,
      TAnnotation
    >,
): DataIndexProvider<
  TValidated,
  TAnnotation,
  DataIndexRecord
> {
  if (
    !isOrdinaryRecord(
      adapter,
    )
    || typeof adapter.index
    !== "function"
  ) {
    throw indexRecordError(
      "INVALID_DATA_INDEX_ADAPTER",
      "Data index provider requires an adapter.",
    );
  }

  return Object.freeze({
    async index(
      request:
        DataIndexRequest<
          TValidated,
          TAnnotation
        >,
    ): Promise<
      DataIndexResult<
        DataIndexRecord
      >
    > {
      validateServiceRequest(
        request,
      );

      const decision =
        await adapter.index(
          request,
        );

      validateDecision(
        decision,
      );

      if (
        decision.status === "indexed"
      ) {
        const annotationIds =
          getCanonicalAnnotationIds(
            request.annotations,
          );

        for (
          const record
          of decision.records
        ) {
          if (
            record.requestId
            !== request.requestId
          ) {
            throw indexRecordError(
              "INDEX_RECORD_REQUEST_MISMATCH",
              "Index record belongs to a different service request.",
              "dataIndexRecord.requestId",
            );
          }

          if (
            record.dataId
            !== request.dataId
          ) {
            throw indexRecordError(
              "INDEX_RECORD_DATA_MISMATCH",
              "Index record targets different validated data.",
              "dataIndexRecord.dataId",
            );
          }

          if (
            !sameSource(
              record.source,
              request.source,
            )
          ) {
            throw indexRecordError(
              "INDEX_RECORD_SOURCE_MISMATCH",
              "Index record source does not match the service request source.",
              "dataIndexRecord.source",
            );
          }

          const missingAnnotations =
            record.annotationIds
              .filter(
                annotationId =>
                  !annotationIds.has(
                    annotationId,
                  ),
              );

          if (
            missingAnnotations.length > 0
          ) {
            throw indexRecordError(
              "INDEX_RECORD_ANNOTATION_MISMATCH",
              "Index record references annotations absent from the request.",
              "dataIndexRecord.annotationIds",
            );
          }
        }
      }

      return toDataServiceIndexResult(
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
    CreateDataIndexRecordInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw indexRecordError(
      "INVALID_DATA_INDEX_RECORD_INPUT",
      "Data index-record input must be an ordinary object.",
    );
  }

  const normalized:
    DataIndexRecord = {
      id:
        input.id,

      type:
        DATA_INDEX_RECORD_TYPE,

      status:
        input.status
        ?? "active",

      requestId:
        input.requestId,

      dataId:
        input.dataId,

      source:
        input.source,

      index:
        input.index,

      key:
        input.key,

      fields:
        input.fields.map(
          field => ({
            name:
              field.name,

            value:
              field.value,

            ...(field.sourcePath
              !== undefined
              ? {
                  sourcePath:
                    field.sourcePath,
                }
              : {}),

            ...(field.annotationId
              !== undefined
              ? {
                  annotationId:
                    field.annotationId,
                }
              : {}),

            searchable:
              field.searchable
              ?? true,

            filterable:
              field.filterable
              ?? false,

            sortable:
              field.sortable
              ?? false,

            evidenceIds:
              field.evidenceIds
              ?? [],
          }),
        ),

      annotationIds:
        input.annotationIds
        ?? [],

      ...(input.location
        !== undefined
        ? {
            location:
              input.location,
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

      indexedAt:
        input.indexedAt,

      supersedes:
        input.supersedes
        ?? [],

      supersededBy:
        input.supersededBy
        ?? [],
    };

  assertDataIndexRecord(
    normalized,
  );
}


/**
 * Validate source snapshot.
 */
function validateSource(
  value:
    unknown,
): asserts value is DataIndexSource {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw indexRecordError(
      "INVALID_DATA_INDEX_SOURCE",
      "Data index source must be an ordinary object.",
      "dataIndexRecord.source",
    );
  }

  validateRequiredString(
    value.id,
    "dataIndexRecord.source.id",
  );

  if (
    !isDataSourceKind(
      value.kind,
    )
  ) {
    throw indexRecordError(
      "INVALID_DATA_INDEX_SOURCE_KIND",
      "Data index source has an unsupported kind.",
      "dataIndexRecord.source.kind",
    );
  }

  if (
    value.kind === "unknown"
    && value.reference === undefined
  ) {
    throw indexRecordError(
      "UNKNOWN_DATA_SOURCE_WITHOUT_REFERENCE",
      "Unknown index source requires an explicit reference.",
      "dataIndexRecord.source.reference",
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
        `dataIndexRecord.source.${name}`,
      );
    }
  }
}


/**
 * Validate index definition.
 */
function validateDefinition(
  value:
    unknown,
): asserts value is DataIndexDefinition {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw indexRecordError(
      "INVALID_DATA_INDEX_DEFINITION",
      "Data index definition must be an ordinary object.",
      "dataIndexRecord.index",
    );
  }

  validateRequiredString(
    value.id,
    "dataIndexRecord.index.id",
  );

  validateVersion(
    value.version,
    "dataIndexRecord.index.version",
  );

  if (
    !isDataIndexKind(
      value.kind,
    )
  ) {
    throw indexRecordError(
      "INVALID_DATA_INDEX_KIND",
      "Data index definition has an unsupported kind.",
      "dataIndexRecord.index.kind",
    );
  }

  if (
    value.name !== undefined
  ) {
    validateRequiredString(
      value.name,
      "dataIndexRecord.index.name",
    );
  }

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "dataIndexRecord.index.reference",
    );
  }
}


/**
 * Validate index fields.
 */
function validateFields(
  value:
    unknown,
): asserts value is readonly DataIndexField[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw indexRecordError(
      "EMPTY_DATA_INDEX_FIELDS",
      "Data index record requires at least one indexed field.",
      "dataIndexRecord.fields",
    );
  }

  const names:
    string[] = [];

  for (
    const field
    of value
  ) {
    if (
      !isOrdinaryRecord(
        field,
      )
    ) {
      throw indexRecordError(
        "INVALID_DATA_INDEX_FIELD",
        "Data index field must be an ordinary object.",
        "dataIndexRecord.fields",
      );
    }

    validateStructuralName(
      field.name,
      "dataIndexRecord.fields.name",
    );

    validateValue(
      field.value,
    );

    if (
      field.sourcePath !== undefined
    ) {
      validateRequiredString(
        field.sourcePath,
        "dataIndexRecord.fields.sourcePath",
      );
    }

    if (
      field.annotationId !== undefined
    ) {
      validateRequiredString(
        field.annotationId,
        "dataIndexRecord.fields.annotationId",
      );
    }

    for (
      const [
        name,
        flag,
      ]
      of [
        [
          "searchable",
          field.searchable,
        ],
        [
          "filterable",
          field.filterable,
        ],
        [
          "sortable",
          field.sortable,
        ],
      ] as const
    ) {
      if (
        typeof flag !== "boolean"
      ) {
        throw indexRecordError(
          "INVALID_DATA_INDEX_FIELD_FLAG",
          `${name} must be boolean.`,
          `dataIndexRecord.fields.${name}`,
        );
      }
    }

    validateStringCollection(
      field.evidenceIds,
      "dataIndexRecord.fields.evidenceIds",
    );

    names.push(
      field.name as string,
    );
  }

  assertUniqueStrings(
    names,
    "dataIndexRecord.fields",
  );
}


/**
 * Validate typed index value.
 */
function validateValue(
  value:
    unknown,
): asserts value is DataIndexValue {
  if (
    !isOrdinaryRecord(
      value,
    )
    || !isDataIndexValueType(
      value.type,
    )
  ) {
    throw indexRecordError(
      "INVALID_DATA_INDEX_VALUE",
      "Data index value is invalid.",
      "dataIndexRecord.fields.value",
    );
  }

  switch (
    value.type
  ) {
    case "string":
    case "reference":
      validateRequiredString(
        value.value,
        "dataIndexRecord.fields.value.value",
      );
      return;

    case "number":
      if (
        typeof value.value !== "number"
        || !Number.isFinite(
          value.value,
        )
      ) {
        throw indexRecordError(
          "INVALID_DATA_INDEX_VALUE",
          "Numeric index value must be finite.",
          "dataIndexRecord.fields.value.value",
        );
      }
      return;

    case "boolean":
      if (
        typeof value.value !== "boolean"
      ) {
        throw indexRecordError(
          "INVALID_DATA_INDEX_VALUE",
          "Boolean index value must be boolean.",
          "dataIndexRecord.fields.value.value",
        );
      }
      return;

    case "strings":
      validateStringCollection(
        value.value,
        "dataIndexRecord.fields.value.value",
      );
      return;

    case "numbers":
      if (
        !Array.isArray(
          value.value,
        )
        || value.value.some(
          item =>
            typeof item !== "number"
            || !Number.isFinite(
              item,
            ),
        )
      ) {
        throw indexRecordError(
          "INVALID_DATA_INDEX_VALUE",
          "Numeric index collection must contain finite numbers.",
          "dataIndexRecord.fields.value.value",
        );
      }
      return;

    case "timestamp":
      validateTimestamp(
        value.value,
        "dataIndexRecord.fields.value.value",
      );
      return;

    case "json":
      if (
        !isJsonValue(
          value.value,
        )
      ) {
        throw indexRecordError(
          "INVALID_DATA_INDEX_JSON",
          "JSON index value must be portable JSON data.",
          "dataIndexRecord.fields.value.value",
        );
      }
      return;

    case "null":
      if (
        value.value !== null
      ) {
        throw indexRecordError(
          "INVALID_DATA_INDEX_VALUE",
          "Null index value must contain null.",
          "dataIndexRecord.fields.value.value",
        );
      }
      return;
  }
}


/**
 * Validate location metadata.
 */
function validateLocation(
  value:
    unknown,
): asserts value is DataIndexLocation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw indexRecordError(
      "INVALID_DATA_INDEX_LOCATION",
      "Data index location must be an ordinary object.",
      "dataIndexRecord.location",
    );
  }

  if (
    !isDataIndexLocationKind(
      value.kind,
    )
  ) {
    throw indexRecordError(
      "INVALID_DATA_INDEX_LOCATION_KIND",
      "Data index location has an unsupported kind.",
      "dataIndexRecord.location.kind",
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
        "namespace",
        value.namespace,
      ],
      [
        "collection",
        value.collection,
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
        `dataIndexRecord.location.${name}`,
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
): asserts value is DataIndexRecordAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw indexRecordError(
      "INVALID_DATA_INDEX_ATTRIBUTION",
      "Data index attribution must be an ordinary object.",
      "dataIndexRecord.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "dataIndexRecord.attribution.observerContextId",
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
        `dataIndexRecord.attribution.${name}`,
      );
    }
  }
}


/**
 * Validate cross-field semantics.
 */
function validateIndexRecordSemantics(
  record:
    DataIndexRecord,
): void {
  if (
    record.id === record.dataId
  ) {
    throw indexRecordError(
      "INDEX_RECORD_DATA_ID_COLLISION",
      "Index record and validated data require distinct identifiers.",
      "dataIndexRecord.dataId",
    );
  }

  if (
    record.index.kind === "custom"
    && record.index.name === undefined
  ) {
    throw indexRecordError(
      "CUSTOM_INDEX_WITHOUT_NAME",
      "Custom index kind requires an explicit name.",
      "dataIndexRecord.index.name",
    );
  }

  if (
    record.index.kind !== "custom"
    && record.index.name !== undefined
  ) {
    throw indexRecordError(
      "NAMED_NONCUSTOM_INDEX",
      "Only a custom index kind may declare a custom name.",
      "dataIndexRecord.index.name",
    );
  }

  if (
    record.index.kind === "unknown"
    && record.unknowns.length === 0
  ) {
    throw indexRecordError(
      "UNKNOWN_INDEX_KIND_WITHOUT_UNKNOWN",
      "Unknown index kind requires an explicit unknown.",
      "dataIndexRecord.unknowns",
    );
  }

  if (
    record.location?.kind === "unknown"
    && record.unknowns.length === 0
  ) {
    throw indexRecordError(
      "UNKNOWN_INDEX_LOCATION_WITHOUT_UNKNOWN",
      "Unknown index location requires an explicit unknown.",
      "dataIndexRecord.unknowns",
    );
  }

  const annotationIds =
    new Set(
      record.annotationIds,
    );

  const undeclaredAnnotationIds =
    record.fields
      .flatMap(
        field =>
          field.annotationId
          !== undefined
            ? [
                field.annotationId,
              ]
            : [],
      )
      .filter(
        annotationId =>
          !annotationIds.has(
            annotationId,
          ),
      );

  if (
    undeclaredAnnotationIds.length > 0
  ) {
    throw indexRecordError(
      "FIELD_REFERENCES_UNDECLARED_ANNOTATION",
      "Index field references an annotation absent from annotationIds.",
      "dataIndexRecord.fields.annotationId",
    );
  }

  if (
    record.fields.some(
      field =>
        !field.searchable
        && !field.filterable
        && !field.sortable,
    )
  ) {
    throw indexRecordError(
      "INERT_DATA_INDEX_FIELD",
      "Every index field must be searchable, filterable, or sortable.",
      "dataIndexRecord.fields",
    );
  }

  if (
    record.supersedes.includes(
      record.id,
    )
    || record.supersededBy
      .includes(
        record.id,
      )
  ) {
    throw indexRecordError(
      "SELF_SUPERSESSION",
      "Data index record cannot supersede itself.",
      "dataIndexRecord",
    );
  }

  assertNoOverlap(
    record.supersedes,
    record.supersededBy,
    "Data index record cannot both supersede and be superseded by the same record.",
    "dataIndexRecord",
  );

  if (
    record.status === "superseded"
    && record.supersededBy.length === 0
  ) {
    throw indexRecordError(
      "SUPERSEDED_INDEX_RECORD_WITHOUT_SUCCESSOR",
      "Superseded index record must identify a successor.",
      "dataIndexRecord.supersededBy",
    );
  }

  if (
    record.status !== "superseded"
    && record.supersededBy.length > 0
  ) {
    throw indexRecordError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only a superseded index record may identify a successor.",
      "dataIndexRecord.status",
    );
  }
}


/**
 * Validate record collection.
 */
function validateRecordCollection(
  value:
    readonly DataIndexRecord[],
): void {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw indexRecordError(
      "INVALID_DATA_INDEX_RECORDS",
      "Index records must be an array.",
      "records",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const record
    of value
  ) {
    assertDataIndexRecord(
      record,
    );

    identifiers.push(
      record.id,
    );
  }

  assertUniqueStrings(
    identifiers,
    "records",
  );
}


/**
 * Validate canonical adapter decision.
 */
function validateDecision(
  value:
    DataIndexDecision,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw indexRecordError(
      "INVALID_DATA_INDEX_DECISION",
      "Data index decision must be an ordinary object.",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "dataIndexDecision.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "dataIndexDecision.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "dataIndexDecision.conflicts",
  );

  if (
    value.status === "indexed"
  ) {
    validateRecordCollection(
      value.records,
    );

    return;
  }

  if (
    value.status === "deferred"
  ) {
    validateRequiredString(
      value.reason,
      "dataIndexDecision.reason",
    );

    if (
      value.unknowns.length === 0
      && value.conflicts.length === 0
    ) {
      throw indexRecordError(
        "DEFERRED_INDEXING_WITHOUT_UNRESOLVED_STRUCTURE",
        "Deferred indexing requires an unknown or conflict.",
        "dataIndexDecision",
      );
    }

    return;
  }

  throw indexRecordError(
    "INVALID_DATA_INDEX_DECISION_STATUS",
    "Data index decision has an unsupported status.",
  );
}


/**
 * Validate request received from DataService.
 */
function validateServiceRequest<
  TValidated,
  TAnnotation,
>(
  request:
    DataIndexRequest<
      TValidated,
      TAnnotation
    >,
): void {
  if (
    !isOrdinaryRecord(
      request,
    )
  ) {
    throw indexRecordError(
      "INVALID_DATA_INDEX_REQUEST",
      "Data index request must be an ordinary object.",
    );
  }

  validateRequiredString(
    request.requestId,
    "dataIndexRequest.requestId",
  );

  validateSource(
    request.source,
  );

  validateRequiredString(
    request.dataId,
    "dataIndexRequest.dataId",
  );

  if (
    !Object.prototype
      .hasOwnProperty
      .call(
        request,
        "data",
      )
  ) {
    throw indexRecordError(
      "MISSING_DATA_INDEX_INPUT",
      "Data index request requires explicit validated data.",
      "dataIndexRequest.data",
    );
  }

  if (
    !Array.isArray(
      request.annotations,
    )
  ) {
    throw indexRecordError(
      "INVALID_DATA_INDEX_ANNOTATIONS",
      "Data index request annotations must be an array.",
      "dataIndexRequest.annotations",
    );
  }

  if (
    request.contextId !== undefined
  ) {
    validateRequiredString(
      request.contextId,
      "dataIndexRequest.contextId",
    );
  }

  if (
    request.operationId !== undefined
  ) {
    validateRequiredString(
      request.operationId,
      "dataIndexRequest.operationId",
    );
  }
}


/**
 * Return IDs from canonical annotations supplied to the service.
 *
 * Noncanonical generic annotations remain usable by generic adapters but
 * cannot satisfy canonical annotation references.
 */
function getCanonicalAnnotationIds(
  annotations:
    readonly unknown[],
): ReadonlySet<
  DataAnnotationId
> {
  const identifiers =
    new Set<
      DataAnnotationId
    >();

  for (
    const annotation
    of annotations
  ) {
    try {
      assertDataAnnotation(
        annotation,
      );

      identifiers.add(
        annotation.id,
      );
    } catch {
      /*
       * Generic annotation values are permitted by DataService.
       * They simply do not establish canonical annotation lineage.
       */
    }
  }

  return identifiers;
}


/**
 * Compare source snapshots.
 */
function sameSource(
  record:
    DataIndexSource,

  request:
    DataSource,
): boolean {
  return (
    record.id === request.id
    && record.kind === request.kind
    && record.reference
      === request.reference
    && record.mediaType
      === request.mediaType
    && record.providerId
      === request.providerId
  );
}


/**
 * Freeze source.
 */
function freezeSource(
  source:
    DataSource,
): DataIndexSource {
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
 * Freeze index definition.
 */
function freezeDefinition(
  value:
    DataIndexDefinition,
): DataIndexDefinition {
  return Object.freeze({
    id:
      value.id,

    version:
      value.version,

    kind:
      value.kind,

    ...(value.name !== undefined
      ? {
          name:
            value.name,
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
 * Freeze location.
 */
function freezeLocation(
  value:
    CreateDataIndexLocationInput,
): DataIndexLocation {
  return Object.freeze({
    kind:
      value.kind,

    ...(value.providerId
      !== undefined
      ? {
          providerId:
            value.providerId,
        }
      : {}),

    ...(value.namespace
      !== undefined
      ? {
          namespace:
            value.namespace,
        }
      : {}),

    ...(value.collection
      !== undefined
      ? {
          collection:
            value.collection,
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
 * Freeze one typed value.
 */
function freezeValue(
  value:
    DataIndexValue,
): DataIndexValue {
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

    case "numbers":
      return Object.freeze({
        type:
          "numbers",

        value:
          Object.freeze([
            ...value.value,
          ]),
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
 * Freeze attribution.
 */
function freezeAttribution(
  value:
    DataIndexRecordAttribution,
): DataIndexRecordAttribution {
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
 * Index-record structural failure vocabulary.
 *
 * Deferral remains an ordinary indexing-stage outcome.
 */
export type DataIndexRecordErrorCode =
  | "INVALID_DATA_INDEX_RECORD_INPUT"
  | "INVALID_DATA_INDEX_RECORD"
  | "INVALID_DATA_INDEX_RECORD_TYPE"
  | "INVALID_DATA_INDEX_RECORD_STATUS"
  | "INVALID_DATA_INDEX_SOURCE"
  | "INVALID_DATA_INDEX_SOURCE_KIND"
  | "UNKNOWN_DATA_SOURCE_WITHOUT_REFERENCE"
  | "INVALID_DATA_INDEX_DEFINITION"
  | "INVALID_DATA_INDEX_KIND"
  | "EMPTY_DATA_INDEX_FIELDS"
  | "INVALID_DATA_INDEX_FIELD"
  | "INVALID_DATA_INDEX_FIELD_FLAG"
  | "INVALID_DATA_INDEX_VALUE"
  | "INVALID_DATA_INDEX_JSON"
  | "INVALID_DATA_INDEX_LOCATION"
  | "INVALID_DATA_INDEX_LOCATION_KIND"
  | "INVALID_DATA_INDEX_ATTRIBUTION"
  | "INDEX_RECORD_DATA_ID_COLLISION"
  | "CUSTOM_INDEX_WITHOUT_NAME"
  | "NAMED_NONCUSTOM_INDEX"
  | "UNKNOWN_INDEX_KIND_WITHOUT_UNKNOWN"
  | "UNKNOWN_INDEX_LOCATION_WITHOUT_UNKNOWN"
  | "FIELD_REFERENCES_UNDECLARED_ANNOTATION"
  | "INERT_DATA_INDEX_FIELD"
  | "INVALID_DATA_INDEX_RECORDS"
  | "INACTIVE_INDEX_RECORD_RESULT"
  | "INVALID_DATA_INDEX_ADAPTER"
  | "INVALID_DATA_INDEX_DECISION"
  | "INVALID_DATA_INDEX_DECISION_STATUS"
  | "DEFERRED_INDEXING_WITHOUT_UNRESOLVED_STRUCTURE"
  | "INDEX_RECORD_REQUEST_MISMATCH"
  | "INDEX_RECORD_DATA_MISMATCH"
  | "INDEX_RECORD_SOURCE_MISMATCH"
  | "INDEX_RECORD_ANNOTATION_MISMATCH"
  | "INVALID_DATA_INDEX_REQUEST"
  | "MISSING_DATA_INDEX_INPUT"
  | "INVALID_DATA_INDEX_ANNOTATIONS"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_INDEX_RECORD_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "INVALID_DATA_INDEX_VERSION"
  | "INVALID_DATA_INDEX_TIMESTAMP"
  | "INVALID_DATA_INDEX_FIELD_VALUE"
  | "DUPLICATE_DATA_INDEX_VALUE"
  | "OVERLAPPING_DATA_INDEX_VALUES";


export interface DataIndexRecordErrorOptions {
  readonly code:
    DataIndexRecordErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical index-record structural failure.
 */
export class DataIndexRecordError
  extends Error {

  readonly code:
    DataIndexRecordErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      DataIndexRecordErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "DataIndexRecordError";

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
 * Construct bounded index-record error.
 */
function indexRecordError(
  code:
    DataIndexRecordErrorCode,

  message:
    string,

  path?:
    string,
): DataIndexRecordError {
  return new DataIndexRecordError({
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
 * Validate structural field name.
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
    throw indexRecordError(
      "INVALID_DATA_INDEX_FIELD_VALUE",
      `${path} contains unsupported characters.`,
      path,
    );
  }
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
    throw indexRecordError(
      "INVALID_DATA_INDEX_VERSION",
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
    throw indexRecordError(
      "INVALID_DATA_INDEX_FIELD_VALUE",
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
    throw indexRecordError(
      "INVALID_DATA_INDEX_FIELD_VALUE",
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
    throw indexRecordError(
      "INVALID_DATA_INDEX_TIMESTAMP",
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
      throw indexRecordError(
        "DUPLICATE_DATA_INDEX_VALUE",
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
    throw indexRecordError(
      "OVERLAPPING_DATA_INDEX_VALUES",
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
): value is DataIndexJsonValue {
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
 * Clone portable JSON without adding interpretation.
 */
function cloneJsonValue(
  value:
    DataIndexJsonValue,
): DataIndexJsonValue {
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
 * Freeze ordinary index-record-owned values.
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
