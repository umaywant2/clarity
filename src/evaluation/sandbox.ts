/**
 * NIMMS / Evaluation
 * Canonical evaluation sandbox boundary.
 *
 * An EvaluationSandbox runs the canonical evaluator through an explicit,
 * bounded adapter boundary.
 *
 * It preserves:
 *
 *   - stable sandbox-run identity;
 *   - explicit evaluator input and output lineage;
 *   - adapter identity and version;
 *   - declared capability requirements;
 *   - duration and output-size bounds;
 *   - immutable observations;
 *   - evidence and assumptions;
 *   - unknowns and conflicts;
 *   - attribution and run time.
 *
 * It does NOT:
 *
 *   - provide operating-system isolation;
 *   - provide process isolation;
 *   - provide container isolation;
 *   - provide network isolation;
 *   - provide memory isolation;
 *   - interrupt synchronous JavaScript;
 *   - execute arbitrary source code;
 *   - evaluate strings as code;
 *   - import modules dynamically;
 *   - grant capabilities;
 *   - infer permissions;
 *   - retrieve missing information;
 *   - make external calls unless an injected adapter does so;
 *   - accept or reject the evaluated subject;
 *   - establish factual truth;
 *   - persist itself.
 *
 * This module uses "sandbox" in the structural sense:
 *
 *   - explicit input;
 *   - explicit adapter;
 *   - explicit capabilities;
 *   - explicit bounds;
 *   - explicit output;
 *   - explicit failure structure.
 *
 * A caller requiring security isolation must supply an adapter backed by
 * an actual isolated execution environment.
 *
 * Core invariants:
 *
 *   sandbox declared        != isolation proven
 *   adapter registered      != adapter trusted
 *   capability declared     != capability granted
 *   capability granted      != capability used
 *   timeout declared        != synchronous interruption
 *   output bounded          != computation bounded
 *   run completed           != evaluation satisfied
 *   evaluation satisfied    != subject true
 *   run failed              != subject false
 *   exception captured      != exception resolved
 *   deterministic claimed   != deterministic proven
 */

import type {
  CreateEvaluatorOptions,
  EvaluationRequest,
  EvaluationResult,
  Evaluator,
} from "./evaluator";

import {
  assertEvaluationResult,
  createEvaluator,
} from "./evaluator";

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";


/**
 * Structural discriminator.
 */
export const EVALUATION_SANDBOX_RUN_TYPE =
  "nimms-evaluation-sandbox-run" as const;


/**
 * Stable identities.
 */
export type EvaluationSandboxRunId =
  string;


export type EvaluationSandboxAdapterId =
  string;


/**
 * Sandbox adapter lifecycle.
 */
export const EVALUATION_SANDBOX_ADAPTER_STATUSES =
  Object.freeze([
    "active",
    "inactive",
    "retired",
    "historical",
  ] as const);


export type EvaluationSandboxAdapterStatus =
  typeof EVALUATION_SANDBOX_ADAPTER_STATUSES[number];


/**
 * Declared adapter execution modes.
 *
 * These values describe adapter architecture. They do not prove that the
 * named isolation property is correctly implemented.
 */
export const EVALUATION_SANDBOX_MODES =
  Object.freeze([
    "in-process",
    "worker",
    "subprocess",
    "container",
    "remote",
    "custom",
  ] as const);


export type EvaluationSandboxMode =
  typeof EVALUATION_SANDBOX_MODES[number];


/**
 * Explicit sandbox capabilities.
 *
 * The canonical in-process adapter requires only `evaluation`.
 */
export const EVALUATION_SANDBOX_CAPABILITIES =
  Object.freeze([
    "evaluation",
    "clock",
    "identifier-generation",
    "filesystem-read",
    "filesystem-write",
    "network",
    "subprocess",
    "environment-read",
    "external-service",
    "custom",
  ] as const);


export type EvaluationSandboxCapability =
  typeof EVALUATION_SANDBOX_CAPABILITIES[number];


/**
 * Sandbox-run outcomes.
 *
 * `completed`
 *     The adapter returned a valid EvaluationResult inside the declared
 *     post-run checks.
 *
 * `bounded`
 *     A declared sandbox bound was reached or exceeded.
 *
 * `denied`
 *     The adapter required a capability not granted by policy.
 *
 * `failed`
 *     The adapter threw or returned structurally invalid output.
 *
 * `unresolved`
 *     Available structure cannot determine a safe run outcome.
 *
 * `not-applicable`
 *     The adapter is not active.
 */
export const EVALUATION_SANDBOX_OUTCOMES =
  Object.freeze([
    "completed",
    "bounded",
    "denied",
    "failed",
    "unresolved",
    "not-applicable",
  ] as const);


export type EvaluationSandboxOutcome =
  typeof EVALUATION_SANDBOX_OUTCOMES[number];


/**
 * Sandbox stages.
 */
export const EVALUATION_SANDBOX_STAGES =
  Object.freeze([
    "validation",
    "admission",
    "execution",
    "result-validation",
    "completed",
  ] as const);


export type EvaluationSandboxStage =
  typeof EVALUATION_SANDBOX_STAGES[number];


/**
 * Portable sandbox diagnostic severity.
 */
export const EVALUATION_SANDBOX_DIAGNOSTIC_SEVERITIES =
  Object.freeze([
    "information",
    "warning",
    "error",
  ] as const);


export type EvaluationSandboxDiagnosticSeverity =
  typeof EVALUATION_SANDBOX_DIAGNOSTIC_SEVERITIES[number];


/**
 * One sandbox diagnostic.
 *
 * Diagnostics contain portable structure and deliberately omit raw Error
 * objects, stack traces, and runtime-specific exception instances.
 */
export interface EvaluationSandboxDiagnostic {
  readonly code:
    string;

  readonly severity:
    EvaluationSandboxDiagnosticSeverity;

  readonly stage:
    EvaluationSandboxStage;

  readonly message:
    string;
}


/**
 * Sandbox policy.
 *
 * Runtime duration is checked after an adapter returns. This module
 * cannot interrupt an arbitrary synchronous adapter.
 */
export interface EvaluationSandboxPolicy {
  /**
   * Maximum accepted serialized request size.
   */
  readonly maximumRequestBytes:
    number;

  /**
   * Maximum accepted serialized EvaluationResult size.
   */
  readonly maximumResultBytes:
    number;

  /**
   * Maximum duration accepted after adapter completion.
   *
   * An adapter requiring enforceable interruption must implement that
   * behavior within its actual isolation boundary.
   */
  readonly maximumDurationMilliseconds:
    number;

  /**
   * Maximum number of declared criteria admitted to the sandbox.
   *
   * This bound is independent from EvaluationPolicy.maximumCriteria.
   */
  readonly maximumCriteria:
    number;

  readonly grantedCapabilities:
    readonly EvaluationSandboxCapability[];

  /**
   * When true, an adapter marked nondeterministic is rejected.
   *
   * The adapter's declaration remains a claim, not proof.
   */
  readonly requireDeterministicAdapter:
    boolean;

  /**
   * When true, a completed EvaluationResult containing unknowns or
   * conflicts remains completed but receives warning diagnostics.
   */
  readonly reportResultUncertainty:
    boolean;
}


/**
 * Adapter metadata.
 */
export interface EvaluationSandboxAdapterDescriptor {
  readonly id:
    EvaluationSandboxAdapterId;

  readonly name:
    string;

  readonly version:
    string;

  readonly status:
    EvaluationSandboxAdapterStatus;

  readonly mode:
    EvaluationSandboxMode;

  /**
   * Required when mode is custom.
   */
  readonly customMode?:
    string;

  readonly deterministic:
    boolean;

