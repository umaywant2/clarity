/**
 * NIMMS / OpenLoop
 * Canonical orchestration cycle.
 *
 * An OpenLoopCycle coordinates one application-facing traversal around
 * the SAI kernel.
 *
 * The cycle receives an application-owned input and moves through
 * explicit orchestration stages:
 *
 *   received
 *       ↓
 *   prepared
 *       ↓
 *   authority verification
 *       ↓
 *   risk evaluation
 *       ↓
 *   SAI dispatch
 *       ↓
 *   optional persistence
 *       ↓
 *   completed
 *
 * The cycle may stop with:
 *
 *   - denied;
 *   - deferred;
 *   - failed;
 *   - canceled.
 *
 * It records:
 *
 *   - stable cycle and correlation identity;
 *   - current lifecycle state;
 *   - immutable stage events;
 *   - verified authority and risk admissions;
 *   - the exact SAI request and result;
 *   - optional persistence references;
 *   - evidence, conflicts, and unknowns;
 *   - start and completion times.
 *
 * It does NOT:
 *
 *   - perform structural reasoning itself;
 *   - redefine SAI operators;
 *   - infer authority;
 *   - infer operational risk;
 *   - persist output without an explicit persistence adapter;
 *   - treat model output as truth;
 *   - silently retry a failed stage;
 *   - hide denied or deferred execution;
 *   - rewrite earlier cycle events.
 *
 * Core invariants:
 *
 *   prepared             != authorized
 *   authority verified   != risk allowed
 *   risk allowed         != SAI completed
 *   SAI completed        != output persisted
 *   cycle completed      != result true
 *   denied               != runtime failure
 *   deferred             != runtime failure
 *   cancellation         != historical erasure
 *   callback completed   != side effect verified
 */

import type {
  SaiKernel,
  SaiKernelAdmission,
  SaiKernelAuthorityAdmission,
  SaiKernelRequest,
  SaiKernelResult,
  SaiKernelRiskAdmission,
} from "../sai/kernel";


/**
 * OpenLoop-cycle discriminator.
 */
export const OPENLOOP_CYCLE_TYPE =
  "openloop-cycle" as const;


/**
 * Cycle lifecycle.
 */
export const OPENLOOP_CYCLE_STATUSES =
  Object.freeze([
    "received",
    "preparing",
    "verifying-authority",
    "evaluating-risk",
    "dispatching",
    "persisting",
    "completed",
    "denied",
    "deferred",
    "failed",
    "canceled",
  ] as const);


export type OpenLoopCycleStatus =
  typeof OPENLOOP_CYCLE_STATUSES[number];


/**
 * Stable stage names.
 */
export const OPENLOOP_CYCLE_STAGES =
  Object.freeze([
    "receive",
    "prepare",
    "authority",
    "risk",
    "dispatch",
    "persist",
    "complete",
  ] as const);


export type OpenLoopCycleStage =
  typeof OPENLOOP_CYCLE_STAGES[number];


/**
 * Stage-event outcome.
 */
export const OPENLOOP_STAGE_OUTCOMES =
  Object.freeze([
    "started",
    "completed",
    "denied",
    "deferred",
    "failed",
    "skipped",
    "canceled",
  ] as const);


export type OpenLoopStageOutcome =
  typeof OPENLOOP_STAGE_OUTCOMES[number];


/**
 * Authority verification result used before kernel admission.
 *
 * `verified` carries the exact kernel admission.
 * `denied` and `deferred` remain orchestration outcomes and are not
 * converted into malformed kernel requests.
 */
