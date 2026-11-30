/**
 * NIMMS / SAI
 * Structural Assisted Intelligence kernel.
 *
 * The kernel is the model-independent execution boundary for canonical
 * SAI operators.
 *
 * Responsibilities:
 *
 *   - register explicit structural operators;
 *   - validate kernel requests;
 *   - require verified admission decisions;
 *   - dispatch exactly one operator;
 *   - preserve request/result attribution;
 *   - validate operator result identity;
 *   - prevent undeclared structural outputs;
 *   - normalize operator failures;
 *   - expose immutable kernel state.
 *
 * The kernel MUST NOT:
 *
 *   - authenticate a caller;
 *   - grant authority;
 *   - classify operational risk;
 *   - approve review requirements;
 *   - access Cloudflare bindings;
 *   - access persistence directly;
 *   - call tools directly;
 *   - call model providers directly;
 *   - manufacture evidence;
 *   - manufacture lineage;
 *   - silently retry an operator;
 *   - silently change objective or regime;
 *   - treat successful execution as epistemic truth.
 *
 * Intended boundary:
 *
 *   ApplicationContext
 *        ↓
 *   OpenIAM verification
 *        ↓
 *   OpenRisk gate
 *        ↓
 *   SaiKernelRequest
 *        ↓
 *   SAI kernel
 *        ↓
 *   canonical operator
 *        ↓
 *   SaiKernelResult
 *        ↓
 *   OpenData persistence / lineage
 *
 * Core invariants:
 *
 *   registered operator != authorized operator
 *   authority verified  != risk allowed
 *   risk allowed        != execution complete
 *   execution complete  != epistemic truth
 *   operator output     != persisted record
 *   model capability    != kernel dependency
 */


/**
 * Canonical operators admitted by the SAI kernel.
 *
 * PROPOSE and EVALUATE remain application/reasoning services unless
 * the canonical kernel grammar is deliberately amended.
 */
export const KERNEL_OPERATORS =
  Object.freeze([
    "OBSERVE",
    "RELATE",
    "ALIGN",
    "DIFFERENTIATE",
    "RESOLVE",
    "STABILIZE",
    "RECALL",
  ] as const);


export type SaiKernelOperatorName =
  typeof KERNEL_OPERATORS[number];


/**
 * Structural record types that may cross the kernel boundary.
 *
 * Operator-specific contracts should narrow these values.
 */
export type SaiKernelRecordType =
  | "observation"
  | "relation"
  | "state"
  | "decision"
  | "operation"
  | "branch"
  | "alignment"
  | "differentiation"
  | "resolution"
  | "lineage"
  | "candidate";


/**
 * Epistemic status preserved by structural records.
 */
export type SaiKernelEpistemicStatus =
  | "observed"
  | "declared"
  | "inferred"
  | "generated"
  | "unknown";


/**
 * Consequence vocabulary carried into the kernel.
 *
 * OpenRisk determines whether the effective consequence is permitted.
 * The kernel only verifies that an allowed decision accompanies the
 * request.
 */
export type SaiKernelConsequenceLevel =
  | "C0"
  | "C1"
  | "C2"
  | "C3"
  | "C4"
  | "C5"
  | "C6";


/**
 * Immutable structural reference.
 */
export interface SaiKernelRecordReference {
  readonly id: string;
  readonly type: SaiKernelRecordType;
}


/**
 * Immutable objective supplied to the kernel.
 */
export interface SaiKernelObjective {
  readonly id: string;
  readonly description: string;

  readonly scope:
    readonly string[];

  readonly outOfScope:
    readonly string[];
}


/**
 * Effective regime supplied to the kernel.
 *
 * Unlike partial API regime declarations, the kernel requires the
 * complete effective regime.
 */
export interface SaiKernelRegime {
  readonly id: string;
  readonly rtt: boolean;

  readonly coherence:
    | "declared"
    | "derived"
    | "unknown";

  readonly drift:
    | "bounded"
    | "unbounded"
    | "unknown";

  readonly paradox:
    | "structural"
    | "operational"
    | "none"
    | "unknown";

  readonly dimensions: Readonly<
    Record<
      string,
      string | number | boolean
    >
  >;
}


/**
 * Evidence boundary supplied to the kernel.
 */
export interface SaiKernelEvidenceScope {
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
 * Verified authority decision produced outside the kernel.
 *
 * The kernel does not infer authority from claims or scopes. It merely
 * requires an explicit verified decision before dispatch.
 */
export interface SaiKernelAuthorityAdmission {
  readonly status: "verified";
  readonly subject: string;
  readonly verifier: string;

  readonly scopes:
    readonly string[];

  readonly verifiedAt:
    string;

  readonly delegationId?: string;
  readonly reviewId?: string;
}


/**
 * Allowed consequence decision produced outside the kernel.
 *
 * OpenRisk may raise the effective consequence above the caller's
 * declaration. The kernel uses the effective classification.
 */
export interface SaiKernelRiskAdmission {
  readonly status: "allowed";

  readonly declared:
    SaiKernelConsequenceLevel;