  readonly requiredCapabilities:
    readonly EvaluationSandboxCapability[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Context supplied to an injected adapter.
 *
 * `signal` is advisory unless the adapter or its environment enforces it.
 */
export interface EvaluationSandboxAdapterContext {
  readonly runId:
    EvaluationSandboxRunId;

  readonly startedAt:
    string;

  readonly deadlineAt:
    string;

  readonly grantedCapabilities:
    readonly EvaluationSandboxCapability[];

  readonly signal:
    AbortSignal;
}


/**
 * Adapter boundary.
 *
 * An adapter receives validated portable input and returns the canonical
 * EvaluationResult.
 */
export interface EvaluationSandboxAdapter {
  readonly descriptor:
    EvaluationSandboxAdapterDescriptor;

  evaluate(
    request:
      EvaluationRequest,

    context:
      EvaluationSandboxAdapterContext,
  ):
    | EvaluationResult
    | Promise<
        EvaluationResult
      >;
}


/**
 * Sandbox request.
 */
export interface EvaluationSandboxRequest {
  readonly id:
    string;

  readonly evaluation:
    EvaluationRequest;

  readonly requestedAdapterId?:
    EvaluationSandboxAdapterId;

  readonly requestedAt:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Canonical immutable sandbox run.
 */
export interface EvaluationSandboxRun {
  readonly id:
    EvaluationSandboxRunId;

  readonly type:
    typeof EVALUATION_SANDBOX_RUN_TYPE;

  readonly requestId:
    string;

  readonly evaluationRequestId:
    string;

  readonly adapterId:
    EvaluationSandboxAdapterId;

  readonly adapterName:
    string;

  readonly adapterVersion:
    string;

  readonly mode:
    EvaluationSandboxMode;

  readonly outcome:
    EvaluationSandboxOutcome;

  readonly stage:
    EvaluationSandboxStage;

  readonly evaluationResultId?:
    string;

  readonly result?:
    EvaluationResult;

  readonly requiredCapabilities:
    readonly EvaluationSandboxCapability[];

  readonly grantedCapabilities:
    readonly EvaluationSandboxCapability[];

  readonly requestBytes:
    number;

  readonly resultBytes?:
    number;

  readonly durationMilliseconds:
    number;

  readonly bounded:
    boolean;

  readonly boundingReasons:
    readonly string[];

  readonly diagnostics:
    readonly EvaluationSandboxDiagnostic[];

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly attribution:
    ReasoningAttribution;

  readonly startedAt:
    string;

  readonly completedAt:
    string;
}


/**
 * Sandbox runtime.
 *
 * `monotonicNow` is used for duration measurement.
 *
 * `now` is used for portable timestamps.
 */
export interface EvaluationSandboxRuntime {
  readonly now:
    () => string;

  readonly monotonicNow:
    () => number;

  readonly createId:
    (
      prefix:
        string,
    ) => string;

  readonly createAbortController:
    () => AbortController;
}


/**
 * Sandbox construction options.
 */
export interface CreateEvaluationSandboxOptions {
  readonly policy:
    EvaluationSandboxPolicy;

  readonly attribution:
    ReasoningAttribution;

  readonly adapters:
    readonly EvaluationSandboxAdapter[];

  readonly defaultAdapterId:
    EvaluationSandboxAdapterId;

  readonly runtime?:
    Partial<
      EvaluationSandboxRuntime
    >;
}


/**
 * Public sandbox boundary.
 */
export interface EvaluationSandbox {
  run(
    request:
      EvaluationSandboxRequest,
  ): Promise<
    EvaluationSandboxRun
  >;

  getAdapter(
    adapterId:
      EvaluationSandboxAdapterId,
  ): EvaluationSandboxAdapter
    | undefined;

  listAdapters():
    readonly EvaluationSandboxAdapterDescriptor[];
}


/**
 * Create the canonical evaluation sandbox.
 */
export function createEvaluationSandbox(
  options:
    CreateEvaluationSandboxOptions,
): EvaluationSandbox {
  validateSandboxOptions(
    options,
  );

  const policy =
    freezeSandboxPolicy(
      options.policy,
    );

  const attribution =
    freezeAttribution(
      options.attribution,
    );

  const runtime =
    createSandboxRuntime(
      options.runtime,
    );

  const adapters =
    new Map<
      EvaluationSandboxAdapterId,
      EvaluationSandboxAdapter
    >();

  for (
    const adapter
    of options.adapters
  ) {
    adapters.set(
      adapter.descriptor.id,
      adapter,
    );
  }

  return Object.freeze({
    async run(
      request:
        EvaluationSandboxRequest,
    ): Promise<
      EvaluationSandboxRun
    > {
      validateSandboxRequest(
        request,
      );

      const runId =
        runtime.createId(
          "evaluation_sandbox_run",
        );

      validateRequiredString(
        runId,
        "evaluationSandboxRun.id",
      );

      const startedAt =
        runtime.now();

      validateTimestamp(
        startedAt,
        "evaluationSandboxRun.startedAt",
      );

      const startedMonotonic =
        runtime.monotonicNow();

      validateFiniteNumber(
        startedMonotonic,
        "evaluationSandboxRuntime.monotonicNow",
      );

      const adapterId =
        request.requestedAdapterId
        ?? options.defaultAdapterId;

      const adapter =
        adapters.get(
          adapterId,
        );

      if (
        adapter === undefined
      ) {
        return createUnavailableAdapterRun({
          runId,
          request,
          adapterId,
          policy,
          attribution,
          runtime,
          startedAt,
          startedMonotonic,
        });
      }

      const descriptor =
        adapter.descriptor;

      if (
        descriptor.status !== "active"
      ) {
        return createNonApplicableRun({
          runId,
          request,
          descriptor,
          policy,
          attribution,
          runtime,
          startedAt,
          startedMonotonic,
        });
      }

      const requestBytes =
        encodedByteLength(
          request.evaluation,
        );

      const admissionReasons:
        string[] = [];

      if (
        requestBytes
        > policy.maximumRequestBytes
      ) {
        admissionReasons.push(
          "maximum-request-bytes-exceeded",
        );
      }

      if (
        request.evaluation.criteria.length
        > policy.maximumCriteria
      ) {
        admissionReasons.push(
          "maximum-sandbox-criteria-exceeded",
        );
      }

      if (
        admissionReasons.length > 0
      ) {
        return createBoundedAdmissionRun({
          runId,
          request,
          descriptor,
          policy,
          attribution,
          runtime,
          startedAt,
          startedMonotonic,
          requestBytes,
          boundingReasons:
            admissionReasons,
        });
      }

      const missingCapabilities =
        descriptor.requiredCapabilities
          .filter(
            capability =>
              !policy.grantedCapabilities
                .includes(
                  capability,
                ),
          );

      if (
        missingCapabilities.length > 0
      ) {
        return createDeniedRun({
          runId,
          request,
          descriptor,
          policy,
          attribution,
          runtime,
          startedAt,
          startedMonotonic,
          requestBytes,
          missingCapabilities,
        });
      }

      if (
        policy.requireDeterministicAdapter
        && !descriptor.deterministic
      ) {
        return createDeniedRun({
          runId,
          request,
          descriptor,
          policy,
          attribution,
          runtime,
          startedAt,
          startedMonotonic,
          requestBytes,
          missingCapabilities:
            Object.freeze([]),
          additionalReason:
            "nondeterministic-adapter-not-admitted",
        });
      }

      const abortController =
        runtime.createAbortController();

      const deadlineAt =
        new Date(
          Date.parse(
            startedAt,
          )
          + policy.maximumDurationMilliseconds,
        ).toISOString();

      const context:
        EvaluationSandboxAdapterContext = deepFreeze({
          runId,

          startedAt,

          deadlineAt,

          grantedCapabilities:
            frozenStrings(
              policy.grantedCapabilities,
            ),

          signal:
            abortController.signal,
        });

      let result:
        EvaluationResult;

      try {
        result =
          await adapter.evaluate(
            cloneEvaluationRequest(
              request.evaluation,
            ),
            context,
          );
      } catch (
        error:
          unknown
      ) {
        return createFailedRun({
          runId,
          request,
          descriptor,
          policy,
          attribution,
          runtime,
          startedAt,
          startedMonotonic,
          requestBytes,
          diagnostic:
            diagnosticFromError(
              error,
              "execution",
            ),
        });
      }

      const executionCompletedMonotonic =
        runtime.monotonicNow();

      validateFiniteNumber(
        executionCompletedMonotonic,
        "evaluationSandboxRuntime.monotonicNow",
      );

      const durationMilliseconds =
        normalizedDuration(
          startedMonotonic,
          executionCompletedMonotonic,
        );

      if (
        durationMilliseconds
        > policy.maximumDurationMilliseconds
      ) {
        abortController.abort();

        return createBoundedResultRun({
          runId,
          request,
          descriptor,
          policy,
          attribution,
          runtime,
          startedAt,
          durationMilliseconds,
          requestBytes,
          boundingReasons: [
            "maximum-duration-exceeded",
          ],
          unknowns: [
            "The adapter returned after the declared sandbox duration bound.",
          ],
        });
      }

      try {
        assertEvaluationResult(
          result,
        );
      } catch (
        error:
          unknown
      ) {
        return createFailedRun({
          runId,
          request,
          descriptor,
          policy,
          attribution,
          runtime,
          startedAt,
          startedMonotonic,
          requestBytes,
          durationMilliseconds,
          diagnostic:
            diagnosticFromError(
              error,
              "result-validation",
            ),
        });
      }

      if (
        result.requestId
        !== request.evaluation.id
      ) {
        return createFailedRun({
          runId,
          request,
          descriptor,
          policy,
          attribution,
          runtime,
          startedAt,
          startedMonotonic,
          requestBytes,
          durationMilliseconds,
          diagnostic: {
            code:
              "evaluation-result-request-mismatch",

            severity:
              "error",

            stage:
              "result-validation",

            message:
              "Adapter returned an evaluation result for another request.",
          },
        });
      }

      const resultBytes =
        encodedByteLength(
          result,
        );

      if (
        resultBytes
        > policy.maximumResultBytes
      ) {
        return createBoundedResultRun({
          runId,
          request,
          descriptor,
          policy,
          attribution,
          runtime,
          startedAt,
          durationMilliseconds,
          requestBytes,
          resultBytes,
          boundingReasons: [
            "maximum-result-bytes-exceeded",
          ],
          unknowns: [
            "The evaluation result exceeded the declared sandbox output bound.",
          ],
        });
      }

      const completedAt =
        runtime.now();

      validateTimestamp(
        completedAt,
        "evaluationSandboxRun.completedAt",
      );

      const diagnostics:
        EvaluationSandboxDiagnostic[] =
        [];

      if (
        policy.reportResultUncertainty
        && result.unknowns.length > 0
      ) {
        diagnostics.push({
          code:
            "evaluation-result-contains-unknowns",

          severity:
            "warning",

          stage:
            "completed",

          message:
            "Evaluation completed with explicit unknowns.",
        });
      }

      if (
        policy.reportResultUncertainty
        && result.conflicts.length > 0
      ) {
        diagnostics.push({
          code:
            "evaluation-result-contains-conflicts",

          severity:
            "warning",

          stage:
            "completed",

          message:
            "Evaluation completed with explicit conflicts.",
        });
      }

      const run:
        EvaluationSandboxRun = {
          id:
            runId,

          type:
            EVALUATION_SANDBOX_RUN_TYPE,

          requestId:
            request.id,

          evaluationRequestId:
            request.evaluation.id,

          adapterId:
            descriptor.id,

          adapterName:
            descriptor.name,

          adapterVersion:
            descriptor.version,

          mode:
            descriptor.mode,

          outcome:
            "completed",

          stage:
            "completed",

          evaluationResultId:
            result.id,

          result:
            deepFreeze(
              result,
            ),

          requiredCapabilities:
            frozenStrings(
              descriptor
                .requiredCapabilities,
            ),

          grantedCapabilities:
            frozenStrings(
              policy.grantedCapabilities,
            ),

          requestBytes,

          resultBytes,

          durationMilliseconds,

          bounded:
            false,

          boundingReasons:
            Object.freeze([]),

          diagnostics:
            deepFreeze(
              diagnostics,
            ),

          evidenceIds:
            uniqueStrings([
              ...request.evidenceIds,
              ...result.evidenceIds,
            ]),

          assumptionIds:
            uniqueStrings([
              ...request.assumptionIds,
              ...result.assumptionIds,
            ]),

          unknowns:
            uniqueStrings([
              ...request.unknowns,
              ...descriptor.unknowns,
              ...result.unknowns,
            ]),

          conflicts:
            uniqueStrings([
              ...request.conflicts,
              ...descriptor.conflicts,
              ...result.conflicts,
            ]),

          attribution,

          startedAt,

          completedAt,
        };

      assertEvaluationSandboxRun(
        run,
      );

      return deepFreeze(
        run,
      );
    },

    getAdapter(
      adapterId:
        EvaluationSandboxAdapterId,
    ): EvaluationSandboxAdapter
      | undefined {
      validateRequiredString(
        adapterId,
        "adapterId",
      );

      return adapters.get(
        adapterId,
      );
    },

    listAdapters():
      readonly EvaluationSandboxAdapterDescriptor[] {
      return Object.freeze(
        [
          ...adapters.values(),
        ].map(
          adapter =>
            freezeAdapterDescriptor(
              adapter.descriptor,
            ),
        ),
      );
    },
  });
}


/**
 * Create the canonical in-process evaluator adapter.
 *
 * This adapter supplies structural separation only. It does not provide
 * a process, worker, container, or security boundary.
 */
export function createInProcessEvaluatorAdapter(
  input:
    {
      readonly id:
        EvaluationSandboxAdapterId;

      readonly name:
        string;

      readonly version:
        string;

      readonly evaluator:
        Evaluator;

      readonly deterministic:
        boolean;

      readonly unknowns?:
        readonly string[];

      readonly conflicts?:
        readonly string[];
    },
): EvaluationSandboxAdapter {
  validateRequiredString(
    input.id,
    "inProcessEvaluatorAdapter.id",
  );

  validateRequiredString(
    input.name,
    "inProcessEvaluatorAdapter.name",
  );

  validateRequiredString(
    input.version,
    "inProcessEvaluatorAdapter.version",
  );

  if (
    !isOrdinaryRecord(
      input.evaluator,
    )
    || typeof input.evaluator.evaluate
      !== "function"
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_ADAPTER",
      "In-process evaluator adapter requires a valid evaluator.",
    );
  }

  if (
    typeof input.deterministic
    !== "boolean"
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_FIELD",
      "In-process adapter deterministic flag must be boolean.",
    );
  }

  validateStringCollection(
    input.unknowns
    ?? [],
    "inProcessEvaluatorAdapter.unknowns",
  );

  validateStringCollection(
    input.conflicts
    ?? [],
    "inProcessEvaluatorAdapter.conflicts",
  );

  const descriptor:
    EvaluationSandboxAdapterDescriptor =
    freezeAdapterDescriptor({
      id:
        input.id,

      name:
        input.name,

      version:
        input.version,

      status:
        "active",

      mode:
        "in-process",

      deterministic:
        input.deterministic,

      requiredCapabilities:
        Object.freeze([
          "evaluation",
        ]),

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
    });

  return Object.freeze({
    descriptor,

    evaluate(
      request:
        EvaluationRequest,

      _context:
        EvaluationSandboxAdapterContext,
    ): EvaluationResult {
      return input.evaluator.evaluate(
        request,
      );
    },
  });
}


/**
 * Convenience adapter construction using the canonical evaluator.
 */
export function createCanonicalEvaluatorSandboxAdapter(
  input:
    {
      readonly id:
        EvaluationSandboxAdapterId;

      readonly name:
        string;

      readonly version:
        string;

      readonly evaluatorOptions:
        CreateEvaluatorOptions;

      readonly deterministic:
        boolean;
    },
): EvaluationSandboxAdapter {
  return createInProcessEvaluatorAdapter({
    id:
      input.id,

    name:
      input.name,

    version:
      input.version,

    evaluator:
      createEvaluator(
        input.evaluatorOptions,
      ),

    deterministic:
      input.deterministic,
  });
}


/**
 * Validate a sandbox run crossing module, transport, repository, or test
 * boundaries.
 */
export function assertEvaluationSandboxRun(
  value:
    unknown,
): asserts value is EvaluationSandboxRun {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_RUN",
      "Evaluation sandbox run must be an ordinary object.",
    );
  }

  if (
    value.type
    !== EVALUATION_SANDBOX_RUN_TYPE
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_RUN_TYPE",
      "Evaluation sandbox run has an invalid type discriminator.",
      "evaluationSandboxRun.type",
    );
  }

  validateRequiredString(
    value.id,
    "evaluationSandboxRun.id",
  );

  validateRequiredString(
    value.requestId,
    "evaluationSandboxRun.requestId",
  );

  validateRequiredString(
    value.evaluationRequestId,
    "evaluationSandboxRun.evaluationRequestId",
  );

  validateRequiredString(
    value.adapterId,
    "evaluationSandboxRun.adapterId",
  );

  validateRequiredString(
    value.adapterName,
    "evaluationSandboxRun.adapterName",
  );

  validateRequiredString(
    value.adapterVersion,
    "evaluationSandboxRun.adapterVersion",
  );

  if (
    !isEvaluationSandboxMode(
      value.mode,
    )
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_MODE",
      "Evaluation sandbox run has an unsupported mode.",
    );
  }

  if (
    !isEvaluationSandboxOutcome(
      value.outcome,
    )
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_OUTCOME",
      "Evaluation sandbox run has an unsupported outcome.",
    );
  }

  if (
    !isEvaluationSandboxStage(
      value.stage,
    )
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_STAGE",
      "Evaluation sandbox run has an unsupported stage.",
    );
  }

  if (
    value.evaluationResultId
    !== undefined
  ) {
    validateRequiredString(
      value.evaluationResultId,
      "evaluationSandboxRun.evaluationResultId",
    );
  }

  if (
    value.result !== undefined
  ) {
    assertEvaluationResult(
      value.result,
    );
  }

  validateCapabilityCollection(
    value.requiredCapabilities,
    "evaluationSandboxRun.requiredCapabilities",
  );

  validateCapabilityCollection(
    value.grantedCapabilities,
    "evaluationSandboxRun.grantedCapabilities",
  );

  validateNonNegativeInteger(
    value.requestBytes,
    "evaluationSandboxRun.requestBytes",
  );

  if (
    value.resultBytes !== undefined
  ) {
    validateNonNegativeInteger(
      value.resultBytes,
      "evaluationSandboxRun.resultBytes",
    );
  }

  validateNonNegativeFiniteNumber(
    value.durationMilliseconds,
    "evaluationSandboxRun.durationMilliseconds",
  );

  if (
    typeof value.bounded !== "boolean"
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_FIELD",
      "Evaluation sandbox bounded flag must be boolean.",
    );
  }

  validateStringCollection(
    value.boundingReasons,
    "evaluationSandboxRun.boundingReasons",
  );

  validateDiagnostics(
    value.diagnostics,
  );

  validateStringCollection(
    value.evidenceIds,
    "evaluationSandboxRun.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "evaluationSandboxRun.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "evaluationSandboxRun.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "evaluationSandboxRun.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.startedAt,
    "evaluationSandboxRun.startedAt",
  );

  validateTimestamp(
    value.completedAt,
    "evaluationSandboxRun.completedAt",
  );

  validateRunSemantics(
    value as unknown as
      EvaluationSandboxRun,
  );
}


