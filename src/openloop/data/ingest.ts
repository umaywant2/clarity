/**
 * NIMMS / OpenLoop Data
 * Canonical data-ingestion record and provider adapter.
 *
 * Data ingestion records how externally supplied input entered the
 * OpenLoop Data lifecycle.
 *
 * It preserves:
 *
 *   - source identity and provenance;
 *   - the ingested payload;
 *   - payload representation metadata;
 *   - acquisition and ingestion timestamps;
 *   - optional integrity metadata;
 *   - evidence, assumptions, unknowns, and conflicts;
 *   - attribution and immutable lineage.
 *
 * It does NOT:
 *
 *   - validate the payload;
 *   - repair or normalize the payload;
 *   - infer semantic meaning;
 *   - establish that the source is trustworthy;
 *   - establish that the payload is true;
 *   - annotate or index the payload;
 *   - grant authority;
 *   - evaluate OpenRisk;
 *   - invoke SAI or an LLM;
 *   - persist the payload.
 *
 * Core invariants:
 *
 *   retrieved             != true
 *   source identified     != source trusted
 *   payload present       != payload valid
 *   integrity declared    != integrity verified
 *   integrity verified    != semantic truth
 *   media type declared   != media type verified
 *   ingested              != validated
 *   rejected              != provider failure
 *   deferred              != rejected
 *   superseded            != erased
 */

import type {
  DataIngestProvider,
  DataIngestRequest,
  DataIngestResult,
  DataSource,
} from "./service";

import {
  isDataSourceKind,
} from "./service";


/**
 * Structural discriminator.
 */
export const DATA_INGESTION_TYPE =
  "openloop-data-ingestion" as const;


/**
 * Stable ingestion-record identity.
 */
export type DataIngestionId =
  string;


/**
 * Stable ingested-data identity.
 */
export type IngestedDataId =
  string;


/**
 * Ingestion lifecycle.
 *
 * `active`
 *     The ingestion may participate in the current data lifecycle.
 *
 * `superseded`
 *     A later ingestion record replaced this representation.
 *
 * `retired`
 *     The record was intentionally withdrawn from current use.
 *
 * `historical`
 *     The record remains available as attributable history.
 */
export const DATA_INGESTION_STATUSES =
  Object.freeze([
    "active",
    "superseded",
    "retired",
    "historical",
  ] as const);


export type DataIngestionStatus =
  typeof DATA_INGESTION_STATUSES[number];


/**
 * Acquisition method.
 *
 * This describes how input was obtained. It does not implement transport.
 */
export const DATA_ACQUISITION_METHODS =
  Object.freeze([
    "provided",
    "read",
    "queried",
    "fetched",
    "received",
    "streamed",
    "dequeued",
    "imported",
    "replicated",
    "external",
    "unknown",
  ] as const);


export type DataAcquisitionMethod =
  typeof DATA_ACQUISITION_METHODS[number];


/**
 * Payload representation.
 *
 * Representation describes the form retained by ingestion rather than
 * the semantic type of the information.
 */
export const DATA_PAYLOAD_REPRESENTATIONS =
  Object.freeze([
    "text",
    "json",
    "binary",
    "bytes",
    "record",
    "records",
    "table",
    "document",
    "event",
    "stream-fragment",
    "opaque",
    "unknown",
  ] as const);


export type DataPayloadRepresentation =
  typeof DATA_PAYLOAD_REPRESENTATIONS[number];


/**
 * Integrity algorithms admitted by ingestion metadata.
 */
export const DATA_INGESTION_INTEGRITY_ALGORITHMS =
  Object.freeze([
    "sha256",
    "sha384",
    "sha512",
  ] as const);


export type DataIngestionIntegrityAlgorithm =
  typeof DATA_INGESTION_INTEGRITY_ALGORITHMS[number];


/**
 * Source snapshot retained by the ingestion record.
 *
 * This mirrors the service source descriptor without making ingestion
 * responsible for transport.
 */
export interface DataIngestionSource {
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
 * Payload-description metadata.
 */
export interface DataPayloadDescriptor {
  readonly representation:
    DataPayloadRepresentation;

  readonly mediaType?:
    string;

  readonly encoding?:
    string;

  readonly schemaId?:
    string;

  readonly byteLength?:
    number;

  readonly recordCount?:
    number;
}


/**
 * Input accepted for payload-description metadata.
 */
export interface CreateDataPayloadDescriptorInput {
  readonly representation:
    DataPayloadRepresentation;

