/**
 * NIMMS / SAI
 * Application boundary.
 *
 * The application layer coordinates the runtime without placing
 * Cloudflare-specific concerns inside the SAI kernel.
 *
 * Execution path:
 *
 *   Worker event
 *       ↓
 *   Application
 *       ↓
 *   API / queue / scheduled adapter
 *       ↓
 *   OpenLoop lifecycle
 *       ↓
 *   SAI operator
 *       ↓
 *   OpenData lineage write
 *
 * This first implementation provides:
 *
 *   - a model-free health endpoint;
 *   - explicit fallback behavior;
 *   - safe queue and scheduled-event boundaries;
 *   - centralized error normalization;
 *   - stable handler contracts for later router integration.
 *
 * It intentionally does not yet execute SAI operators, persistence,
 * tools, models, or OpenLoop services.
 */


/**
 * Minimal environment contract used during the initial scaffold phase.
 *
 * This keeps the application independent of generated Cloudflare
 * binding types until src/app/environment.ts is implemented.
 *
 * The concrete Environment type supplied by src/index.ts remains
 * structurally compatible with this contract.
 */
export type ApplicationEnvironment = Readonly<
  import("./environment").Environment
>;

/**
 * Runtime services made available to application handlers.
 *
 * waitUntil is exposed as a narrow capability rather than passing the
 * complete Cloudflare ExecutionContext deeper into the application.
 */
export interface ApplicationRuntime {
  readonly waitUntil: (promise: Promise<unknown>) => void;
}


/**
 * Queue batch contract required by the application boundary.
 *
 * The concrete Cloudflare MessageBatch type is structurally compatible
 * with this interface. The application does not currently inspect or
 * acknowledge individual messages.
 */
export interface ApplicationQueueBatch {
  readonly queue: string;
  readonly messages: readonly unknown[];
}


/**
 * Scheduled-event contract required by the application boundary.
 *
 * The concrete Cloudflare ScheduledController supplies these fields.
 */
export interface ApplicationScheduledEvent {
  readonly scheduledTime: number;
  readonly cron: string;
}


/**
 * Public application contract consumed by src/index.ts.
 */
export interface Application {
  fetch(
    request: Request,
    env: ApplicationEnvironment,
    ctx: ExecutionContext,
  ): Promise<Response>;

  queue(
    batch: ApplicationQueueBatch,
    env: ApplicationEnvironment,
    ctx: ExecutionContext,
  ): Promise<void>;

  scheduled(
    controller: ApplicationScheduledEvent,
    env: ApplicationEnvironment,
    ctx: ExecutionContext,
  ): Promise<void>;
}


/**
 * Stable health response for the model-free runtime.
 */
interface HealthResponse {
  readonly service: "nimms-sai";
  readonly status: "ok";

  readonly kernel: {
    readonly name: "sai";
    readonly state: "scaffolded";
  };

  readonly open_loop: {
    readonly iam: "scaffolded";
    readonly risk: "scaffolded";
    readonly data: "scaffolded";
  };

  readonly model: {
    readonly adapter: "null";
    readonly required: false;
  };
}


/**
 * Error response returned at the HTTP boundary.
 *
 * Internal errors are normalized here so implementation details and
 * stack traces are not exposed to callers.
 */
interface ErrorResponse {
  readonly error: {
    readonly code: string;
    readonly message: string;
  };

  readonly correlation_id: string;
}


/**
 * Optional hook contracts.
 *
 * These provide narrow seams for router, queue, and scheduled-event
 * implementations without making the application depend on unfinished
 * scaffold files.
 */
export interface ApplicationHooks {
  readonly fetch?: (
    request: Request,
    env: ApplicationEnvironment,
    runtime: ApplicationRuntime,
  ) => Response | Promise<Response>;

  readonly queue?: (
    batch: ApplicationQueueBatch,
    env: ApplicationEnvironment,
    runtime: ApplicationRuntime,
  ) => void | Promise<void>;

  readonly scheduled?: (
    event: ApplicationScheduledEvent,
    env: ApplicationEnvironment,
    runtime: ApplicationRuntime,
  ) => void | Promise<void>;

  readonly onError?: (
    error: unknown,
    correlationId: string,
  ) => void | Promise<void>;
}


/**
 * Create the application instance used by the Worker entry point.
 *
 * Hooks are optional so the model-free application can boot before the
 * API router, persistence layer, queue consumer, or scheduler exists.
 */