export type OpenLoopAuthorityDecision =
  | {
      readonly status:
        "verified";

      readonly admission:
        SaiKernelAuthorityAdmission;

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    }
  | {
      readonly status:
        "denied"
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
 * Risk evaluation result used before kernel admission.
 */
export type OpenLoopRiskDecision =
  | {
      readonly status:
        "allowed";

      readonly admission:
        SaiKernelRiskAdmission;

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    }
  | {
      readonly status:
        "denied"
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
 * Result from optional persistence.
 *
 * Persistence references identify application-owned durable artifacts.
 * They do not alter the kernel result.
 */
export interface OpenLoopPersistenceResult {
  readonly referenceIds:
    readonly string[];

  readonly persistedAt:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Runtime capabilities supplied to the cycle.
 *
 * Time and identifier creation remain injectable for deterministic
 * testing.
 */
export interface OpenLoopCycleRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Context passed to preparation.
 */
export interface OpenLoopPrepareContext<
  TInput,
> {
  readonly cycleId:
    string;

  readonly correlationId:
    string;

  readonly input:
    TInput;

  readonly startedAt:
    string;
}


/**
 * Context passed to authority verification.
 */
export interface OpenLoopAuthorityContext<
  TInput,
  TPrepared,
> {
  readonly cycleId:
    string;

  readonly correlationId:
    string;

  readonly input:
    TInput;

  readonly prepared:
    TPrepared;
}


/**
 * Context passed to risk evaluation.
 */
export interface OpenLoopRiskContext<
  TInput,
  TPrepared,
> extends
  OpenLoopAuthorityContext<
    TInput,
    TPrepared
  > {
  readonly authority:
    SaiKernelAuthorityAdmission;
}


/**
 * Context supplied when constructing the admitted kernel request.
 */
export interface OpenLoopRequestContext<
  TInput,
  TPrepared,
> extends
  OpenLoopRiskContext<
    TInput,
    TPrepared
  > {
  readonly risk:
    SaiKernelRiskAdmission;

  readonly admission:
    SaiKernelAdmission;
}


/**
 * Optional persistence context.
 */
export interface OpenLoopPersistenceContext<
  TInput,
  TPrepared,
  TOutput,
> extends
  OpenLoopRequestContext<
    TInput,
    TPrepared
  > {
  readonly request:
    SaiKernelRequest;

  readonly result:
    SaiKernelResult<TOutput>;
}


/**
 * Explicit cycle hooks.
 *
 * Each hook owns one orchestration concern. None receives permission to
 * mutate the SAI kernel or earlier cycle history.
 */
export interface OpenLoopCycleHooks<
  TInput,
  TPrepared,
  TOperatorInput,
  TOperatorOutput,
> {
  readonly prepare:
    (
      context:
        OpenLoopPrepareContext<
          TInput
        >,
    ) =>
      | TPrepared
      | Promise<TPrepared>;

  readonly verifyAuthority:
    (
      context:
        OpenLoopAuthorityContext<
          TInput,
          TPrepared
        >,
    ) =>
      | OpenLoopAuthorityDecision
      | Promise<
          OpenLoopAuthorityDecision
        >;

  readonly evaluateRisk:
    (
      context:
        OpenLoopRiskContext<
          TInput,
          TPrepared
        >,
    ) =>
      | OpenLoopRiskDecision
      | Promise<
          OpenLoopRiskDecision
        >;

  readonly createRequest:
    (
      context:
        OpenLoopRequestContext<
          TInput,
          TPrepared
        >,
    ) =>
      SaiKernelRequest<
        TOperatorInput
      >;

  readonly persist?:
    (
      context:
        OpenLoopPersistenceContext<
          TInput,
          TPrepared,
          TOperatorOutput
        >,
    ) =>
      | OpenLoopPersistenceResult
      | Promise<
          OpenLoopPersistenceResult
        >;
}


/**
 * Construction options.
 */
export interface OpenLoopCycleOptions<
  TInput,
  TPrepared,
  TOperatorInput,
  TOperatorOutput,
> {
  readonly kernel:
    SaiKernel;

  readonly hooks:
    OpenLoopCycleHooks<
      TInput,
      TPrepared,
      TOperatorInput,
      TOperatorOutput
    >;

  readonly runtime?:
    Partial<
      OpenLoopCycleRuntime
    >;
}


/**
 * One immutable lifecycle event.
 */
export interface OpenLoopCycleEvent {
  readonly id:
    string;

  readonly stage:
    OpenLoopCycleStage;

  readonly outcome:
    OpenLoopStageOutcome;

  readonly status:
    OpenLoopCycleStatus;

  readonly occurredAt:
    string;

  readonly message?:
    string;
}


/**
 * Successful completed cycle.
 */
export interface CompletedOpenLoopCycle<
  TInput,
  TPrepared,
  TOperatorInput,
  TOperatorOutput,
> {
  readonly id:
    string;

  readonly type:
    typeof OPENLOOP_CYCLE_TYPE;

  readonly correlationId:
    string;

  readonly status:
    "completed";

  readonly input:
    TInput;

  readonly prepared:
    TPrepared;

  readonly authority:
    SaiKernelAuthorityAdmission;

  readonly risk:
    SaiKernelRiskAdmission;

  readonly request:
    SaiKernelRequest<
      TOperatorInput
    >;

  readonly result:
    SaiKernelResult<
      TOperatorOutput
    >;

  readonly persistence?:
    OpenLoopPersistenceResult;

  readonly events:
    readonly OpenLoopCycleEvent[];

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly startedAt:
    string;

  readonly completedAt:
    string;
}


/**
 * Cycle that stopped without kernel completion.
 *
 * Denial and deferral remain explicit results rather than exceptions.
 */
export interface StoppedOpenLoopCycle<
  TInput,
  TPrepared,
> {
  readonly id:
    string;

  readonly type:
    typeof OPENLOOP_CYCLE_TYPE;

  readonly correlationId:
    string;

  readonly status:
    "denied"
    | "deferred"
    | "canceled";

  readonly input:
    TInput;

  readonly prepared?:
    TPrepared;

  readonly reason:
    string;

  readonly events:
    readonly OpenLoopCycleEvent[];

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly startedAt:
    string;

  readonly completedAt:
    string;
}


/**
 * OpenLoop cycle result.
 *
 * Runtime failures are thrown as OpenLoopCycleError. Expected denial,
 * deferral, and cancellation are returned structurally.
 */
export type OpenLoopCycleResult<
  TInput,
  TPrepared,
  TOperatorInput,
  TOperatorOutput,
> =
  | CompletedOpenLoopCycle<
      TInput,
      TPrepared,
      TOperatorInput,
      TOperatorOutput
    >
  | StoppedOpenLoopCycle<
      TInput,
      TPrepared
    >;


/**
 * Input accepted by run().
 */
export interface RunOpenLoopCycleInput<
  TInput,
> {
  readonly id?:
    string;

  readonly correlationId:
    string;

  readonly input:
    TInput;

  /**
   * Cancellation is checked between stages.
   *
   * Cancellation does not interrupt an already-running hook.
   */
  readonly signal?:
    AbortSignal;
}


/**
 * Public immutable cycle runner.
 */
export interface OpenLoopCycle<
  TInput,
  TPrepared,
  TOperatorInput,
  TOperatorOutput,
> {
  run(
    input:
      RunOpenLoopCycleInput<
        TInput
      >,
  ): Promise<
    OpenLoopCycleResult<
      TInput,
      TPrepared,
      TOperatorInput,
      TOperatorOutput
    >
  >;
}


/**
 * Create one OpenLoop cycle runner.
 *
 * A runner is reusable. Every run receives fresh identity, event
 * history, and local orchestration state.
 */
export function createOpenLoopCycle<
  TInput = unknown,
  TPrepared = unknown,
  TOperatorInput = unknown,
  TOperatorOutput = unknown,
>(
  options:
    OpenLoopCycleOptions<
      TInput,
      TPrepared,
      TOperatorInput,
      TOperatorOutput
    >,
): OpenLoopCycle<
  TInput,
  TPrepared,
  TOperatorInput,
  TOperatorOutput
> {
  validateOptions(
    options,
  );

  const runtime =
    createRuntime(
      options.runtime,
    );

  return Object.freeze({
    async run(
      input:
        RunOpenLoopCycleInput<
          TInput
        >,
    ) {
      validateRunInput(
        input,
      );

      const id =
        input.id
        ?? runtime.createId(
          "openloop",
        );

      validateRequiredString(
        id,
        "cycle.id",
      );

      const startedAt =
        runtime.now();

      validateTimestamp(
        startedAt,
        "cycle.startedAt",
      );

      const events:
        OpenLoopCycleEvent[] = [];

      const addEvent = (
        stage:
          OpenLoopCycleStage,

        outcome:
          OpenLoopStageOutcome,

        status:
          OpenLoopCycleStatus,

        message?:
          string,
      ): void => {
        const occurredAt =
          runtime.now();

        validateTimestamp(
          occurredAt,
          "cycle.event.occurredAt",
        );

        events.push(
          Object.freeze({
            id:
              runtime.createId(
                "event",
              ),

            stage,

            outcome,

            status,

            occurredAt,

            ...(message !== undefined
              ? {
                  message,
                }
              : {}),
          }),
        );
      };

      addEvent(
        "receive",
        "completed",
        "received",
      );

      const cancellation =
        (): StoppedOpenLoopCycle<
          TInput,
          TPrepared
        > | undefined => {
          if (
            input.signal?.aborted
            !== true
          ) {
            return undefined;
          }

          addEvent(
            "complete",
            "canceled",
            "canceled",
            "OpenLoop cycle was canceled.",
          );

          return freezeStoppedCycle({
            id,
            type:
              OPENLOOP_CYCLE_TYPE,
            correlationId:
              input.correlationId,
            status:
              "canceled",
            input:
              input.input,
            reason:
              "OpenLoop cycle was canceled.",
            events,
            evidenceIds: [],
            unknowns: [],
            conflicts: [],
            startedAt,
            completedAt:
              runtime.now(),
          });
        };

      const canceledBeforePrepare =
        cancellation();

      if (
        canceledBeforePrepare
        !== undefined
      ) {
        return canceledBeforePrepare;
      }

      try {
        addEvent(
          "prepare",
          "started",
          "preparing",
        );

        const prepared =
          await options.hooks.prepare({
            cycleId:
              id,

            correlationId:
              input.correlationId,

            input:
              input.input,

            startedAt,
          });

        addEvent(
          "prepare",
          "completed",
          "preparing",
        );

        const canceledBeforeAuthority =
          cancellation();

        if (
          canceledBeforeAuthority
          !== undefined
        ) {
          return freezeStoppedCycle({
            ...canceledBeforeAuthority,
            prepared,
          });
        }

        addEvent(
          "authority",
          "started",
          "verifying-authority",
        );

        const authorityDecision =
          await options
            .hooks
            .verifyAuthority({
              cycleId:
                id,

              correlationId:
                input.correlationId,

              input:
                input.input,

              prepared,
            });

        validateAuthorityDecision(
          authorityDecision,
        );

        if (
          authorityDecision.status
          !== "verified"
        ) {
          addEvent(
            "authority",
            authorityDecision.status,
            authorityDecision.status,
            authorityDecision.reason,
          );

          return freezeStoppedCycle({
            id,
            type:
              OPENLOOP_CYCLE_TYPE,
            correlationId:
              input.correlationId,
            status:
              authorityDecision.status,
            input:
              input.input,
            prepared,
            reason:
              authorityDecision.reason,
            events,
            evidenceIds:
              authorityDecision
                .evidenceIds,
            unknowns:
              authorityDecision
                .unknowns,
            conflicts:
              authorityDecision
                .conflicts,
            startedAt,
            completedAt:
              runtime.now(),
          });
        }

        addEvent(
          "authority",
          "completed",
          "verifying-authority",
        );

        const canceledBeforeRisk =
          cancellation();

        if (
          canceledBeforeRisk
          !== undefined
        ) {
          return freezeStoppedCycle({
            ...canceledBeforeRisk,
            prepared,
            evidenceIds:
              authorityDecision
                .evidenceIds,
            unknowns:
              authorityDecision
                .unknowns,
            conflicts:
              authorityDecision
                .conflicts,
          });
        }

        addEvent(
          "risk",
          "started",
          "evaluating-risk",
        );

        const riskDecision =
          await options
            .hooks
            .evaluateRisk({
              cycleId:
                id,

              correlationId:
                input.correlationId,

              input:
                input.input,

              prepared,

              authority:
                authorityDecision
                  .admission,
            });

        validateRiskDecision(
          riskDecision,
        );

        if (
          riskDecision.status
          !== "allowed"
        ) {
          addEvent(
            "risk",
            riskDecision.status,
            riskDecision.status,
            riskDecision.reason,
          );

          return freezeStoppedCycle({
            id,
            type:
              OPENLOOP_CYCLE_TYPE,
            correlationId:
              input.correlationId,
            status:
              riskDecision.status,
            input:
              input.input,
            prepared,
            reason:
              riskDecision.reason,
            events,
            evidenceIds:
              uniqueStrings([
                ...authorityDecision
                  .evidenceIds,
                ...riskDecision
                  .evidenceIds,
              ]),
            unknowns:
              uniqueStrings([
                ...authorityDecision
                  .unknowns,
                ...riskDecision
                  .unknowns,
              ]),
            conflicts:
              uniqueStrings([
                ...authorityDecision
                  .conflicts,
                ...riskDecision
                  .conflicts,
              ]),
            startedAt,
            completedAt:
              runtime.now(),
          });
        }

        addEvent(
          "risk",
          "completed",
          "evaluating-risk",
        );

        const admission:
          SaiKernelAdmission =
          Object.freeze({
            authority:
              authorityDecision
                .admission,

            risk:
              riskDecision.admission,
          });

        const request =
          options.hooks.createRequest({
            cycleId:
              id,

            correlationId:
              input.correlationId,

            input:
              input.input,

            prepared,

            authority:
              authorityDecision
                .admission,

            risk:
              riskDecision.admission,

            admission,
          });

        validateRequestComposition(
          request,
          input.correlationId,
          admission,
        );

        const canceledBeforeDispatch =
          cancellation();

        if (
          canceledBeforeDispatch
          !== undefined
        ) {
          return freezeStoppedCycle({
            ...canceledBeforeDispatch,
            prepared,
            evidenceIds:
              uniqueStrings([
                ...authorityDecision
                  .evidenceIds,
                ...riskDecision
                  .evidenceIds,
              ]),
            unknowns:
              uniqueStrings([
                ...authorityDecision
                  .unknowns,
                ...riskDecision
                  .unknowns,
              ]),
            conflicts:
              uniqueStrings([
                ...authorityDecision
                  .conflicts,
                ...riskDecision
                  .conflicts,
              ]),
          });
        }

        addEvent(
          "dispatch",
          "started",
          "dispatching",
        );

        const result =
          await options.kernel
            .execute<
              TOperatorInput,
              TOperatorOutput
            >(
              request,
            );

        addEvent(
          "dispatch",
          "completed",
          "dispatching",
        );

        let persistence:
          OpenLoopPersistenceResult
          | undefined;

        if (
          options.hooks.persist
          !== undefined
        ) {
          addEvent(
            "persist",
            "started",
            "persisting",
          );

          persistence =
            await options
              .hooks
              .persist({
                cycleId:
                  id,

                correlationId:
                  input.correlationId,

                input:
                  input.input,

                prepared,

                authority:
                  authorityDecision
                    .admission,

                risk:
                  riskDecision
                    .admission,

                admission,

                request,

                result,
              });

          validatePersistenceResult(
            persistence,
          );

          addEvent(
            "persist",
            "completed",
            "persisting",
          );
        } else {
          addEvent(
            "persist",
            "skipped",
            "persisting",
            "No persistence adapter was supplied.",
          );
        }

        const completedAt =
          runtime.now();

        validateTimestamp(
          completedAt,
          "cycle.completedAt",
        );

        addEvent(
          "complete",
          "completed",
          "completed",
        );

        const completed:
          CompletedOpenLoopCycle<
            TInput,
            TPrepared,
            TOperatorInput,
            TOperatorOutput
          > = {
            id,

            type:
              OPENLOOP_CYCLE_TYPE,

            correlationId:
              input.correlationId,

            status:
              "completed",

            input:
              input.input,

            prepared,

            authority:
              authorityDecision
                .admission,

            risk:
              riskDecision.admission,

            request,

            result,

            ...(persistence
              !== undefined
              ? {
                  persistence,
                }
              : {}),

            events:
              Object.freeze([
                ...events,
              ]),

            evidenceIds:
              uniqueStrings([
                ...authorityDecision
                  .evidenceIds,
                ...riskDecision
                  .evidenceIds,
                ...(
                  persistence
                    ?.evidenceIds
                  ?? []
                ),
              ]),

            unknowns:
              uniqueStrings([
                ...authorityDecision
                  .unknowns,
                ...riskDecision
                  .unknowns,
                ...result.unknowns,
                ...(
                  persistence
                    ?.unknowns
                  ?? []
                ),
              ]),

            conflicts:
              uniqueStrings([
                ...authorityDecision
                  .conflicts,
                ...riskDecision
                  .conflicts,
                ...result.conflicts,
                ...(
                  persistence
                    ?.conflicts
                  ?? []
                ),
              ]),

            startedAt,

            completedAt,
          };

        return deepFreeze(
          completed,
        );
      } catch (
        error:
          unknown
      ) {
        addEvent(
          currentFailureStage(
            events,
          ),
          "failed",
          "failed",
          error instanceof Error
            ? error.message
            : "OpenLoop cycle failed.",
        );

        throw normalizeCycleError(
          error,
          id,
          input.correlationId,
          events,
        );
      }
    },
  });
}


/**
 * Validate one completed cycle result.
 */
export function assertCompletedOpenLoopCycle(
  value:
    unknown,
): asserts value is CompletedOpenLoopCycle<
  unknown,
  unknown,
  unknown,
  unknown
> {
  if (
    !isOrdinaryRecord(
      value,
    )
    || value.type
    !== OPENLOOP_CYCLE_TYPE
    || value.status !== "completed"
  ) {
    throw cycleError(
      "INVALID_COMPLETED_CYCLE",
      "Completed OpenLoop cycle has an invalid envelope.",
    );
  }

  validateRequiredString(
    value.id,
    "cycle.id",
  );

  validateCorrelationId(
    value.correlationId,
  );

  validateTimestamp(
    value.startedAt,
    "cycle.startedAt",
  );

  validateTimestamp(
    value.completedAt,
    "cycle.completedAt",
  );

  validateEvents(
    value.events,
  );
}


/**
 * Runtime guards.
 */
export function isOpenLoopCycleStatus(
  value:
    unknown,
): value is OpenLoopCycleStatus {
  return includesString(
    OPENLOOP_CYCLE_STATUSES,
    value,
  );
}


export function isOpenLoopCycleStage(
  value:
    unknown,
): value is OpenLoopCycleStage {
  return includesString(
    OPENLOOP_CYCLE_STAGES,
    value,
  );
}


export function isOpenLoopStageOutcome(
  value:
    unknown,
): value is OpenLoopStageOutcome {
  return includesString(
    OPENLOOP_STAGE_OUTCOMES,
    value,
  );
}


/**
 * Return whether a cycle result reached kernel completion.
 */
export function isCompletedOpenLoopCycle(
  value:
    OpenLoopCycleResult<
      unknown,
      unknown,
      unknown,
      unknown
    >,
): value is CompletedOpenLoopCycle<
  unknown,
  unknown,
  unknown,
  unknown
> {
  return value.status === "completed";
}


/**
 * Validate construction.
 */
function validateOptions<
  TInput,
  TPrepared,
  TOperatorInput,
  TOperatorOutput
>(
  value:
    OpenLoopCycleOptions<
      TInput,
      TPrepared,
      TOperatorInput,
      TOperatorOutput
    >,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
    || !isOrdinaryRecord(
      value.kernel,
    )
    || typeof value.kernel.execute
    !== "function"
    || !isOrdinaryRecord(
      value.hooks,
    )
  ) {
    throw cycleError(
      "INVALID_CYCLE_OPTIONS",
      "OpenLoop cycle requires a kernel and explicit hooks.",
    );
  }

  for (
    const name
    of [
      "prepare",
      "verifyAuthority",
      "evaluateRisk",
      "createRequest",
    ] as const
  ) {
    if (
      typeof value.hooks[name]
      !== "function"
    ) {
      throw cycleError(
        "INVALID_CYCLE_HOOK",
        `OpenLoop cycle hook "${name}" is required.`,
      );
    }
  }

  if (
    value.hooks.persist
    !== undefined
    && typeof value.hooks.persist
    !== "function"
  ) {
    throw cycleError(
      "INVALID_CYCLE_HOOK",
      "OpenLoop persistence hook must be a function.",
    );
  }
}


/**
 * Validate one run input.
 */
function validateRunInput(
  value:
    RunOpenLoopCycleInput<
      unknown
    >,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw cycleError(
      "INVALID_CYCLE_INPUT",
      "OpenLoop cycle input must be an ordinary object.",
    );
  }

  validateCorrelationId(
    value.correlationId,
  );

  if (
    !Object.prototype
      .hasOwnProperty
      .call(
        value,
        "input",
      )
  ) {
    throw cycleError(
      "MISSING_CYCLE_INPUT",
      "OpenLoop cycle requires an explicit input body.",
    );
  }
}


/**
 * Validate authority decision.
 */
function validateAuthorityDecision(
  value:
    OpenLoopAuthorityDecision,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw cycleError(
      "INVALID_AUTHORITY_DECISION",
      "Authority hook returned an invalid decision.",
    );
  }

  validateDecisionCollections(
    value,
  );

  if (
    value.status === "verified"
  ) {
    if (
      !isOrdinaryRecord(
        value.admission,
      )
      || value.admission.status
      !== "verified"
    ) {
      throw cycleError(
        "INVALID_AUTHORITY_ADMISSION",
        "Verified authority requires a kernel authority admission.",
      );
    }
  } else {
    validateRequiredString(
      value.reason,
      "authority.reason",
    );
  }
}


