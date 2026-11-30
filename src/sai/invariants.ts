/**
 * NIMMS / SAI
 * Kernel invariants.
 *
 * Invariants describe structural properties that must remain true
 * independently of:
 *
 *   - transport;
 *   - deployment environment;
 *   - persistence provider;
 *   - model provider;
 *   - tool provider;
 *   - observer implementation;
 *   - application workflow.
 *
 * This module provides:
 *
 *   - the canonical invariant vocabulary;
 *   - reusable invariant-check contracts;
 *   - default request/result invariant checks;
 *   - extension checks for operator-specific contracts;
 *   - fail-closed invariant assertion;
 *   - bounded invariant errors.
 *
 * It does NOT:
 *
 *   - authenticate identities;
 *   - grant authority;
 *   - classify risk;
 *   - approve consequences;
 *   - evaluate operator-specific semantics;
 *   - persist records;
 *   - manufacture evidence;
 *   - manufacture lineage;
 *   - convert uncertainty into failure;
 *   - convert successful execution into truth.
 *
 * Core invariants:
 *
 *   identity           != authority
 *   authority          != risk approval
 *   correlation        != lineage
 *   declaration        != verification
 *   execution success  != epistemic truth
 *   output record      != persisted record
 *   parent reference   != causal proof
 *   inconclusive       != runtime failure
 *   rejected           != erased
 *   superseded         != deleted
 */

import type {
  SaiKernelRequest,
  SaiKernelResult,
} from "./kernel";


/**
 * Canonical SAI invariant identifiers.
 *
 * These identifiers are stable diagnostic vocabulary. They should not
 * be generated dynamically from human-readable messages.
 */
export type SaiInvariant =
  | "request.identity"
  | "request.operator"
  | "context.identity"
  | "context.correlation"
  | "context.parent"
  | "context.objective"
  | "context.regime"
  | "context.evidence"
  | "context.time"
  | "admission.authority"
  | "admission.risk"
  | "admission.review"
  | "admission.time"
  | "inputs.identity"
  | "inputs.evidence-boundary"
  | "result.identity"
  | "result.status"
  | "result.time"
  | "result.consumption"
  | "result.output-identity"
  | "result.output-parentage"
  | "result.output-evidence"
  | "result.epistemic-boundary"
  | "result.rejection"
  | "result.uncertainty"
  | "kernel.model-independence";


/**
 * Stage at which an invariant applies.
 */
export type SaiInvariantStage =
  | "request"
  | "result"
  | "request-and-result";


/**
 * Severity of an invariant result.
 *
 * `error`
 *     The request/result cannot safely cross the kernel boundary.
 *
 * `warning`
 *     The structure remains admissible but preserves a condition that
 *     should be visible to callers.
 *
 * Default kernel invariants currently fail only with `error`.
 * Operator-specific checks may report warnings.
 */
export type SaiInvariantSeverity =
  | "error"
  | "warning";


/**
 * Input supplied to one invariant check.
 *
 * A result is optional because request invariants are evaluated before
 * execution.
 */
export interface SaiInvariantInput<
  TInput = unknown,
  TOutput = unknown,
> {
  readonly request:
    SaiKernelRequest<TInput>;

  readonly result?:
    SaiKernelResult<TOutput>;
}


/**
 * Result of one invariant check.
 */
export interface SaiInvariantResult {
  readonly invariant:
    SaiInvariant | string;

  readonly stage:
    SaiInvariantStage;

  readonly valid:
    boolean;

  readonly severity:
    SaiInvariantSeverity;

  readonly code:
    string;

  readonly message:
    string;

  /**
   * Bounded structural location associated with the result.
   *
   * Examples:
   *
   *   request.context.objective.scope
   *   request.admission.authority.subject
   *   result.outputRecords[0].evidenceIds
   */
  readonly path?:
    string;

  /**
   * Identifiers relevant to the failure.
   *
   * Rejected content and arbitrary input values are deliberately not
   * retained here.
   */
  readonly identifiers?:
    readonly string[];
}


/**
 * Reusable invariant check.
 */
export interface SaiInvariantCheck<
  TInput = unknown,
  TOutput = unknown,
> {
  readonly invariant:
    SaiInvariant | string;

  readonly stage:
    SaiInvariantStage;

  check(
    input:
      SaiInvariantInput<
        TInput,
        TOutput
      >,
  ):
    | SaiInvariantResult
    | readonly SaiInvariantResult[];
}


/**
 * Options for invariant assertion.
 */
export interface SaiInvariantOptions {
  /**
   * Additional operator/application checks.
   *
   * These run after the canonical kernel checks.
   */
  readonly checks?:
    readonly SaiInvariantCheck[];

  /**
   * Whether warnings should fail assertion.
   *
   * Defaults to false.
   */
  readonly rejectWarnings?:
    boolean;

  /**
   * Limit the number of failures retained by SaiInvariantError.
   *
   * Defaults to 32.
   */
  readonly maximumFailures?:
    number;
}


/**
 * Canonical invariant-check result collection.
 */
export interface SaiInvariantReport {
  readonly valid:
    boolean;

  readonly results:
    readonly SaiInvariantResult[];

  readonly failures:
    readonly SaiInvariantResult[];

  readonly warnings:
    readonly SaiInvariantResult[];
}


/**
 * Assert canonical SAI invariants.
 *
 * Returns an immutable report when every required invariant holds.
 *
 * Throws SaiInvariantError when:
 *
 *   - any error-severity invariant fails; or
 *   - rejectWarnings=true and a warning fails.
 */
export function assertSaiInvariants<
  TInput = unknown,
  TOutput = unknown,