/**
 * Non-throwing run guard.
 */
export function isEvaluationSandboxRun(
  value:
    unknown,
): value is EvaluationSandboxRun {
  try {
    assertEvaluationSandboxRun(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Vocabulary guards.
 */
export function isEvaluationSandboxAdapterStatus(
  value:
    unknown,
): value is EvaluationSandboxAdapterStatus {
  return includesString(
    EVALUATION_SANDBOX_ADAPTER_STATUSES,
    value,
  );
}


export function isEvaluationSandboxMode(
  value:
    unknown,
): value is EvaluationSandboxMode {
  return includesString(
    EVALUATION_SANDBOX_MODES,
    value,
  );
}


export function isEvaluationSandboxCapability(
  value:
    unknown,
): value is EvaluationSandboxCapability {
  return includesString(
    EVALUATION_SANDBOX_CAPABILITIES,
    value,
  );
}


export function isEvaluationSandboxOutcome(
  value:
    unknown,
): value is EvaluationSandboxOutcome {
  return includesString(
    EVALUATION_SANDBOX_OUTCOMES,
    value,
  );
}


export function isEvaluationSandboxStage(
  value:
    unknown,
): value is EvaluationSandboxStage {
  return includesString(
    EVALUATION_SANDBOX_STAGES,
    value,
  );
}


export function isEvaluationSandboxDiagnosticSeverity(
  value:
    unknown,
): value is EvaluationSandboxDiagnosticSeverity {
  return includesString(
    EVALUATION_SANDBOX_DIAGNOSTIC_SEVERITIES,
    value,
  );
}


/**
 * Sandbox-run helpers.
 */
export function didEvaluationSandboxComplete(
  run:
    EvaluationSandboxRun,
): boolean {
  assertEvaluationSandboxRun(
    run,
  );

  return (
    run.outcome === "completed"
    && run.result !== undefined
    && run.evaluationResultId
      === run.result.id
  );
}


export function wasEvaluationSandboxBounded(
  run:
    EvaluationSandboxRun,
): boolean {
  assertEvaluationSandboxRun(
    run,
  );

  return (
    run.outcome === "bounded"
    || run.bounded
  );
}


export function wasEvaluationSandboxDenied(
  run:
    EvaluationSandboxRun,
): boolean {
  assertEvaluationSandboxRun(
    run,
  );

  return run.outcome === "denied";
}


export function hasEvaluationSandboxFailure(
  run:
    EvaluationSandboxRun,
): boolean {
  assertEvaluationSandboxRun(
    run,
  );

  return (
    run.outcome === "failed"
    || run.diagnostics.some(
      diagnostic =>
        diagnostic.severity
        === "error",
    )
  );
}


/**
 * Create a result for an unavailable adapter.
 */
function createUnavailableAdapterRun(
  input:
    {
      readonly runId:
        EvaluationSandboxRunId;

      readonly request:
        EvaluationSandboxRequest;

      readonly adapterId:
        EvaluationSandboxAdapterId;

      readonly policy:
        EvaluationSandboxPolicy;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        EvaluationSandboxRuntime;

      readonly startedAt:
        string;

      readonly startedMonotonic:
        number;
    },
): EvaluationSandboxRun {
  return finalizeNonCompletedRun({
    runId:
      input.runId,

    request:
      input.request,

    adapterId:
      input.adapterId,

    adapterName:
      "Unavailable adapter",

    adapterVersion:
      "unknown",

    mode:
      "custom",

    outcome:
      "unresolved",

    stage:
      "admission",

    requiredCapabilities:
      Object.freeze([]),

    grantedCapabilities:
      input.policy.grantedCapabilities,

    requestBytes:
      encodedByteLength(
        input.request.evaluation,
      ),

    bounded:
      false,

    boundingReasons:
      Object.freeze([]),

    diagnostics: [
      {
        code:
          "evaluation-sandbox-adapter-unavailable",

        severity:
          "error",

        stage:
          "admission",

        message:
          `Evaluation sandbox adapter ${input.adapterId} is unavailable.`,
      },
    ],

    unknowns: [
      ...input.request.unknowns,
      `Evaluation sandbox adapter ${input.adapterId} is unavailable.`,
    ],

    conflicts:
      input.request.conflicts,

    evidenceIds:
      input.request.evidenceIds,

    assumptionIds:
      input.request.assumptionIds,

    attribution:
      input.attribution,

    runtime:
      input.runtime,

    startedAt:
      input.startedAt,

    startedMonotonic:
      input.startedMonotonic,
  });
}


/**
 * Create a non-applicable run for an inactive adapter.
 */
function createNonApplicableRun(
  input:
    {
      readonly runId:
        EvaluationSandboxRunId;

      readonly request:
        EvaluationSandboxRequest;

      readonly descriptor:
        EvaluationSandboxAdapterDescriptor;

      readonly policy:
        EvaluationSandboxPolicy;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        EvaluationSandboxRuntime;

      readonly startedAt:
        string;

      readonly startedMonotonic:
        number;
    },
): EvaluationSandboxRun {
  return finalizeNonCompletedRun({
    runId:
      input.runId,

    request:
      input.request,

    adapterId:
      input.descriptor.id,

    adapterName:
      input.descriptor.name,

    adapterVersion:
      input.descriptor.version,

    mode:
      input.descriptor.mode,

    outcome:
      "not-applicable",

    stage:
      "admission",

    requiredCapabilities:
      input.descriptor
        .requiredCapabilities,

    grantedCapabilities:
      input.policy
        .grantedCapabilities,

    requestBytes:
      encodedByteLength(
        input.request.evaluation,
      ),

    bounded:
      false,

    boundingReasons:
      Object.freeze([]),

    diagnostics: [
      {
        code:
          "evaluation-sandbox-adapter-not-active",

        severity:
          "information",

        stage:
          "admission",

        message:
          "Evaluation sandbox adapter is not active.",
      },
    ],

    unknowns: [
      ...input.request.unknowns,
      ...input.descriptor.unknowns,
    ],

    conflicts: [
      ...input.request.conflicts,
      ...input.descriptor.conflicts,
    ],

    evidenceIds:
      input.request.evidenceIds,

    assumptionIds:
      input.request.assumptionIds,

    attribution:
      input.attribution,

    runtime:
      input.runtime,

    startedAt:
      input.startedAt,

    startedMonotonic:
      input.startedMonotonic,
  });
}


/**
 * Create a bounded admission run.
 */
function createBoundedAdmissionRun(
  input:
    {
      readonly runId:
        EvaluationSandboxRunId;

      readonly request:
        EvaluationSandboxRequest;

      readonly descriptor:
        EvaluationSandboxAdapterDescriptor;

      readonly policy:
        EvaluationSandboxPolicy;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        EvaluationSandboxRuntime;

      readonly startedAt:
        string;

      readonly startedMonotonic:
        number;

      readonly requestBytes:
        number;

      readonly boundingReasons:
        readonly string[];
    },
): EvaluationSandboxRun {
  return finalizeNonCompletedRun({
    runId:
      input.runId,

    request:
      input.request,

    adapterId:
      input.descriptor.id,

    adapterName:
      input.descriptor.name,

    adapterVersion:
      input.descriptor.version,

    mode:
      input.descriptor.mode,

    outcome:
      "bounded",

    stage:
      "admission",

    requiredCapabilities:
      input.descriptor
        .requiredCapabilities,

    grantedCapabilities:
      input.policy
        .grantedCapabilities,

    requestBytes:
      input.requestBytes,

    bounded:
      true,

    boundingReasons:
      input.boundingReasons,

    diagnostics:
      input.boundingReasons.map(
        reason => ({
          code:
            reason,

          severity:
            "warning" as const,

          stage:
            "admission" as const,

          message:
            `Evaluation sandbox admission bound reached: ${reason}.`,
        }),
      ),

    unknowns: [
      ...input.request.unknowns,
      "Evaluation was not run because a sandbox admission bound was reached.",
    ],

    conflicts: [
      ...input.request.conflicts,
      ...input.descriptor.conflicts,
    ],

    evidenceIds:
      input.request.evidenceIds,

    assumptionIds:
      input.request.assumptionIds,

    attribution:
      input.attribution,

    runtime:
      input.runtime,

    startedAt:
      input.startedAt,

    startedMonotonic:
      input.startedMonotonic,
  });
}


/**
 * Create a capability-denied run.
 */
function createDeniedRun(
  input:
    {
      readonly runId:
        EvaluationSandboxRunId;

      readonly request:
        EvaluationSandboxRequest;

      readonly descriptor:
        EvaluationSandboxAdapterDescriptor;

      readonly policy:
        EvaluationSandboxPolicy;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        EvaluationSandboxRuntime;

      readonly startedAt:
        string;

      readonly startedMonotonic:
        number;

      readonly requestBytes:
        number;

      readonly missingCapabilities:
        readonly EvaluationSandboxCapability[];

      readonly additionalReason?:
        string;
    },
): EvaluationSandboxRun {
  const reasons = [
    ...input.missingCapabilities.map(
      capability =>
        `missing-capability:${capability}`,
    ),

    ...(input.additionalReason
      !== undefined
      ? [
          input.additionalReason,
        ]
      : []),
  ];

  return finalizeNonCompletedRun({
    runId:
      input.runId,

    request:
      input.request,

    adapterId:
      input.descriptor.id,

    adapterName:
      input.descriptor.name,

    adapterVersion:
      input.descriptor.version,

    mode:
      input.descriptor.mode,

    outcome:
      "denied",

    stage:
      "admission",

    requiredCapabilities:
      input.descriptor
        .requiredCapabilities,

    grantedCapabilities:
      input.policy
        .grantedCapabilities,

    requestBytes:
      input.requestBytes,

    bounded:
      false,

    boundingReasons:
      Object.freeze([]),

    diagnostics:
      reasons.map(
        reason => ({
          code:
            reason,

          severity:
            "error" as const,

          stage:
            "admission" as const,

          message:
            `Evaluation sandbox adapter was not admitted: ${reason}.`,
        }),
      ),

    unknowns: [
      ...input.request.unknowns,
      ...input.descriptor.unknowns,
    ],

    conflicts: [
      ...input.request.conflicts,
      ...input.descriptor.conflicts,
      ...reasons,
    ],

    evidenceIds:
      input.request.evidenceIds,

    assumptionIds:
      input.request.assumptionIds,

    attribution:
      input.attribution,

    runtime:
      input.runtime,

    startedAt:
      input.startedAt,

    startedMonotonic:
      input.startedMonotonic,
  });
}


/**
 * Create a failed run.
 */
function createFailedRun(
  input:
    {
      readonly runId:
        EvaluationSandboxRunId;

      readonly request:
        EvaluationSandboxRequest;

      readonly descriptor:
        EvaluationSandboxAdapterDescriptor;

      readonly policy:
        EvaluationSandboxPolicy;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        EvaluationSandboxRuntime;

      readonly startedAt:
        string;

      readonly startedMonotonic:
        number;

      readonly requestBytes:
        number;

      readonly durationMilliseconds?:
        number;

      readonly diagnostic:
        EvaluationSandboxDiagnostic;

    },
): EvaluationSandboxRun {
  if (input.diagnostic.stage === "completed") {
    throw new Error(
      "A failed sandbox run cannot have a completed stage.",
    );
  }

  return finalizeNonCompletedRun({
    runId:
      input.runId,

    request:
      input.request,

    adapterId:
      input.descriptor.id,

    adapterName:
      input.descriptor.name,

    adapterVersion:
      input.descriptor.version,

    mode:
      input.descriptor.mode,

    outcome:
      "failed",

    stage:
      input.diagnostic.stage,

    requiredCapabilities:
      input.descriptor
        .requiredCapabilities,

    grantedCapabilities:
      input.policy
        .grantedCapabilities,

    requestBytes:
      input.requestBytes,

    ...(input.durationMilliseconds
      !== undefined
      ? {
          durationMilliseconds:
            input.durationMilliseconds,
        }
      : {}),

    bounded:
      false,

    boundingReasons:
      Object.freeze([]),

    diagnostics: [
      input.diagnostic,
    ],

    unknowns: [
      ...input.request.unknowns,
      ...input.descriptor.unknowns,
      input.diagnostic.message,
    ],

    conflicts: [
      ...input.request.conflicts,
      ...input.descriptor.conflicts,
    ],

    evidenceIds:
      input.request.evidenceIds,

    assumptionIds:
      input.request.assumptionIds,

    attribution:
      input.attribution,

    runtime:
      input.runtime,

    startedAt:
      input.startedAt,

    startedMonotonic:
      input.startedMonotonic,
  });
}


/**
 * Create a bounded post-execution run.
 *
 * The result is deliberately omitted when its serialized form exceeded
 * the declared result bound.
 */
function createBoundedResultRun(
  input:
    {
      readonly runId:
        EvaluationSandboxRunId;

      readonly request:
        EvaluationSandboxRequest;

      readonly descriptor:
        EvaluationSandboxAdapterDescriptor;

      readonly policy:
        EvaluationSandboxPolicy;

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        EvaluationSandboxRuntime;

      readonly startedAt:
        string;

      readonly durationMilliseconds:
        number;

      readonly requestBytes:
        number;

      readonly resultBytes?:
        number;

      readonly boundingReasons:
        readonly string[];

      readonly unknowns:
        readonly string[];
    },
): EvaluationSandboxRun {
  return finalizeNonCompletedRun({
    runId:
      input.runId,

    request:
      input.request,

    adapterId:
      input.descriptor.id,

    adapterName:
      input.descriptor.name,

    adapterVersion:
      input.descriptor.version,

    mode:
      input.descriptor.mode,

    outcome:
      "bounded",

    stage:
      "result-validation",

    requiredCapabilities:
      input.descriptor
        .requiredCapabilities,

    grantedCapabilities:
      input.policy
        .grantedCapabilities,

    requestBytes:
      input.requestBytes,

    ...(input.resultBytes
      !== undefined
      ? {
          resultBytes:
            input.resultBytes,
        }
      : {}),

    durationMilliseconds:
      input.durationMilliseconds,

    bounded:
      true,

    boundingReasons:
      input.boundingReasons,

    diagnostics:
      input.boundingReasons.map(
        reason => ({
          code:
            reason,

          severity:
            "warning" as const,

          stage:
            "result-validation" as const,

          message:
            `Evaluation sandbox result bound reached: ${reason}.`,
        }),
      ),

    unknowns: [
      ...input.request.unknowns,
      ...input.descriptor.unknowns,
      ...input.unknowns,
    ],

    conflicts: [
      ...input.request.conflicts,
      ...input.descriptor.conflicts,
    ],

    evidenceIds:
      input.request.evidenceIds,

    assumptionIds:
      input.request.assumptionIds,

    attribution:
      input.attribution,

    runtime:
      input.runtime,

    startedAt:
      input.startedAt,

    startedMonotonic:
      0,
  });
}


/**
 * Finalize one non-completed run.
 */
function finalizeNonCompletedRun(
  input:
    {
      readonly runId:
        EvaluationSandboxRunId;

      readonly request:
        EvaluationSandboxRequest;

      readonly adapterId:
        EvaluationSandboxAdapterId;

      readonly adapterName:
        string;

      readonly adapterVersion:
        string;

      readonly mode:
        EvaluationSandboxMode;

      readonly outcome:
        Exclude<
          EvaluationSandboxOutcome,
          "completed"
        >;

      readonly stage:
        Exclude<
          EvaluationSandboxStage,
          "completed"
        >;

      readonly requiredCapabilities:
        readonly EvaluationSandboxCapability[];

      readonly grantedCapabilities:
        readonly EvaluationSandboxCapability[];

      readonly requestBytes:
        number;

      readonly resultBytes?:
        number;

      readonly durationMilliseconds?:
        number;

      readonly bounded:
        boolean;

      readonly boundingReasons:
        readonly string[];

      readonly diagnostics:
        readonly EvaluationSandboxDiagnostic[];

      readonly evidenceIds:
        readonly string[];

      readonly assumptionIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];

      readonly attribution:
        ReasoningAttribution;

      readonly runtime:
        EvaluationSandboxRuntime;

      readonly startedAt:
        string;

      readonly startedMonotonic:
        number;
    },
): EvaluationSandboxRun {
  const completedMonotonic =
    input.runtime.monotonicNow();

  validateFiniteNumber(
    completedMonotonic,
    "evaluationSandboxRuntime.monotonicNow",
  );

  const durationMilliseconds =
    input.durationMilliseconds
    ?? normalizedDuration(
      input.startedMonotonic,
      completedMonotonic,
    );

  const completedAt =
    input.runtime.now();

  validateTimestamp(
    completedAt,
    "evaluationSandboxRun.completedAt",
  );

  const run:
    EvaluationSandboxRun = {
      id:
        input.runId,

      type:
        EVALUATION_SANDBOX_RUN_TYPE,

      requestId:
        input.request.id,

      evaluationRequestId:
        input.request.evaluation.id,

      adapterId:
        input.adapterId,

      adapterName:
        input.adapterName,

      adapterVersion:
        input.adapterVersion,

      mode:
        input.mode,

      outcome:
        input.outcome,

      stage:
        input.stage,

      requiredCapabilities:
        frozenStrings(
          input.requiredCapabilities,
        ),

      grantedCapabilities:
        frozenStrings(
          input.grantedCapabilities,
        ),

      requestBytes:
        input.requestBytes,

      ...(input.resultBytes
        !== undefined
        ? {
            resultBytes:
              input.resultBytes,
          }
        : {}),

      durationMilliseconds,

      bounded:
        input.bounded,

      boundingReasons:
        frozenStrings(
          input.boundingReasons,
        ),

      diagnostics:
        deepFreeze([
          ...input.diagnostics,
        ]),

      evidenceIds:
        uniqueStrings(
          input.evidenceIds,
        ),

      assumptionIds:
        uniqueStrings(
          input.assumptionIds,
        ),

      unknowns:
        uniqueStrings(
          input.unknowns,
        ),

      conflicts:
        uniqueStrings(
          input.conflicts,
        ),

      attribution:
        input.attribution,

      startedAt:
        input.startedAt,

      completedAt,
    };

  assertEvaluationSandboxRun(
    run,
  );

  return deepFreeze(
    run,
  );
}


/**
 * Validate construction options.
 */
function validateSandboxOptions(
  value:
    unknown,
): asserts value is CreateEvaluationSandboxOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_OPTIONS",
      "Evaluation sandbox options must be an ordinary object.",
    );
  }

  validateSandboxPolicy(
    value.policy,
  );

  validateAttribution(
    value.attribution,
  );

  validateAdapters(
    value.adapters,
  );

  validateRequiredString(
    value.defaultAdapterId,
    "evaluationSandbox.defaultAdapterId",
  );

  if (
    !value.adapters.some(
      adapter =>
        adapter.descriptor.id
        === value.defaultAdapterId,
    )
  ) {
    throw sandboxError(
      "DEFAULT_EVALUATION_SANDBOX_ADAPTER_MISSING",
      "Default evaluation sandbox adapter is not registered.",
    );
  }

  if (
    value.runtime !== undefined
  ) {
    validateSandboxRuntimeInput(
      value.runtime,
    );
  }
}