/**
 * Validate risk decision.
 */
function validateRiskDecision(
  value:
    OpenLoopRiskDecision,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw cycleError(
      "INVALID_RISK_DECISION",
      "Risk hook returned an invalid decision.",
    );
  }

  validateDecisionCollections(
    value,
  );

  if (
    value.status === "allowed"
  ) {
    if (
      !isOrdinaryRecord(
        value.admission,
      )
      || value.admission.status
      !== "allowed"
    ) {
      throw cycleError(
        "INVALID_RISK_ADMISSION",
        "Allowed risk requires a kernel risk admission.",
      );
    }
  } else {
    validateRequiredString(
      value.reason,
      "risk.reason",
    );
  }
}


/**
 * Validate shared decision collections.
 */
function validateDecisionCollections(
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
    "decision.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "decision.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "decision.conflicts",
  );
}


/**
 * Ensure the request uses the exact verified admissions.
 */
function validateRequestComposition(
  request:
    SaiKernelRequest,

  correlationId:
    string,

  admission:
    SaiKernelAdmission,
): void {
  if (
    !isOrdinaryRecord(
      request,
    )
  ) {
    throw cycleError(
      "INVALID_KERNEL_REQUEST",
      "Request factory returned an invalid kernel request.",
    );
  }

  if (
    request.context
      .correlationId
    !== correlationId
  ) {
    throw cycleError(
      "CYCLE_CORRELATION_MISMATCH",
      "Kernel request changed the OpenLoop correlation identity.",
    );
  }

  if (
    request.admission.authority
    !== admission.authority
    || request.admission.risk
    !== admission.risk
  ) {
    throw cycleError(
      "CYCLE_ADMISSION_MISMATCH",
      "Kernel request must retain the exact verified cycle admissions.",
    );
  }
}