>(
  request:
    SaiKernelRequest<TInput>,

  result?:
    SaiKernelResult<TOutput>,

  options:
    SaiInvariantOptions = {},
): SaiInvariantReport {
  const maximumFailures =
    options.maximumFailures
    ?? 32;

  validateMaximumFailures(
    maximumFailures,
  );

  const input:
    SaiInvariantInput<
      TInput,
      TOutput
    > =
    Object.freeze({
      request,
      ...(result !== undefined
        ? {
            result,
          }
        : {}),
    });

  const results: SaiInvariantResult[] = [];

  for (
    const check
    of DEFAULT_SAI_INVARIANT_CHECKS
  ) {
    results.push(
      ...runCheck(
        check,
        input,
      ),
    );
  }

  for (
    const check
    of options.checks
    ?? []
  ) {
    validateCheck(
      check,
    );

    results.push(
      ...runCheck(
        check,
        input,
      ),
    );
  }

  const failures =
    results.filter(
      item =>
        !item.valid
        && item.severity
        === "error",
    );

  const warnings =
    results.filter(
      item =>
        !item.valid
        && item.severity
        === "warning",
    );

  const rejected =
    options.rejectWarnings
      ? [
          ...failures,
          ...warnings,
        ]
      : failures;

  const report: SaiInvariantReport =
    deepFreeze({
      valid:
        rejected.length === 0,

      results:
        Object.freeze([
          ...results,
        ]),

      failures:
        Object.freeze([
          ...failures,
        ]),

      warnings:
        Object.freeze([
          ...warnings,
        ]),
    });

  if (
    rejected.length > 0
  ) {
    throw new SaiInvariantError({
      requestId:
        request.id,

      operator:
        stringValue(
          request.operator,
        ),

      contextId:
        stringValue(
          request.context?.id,
        ),

      failures:
        rejected.slice(
          0,
          maximumFailures,
        ),

      totalFailures:
        rejected.length,
    });
  }

  return report;
}


/**
 * Evaluate invariants without throwing.
 *
 * Configuration errors still throw because they represent broken
 * invariant registration rather than an invalid structural value.
 */
export function checkSaiInvariants<
  TInput = unknown,
  TOutput = unknown,
>(
  request:
    SaiKernelRequest<TInput>,

  result?:
    SaiKernelResult<TOutput>,

  options:
    SaiInvariantOptions = {},
): SaiInvariantReport {
  try {
    return assertSaiInvariants(
      request,
      result,
      options,
    );
  } catch (
    error: unknown
  ) {
    if (
      !(
        error instanceof
        SaiInvariantError
      )
    ) {
      throw error;
    }

    return deepFreeze({
      valid:
        false,

      results:
        error.failures,

      failures:
        error.failures.filter(
          failure =>
            failure.severity
            === "error",
        ),

      warnings:
        error.failures.filter(
          failure =>
            failure.severity
            === "warning",
        ),
    });
  }
}


/**
 * Canonical request/result checks.
 */
export const DEFAULT_SAI_INVARIANT_CHECKS:
  readonly SaiInvariantCheck[] =
  Object.freeze([
    createRequestIdentityCheck(),
    createOperatorCheck(),
    createContextIdentityCheck(),
    createCorrelationCheck(),
    createContextParentCheck(),
    createObjectiveCheck(),
    createRegimeCheck(),
    createEvidenceCheck(),
    createContextTimeCheck(),
    createAuthorityCheck(),
    createRiskCheck(),
    createReviewCheck(),
    createAdmissionTimeCheck(),
    createInputIdentityCheck(),
    createInputEvidenceBoundaryCheck(),
    createResultIdentityCheck(),
    createResultStatusCheck(),
    createResultTimeCheck(),
    createResultConsumptionCheck(),
    createOutputIdentityCheck(),
    createOutputParentageCheck(),
    createOutputEvidenceCheck(),
    createEpistemicBoundaryCheck(),
    createRejectionCheck(),
    createUncertaintyCheck(),
    createModelIndependenceCheck(),
  ]);


/**
 * Request identity must be explicit.
 */
function createRequestIdentityCheck():
  SaiInvariantCheck {
  return createCheck(
    "request.identity",
    "request",

    ({ request }) => {
      return requiredStringResult(
        "request.identity",
        "request",
        "REQUEST_ID_REQUIRED",
        "Kernel request identifier is required.",
        "request.id",
        request?.id,
      );
    },
  );
}


/**
 * Operator must belong to the canonical kernel vocabulary.
 */
function createOperatorCheck():
  SaiInvariantCheck {
  return createCheck(
    "request.operator",
    "request",

    ({ request }) => {
      const valid =
        isCanonicalOperator(
          request?.operator,
        );

      return result({
        invariant:
          "request.operator",

        stage:
          "request",

        valid,

        code:
          valid
            ? "OPERATOR_VALID"
            : "OPERATOR_INVALID",

        message:
          valid
            ? "Kernel operator is canonical."
            : "Kernel request names an operator outside the canonical SAI vocabulary.",

        path:
          "request.operator",
      });
    },
  );
}


/**
 * Context identity must be explicit and distinct from request identity.
 *
 * Equal identifiers would collapse two different structural layers.
 */
function createContextIdentityCheck():
  SaiInvariantCheck {
  return createCheck(
    "context.identity",
    "request",

    ({ request }) => {
      const contextId =
        request?.context?.id;

      if (
        !isRequiredString(
          contextId,
        )
      ) {
        return result({
          invariant:
            "context.identity",

          stage:
            "request",

          valid:
            false,

          code:
            "CONTEXT_ID_REQUIRED",

          message:
            "Kernel context identifier is required.",

          path:
            "request.context.id",
        });
      }

      const distinct =
        contextId
        !== request.id;

      return result({
        invariant:
          "context.identity",

        stage:
          "request",

        valid:
          distinct,

        code:
          distinct
            ? "CONTEXT_ID_VALID"
            : "CONTEXT_ID_COLLISION",

        message:
          distinct
            ? "Request and context identities remain distinct."
            : "Kernel request and context identifiers must remain distinct.",

        path:
          "request.context.id",

        identifiers:
          distinct
            ? undefined
            : [
                contextId,
              ],
      });
    },
  );
}


/**
 * Correlation is bounded runtime metadata, not identity or lineage.
 */
function createCorrelationCheck():
  SaiInvariantCheck {
  return createCheck(
    "context.correlation",
    "request",

    ({ request }) => {
      const correlationId =
        request?.context
          ?.correlationId;

      const valid =
        typeof correlationId
        === "string"
        && correlationId.length > 0
        && correlationId.length <= 128
        && /^[A-Za-z0-9._:-]+$/.test(
          correlationId,
        );

      if (
        !valid
      ) {
        return result({
          invariant:
            "context.correlation",

          stage:
            "request",

          valid:
            false,

          code:
            "CORRELATION_INVALID",

          message:
            "Kernel correlation identifier is invalid.",

          path:
            "request.context.correlationId",
        });
      }

      const identityCollision =
        correlationId
        === request.id
        || correlationId
        === request.context.id;

      return result({
        invariant:
          "context.correlation",

        stage:
          "request",

        valid:
          !identityCollision,

        code:
          identityCollision
            ? "CORRELATION_IDENTITY_COLLISION"
            : "CORRELATION_VALID",

        message:
          identityCollision
            ? "Correlation cannot substitute for request or context identity."
            : "Correlation remains distinct from structural identity.",

        path:
          "request.context.correlationId",

        identifiers:
          identityCollision
            ? [
                correlationId,
              ]
            : undefined,
      });
    },
  );
}


