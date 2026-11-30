/**
 * NIMMS / OpenLoop Data
 * Canonical data-validation record and provider adapter.
 *
 * Data validation records the explicit evaluation of one ingested
 * payload against one identified validation policy.
 *
 * It preserves:
 *
 *   - source data identity;
 *   - validation-policy identity and version;
 *   - validated data or an explicit stopped outcome;
 *   - validation checks and issues;
 *   - evidence, assumptions, unknowns, and conflicts;
 *   - attribution and evaluation time;
 *   - immutable supersession history.
 *
 * It does NOT:
 *
 *   - retrieve or ingest data;
 *   - silently repair malformed data;
 *   - infer semantic truth;
 *   - establish source trustworthiness;
 *   - annotate or index data;
 *   - grant authority;
 *   - evaluate OpenRisk;
 *   - invoke SAI or an LLM;
 *   - persist the payload.
 *
 * Core invariants:
 *
 *   ingested              != validated
 *   structurally valid    != semantically true
 *   schema compliant      != factually correct
 *   issue reported        != payload invalid
 *   warning present       != validation failed
 *   invalid               != runtime failure
 *   deferred              != invalid
 *   normalized explicitly != silently repaired
 *   validation evidence   != evidence truth
 *   superseded            != erased
 */

import type {
  DataSource,
  DataValidateRequest,
  DataValidationIssue,
  DataValidationProvider,
  DataValidationResult,
} from "./service";

import {
  isDataSourceKind,
} from "./service";


/**
 * Structural discriminator.
 */
export const DATA_VALIDATION_TYPE =
  "openloop-data-validation" as const;


/**
 * Stable validation-record identity.
 */
export type DataValidationId =
  string;


/**
 * Validation-record lifecycle.
 */
export const DATA_VALIDATION_STATUSES =
  Object.freeze([
    "active",
    "superseded",
    "retired",
    "historical",
  ] as const);


export type DataValidationStatus =
  typeof DATA_VALIDATION_STATUSES[number];


/**
 * Canonical validation outcomes.
 */
export const DATA_VALIDATION_OUTCOMES =
  Object.freeze([
    "valid",
    "invalid",
    "deferred",
  ] as const);


export type DataValidationOutcome =
  typeof DATA_VALIDATION_OUTCOMES[number];


/**
 * Validation-check outcomes.
 *
 * `passed`
 *     The check's declared acceptance condition was satisfied.
 *
 * `failed`
 *     The check's declared acceptance condition was not satisfied.
 *
 * `skipped`
 *     The policy intentionally did not execute the check.
 *
 * `unknown`
 *     Available information could not establish the check outcome.
 */
export const DATA_VALIDATION_CHECK_OUTCOMES =
  Object.freeze([
    "passed",
    "failed",
    "skipped",
    "unknown",
  ] as const);


export type DataValidationCheckOutcome =
  typeof DATA_VALIDATION_CHECK_OUTCOMES[number];


/**
 * Issue severity.
 *
 * Severity is descriptive. Whether a severity blocks validation belongs
 * to the identified validation policy.
 */
export const DATA_VALIDATION_ISSUE_SEVERITIES =
  Object.freeze([
    "information",
    "warning",
    "error",
    "critical",
    "unknown",
  ] as const);


export type DataValidationIssueSeverity =
  typeof DATA_VALIDATION_ISSUE_SEVERITIES[number];


/**
 * Issue categories.
 */
export const DATA_VALIDATION_ISSUE_CATEGORIES =
  Object.freeze([
    "presence",
    "type",
    "format",
    "range",
    "length",
    "cardinality",
    "uniqueness",
    "referential",
    "schema",
    "encoding",
    "integrity",
    "consistency",
    "completeness",
    "policy",
    "external",
    "custom",
    "unknown",
  ] as const);


export type DataValidationIssueCategory =
  typeof DATA_VALIDATION_ISSUE_CATEGORIES[number];


/**
 * Validation policy identity.
 *
 * The policy implementation remains external. This structure records
 * which policy produced the validation.
 */
export interface DataValidationPolicy {
  readonly id:
    string;

  readonly version:
    string;

  readonly reference?:
    string;

  readonly schemaId?:
    string;
}


/**
 * Source snapshot retained by validation.
 */
export interface DataValidationSource {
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
 * One validation check.
 */
export interface DataValidationCheck {
  readonly id:
    string;

  readonly name:
    string;

  readonly outcome:
    DataValidationCheckOutcome;

  readonly path?:
    string;

  readonly issueIds:
    readonly string[];

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Input accepted for one validation check.
 */
export interface CreateDataValidationCheckInput {
  readonly id:
    string;

  readonly name:
    string;

  readonly outcome:
    DataValidationCheckOutcome;

  readonly path?:
    string;

  readonly issueIds?:
    readonly string[];

  readonly evidenceIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];
}


/**
 * Canonical extended validation issue.
 *
 * The service requires the common id/code/message/path/evidence shape.
 * Validation retains additional category and severity structure.
 */
export interface CanonicalDataValidationIssue
  extends DataValidationIssue {

  readonly severity:
    DataValidationIssueSeverity;

  readonly category:
    DataValidationIssueCategory;

  readonly checkId?:
    string;

  readonly expected?:
    string;

  readonly observed?:
    string;

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Input accepted for one validation issue.
 */
export interface CreateDataValidationIssueInput {
  readonly id:
    string;

  readonly code:
    string;

  readonly message:
    string;

  readonly severity:
    DataValidationIssueSeverity;

  readonly category:
    DataValidationIssueCategory;

  readonly path?:
    string;

  readonly checkId?:
    string;

  readonly expected?:
    string;

  readonly observed?:
    string;

  readonly evidenceIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];
}


/**
 * Explicit transformation retained by validation.
 *
 * Validation may emit a canonical representation, but every
 * transformation must be declared. This prevents normalization from
 * becoming silent repair.
 */
export interface DataValidationTransformation {
  readonly id:
    string;

  readonly kind:
    "normalization"
    | "coercion"
    | "projection"
    | "default"
    | "redaction"
    | "custom";

