/**
 * NIMMS / SAI
 * Health route.
 *
 * The health endpoint answers:
 *
 *   "Did this runtime boot coherently, and which capabilities
 *    are currently declared available?"
 *
 * It does NOT answer:
 *
 *   - whether D1 is reachable right now;
 *   - whether R2 is reachable right now;
 *   - whether a Durable Object instance is healthy;
 *   - whether an external model provider is reachable;
 *   - whether OpenIAM has authorized a caller;
 *   - whether OpenRisk will permit an operation;
 *   - whether an SAI conclusion is valid.
 *
 * Those are separate operational or structural questions.
 *
 * GET /health is intentionally:
 *
 *   - read only;
 *   - model independent;
 *   - persistence independent;
 *   - authentication independent;
 *   - consequence level C0.
 */

import type {
  RuntimeCapabilities,
} from "../../app/bootstrap";

import {
  validateEnvironment,
  type Environment,
  type ValidatedEnvironment,
} from "../../app/environment";

import {
  ok,
} from "../response";

import {
  defineRoute,
  type RouteDefinition,
  type RouteRequest,
} from "../router";


/**
 * Health-state vocabulary.
 *
 * "ok"
 *     Runtime booted and the required model-free baseline is coherent.
 *
 * "degraded"
 *     Runtime booted but a declared optional capability is not
 *     consistent with its environment.
 *
 * "unavailable"
 *     Reserved for future active health checks where the core itself
 *     cannot provide service.
 */
export type HealthStatus =
  | "ok"
  | "degraded"
  | "unavailable";


/**
 * Availability reported for an individual capability.
 */
export type CapabilityHealth =
  | "available"
  | "unavailable"
  | "not-installed";


/**
 * Public health representation.
 */
export interface HealthReport {
  readonly service:
    string;

  readonly status:
    HealthStatus;

  readonly environment:
    ValidatedEnvironment["deployment"];

  readonly runtime: {
    readonly mode:
      ValidatedEnvironment["runtimeMode"];

    readonly model_free_core:
      boolean;
  };

  readonly kernel: {
    readonly name:
      "sai";

    readonly state:
      CapabilityHealth;
  };

  readonly open_loop: {
    readonly iam:
      CapabilityHealth;

    readonly risk:
      CapabilityHealth;

    readonly data:
      CapabilityHealth;
  };

  readonly persistence: {
    readonly state:
      CapabilityHealth;
  };

  readonly queue: {
    readonly state:
      CapabilityHealth;
  };

  readonly scheduler: {
    readonly state:
      CapabilityHealth;
  };

  readonly model: {
    readonly adapter:
      string;

    readonly state:
      CapabilityHealth;

    readonly required:
      false;
  };
}


/**
 * Dependencies required by the health route.
 *
 * RuntimeCapabilities comes from bootstrap rather than being inferred
 * from source files or environment bindings.
 */
export interface HealthRouteDependencies {
  readonly capabilities:
    RuntimeCapabilities;
}


/**
 * Build the GET /health route.
 *
 * The route is assembled with explicit bootstrap capability state.
 */
export function createHealthRoute(
  dependencies:
    HealthRouteDependencies,
): RouteDefinition {
  return defineRoute({
    id:
      "health",

    method:
      "GET",

    path:
      "/health",

    content:
      "none",

    handler:
      async (
        request:
          RouteRequest,
      ): Promise<Response> => {
        return handleHealth(
          request,
          dependencies,
        );
      },
  });
}


/**
 * Health-route handler.
 */
async function handleHealth(
  request:
    RouteRequest,

  dependencies:
    HealthRouteDependencies,
): Promise<Response> {
  /*
   * Environment validation answers which substrate capabilities are
   * physically available.
   *
   * Bootstrap capabilities answer which application capabilities were
   * actually installed.
   */
  const environment =
    validateEnvironment(
      request.env
        as Environment,
    );

  const report =
    createHealthReport(
      environment,
      dependencies.capabilities,
    );

  return ok(
    report,
    request.correlationId,
  );
}