  readonly effective:
    SaiKernelConsequenceLevel;

  readonly reversible:
    boolean;

  readonly surfaces:
    readonly string[];

  readonly classifier:
    string;

  readonly classifiedAt:
    string;

  readonly reviewId?: string;
}


/**
 * Admission proof required before dispatch.
 *
 * Authority and risk remain independent decisions.
 */
export interface SaiKernelAdmission {
  readonly authority:
    SaiKernelAuthorityAdmission;

  readonly risk:
    SaiKernelRiskAdmission;
}


/**
 * Immutable operation context presented to an operator.
 *
 * This is intentionally kernel-owned rather than importing application
 * or HTTP context types. Infrastructure may translate into this
 * contract, but the kernel never imports infrastructure.
 */
export interface SaiKernelContext {
  readonly id: string;
  readonly correlationId: string;
  readonly parentContextId?: string;

  readonly observer: {
    readonly id: string;

    readonly type:
      | "human"
      | "service"
      | "tool"
      | "model"
      | "system"
      | "unknown";

    readonly source: string;
    readonly label?: string;
  };

  readonly objective:
    SaiKernelObjective;

  readonly regime:
    SaiKernelRegime;

  readonly evidence:
    SaiKernelEvidenceScope;

  readonly epistemicStatus:
    SaiKernelEpistemicStatus;

  readonly labels:
    readonly string[];

  readonly receivedAt:
    string;
}


/**
 * Request accepted by the kernel.
 *
 * `input` is opaque to the kernel and interpreted only by the selected
 * operator.
 *
 * Operator-specific contracts should refine this generic request.
 */
export interface SaiKernelRequest<
  TInput = unknown,
> {
  readonly id: string;

  readonly operator:
    SaiKernelOperatorName;

  readonly context:
    SaiKernelContext;

  readonly admission:
    SaiKernelAdmission;

  readonly input:
    TInput;

  /**
   * Structural records explicitly presented to the operator.
   *
   * An operator may not claim to have consumed undeclared inputs.
   */
  readonly inputRecords:
    readonly SaiKernelRecordReference[];

  readonly requestedAt:
    string;
}


/**
 * Structural output proposed by an operator.
 *
 * The kernel validates attribution and identity but does not persist
 * the output.
 */
export interface SaiKernelOutputRecord<
  TContent = unknown,
> {
  readonly id: string;
  readonly type: SaiKernelRecordType;

  readonly epistemicStatus:
    SaiKernelEpistemicStatus;

  readonly content:
    TContent;

  readonly parentIds:
    readonly string[];

  readonly evidenceIds:
    readonly string[];
}


/**
 * Operator result returned through the kernel.
 *
 * `inconclusive`, `deferred`, and `no-result` are successful structural
 * results, not runtime failures.
 */
export interface SaiKernelResult<
  TOutput = unknown,
> {
  readonly requestId: string;

  readonly operator:
    SaiKernelOperatorName;

  readonly contextId: string;

  readonly status:
    | "completed"
    | "rejected";

  readonly outcome:
    | "recorded"
    | "aligned"
    | "misaligned"
    | "differentiated"
    | "resolved"
    | "partially-resolved"
    | "branched"
    | "deferred"
    | "stabilized"
    | "conditionally-stabilized"
    | "recalled"
    | "inconclusive"
    | "rejected"
    | "no-result";

  readonly output:
    TOutput;

  readonly outputRecords:
    readonly SaiKernelOutputRecord[];

  /**
   * Inputs the operator says it consumed.
   *
   * Every identifier must have been declared in request.inputRecords or
   * the context evidence boundary.
   */
  readonly consumedRecordIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly completedAt:
    string;
}


/**
 * Runtime view supplied to an operator.
 *
 * Operators receive time and identifier capabilities rather than
 * relying on implicit global state. Tests may therefore install
 * deterministic implementations.
 */
export interface SaiKernelRuntime {
  readonly now: () => string;
  readonly createId: (prefix: string) => string;
}


/**
 * Canonical kernel operator contract.
 *
 * Operator implementation files may later re-export or specialize this
 * interface from src/sai/operators/operator.ts.
 */
export interface SaiKernelOperator<
  TInput = unknown,
  TOutput = unknown,
> {
  readonly name:
    SaiKernelOperatorName;

  execute(
    request:
      SaiKernelRequest<TInput>,

    runtime:
      SaiKernelRuntime,
  ):
    | SaiKernelResult<TOutput>
    | Promise<
        SaiKernelResult<TOutput>
      >;
}


/**
 * Kernel options.
 */
export interface SaiKernelOptions {
  readonly operators:
    readonly SaiKernelOperator[];

  readonly now?: () => string;

  readonly createId?: (
    prefix: string,
  ) => string;

  /**
   * Optional observer for completed or rejected operations.
   *
   * This is diagnostic only. It must not mutate the kernel result or
   * act as persistence.
   */
  readonly onResult?: (
    result: SaiKernelResult,
  ) => void | Promise<void>;

