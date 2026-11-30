/**
 * NIMMS / OpenLoop Data
 * Public Data subsystem boundary.
 *
 * The Data subsystem provides the canonical external-data lifecycle
 * surrounding OpenLoop / SAI:
 *
 *   source
 *      ↓
 *   ingestion
 *      ↓
 *   validation
 *      ↓
 *   optional annotation
 *      ↓
 *   optional indexing
 *      ↓
 *   accepted / rejected / deferred
 *
 * This module is intentionally a barrel only.
 *
 * It:
 *
 *   - exposes the canonical Data service;
 *   - exposes ingestion records and provider adapters;
 *   - exposes validation records and provider adapters;
 *   - exposes annotation records and provider adapters;
 *   - exposes index records and provider adapters.
 *
 * It does NOT:
 *
 *   - introduce another data model;
 *   - duplicate stage logic;
 *   - orchestrate providers independently of service.ts;
 *   - retrieve or persist data by itself;
 *   - perform SAI reasoning;
 *   - establish semantic truth;
 *   - grant authority;
 *   - evaluate OpenRisk;
 *   - invoke an LLM.
 *
 * Core boundary:
 *
 *   index.ts
 *       = public Data API
 *
 *   service.ts
 *       = lifecycle composition
 *
 *   ingest.ts
 *       = acquisition provenance
 *
 *   validate.ts
 *       = explicit policy evaluation
 *
 *   annotate.ts
 *       = attributable metadata
 *
 *   index-record.ts
 *       = discoverability metadata
 */


/**
 * Canonical data-service composition boundary.
 */
export {
  DATA_SERVICE_OUTCOMES,
  DATA_SERVICE_RESULT_TYPE,
  DATA_SOURCE_KINDS,
  DataServiceError,
  createDataService,
  isDataAccepted,
  isDataDeferred,
  isDataRejected,
  isDataServiceOutcome,
  isDataSourceKind,
} from "./service";

export type {
  CreateDataServiceOptions,
  DataAnnotateRequest,
  DataAnnotationProvider,
  DataAnnotationResult,
  DataIndexProvider,
  DataIndexRequest,
  DataIndexResult,
  DataIngestProvider,
  DataIngestRequest,
  DataIngestResult,
  DataService,
  DataServiceAcceptedResult,
  DataServiceErrorCode,
  DataServiceErrorOptions,
  DataServiceOutcome,
  DataServiceRequest,
  DataServiceResult,
  DataServiceRuntime,
  DataServiceStoppedResult,
  DataSource,
  DataSourceKind,
  DataValidateRequest,
  DataValidationIssue,
  DataValidationProvider,
  DataValidationResult,
} from "./service";


/**
 * Canonical ingestion boundary.
 */
export {
  DATA_ACQUISITION_METHODS,
  DATA_INGESTION_INTEGRITY_ALGORITHMS,
  DATA_INGESTION_STATUSES,
  DATA_INGESTION_TYPE,
  DATA_PAYLOAD_REPRESENTATIONS,
  DataIngestionError,
  assertDataIngestion,
  createDataIngestProvider,
  createDataIngestion,
  hasUnresolvedDataIngestion,
  isDataAcquisitionMethod,
  isDataIngestion,
  isDataIngestionActive,
  isDataIngestionIntegrityAlgorithm,
  isDataIngestionIntegrityVerified,
  isDataIngestionStatus,
  isDataPayloadRepresentation,
  toDataIngestResult,
  toDataServiceIngestResult,
} from "./ingest";

export type {
  CreateDataIngestionInput,
  CreateDataIngestionIntegrityInput,
  CreateDataPayloadDescriptorInput,
  DataAcquisitionMethod,
  DataIngestion,
  DataIngestionAdapter,
  DataIngestionAttribution,
  DataIngestionDecision,
  DataIngestionErrorCode,
  DataIngestionErrorOptions,
  DataIngestionId,
  DataIngestionIntegrity,
  DataIngestionIntegrityAlgorithm,
  DataIngestionSource,
  DataIngestionStatus,
  DataPayloadDescriptor,
  DataPayloadRepresentation,
  IngestedDataId,
} from "./ingest";


/**
 * Canonical validation boundary.
 */