/**
 * Validate persistence output.
 */
function validatePersistenceResult(
  value:
    OpenLoopPersistenceResult,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw cycleError(
      "INVALID_PERSISTENCE_RESULT",
      "Persistence hook returned an invalid result.",
    );
  }

  validateStringCollection(
    value.referenceIds,
    "persistence.referenceIds",
  );

  validateTimestamp(
    value.persistedAt,
    "persistence.persistedAt",
  );

  validateDecisionCollections(
    value,
  );
}


/**
 * Validate event history.
 */
function validateEvents(
  value:
    unknown,
): asserts value is readonly OpenLoopCycleEvent[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw cycleError(
      "INVALID_CYCLE_EVENTS",
      "OpenLoop cycle requires event history.",
    );
  }

  let previous:
    number | undefined;

  for (
    const event
    of value
  ) {
    if (
      !isOrdinaryRecord(
        event,
      )
      || !isOpenLoopCycleStage(
        event.stage,
      )
      || !isOpenLoopStageOutcome(
        event.outcome,
      )
      || !isOpenLoopCycleStatus(
        event.status,
      )
    ) {
      throw cycleError(
        "INVALID_CYCLE_EVENT",
        "OpenLoop cycle contains an invalid event.",
      );
    }

    validateTimestamp(
      event.occurredAt,
      "cycle.event.occurredAt",
    );

    const time =
      Date.parse(
        event.occurredAt,
      );

    if (
      previous !== undefined
      && time < previous
    ) {
      throw cycleError(
        "OUT_OF_ORDER_CYCLE_EVENTS",
        "OpenLoop cycle events must be temporally ordered.",
      );
    }

    previous =
      time;
  }
}