  /**
   * Optional observer for execution failures.
   *
   * This is diagnostic only. It must not replace the primary failure.
   */
  readonly onError?: (
    error: SaiKernelError,
    request: SaiKernelRequest,
  ) => void | Promise<void>;
}


/**
 * Public SAI kernel contract.
 */
export interface SaiKernel {
  /**
   * Execute one admitted structural operation.
   */
  execute<
    TInput = unknown,
    TOutput = unknown,
  >(
    request:
      SaiKernelRequest<TInput>,
  ): Promise<
    SaiKernelResult<TOutput>
  >;

  /**
   * Whether an operator is installed.
   *
   * Installation grants capability only. It grants no authority.
   */
  hasOperator(
    name:
      SaiKernelOperatorName,
  ): boolean;

  /**
   * Immutable list of installed operators.
   */
  operators():
    readonly SaiKernelOperatorName[];
}


/**
 * Create the model-independent SAI kernel.
 */
export function createKernel(
  options:
    SaiKernelOptions,
): SaiKernel {
  validateOptions(
    options,
  );

  const registry =
    createOperatorRegistry(
      options.operators,
    );

  const runtime:
    SaiKernelRuntime =
    Object.freeze({
      now:
        options.now
        ?? defaultNow,

      createId:
        options.createId
        ?? defaultCreateId,
    });

  validateRuntime(
    runtime,
  );

  const installedOperators =
    Object.freeze(
      [...registry.keys()].sort() as
        SaiKernelOperatorName[],
    );

  return Object.freeze({
    async execute<
      TInput = unknown,
      TOutput = unknown,
    >(
      request:
        SaiKernelRequest<TInput>,
    ): Promise<
      SaiKernelResult<TOutput>
    > {
      validateRequest(
        request,
      );

      const operator =
        registry.get(
          request.operator,
        );

      if (
        operator === undefined
      ) {
        throw new SaiKernelError({
          code:
            "OPERATOR_UNAVAILABLE",

          message:
            `SAI operator ${request.operator} is not installed.`,

          operator:
            request.operator,

          requestId:
            request.id,

          contextId:
            request.context.id,
        });
      }

      try {
        /*
         * Freeze the application-owned request envelope before passing
         * it to an operator.
         *
         * Host/provider objects should never appear here. The kernel
         * accepts structural data only.
         */
        const immutableRequest =
          deepFreeze(
            cloneKernelRequest(
              request,
            ),
          );

        const result =
          await operator.execute(
            immutableRequest,
            runtime,
          ) as SaiKernelResult<TOutput>;

        validateResult(
          result,
          immutableRequest,
        );

        const immutableResult =
          deepFreeze(
            cloneKernelResult(
              result,
            ),
          );

        if (
          options.onResult
          !== undefined
        ) {
          await Promise.resolve(
            options.onResult(
              immutableResult,
            ),
          ).catch(
            () => {
              /*
               * Diagnostics must not replace or invalidate a completed
               * structural result.
               */
            },
          );
        }

        return immutableResult;
      } catch (
        error: unknown
      ) {
        const normalized =
          normalizeKernelError(
            error,
            request,
          );

        if (
          options.onError
          !== undefined
        ) {
          await Promise.resolve(
            options.onError(
              normalized,
              request,
            ),
          ).catch(
            () => {
              /*
               * Error diagnostics must not replace the primary kernel
               * failure.
               */
            },
          );
        }

        throw normalized;
      }
    },


    hasOperator(
      name:
        SaiKernelOperatorName,
    ): boolean {
      return registry.has(
        name,
      );
    },


    operators():
      readonly SaiKernelOperatorName[] {
      return installedOperators;
    },
  });
}


/**
 * Build the immutable operator registry.
 */
function createOperatorRegistry(
  operators:
    readonly SaiKernelOperator[],
): ReadonlyMap<
  SaiKernelOperatorName,
  SaiKernelOperator
> {
  const registry =
    new Map<
      SaiKernelOperatorName,
      SaiKernelOperator
    >();

  for (
    const operator
    of operators
  ) {
    validateOperator(
      operator,
    );

    if (
      registry.has(
        operator.name,
      )
    ) {
      throw new SaiKernelError({
        code:
          "DUPLICATE_OPERATOR",

        message:
          `SAI operator ${operator.name} was registered more than once.`,

        operator:
          operator.name,
      });
    }

    registry.set(
      operator.name,
      operator,
    );
  }

  return registry;
}


/**
 * Validate kernel construction.
 */
function validateOptions(
  options:
    SaiKernelOptions,
): void {
  if (
    options === null
    || typeof options
    !== "object"
  ) {
    throw new SaiKernelError({
      code:
        "INVALID_KERNEL_OPTIONS",

      message:
        "SAI kernel options are required.",
    });
  }

  if (
    !Array.isArray(
      options.operators,
    )
  ) {
    throw new SaiKernelError({
      code:
        "INVALID_KERNEL_OPTIONS",

      message:
        "SAI kernel operators must be supplied as an array.",
    });
  }
}


/**
 * Validate one installed operator.
 */
function validateOperator(
  operator:
    SaiKernelOperator,
): void {
  if (
    operator === null
    || typeof operator
    !== "object"
  ) {
    throw new SaiKernelError({
      code:
        "INVALID_OPERATOR",

      message:
        "SAI kernel received an invalid operator.",
    });
  }

  if (
    !isKernelOperatorName(
      operator.name,
    )
  ) {
    throw new SaiKernelError({
      code:
        "INVALID_OPERATOR",

      message:
        "SAI kernel received an operator outside the canonical vocabulary.",
    });
  }

  if (
    typeof operator.execute
    !== "function"
  ) {
    throw new SaiKernelError({
      code:
        "INVALID_OPERATOR",

      message:
        `SAI operator ${operator.name} does not define execute().`,

      operator:
        operator.name,
    });
  }
}


/**
 * Validate a kernel request before dispatch.
 */
function validateRequest(
  request:
    SaiKernelRequest,
): void {
  if (
    request === null
    || typeof request
    !== "object"
  ) {
    throw new SaiKernelError({
      code:
        "INVALID_REQUEST",

      message:
        "SAI kernel request is invalid.",
    });
  }

  validateRequiredString(
    request.id,
    "request.id",
  );

  if (
    !isKernelOperatorName(
      request.operator,
    )
  ) {
    throw new SaiKernelError({
      code:
        "UNKNOWN_OPERATOR",

      message:
        "SAI kernel request names an unknown operator.",

      requestId:
        request.id,
    });
  }

  validateContext(
    request.context,
    request,
  );

  validateAdmission(
    request.admission,
    request,
  );

  validateRecordReferences(
    request.inputRecords,
    request,
  );

  validateTimestamp(
    request.requestedAt,
    "request.requestedAt",
    request,
  );

  if (
    Date.parse(
      request.admission
        .authority
        .verifiedAt,
    )
    > Date.parse(
      request.requestedAt,
    )
  ) {
    throw requestError(
      "INVALID_AUTHORITY_TIME",
      "Authority verification cannot occur after the kernel request was created.",
      request,
    );
  }

  if (
    Date.parse(
      request.admission
        .risk
        .classifiedAt,
    )
    > Date.parse(
      request.requestedAt,
    )
  ) {
    throw requestError(
      "INVALID_RISK_TIME",
      "Risk classification cannot occur after the kernel request was created.",
      request,
    );
  }
}


/**
 * Validate complete kernel context.
 */
function validateContext(
  context:
    SaiKernelContext,

  request:
    SaiKernelRequest,
): void {
  if (
    context === null
    || typeof context
    !== "object"
  ) {
    throw requestError(
      "INVALID_CONTEXT",
      "SAI kernel context is invalid.",
      request,
    );
  }

  validateRequiredString(
    context.id,
    "context.id",
  );

  validateCorrelationId(
    context.correlationId,
    request,
  );

  if (
    context.parentContextId
    !== undefined
    && context.parentContextId
    === context.id
  ) {
    throw requestError(
      "SELF_PARENT_CONTEXT",
      "SAI context cannot be its own parent.",
      request,
    );
  }

  validateRequiredString(
    context.observer.id,
    "context.observer.id",
  );

  validateRequiredString(
    context.observer.source,
    "context.observer.source",
  );

  validateRequiredString(
    context.objective.id,
    "context.objective.id",
  );

  validateRequiredString(
    context.objective.description,
    "context.objective.description",
  );

  assertUniqueStrings(
    context.objective.scope,
    "objective scope",
    request,
  );

  assertUniqueStrings(
    context.objective.outOfScope,
    "objective exclusions",
    request,
  );

  assertNoOverlap(
    context.objective.scope,
    context.objective.outOfScope,
    "Objective scope and exclusions overlap.",
    request,
  );

  validateRegime(
    context.regime,
    request,
  );

  validateEvidenceScope(
    context.evidence,
    request,
  );

  assertUniqueStrings(
    context.labels,
    "context labels",
    request,
  );

  validateTimestamp(
    context.receivedAt,
    "context.receivedAt",
    request,
  );

  if (
    Date.parse(
      context.receivedAt,
    )
    > Date.parse(
      request.requestedAt,
    )
  ) {
    throw requestError(
      "INVALID_CONTEXT_TIME",
      "Context receipt cannot occur after the kernel request.",
      request,
    );
  }
}


/**
 * Validate the complete effective regime.
 */
function validateRegime(
  regime:
    SaiKernelRegime,

  request:
    SaiKernelRequest,
): void {
  validateRequiredString(
    regime.id,
    "context.regime.id",
  );

  if (
    typeof regime.rtt
    !== "boolean"
  ) {
    throw requestError(
      "INVALID_REGIME",
      "SAI regime RTT declaration must be boolean.",
      request,
    );
  }

  if (
    regime.coherence
    !== "declared"
    && regime.coherence
    !== "derived"
    && regime.coherence
    !== "unknown"
  ) {
    throw requestError(
      "INVALID_REGIME",
      "SAI regime coherence state is invalid.",
      request,
    );
  }

  if (
    regime.drift
    !== "bounded"
    && regime.drift
    !== "unbounded"
    && regime.drift
    !== "unknown"
  ) {
    throw requestError(
      "INVALID_REGIME",
      "SAI regime drift state is invalid.",
      request,
    );
  }

  if (
    regime.paradox
    !== "structural"
    && regime.paradox
    !== "operational"
    && regime.paradox
    !== "none"
    && regime.paradox
    !== "unknown"
  ) {
    throw requestError(
      "INVALID_REGIME",
      "SAI regime paradox state is invalid.",
      request,
    );
  }

  for (
    const [name, value]
    of Object.entries(
      regime.dimensions,
    )
  ) {
    validateRequiredString(
      name,
      "regime dimension name",
    );

    if (
      typeof value
      !== "string"
      && typeof value
      !== "number"
      && typeof value
      !== "boolean"
    ) {
      throw requestError(
        "INVALID_REGIME",
        `Regime dimension ${name} has an unsupported value.`,
        request,
      );
    }

    if (
      typeof value
      === "number"
      && !Number.isFinite(
        value,
      )
    ) {
      throw requestError(
        "INVALID_REGIME",
        `Regime dimension ${name} must be finite.`,
        request,
      );
    }
  }
}


/**
 * Validate the evidence boundary.
 */
function validateEvidenceScope(
  evidence:
    SaiKernelEvidenceScope,

  request:
    SaiKernelRequest,
): void {
  assertUniqueStrings(
    evidence.included,
    "included evidence",
    request,
  );

  assertUniqueStrings(
    evidence.excluded,
    "excluded evidence",
    request,
  );

  assertUniqueStrings(
    evidence.permittedDomains,
    "permitted evidence domains",
    request,
  );

  assertNoOverlap(
    evidence.included,
    evidence.excluded,
    "Evidence cannot be both included and excluded.",
    request,
  );
}


/**
 * Validate upstream authority and risk admissions.
 *
 * The kernel does not make these decisions. It refuses to dispatch
 * without explicit allowed decisions.
 */
function validateAdmission(
  admission:
    SaiKernelAdmission,

  request:
    SaiKernelRequest,
): void {
  if (
    admission.authority.status
    !== "verified"
  ) {
    throw requestError(
      "AUTHORITY_NOT_VERIFIED",
      "SAI kernel requires verified authority.",
      request,
    );
  }

  validateRequiredString(
    admission.authority.subject,
    "admission.authority.subject",
  );

  validateRequiredString(
    admission.authority.verifier,
    "admission.authority.verifier",
  );

  validateTimestamp(
    admission.authority.verifiedAt,
    "admission.authority.verifiedAt",
    request,
  );

  assertUniqueStrings(
    admission.authority.scopes,
    "verified authority scopes",
    request,
  );

  if (
    admission.authority.subject
    !== request.context.observer.id
  ) {
    throw requestError(
      "AUTHORITY_SUBJECT_MISMATCH",
      "Verified authority applies to another observer.",
      request,
    );
  }

  if (
    admission.risk.status
    !== "allowed"
  ) {
    throw requestError(
      "RISK_NOT_ALLOWED",
      "SAI kernel requires an allowed OpenRisk decision.",
      request,
    );
  }

  validateRequiredString(
    admission.risk.classifier,
    "admission.risk.classifier",
  );

  validateTimestamp(
    admission.risk.classifiedAt,
    "admission.risk.classifiedAt",
    request,
  );

  assertUniqueStrings(
    admission.risk.surfaces,
    "effective consequence surfaces",
    request,
  );

  if (
    admission.risk.reviewId
    !== undefined
    && admission.authority.reviewId
    !== admission.risk.reviewId
  ) {
    throw requestError(
      "REVIEW_ADMISSION_MISMATCH",
      "Authority and risk admissions do not identify the same review.",
      request,
    );
  }
}


/**
 * Validate declared input references.
 */
function validateRecordReferences(
  references:
    readonly SaiKernelRecordReference[],

  request:
    SaiKernelRequest,
): void {
  const identifiers =
    new Set<string>();

  for (
    const reference
    of references
  ) {
    validateRequiredString(
      reference.id,
      "input record identifier",
    );

    if (
      identifiers.has(
        reference.id,
      )
    ) {
      throw requestError(
        "DUPLICATE_INPUT_RECORD",
        `Input record ${reference.id} was declared more than once.`,
        request,
      );
    }

    identifiers.add(
      reference.id,
    );

    if (
      !isRecordType(
        reference.type,
      )
    ) {
      throw requestError(
        "INVALID_INPUT_RECORD_TYPE",
        `Input record ${reference.id} has an unsupported type.`,
        request,
      );
    }
  }
}


/**
 * Validate operator result identity and structural references.
 */
function validateResult(
  result:
    SaiKernelResult,

  request:
    SaiKernelRequest,
): void {
  if (
    result === null
    || typeof result
    !== "object"
  ) {
    throw requestError(
      "INVALID_OPERATOR_RESULT",
      "SAI operator returned an invalid result.",
      request,
    );
  }

  if (
    result.requestId
    !== request.id
  ) {
    throw requestError(
      "RESULT_REQUEST_MISMATCH",
      "SAI operator returned a result for another request.",
      request,
    );
  }

  if (
    result.operator
    !== request.operator
  ) {
    throw requestError(
      "RESULT_OPERATOR_MISMATCH",
      "SAI operator returned another operator identity.",
      request,
    );
  }

  if (
    result.contextId
    !== request.context.id
  ) {
    throw requestError(
      "RESULT_CONTEXT_MISMATCH",
      "SAI operator returned a result for another context.",
      request,
    );
  }

  if (
    result.status
    !== "completed"
    && result.status
    !== "rejected"
  ) {
    throw requestError(
      "INVALID_RESULT_STATUS",
      "SAI operator returned an unsupported result status.",
      request,
    );
  }

  if (
    result.status
    === "rejected"
    && result.outcome
    !== "rejected"
  ) {
    throw requestError(
      "REJECTED_RESULT_MISMATCH",
      "A rejected kernel result must retain rejected outcome.",
      request,
    );
  }

  validateTimestamp(
    result.completedAt,
    "result.completedAt",
    request,
  );

  if (
    Date.parse(
      result.completedAt,
    )
    < Date.parse(
      request.requestedAt,
    )
  ) {
    throw requestError(
      "INVALID_RESULT_TIME",
      "SAI operator completed before its request.",
      request,
    );
  }

  assertUniqueStrings(
    result.consumedRecordIds,
    "consumed record identifiers",
    request,
  );

  assertUniqueStrings(
    result.unknowns,
    "result unknowns",
    request,
  );

  assertUniqueStrings(
    result.conflicts,
    "result conflicts",
    request,
  );

  validateConsumedRecords(
    result.consumedRecordIds,
    request,
  );

  validateOutputRecords(
    result.outputRecords,
    request,
  );
}


/**
 * Operators may consume only explicitly declared records or records
 * admitted by the context evidence boundary.
 */
function validateConsumedRecords(
  identifiers:
    readonly string[],

  request:
    SaiKernelRequest,
): void {
  const admittedIdentifiers =
    new Set([
      ...request.inputRecords.map(
        reference =>
          reference.id,
      ),
      ...request.context.evidence.included,
    ]);

  for (
    const identifier
    of identifiers
  ) {
    if (
      !admittedIdentifiers.has(
        identifier,
      )
    ) {
      throw requestError(
        "UNDECLARED_CONSUMED_RECORD",
        `SAI operator consumed undeclared record ${identifier}.`,
        request,
      );
    }

    if (
      request.context.evidence
        .excluded
        .includes(
          identifier,
        )
    ) {
      throw requestError(
        "EXCLUDED_RECORD_CONSUMED",
        `SAI operator consumed excluded record ${identifier}.`,
        request,
      );
    }
  }
}


/**
 * Validate structural outputs without treating them as persisted
 * records.
 */
function validateOutputRecords(
  records:
    readonly SaiKernelOutputRecord[],

  request:
    SaiKernelRequest,
): void {
  const outputIds =
    new Set<string>();

  for (
    const record
    of records
  ) {
    validateRequiredString(
      record.id,
      "output record identifier",
    );

    if (
      outputIds.has(
        record.id,
      )
    ) {
      throw requestError(
        "DUPLICATE_OUTPUT_RECORD",
        `SAI operator produced duplicate output record ${record.id}.`,
        request,
      );
    }

    outputIds.add(
      record.id,
    );

    if (
      !isRecordType(
        record.type,
      )
    ) {
      throw requestError(
        "INVALID_OUTPUT_RECORD_TYPE",
        `Output record ${record.id} has an unsupported type.`,
        request,
      );
    }

    assertUniqueStrings(
      record.parentIds,
      `output record ${record.id} parent identifiers`,
      request,
    );

    assertUniqueStrings(
      record.evidenceIds,
      `output record ${record.id} evidence identifiers`,
      request,
    );

    if (
      record.parentIds.includes(
        record.id,
      )
    ) {
      throw requestError(
        "SELF_PARENT_OUTPUT_RECORD",
        `Output record ${record.id} cannot be its own parent.`,
        request,
      );
    }

    for (
      const evidenceId
      of record.evidenceIds
    ) {
      if (
        request.context.evidence
          .excluded
          .includes(
            evidenceId,
          )
      ) {
        throw requestError(
          "EXCLUDED_OUTPUT_EVIDENCE",
          `Output record ${record.id} references excluded evidence ${evidenceId}.`,
          request,
        );
      }
    }
  }
}


/**
 * Runtime validation.
 */
function validateRuntime(
  runtime:
    SaiKernelRuntime,
): void {
  const now =
    runtime.now();

  if (
    Number.isNaN(
      Date.parse(
        now,
      ),
    )
  ) {
    throw new SaiKernelError({
      code:
        "INVALID_RUNTIME_CLOCK",

      message:
        "SAI kernel clock returned an invalid timestamp.",
    });
  }

  const identifier =
    runtime.createId(
      "kernel",
    );

  validateRequiredString(
    identifier,
    "kernel runtime identifier",
  );
}


/**
 * Convert unknown operator failures into a bounded kernel error.
 */
function normalizeKernelError(
  error:
    unknown,

  request:
    SaiKernelRequest,
): SaiKernelError {
  if (
    error instanceof
    SaiKernelError
  ) {
    return error;
  }

  return new SaiKernelError({
    code:
      "OPERATOR_EXECUTION_FAILED",

    message:
      `SAI operator ${request.operator} could not complete.`,

    operator:
      request.operator,

    requestId:
      request.id,

    contextId:
      request.context.id,

    cause:
      error,
  });
}


/**
 * Create a request-attributed kernel error.
 */
function requestError(
  code:
    SaiKernelErrorCode,

  message:
    string,

  request:
    SaiKernelRequest,
): SaiKernelError {
  return new SaiKernelError({
    code,
    message,

    operator:
      request.operator,

    requestId:
      request.id,

    contextId:
      request.context.id,
  });
}


/**
 * Kernel error vocabulary.
 *
 * Kernel errors represent invalid composition, malformed admitted
 * requests, broken operator behavior, or execution failure.
 *
 * They do not represent:
 *
 *   - structural uncertainty;
 *   - inconclusive reasoning;
 *   - a deferred result;
 *   - a rejected candidate;
 *   - missing evidence represented by an operator result.
 */
export type SaiKernelErrorCode =
  | "INVALID_KERNEL_OPTIONS"
  | "INVALID_RUNTIME_CLOCK"
  | "INVALID_OPERATOR"
  | "DUPLICATE_OPERATOR"
  | "OPERATOR_UNAVAILABLE"
  | "UNKNOWN_OPERATOR"
  | "INVALID_REQUEST"
  | "INVALID_CONTEXT"
  | "SELF_PARENT_CONTEXT"
  | "INVALID_CONTEXT_TIME"
  | "INVALID_CORRELATION_ID"
  | "INVALID_REGIME"
  | "AUTHORITY_NOT_VERIFIED"
  | "AUTHORITY_SUBJECT_MISMATCH"
  | "INVALID_AUTHORITY_TIME"
  | "RISK_NOT_ALLOWED"
  | "INVALID_RISK_TIME"
  | "REVIEW_ADMISSION_MISMATCH"
  | "DUPLICATE_INPUT_RECORD"
  | "INVALID_INPUT_RECORD_TYPE"
  | "INVALID_OPERATOR_RESULT"
  | "RESULT_REQUEST_MISMATCH"
  | "RESULT_OPERATOR_MISMATCH"
  | "RESULT_CONTEXT_MISMATCH"
  | "INVALID_RESULT_STATUS"
  | "REJECTED_RESULT_MISMATCH"
  | "INVALID_RESULT_TIME"
  | "UNDECLARED_CONSUMED_RECORD"
  | "EXCLUDED_RECORD_CONSUMED"
  | "DUPLICATE_OUTPUT_RECORD"
  | "INVALID_OUTPUT_RECORD_TYPE"
  | "SELF_PARENT_OUTPUT_RECORD"
  | "EXCLUDED_OUTPUT_EVIDENCE"
  | "OPERATOR_EXECUTION_FAILED";


export interface SaiKernelErrorOptions {
  readonly code:
    SaiKernelErrorCode;