/**
 * Context parentage must not be self-referential.
 */
function createContextParentCheck():
  SaiInvariantCheck {
  return createCheck(
    "context.parent",
    "request",

    ({ request }) => {
      const parent =
        request?.context
          ?.parentContextId;

      const valid =
        parent === undefined
        || (
          isRequiredString(
            parent,
          )
          && parent
          !== request.context.id
        );

      return result({
        invariant:
          "context.parent",

        stage:
          "request",

        valid,

        code:
          valid
            ? "CONTEXT_PARENT_VALID"
            : "CONTEXT_SELF_PARENT",

        message:
          valid
            ? "Context parentage is structurally valid."
            : "A context cannot be its own parent.",

        path:
          "request.context.parentContextId",

        identifiers:
          !valid
          && typeof parent
          === "string"
            ? [
                parent,
              ]
            : undefined,
      });
    },
  );
}


/**
 * Objective scope and exclusions must be explicit and disjoint.
 */
function createObjectiveCheck():
  SaiInvariantCheck {
  return createCheck(
    "context.objective",
    "request",

    ({ request }) => {
      const objective =
        request?.context
          ?.objective;

      if (
        !isRequiredString(
          objective?.id,
        )
        || !isRequiredString(
          objective?.description,
        )
      ) {
        return result({
          invariant:
            "context.objective",

          stage:
            "request",

          valid:
            false,

          code:
            "OBJECTIVE_REQUIRED",

          message:
            "Kernel objective requires an identifier and description.",

          path:
            "request.context.objective",
        });
      }

      const scope =
        readStringArray(
          objective.scope,
        );

      const outOfScope =
        readStringArray(
          objective.outOfScope,
        );

      const duplicates = [
        ...duplicateValues(
          scope,
        ),
        ...duplicateValues(
          outOfScope,
        ),
      ];

      const overlap =
        overlappingValues(
          scope,
          outOfScope,
        );

      const invalid = [
        ...duplicates,
        ...overlap,
      ];

      return result({
        invariant:
          "context.objective",

        stage:
          "request",

        valid:
          invalid.length === 0,

        code:
          invalid.length === 0
            ? "OBJECTIVE_VALID"
            : "OBJECTIVE_BOUNDARY_INVALID",

        message:
          invalid.length === 0
            ? "Objective scope is explicit and disjoint."
            : "Objective scope contains duplicates or overlaps its exclusions.",

        path:
          "request.context.objective",

        identifiers:
          invalid,
      });
    },
  );
}


/**
 * The kernel requires a complete effective regime.
 */
function createRegimeCheck():
  SaiInvariantCheck {
  return createCheck(
    "context.regime",
    "request",

    ({ request }) => {
      const regime =
        request?.context?.regime;

      const valid =
        isRequiredString(
          regime?.id,
        )
        && typeof regime?.rtt
        === "boolean"
        && isOneOf(
          regime?.coherence,
          [
            "declared",
            "derived",
            "unknown",
          ],
        )
        && isOneOf(
          regime?.drift,
          [
            "bounded",
            "unbounded",
            "unknown",
          ],
        )
        && isOneOf(
          regime?.paradox,
          [
            "structural",
            "operational",
            "none",
            "unknown",
          ],
        )
        && isPrimitiveRecord(
          regime?.dimensions,
        );

      return result({
        invariant:
          "context.regime",

        stage:
          "request",

        valid,

        code:
          valid
            ? "REGIME_COMPLETE"
            : "REGIME_INCOMPLETE",

        message:
          valid
            ? "Kernel request carries a complete effective regime."
            : "Kernel request does not carry a complete effective regime.",

        path:
          "request.context.regime",
      });
    },
  );
}


/**
 * Included and excluded evidence must remain disjoint.
 */
function createEvidenceCheck():
  SaiInvariantCheck {
  return createCheck(
    "context.evidence",
    "request",

    ({ request }) => {
      const evidence =
        request?.context
          ?.evidence;

      const included =
        readStringArray(
          evidence?.included,
        );

      const excluded =
        readStringArray(
          evidence?.excluded,
        );

      const domains =
        readStringArray(
          evidence?.permittedDomains,
        );

      const invalid = [
        ...duplicateValues(
          included,
        ),
        ...duplicateValues(
          excluded,
        ),
        ...duplicateValues(
          domains,
        ),
        ...overlappingValues(
          included,
          excluded,
        ),
      ];

      const valid =
        typeof evidence?.closed
        === "boolean"
        && invalid.length === 0;

      return result({
        invariant:
          "context.evidence",

        stage:
          "request",

        valid,

        code:
          valid
            ? "EVIDENCE_BOUNDARY_VALID"
            : "EVIDENCE_BOUNDARY_INVALID",

        message:
          valid
            ? "Evidence boundary is explicit and disjoint."
            : "Evidence boundary contains duplicates, overlap, or an invalid closure declaration.",

        path:
          "request.context.evidence",

        identifiers:
          invalid,
      });
    },
  );
}


/**
 * Context receipt cannot follow request creation.
 */
function createContextTimeCheck():
  SaiInvariantCheck {
  return createCheck(
    "context.time",
    "request",

    ({ request }) => {
      const received =
        parseTimestamp(
          request?.context
            ?.receivedAt,
        );

      const requested =
        parseTimestamp(
          request?.requestedAt,
        );

      const valid =
        received !== null
        && requested !== null
        && received <= requested;

      return result({
        invariant:
          "context.time",

        stage:
          "request",

        valid,

        code:
          valid
            ? "CONTEXT_TIME_VALID"
            : "CONTEXT_TIME_INVALID",

        message:
          valid
            ? "Context receipt does not follow kernel request creation."
            : "Context receipt time is invalid or follows kernel request creation.",

        path:
          "request.context.receivedAt",
      });
    },
  );
}


/**
 * Authority must be explicitly verified for the context observer.
 */