/**
 * Validate sandbox policy.
 */
function validateSandboxPolicy(
  value:
    unknown,
): asserts value is EvaluationSandboxPolicy {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_POLICY",
      "Evaluation sandbox policy must be an ordinary object.",
    );
  }

  validateNonNegativeInteger(
    value.maximumRequestBytes,
    "evaluationSandboxPolicy.maximumRequestBytes",
  );

  validateNonNegativeInteger(
    value.maximumResultBytes,
    "evaluationSandboxPolicy.maximumResultBytes",
  );

  validateNonNegativeFiniteNumber(
    value.maximumDurationMilliseconds,
    "evaluationSandboxPolicy.maximumDurationMilliseconds",
  );

  validateNonNegativeInteger(
    value.maximumCriteria,
    "evaluationSandboxPolicy.maximumCriteria",
  );

  validateCapabilityCollection(
    value.grantedCapabilities,
    "evaluationSandboxPolicy.grantedCapabilities",
  );

  if (
    typeof value
      .requireDeterministicAdapter
    !== "boolean"
    || typeof value
      .reportResultUncertainty
      !== "boolean"
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_POLICY",
      "Evaluation sandbox policy flags must be boolean.",
    );
  }
}


/**
 * Validate registered adapters.
 */
function validateAdapters(
  value:
    unknown,
): asserts value is readonly EvaluationSandboxAdapter[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_ADAPTERS",
      "Evaluation sandbox adapters must be an array.",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const adapter
    of value
  ) {
    if (
      !isOrdinaryRecord(
        adapter,
      )
      || typeof adapter.evaluate
        !== "function"
    ) {
      throw sandboxError(
        "INVALID_EVALUATION_SANDBOX_ADAPTER",
        "Evaluation sandbox adapter is invalid.",
      );
    }

    validateAdapterDescriptor(
      adapter.descriptor,
    );

    identifiers.push(
      adapter.descriptor.id,
    );
  }

  assertUniqueStrings(
    identifiers,
    "evaluationSandbox.adapters",
  );
}