  readonly description:
    string;

  readonly path?:
    string;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Input accepted for one declared transformation.
 */
export interface CreateDataValidationTransformationInput {
  readonly id:
    string;

  readonly kind:
    DataValidationTransformation["kind"];

  readonly description:
    string;

  readonly path?:
    string;

  readonly evidenceIds?:
    readonly string[];
}


/**
 * Validation attribution.
 */
export interface DataValidationAttribution {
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
 * Canonical immutable validation record.
 *
 * Valid records retain TValidated.
 * Invalid and deferred records do not represent validated data.
 */
export type DataValidation<
  TValidated = unknown,
> =
  | DataValidationValid<
      TValidated
    >
  | DataValidationStopped;


/**
 * Common validation structure.
 */
export interface DataValidationBase {
  readonly id:
    DataValidationId;

  readonly type:
    typeof DATA_VALIDATION_TYPE;

  readonly status:
    DataValidationStatus;

  readonly requestId:
    string;

  readonly sourceDataId:
    string;

  readonly source:
    DataValidationSource;

  readonly policy:
    DataValidationPolicy;

  readonly checks:
    readonly DataValidationCheck[];

  readonly issues:
    readonly CanonicalDataValidationIssue[];

  readonly transformations:
    readonly DataValidationTransformation[];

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
    DataValidationAttribution;

  readonly validatedAt:
    string;

  readonly supersedes:
    readonly DataValidationId[];