function createAuthorityCheck():
  SaiInvariantCheck {
  return createCheck(
    "admission.authority",
    "request",

    ({ request }) => {
      const authority =
        request?.admission
          ?.authority;

      const valid =
        authority?.status
        === "verified"
        && isRequiredString(
          authority.subject,
        )
        && authority.subject
        === request?.context
          ?.observer?.id
        && isRequiredString(
          authority.verifier,
        )
        && isUniqueStringArray(
          authority.scopes,
        )
        && parseTimestamp(
          authority.verifiedAt,
        ) !== null;

      return result({
        invariant:
          "admission.authority",

        stage:
          "request",

        valid,

        code:
          valid
            ? "AUTHORITY_VERIFIED"
            : "AUTHORITY_INVALID",

        message:
          valid
            ? "Authority is explicitly verified for the context observer."
            : "Kernel authority admission is absent, invalid, or applies to another observer.",

        path:
          "request.admission.authority",
      });
    },
  );
}


/**
 * OpenRisk must explicitly allow the effective consequence.
 */
function createRiskCheck():
  SaiInvariantCheck {
  return createCheck(
    "admission.risk",
    "request",

    ({ request }) => {
      const risk =
        request?.admission?.risk;

      const valid =
        risk?.status === "allowed"
        && isConsequenceLevel(
          risk.declared,
        )
        && isConsequenceLevel(
          risk.effective,
        )
        && typeof risk.reversible
        === "boolean"
        && isRequiredString(
          risk.classifier,
        )
        && isUniqueStringArray(
          risk.surfaces,
        )
        && parseTimestamp(
          risk.classifiedAt,
        ) !== null;

      return result({
        invariant:
          "admission.risk",

        stage:
          "request",

        valid,

        code:
          valid
            ? "RISK_ALLOWED"
            : "RISK_INVALID",

        message:
          valid
            ? "OpenRisk explicitly allows the effective consequence."
            : "Kernel risk admission is absent, invalid, or not allowed.",

        path:
          "request.admission.risk",
      });
    },
  );
}


/**
 * Review admission must name the same review across authority and risk.
 */
function createReviewCheck():
  SaiInvariantCheck {
  return createCheck(
    "admission.review",
    "request",

    ({ request }) => {
      const authorityReview =
        request?.admission
          ?.authority?.reviewId;

      const riskReview =
        request?.admission
          ?.risk?.reviewId;

      const valid =
        riskReview === undefined
        || (
          isRequiredString(
            riskReview,
          )
          && authorityReview
          === riskReview
        );

      return result({
        invariant:
          "admission.review",

        stage:
          "request",

        valid,

        code:
          valid
            ? "REVIEW_ADMISSION_VALID"
            : "REVIEW_ADMISSION_MISMATCH",

        message:
          valid
            ? "Authority and risk review admissions are consistent."
            : "Authority and risk admissions do not identify the same review.",

        path:
          "request.admission",
      });
    },
  );
}


/**
 * Authority and risk decisions cannot postdate the request.
 */
function createAdmissionTimeCheck():
  SaiInvariantCheck {
  return createCheck(
    "admission.time",
    "request",

    ({ request }) => {
      const requested =
        parseTimestamp(
          request?.requestedAt,
        );

      const verified =
        parseTimestamp(
          request?.admission
            ?.authority
            ?.verifiedAt,
        );

      const classified =
        parseTimestamp(
          request?.admission
            ?.risk
            ?.classifiedAt,
        );

      const valid =
        requested !== null
        && verified !== null
        && classified !== null
        && verified <= requested
        && classified <= requested;

      return result({
        invariant:
          "admission.time",

        stage:
          "request",

        valid,

        code:
          valid
            ? "ADMISSION_TIME_VALID"
            : "ADMISSION_TIME_INVALID",

        message:
          valid
            ? "Authority and risk admissions precede kernel dispatch."
            : "Authority or risk admission time is invalid or follows kernel dispatch.",

        path:
          "request.admission",
      });
    },
  );
}


/**
 * Input references must be unique and typed.
 */
function createInputIdentityCheck():
  SaiInvariantCheck {
  return createCheck(
    "inputs.identity",
    "request",

    ({ request }) => {
      const records =
        Array.isArray(
          request?.inputRecords,
        )
          ? request.inputRecords
          : [];

      const identifiers =
        records.map(
          record =>
            record?.id,
        );

      const invalid =
        identifiers.filter(
          identifier =>
            !isRequiredString(
              identifier,
            ),
        );

      const duplicates =
        duplicateValues(
          identifiers.filter(
            (
              identifier,
            ): identifier is string =>
              isRequiredString(
                identifier,
              ),
          ),
        );

      const invalidTypes =
        records
          .filter(
            record =>
              !isRecordType(
                record?.type,
              ),
          )
          .map(
            record =>
              stringValue(
                record?.id,
              ),
          )
          .filter(
            isRequiredString,
          );

      const failures = [
        ...invalid.map(
          () =>
            "invalid-input",
        ),
        ...duplicates,
        ...invalidTypes,
      ];

      return result({
        invariant:
          "inputs.identity",

        stage:
          "request",

        valid:
          failures.length === 0,

        code:
          failures.length === 0
            ? "INPUT_IDENTITIES_VALID"
            : "INPUT_IDENTITIES_INVALID",

        message:
          failures.length === 0
            ? "Input record references are unique and typed."
            : "Input record references contain invalid identifiers, duplicate identifiers, or unsupported types.",

        path:
          "request.inputRecords",

        identifiers:
          failures,
      });
    },
  );
}


/**
 * Explicit inputs cannot also be excluded by the evidence boundary.
 */
function createInputEvidenceBoundaryCheck():
  SaiInvariantCheck {
  return createCheck(
    "inputs.evidence-boundary",
    "request",

    ({ request }) => {
      const inputIds =
        (
          request?.inputRecords
          ?? []
        ).map(
          record =>
            record.id,
        );

      const excluded =
        readStringArray(
          request?.context
            ?.evidence?.excluded,
        );

      const overlap =
        overlappingValues(
          inputIds,
          excluded,
        );

      return result({
        invariant:
          "inputs.evidence-boundary",

        stage:
          "request",

        valid:
          overlap.length === 0,

        code:
          overlap.length === 0
            ? "INPUT_EVIDENCE_VALID"
            : "INPUT_EVIDENCE_EXCLUDED",

        message:
          overlap.length === 0
            ? "Declared inputs remain inside the evidence boundary."
            : "One or more declared inputs are explicitly excluded by the evidence boundary.",

        path:
          "request.inputRecords",

        identifiers:
          overlap,
      });
    },
  );
}