/**
 * Validate adapter descriptor.
 */
function validateAdapterDescriptor(
  value:
    unknown,
): asserts value is EvaluationSandboxAdapterDescriptor {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_ADAPTER_DESCRIPTOR",
      "Evaluation sandbox adapter descriptor must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "evaluationSandboxAdapter.id",
  );

  validateRequiredString(
    value.name,
    "evaluationSandboxAdapter.name",
  );

  validateRequiredString(
    value.version,
    "evaluationSandboxAdapter.version",
  );

  if (
    !isEvaluationSandboxAdapterStatus(
      value.status,
    )
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_ADAPTER_STATUS",
      "Evaluation sandbox adapter has an unsupported status.",
    );
  }

  if (
    !isEvaluationSandboxMode(
      value.mode,
    )
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_MODE",
      "Evaluation sandbox adapter has an unsupported mode.",
    );
  }

  if (
    value.customMode !== undefined
  ) {
    validateStructuralName(
      value.customMode,
      "evaluationSandboxAdapter.customMode",
    );
  }

  if (
    value.mode === "custom"
    && value.customMode === undefined
  ) {
    throw sandboxError(
      "CUSTOM_EVALUATION_SANDBOX_MODE_WITHOUT_NAME",
      "Custom evaluation sandbox mode requires customMode.",
    );
  }

  if (
    value.mode !== "custom"
    && value.customMode !== undefined
  ) {
    throw sandboxError(
      "NONCUSTOM_EVALUATION_SANDBOX_MODE_WITH_CUSTOM_NAME",
      "Only custom sandbox modes may declare customMode.",
    );
  }

  if (
    typeof value.deterministic
    !== "boolean"
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_FIELD",
      "Adapter deterministic flag must be boolean.",
    );
  }

  validateCapabilityCollection(
    value.requiredCapabilities,
    "evaluationSandboxAdapter.requiredCapabilities",
  );

  validateStringCollection(
    value.unknowns,
    "evaluationSandboxAdapter.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "evaluationSandboxAdapter.conflicts",
  );
}