/**
 * Freeze a stopped cycle.
 */
function freezeStoppedCycle<
  TInput,
  TPrepared,
>(
  value:
    StoppedOpenLoopCycle<
      TInput,
      TPrepared
    >,
): StoppedOpenLoopCycle<
  TInput,
  TPrepared
> {
  return deepFreeze({
    ...value,

    type:
      OPENLOOP_CYCLE_TYPE,

    events:
      Object.freeze([
        ...value.events,
      ]),

    evidenceIds:
      uniqueStrings(
        value.evidenceIds,
      ),

    unknowns:
      uniqueStrings(
        value.unknowns,
      ),

    conflicts:
      uniqueStrings(
        value.conflicts,
      ),
  });
}


/**
 * Determine the stage in which a runtime failure occurred.
 */
function currentFailureStage(
  events:
    readonly OpenLoopCycleEvent[],
): OpenLoopCycleStage {
  return events.at(-1)?.stage
    ?? "receive";
}


/**
 * Normalize runtime failure.
 */
function normalizeCycleError(
  error:
    unknown,

  cycleId:
    string,

  correlationId:
    string,

  events:
    readonly OpenLoopCycleEvent[],
): OpenLoopCycleError {
  if (
    error instanceof
    OpenLoopCycleError
  ) {
    return error;
  }

  return new OpenLoopCycleError({
    code:
      "CYCLE_EXECUTION_FAILED",

    message:
      "OpenLoop cycle could not complete.",

    cycleId,

    correlationId,

    stage:
      currentFailureStage(
        events,
      ),

    cause:
      error,
  });
}