  readonly supersededBy:
    readonly DataValidationId[];
}


/**
 * Successful canonical validation.
 */
export interface DataValidationValid<
  TValidated,
> extends DataValidationBase {

  readonly outcome:
    "valid";

  readonly dataId:
    string;

  readonly data:
    TValidated;
}


/**
 * Invalid or deferred validation.
 */
export interface DataValidationStopped
  extends DataValidationBase {

  readonly outcome:
    "invalid"
    | "deferred";

  readonly reason:
    string;
}


/**
 * Input accepted by createDataValidation().
 */
export interface CreateDataValidationInput<
  TValidated,
> {
  readonly id:
    DataValidationId;

  readonly status?:
    DataValidationStatus;

  readonly requestId:
    string;

  readonly sourceDataId:
    string;

  readonly source:
    DataSource;

  readonly policy:
    DataValidationPolicy;

  readonly outcome:
    DataValidationOutcome;

  readonly dataId?:
    string;

  readonly data?:
    TValidated;

  readonly reason?:
    string;

  readonly checks?:
    readonly CreateDataValidationCheckInput[];

  readonly issues?:
    readonly CreateDataValidationIssueInput[];

  readonly transformations?:
    readonly CreateDataValidationTransformationInput[];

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
    DataValidationAttribution;

  readonly validatedAt:
    string;

  readonly supersedes?:
    readonly DataValidationId[];

  readonly supersededBy?:
    readonly DataValidationId[];
}


/**
 * Decision returned by a canonical validation adapter.
 */
export type DataValidationDecision<
  TValidated,
> =
  | {
      readonly status:
        "valid";

      readonly validation:
        DataValidationValid<
          TValidated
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
        "invalid"
        | "deferred";

      readonly validation:
        DataValidationStopped;

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    };


/**
 * Adapter responsible for applying an external validation policy.
 *
 * The canonical module records and validates the adapter's decision. It
 * does not contain application-specific schema logic.
 */
export interface DataValidationAdapter<
  TIngested,
  TValidated,
> {
  validate(
    request:
      DataValidateRequest<
        TIngested
      >,
  ):
    | DataValidationDecision<
        TValidated
      >
    | Promise<
        DataValidationDecision<
          TValidated
        >
      >;
}


/**
 * Create one canonical immutable validation record.
 */
export function createDataValidation<
  TValidated,
>(
  input:
    CreateDataValidationInput<
      TValidated
    >,
): DataValidation<
  TValidated
> {
  validateCreateInput(
    input,
  );

  const checks =
    Object.freeze(
      (
        input.checks
        ?? []
      ).map(
        check =>
          Object.freeze({
            id:
              check.id,

            name:
              check.name,

            outcome:
              check.outcome,

            ...(check.path
              !== undefined
              ? {
                  path:
                    check.path,
                }
              : {}),

            issueIds:
              frozenStrings(
                check.issueIds
                ?? [],
              ),

            evidenceIds:
              frozenStrings(
                check.evidenceIds
                ?? [],
              ),

            unknowns:
              frozenStrings(
                check.unknowns
                ?? [],
              ),

            conflicts:
              frozenStrings(
                check.conflicts
                ?? [],
              ),
          }),
      ),
    );

  const issues =
    Object.freeze(
      (
        input.issues
        ?? []
      ).map(
        issue =>
          Object.freeze({
            id:
              issue.id,

            code:
              issue.code,

            message:
              issue.message,

            severity:
              issue.severity,

            category:
              issue.category,

            ...(issue.path
              !== undefined
              ? {
                  path:
                    issue.path,
                }
              : {}),

            ...(issue.checkId
              !== undefined
              ? {
                  checkId:
                    issue.checkId,
                }
              : {}),

            ...(issue.expected
              !== undefined
              ? {
                  expected:
                    issue.expected,
                }
              : {}),

            ...(issue.observed
              !== undefined
              ? {
                  observed:
                    issue.observed,
                }
              : {}),

            evidenceIds:
              frozenStrings(
                issue.evidenceIds
                ?? [],
              ),

            unknowns:
              frozenStrings(
                issue.unknowns
                ?? [],
              ),

            conflicts:
              frozenStrings(
                issue.conflicts
                ?? [],
              ),
          }),
      ),
    );

  const transformations =
    Object.freeze(
      (
        input.transformations
        ?? []
      ).map(
        transformation =>
          Object.freeze({
            id:
              transformation.id,

            kind:
              transformation.kind,

            description:
              transformation.description,

            ...(transformation.path
              !== undefined
              ? {
                  path:
                    transformation.path,
                }
              : {}),

            evidenceIds:
              frozenStrings(
                transformation.evidenceIds
                ?? [],
              ),
          }),
      ),
    );

  const common:
    DataValidationBase = {
      id:
        input.id,

      type:
        DATA_VALIDATION_TYPE,

      status:
        input.status
        ?? "active",

      requestId:
        input.requestId,

      sourceDataId:
        input.sourceDataId,

      source:
        freezeSource(
          input.source,
        ),

      policy:
        freezePolicy(
          input.policy,
        ),

      checks,

      issues,

      transformations,

      evidenceIds:
        uniqueStrings([
          ...(input.evidenceIds
            ?? []),

          ...checks.flatMap(
            check =>
              check.evidenceIds,
          ),

          ...issues.flatMap(
            issue =>
              issue.evidenceIds,
          ),

          ...transformations
            .flatMap(
              transformation =>
                transformation
                  .evidenceIds,
            ),
        ]),

      assumptions:
        frozenStrings(
          input.assumptions
          ?? [],
        ),

      unknowns:
        uniqueStrings([
          ...(input.unknowns
            ?? []),

          ...checks.flatMap(
            check =>
              check.unknowns,
          ),

          ...issues.flatMap(
            issue =>
              issue.unknowns,
          ),
        ]),

      conflicts:
        uniqueStrings([
          ...(input.conflicts
            ?? []),

          ...checks.flatMap(
            check =>
              check.conflicts,
          ),

          ...issues.flatMap(
            issue =>
              issue.conflicts,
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

      validatedAt:
        input.validatedAt,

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

  const validation:
    DataValidation<
      TValidated
    > =
    input.outcome === "valid"
      ? {
          ...common,

          outcome:
            "valid",

          dataId:
            input.dataId
            as string,

          data:
            input.data
            as TValidated,
        }
      : {
          ...common,

          outcome:
            input.outcome,

          reason:
            input.reason
            as string,
        };

  assertDataValidation<
    TValidated
  >(
    validation,
  );

  return deepFreeze(
    validation,
  );
}


/**
 * Validate a canonical validation crossing provider, repository,
 * transport, composition, or test boundaries.
 */
export function assertDataValidation<
  TValidated = unknown,
>(
  value:
    unknown,
): asserts value is DataValidation<
  TValidated
> {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw validationError(
      "INVALID_DATA_VALIDATION",
      "Data validation must be an ordinary object.",
    );
  }

  if (
    value.type !== DATA_VALIDATION_TYPE
  ) {
    throw validationError(
      "INVALID_DATA_VALIDATION_TYPE",
      "Data validation has an invalid type discriminator.",
      "dataValidation.type",
    );
  }

  validateRequiredString(
    value.id,
    "dataValidation.id",
  );

  if (
    !isDataValidationStatus(
      value.status,
    )
  ) {
    throw validationError(
      "INVALID_DATA_VALIDATION_STATUS",
      "Data validation has an unsupported lifecycle status.",
      "dataValidation.status",
    );
  }

  validateRequiredString(
    value.requestId,
    "dataValidation.requestId",
  );

  validateRequiredString(
    value.sourceDataId,
    "dataValidation.sourceDataId",
  );

  validateSource(
    value.source,
  );

  validatePolicy(
    value.policy,
  );

  if (
    !isDataValidationOutcome(
      value.outcome,
    )
  ) {
    throw validationError(
      "INVALID_DATA_VALIDATION_OUTCOME",
      "Data validation has an unsupported outcome.",
      "dataValidation.outcome",
    );
  }

  validateChecks(
    value.checks,
  );

  validateIssues(
    value.issues,
  );

  validateTransformations(
    value.transformations,
  );

  validateStringCollection(
    value.evidenceIds,
    "dataValidation.evidenceIds",
  );

  validateStringCollection(
    value.assumptions,
    "dataValidation.assumptions",
  );

  validateStringCollection(
    value.unknowns,
    "dataValidation.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "dataValidation.conflicts",
  );

  validateStringCollection(
    value.labels,
    "dataValidation.labels",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.validatedAt,
    "dataValidation.validatedAt",
  );

  validateStringCollection(
    value.supersedes,
    "dataValidation.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "dataValidation.supersededBy",
  );

  if (
    value.outcome === "valid"
  ) {
    validateRequiredString(
      value.dataId,
      "dataValidation.dataId",
    );

    if (
      !Object.prototype
        .hasOwnProperty
        .call(
          value,
          "data",
        )
    ) {
      throw validationError(
        "MISSING_VALIDATED_DATA",
        "Valid data validation requires explicit validated data.",
        "dataValidation.data",
      );
    }

    if (
      value.reason !== undefined
    ) {
      throw validationError(
        "VALID_DATA_WITH_STOP_REASON",
        "Valid data validation cannot carry a stop reason.",
        "dataValidation.reason",
      );
    }
  } else {
    validateRequiredString(
      value.reason,
      "dataValidation.reason",
    );

    if (
      value.dataId !== undefined
      || Object.prototype
        .hasOwnProperty
        .call(
          value,
          "data",
        )
    ) {
      throw validationError(
        "STOPPED_VALIDATION_WITH_VALIDATED_DATA",
        "Invalid or deferred validation cannot represent validated data.",
        "dataValidation",
      );
    }
  }

  validateValidationSemantics(
    value as unknown as
      DataValidation<
        TValidated
      >,
  );
}


/**
 * Non-throwing validation guard.
 */
export function isDataValidation(
  value:
    unknown,
): value is DataValidation {
  try {
    assertDataValidation(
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
export function isDataValidationStatus(
  value:
    unknown,
): value is DataValidationStatus {
  return includesString(
    DATA_VALIDATION_STATUSES,
    value,
  );
}


export function isDataValidationOutcome(
  value:
    unknown,
): value is DataValidationOutcome {
  return includesString(
    DATA_VALIDATION_OUTCOMES,
    value,
  );
}


export function isDataValidationCheckOutcome(
  value:
    unknown,
): value is DataValidationCheckOutcome {
  return includesString(
    DATA_VALIDATION_CHECK_OUTCOMES,
    value,
  );
}


export function isDataValidationIssueSeverity(
  value:
    unknown,
): value is DataValidationIssueSeverity {
  return includesString(
    DATA_VALIDATION_ISSUE_SEVERITIES,
    value,
  );
}


export function isDataValidationIssueCategory(
  value:
    unknown,
): value is DataValidationIssueCategory {
  return includesString(
    DATA_VALIDATION_ISSUE_CATEGORIES,
    value,
  );
}


/**
 * Outcome helpers.
 */
export function isDataValidationValid<
  TValidated,
>(
  validation:
    DataValidation<
      TValidated
    >,
): validation is DataValidationValid<
  TValidated
> {
  assertDataValidation<
    TValidated
  >(
    validation,
  );

  return validation.outcome
    === "valid";
}


export function isDataValidationInvalid(
  validation:
    DataValidation,
): validation is DataValidationStopped {
  assertDataValidation(
    validation,
  );

  return validation.outcome
    === "invalid";
}


export function isDataValidationDeferred(
  validation:
    DataValidation,
): validation is DataValidationStopped {
  assertDataValidation(
    validation,
  );

  return validation.outcome
    === "deferred";
}


/**
 * Return whether unresolved validation structure remains.
 */
export function hasUnresolvedDataValidation(
  validation:
    DataValidation,
): boolean {
  assertDataValidation(
    validation,
  );

  return (
    validation.outcome
      === "deferred"
    || validation.unknowns.length
      > 0
    || validation.conflicts.length
      > 0
    || validation.checks.some(
      check =>
        check.outcome === "unknown",
    )
    || validation.issues.some(
      issue =>
        issue.severity === "unknown"
        || issue.category === "unknown",
    )
  );
}


/**
 * Return issues at or above one declared severity.
 */
export function getDataValidationIssues(
  validation:
    DataValidation,

  minimumSeverity?:
    DataValidationIssueSeverity,
): readonly CanonicalDataValidationIssue[] {
  assertDataValidation(
    validation,
  );

  if (
    minimumSeverity === undefined
  ) {
    return validation.issues;
  }

  if (
    !isDataValidationIssueSeverity(
      minimumSeverity,
    )
  ) {
    return Object.freeze([]);
  }

  if (
    minimumSeverity === "unknown"
  ) {
    return Object.freeze(
      validation.issues.filter(
        issue =>
          issue.severity === "unknown",
      ),
    );
  }

  const order:
    readonly DataValidationIssueSeverity[] =
    [
      "information",
      "warning",
      "error",
      "critical",
    ];

  const boundary =
    order.indexOf(
      minimumSeverity,
    );

  return Object.freeze(
    validation.issues.filter(
      issue =>
        issue.severity !== "unknown"
        && order.indexOf(
          issue.severity,
        ) >= boundary,
    ),
  );
}


/**
 * Convert a canonical validation into the result expected by
 * DataService.
 */
export function toDataValidationResult<
  TValidated,
>(
  validation:
    DataValidation<
      TValidated
    >,
): DataValidationResult<
  TValidated
> {
  assertDataValidation<
    TValidated
  >(
    validation,
  );

  if (
    validation.status !== "active"
  ) {
    throw validationError(
      "INACTIVE_VALIDATION_RESULT",
      "Only an active validation may become a service-stage result.",
      "dataValidation.status",
    );
  }

  if (
    validation.outcome === "valid"
  ) {
    return Object.freeze({
      status:
        "valid",

      data:
        validation.data,

      dataId:
        validation.dataId,

      issues:
        validation.issues,

      evidenceIds:
        validation.evidenceIds,

      unknowns:
        validation.unknowns,

      conflicts:
        validation.conflicts,
    });
  }

  return Object.freeze({
    status:
      validation.outcome,

    reason:
      validation.reason,

    issues:
      validation.issues,

    evidenceIds:
      validation.evidenceIds,

    unknowns:
      validation.unknowns,

    conflicts:
      validation.conflicts,
  });
}


/**
 * Convert a canonical adapter decision into the service-stage result.
 */
export function toDataServiceValidationResult<
  TValidated,
>(
  decision:
    DataValidationDecision<
      TValidated
    >,
): DataValidationResult<
  TValidated
> {
  validateDecision(
    decision,
  );

  return toDataValidationResult(
    decision.validation,
  );
}


/**
 * Create a DataService-compatible provider from a canonical validation
 * adapter.
 */
export function createDataValidationProvider<
  TIngested,
  TValidated,
>(
  adapter:
    DataValidationAdapter<
      TIngested,
      TValidated
    >,
): DataValidationProvider<
  TIngested,
  TValidated
> {
  if (
    !isOrdinaryRecord(
      adapter,
    )
    || typeof adapter.validate
    !== "function"
  ) {
    throw validationError(
      "INVALID_DATA_VALIDATION_ADAPTER",
      "Data validation provider requires an adapter.",
    );
  }

  return Object.freeze({
    async validate(
      request:
        DataValidateRequest<
          TIngested
        >,
    ): Promise<
      DataValidationResult<
        TValidated
      >
    > {
      validateServiceRequest(
        request,
      );

      const decision =
        await adapter.validate(
          request,
        );

      validateDecision(
        decision,
      );

      if (
        decision.validation.requestId
        !== request.requestId
      ) {
        throw validationError(
          "VALIDATION_REQUEST_MISMATCH",
          "Validation belongs to a different service request.",
          "dataValidation.requestId",
        );
      }

      if (
        decision.validation
          .sourceDataId
        !== request.dataId
      ) {
        throw validationError(
          "VALIDATION_SOURCE_DATA_MISMATCH",
          "Validation belongs to different source data.",
          "dataValidation.sourceDataId",
        );
      }

      return toDataServiceValidationResult(
        decision,
      );
    },
  });
}


/**
 * Validate factory input.
 */
function validateCreateInput<
  TValidated,
>(
  input:
    CreateDataValidationInput<
      TValidated
    >,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw validationError(
      "INVALID_DATA_VALIDATION_INPUT",
      "Data validation input must be an ordinary object.",
    );
  }

  if (
    input.outcome === "valid"
  ) {
    validateRequiredString(
      input.dataId,
      "dataValidation.dataId",
    );

    if (
      !Object.prototype
        .hasOwnProperty
        .call(
          input,
          "data",
        )
    ) {
      throw validationError(
        "MISSING_VALIDATED_DATA",
        "Valid data validation requires explicit validated data.",
        "dataValidation.data",
      );
    }
  } else {
    validateRequiredString(
      input.reason,
      "dataValidation.reason",
    );

    if (
      input.dataId !== undefined
      || Object.prototype
        .hasOwnProperty
        .call(
          input,
          "data",
        )
    ) {
      throw validationError(
        "STOPPED_VALIDATION_WITH_VALIDATED_DATA",
        "Stopped validation cannot represent validated data.",
        "dataValidation",
      );
    }
  }

  const normalized:
    DataValidation<
      TValidated
    > = input.outcome === "valid"
      ? {
          id:
            input.id,

          type:
            DATA_VALIDATION_TYPE,

          status:
            input.status
            ?? "active",

          requestId:
            input.requestId,

          sourceDataId:
            input.sourceDataId,

          source:
            input.source,

          policy:
            input.policy,

          outcome:
            "valid",

          dataId:
            input.dataId as string,

          data:
            input.data as TValidated,

          checks:
            normalizeChecks(
              input.checks
              ?? [],
            ),

          issues:
            normalizeIssues(
              input.issues
              ?? [],
            ),

          transformations:
            normalizeTransformations(
              input.transformations
              ?? [],
            ),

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

          validatedAt:
            input.validatedAt,

          supersedes:
            input.supersedes
            ?? [],

          supersededBy:
            input.supersededBy
            ?? [],
        }
      : {
          id:
            input.id,

          type:
            DATA_VALIDATION_TYPE,

          status:
            input.status
            ?? "active",

          requestId:
            input.requestId,

          sourceDataId:
            input.sourceDataId,

          source:
            input.source,

          policy:
            input.policy,

          outcome:
            input.outcome,

          reason:
            input.reason as string,

          checks:
            normalizeChecks(
              input.checks
              ?? [],
            ),

          issues:
            normalizeIssues(
              input.issues
              ?? [],
            ),

          transformations:
            normalizeTransformations(
              input.transformations
              ?? [],
            ),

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

          validatedAt:
            input.validatedAt,

          supersedes:
            input.supersedes
            ?? [],

          supersededBy:
            input.supersededBy
            ?? [],
        };

  assertDataValidation<
    TValidated
  >(
    normalized,
  );
}


/**
 * Validate policy identity.
 */
function validatePolicy(
  value:
    unknown,
): asserts value is DataValidationPolicy {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw validationError(
      "INVALID_DATA_VALIDATION_POLICY",
      "Data validation policy must be an ordinary object.",
      "dataValidation.policy",
    );
  }

  validateRequiredString(
    value.id,
    "dataValidation.policy.id",
  );

  validateVersion(
    value.version,
    "dataValidation.policy.version",
  );

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "dataValidation.policy.reference",
    );
  }

  if (
    value.schemaId !== undefined
  ) {
    validateRequiredString(
      value.schemaId,
      "dataValidation.policy.schemaId",
    );
  }
}


/**
 * Validate source snapshot.
 */
function validateSource(
  value:
    unknown,
): asserts value is DataValidationSource {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw validationError(
      "INVALID_DATA_VALIDATION_SOURCE",
      "Data validation source must be an ordinary object.",
      "dataValidation.source",
    );
  }

  validateRequiredString(
    value.id,
    "dataValidation.source.id",
  );

  if (
    !isDataSourceKind(
      value.kind,
    )
  ) {
    throw validationError(
      "INVALID_DATA_VALIDATION_SOURCE_KIND",
      "Data validation source has an unsupported kind.",
      "dataValidation.source.kind",
    );
  }

  if (
    value.kind === "unknown"
    && value.reference === undefined
  ) {
    throw validationError(
      "UNKNOWN_DATA_SOURCE_WITHOUT_REFERENCE",
      "Unknown data source requires an explicit reference.",
      "dataValidation.source.reference",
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
        `dataValidation.source.${name}`,
      );
    }
  }
}


/**
 * Validate check collection.
 */
function validateChecks(
  value:
    unknown,
): asserts value is readonly DataValidationCheck[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw validationError(
      "INVALID_DATA_VALIDATION_CHECKS",
      "Data validation checks must be an array.",
      "dataValidation.checks",
    );
  }

