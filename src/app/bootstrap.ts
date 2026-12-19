/**
 * NIMMS / SAI
 * Application bootstrap.
 *
 * Bootstrap is the composition root for the runtime.
 *
 * It answers:
 *
 *   "Which concrete capabilities are installed?"
 *
 * It does NOT answer:
 *
 *   "Should an operation be allowed?"
 *   "Is an observation true?"
 *   "Which SAI operator should run?"
 *   "May a tool execute?"
 *   "Should a model be trusted?"
 *
 * Those decisions belong to their respective structural layers.
 *
 * Intended dependency direction:
 *
 *   Cloudflare
 *       ↓
 *   bootstrap
 *       ↓
 *   application
 *       ↓
 *   API / queue / scheduled adapters
 *       ↓
 *   OpenLoop
 *       ↓
 *   SAI
 *
 * Optional capabilities such as persistence, tools, telemetry, and
 * models are installed here through explicit adapters.
 */

import {
  createApplication,
  type Application,
  type ApplicationEnvironment,
  type ApplicationHooks,
  type ApplicationQueueBatch,
  type ApplicationRuntime,
  type ApplicationScheduledEvent,
} from "./application";


/**
 * Runtime capability status.
 *
 * Bootstrap exposes this structure so /health can eventually report
 * what is actually installed rather than assuming scaffolded services
 * are operational.
 */
export interface RuntimeCapabilities {
  readonly sai: {
    readonly installed: boolean;
  };

  readonly openLoop: {
    readonly iam: boolean;
    readonly risk: boolean;
    readonly data: boolean;
  };

  readonly persistence: {
    readonly installed: boolean;
  };

  readonly queue: {
    readonly installed: boolean;
  };

  readonly scheduler: {
    readonly installed: boolean;
  };

  readonly model: {
    readonly installed: boolean;
    readonly adapter: string;
    readonly required: false;
  };
}


/**
 * Narrow service interfaces used by the composition root.
 *
 * These are temporary bootstrap-facing contracts. As the individual
 * scaffolded modules receive their canonical interfaces, these aliases
 * should be replaced by imports from those modules.
 */

export interface FetchService {
  fetch(
    request: Request,
    env: ApplicationEnvironment,
    runtime: ApplicationRuntime,
  ): Response | Promise<Response>;
}


export interface QueueService {
  handle(
    batch: ApplicationQueueBatch,
    env: ApplicationEnvironment,
    runtime: ApplicationRuntime,
  ): void | Promise<void>;
}


export interface ScheduledService {
  handle(
    event: ApplicationScheduledEvent,
    env: ApplicationEnvironment,
    runtime: ApplicationRuntime,
  ): void | Promise<void>;
}


export interface ErrorReporter {
  record(
    error: unknown,
    correlationId: string,
  ): void | Promise<void>;
}


/**
 * Optional services that may be installed by a concrete runtime.
 *
 * Nothing is silently synthesized when a service is absent.
 */
export interface BootstrapServices {
  readonly router?: FetchService;
  readonly queue?: QueueService;
  readonly scheduler?: ScheduledService;
  readonly errorReporter?: ErrorReporter;

  /**
   * Capability declarations are explicit.
   *
   * These declarations are descriptive only. They grant no authority.
   */
  readonly capabilities?: PartialRuntimeCapabilities;
}


interface PartialRuntimeCapabilities {
  readonly sai?: {
    readonly installed: boolean;
  };

  readonly openLoop?: {
    readonly iam?: boolean;
    readonly risk?: boolean;
    readonly data?: boolean;
  };

  readonly persistence?: {
    readonly installed: boolean;
  };

  readonly model?: {
    readonly installed: boolean;
    readonly adapter: string;
  };
}


/**
 * Result returned by bootstrap.
 *
 * Keeping the application and capability declaration together gives
 * tests and future health reporting one stable runtime description.
 */
export interface BootstrappedRuntime {
  readonly application: Application;
  readonly capabilities: RuntimeCapabilities;
}


/**
 * Build the default model-free NIMMS / SAI runtime.
 *
 * At this stage no SAI kernel, OpenLoop service, persistence provider,
 * queue consumer, scheduler, or probabilistic model is assumed to be
 * operational.
 *
 * The application still boots and serves its scaffold health route.
 */
export function bootstrapApplication(
  services: BootstrapServices = {},
): BootstrappedRuntime {
  const capabilities = resolveCapabilities(services);

  assertBootstrapInvariants(
    services,
    capabilities,
  );

  const hooks = buildApplicationHooks(services);

  const application = createApplication(hooks);

  return Object.freeze({
    application,
    capabilities,
  });
}


/**
 * Convenience function for callers that need only the Application.
 *
 * src/index.ts may eventually use:
 *
 *   const application = bootstrap().application;
 *
 * Keeping this helper small also makes unit tests convenient.
 */
export function bootstrap(
  services: BootstrapServices = {},
): BootstrappedRuntime {
  return bootstrapApplication(services);
}


/**
 * Translate installed services into the application hooks consumed by
 * createApplication().
 */