/**
 * Validate sandbox request.
 */
function validateSandboxRequest(
  value:
    unknown,
): asserts value is EvaluationSandboxRequest {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_REQUEST",
      "Evaluation sandbox request must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "evaluationSandboxRequest.id",
  );

  validateEvaluationRequestShape(
    value.evaluation,
  );

  if (
    value.requestedAdapterId
    !== undefined
  ) {
    validateRequiredString(
      value.requestedAdapterId,
      "evaluationSandboxRequest.requestedAdapterId",
    );
  }

  validateTimestamp(
    value.requestedAt,
    "evaluationSandboxRequest.requestedAt",
  );

  validateStringCollection(
    value.evidenceIds,
    "evaluationSandboxRequest.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "evaluationSandboxRequest.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "evaluationSandboxRequest.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "evaluationSandboxRequest.conflicts",
  );
}


/**
 * The canonical evaluator owns complete EvaluationRequest validation.
 *
 * The sandbox validates only the request structure required to safely
 * inspect admission bounds. The adapter's evaluator performs the
 * canonical semantic validation.
 */
function validateEvaluationRequestShape(
  value:
    unknown,
): asserts value is EvaluationRequest {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_REQUEST",
      "Sandbox evaluation request must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "evaluationRequest.id",
  );

  if (
    !Array.isArray(
      value.criteria,
    )
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_REQUEST",
      "Sandbox evaluation criteria must be an array.",
    );
  }

  validateTimestamp(
    value.requestedAt,
    "evaluationRequest.requestedAt",
  );

  if (
    !isOrdinaryRecord(
      value.subject,
    )
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_REQUEST",
      "Sandbox evaluation subject must be an ordinary object.",
    );
  }
}