  const ids:
    string[] = [];

  for (
    const check
    of value
  ) {
    if (
      !isOrdinaryRecord(
        check,
      )
    ) {
      throw validationError(
        "INVALID_DATA_VALIDATION_CHECK",
        "Data validation check must be an ordinary object.",
        "dataValidation.checks",
      );
    }

    validateRequiredString(
      check.id,
      "dataValidation.checks.id",
    );

    validateRequiredString(
      check.name,
      "dataValidation.checks.name",
    );

    if (
      !isDataValidationCheckOutcome(
        check.outcome,
      )
    ) {
      throw validationError(
        "INVALID_DATA_VALIDATION_CHECK_OUTCOME",
        "Validation check has an unsupported outcome.",
        "dataValidation.checks.outcome",
      );
    }

    if (
      check.path !== undefined
    ) {
      validateRequiredString(
        check.path,
        "dataValidation.checks.path",
      );
    }

    validateStringCollection(
      check.issueIds,
      "dataValidation.checks.issueIds",
    );

    validateStringCollection(
      check.evidenceIds,
      "dataValidation.checks.evidenceIds",
    );

    validateStringCollection(
      check.unknowns,
      "dataValidation.checks.unknowns",
    );

    validateStringCollection(
      check.conflicts,
      "dataValidation.checks.conflicts",
    );

    if (
      check.outcome === "unknown"
      && check.unknowns.length === 0
      && check.conflicts.length === 0
    ) {
      throw validationError(
        "UNKNOWN_CHECK_WITHOUT_UNRESOLVED_STRUCTURE",
        "Unknown validation check requires an unknown or conflict.",
        "dataValidation.checks",
      );
    }

    ids.push(
      check.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "dataValidation.checks",
  );
}


/**
 * Validate issue collection.
 */
function validateIssues(
  value:
    unknown,
): asserts value is readonly CanonicalDataValidationIssue[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw validationError(
      "INVALID_DATA_VALIDATION_ISSUES",
      "Data validation issues must be an array.",
      "dataValidation.issues",
    );
  }