/**
 * Result identity must match request, operator, and context.
 */
function createResultIdentityCheck():
  SaiInvariantCheck {
  return createCheck(
    "result.identity",
    "request-and-result",

    ({ request, result: output }) => {
      if (
        output === undefined
      ) {
        return notApplicable(
          "result.identity",
          "request-and-result",
          "RESULT_NOT_AVAILABLE",
          "No operator result was supplied.",
        );
      }

      const valid =
        output.requestId
        === request.id
        && output.operator
        === request.operator
        && output.contextId
        === request.context.id;

      return result({
        invariant:
          "result.identity",

        stage:
          "request-and-result",

        valid,

        code:
          valid
            ? "RESULT_IDENTITY_VALID"
            : "RESULT_IDENTITY_MISMATCH",

        message:
          valid
            ? "Result identity matches the dispatched request."
            : "Result request, operator, or context identity does not match the dispatched request.",

        path:
          "result",
      });
    },
  );
}


/**
 * Rejected status and outcome must remain consistent.
 */
function createResultStatusCheck():
  SaiInvariantCheck {
  return createCheck(
    "result.status",
    "result",

    ({ result: output }) => {
      if (
        output === undefined
      ) {
        return notApplicable(
          "result.status",
          "result",
          "RESULT_NOT_AVAILABLE",
          "No operator result was supplied.",
        );
      }

      const validStatus =
        output.status
        === "completed"
        || output.status
        === "rejected";

      const validPair =
        output.status
        !== "rejected"
        || output.outcome
        === "rejected";

      const valid =
        validStatus
        && validPair;

      return result({
        invariant:
          "result.status",

        stage:
          "result",

        valid,

        code:
          valid
            ? "RESULT_STATUS_VALID"
            : "RESULT_STATUS_INVALID",

        message:
          valid
            ? "Result status and outcome are structurally consistent."
            : "Result status is unsupported or rejected status does not retain rejected outcome.",

        path:
          "result.status",
      });
    },
  );
}


/**
 * Result completion cannot predate its request.
 */
function createResultTimeCheck():
  SaiInvariantCheck {
  return createCheck(
    "result.time",
    "request-and-result",

    ({ request, result: output }) => {
      if (
        output === undefined
      ) {
        return notApplicable(
          "result.time",
          "request-and-result",
          "RESULT_NOT_AVAILABLE",
          "No operator result was supplied.",
        );
      }

      const requested =
        parseTimestamp(
          request.requestedAt,
        );

      const completed =
        parseTimestamp(
          output.completedAt,
        );

      const valid =
        requested !== null
        && completed !== null
        && completed >= requested;

      return result({
        invariant:
          "result.time",

        stage:
          "request-and-result",

        valid,

        code:
          valid
            ? "RESULT_TIME_VALID"
            : "RESULT_TIME_INVALID",

        message:
          valid
            ? "Result completion does not predate its request."
            : "Result completion time is invalid or predates its request.",

        path:
          "result.completedAt",
      });
    },
  );
}


/**
 * Consumed records must have been declared or admitted as evidence.
 */
function createResultConsumptionCheck():
  SaiInvariantCheck {
  return createCheck(
    "result.consumption",
    "request-and-result",

    ({ request, result: output }) => {
      if (
        output === undefined
      ) {
        return notApplicable(
          "result.consumption",
          "request-and-result",
          "RESULT_NOT_AVAILABLE",
          "No operator result was supplied.",
        );
      }

      const consumed =
        readStringArray(
          output.consumedRecordIds,
        );

      const admitted =
        new Set([
          ...request.inputRecords.map(
            record =>
              record.id,
          ),
          ...request.context
            .evidence
            .included,
        ]);

      const excluded =
        new Set(
          request.context
            .evidence
            .excluded,
        );

      const invalid =
        consumed.filter(
          identifier =>
            !admitted.has(
              identifier,
            )
            || excluded.has(
              identifier,
            ),
        );

      const duplicates =
        duplicateValues(
          consumed,
        );

      const failures = [
        ...invalid,
        ...duplicates,
      ];

      return result({
        invariant:
          "result.consumption",

        stage:
          "request-and-result",

        valid:
          failures.length === 0,

        code:
          failures.length === 0
            ? "CONSUMPTION_VALID"
            : "CONSUMPTION_INVALID",

        message:
          failures.length === 0
            ? "Operator consumed only declared, admitted records."
            : "Operator consumed undeclared, excluded, or duplicate records.",

        path:
          "result.consumedRecordIds",

        identifiers:
          failures,
      });
    },
  );
}


/**
 * Output records must be uniquely identified and typed.
 */
function createOutputIdentityCheck():
  SaiInvariantCheck {
  return createCheck(
    "result.output-identity",
    "result",

    ({ result: output }) => {
      if (
        output === undefined
      ) {
        return notApplicable(
          "result.output-identity",
          "result",
          "RESULT_NOT_AVAILABLE",
          "No operator result was supplied.",
        );
      }

      const records =
        Array.isArray(
          output.outputRecords,
        )
          ? output.outputRecords
          : [];

      const identifiers =
        records.map(
          record =>
            record.id,
        );

      const failures = [
        ...identifiers.filter(
          identifier =>
            !isRequiredString(
              identifier,
            ),
        ),
        ...duplicateValues(
          identifiers,
        ),
        ...records
          .filter(
            record =>
              !isRecordType(
                record.type,
              ),
          )
          .map(
            record =>
              record.id,
          ),
      ];

      return result({
        invariant:
          "result.output-identity",

        stage:
          "result",

        valid:
          failures.length === 0,

        code:
          failures.length === 0
            ? "OUTPUT_IDENTITIES_VALID"
            : "OUTPUT_IDENTITIES_INVALID",

        message:
          failures.length === 0
            ? "Output records are uniquely identified and typed."
            : "Output records contain invalid identifiers, duplicate identifiers, or unsupported types.",

        path:
          "result.outputRecords",

        identifiers:
          failures,
      });
    },
  );
}


/**
 * Output records cannot be self-parenting.
 */
