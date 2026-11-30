/**
 * NIMMS / OpenLoop Data
 * Canonical data-service composition boundary.
 *
 * DataService coordinates the external-data lifecycle surrounding SAI:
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
 * The service preserves:
 *
 *   - stable request and result identity;
 *   - source attribution;
 *   - stage-specific evidence;
 *   - validation failures;
 *   - unknowns and conflicts;
 *   - optional annotations;
 *   - optional index records;
 *   - completion time.
 *
 * It does NOT:
 *
 *   - treat retrieved data as true;
 *   - perform SAI reasoning;
 *   - interpret data semantically beyond supplied providers;
 *   - manufacture evidence;
 *   - silently repair invalid data;
 *   - grant authority;
 *   - evaluate OpenRisk;
 *   - invoke an LLM;
 *   - persist data unless an explicit indexing provider does so;
 *   - hide rejected or deferred data.
 *
 * Core invariants:
 *
 *   retrieved           != true
 *   ingested            != validated
 *   validated           != semantically correct
 *   annotated           != interpreted truth
 *   index record        != source record
 *   indexed             != universally discoverable
 *   rejected            != runtime failure
 *   deferred            != rejected
 *   provider success    != evidence truth
 *   data accepted       != SAI conclusion
 */


/**
 * Structural discriminator.
 */
export const DATA_SERVICE_RESULT_TYPE =
  "openloop-data-service-result" as const;


/**
 * Data-service outcomes.
 *
 * `accepted`
 *     Data completed all required service stages.
 *
 * `rejected`
 *     Validation explicitly rejected the ingested data.
 *
 * `deferred`
 *     The service cannot safely complete from available information.
 */
export const DATA_SERVICE_OUTCOMES =
  Object.freeze([
    "accepted",
    "rejected",
    "deferred",
  ] as const);


export type DataServiceOutcome =
  typeof DATA_SERVICE_OUTCOMES[number];


/**
 * Source kinds understood by the universal service boundary.
 *
 * This describes provenance only. It does not define transport.
 */
export const DATA_SOURCE_KINDS =
  Object.freeze([
    "inline",
    "file",
    "database",
    "object-store",
    "api",
    "stream",
    "queue",
    "repository",
    "service",
    "external",
    "unknown",
  ] as const);


export type DataSourceKind =
  typeof DATA_SOURCE_KINDS[number];


/**
 * Source descriptor.
 *
 * `reference` is an application-level source reference. The service does
 * not dereference it directly.
 */
export interface DataSource {
  readonly id:
    string;

  readonly kind:
    DataSourceKind;

  readonly reference?:
    string;

  readonly mediaType?:
    string;

  readonly providerId?:
    string;
}


/**
 * Request to the ingestion provider.
 *
 * TInput is application-owned source input.
 */
export interface DataIngestRequest<
  TInput,
> {
  readonly requestId:
    string;

  readonly source:
    DataSource;

  readonly input:
    TInput;

  readonly contextId?:
    string;

  readonly operationId?:
    string;
}


/**
 * Ingestion result.
 *
 * TIngested remains owned by ingest.ts / provider implementations until
 * that module establishes its canonical record.
 */
export type DataIngestResult<
  TIngested,