  const ids:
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
      throw validationError(
        "INVALID_DATA_VALIDATION_ISSUE",
        "Data validation issue must be an ordinary object.",
        "dataValidation.issues",
      );
    }

    validateRequiredString(
      issue.id,
      "dataValidation.issues.id",
    );

    validateStructuralName(
      issue.code,
      "dataValidation.issues.code",
    );

    validateRequiredString(
      issue.message,
      "dataValidation.issues.message",
    );

    if (
      !isDataValidationIssueSeverity(
        issue.severity,
      )
    ) {
      throw validationError(
        "INVALID_DATA_VALIDATION_ISSUE_SEVERITY",
        "Validation issue has an unsupported severity.",
        "dataValidation.issues.severity",
      );
    }

    if (
      !isDataValidationIssueCategory(
        issue.category,
      )
    ) {
      throw validationError(
        "INVALID_DATA_VALIDATION_ISSUE_CATEGORY",
        "Validation issue has an unsupported category.",
        "dataValidation.issues.category",
      );
    }

    for (
      const [
        name,
        item,
      ]
      of [
        [
          "path",
          issue.path,
        ],
        [
          "checkId",
          issue.checkId,
        ],
        [
          "expected",
          issue.expected,
        ],
        [
          "observed",
          issue.observed,
        ],
      ] as const
    ) {
      if (
        item !== undefined
      ) {
        validateRequiredString(
          item,
          `dataValidation.issues.${name}`,
        );
      }
    }