/**
 * Create runtime.
 */
function createRuntime(
  input:
    Partial<
      OpenLoopCycleRuntime
    >
    | undefined,
): OpenLoopCycleRuntime {
  const runtime:
    OpenLoopCycleRuntime = {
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
    "cycle.runtime.now",
  );

  validateRequiredString(
    runtime.createId(
      "cycle",
    ),
    "cycle.runtime.createId",
  );

  return Object.freeze(
    runtime,
  );
}


/**
 * Cycle error vocabulary.
 *
 * Errors represent malformed composition or unexpected runtime failure.
 * Denial, deferral, and cancellation remain structural cycle results.
 */
export type OpenLoopCycleErrorCode =
  | "INVALID_CYCLE_OPTIONS"
  | "INVALID_CYCLE_HOOK"
  | "INVALID_CYCLE_INPUT"
  | "MISSING_CYCLE_INPUT"
  | "INVALID_AUTHORITY_DECISION"
  | "INVALID_AUTHORITY_ADMISSION"
  | "INVALID_RISK_DECISION"
  | "INVALID_RISK_ADMISSION"
  | "INVALID_KERNEL_REQUEST"
  | "CYCLE_CORRELATION_MISMATCH"
  | "CYCLE_ADMISSION_MISMATCH"
  | "INVALID_PERSISTENCE_RESULT"
  | "INVALID_COMPLETED_CYCLE"
  | "INVALID_CYCLE_EVENTS"
  | "INVALID_CYCLE_EVENT"
  | "OUT_OF_ORDER_CYCLE_EVENTS"
  | "CYCLE_EXECUTION_FAILED"
  | "INVALID_CYCLE_TIMESTAMP"
  | "INVALID_CYCLE_VALUE"
  | "DUPLICATE_CYCLE_VALUE";