  readonly mediaType?:
    string;

  readonly encoding?:
    string;

  readonly schemaId?:
    string;

  readonly byteLength?:
    number;

  readonly recordCount?:
    number;
}


/**
 * Optional integrity declaration.
 *
 * `verified` describes an observation supplied to this factory. The
 * factory validates digest structure but does not calculate the digest.
 */
export interface DataIngestionIntegrity {
  readonly algorithm:
    DataIngestionIntegrityAlgorithm;

  readonly digest:
    string;

  readonly verified:
    boolean;

  readonly verifiedAt?:
    string;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Input accepted for integrity metadata.
 */
export interface CreateDataIngestionIntegrityInput {
  readonly algorithm:
    DataIngestionIntegrityAlgorithm;

  readonly digest:
    string;

  readonly verified?:
    boolean;

  readonly verifiedAt?:
    string;

  readonly evidenceIds?:
    readonly string[];
}


/**
 * Ingestion attribution.
 */
export interface DataIngestionAttribution {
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
 * Canonical immutable ingestion record.
 *
 * TData is the payload retained by ingestion. Its semantic validation
 * belongs to validate.ts.
 */
export interface DataIngestion<
  TData = unknown,
> {
  readonly id:
    DataIngestionId;

  readonly type:
    typeof DATA_INGESTION_TYPE;

  readonly status:
    DataIngestionStatus;

  readonly requestId:
    string;

  readonly dataId:
    IngestedDataId;

  readonly source:
    DataIngestionSource;

  readonly acquisitionMethod:
    DataAcquisitionMethod;

  readonly descriptor:
    DataPayloadDescriptor;

  readonly data:
    TData;

  readonly integrity?:
    DataIngestionIntegrity;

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
    DataIngestionAttribution;

  /**
   * Time at which the source payload was obtained, when known.
   */
  readonly acquiredAt?:
    string;

  readonly ingestedAt:
    string;

  readonly supersedes:
    readonly DataIngestionId[];

  readonly supersededBy:
    readonly DataIngestionId[];
}


/**
 * Input accepted by createDataIngestion().
 */
export interface CreateDataIngestionInput<
  TData,
> {
  readonly id:
    DataIngestionId;

  readonly status?:
    DataIngestionStatus;

  readonly requestId:
    string;

  readonly dataId:
    IngestedDataId;

  readonly source:
    DataSource;

  readonly acquisitionMethod:
    DataAcquisitionMethod;

  readonly descriptor:
    CreateDataPayloadDescriptorInput;

  readonly data:
    TData;

  readonly integrity?:
    CreateDataIngestionIntegrityInput;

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
    DataIngestionAttribution;

  readonly acquiredAt?:
    string;

  readonly ingestedAt:
    string;

  readonly supersedes?:
    readonly DataIngestionId[];

  readonly supersededBy?:
    readonly DataIngestionId[];
}


/**
 * Canonical ingestion-provider decision.
 *
 * Rejection and deferral are ordinary outcomes rather than exceptions.
 */
export type DataIngestionDecision<
  TData,
> =
  | {
      readonly status:
        "ingested";

      readonly ingestion:
        DataIngestion<
          TData
        >;

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    }
  | {
      readonly status:
        "rejected"
        | "deferred";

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
 * Adapter used to convert application input into a canonical ingestion
 * decision.
 *
 * This is the transport/acquisition boundary. The canonical ingestion
 * module itself does not fetch or read external sources.
 */
export interface DataIngestionAdapter<
  TInput,
  TData,
> {
  ingest(
    request:
      DataIngestRequest<
        TInput
      >,
  ):
    | DataIngestionDecision<
        TData
      >
    | Promise<
        DataIngestionDecision<
          TData
        >
      >;
}


/**
 * Create one canonical immutable ingestion record.
 */
export function createDataIngestion<
  TData,
>(
  input:
    CreateDataIngestionInput<
      TData
    >,
): DataIngestion<
  TData
> {
  validateCreateInput(
    input,
  );

  const integrity =
    input.integrity
    === undefined
      ? undefined
      : freezeIntegrity(
          input.integrity,
        );

  const ingestion:
    DataIngestion<
      TData
    > = {
      id:
        input.id,

      type:
        DATA_INGESTION_TYPE,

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

      acquisitionMethod:
        input.acquisitionMethod,

      descriptor:
        freezeDescriptor(
          input.descriptor,
        ),

      data:
        input.data,

      ...(integrity !== undefined
        ? {
            integrity,
          }
        : {}),

      evidenceIds:
        uniqueStrings([
          ...(input.evidenceIds
            ?? []),

          ...(integrity
            ?.evidenceIds
            ?? []),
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

      ...(input.acquiredAt
        !== undefined
        ? {
            acquiredAt:
              input.acquiredAt,
          }
        : {}),

      ingestedAt:
        input.ingestedAt,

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

  assertDataIngestion(
    ingestion,
  );

  return deepFreeze(
    ingestion,
  );
}


/**
 * Validate an ingestion crossing provider, repository, transport,
 * composition, or test boundaries.
 */
export function assertDataIngestion<
  TData = unknown,
>(
  value:
    unknown,
): asserts value is DataIngestion<
  TData
> {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw ingestionError(
      "INVALID_DATA_INGESTION",
      "Data ingestion must be an ordinary object.",
    );
  }

  if (
    value.type !== DATA_INGESTION_TYPE
  ) {
    throw ingestionError(
      "INVALID_DATA_INGESTION_TYPE",
      "Data ingestion has an invalid type discriminator.",
      "dataIngestion.type",
    );
  }

  validateRequiredString(
    value.id,
    "dataIngestion.id",
  );

  if (
    !isDataIngestionStatus(
      value.status,
    )
  ) {
    throw ingestionError(
      "INVALID_DATA_INGESTION_STATUS",
      "Data ingestion has an unsupported lifecycle status.",
      "dataIngestion.status",
    );
  }

  validateRequiredString(
    value.requestId,
    "dataIngestion.requestId",
  );

  validateRequiredString(
    value.dataId,
    "dataIngestion.dataId",
  );

  validateSource(
    value.source,
  );

  if (
    !isDataAcquisitionMethod(
      value.acquisitionMethod,
    )
  ) {
    throw ingestionError(
      "INVALID_DATA_ACQUISITION_METHOD",
      "Data ingestion has an unsupported acquisition method.",
      "dataIngestion.acquisitionMethod",
    );
  }

  validateDescriptor(
    value.descriptor,
  );

  if (
    !Object.prototype
      .hasOwnProperty
      .call(
        value,
        "data",
      )
  ) {
    throw ingestionError(
      "MISSING_INGESTED_DATA",
      "Data ingestion requires an explicit payload.",
      "dataIngestion.data",
    );
  }

  if (
    value.integrity !== undefined
  ) {
    validateIntegrity(
      value.integrity,
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "dataIngestion.evidenceIds",
  );

  validateStringCollection(
    value.assumptions,
    "dataIngestion.assumptions",
  );

  validateStringCollection(
    value.unknowns,
    "dataIngestion.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "dataIngestion.conflicts",
  );

  validateStringCollection(
    value.labels,
    "dataIngestion.labels",
  );

  validateAttribution(
    value.attribution,
  );

  if (
    value.acquiredAt !== undefined
  ) {
    validateTimestamp(
      value.acquiredAt,
      "dataIngestion.acquiredAt",
    );
  }

  validateTimestamp(
    value.ingestedAt,
    "dataIngestion.ingestedAt",
  );

  validateStringCollection(
    value.supersedes,
    "dataIngestion.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "dataIngestion.supersededBy",
  );

  validateIngestionSemantics(
    value as unknown as
      DataIngestion<
        TData
      >,
  );
}


/**
 * Non-throwing ingestion guard.
 */
export function isDataIngestion(
  value:
    unknown,
): value is DataIngestion {
  try {
    assertDataIngestion(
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
export function isDataIngestionStatus(
  value:
    unknown,
): value is DataIngestionStatus {
  return includesString(
    DATA_INGESTION_STATUSES,
    value,
  );
}


export function isDataAcquisitionMethod(
  value:
    unknown,
): value is DataAcquisitionMethod {
  return includesString(
    DATA_ACQUISITION_METHODS,
    value,
  );
}


export function isDataPayloadRepresentation(
  value:
    unknown,
): value is DataPayloadRepresentation {
  return includesString(
    DATA_PAYLOAD_REPRESENTATIONS,
    value,
  );
}


export function isDataIngestionIntegrityAlgorithm(
  value:
    unknown,
): value is DataIngestionIntegrityAlgorithm {
  return includesString(
    DATA_INGESTION_INTEGRITY_ALGORITHMS,
    value,
  );
}


/**
 * Return whether an ingestion retains unresolved structure.
 */
export function hasUnresolvedDataIngestion(
  ingestion:
    DataIngestion,
): boolean {
  assertDataIngestion(
    ingestion,
  );

  return (
    ingestion.acquisitionMethod
      === "unknown"
    || ingestion.descriptor
      .representation === "unknown"
    || ingestion.unknowns.length > 0
    || ingestion.conflicts.length > 0
  );
}


/**
 * Return whether integrity was explicitly reported as verified.
 *
 * This does not recalculate the digest.
 */
export function isDataIngestionIntegrityVerified(
  ingestion:
    DataIngestion,
): boolean {
  assertDataIngestion(
    ingestion,
  );

  return ingestion.integrity
    ?.verified
    ?? false;
}


/**
 * Return whether an ingestion is currently represented as active.
 *
 * This is a lifecycle test only.
 */
export function isDataIngestionActive(
  ingestion:
    DataIngestion,
): boolean {
  assertDataIngestion(
    ingestion,
  );

  return ingestion.status
    === "active";
}


/**
 * Convert one canonical ingestion into the successful shape expected by
 * DataService.
 *
 * The service receives the payload rather than the ingestion wrapper,
 * preserving the service's current generic stage contract.
 */
export function toDataIngestResult<
  TData,
>(
  ingestion:
    DataIngestion<
      TData
    >,
): DataIngestResult<
  TData
> {
  assertDataIngestion<
    TData
  >(
    ingestion,
  );

  if (
    ingestion.status
    !== "active"
  ) {
    throw ingestionError(
      "INACTIVE_INGESTION_RESULT",
      "Only an active ingestion may become a successful service result.",
      "dataIngestion.status",
    );
  }

  return Object.freeze({
    status:
      "ingested",

    data:
      ingestion.data,

    dataId:
      ingestion.dataId,

    evidenceIds:
      ingestion.evidenceIds,

    unknowns:
      ingestion.unknowns,

    conflicts:
      ingestion.conflicts,
  });
}


/**
 * Convert any canonical decision into the shape expected by DataService.
 */
export function toDataServiceIngestResult<
  TData,
>(
  decision:
    DataIngestionDecision<
      TData
    >,
): DataIngestResult<
  TData
> {
  validateDecision(
    decision,
  );

  if (
    decision.status === "ingested"
  ) {
    return toDataIngestResult(
      decision.ingestion,
    );
  }

  return Object.freeze({
    status:
      decision.status,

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


/**
 * Create a DataService-compatible provider from a canonical ingestion
 * adapter.
 */
export function createDataIngestProvider<
  TInput,
  TData,
>(
  adapter:
    DataIngestionAdapter<
      TInput,
      TData
    >,
): DataIngestProvider<
  TInput,
  TData
> {
  if (
    !isOrdinaryRecord(
      adapter,
    )
    || typeof adapter.ingest
    !== "function"
  ) {
    throw ingestionError(
      "INVALID_DATA_INGESTION_ADAPTER",
      "Data ingestion provider requires an adapter.",
    );
  }

  return Object.freeze({
    async ingest(
      request:
        DataIngestRequest<
          TInput
        >,
    ): Promise<
      DataIngestResult<
        TData
      >
    > {
      validateServiceRequest(
        request,
      );

      const decision =
        await adapter.ingest(
          request,
        );

      return toDataServiceIngestResult(
        decision,
      );
    },
  });
}


/**
 * Validate factory input.
 */
function validateCreateInput<
  TData,
>(
  input:
    CreateDataIngestionInput<
      TData
    >,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw ingestionError(
      "INVALID_DATA_INGESTION_INPUT",
      "Data ingestion input must be an ordinary object.",
    );
  }

  const normalized:
    DataIngestion<
      TData
    > = {
      id:
        input.id,

      type:
        DATA_INGESTION_TYPE,

      status:
        input.status
        ?? "active",

      requestId:
        input.requestId,

      dataId:
        input.dataId,

      source:
        input.source,

      acquisitionMethod:
        input.acquisitionMethod,

      descriptor:
        input.descriptor,

      data:
        input.data,

      ...(input.integrity
        !== undefined
        ? {
            integrity: {
              algorithm:
                input.integrity
                  .algorithm,

              digest:
                input.integrity
                  .digest,

              verified:
                input.integrity
                  .verified
                ?? false,

              ...(input.integrity
                .verifiedAt
                !== undefined
                ? {
                    verifiedAt:
                      input.integrity
                        .verifiedAt,
                  }
                : {}),

              evidenceIds:
                input.integrity
                  .evidenceIds
                ?? [],
            },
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

      ...(input.acquiredAt
        !== undefined
        ? {
            acquiredAt:
              input.acquiredAt,
          }
        : {}),

      ingestedAt:
        input.ingestedAt,

      supersedes:
        input.supersedes
        ?? [],

      supersededBy:
        input.supersededBy
        ?? [],
    };

  assertDataIngestion<
    TData
  >(
    normalized,
  );
}


/**
 * Validate source metadata.
 */
function validateSource(
  value:
    unknown,
): asserts value is DataIngestionSource {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw ingestionError(
      "INVALID_DATA_INGESTION_SOURCE",
      "Data ingestion source must be an ordinary object.",
      "dataIngestion.source",
    );
  }

  validateRequiredString(
    value.id,
    "dataIngestion.source.id",
  );

  if (
    !isDataSourceKind(
      value.kind,
    )
  ) {
    throw ingestionError(
      "INVALID_DATA_INGESTION_SOURCE_KIND",
      "Data ingestion source has an unsupported kind.",
      "dataIngestion.source.kind",
    );
  }

  if (
    value.kind === "unknown"
    && value.reference === undefined
  ) {
    throw ingestionError(
      "UNKNOWN_DATA_SOURCE_WITHOUT_REFERENCE",
      "Unknown data source requires an explicit reference.",
      "dataIngestion.source.reference",
    );
  }

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "dataIngestion.source.reference",
    );
  }

  if (
    value.mediaType !== undefined
  ) {
    validateRequiredString(
      value.mediaType,
      "dataIngestion.source.mediaType",
    );
  }

  if (
    value.providerId !== undefined
  ) {
    validateRequiredString(
      value.providerId,
      "dataIngestion.source.providerId",
    );
  }
}


/**
 * Validate payload descriptor.
 */
function validateDescriptor(
  value:
    unknown,
): asserts value is DataPayloadDescriptor {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw ingestionError(
      "INVALID_DATA_PAYLOAD_DESCRIPTOR",
      "Data payload descriptor must be an ordinary object.",
      "dataIngestion.descriptor",
    );
  }

  if (
    !isDataPayloadRepresentation(
      value.representation,
    )
  ) {
    throw ingestionError(
      "INVALID_DATA_PAYLOAD_REPRESENTATION",
      "Data payload has an unsupported representation.",
      "dataIngestion.descriptor.representation",
    );
  }

  for (
    const [
      name,
      item,
    ]
    of [
      [
        "mediaType",
        value.mediaType,
      ],
      [
        "encoding",
        value.encoding,
      ],
      [
        "schemaId",
        value.schemaId,
      ],
    ] as const
  ) {
    if (
      item !== undefined
    ) {
      validateRequiredString(
        item,
        `dataIngestion.descriptor.${name}`,
      );
    }
  }

  if (
    value.byteLength !== undefined
  ) {
    validateNonNegativeInteger(
      value.byteLength,
      "dataIngestion.descriptor.byteLength",
    );
  }

  if (
    value.recordCount !== undefined
  ) {
    validateNonNegativeInteger(
      value.recordCount,
      "dataIngestion.descriptor.recordCount",
    );
  }
}


/**
 * Validate integrity metadata.
 */
function validateIntegrity(
  value:
    unknown,
): asserts value is DataIngestionIntegrity {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw ingestionError(
      "INVALID_DATA_INGESTION_INTEGRITY",
      "Data ingestion integrity must be an ordinary object.",
      "dataIngestion.integrity",
    );
  }

  if (
    !isDataIngestionIntegrityAlgorithm(
      value.algorithm,
    )
  ) {
    throw ingestionError(
      "INVALID_DATA_INGESTION_INTEGRITY_ALGORITHM",
      "Data ingestion integrity has an unsupported algorithm.",
      "dataIngestion.integrity.algorithm",
    );
  }

  validateRequiredString(
    value.digest,
    "dataIngestion.integrity.digest",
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
    throw ingestionError(
      "INVALID_DATA_INGESTION_DIGEST",
      "Integrity digest does not match the declared algorithm.",
      "dataIngestion.integrity.digest",
    );
  }

  if (
    typeof value.verified
    !== "boolean"
  ) {
    throw ingestionError(
      "INVALID_DATA_INGESTION_INTEGRITY",
      "Integrity verified flag must be boolean.",
      "dataIngestion.integrity.verified",
    );
  }

  if (
    value.verifiedAt !== undefined
  ) {
    validateTimestamp(
      value.verifiedAt,
      "dataIngestion.integrity.verifiedAt",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "dataIngestion.integrity.evidenceIds",
  );

  if (
    value.verified
    && (
      value.verifiedAt === undefined
      || value.evidenceIds.length
        === 0
    )
  ) {
    throw ingestionError(
      "VERIFIED_INTEGRITY_WITHOUT_EVIDENCE",
      "Verified integrity requires a time and attributable evidence.",
      "dataIngestion.integrity",
    );
  }

  if (
    !value.verified
    && value.verifiedAt !== undefined
  ) {
    throw ingestionError(
      "UNVERIFIED_INTEGRITY_WITH_VERIFICATION_TIME",
      "Unverified integrity cannot carry a verification time.",
      "dataIngestion.integrity.verifiedAt",
    );
  }
}


/**
 * Validate attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is DataIngestionAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw ingestionError(
      "INVALID_DATA_INGESTION_ATTRIBUTION",
      "Data ingestion attribution must be an ordinary object.",
      "dataIngestion.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "dataIngestion.attribution.observerContextId",
  );

  if (
    value.operationId !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "dataIngestion.attribution.operationId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "dataIngestion.attribution.contextId",
    );
  }

  if (
    value.providerId !== undefined
  ) {
    validateRequiredString(
      value.providerId,
      "dataIngestion.attribution.providerId",
    );
  }
}


/**
 * Validate cross-field ingestion semantics.
 */
function validateIngestionSemantics<
  TData,
>(
  ingestion:
    DataIngestion<
      TData
    >,
): void {
  if (
    ingestion.id === ingestion.dataId
  ) {
    throw ingestionError(
      "INGESTION_DATA_ID_COLLISION",
      "Ingestion record and ingested data require distinct identifiers.",
      "dataIngestion.dataId",
    );
  }

  if (
    ingestion.acquisitionMethod
    === "unknown"
    && ingestion.unknowns.length
    === 0
  ) {
    throw ingestionError(
      "UNKNOWN_ACQUISITION_WITHOUT_UNKNOWN",
      "Unknown acquisition method requires an explicit unknown.",
      "dataIngestion.unknowns",
    );
  }

  if (
    ingestion.descriptor
      .representation === "unknown"
    && ingestion.unknowns.length
    === 0
  ) {
    throw ingestionError(
      "UNKNOWN_REPRESENTATION_WITHOUT_UNKNOWN",
      "Unknown payload representation requires an explicit unknown.",
      "dataIngestion.unknowns",
    );
  }

  if (
    ingestion.acquiredAt !== undefined
    && Date.parse(
      ingestion.ingestedAt,
    ) < Date.parse(
      ingestion.acquiredAt,
    )
  ) {
    throw ingestionError(
      "INGESTION_BEFORE_ACQUISITION",
      "Data cannot be ingested before it was acquired.",
      "dataIngestion.ingestedAt",
    );
  }

  if (
    ingestion.integrity?.verifiedAt
    !== undefined
    && Date.parse(
      ingestion.integrity
        .verifiedAt,
    ) > Date.parse(
      ingestion.ingestedAt,
    )
  ) {
    throw ingestionError(
      "INTEGRITY_VERIFIED_AFTER_INGESTION",
      "Integrity verification recorded by ingestion cannot occur after ingestion.",
      "dataIngestion.integrity.verifiedAt",
    );
  }

  if (
    ingestion.supersedes.includes(
      ingestion.id,
    )
    || ingestion.supersededBy
      .includes(
        ingestion.id,
      )
  ) {
    throw ingestionError(
      "SELF_SUPERSESSION",
      "Data ingestion cannot supersede itself.",
      "dataIngestion",
    );
  }

  assertNoOverlap(
    ingestion.supersedes,
    ingestion.supersededBy,
    "Data ingestion cannot both supersede and be superseded by the same record.",
    "dataIngestion",
  );

  if (
    ingestion.status === "superseded"
    && ingestion.supersededBy.length
    === 0
  ) {
    throw ingestionError(
      "SUPERSEDED_INGESTION_WITHOUT_SUCCESSOR",
      "Superseded ingestion must identify a successor.",
      "dataIngestion.supersededBy",
    );
  }

  if (
    ingestion.status !== "superseded"
    && ingestion.supersededBy.length
    > 0
  ) {
    throw ingestionError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only a superseded ingestion may identify a successor.",
      "dataIngestion.status",
    );
  }
}


/**
 * Validate one canonical adapter decision.
 */
function validateDecision<
  TData,
>(
  value:
    DataIngestionDecision<
      TData
    >,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw ingestionError(
      "INVALID_DATA_INGESTION_DECISION",
      "Data ingestion decision must be an ordinary object.",
    );
  }

  if (
    value.status === "ingested"
  ) {
    assertDataIngestion<
      TData
    >(
      value.ingestion,
    );

    validateTraceCollections(
      value,
    );

    if (
      value.ingestion.requestId
        .trim().length === 0
    ) {
      throw ingestionError(
        "INVALID_DATA_INGESTION_DECISION",
        "Ingested decision requires an attributable request.",
      );
    }

    return;
  }

  if (
    value.status === "rejected"
    || value.status === "deferred"
  ) {
    validateRequiredString(
      value.reason,
      "dataIngestionDecision.reason",
    );

    validateTraceCollections(
      value,
    );

    if (
      value.status === "deferred"
      && value.unknowns.length === 0
    ) {
      throw ingestionError(
        "DEFERRED_INGESTION_WITHOUT_UNKNOWN",
        "Deferred ingestion requires an explicit unknown.",
        "dataIngestionDecision.unknowns",
      );
    }

    return;
  }

  throw ingestionError(
    "INVALID_DATA_INGESTION_DECISION_STATUS",
    "Data ingestion decision has an unsupported status.",
  );
}


/**
 * Validate the service request received by an adapter provider.
 */
function validateServiceRequest<
  TInput,
>(
  request:
    DataIngestRequest<
      TInput
    >,
): void {
  if (
    !isOrdinaryRecord(
      request,
    )
  ) {
    throw ingestionError(
      "INVALID_DATA_INGESTION_REQUEST",
      "Data ingestion request must be an ordinary object.",
    );
  }

  validateRequiredString(
    request.requestId,
    "dataIngestRequest.requestId",
  );

  validateSource(
    request.source,
  );

  if (
    !Object.prototype
      .hasOwnProperty
      .call(
        request,
        "input",
      )
  ) {
    throw ingestionError(
      "MISSING_DATA_INGESTION_INPUT",
      "Data ingestion request requires explicit input.",
      "dataIngestRequest.input",
    );
  }

  if (
    request.contextId !== undefined
  ) {
    validateRequiredString(
      request.contextId,
      "dataIngestRequest.contextId",
    );
  }

  if (
    request.operationId !== undefined
  ) {
    validateRequiredString(
      request.operationId,
      "dataIngestRequest.operationId",
    );
  }
}


/**
 * Validate shared trace collections.
 */
function validateTraceCollections(
  value:
    {
      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    },
): void {
  validateStringCollection(
    value.evidenceIds,
    "dataIngestionDecision.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "dataIngestionDecision.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "dataIngestionDecision.conflicts",
  );
}


/**
 * Freeze source metadata.
 */
function freezeSource(
  source:
    DataSource,
): DataIngestionSource {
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
 * Freeze descriptor metadata.
 */
function freezeDescriptor(
  descriptor:
    CreateDataPayloadDescriptorInput,
): DataPayloadDescriptor {
  return Object.freeze({
    representation:
      descriptor.representation,

    ...(descriptor.mediaType
      !== undefined
      ? {
          mediaType:
            descriptor.mediaType,
        }
      : {}),

    ...(descriptor.encoding
      !== undefined
      ? {
          encoding:
            descriptor.encoding,
        }
      : {}),

    ...(descriptor.schemaId
      !== undefined
      ? {
          schemaId:
            descriptor.schemaId,
        }
      : {}),

    ...(descriptor.byteLength
      !== undefined
      ? {
          byteLength:
            descriptor.byteLength,
        }
      : {}),

    ...(descriptor.recordCount
      !== undefined
      ? {
          recordCount:
            descriptor.recordCount,
        }
      : {}),
  });
}


/**
 * Freeze integrity metadata.
 */
function freezeIntegrity(
  integrity:
    CreateDataIngestionIntegrityInput,
): DataIngestionIntegrity {
  return Object.freeze({
    algorithm:
      integrity.algorithm,

    digest:
      integrity.digest
        .toLowerCase(),

    verified:
      integrity.verified
      ?? false,

    ...(integrity.verifiedAt
      !== undefined
      ? {
          verifiedAt:
            integrity.verifiedAt,
        }
      : {}),

    evidenceIds:
      frozenStrings(
        integrity.evidenceIds
        ?? [],
      ),
  });
}


/**
 * Freeze attribution.
 */
function freezeAttribution(
  attribution:
    DataIngestionAttribution,
): DataIngestionAttribution {
  return Object.freeze({
    observerContextId:
      attribution
        .observerContextId,

    ...(attribution.operationId
      !== undefined
      ? {
          operationId:
            attribution.operationId,
        }
      : {}),

    ...(attribution.contextId
      !== undefined
      ? {
          contextId:
            attribution.contextId,
        }
      : {}),

    ...(attribution.providerId
      !== undefined
      ? {
          providerId:
            attribution.providerId,
        }
      : {}),
  });
}


/**
 * Ingestion structural failure vocabulary.
 *
 * Rejection and deferral remain ordinary decisions.
 */
export type DataIngestionErrorCode =
  | "INVALID_DATA_INGESTION_INPUT"
  | "INVALID_DATA_INGESTION"
  | "INVALID_DATA_INGESTION_TYPE"
  | "INVALID_DATA_INGESTION_STATUS"
  | "INVALID_DATA_INGESTION_SOURCE"
  | "INVALID_DATA_INGESTION_SOURCE_KIND"
  | "UNKNOWN_DATA_SOURCE_WITHOUT_REFERENCE"
  | "INVALID_DATA_ACQUISITION_METHOD"
  | "INVALID_DATA_PAYLOAD_DESCRIPTOR"
  | "INVALID_DATA_PAYLOAD_REPRESENTATION"
  | "MISSING_INGESTED_DATA"
  | "INVALID_DATA_INGESTION_INTEGRITY"
  | "INVALID_DATA_INGESTION_INTEGRITY_ALGORITHM"
  | "INVALID_DATA_INGESTION_DIGEST"
  | "VERIFIED_INTEGRITY_WITHOUT_EVIDENCE"
  | "UNVERIFIED_INTEGRITY_WITH_VERIFICATION_TIME"
  | "INVALID_DATA_INGESTION_ATTRIBUTION"
  | "INGESTION_DATA_ID_COLLISION"
  | "UNKNOWN_ACQUISITION_WITHOUT_UNKNOWN"
  | "UNKNOWN_REPRESENTATION_WITHOUT_UNKNOWN"
  | "INGESTION_BEFORE_ACQUISITION"
  | "INTEGRITY_VERIFIED_AFTER_INGESTION"
  | "INACTIVE_INGESTION_RESULT"
  | "INVALID_DATA_INGESTION_ADAPTER"
  | "INVALID_DATA_INGESTION_DECISION"
  | "INVALID_DATA_INGESTION_DECISION_STATUS"
  | "DEFERRED_INGESTION_WITHOUT_UNKNOWN"
  | "INVALID_DATA_INGESTION_REQUEST"
  | "MISSING_DATA_INGESTION_INPUT"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_INGESTION_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "INVALID_DATA_INGESTION_TIMESTAMP"
  | "INVALID_DATA_INGESTION_COUNT"
  | "INVALID_DATA_INGESTION_VALUE"
  | "DUPLICATE_DATA_INGESTION_VALUE"
  | "OVERLAPPING_DATA_INGESTION_VALUES";


export interface DataIngestionErrorOptions {
  readonly code:
    DataIngestionErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical ingestion structural failure.
 */
export class DataIngestionError
  extends Error {

  readonly code:
    DataIngestionErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      DataIngestionErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "DataIngestionError";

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
 * Construct a bounded ingestion error.
 */
function ingestionError(
  code:
    DataIngestionErrorCode,

  message:
    string,

  path?:
    string,
): DataIngestionError {
  return new DataIngestionError({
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
 * Validate non-negative integer.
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
    throw ingestionError(
      "INVALID_DATA_INGESTION_COUNT",
      `${path} must be a non-negative safe integer.`,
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
    throw ingestionError(
      "INVALID_DATA_INGESTION_VALUE",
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
    throw ingestionError(
      "INVALID_DATA_INGESTION_VALUE",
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
    throw ingestionError(
      "INVALID_DATA_INGESTION_TIMESTAMP",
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
      throw ingestionError(
        "DUPLICATE_DATA_INGESTION_VALUE",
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
    throw ingestionError(
      "OVERLAPPING_DATA_INGESTION_VALUES",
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
 * Freeze ordinary ingestion-owned structure.
 *
 * Non-ordinary host objects remain untouched. This allows ingestion to
 * retain binary and platform-native payloads without pretending to copy
 * them.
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