    validateStringCollection(
      issue.evidenceIds,
      "dataValidation.issues.evidenceIds",
    );

    validateStringCollection(
      issue.unknowns,
      "dataValidation.issues.unknowns",
    );

    validateStringCollection(
      issue.conflicts,
      "dataValidation.issues.conflicts",
    );

    if (
      (
        issue.severity === "unknown"
        || issue.category === "unknown"
      )
      && issue.unknowns.length === 0
      && issue.conflicts.length === 0
    ) {
      throw validationError(
        "UNKNOWN_ISSUE_WITHOUT_UNRESOLVED_STRUCTURE",
        "Unknown issue structure requires an unknown or conflict.",
        "dataValidation.issues",
      );
    }

    ids.push(
      issue.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "dataValidation.issues",
  );
}


/**
 * Validate declared transformations.
 */
function validateTransformations(
  value:
    unknown,
): asserts value is readonly DataValidationTransformation[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw validationError(
      "INVALID_DATA_VALIDATION_TRANSFORMATIONS",
      "Data validation transformations must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const transformation
    of value
  ) {
    if (
      !isOrdinaryRecord(
        transformation,
      )
    ) {
      throw validationError(
        "INVALID_DATA_VALIDATION_TRANSFORMATION",
        "Data validation transformation must be an ordinary object.",
      );
    }

    validateRequiredString(
      transformation.id,
      "dataValidation.transformations.id",
    );

    if (
      transformation.kind
      !== "normalization"
      && transformation.kind
      !== "coercion"
      && transformation.kind
      !== "projection"
      && transformation.kind
      !== "default"
      && transformation.kind
      !== "redaction"
      && transformation.kind
      !== "custom"
    ) {
      throw validationError(
        "INVALID_DATA_VALIDATION_TRANSFORMATION_KIND",
        "Validation transformation has an unsupported kind.",
      );
    }

    validateRequiredString(
      transformation.description,
      "dataValidation.transformations.description",
    );

    if (
      transformation.path !== undefined
    ) {
      validateRequiredString(
        transformation.path,
        "dataValidation.transformations.path",
      );
    }

    validateStringCollection(
      transformation.evidenceIds,
      "dataValidation.transformations.evidenceIds",
    );

    ids.push(
      transformation.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "dataValidation.transformations",
  );
}


/**
 * Validate cross-field semantics.
 */
function validateValidationSemantics<
  TValidated,
>(
  validation:
    DataValidation<
      TValidated
    >,
): void {
  const checkIds =
    new Set(
      validation.checks.map(
        check =>
          check.id,
      ),
    );

  const issueIds =
    new Set(
      validation.issues.map(
        issue =>
          issue.id,
      ),
    );

  const unknownIssueIds =
    validation.checks
      .flatMap(
        check =>
          check.issueIds,
      )
      .filter(
        issueId =>
          !issueIds.has(
            issueId,
          ),
      );

  if (
    unknownIssueIds.length > 0
  ) {
    throw validationError(
      "CHECK_REFERENCES_UNKNOWN_ISSUE",
      "Validation check references an undeclared issue.",
      "dataValidation.checks.issueIds",
    );
  }

  const unknownCheckIds =
    validation.issues
      .flatMap(
        issue =>
          issue.checkId
          !== undefined
            ? [
                issue.checkId,
              ]
            : [],
      )
      .filter(
        checkId =>
          !checkIds.has(
            checkId,
          ),
      );

  if (
    unknownCheckIds.length > 0
  ) {
    throw validationError(
      "ISSUE_REFERENCES_UNKNOWN_CHECK",
      "Validation issue references an undeclared check.",
      "dataValidation.issues.checkId",
    );
  }

  if (
    validation.outcome === "valid"
  ) {
    if (
      validation.checks.some(
        check =>
          check.outcome === "failed"
          || check.outcome === "unknown",
      )
    ) {
      throw validationError(
        "VALID_RESULT_WITH_UNRESOLVED_CHECK",
        "Valid result cannot contain failed or unknown checks.",
        "dataValidation.checks",
      );
    }

    if (
      validation.issues.some(
        issue =>
          issue.severity === "error"
          || issue.severity === "critical"
          || issue.severity === "unknown",
      )
    ) {
      throw validationError(
        "VALID_RESULT_WITH_BLOCKING_ISSUE",
        "Valid result cannot contain blocking or unknown issues.",
        "dataValidation.issues",
      );
    }

    if (
      validation.unknowns.length > 0
      || validation.conflicts.length > 0
    ) {
      throw validationError(
        "VALID_RESULT_WITH_UNRESOLVED_STRUCTURE",
        "Valid result cannot retain unknowns or conflicts.",
        "dataValidation",
      );
    }
  }

  if (
    validation.outcome === "invalid"
    && validation.issues.length === 0
    && !validation.checks.some(
      check =>
        check.outcome === "failed",
    )
  ) {
    throw validationError(
      "INVALID_RESULT_WITHOUT_BASIS",
      "Invalid result requires a failed check or validation issue.",
      "dataValidation",
    );
  }

  if (
    validation.outcome === "deferred"
    && validation.unknowns.length === 0
    && validation.conflicts.length === 0
    && !validation.checks.some(
      check =>
        check.outcome === "unknown",
    )
  ) {
    throw validationError(
      "DEFERRED_VALIDATION_WITHOUT_UNKNOWN",
      "Deferred validation requires explicit unresolved structure.",
      "dataValidation",
    );
  }

  if (
    validation.supersedes.includes(
      validation.id,
    )
    || validation.supersededBy
      .includes(
        validation.id,
      )
  ) {
    throw validationError(
      "SELF_SUPERSESSION",
      "Data validation cannot supersede itself.",
      "dataValidation",
    );
  }

  assertNoOverlap(
    validation.supersedes,
    validation.supersededBy,
    "Data validation cannot both supersede and be superseded by the same record.",
    "dataValidation",
  );

  if (
    validation.status === "superseded"
    && validation.supersededBy.length
    === 0
  ) {
    throw validationError(
      "SUPERSEDED_VALIDATION_WITHOUT_SUCCESSOR",
      "Superseded validation must identify a successor.",
      "dataValidation.supersededBy",
    );
  }

  if (
    validation.status !== "superseded"
    && validation.supersededBy.length
    > 0
  ) {
    throw validationError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only superseded validation may identify a successor.",
      "dataValidation.status",
    );
  }
}


/**
 * Validate adapter decision.
 */
function validateDecision<
  TValidated,
>(
  value:
    DataValidationDecision<
      TValidated
    >,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw validationError(
      "INVALID_DATA_VALIDATION_DECISION",
      "Data validation decision must be an ordinary object.",
    );
  }