/**
 * Validate diagnostics.
 */
function validateDiagnostics(
  value:
    unknown,
): asserts value is readonly EvaluationSandboxDiagnostic[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_DIAGNOSTICS",
      "Evaluation sandbox diagnostics must be an array.",
    );
  }

  for (
    const diagnostic
    of value
  ) {
    if (
      !isOrdinaryRecord(
        diagnostic,
      )
    ) {
      throw sandboxError(
        "INVALID_EVALUATION_SANDBOX_DIAGNOSTIC",
        "Evaluation sandbox diagnostic must be an ordinary object.",
      );
    }

    validateRequiredString(
      diagnostic.code,
      "evaluationSandboxDiagnostic.code",
    );

    if (
      !isEvaluationSandboxDiagnosticSeverity(
        diagnostic.severity,
      )
    ) {
      throw sandboxError(
        "INVALID_EVALUATION_SANDBOX_DIAGNOSTIC",
        "Evaluation sandbox diagnostic has unsupported severity.",
      );
    }

    if (
      !isEvaluationSandboxStage(
        diagnostic.stage,
      )
    ) {
      throw sandboxError(
        "INVALID_EVALUATION_SANDBOX_DIAGNOSTIC",
        "Evaluation sandbox diagnostic has unsupported stage.",
      );
    }

    validateRequiredString(
      diagnostic.message,
      "evaluationSandboxDiagnostic.message",
    );
  }
}


/**
 * Validate run invariants.
 */
function validateRunSemantics(
  run:
    EvaluationSandboxRun,
): void {
  if (
    run.bounded
    !== (
      run.boundingReasons.length > 0
    )
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_BOUNDARY",
      "Sandbox bounded flag and reasons disagree.",
    );
  }

  if (
    run.outcome === "bounded"
    && !run.bounded
  ) {
    throw sandboxError(
      "BOUNDED_EVALUATION_SANDBOX_WITHOUT_BOUNDARY",
      "Bounded sandbox outcome requires explicit bounding structure.",
    );
  }

  if (
    run.outcome !== "bounded"
    && run.bounded
  ) {
    throw sandboxError(
      "NONBOUNDED_EVALUATION_SANDBOX_WITH_BOUNDARY",
      "Only a bounded sandbox outcome may carry bounding reasons.",
    );
  }

  if (
    run.outcome === "completed"
  ) {
    if (
      run.stage !== "completed"
      || run.result === undefined
      || run.evaluationResultId
        === undefined
      || run.evaluationResultId
        !== run.result.id
    ) {
      throw sandboxError(
        "INVALID_COMPLETED_EVALUATION_SANDBOX_RUN",
        "Completed sandbox run requires a matching evaluation result.",
      );
    }
  } else if (
    run.result !== undefined
    || run.evaluationResultId
      !== undefined
  ) {
    throw sandboxError(
      "NONCOMPLETED_EVALUATION_SANDBOX_WITH_RESULT",
      "Non-completed sandbox run cannot expose an evaluation result.",
    );
  }

  if (
    run.outcome === "denied"
    && run.diagnostics.every(
      diagnostic =>
        diagnostic.severity
        !== "error",
    )
  ) {
    throw sandboxError(
      "DENIED_EVALUATION_SANDBOX_WITHOUT_ERROR",
      "Denied sandbox run requires an error diagnostic.",
    );
  }

  if (
    run.outcome === "failed"
    && run.diagnostics.every(
      diagnostic =>
        diagnostic.severity
        !== "error",
    )
  ) {
    throw sandboxError(
      "FAILED_EVALUATION_SANDBOX_WITHOUT_ERROR",
      "Failed sandbox run requires an error diagnostic.",
    );
  }

  if (
    run.durationMilliseconds < 0
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_DURATION",
      "Sandbox duration cannot be negative.",
    );
  }
}


/**
 * Freeze adapter descriptor.
 */
function freezeAdapterDescriptor(
  value:
    EvaluationSandboxAdapterDescriptor,
): EvaluationSandboxAdapterDescriptor {
  return deepFreeze({
    ...value,

    requiredCapabilities:
      frozenStrings(
        value.requiredCapabilities,
      ),

    unknowns:
      frozenStrings(
        value.unknowns,
      ),

    conflicts:
      frozenStrings(
        value.conflicts,
      ),
  });
}


/**
 * Freeze sandbox policy.
 */
function freezeSandboxPolicy(
  value:
    EvaluationSandboxPolicy,
): EvaluationSandboxPolicy {
  return deepFreeze({
    ...value,

    grantedCapabilities:
      frozenStrings(
        value.grantedCapabilities,
      ),
  });
}


/**
 * Clone the evaluator request before crossing the adapter boundary.
 */
function cloneEvaluationRequest(
  value:
    EvaluationRequest,
): EvaluationRequest {
  return deepFreeze(
    clonePortableValue(
      value,
    ) as unknown as
      EvaluationRequest,
  );
}


/**
 * Convert an exception into a portable diagnostic.
 *
 * Stack traces and arbitrary exception fields are deliberately omitted.
 */
function diagnosticFromError(
  error:
    unknown,

  stage:
    EvaluationSandboxStage,
): EvaluationSandboxDiagnostic {
  if (
    error instanceof Error
  ) {
    return Object.freeze({
      code:
        normalizeDiagnosticCode(
          error.name,
        ),

      severity:
        "error",

      stage,

      message:
        error.message.trim()
          .length > 0
          ? error.message
          : "Evaluation sandbox adapter failed.",
    });
  }

  return Object.freeze({
    code:
      "evaluation-sandbox-adapter-failed",

    severity:
      "error",

    stage,

    message:
      typeof error === "string"
      && error.trim().length > 0
        ? error
        : "Evaluation sandbox adapter failed with a non-Error value.",
  });
}


/**
 * Normalize diagnostic code.
 */
function normalizeDiagnosticCode(
  value:
    string,
): string {
  const normalized =
    value
      .trim()
      .replace(
        /([a-z0-9])([A-Z])/g,
        "$1-$2",
      )
      .replace(
        /[^A-Za-z0-9]+/g,
        "-",
      )
      .replace(
        /^-+|-+$/g,
        "",
      )
      .toLowerCase();

  return normalized.length > 0
    ? normalized
    : "evaluation-sandbox-error";
}