export function createApplication(
  hooks: ApplicationHooks = {},
): Application {
  return {
    async fetch(
      request: Request,
      env: ApplicationEnvironment,
      ctx: ExecutionContext,
    ): Promise<Response> {
      const correlationId = getCorrelationId(request);
      const runtime = createRuntime(ctx);

      try {
        if (hooks.fetch !== undefined) {
          return await hooks.fetch(request, env, runtime);
        }

        return handleScaffoldRequest(
          request,
          correlationId,
        );
      } catch (error: unknown) {
        await reportError(
          hooks,
          error,
          correlationId,
          runtime,
        );

        return jsonResponse<ErrorResponse>(
          {
            error: {
              code: "INTERNAL_ERROR",
              message:
                "The request could not be completed.",
            },
            correlation_id: correlationId,
          },
          {
            status: 500,
            correlationId,
          },
        );
      }
    },


    async queue(
      batch: ApplicationQueueBatch,
      env: ApplicationEnvironment,
      ctx: ExecutionContext,
    ): Promise<void> {
      const runtime = createRuntime(ctx);
      const correlationId = createCorrelationId();

      try {
        if (hooks.queue !== undefined) {
          await hooks.queue(batch, env, runtime);
          return;
        }

        /*
         * Queue processing is intentionally inert until a consumer is
         * installed.
         *
         * The application does not silently interpret, mutate, or
         * acknowledge structural work without a declared handler.
         */
        return;
      } catch (error: unknown) {
        await reportError(
          hooks,
          error,
          correlationId,
          runtime,
        );

        /*
         * Re-throw queue failures so the Cloudflare queue runtime can
         * apply its configured retry or dead-letter behavior.
         */
        throw error;
      }
    },


    async scheduled(
      controller: ApplicationScheduledEvent,
      env: ApplicationEnvironment,
      ctx: ExecutionContext,
    ): Promise<void> {
      const runtime = createRuntime(ctx);
      const correlationId = createCorrelationId();

      try {
        if (hooks.scheduled !== undefined) {
          await hooks.scheduled(
            controller,
            env,
            runtime,
          );
          return;
        }

        /*
         * Scheduled execution remains inert until an explicit handler
         * is installed.
         *
         * No background mutation occurs merely because a schedule
         * event was received.
         */
        return;
      } catch (error: unknown) {
        await reportError(
          hooks,
          error,
          correlationId,
          runtime,
        );

        throw error;
      }
    },
  };
}


/**
 * Handle the application before the API router is installed.
 *
 * Only /health is accepted. All other paths return a stable 404
 * response rather than leaking scaffold or runtime details.
 */
function handleScaffoldRequest(
  request: Request,
  correlationId: string,
): Response {
  const url = new URL(request.url);

  if (
    request.method === "GET"
    && url.pathname === "/health"
  ) {
    return jsonResponse<HealthResponse>(
      {
        service: "nimms-sai",
        status: "ok",

        kernel: {
          name: "sai",
          state: "scaffolded",
        },

        open_loop: {
          iam: "scaffolded",
          risk: "scaffolded",
          data: "scaffolded",
        },

        model: {
          adapter: "null",
          required: false,
        },
      },
      {
        status: 200,
        correlationId,
      },
    );
  }

  return jsonResponse<ErrorResponse>(
    {
      error: {
        code: "NOT_FOUND",
        message: "The requested resource was not found.",
      },
      correlation_id: correlationId,
    },
    {
      status: 404,
      correlationId,
    },
  );
}


/**
 * Convert the Cloudflare execution context into the narrow runtime
 * capability exposed to application handlers.
 */
function createRuntime(
  ctx: ExecutionContext,
): ApplicationRuntime {
  return {
    waitUntil(promise: Promise<unknown>): void {
      ctx.waitUntil(promise);
    },
  };
}


/**
 * Reuse a caller-provided correlation identifier when one is present.
 * Otherwise, create a new identifier for the request.
 */
function getCorrelationId(
  request: Request,
): string {
  const suppliedId = request.headers.get(
    "x-correlation-id",
  );

  if (
    suppliedId !== null
    && isValidCorrelationId(suppliedId)
  ) {
    return suppliedId;
  }

  return createCorrelationId();
}


/**
 * Correlation identifiers are intentionally constrained before being
 * reflected in response headers or error bodies.
 */
function isValidCorrelationId(
  value: string,
): boolean {
  return (
    value.length > 0
    && value.length <= 128
    && /^[A-Za-z0-9._:-]+$/.test(value)
  );
}


function createCorrelationId(): string {
  return crypto.randomUUID();
}


/**
 * Report an error through the optional application hook.
 *
 * Error reporting is scheduled with waitUntil so telemetry does not
 * delay the primary HTTP response. Queue and scheduled handlers still
 * re-throw their original failures after reporting.
 */
async function reportError(
  hooks: ApplicationHooks,
  error: unknown,
  correlationId: string,
  runtime: ApplicationRuntime,
): Promise<void> {
  if (hooks.onError === undefined) {
    return;
  }

  const reporting = Promise.resolve(
    hooks.onError(error, correlationId),
  ).catch(() => {
    /*
     * Error reporting must not replace the primary error or create a
     * second failure path.
     */
  });

  runtime.waitUntil(reporting);
}


/**
 * Create a JSON response with consistent headers.
 */
function jsonResponse<T>(
  body: T,
  options: {
    readonly status: number;
    readonly correlationId: string;
  },
): Response {
  return new Response(
    JSON.stringify(body, null, 2),
    {
      status: options.status,

      headers: {
        "content-type":
          "application/json; charset=utf-8",
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
        "x-correlation-id":
          options.correlationId,
      },
    },
  );
}