export {
  DATA_VALIDATION_CHECK_OUTCOMES,
  DATA_VALIDATION_ISSUE_CATEGORIES,
  DATA_VALIDATION_ISSUE_SEVERITIES,
  DATA_VALIDATION_OUTCOMES,
  DATA_VALIDATION_STATUSES,
  DATA_VALIDATION_TYPE,
  DataValidationError,
  assertDataValidation,
  createDataValidation,
  createDataValidationProvider,
  getDataValidationIssues,
  hasUnresolvedDataValidation,
  isDataValidation,
  isDataValidationCheckOutcome,
  isDataValidationDeferred,
  isDataValidationInvalid,
  isDataValidationIssueCategory,
  isDataValidationIssueSeverity,
  isDataValidationOutcome,
  isDataValidationStatus,
  isDataValidationValid,
  toDataServiceValidationResult,
  toDataValidationResult,
} from "./validate";

export type {
  CanonicalDataValidationIssue,
  CreateDataValidationCheckInput,
  CreateDataValidationInput,
  CreateDataValidationIssueInput,
  CreateDataValidationTransformationInput,
  DataValidation,
  DataValidationAdapter,
  DataValidationAttribution,
  DataValidationBase,
  DataValidationCheck,
  DataValidationCheckOutcome,
  DataValidationDecision,
  DataValidationErrorCode,
  DataValidationErrorOptions,
  DataValidationId,
  DataValidationIssueCategory,
  DataValidationIssueSeverity,
  DataValidationOutcome,
  DataValidationPolicy,
  DataValidationSource,
  DataValidationStatus,
  DataValidationStopped,
  DataValidationTransformation,
  DataValidationValid,
} from "./validate";


/**
 * Canonical annotation boundary.
 */
export {
  DATA_ANNOTATION_CONFIDENCE_LEVELS,
  DATA_ANNOTATION_KINDS,
  DATA_ANNOTATION_STATUSES,
  DATA_ANNOTATION_TYPE,
  DATA_ANNOTATION_VALUE_TYPES,
  DATA_ANNOTATOR_KINDS,
  DataAnnotationError,
  assertDataAnnotation,
  createDataAnnotation,
  createDataAnnotationProvider,
  hasUnresolvedDataAnnotation,
  isDataAnnotation,
  isDataAnnotationConfidenceLevel,
  isDataAnnotationKind,
  isDataAnnotationStatus,
  isDataAnnotationValueType,
  isDataAnnotatorKind,
  matchesDataAnnotationTarget,
  toDataAnnotationResult,
  toDataServiceAnnotationResult,
} from "./annotate";

export type {
  CreateDataAnnotationInput,
  DataAnnotation,
  DataAnnotationAdapter,
  DataAnnotationAttribution,
  DataAnnotationConfidenceLevel,
  DataAnnotationDecision,
  DataAnnotationErrorCode,
  DataAnnotationErrorOptions,
  DataAnnotationId,
  DataAnnotationJsonValue,
  DataAnnotationKind,
  DataAnnotationPolicy,
  DataAnnotationSource,
  DataAnnotationStatus,
  DataAnnotationTarget,
  DataAnnotationValue,
  DataAnnotationValueType,
  DataAnnotator,
  DataAnnotatorKind,
} from "./annotate";


/**
 * Canonical indexing boundary.
 */
export {
  DATA_INDEX_KINDS,
  DATA_INDEX_LOCATION_KINDS,
  DATA_INDEX_RECORD_STATUSES,
  DATA_INDEX_RECORD_TYPE,
  DATA_INDEX_VALUE_TYPES,
  DataIndexRecordError,
  assertDataIndexRecord,
  createDataIndexProvider,
  createDataIndexRecord,
  getDataIndexField,
  getDataIndexFieldsForAnnotation,
  hasUnresolvedDataIndexRecord,
  isDataIndexKind,
  isDataIndexLocationKind,
  isDataIndexRecord,
  isDataIndexRecordStatus,
  isDataIndexValueType,
  matchesDataIndexRecord,
  toDataIndexResult,
  toDataServiceIndexResult,
} from "./index-record";

export type {
  CreateDataIndexFieldInput,
  CreateDataIndexLocationInput,
  CreateDataIndexRecordInput,
  DataIndexAdapter,
  DataIndexDecision,
  DataIndexDefinition,
  DataIndexField,
  DataIndexJsonValue,
  DataIndexKind,
  DataIndexLocation,
  DataIndexLocationKind,
  DataIndexRecord,
  DataIndexRecordAttribution,
  DataIndexRecordErrorCode,
  DataIndexRecordErrorOptions,
  DataIndexRecordId,
  DataIndexRecordStatus,
  DataIndexSource,
  DataIndexValue,
  DataIndexValueType,
} from "./index-record";