export interface OpenLoopCycleErrorOptions {
  readonly code:
    OpenLoopCycleErrorCode;

  readonly message:
    string;

  readonly cycleId?:
    string;

  readonly correlationId?:
    string;

  readonly stage?:
    OpenLoopCycleStage;

  readonly cause?:
    unknown;
}


/**
 * Canonical unexpected cycle failure.
 */
export class OpenLoopCycleError
  extends Error {

  readonly code:
    OpenLoopCycleErrorCode;

  readonly cycleId?:
    string;

  readonly correlationId?:
    string;

  readonly stage?:
    OpenLoopCycleStage;

  override readonly cause?:
    unknown;

  constructor(
    options:
      OpenLoopCycleErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "OpenLoopCycleError";

    this.code =
      options.code;

    if (
      options.cycleId
      !== undefined
    ) {
      this.cycleId =
        options.cycleId;
    }

    if (
      options.correlationId
      !== undefined
    ) {
      this.correlationId =
        options.correlationId;
    }

    if (
      options.stage !== undefined
    ) {
      this.stage =
        options.stage;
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
 * Construct bounded cycle error.
 */
function cycleError(
  code:
    OpenLoopCycleErrorCode,

  message:
    string,
): OpenLoopCycleError {
  return new OpenLoopCycleError({
    code,
    message,
  });
}


/**
 * Validate correlation identity.
 */
function validateCorrelationId(
  value:
    unknown,
): asserts value is string {
  if (
    typeof value !== "string"
    || value.length === 0
    || value.length > 128
    || !/^[A-Za-z0-9._:-]+$/.test(
      value,
    )
  ) {
    throw cycleError(
      "INVALID_CYCLE_VALUE",
      "OpenLoop cycle contains an invalid correlation identifier.",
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
    throw cycleError(
      "INVALID_CYCLE_VALUE",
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

  if (
    new Set(
      value,
    ).size !== value.length
  ) {
    throw cycleError(
      "DUPLICATE_CYCLE_VALUE",
      `${path} must contain unique values.`,
    );
  }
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
    throw cycleError(
      "INVALID_CYCLE_VALUE",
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
    throw cycleError(
      "INVALID_CYCLE_TIMESTAMP",
      `${path} is not a valid timestamp.`,
    );
  }
}


/**
 * Return immutable de-duplicated strings.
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
 * Freeze ordinary cycle-owned data.
 *
 * Non-ordinary host and provider objects remain untouched.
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