function createOutputParentageCheck():
  SaiInvariantCheck {
  return createCheck(
    "result.output-parentage",
    "result",

    ({ result: output }) => {
      if (
        output === undefined
      ) {
        return notApplicable(
          "result.output-parentage",
          "result",
          "RESULT_NOT_AVAILABLE",
          "No operator result was supplied.",
        );
      }

      const failures: string[] = [];

      for (
        const record
        of output.outputRecords
      ) {
        const parents =
          readStringArray(
            record.parentIds,
          );

        if (
          parents.includes(
            record.id,
          )
        ) {
          failures.push(
            record.id,
          );
        }

        failures.push(
          ...duplicateValues(
            parents,
          ),
        );
      }

      return result({
        invariant:
          "result.output-parentage",

        stage:
          "result",

        valid:
          failures.length === 0,

        code:
          failures.length === 0
            ? "OUTPUT_PARENTAGE_VALID"
            : "OUTPUT_PARENTAGE_INVALID",

        message:
          failures.length === 0
            ? "Output parentage contains no self-reference or duplicates."
            : "Output parentage contains self-reference or duplicate parent identifiers.",

        path:
          "result.outputRecords",

        identifiers:
          failures,
      });
    },
  );
}


/**
 * Output evidence cannot use excluded material.
 */
function createOutputEvidenceCheck():
  SaiInvariantCheck {
  return createCheck(
    "result.output-evidence",
    "request-and-result",

    ({ request, result: output }) => {
      if (
        output === undefined
      ) {
        return notApplicable(
          "result.output-evidence",
          "request-and-result",
          "RESULT_NOT_AVAILABLE",
          "No operator result was supplied.",
        );
      }

      const excluded =
        new Set(
          request.context
            .evidence
            .excluded,
        );

      const failures: string[] = [];

      for (
        const record
        of output.outputRecords
      ) {
        const evidenceIds =
          readStringArray(
            record.evidenceIds,
          );

        failures.push(
          ...duplicateValues(
            evidenceIds,
          ),
        );

        failures.push(
          ...evidenceIds.filter(
            identifier =>
              excluded.has(
                identifier,
              ),
          ),
        );
      }

      return result({
        invariant:
          "result.output-evidence",

        stage:
          "request-and-result",

        valid:
          failures.length === 0,

        code:
          failures.length === 0
            ? "OUTPUT_EVIDENCE_VALID"
            : "OUTPUT_EVIDENCE_INVALID",

        message:
          failures.length === 0
            ? "Output records use unique, non-excluded evidence."
            : "Output records reference duplicate or excluded evidence.",

        path:
          "result.outputRecords",

        identifiers:
          failures,
      });
    },
  );
}


/**
 * Operators cannot silently promote epistemic status.
 *
 * This check enforces only the universal operator rules:
 *
 *   - OBSERVE cannot emit inferred observations;
 *   - RELATE cannot emit observed relations;
 *   - generated context cannot emit observed output.
 *
 * Operator-specific checks may enforce stricter mappings.
 */
function createEpistemicBoundaryCheck():
  SaiInvariantCheck {
  return createCheck(
    "result.epistemic-boundary",
    "request-and-result",

    ({ request, result: output }) => {
      if (
        output === undefined
      ) {
        return notApplicable(
          "result.epistemic-boundary",
          "request-and-result",
          "RESULT_NOT_AVAILABLE",
          "No operator result was supplied.",
        );
      }

      const failures: string[] = [];

      for (
        const record
        of output.outputRecords
      ) {
        if (
          request.operator
          === "OBSERVE"
          && record.type
          === "observation"
          && record.epistemicStatus
          === "inferred"
        ) {
          failures.push(
            record.id,
          );
        }

        if (
          request.operator
          === "RELATE"
          && record.type
          === "relation"
          && record.epistemicStatus
          === "observed"
        ) {
          failures.push(
            record.id,
          );
        }

        if (
          request.context
            .epistemicStatus
          === "generated"
          && record.epistemicStatus
          === "observed"
        ) {
          failures.push(
            record.id,
          );
        }
      }

      return result({
        invariant:
          "result.epistemic-boundary",

        stage:
          "request-and-result",

        valid:
          failures.length === 0,

        code:
          failures.length === 0
            ? "EPISTEMIC_BOUNDARY_VALID"
            : "EPISTEMIC_PROMOTION_INVALID",

        message:
          failures.length === 0
            ? "Output records preserve universal epistemic boundaries."
            : "One or more output records silently promote epistemic status.",

        path:
          "result.outputRecords",

        identifiers:
          failures,
      });
    },
  );
}


/**
 * Rejection must remain explicit rather than becoming an empty
 * completed result.
 */
function createRejectionCheck():
  SaiInvariantCheck {
  return createCheck(
    "result.rejection",
    "result",

    ({ result: output }) => {
      if (
        output === undefined
      ) {
        return notApplicable(
          "result.rejection",
          "result",
          "RESULT_NOT_AVAILABLE",
          "No operator result was supplied.",
        );
      }

      const valid =
        output.status
        !== "rejected"
        || output.outcome
        === "rejected";

      return result({
        invariant:
          "result.rejection",

        stage:
          "result",

        valid,

        code:
          valid
            ? "REJECTION_EXPLICIT"
            : "REJECTION_COLLAPSED",

        message:
          valid
            ? "Rejected results remain explicitly represented."
            : "Rejected status was not preserved as a rejected outcome.",

        path:
          "result.outcome",
      });
    },
  );
}


/**
 * Unknowns and conflicts must remain unique and visible.
 *
 * Their presence is valid. Duplication is not.
 */
function createUncertaintyCheck():
  SaiInvariantCheck {
  return createCheck(
    "result.uncertainty",
    "result",

    ({ result: output }) => {
      if (
        output === undefined
      ) {
        return notApplicable(
          "result.uncertainty",
          "result",
          "RESULT_NOT_AVAILABLE",
          "No operator result was supplied.",
        );
      }

      const unknowns =
        readStringArray(
          output.unknowns,
        );

      const conflicts =
        readStringArray(
          output.conflicts,
        );

      const failures = [
        ...duplicateValues(
          unknowns,
        ),
        ...duplicateValues(
          conflicts,
        ),
      ];

      return result({
        invariant:
          "result.uncertainty",

        stage:
          "result",

        valid:
          failures.length === 0,

        code:
          failures.length === 0
            ? "UNCERTAINTY_PRESERVED"
            : "UNCERTAINTY_INVALID",

        message:
          failures.length === 0
            ? "Unknowns and conflicts remain explicit structural results."
            : "Unknowns or conflicts contain duplicate identifiers.",

        path:
          "result",

        identifiers:
          failures,
      });
    },
  );
}