  assertDataValidation<
    TValidated
  >(
    value.validation,
  );

  validateStringCollection(
    value.evidenceIds,
    "dataValidationDecision.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "dataValidationDecision.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "dataValidationDecision.conflicts",
  );

  if (
    value.status
    !== value.validation.outcome
  ) {
    throw validationError(
      "VALIDATION_DECISION_OUTCOME_MISMATCH",
      "Validation decision and validation record outcomes disagree.",
    );
  }
}


/**
 * Validate service request.
 */
function validateServiceRequest<
  TIngested,
>(
  request:
    DataValidateRequest<
      TIngested
    >,
): void {
  if (
    !isOrdinaryRecord(
      request,
    )
  ) {
    throw validationError(
      "INVALID_DATA_VALIDATION_REQUEST",
      "Data validation request must be an ordinary object.",
    );
  }

  validateRequiredString(
    request.requestId,
    "dataValidateRequest.requestId",
  );

  validateSource(
    request.source,
  );

  validateRequiredString(
    request.dataId,
    "dataValidateRequest.dataId",
  );

  if (
    !Object.prototype
      .hasOwnProperty
      .call(
        request,
        "data",
      )
  ) {
    throw validationError(
      "MISSING_DATA_VALIDATION_INPUT",
      "Data validation request requires explicit data.",
    );
  }

  if (
    request.contextId !== undefined
  ) {
    validateRequiredString(
      request.contextId,
      "dataValidateRequest.contextId",
    );
  }

  if (
    request.operationId !== undefined
  ) {
    validateRequiredString(
      request.operationId,
      "dataValidateRequest.operationId",
    );
  }
}


/**
 * Normalize factory input for validation.
 */
function normalizeChecks(
  checks:
    readonly CreateDataValidationCheckInput[],
): readonly DataValidationCheck[] {
  return checks.map(
    check => ({
      id:
        check.id,

      name:
        check.name,

      outcome:
        check.outcome,

      ...(check.path !== undefined
        ? {
            path:
              check.path,
          }
        : {}),

      issueIds:
        check.issueIds
        ?? [],

      evidenceIds:
        check.evidenceIds
        ?? [],

      unknowns:
        check.unknowns
        ?? [],

      conflicts:
        check.conflicts
        ?? [],
    }),
  );
}


function normalizeIssues(
  issues:
    readonly CreateDataValidationIssueInput[],
): readonly CanonicalDataValidationIssue[] {
  return issues.map(
    issue => ({
      id:
        issue.id,

      code:
        issue.code,

      message:
        issue.message,

      severity:
        issue.severity,

      category:
        issue.category,

      ...(issue.path !== undefined
        ? {
            path:
              issue.path,
          }
        : {}),

      ...(issue.checkId !== undefined
        ? {
            checkId:
              issue.checkId,
          }
        : {}),

      ...(issue.expected !== undefined
        ? {
            expected:
              issue.expected,
          }
        : {}),

      ...(issue.observed !== undefined
        ? {
            observed:
              issue.observed,
          }
        : {}),

      evidenceIds:
        issue.evidenceIds
        ?? [],

      unknowns:
        issue.unknowns
        ?? [],

      conflicts:
        issue.conflicts
        ?? [],
    }),
  );
}


function normalizeTransformations(
  transformations:
    readonly CreateDataValidationTransformationInput[],
): readonly DataValidationTransformation[] {
  return transformations.map(
    transformation => ({
      id:
        transformation.id,

      kind:
        transformation.kind,

      description:
        transformation.description,

      ...(transformation.path
        !== undefined
        ? {
            path:
              transformation.path,
          }
        : {}),

      evidenceIds:
        transformation.evidenceIds
        ?? [],
    }),
  );
}