/**
 * Serialize portable structure and return its UTF-8 byte length.
 */
function encodedByteLength(
  value:
    unknown,
): number {
  const serialized =
    JSON.stringify(
      value,
    );

  if (
    serialized === undefined
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_SERIALIZATION",
      "Evaluation sandbox value could not be serialized.",
    );
  }

  return new TextEncoder()
    .encode(
      serialized,
    )
    .byteLength;
}


/**
 * Normalize monotonic duration.
 *
 * A regressing clock is treated as zero elapsed time and retained as a
 * structural limitation rather than producing a negative duration.
 */
function normalizedDuration(
  started:
    number,

  completed:
    number,
): number {
  return Math.max(
    0,
    completed - started,
  );
}


/**
 * Sandbox structural/runtime failure vocabulary.
 *
 * Bounded, denied, failed, unresolved, and not-applicable runs are
 * ordinary sandbox outcomes rather than exceptions.
 */
export type EvaluationSandboxErrorCode =
  | "INVALID_EVALUATION_SANDBOX_OPTIONS"
  | "INVALID_EVALUATION_SANDBOX_POLICY"
  | "INVALID_EVALUATION_SANDBOX_ADAPTERS"
  | "INVALID_EVALUATION_SANDBOX_ADAPTER"
  | "INVALID_EVALUATION_SANDBOX_ADAPTER_DESCRIPTOR"
  | "INVALID_EVALUATION_SANDBOX_ADAPTER_STATUS"
  | "DEFAULT_EVALUATION_SANDBOX_ADAPTER_MISSING"
  | "INVALID_EVALUATION_SANDBOX_MODE"
  | "CUSTOM_EVALUATION_SANDBOX_MODE_WITHOUT_NAME"
  | "NONCUSTOM_EVALUATION_SANDBOX_MODE_WITH_CUSTOM_NAME"
  | "INVALID_EVALUATION_SANDBOX_REQUEST"
  | "INVALID_EVALUATION_SANDBOX_RUN"
  | "INVALID_EVALUATION_SANDBOX_RUN_TYPE"
  | "INVALID_EVALUATION_SANDBOX_OUTCOME"
  | "INVALID_EVALUATION_SANDBOX_STAGE"
  | "INVALID_EVALUATION_SANDBOX_DIAGNOSTICS"
  | "INVALID_EVALUATION_SANDBOX_DIAGNOSTIC"
  | "INVALID_EVALUATION_SANDBOX_BOUNDARY"
  | "BOUNDED_EVALUATION_SANDBOX_WITHOUT_BOUNDARY"
  | "NONBOUNDED_EVALUATION_SANDBOX_WITH_BOUNDARY"
  | "INVALID_COMPLETED_EVALUATION_SANDBOX_RUN"
  | "NONCOMPLETED_EVALUATION_SANDBOX_WITH_RESULT"
  | "DENIED_EVALUATION_SANDBOX_WITHOUT_ERROR"
  | "FAILED_EVALUATION_SANDBOX_WITHOUT_ERROR"
  | "INVALID_EVALUATION_SANDBOX_DURATION"
  | "INVALID_EVALUATION_SANDBOX_SERIALIZATION"
  | "INVALID_EVALUATION_SANDBOX_CAPABILITY"
  | "INVALID_EVALUATION_SANDBOX_RUNTIME"
  | "INVALID_EVALUATION_SANDBOX_ATTRIBUTION"
  | "INVALID_EVALUATION_SANDBOX_TIMESTAMP"
  | "INVALID_EVALUATION_SANDBOX_NUMBER"
  | "INVALID_EVALUATION_SANDBOX_FIELD"
  | "DUPLICATE_EVALUATION_SANDBOX_VALUE";


export interface EvaluationSandboxErrorOptions {
  readonly code:
    EvaluationSandboxErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical sandbox structural/runtime failure.
 */
export class EvaluationSandboxError
  extends Error {

  readonly code:
    EvaluationSandboxErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      EvaluationSandboxErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "EvaluationSandboxError";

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


function sandboxError(
  code:
    EvaluationSandboxErrorCode,

  message:
    string,

  path?:
    string,
): EvaluationSandboxError {
  return new EvaluationSandboxError({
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
 * Validate runtime injection.
 */
function validateSandboxRuntimeInput(
  value:
    unknown,
): asserts value is Partial<
  EvaluationSandboxRuntime
> {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.now !== undefined
      && typeof value.now !== "function"
    )
    || (
      value.monotonicNow !== undefined
      && typeof value.monotonicNow
        !== "function"
    )
    || (
      value.createId !== undefined
      && typeof value.createId
        !== "function"
    )
    || (
      value.createAbortController
      !== undefined
      && typeof value
        .createAbortController
        !== "function"
    )
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_RUNTIME",
      "Evaluation sandbox runtime is invalid.",
    );
  }
}


/**
 * Construct runtime without consuming caller-supplied values merely for
 * validation.
 */
function createSandboxRuntime(
  input:
    Partial<
      EvaluationSandboxRuntime
    >
    | undefined,
): EvaluationSandboxRuntime {
  return Object.freeze({
    now:
      input?.now
      ?? (() =>
        new Date()
          .toISOString()),

    monotonicNow:
      input?.monotonicNow
      ?? (() =>
        performance.now()),

createId:
  input?.createId
  ?? (
    (prefix: string) =>
      `${prefix}_${crypto.randomUUID()}`
  ),

    createAbortController:
      input?.createAbortController
      ?? (() =>
        new AbortController()),
  });
}


/**
 * Validate attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is ReasoningAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_ATTRIBUTION",
      "Evaluation sandbox attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "evaluationSandboxAttribution.observerContextId",
  );

  for (
    const item
    of [
      value.operationId,
      value.contextId,
      value.reasonerId,
      value.reasonerVersion,
    ]
  ) {
    if (
      item !== undefined
    ) {
      validateRequiredString(
        item,
        "evaluationSandboxAttribution",
      );
    }
  }
}


/**
 * Freeze attribution.
 */
function freezeAttribution(
  value:
    ReasoningAttribution,
): ReasoningAttribution {
  return Object.freeze({
    ...value,
  });
}


/**
 * Validate capability collection.
 */
function validateCapabilityCollection(
  value:
    unknown,

  path:
    string,
): asserts value is readonly EvaluationSandboxCapability[] {
  if (
    !Array.isArray(
      value,
    )
    || value.some(
      capability =>
        !isEvaluationSandboxCapability(
          capability,
        ),
    )
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_CAPABILITY",
      `${path} contains an unsupported capability.`,
      path,
    );
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
  );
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
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_FIELD",
      `${path} contains unsupported characters.`,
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
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_FIELD",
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
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_FIELD",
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
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


function validateFiniteNumber(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isFinite(
      value,
    )
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_NUMBER",
      `${path} must be a finite number.`,
      path,
    );
  }
}


function validateNonNegativeFiniteNumber(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  validateFiniteNumber(
    value,
    path,
  );

  if (
    value < 0
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_NUMBER",
      `${path} must be non-negative.`,
      path,
    );
  }
}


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
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_NUMBER",
      `${path} must be a non-negative safe integer.`,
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
      throw sandboxError(
        "DUPLICATE_EVALUATION_SANDBOX_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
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


function frozenStrings<
  T extends string,
>(
  values:
    readonly T[],
): readonly T[] {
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
      vocabulary as readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Portable clone used before crossing the adapter boundary.
 */
function clonePortableValue(
  value:
    unknown,
): unknown {
  if (
    value === null
    || typeof value === "string"
    || typeof value === "boolean"
  ) {
    return value;
  }

  if (
    typeof value === "number"
  ) {
    if (
      !Number.isFinite(
        value,
      )
    ) {
      throw sandboxError(
        "INVALID_EVALUATION_SANDBOX_SERIALIZATION",
        "Sandbox request contains a non-finite number.",
      );
    }

    return value;
  }

  if (
    Array.isArray(
      value,
    )
  ) {
    return Object.freeze(
      value.map(
        clonePortableValue,
      ),
    );
  }

  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw sandboxError(
      "INVALID_EVALUATION_SANDBOX_SERIALIZATION",
      "Sandbox request contains unsupported runtime structure.",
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
          clonePortableValue(
            item,
          ),
        ],
      ),
    ),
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