/**
 * Kernel request and result envelopes contain no provider capability
 * fields.
 *
 * Opaque operator input/output remains outside this generic check.
 * Operator-specific contracts must validate their own opaque values.
 */
function createModelIndependenceCheck():
  SaiInvariantCheck {
  return createCheck(
    "kernel.model-independence",
    "request-and-result",

    ({ request, result: output }) => {
      const requestFields =
        ordinaryKeys(
          request,
        );

      const resultFields =
        output === undefined
          ? []
          : ordinaryKeys(
              output,
            );

      const prohibited =
        [
          "model",
          "modelProvider",
          "modelAdapter",
          "provider",
          "toolProvider",
          "cloudflare",
          "bindings",
          "env",
        ];

      const failures =
        prohibited.filter(
          field =>
            requestFields.includes(
              field,
            )
            || resultFields.includes(
              field,
            ),
        );

      return result({
        invariant:
          "kernel.model-independence",

        stage:
          "request-and-result",

        valid:
          failures.length === 0,

        code:
          failures.length === 0
            ? "KERNEL_PROVIDER_INDEPENDENT"
            : "KERNEL_PROVIDER_COUPLED",

        message:
          failures.length === 0
            ? "Kernel envelope remains independent of models and infrastructure providers."
            : "Kernel envelope contains provider-specific capability fields.",

        path:
          "request",

        identifiers:
          failures,
      });
    },
  );
}


/**
 * Construct one invariant check.
 */
function createCheck(
  invariant:
    SaiInvariant,

  stage:
    SaiInvariantStage,

  check:
    SaiInvariantCheck["check"],
): SaiInvariantCheck {
  return Object.freeze({
    invariant,
    stage,
    check,
  });
}


/**
 * Run one check and validate its returned results.
 */
function runCheck(
  check:
    SaiInvariantCheck,

  input:
    SaiInvariantInput,
): readonly SaiInvariantResult[] {
  const returned =
    check.check(
      input,
    );

  const values =
    Array.isArray(
      returned,
    )
      ? returned
      : [
          returned,
        ];

  return values.map(
    value =>
      validateResult(
        value,
        check,
      ),
  );
}


/**
 * Normalize one invariant result.
 */
function result(
  input: {
    readonly invariant:
      SaiInvariant | string;

    readonly stage:
      SaiInvariantStage;

    readonly valid:
      boolean;

    readonly code:
      string;

    readonly message:
      string;

    readonly severity?:
      SaiInvariantSeverity;

    readonly path?:
      string;

    readonly identifiers?:
      readonly string[];
  },
): SaiInvariantResult {
  return deepFreeze({
    invariant:
      input.invariant,

    stage:
      input.stage,

    valid:
      input.valid,

    severity:
      input.severity
      ?? "error",

    code:
      input.code,

    message:
      input.message,

    ...(input.path !== undefined
      ? {
          path:
            input.path,
        }
      : {}),

    ...(input.identifiers !== undefined
      && input.identifiers.length > 0
      ? {
          identifiers:
            Object.freeze([
              ...new Set(
                input.identifiers,
              ),
            ]),
        }
      : {}),
  });
}


/**
 * A non-applicable result is valid rather than silently omitted.
 *
 * This keeps invariant reports inspectable across request-only and
 * request/result checks.
 */
function notApplicable(
  invariant:
    SaiInvariant,

  stage:
    SaiInvariantStage,

  code:
    string,

  message:
    string,
): SaiInvariantResult {
  return result({
    invariant,
    stage,

    valid:
      true,

    severity:
      "warning",

    code,
    message,
  });
}


/**
 * Create a required-string invariant result.
 */
function requiredStringResult(
  invariant:
    SaiInvariant,

  stage:
    SaiInvariantStage,

  invalidCode:
    string,

  invalidMessage:
    string,

  path:
    string,

  value:
    unknown,
): SaiInvariantResult {
  const valid =
    isRequiredString(
      value,
    );

  return result({
    invariant,
    stage,
    valid,

    code:
      valid
        ? "VALUE_PRESENT"
        : invalidCode,

    message:
      valid
        ? `${path} is present.`
        : invalidMessage,

    path,
  });
}


/**
 * Validate an extension check.
 */
function validateCheck(
  check:
    SaiInvariantCheck,
): void {
  if (
    check === null
    || typeof check
    !== "object"
    || !isRequiredString(
      check.invariant,
    )
    || !isInvariantStage(
      check.stage,
    )
    || typeof check.check
    !== "function"
  ) {
    throw new SaiInvariantConfigurationError(
      "INVALID_INVARIANT_CHECK",
      "SAI invariant extension check is invalid.",
    );
  }
}


/**
 * Validate a check's returned result.
 */
function validateResult(
  value:
    SaiInvariantResult,

  check:
    SaiInvariantCheck,
): SaiInvariantResult {
  if (
    value === null
    || typeof value
    !== "object"
    || !isRequiredString(
      value.invariant,
    )
    || !isInvariantStage(
      value.stage,
    )
    || typeof value.valid
    !== "boolean"
    || !isInvariantSeverity(
      value.severity,
    )
    || !isRequiredString(
      value.code,
    )
    || !isRequiredString(
      value.message,
    )
  ) {
    throw new SaiInvariantConfigurationError(
      "INVALID_INVARIANT_RESULT",
      `Invariant check "${check.invariant}" returned an invalid result.`,
    );
  }

  if (
    value.invariant
    !== check.invariant
  ) {
    throw new SaiInvariantConfigurationError(
      "INVARIANT_IDENTITY_MISMATCH",
      `Invariant check "${check.invariant}" returned another invariant identity.`,
    );
  }

  if (
    value.stage
    !== check.stage
  ) {
    throw new SaiInvariantConfigurationError(
      "INVARIANT_STAGE_MISMATCH",
      `Invariant check "${check.invariant}" returned another invariant stage.`,
    );
  }

  return deepFreeze({
    ...value,

    ...(value.identifiers
      !== undefined
      ? {
          identifiers:
            Object.freeze([
              ...value.identifiers,
            ]),
        }
      : {}),
  });
}


/**
 * Invariant assertion failure.
 */