> =
  | {
      readonly status:
        "ingested";

      readonly data:
        TIngested;

      readonly dataId:
        string;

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
 * Request to the validation provider.
 */
export interface DataValidateRequest<
  TIngested,
> {
  readonly requestId:
    string;

  readonly source:
    DataSource;

  readonly dataId:
    string;

  readonly data:
    TIngested;

  readonly contextId?:
    string;

  readonly operationId?:
    string;
}


/**
 * Validation issue.
 *
 * Validation issues remain structural. They do not imply maliciousness,
 * falsity, or semantic incorrectness unless a validation policy says so.
 */
export interface DataValidationIssue {
  readonly id:
    string;

  readonly code:
    string;

  readonly message:
    string;

  readonly path?:
    string;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Validation result.
 *
 * TValidated may differ from TIngested when the validation layer creates
 * a canonical validated representation.
 *
 * Validation must not silently repair data. Any normalization or repair
 * belongs in an explicit provider contract.
 */
export type DataValidationResult<
  TValidated,
> =
  | {
      readonly status:
        "valid";

      readonly data:
        TValidated;

      readonly dataId:
        string;

      readonly issues:
        readonly DataValidationIssue[];

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    }
  | {
      readonly status:
        "invalid";

      readonly reason:
        string;

      readonly issues:
        readonly DataValidationIssue[];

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

      readonly issues:
        readonly DataValidationIssue[];

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    };


/**
 * Request to annotation provider.
 */
export interface DataAnnotateRequest<
  TValidated,
> {
  readonly requestId:
    string;

  readonly source:
    DataSource;

  readonly dataId:
    string;

  readonly data:
    TValidated;

  readonly contextId?:
    string;

  readonly operationId?:
    string;
}


/**
 * Annotation result.
 *
 * Annotation is supplementary metadata. It does not replace validated
 * data or establish truth.
 */
export type DataAnnotationResult<
  TAnnotation,
> =
  | {
      readonly status:
        "annotated";

      readonly annotations:
        readonly TAnnotation[];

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
 * Request to index provider.
 *
 * Annotation data is supplied separately from canonical validated data.
 */
export interface DataIndexRequest<
  TValidated,
  TAnnotation,
> {
  readonly requestId:
    string;

  readonly source:
    DataSource;

  readonly dataId:
    string;

  readonly data:
    TValidated;

  readonly annotations:
    readonly TAnnotation[];

  readonly contextId?:
    string;

  readonly operationId?:
    string;
}


/**
 * Indexing result.
 *
 * TIndexRecord remains owned by index-record.ts / provider
 * implementations until that module establishes its canonical record.
 */
export type DataIndexResult<
  TIndexRecord,
> =
  | {
      readonly status:
        "indexed";

      readonly records:
        readonly TIndexRecord[];

      readonly recordIds:
        readonly string[];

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
 * Ingestion-provider boundary.
 */
export interface DataIngestProvider<
  TInput,
  TIngested,
> {
  ingest(
    request:
      DataIngestRequest<
        TInput
      >,
  ):
    | DataIngestResult<
        TIngested
      >
    | Promise<
        DataIngestResult<
          TIngested
        >
      >;
}


/**
 * Validation-provider boundary.
 */
export interface DataValidationProvider<
  TIngested,
  TValidated,
> {
  validate(
    request:
      DataValidateRequest<
        TIngested
      >,
  ):
    | DataValidationResult<
        TValidated
      >
    | Promise<
        DataValidationResult<
          TValidated
        >
      >;
}


/**
 * Annotation-provider boundary.
 *
 * Annotation is optional at service construction.
 */
export interface DataAnnotationProvider<
  TValidated,
  TAnnotation,
> {
  annotate(
    request:
      DataAnnotateRequest<
        TValidated
      >,
  ):
    | DataAnnotationResult<
        TAnnotation
      >
    | Promise<
        DataAnnotationResult<
          TAnnotation
        >
      >;
}


/**
 * Index-provider boundary.
 *
 * Indexing is optional and explicit.
 */
export interface DataIndexProvider<
  TValidated,
  TAnnotation,
  TIndexRecord,
> {
  index(
    request:
      DataIndexRequest<
        TValidated,
        TAnnotation
      >,
  ):
    | DataIndexResult<
        TIndexRecord
      >
    | Promise<
        DataIndexResult<
          TIndexRecord
        >
      >;
}


/**
 * Injectable runtime.
 */
export interface DataServiceRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Service construction options.
 */
export interface CreateDataServiceOptions<
  TInput,
  TIngested,
  TValidated,
  TAnnotation,
  TIndexRecord,
> {
  readonly ingest:
    DataIngestProvider<
      TInput,
      TIngested
    >;

  readonly validate:
    DataValidationProvider<
      TIngested,
      TValidated
    >;

  readonly annotate?:
    DataAnnotationProvider<
      TValidated,
      TAnnotation
    >;

  readonly index?:
    DataIndexProvider<
      TValidated,
      TAnnotation,
      TIndexRecord
    >;

  readonly runtime?:
    Partial<
      DataServiceRuntime
    >;
}


/**
 * Application-facing data-service request.
 */
export interface DataServiceRequest<
  TInput,
> {
  readonly id:
    string;

  readonly source:
    DataSource;

  readonly input:
    TInput;

  readonly contextId?:
    string;

  readonly operationId?:
    string;

  readonly requestedAt:
    string;
}


/**
 * Successful accepted result.
 *
 * Validated data remains separate from annotation and index structures.
 */
export interface DataServiceAcceptedResult<
  TValidated,
  TAnnotation,
  TIndexRecord,
> {
  readonly id:
    string;

  readonly type:
    typeof DATA_SERVICE_RESULT_TYPE;

  readonly requestId:
    string;

  readonly outcome:
    "accepted";

  readonly source:
    DataSource;

  readonly dataId:
    string;

  readonly data:
    TValidated;

  readonly annotations:
    readonly TAnnotation[];

  readonly indexRecords:
    readonly TIndexRecord[];

  readonly indexRecordIds:
    readonly string[];

  readonly validationIssues:
    readonly DataValidationIssue[];

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly completedAt:
    string;
}


/**
 * Rejected or deferred service result.
 */
export interface DataServiceStoppedResult {
  readonly id:
    string;

  readonly type:
    typeof DATA_SERVICE_RESULT_TYPE;

  readonly requestId:
    string;

  readonly outcome:
    "rejected"
    | "deferred";

  readonly source:
    DataSource;

  readonly dataId?:
    string;

  readonly reason:
    string;

  readonly validationIssues:
    readonly DataValidationIssue[];

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly completedAt:
    string;
}


/**
 * Canonical service result.
 */
export type DataServiceResult<
  TValidated,
  TAnnotation,
  TIndexRecord,
> =
  | DataServiceAcceptedResult<
      TValidated,
      TAnnotation,
      TIndexRecord
    >
  | DataServiceStoppedResult;


/**
 * Public data service.
 */
export interface DataService<
  TInput,
  TValidated,
  TAnnotation,
  TIndexRecord,
> {
  process(
    request:
      DataServiceRequest<
        TInput
      >,
  ): Promise<
    DataServiceResult<
      TValidated,
      TAnnotation,
      TIndexRecord
    >
  >;
}


/**
 * Create one canonical data-service orchestrator.
 *
 * Required stages:
 *
 *   ingest
 *       ↓
 *   validate
 *
 * Optional stages:
 *
 *   annotate
 *       ↓
 *   index
 *
 * The service remains deliberately generic until ingest.ts, validate.ts,
 * annotate.ts, and index-record.ts define their canonical records.
 */
export function createDataService<
  TInput = unknown,
  TIngested = unknown,
  TValidated = TIngested,
  TAnnotation = unknown,
  TIndexRecord = unknown,
>(
  options:
    CreateDataServiceOptions<
      TInput,
      TIngested,
      TValidated,
      TAnnotation,
      TIndexRecord
    >,
): DataService<
  TInput,
  TValidated,
  TAnnotation,
  TIndexRecord
> {
  validateOptions(
    options,
  );

  const runtime =
    createRuntime(
      options.runtime,
    );

  return Object.freeze({
    async process(
      request:
        DataServiceRequest<
          TInput
        >,
    ) {
      validateRequest(
        request,
      );

      try {
        /*
         * INGEST
         */
        const ingestion =
          await options.ingest
            .ingest({
              requestId:
                request.id,

              source:
                request.source,

              input:
                request.input,

              ...(request.contextId
                !== undefined
                ? {
                    contextId:
                      request.contextId,
                  }
                : {}),

              ...(request.operationId
                !== undefined
                ? {
                    operationId:
                      request.operationId,
                  }
                : {}),
            });

        validateIngestResult(
          ingestion,
        );

        if (
          ingestion.status
          !== "ingested"
        ) {
          return stoppedResult({
            request,
            runtime,

            outcome:
              ingestion.status
              === "rejected"
                ? "rejected"
                : "deferred",

            reason:
              ingestion.reason,

            validationIssues:
              [],

            evidenceIds:
              ingestion.evidenceIds,

            unknowns:
              ingestion.unknowns,

            conflicts:
              ingestion.conflicts,
          });
        }

        /*
         * VALIDATE
         */
        const validation =
          await options.validate
            .validate({
              requestId:
                request.id,

              source:
                request.source,

              dataId:
                ingestion.dataId,

              data:
                ingestion.data,

              ...(request.contextId
                !== undefined
                ? {
                    contextId:
                      request.contextId,
                  }
                : {}),

              ...(request.operationId
                !== undefined
                ? {
                    operationId:
                      request.operationId,
                  }
                : {}),
            });

        validateValidationResult(
          validation,
        );

        const evidenceIds:
          string[] = [
            ...ingestion.evidenceIds,
            ...validation.evidenceIds,
          ];

        const unknowns:
          string[] = [
            ...ingestion.unknowns,
            ...validation.unknowns,
          ];

        const conflicts:
          string[] = [
            ...ingestion.conflicts,
            ...validation.conflicts,
          ];

        if (
          validation.status
          !== "valid"
        ) {
          return stoppedResult({
            request,
            runtime,

            outcome:
              validation.status
              === "invalid"
                ? "rejected"
                : "deferred",

            dataId:
              ingestion.dataId,

            reason:
              validation.reason,

            validationIssues:
              validation.issues,

            evidenceIds,

            unknowns,

            conflicts,
          });
        }

        /*
         * ANNOTATE
         */
        let annotations:
          readonly TAnnotation[] =
          Object.freeze([]);

        if (
          options.annotate
          !== undefined
        ) {
          const annotation =
            await options.annotate
              .annotate({
                requestId:
                  request.id,

                source:
                  request.source,

                dataId:
                  validation.dataId,

                data:
                  validation.data,

                ...(request.contextId
                  !== undefined
                  ? {
                      contextId:
                        request.contextId,
                    }
                  : {}),

                ...(request.operationId
                  !== undefined
                  ? {
                      operationId:
                        request.operationId,
                    }
                  : {}),
              });

          validateAnnotationResult(
            annotation,
          );

          evidenceIds.push(
            ...annotation.evidenceIds,
          );

          unknowns.push(
            ...annotation.unknowns,
          );

          conflicts.push(
            ...annotation.conflicts,
          );

          if (
            annotation.status
            === "deferred"
          ) {
            return stoppedResult({
              request,
              runtime,

              outcome:
                "deferred",

              dataId:
                validation.dataId,

              reason:
                annotation.reason,

              validationIssues:
                validation.issues,

              evidenceIds,

              unknowns,

              conflicts,
            });
          }

          annotations =
            Object.freeze([
              ...annotation.annotations,
            ]);
        }

        /*
         * INDEX
         */
        let indexRecords:
          readonly TIndexRecord[] =
          Object.freeze([]);

        let indexRecordIds:
          readonly string[] =
          Object.freeze([]);

        if (
          options.index
          !== undefined
        ) {
          const indexing =
            await options.index
              .index({
                requestId:
                  request.id,

                source:
                  request.source,

                dataId:
                  validation.dataId,

                data:
                  validation.data,

                annotations,

                ...(request.contextId
                  !== undefined
                  ? {
                      contextId:
                        request.contextId,
                    }
                  : {}),

                ...(request.operationId
                  !== undefined
                  ? {
                      operationId:
                        request.operationId,
                    }
                  : {}),
              });

          validateIndexResult(
            indexing,
          );

          evidenceIds.push(
            ...indexing.evidenceIds,
          );

          unknowns.push(
            ...indexing.unknowns,
          );

          conflicts.push(
            ...indexing.conflicts,
          );

          if (
            indexing.status
            === "deferred"
          ) {
            return stoppedResult({
              request,
              runtime,

              outcome:
                "deferred",

              dataId:
                validation.dataId,

              reason:
                indexing.reason,

              validationIssues:
                validation.issues,

              evidenceIds,

              unknowns,

              conflicts,
            });
          }

          indexRecords =
            Object.freeze([
              ...indexing.records,
            ]);

          indexRecordIds =
            Object.freeze([
              ...indexing.recordIds,
            ]);
        }

        /*
         * COMPLETE
         */
        const completedAt =
          runtime.now();

        validateTimestamp(
          completedAt,
          "dataService.completedAt",
        );

        const result:
          DataServiceAcceptedResult<
            TValidated,
            TAnnotation,
            TIndexRecord
          > = {
            id:
              runtime.createId(
                "data_result",
              ),

            type:
              DATA_SERVICE_RESULT_TYPE,

            requestId:
              request.id,

            outcome:
              "accepted",

            source:
              freezeSource(
                request.source,
              ),

            dataId:
              validation.dataId,

            data:
              validation.data,

            annotations,

            indexRecords,

            indexRecordIds,

            validationIssues:
              Object.freeze([
                ...validation.issues,
              ]),

            evidenceIds:
              uniqueStrings(
                evidenceIds,
              ),

            unknowns:
              uniqueStrings(
                unknowns,
              ),

            conflicts:
              uniqueStrings(
                conflicts,
              ),

            completedAt,
          };

        return deepFreeze(
          result,
        );
      } catch (
        error:
          unknown
      ) {
        if (
          error instanceof
          DataServiceError
        ) {
          throw error;
        }

        throw new DataServiceError({
          code:
            "DATA_PROVIDER_FAILED",

          message:
            "A data-service provider failed unexpectedly.",

          requestId:
            request.id,

          cause:
            error,
        });
      }
    },
  });
}


/**
 * Runtime outcome guards.
 */
export function isDataServiceOutcome(
  value:
    unknown,
): value is DataServiceOutcome {
  return includesString(
    DATA_SERVICE_OUTCOMES,
    value,
  );
}


export function isDataSourceKind(
  value:
    unknown,
): value is DataSourceKind {
  return includesString(
    DATA_SOURCE_KINDS,
    value,
  );
}


export function isDataAccepted(
  result:
    DataServiceResult<
      unknown,
      unknown,
      unknown
    >,
): result is DataServiceAcceptedResult<
  unknown,
  unknown,
  unknown
> {
  return result.outcome
    === "accepted";
}


export function isDataRejected(
  result:
    DataServiceResult<
      unknown,
      unknown,
      unknown
    >,
): boolean {
  return result.outcome
    === "rejected";
}


export function isDataDeferred(
  result:
    DataServiceResult<
      unknown,
      unknown,
      unknown
    >,
): boolean {
  return result.outcome
    === "deferred";
}


/**
 * Validate service construction.
 */
function validateOptions(
  options:
    CreateDataServiceOptions<
      unknown,
      unknown,
      unknown,
      unknown,
      unknown
    >,
): void {
  if (
    !isOrdinaryRecord(
      options,
    )
  ) {
    throw dataError(
      "INVALID_DATA_SERVICE_OPTIONS",
      "Data-service options must be an ordinary object.",
    );
  }

  if (
    !isOrdinaryRecord(
      options.ingest,
    )
    || typeof options.ingest.ingest
    !== "function"
  ) {
    throw dataError(
      "INVALID_DATA_INGEST_PROVIDER",
      "Data service requires an ingestion provider.",
    );
  }

  if (
    !isOrdinaryRecord(
      options.validate,
    )
    || typeof options.validate.validate
    !== "function"
  ) {
    throw dataError(
      "INVALID_DATA_VALIDATION_PROVIDER",
      "Data service requires a validation provider.",
    );
  }

  if (
    options.annotate !== undefined
    && (
      !isOrdinaryRecord(
        options.annotate,
      )
      || typeof options.annotate
        .annotate
      !== "function"
    )
  ) {
    throw dataError(
      "INVALID_DATA_ANNOTATION_PROVIDER",
      "Data annotation provider is invalid.",
    );
  }

  if (
    options.index !== undefined
    && (
      !isOrdinaryRecord(
        options.index,
      )
      || typeof options.index.index
      !== "function"
    )
  ) {
    throw dataError(
      "INVALID_DATA_INDEX_PROVIDER",
      "Data index provider is invalid.",
    );
  }
}


/**
 * Validate service request.
 */
function validateRequest(
  request:
    DataServiceRequest<
      unknown
    >,
): void {
  if (
    !isOrdinaryRecord(
      request,
    )
  ) {
    throw dataError(
      "INVALID_DATA_SERVICE_REQUEST",
      "Data-service request must be an ordinary object.",
    );
  }

  validateRequiredString(
    request.id,
    "dataServiceRequest.id",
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
    throw dataError(
      "MISSING_DATA_SERVICE_INPUT",
      "Data-service request requires explicit input.",
    );
  }

  if (
    request.contextId !== undefined
  ) {
    validateRequiredString(
      request.contextId,
      "dataServiceRequest.contextId",
    );
  }

  if (
    request.operationId !== undefined
  ) {
    validateRequiredString(
      request.operationId,
      "dataServiceRequest.operationId",
    );
  }

  validateTimestamp(
    request.requestedAt,
    "dataServiceRequest.requestedAt",
  );
}


/**
 * Validate source descriptor.
 */
function validateSource(
  value:
    unknown,
): asserts value is DataSource {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw dataError(
      "INVALID_DATA_SOURCE",
      "Data source must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "dataSource.id",
  );

  if (
    !isDataSourceKind(
      value.kind,
    )
  ) {
    throw dataError(
      "INVALID_DATA_SOURCE_KIND",
      "Data source has an unsupported kind.",
    );
  }

  if (
    value.kind === "unknown"
    && value.reference === undefined
  ) {
    throw dataError(
      "UNKNOWN_DATA_SOURCE_WITHOUT_REFERENCE",
      "Unknown data source requires an explicit reference.",
    );
  }

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "dataSource.reference",
    );
  }

  if (
    value.mediaType !== undefined
  ) {
    validateRequiredString(
      value.mediaType,
      "dataSource.mediaType",
    );
  }

  if (
    value.providerId !== undefined
  ) {
    validateRequiredString(
      value.providerId,
      "dataSource.providerId",
    );
  }
}


/**
 * Validate ingestion result.
 */
function validateIngestResult(
  value:
    DataIngestResult<
      unknown
    >,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw dataError(
      "INVALID_DATA_INGEST_RESULT",
      "Ingestion provider returned an invalid result.",
    );
  }

  validateTraceCollections(
    value,
  );

  if (
    value.status === "ingested"
  ) {
    validateRequiredString(
      value.dataId,
      "dataIngestResult.dataId",
    );

    if (
      !Object.prototype
        .hasOwnProperty
        .call(
          value,
          "data",
        )
    ) {
      throw dataError(
        "MISSING_INGESTED_DATA",
        "Ingestion result requires explicit data.",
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
      "dataIngestResult.reason",
    );

    return;
  }

  throw dataError(
    "INVALID_DATA_INGEST_STATUS",
    "Ingestion provider returned an unsupported status.",
  );
}


/**
 * Validate validation result.
 */
function validateValidationResult(
  value:
    DataValidationResult<
      unknown
    >,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw dataError(
      "INVALID_DATA_VALIDATION_RESULT",
      "Validation provider returned an invalid result.",
    );
  }

  validateTraceCollections(
    value,
  );

  validateValidationIssues(
    value.issues,
  );

  if (
    value.status === "valid"
  ) {
    validateRequiredString(
      value.dataId,
      "dataValidationResult.dataId",
    );

    if (
      !Object.prototype
        .hasOwnProperty
        .call(
          value,
          "data",
        )
    ) {
      throw dataError(
        "MISSING_VALIDATED_DATA",
        "Valid data result requires explicit data.",
      );
    }

    return;
  }

  if (
    value.status === "invalid"
    || value.status === "deferred"
  ) {
    validateRequiredString(
      value.reason,
      "dataValidationResult.reason",
    );

    return;
  }

  throw dataError(
    "INVALID_DATA_VALIDATION_STATUS",
    "Validation provider returned an unsupported status.",
  );
}


/**
 * Validate annotation result.
 */
function validateAnnotationResult(
  value:
    DataAnnotationResult<
      unknown
    >,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw dataError(
      "INVALID_DATA_ANNOTATION_RESULT",
      "Annotation provider returned an invalid result.",
    );
  }

  validateTraceCollections(
    value,
  );

  if (
    value.status === "annotated"
  ) {
    if (
      !Array.isArray(
        value.annotations,
      )
    ) {
      throw dataError(
        "INVALID_DATA_ANNOTATIONS",
        "Annotation result requires an annotations array.",
      );
    }

    return;
  }

  if (
    value.status === "deferred"
  ) {
    validateRequiredString(
      value.reason,
      "dataAnnotationResult.reason",
    );

    return;
  }

  throw dataError(
    "INVALID_DATA_ANNOTATION_STATUS",
    "Annotation provider returned an unsupported status.",
  );
}