  readonly message:
    string;

  readonly operator?:
    SaiKernelOperatorName;

  readonly requestId?:
    string;

  readonly contextId?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical kernel failure.
 */
export class SaiKernelError
  extends Error {

  readonly code:
    SaiKernelErrorCode;

  readonly operator?:
    SaiKernelOperatorName;

  readonly requestId?:
    string;

  readonly contextId?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      SaiKernelErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "SaiKernelError";

    this.code =
      options.code;

    if (
      options.operator
      !== undefined
    ) {
      this.operator =
        options.operator;
    }

    if (
      options.requestId
      !== undefined
    ) {
      this.requestId =
        options.requestId;
    }

    if (
      options.contextId
      !== undefined
    ) {
      this.contextId =
        options.contextId;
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
 * Defensive cloning prevents operators from retaining mutable aliases
 * to caller-owned arrays and records.
 *
 * Opaque `input` remains untouched. Operator-specific validation owns
 * its structure.
 */
function cloneKernelRequest<
  TInput,
>(
  request:
    SaiKernelRequest<TInput>,
): SaiKernelRequest<TInput> {
  return {
    id:
      request.id,

    operator:
      request.operator,

    context: {
      id:
        request.context.id,

      correlationId:
        request.context
          .correlationId,

      ...(request.context
        .parentContextId
        !== undefined
        ? {
            parentContextId:
              request.context
                .parentContextId,
          }
        : {}),

      observer: {
        ...request.context
          .observer,
      },

      objective: {
        ...request.context
          .objective,

        scope: [
          ...request.context
            .objective
            .scope,
        ],

        outOfScope: [
          ...request.context
            .objective
            .outOfScope,
        ],
      },

      regime: {
        ...request.context
          .regime,

        dimensions: {
          ...request.context
            .regime
            .dimensions,
        },
      },

      evidence: {
        ...request.context
          .evidence,

        included: [
          ...request.context
            .evidence
            .included,
        ],

        excluded: [
          ...request.context
            .evidence
            .excluded,
        ],

        permittedDomains: [
          ...request.context
            .evidence
            .permittedDomains,
        ],
      },

      epistemicStatus:
        request.context
          .epistemicStatus,

      labels: [
        ...request.context.labels,
      ],

      receivedAt:
        request.context.receivedAt,
    },

    admission: {
      authority: {
        ...request.admission
          .authority,

        scopes: [
          ...request.admission
            .authority
            .scopes,
        ],
      },

      risk: {
        ...request.admission.risk,

        surfaces: [
          ...request.admission
            .risk
            .surfaces,
        ],
      },
    },

    input:
      request.input,

    inputRecords:
      request.inputRecords.map(
        reference => ({
          ...reference,
        }),
      ),

    requestedAt:
      request.requestedAt,
  };
}


/**
 * Defensive result cloning.
 *
 * Opaque output/content values remain untouched. Their operator-specific
 * contracts own deeper validation.
 */
function cloneKernelResult<
  TOutput,
>(
  result:
    SaiKernelResult<TOutput>,
): SaiKernelResult<TOutput> {
  return {
    requestId:
      result.requestId,

    operator:
      result.operator,

    contextId:
      result.contextId,

    status:
      result.status,

    outcome:
      result.outcome,

    output:
      result.output,

    outputRecords:
      result.outputRecords.map(
        record => ({
          ...record,

          parentIds: [
            ...record.parentIds,
          ],

          evidenceIds: [
            ...record.evidenceIds,
          ],
        }),
      ),

    consumedRecordIds: [
      ...result.consumedRecordIds,
    ],

    unknowns: [
      ...result.unknowns,
    ],

    conflicts: [
      ...result.conflicts,
    ],

    completedAt:
      result.completedAt,
  };
}


function isKernelOperatorName(
  value:
    unknown,
): value is SaiKernelOperatorName {
  return (
    typeof value
    === "string"
    && (
      KERNEL_OPERATORS as
        readonly string[]
    ).includes(
      value,
    )
  );
}


function isRecordType(
  value:
    unknown,
): value is SaiKernelRecordType {
  switch (value) {
    case "observation":
    case "relation":
    case "state":
    case "decision":
    case "operation":
    case "branch":
    case "alignment":
    case "differentiation":
    case "resolution":
    case "lineage":
    case "candidate":
      return true;

    default:
      return false;
  }
}


function validateCorrelationId(
  value:
    string,

  request:
    SaiKernelRequest,
): void {
  if (
    value.length === 0
    || value.length > 128
    || !/^[A-Za-z0-9._:-]+$/.test(
      value,
    )
  ) {
    throw requestError(
      "INVALID_CORRELATION_ID",
      "SAI context contains an invalid correlation identifier.",
      request,
    );
  }
}


function validateTimestamp(
  value:
    string,

  field:
    string,

  request:
    SaiKernelRequest,
): void {
  if (
    Number.isNaN(
      Date.parse(
        value,
      ),
    )
  ) {
    throw requestError(
      "INVALID_REQUEST",
      `${field} is not a valid timestamp.`,
      request,
    );
  }
}


function validateRequiredString(
  value:
    string,

  field:
    string,
): void {
  if (
    typeof value
    !== "string"
    || value.trim().length
    === 0
  ) {
    throw new SaiKernelError({
      code:
        "INVALID_REQUEST",

      message:
        `${field} cannot be empty.`,
    });
  }
}


function assertUniqueStrings(
  values:
    readonly string[],

  label:
    string,

  request:
    SaiKernelRequest,
): void {
  for (
    const value
    of values
  ) {
    if (
      typeof value
      !== "string"
      || value.trim().length
      === 0
    ) {
      throw requestError(
        "INVALID_REQUEST",
        `${label} cannot contain empty values.`,
        request,
      );
    }
  }

  if (
    new Set(
      values,
    ).size
    !== values.length
  ) {
    throw requestError(
      "INVALID_REQUEST",
      `${label} must be unique.`,
      request,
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

  request:
    SaiKernelRequest,
): void {
  const secondSet =
    new Set(
      second,
    );

  const overlap =
    first.find(
      value =>
        secondSet.has(
          value,
        ),
    );

  if (
    overlap !== undefined
  ) {
    throw requestError(
      "INVALID_REQUEST",
      `${message} Conflicting identifier: ${overlap}`,
      request,
    );
  }
}


function defaultNow():
  string {
  return new Date()
    .toISOString();
}


function defaultCreateId(
  prefix:
    string,
): string {
  validateRequiredString(
    prefix,
    "identifier prefix",
  );

  return `${prefix}_${crypto.randomUUID()}`;
}


/**
 * Freeze ordinary kernel-owned data.
 *
 * Opaque host objects should never cross the kernel boundary, but
 * non-ordinary objects are left untouched rather than being mutated.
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