function buildApplicationHooks(
  services: BootstrapServices,
): ApplicationHooks {
  const hooks: {
  -readonly [K in keyof ApplicationHooks]: ApplicationHooks[K];
} = {};

  if (services.router !== undefined) {
    hooks.fetch = (
      request,
      env,
      runtime,
    ) => services.router!.fetch(
      request,
      env,
      runtime,
    );
  }

  if (services.queue !== undefined) {
    hooks.queue = (
      batch,
      env,
      runtime,
    ) => services.queue!.handle(
      batch,
      env,
      runtime,
    );
  }

  if (services.scheduler !== undefined) {
    hooks.scheduled = (
      event,
      env,
      runtime,
    ) => services.scheduler!.handle(
      event,
      env,
      runtime,
    );
  }

  if (services.errorReporter !== undefined) {
    hooks.onError = (
      error,
      correlationId,
    ) => services.errorReporter!.record(
      error,
      correlationId,
    );
  }

  return hooks;
}


/**
 * Resolve runtime capability declarations.
 *
 * Defaults are deliberately conservative:
 *
 *   unavailable means unavailable.
 *
 * Bootstrap never infers capability merely because a source file or
 * binding exists.
 */
function resolveCapabilities(
  services: BootstrapServices,
): RuntimeCapabilities {
  const declared = services.capabilities;

  return deepFreeze({
    sai: {
      installed:
        declared?.sai?.installed
        ?? false,
    },

    openLoop: {
      iam:
        declared?.openLoop?.iam
        ?? false,

      risk:
        declared?.openLoop?.risk
        ?? false,

      data:
        declared?.openLoop?.data
        ?? false,
    },

    persistence: {
      installed:
        declared?.persistence?.installed
        ?? false,
    },

    queue: {
      installed:
        services.queue !== undefined,
    },

    scheduler: {
      installed:
        services.scheduler !== undefined,
    },

    model: {
      installed:
        declared?.model?.installed
        ?? false,

      adapter:
        declared?.model?.adapter
        ?? "null",

      required: false as const,
    },
  });
}


/**
 * Bootstrap invariants.
 *
 * These are composition-time assertions rather than SAI policy.
 *
 * Their purpose is to prevent the runtime declaration from lying
 * about which capabilities were installed.
 */
function assertBootstrapInvariants(
  services: BootstrapServices,
  capabilities: RuntimeCapabilities,
): void {
  /*
   * A model can never become mandatory at bootstrap.
   *
   * RuntimeCapabilities fixes required=false at the type level, but
   * retain this architectural assertion near the composition root.
   */
  if (capabilities.model.required !== false) {
    throw new BootstrapError(
      "MODEL_MUST_REMAIN_OPTIONAL",
      "The SAI runtime cannot require a model provider.",
    );
  }

  /*
   * The null adapter represents the absence of a probabilistic model.
   * Declaring it installed would make health/status semantics
   * misleading.
   */
  if (
    capabilities.model.installed
    && capabilities.model.adapter === "null"
  ) {
    throw new BootstrapError(
      "INVALID_MODEL_DECLARATION",
      "A null model adapter cannot be declared as an installed model.",
    );
  }

  /*
   * A non-null model declaration must explicitly state that the model
   * capability is installed.
   */
  if (
    !capabilities.model.installed
    && capabilities.model.adapter !== "null"
  ) {
    throw new BootstrapError(
      "INVALID_MODEL_DECLARATION",
      "A named model adapter requires installed=true.",
    );
  }

  /*
   * Queue and scheduler capabilities are derived from actual installed
   * handlers. They cannot be asserted independently.
   */
  if (
    capabilities.queue.installed
    !== (services.queue !== undefined)
  ) {
    throw new BootstrapError(
      "QUEUE_CAPABILITY_MISMATCH",
      "Queue capability does not match the installed queue handler.",
    );
  }

  if (
    capabilities.scheduler.installed
    !== (services.scheduler !== undefined)
  ) {
    throw new BootstrapError(
      "SCHEDULER_CAPABILITY_MISMATCH",
      "Scheduler capability does not match the installed scheduler.",
    );
  }
}


/**
 * Bootstrap errors represent invalid runtime composition, not user
 * request failures.
 *
 * They should normally prevent the Worker from being considered
 * healthy rather than being converted into SAI observations.
 */
export class BootstrapError extends Error {
  readonly code: string;

  constructor(
    code: string,
    message: string,
  ) {
    super(message);

    this.name = "BootstrapError";
    this.code = code;
  }
}


/**
 * Recursively freeze a capability declaration.
 *
 * Runtime capability state is descriptive configuration. Mutation
 * after bootstrap would make health, audit, and operational claims
 * unreliable.
 */
function deepFreeze<T>(
  value: T,
): T {
  if (
    value === null
    || typeof value !== "object"
  ) {
    return value;
  }

  for (
    const child
    of Object.values(
      value as Record<string, unknown>,
    )
  ) {
    deepFreeze(child);
  }

  return Object.freeze(value);
}