/**
 * Validate indexing result.
 */
function validateIndexResult(
  value:
    DataIndexResult<
      unknown
    >,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw dataError(
      "INVALID_DATA_INDEX_RESULT",
      "Index provider returned an invalid result.",
    );
  }

  validateTraceCollections(
    value,
  );

  if (
    value.status === "indexed"
  ) {
    if (
      !Array.isArray(
        value.records,
      )
    ) {
      throw dataError(
        "INVALID_DATA_INDEX_RECORDS",
        "Indexed result requires a records array.",
      );
    }

    validateStringCollection(
      value.recordIds,
      "dataIndexResult.recordIds",
    );

    if (
      value.records.length
      !== value.recordIds.length
    ) {
      throw dataError(
        "INDEX_RECORD_COUNT_MISMATCH",
        "Index records and index-record identifiers must have matching counts.",
      );
    }

    return;
  }

  if (
    value.status === "deferred"
  ) {
    validateRequiredString(
      value.reason,
      "dataIndexResult.reason",
    );

    return;
  }

  throw dataError(
    "INVALID_DATA_INDEX_STATUS",
    "Index provider returned an unsupported status.",
  );
}


/**
 * Validate validation issues.
 */
function validateValidationIssues(
  value:
    unknown,
): asserts value is readonly DataValidationIssue[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw dataError(
      "INVALID_DATA_VALIDATION_ISSUES",
      "Validation issues must be an array.",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const issue
    of value
  ) {
    if (
      !isOrdinaryRecord(
        issue,
      )
    ) {
      throw dataError(
        "INVALID_DATA_VALIDATION_ISSUE",
        "Validation issue must be an ordinary object.",
      );
    }

    validateRequiredString(
      issue.id,
      "dataValidationIssue.id",
    );

    validateRequiredString(
      issue.code,
      "dataValidationIssue.code",
    );

    validateRequiredString(
      issue.message,
      "dataValidationIssue.message",
    );

    if (
      issue.path !== undefined
    ) {
      validateRequiredString(
        issue.path,
        "dataValidationIssue.path",
      );
    }

    validateStringCollection(
      issue.evidenceIds,
      "dataValidationIssue.evidenceIds",
    );

    identifiers.push(
      issue.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "dataValidationIssues",
  );
}


/**
 * Validate evidence / uncertainty collections shared by provider results.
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
    "dataResult.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "dataResult.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "dataResult.conflicts",
  );
}


/**
 * Create stopped service result.
 */
function stoppedResult<
  TInput,
>(
  input:
    {
      readonly request:
        DataServiceRequest<
          TInput
        >;

      readonly runtime:
        DataServiceRuntime;

      readonly outcome:
        "rejected"
        | "deferred";

      readonly dataId?:
        string;

      readonly reason:
        string;

      readonly validationIssues:
        readonly DataValidationIssue[];

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    },
): DataServiceStoppedResult {
  const completedAt =
    input.runtime.now();

  validateTimestamp(
    completedAt,
    "dataService.completedAt",
  );

  return deepFreeze({
    id:
      input.runtime.createId(
        "data_result",
      ),

    type:
      DATA_SERVICE_RESULT_TYPE,

    requestId:
      input.request.id,

    outcome:
      input.outcome,

    source:
      freezeSource(
        input.request.source,
      ),

    ...(input.dataId
      !== undefined
      ? {
          dataId:
            input.dataId,
        }
      : {}),

    reason:
      input.reason,

    validationIssues:
      Object.freeze([
        ...input.validationIssues,
      ]),

    evidenceIds:
      uniqueStrings(
        input.evidenceIds,
      ),

    unknowns:
      uniqueStrings(
        input.unknowns,
      ),

    conflicts:
      uniqueStrings(
        input.conflicts,
      ),

    completedAt,
  });
}


/**
 * Freeze source metadata.
 */
function freezeSource(
  source:
    DataSource,
): DataSource {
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
 * Runtime construction.
 */
function createRuntime(
  input:
    Partial<
      DataServiceRuntime
    >
    | undefined,
): DataServiceRuntime {
  const runtime:
    DataServiceRuntime = {
      now:
        input?.now
        ?? (() =>
          new Date()
            .toISOString()),

      createId:
        input?.createId
        ?? (
          prefix =>
            `${prefix}_${crypto.randomUUID()}`
        ),
    };

  validateTimestamp(
    runtime.now(),
    "dataService.runtime.now",
  );

  validateRequiredString(
    runtime.createId(
      "data_result",
    ),
    "dataService.runtime.createId",
  );

  return Object.freeze(
    runtime,
  );
}


/**
 * Data-service structural/runtime failure vocabulary.
 *
 * Rejection and deferral are ordinary service results.
 */
export type DataServiceErrorCode =
  | "INVALID_DATA_SERVICE_OPTIONS"
  | "INVALID_DATA_INGEST_PROVIDER"
  | "INVALID_DATA_VALIDATION_PROVIDER"
  | "INVALID_DATA_ANNOTATION_PROVIDER"
  | "INVALID_DATA_INDEX_PROVIDER"
  | "INVALID_DATA_SERVICE_REQUEST"
  | "MISSING_DATA_SERVICE_INPUT"
  | "INVALID_DATA_SOURCE"
  | "INVALID_DATA_SOURCE_KIND"
  | "UNKNOWN_DATA_SOURCE_WITHOUT_REFERENCE"
  | "INVALID_DATA_INGEST_RESULT"
  | "INVALID_DATA_INGEST_STATUS"
  | "MISSING_INGESTED_DATA"
  | "INVALID_DATA_VALIDATION_RESULT"
  | "INVALID_DATA_VALIDATION_STATUS"
  | "MISSING_VALIDATED_DATA"
  | "INVALID_DATA_VALIDATION_ISSUES"
  | "INVALID_DATA_VALIDATION_ISSUE"
  | "INVALID_DATA_ANNOTATION_RESULT"
  | "INVALID_DATA_ANNOTATION_STATUS"
  | "INVALID_DATA_ANNOTATIONS"
  | "INVALID_DATA_INDEX_RESULT"
  | "INVALID_DATA_INDEX_STATUS"
  | "INVALID_DATA_INDEX_RECORDS"
  | "INDEX_RECORD_COUNT_MISMATCH"
  | "DATA_PROVIDER_FAILED"
  | "INVALID_DATA_SERVICE_TIMESTAMP"
  | "INVALID_DATA_SERVICE_VALUE"
  | "DUPLICATE_DATA_SERVICE_VALUE";


export interface DataServiceErrorOptions {
  readonly code:
    DataServiceErrorCode;

  readonly message:
    string;

  readonly requestId?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical unexpected data-service failure.
 */
export class DataServiceError
  extends Error {

  readonly code:
    DataServiceErrorCode;

  readonly requestId?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      DataServiceErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "DataServiceError";

    this.code =
      options.code;

    if (
      options.requestId
      !== undefined
    ) {
      this.requestId =
        options.requestId;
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
 * Construct bounded data-service error.
 */
function dataError(
  code:
    DataServiceErrorCode,

  message:
    string,
): DataServiceError {
  return new DataServiceError({
    code,
    message,
  });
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
    throw dataError(
      "INVALID_DATA_SERVICE_VALUE",
      `${path} must be an array.`,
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
    throw dataError(
      "INVALID_DATA_SERVICE_VALUE",
      `${path} cannot be empty.`,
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
    throw dataError(
      "INVALID_DATA_SERVICE_TIMESTAMP",
      `${path} is not a valid timestamp.`,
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
      throw dataError(
        "DUPLICATE_DATA_SERVICE_VALUE",
        `${path} contains duplicate values.`,
      );
    }

    seen.add(
      value,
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
 * Freeze ordinary data-service-owned values.
 *
 * Provider-owned values are retained structurally. Non-ordinary host
 * objects are left untouched.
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