/**
 * Create the public health report.
 *
 * No active network/storage/model operations occur here.
 *
 * An endpoint named /health should not create load or consequences
 * merely because monitoring systems call it frequently.
 */
export function createHealthReport(
  environment:
    ValidatedEnvironment,

  capabilities:
    RuntimeCapabilities,
): HealthReport {
  const sai =
    capabilityState(
      capabilities.sai.installed,
      true,
    );

  const iam =
    capabilityState(
      capabilities.openLoop.iam,
      true,
    );

  const risk =
    capabilityState(
      capabilities.openLoop.risk,
      true,
    );

  const data =
    capabilityState(
      capabilities.openLoop.data,
      true,
    );

  const persistence =
    capabilityState(
      capabilities.persistence.installed,
      environment.features.persistence,
    );

  const queue =
    capabilityState(
      capabilities.queue.installed,
      environment.features.queues,
    );

  /*
   * Scheduler capability is application-installed rather than backed
   * by an explicit Environment binding.
   */
  const scheduler =
    capabilities.scheduler.installed
      ? "available"
      : "not-installed";

  const model =
    modelCapabilityState(
      environment,
      capabilities,
    );

  const status =
    determineHealthStatus({
      persistence,
      queue,
      model,
    });

  return deepFreeze({
    service:
      environment.serviceName,

    status,

    environment:
      environment.deployment,

    runtime: {
      mode:
        environment.runtimeMode,

      /*
       * The architectural invariant is stronger than merely checking
       * that no model is installed.
       *
       * The core is model-free when the model remains optional.
       */
      model_free_core:
        capabilities.model.required
        === false,
    },

    kernel: {
      name:
        "sai",

      state:
        sai,
    },

    open_loop: {
      iam,
      risk,
      data,
    },

    persistence: {
      state:
        persistence,
    },

    queue: {
      state:
        queue,
    },

    scheduler: {
      state:
        scheduler,
    },

    model: {
      adapter:
        capabilities.model.adapter,

      state:
        model,

      required:
        false as const,
    },
  });
}


/**
 * Compare application installation with substrate availability.
 *
 * installed=false:
 *   Capability is intentionally absent.
 *
 * installed=true + substrate=true:
 *   Capability is available.
 *
 * installed=true + substrate=false:
 *   Runtime composition expects a capability the environment cannot
 *   provide.
 */
function capabilityState(
  installed:
    boolean,

  substrateAvailable:
    boolean,
): CapabilityHealth {
  if (
    !installed
  ) {
    return "not-installed";
  }

  return substrateAvailable
    ? "available"
    : "unavailable";
}


/**
 * Models remain a special optional capability.
 *
 * A NullModelAdapter is represented as not installed even when a raw
 * Cloudflare AI binding happens to exist.
 */
function modelCapabilityState(
  environment:
    ValidatedEnvironment,

  capabilities:
    RuntimeCapabilities,
): CapabilityHealth {
  if (
    !capabilities.model.installed
  ) {
    return "not-installed";
  }

  if (
    capabilities.model.adapter
    !== environment.model.adapter
  ) {
    return "unavailable";
  }

  return environment.model.available
    ? "available"
    : "unavailable";
}


/**
 * Determine aggregate health without pretending to actively test
 * external dependencies.
 *
 * Only inconsistencies between installed application capabilities and
 * physically available optional substrate capabilities degrade this
 * passive endpoint.
 *
 * SAI/OpenLoop modules that are simply not installed are reported as
 * such rather than silently described as healthy.
 */
function determineHealthStatus(
  capabilities: {
    readonly persistence:
      CapabilityHealth;

    readonly queue:
      CapabilityHealth;

    readonly model:
      CapabilityHealth;
  },
): HealthStatus {
  if (
    capabilities.persistence
      === "unavailable"
    || capabilities.queue
      === "unavailable"
    || capabilities.model
      === "unavailable"
  ) {
    return "degraded";
  }

  return "ok";
}


/**
 * Freeze application-owned health records.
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