/**
 * Freeze source metadata.
 */
function freezeSource(
  source:
    DataSource,
): DataValidationSource {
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
 * Freeze policy metadata.
 */
function freezePolicy(
  policy:
    DataValidationPolicy,
): DataValidationPolicy {
  return Object.freeze({
    id:
      policy.id,

    version:
      policy.version,

    ...(policy.reference
      !== undefined
      ? {
          reference:
            policy.reference,
        }
      : {}),

    ...(policy.schemaId
      !== undefined
      ? {
          schemaId:
            policy.schemaId,
        }
      : {}),
  });
}


/**
 * Validate and freeze attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is DataValidationAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw validationError(
      "INVALID_DATA_VALIDATION_ATTRIBUTION",
      "Data validation attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "dataValidation.attribution.observerContextId",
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
        `dataValidation.attribution.${name}`,
      );
    }
  }
}


function freezeAttribution(
  value:
    DataValidationAttribution,
): DataValidationAttribution {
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
 * Validation structural failure vocabulary.
 *
 * Invalid and deferred outcomes are ordinary validation results.
 */
export type DataValidationErrorCode =
  | "INVALID_DATA_VALIDATION_INPUT"
  | "INVALID_DATA_VALIDATION"
  | "INVALID_DATA_VALIDATION_TYPE"
  | "INVALID_DATA_VALIDATION_STATUS"
  | "INVALID_DATA_VALIDATION_OUTCOME"
  | "INVALID_DATA_VALIDATION_SOURCE"
  | "INVALID_DATA_VALIDATION_SOURCE_KIND"
  | "UNKNOWN_DATA_SOURCE_WITHOUT_REFERENCE"
  | "INVALID_DATA_VALIDATION_POLICY"
  | "INVALID_DATA_VALIDATION_CHECKS"
  | "INVALID_DATA_VALIDATION_CHECK"
  | "INVALID_DATA_VALIDATION_CHECK_OUTCOME"
  | "UNKNOWN_CHECK_WITHOUT_UNRESOLVED_STRUCTURE"
  | "INVALID_DATA_VALIDATION_ISSUES"
  | "INVALID_DATA_VALIDATION_ISSUE"
  | "INVALID_DATA_VALIDATION_ISSUE_SEVERITY"
  | "INVALID_DATA_VALIDATION_ISSUE_CATEGORY"
  | "UNKNOWN_ISSUE_WITHOUT_UNRESOLVED_STRUCTURE"
  | "INVALID_DATA_VALIDATION_TRANSFORMATIONS"
  | "INVALID_DATA_VALIDATION_TRANSFORMATION"
  | "INVALID_DATA_VALIDATION_TRANSFORMATION_KIND"
  | "MISSING_VALIDATED_DATA"
  | "VALID_DATA_WITH_STOP_REASON"
  | "STOPPED_VALIDATION_WITH_VALIDATED_DATA"
  | "CHECK_REFERENCES_UNKNOWN_ISSUE"
  | "ISSUE_REFERENCES_UNKNOWN_CHECK"
  | "VALID_RESULT_WITH_UNRESOLVED_CHECK"
  | "VALID_RESULT_WITH_BLOCKING_ISSUE"
  | "VALID_RESULT_WITH_UNRESOLVED_STRUCTURE"
  | "INVALID_RESULT_WITHOUT_BASIS"
  | "DEFERRED_VALIDATION_WITHOUT_UNKNOWN"
  | "INACTIVE_VALIDATION_RESULT"
  | "INVALID_DATA_VALIDATION_ADAPTER"
  | "INVALID_DATA_VALIDATION_DECISION"
  | "VALIDATION_DECISION_OUTCOME_MISMATCH"
  | "VALIDATION_REQUEST_MISMATCH"
  | "VALIDATION_SOURCE_DATA_MISMATCH"
  | "INVALID_DATA_VALIDATION_REQUEST"
  | "MISSING_DATA_VALIDATION_INPUT"
  | "INVALID_DATA_VALIDATION_ATTRIBUTION"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_VALIDATION_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "INVALID_DATA_VALIDATION_VERSION"
  | "INVALID_DATA_VALIDATION_TIMESTAMP"
  | "INVALID_DATA_VALIDATION_VALUE"
  | "DUPLICATE_DATA_VALIDATION_VALUE"
  | "OVERLAPPING_DATA_VALIDATION_VALUES";


export interface DataValidationErrorOptions {
  readonly code:
    DataValidationErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical validation structural failure.
 */
export class DataValidationError
  extends Error {

  readonly code:
    DataValidationErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      DataValidationErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "DataValidationError";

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


function validationError(
  code:
    DataValidationErrorCode,

  message:
    string,

  path?:
    string,
): DataValidationError {
  return new DataValidationError({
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
 * Shared structural helpers.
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
    throw validationError(
      "INVALID_DATA_VALIDATION_VALUE",
      `${path} contains unsupported characters.`,
      path,
    );
  }
}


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
    throw validationError(
      "INVALID_DATA_VALIDATION_VERSION",
      `${path} must use semantic version structure.`,
      path,
    );
  }
}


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
    throw validationError(
      "INVALID_DATA_VALIDATION_VALUE",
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
    throw validationError(
      "INVALID_DATA_VALIDATION_VALUE",
      `${path} cannot be empty.`,
      path,
    );
  }
}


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
    throw validationError(
      "INVALID_DATA_VALIDATION_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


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
      throw validationError(
        "DUPLICATE_DATA_VALIDATION_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
    );
  }
}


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
    throw validationError(
      "OVERLAPPING_DATA_VALIDATION_VALUES",
      message,
      path,
    );
  }
}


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


function frozenStrings(
  values:
    readonly string[],
): readonly string[] {
  return Object.freeze([
    ...values,
  ]);
}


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
 * Freeze ordinary validation-owned structure.
 *
 * Non-ordinary provider-owned data objects are retained without
 * pretending to clone or normalize them.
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