export interface SaiInvariantErrorOptions {
  readonly requestId:
    string;

  readonly operator?:
    string;

  readonly contextId?:
    string;

  readonly failures:
    readonly SaiInvariantResult[];

  readonly totalFailures:
    number;
}


/**
 * SaiInvariantError represents a violated kernel invariant.
 *
 * It is not:
 *
 *   - structural uncertainty;
 *   - an inconclusive result;
 *   - a deferred result;
 *   - an ordinary candidate rejection;
 *   - missing evidence represented by an operator;
 *   - an OpenRisk gate;
 *   - an authority denial.
 */
export class SaiInvariantError
  extends Error {

  readonly code =
    "SAI_INVARIANT_VIOLATION"
    as const;

  readonly requestId:
    string;

  readonly operator?:
    string;

  readonly contextId?:
    string;

  readonly failures:
    readonly SaiInvariantResult[];

  readonly totalFailures:
    number;

  constructor(
    options:
      SaiInvariantErrorOptions,
  ) {
    super(
      options.totalFailures === 1
        ? "One SAI invariant was violated."
        : `${options.totalFailures} SAI invariants were violated.`,
    );

    this.name =
      "SaiInvariantError";

    this.requestId =
      options.requestId;

    if (
      options.operator
      !== undefined
    ) {
      this.operator =
        options.operator;
    }

    if (
      options.contextId
      !== undefined
    ) {
      this.contextId =
        options.contextId;
    }

    this.failures =
      deepFreeze([
        ...options.failures,
      ]);

    this.totalFailures =
      options.totalFailures;
  }
}


/**
 * Invalid invariant registration or output.
 */
export class SaiInvariantConfigurationError
  extends Error {

  readonly code:
    | "INVALID_INVARIANT_CHECK"
    | "INVALID_INVARIANT_RESULT"
    | "INVARIANT_IDENTITY_MISMATCH"
    | "INVARIANT_STAGE_MISMATCH"
    | "INVALID_MAXIMUM_FAILURES";

  constructor(
    code:
      SaiInvariantConfigurationError[
        "code"
      ],

    message:
      string,
  ) {
    super(
      message,
    );

    this.name =
      "SaiInvariantConfigurationError";

    this.code =
      code;
  }
}


/**
 * Structural helpers.
 */
function isCanonicalOperator(
  value:
    unknown,
): boolean {
  return isOneOf(
    value,
    [
      "OBSERVE",
      "RELATE",
      "ALIGN",
      "DIFFERENTIATE",
      "RESOLVE",
      "STABILIZE",
      "RECALL",
    ],
  );
}


function isRecordType(
  value:
    unknown,
): boolean {
  return isOneOf(
    value,
    [
      "observation",
      "relation",
      "state",
      "decision",
      "operation",
      "branch",
      "alignment",
      "differentiation",
      "resolution",
      "lineage",
      "candidate",
    ],
  );
}


function isConsequenceLevel(
  value:
    unknown,
): boolean {
  return isOneOf(
    value,
    [
      "C0",
      "C1",
      "C2",
      "C3",
      "C4",
      "C5",
      "C6",
    ],
  );
}


function isInvariantStage(
  value:
    unknown,
): value is SaiInvariantStage {
  return isOneOf(
    value,
    [
      "request",
      "result",
      "request-and-result",
    ],
  );
}


function isInvariantSeverity(
  value:
    unknown,
): value is SaiInvariantSeverity {
  return isOneOf(
    value,
    [
      "error",
      "warning",
    ],
  );
}


function isOneOf(
  value:
    unknown,

  allowed:
    readonly string[],
): boolean {
  return (
    typeof value
    === "string"
    && allowed.includes(
      value,
    )
  );
}


function isRequiredString(
  value:
    unknown,
): value is string {
  return (
    typeof value
    === "string"
    && value.trim().length
    > 0
  );
}


function stringValue(
  value:
    unknown,
): string | undefined {
  return typeof value
    === "string"
    ? value
    : undefined;
}


function readStringArray(
  value:
    unknown,
): readonly string[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    return [];
  }

  return value.filter(
    (
      item,
    ): item is string =>
      typeof item
      === "string",
  );
}


function isUniqueStringArray(
  value:
    unknown,
): value is readonly string[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    return false;
  }

  if (
    !value.every(
      isRequiredString,
    )
  ) {
    return false;
  }

  return (
    new Set(
      value,
    ).size
    === value.length
  );
}


function duplicateValues(
  values:
    readonly string[],
): readonly string[] {
  const seen =
    new Set<string>();

  const duplicates =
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
      duplicates.add(
        value,
      );
    }

    seen.add(
      value,
    );
  }

  return [
    ...duplicates,
  ];
}


function overlappingValues(
  first:
    readonly string[],

  second:
    readonly string[],
): readonly string[] {
  const secondSet =
    new Set(
      second,
    );

  return [
    ...new Set(
      first.filter(
        value =>
          secondSet.has(
            value,
          ),
      ),
    ),
  ];
}


function parseTimestamp(
  value:
    unknown,
): number | null {
  if (
    typeof value
    !== "string"
  ) {
    return null;
  }

  const parsed =
    Date.parse(
      value,
    );

  return Number.isNaN(
    parsed,
  )
    ? null
    : parsed;
}


function isPrimitiveRecord(
  value:
    unknown,
): boolean {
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

  return Object.values(
    value,
  ).every(
    item =>
      (
        typeof item
        === "string"
        && item.trim().length
        > 0
      )
      || (
        typeof item
        === "number"
        && Number.isFinite(
          item,
        )
      )
      || typeof item
      === "boolean",
  );
}


function ordinaryKeys(
  value:
    unknown,
): readonly string[] {
  if (
    value === null
    || typeof value
    !== "object"
  ) {
    return [];
  }

  return Object.keys(
    value,
  );
}


function validateMaximumFailures(
  value:
    number,
): void {
  if (
    !Number.isSafeInteger(
      value,
    )
    || value < 1
    || value > 1_000
  ) {
    throw new SaiInvariantConfigurationError(
      "INVALID_MAXIMUM_FAILURES",
      "maximumFailures must be a positive safe integer no greater than 1000.",
    );
  }
}


/**
 * Freeze ordinary invariant-owned records.
 */
function deepFreeze<T>(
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
    deepFreeze(
      child,
    );
  }

  return Object.freeze(
    value,
  );
}
