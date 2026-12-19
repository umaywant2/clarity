/**
 * NIMMS / Models
 * Canonical model router.
 *
 * A ModelRouter maintains an explicit collection of model adapters and
 * resolves one adapter for a ModelRequest using declared structural
 * requirements.
 *
 * It preserves:
 *
 *   - unique adapter identity;
 *   - explicit enabled and disabled state;
 *   - deterministic priority ordering;
 *   - required-capability matching;
 *   - exact adapter and model targeting;
 *   - optional provider and deployment constraints;
 *   - explicit routing diagnostics;
 *   - immutable routing decisions;
 *   - normalized model execution;
 *   - attribution and timestamps.
 *
 * It does NOT:
 *
 *   - infer which model is semantically best;
 *   - rank model quality;
 *   - infer provider reliability;
 *   - infer model truthfulness;
 *   - authorize proposed tool calls;
 *   - execute proposed tool calls;
 *   - retry through another adapter automatically;
 *   - silently route failures to the Null Model;
 *   - treat lower cost as higher quality;
 *   - treat higher priority as greater authority;
 *   - require an LLM.
 *
 * Core invariants:
 *
 *   registered adapter     != available provider
 *   enabled adapter        != appropriate adapter
 *   capability declared    != capability proven
 *   priority order         != quality ranking
 *   exact target           != semantic suitability
 *   route selected         != generation succeeded
 *   generation succeeded   != output true
 *   adapter failure        != permission to substitute
 *   null model registered  != null fallback enabled
 */

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";

import type {
  GenerateWithModelOptions,
  ModelAdapter,
  ModelAdapterId,
  ModelCapability,
  ModelRequest,
  ModelResult,
  ModelRuntime,
} from "./adapter";

import {
  assertModelAdapter,
  assertModelRequest,
  generateWithModel,
  isModelCapability,
} from "./adapter";


/**
 * Structural discriminators.
 */
export const MODEL_ROUTER_TYPE =
  "nimms-model-router" as const;


export const MODEL_ROUTE_TYPE =
  "nimms-model-route" as const;


export const MODEL_ROUTER_SNAPSHOT_TYPE =
  "nimms-model-router-snapshot" as const;


/**
 * Stable router identity.
 */
export type ModelRouterId =
  string;


/**
 * Monotonic structural revision.
 *
 * Router revision counts successful registration mutations. It is not a
 * model version, provider version, or quality score.
 */
export type ModelRouterRevision =
  number;


/**
 * Registration lifecycle.
 */
export const MODEL_ADAPTER_REGISTRATION_STATUSES =
  Object.freeze([
    "enabled",
    "disabled",
  ] as const);


export type ModelAdapterRegistrationStatus =
  typeof MODEL_ADAPTER_REGISTRATION_STATUSES[number];


/**
 * Routing outcomes.
 */
export const MODEL_ROUTE_STATUSES =
  Object.freeze([
    "selected",
    "unavailable",
    "ambiguous",
    "rejected",
  ] as const);


export type ModelRouteStatus =
  typeof MODEL_ROUTE_STATUSES[number];


/**
 * Routing strategies.
 *
 * exact requires one exact adapter target.
 *
 * priority selects the lowest numeric priority among eligible adapters.
 * Ties remain ambiguous unless one adapter is preferred explicitly.
 *
 * single requires exactly one eligible adapter.
 */
export const MODEL_ROUTING_STRATEGIES =
  Object.freeze([
    "exact",
    "priority",
    "single",
  ] as const);


export type ModelRoutingStrategy =
  typeof MODEL_ROUTING_STRATEGIES[number];


/**
 * Routing diagnostic severity.
 */
export const MODEL_ROUTE_DIAGNOSTIC_SEVERITIES =
  Object.freeze([
    "information",
    "warning",
    "error",
  ] as const);


export type ModelRouteDiagnosticSeverity =
  typeof MODEL_ROUTE_DIAGNOSTIC_SEVERITIES[number];


export interface ModelRouteDiagnostic {
  readonly code:
    string;

  readonly severity:
    ModelRouteDiagnosticSeverity;

  readonly message:
    string;
}


/**
 * Immutable public registration descriptor.
 *
 * The executable adapter is retained privately by the router.
 */
export interface ModelAdapterRegistration {
  readonly adapterId:
    ModelAdapterId;

  readonly provider:
    string;

  readonly model:
    string;

  readonly version?:
    string;

  readonly deployment?:
    string;

  readonly status:
    ModelAdapterRegistrationStatus;

  /**
   * Lower numeric values route first.
   *
   * Priority is a deterministic configuration value, not a quality or
   * authority score.
   */
  readonly priority:
    number;

  readonly capabilities:
    readonly ModelCapability[];

  readonly tags:
    readonly string[];

  readonly registeredAt:
    string;

  readonly updatedAt:
    string;

  readonly registrationOrder:
    number;

  readonly disabledReason?:
    string;
}


/**
 * Registration request.
 */
export interface RegisterModelAdapterInput {
  readonly adapter:
    ModelAdapter;

  readonly priority?:
    number;

  readonly tags?:
    readonly string[];

  readonly status?:
    ModelAdapterRegistrationStatus;

  readonly disabledReason?:
    string;
}


/**
 * Adapter replacement.
 *
 * Replacement preserves adapter identity. Provider, model, version,
 * deployment, characteristics, implementation, priority, and tags may
 * change explicitly.
 */
export interface ReplaceModelAdapterInput {
  readonly adapter:
    ModelAdapter;

  readonly priority:
    number;

  readonly tags?:
    readonly string[];

  readonly expectedRouterRevision:
    ModelRouterRevision;
}


/**
 * Registration-state transition.
 */
export interface SetModelAdapterStatusInput {
  readonly adapterId:
    ModelAdapterId;

  readonly status:
    ModelAdapterRegistrationStatus;

  readonly reason?:
    string;

  readonly expectedRouterRevision?:
    ModelRouterRevision;
}


/**
 * Registration removal.
 */
export interface RemoveModelAdapterInput {
  readonly adapterId:
    ModelAdapterId;

  readonly expectedRouterRevision?:
    ModelRouterRevision;
}


/**
 * Structural routing requirements.
 */
export interface ModelRouteRequest {
  readonly strategy:
    ModelRoutingStrategy;

  /**
   * Required for exact routing.
   *
   * When supplied with another strategy, the adapter is treated as an
   * explicit preference and must still satisfy all other constraints.
   */
  readonly adapterId?:
    ModelAdapterId;

  readonly provider?:
    string;

  readonly model?:
    string;

  readonly version?:
    string;

  readonly deployment?:
    string;

  readonly requiredCapabilities:
    readonly ModelCapability[];

  readonly tags:
    readonly string[];

  readonly requireAllTags:
    boolean;

  /**
   * Whether the canonical Null Model or another adapter tagged "null"
   * may be selected.
   *
   * Null adapters are excluded by default. This flag does not register
   * or manufacture a Null Model.
   */
  readonly allowNull:
    boolean;
}


/**
 * Immutable routing decision.
 */
export interface ModelRoute {
  readonly type:
    typeof MODEL_ROUTE_TYPE;

  readonly routerId:
    ModelRouterId;

  readonly routerRevision:
    ModelRouterRevision;

  readonly requestId:
    string;

  readonly status:
    ModelRouteStatus;

  readonly strategy:
    ModelRoutingStrategy;

  readonly selectedAdapterId?:
    ModelAdapterId;

  readonly candidateAdapterIds:
    readonly ModelAdapterId[];

  readonly diagnostics:
    readonly ModelRouteDiagnostic[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly routedAt:
    string;
}


/**
 * Combined route and generation outcome.
 *
 * result is present only when routing selected one adapter and generation
 * was attempted.
 */
export interface RoutedModelResult {
  readonly route:
    ModelRoute;

  readonly result?:
    ModelResult;
}


/**
 * Router snapshot.
 */
export interface ModelRouterSnapshot {
  readonly type:
    typeof MODEL_ROUTER_SNAPSHOT_TYPE;

  readonly id:
    ModelRouterId;

  readonly revision:
    ModelRouterRevision;

  readonly registrations:
    readonly ModelAdapterRegistration[];

  readonly createdAt:
    string;

  readonly updatedAt:
    string;
}


/**
 * Router construction.
 */
export interface CreateModelRouterOptions {
  readonly id?:
    ModelRouterId;

  readonly adapters?:
    readonly RegisterModelAdapterInput[];

  readonly runtime?:
    Partial<
      ModelRuntime
    >;
}


/**
 * Routed generation options.
 */
export interface RouteAndGenerateOptions {
  readonly attribution:
    ReasoningAttribution;

  readonly signal?:
    AbortSignal;
}


/**
 * Public model router.
 */
export interface ModelRouter {
  readonly id:
    ModelRouterId;

  readonly type:
    typeof MODEL_ROUTER_TYPE;

  getRevision():
    ModelRouterRevision;

  register(
    input:
      RegisterModelAdapterInput,
  ):
    ModelAdapterRegistration;

  replace(
    input:
      ReplaceModelAdapterInput,
  ):
    ModelAdapterRegistration;

  setStatus(
    input:
      SetModelAdapterStatusInput,
  ):
    ModelAdapterRegistration;

  remove(
    input:
      RemoveModelAdapterInput,
  ):
    boolean;

  get(
    adapterId:
      ModelAdapterId,

    includeDisabled?:
      boolean,
  ):
    ModelAdapter
    | undefined;

  getRegistration(
    adapterId:
      ModelAdapterId,
  ):
    ModelAdapterRegistration
    | undefined;

  list(
    includeDisabled?:
      boolean,
  ):
    readonly ModelAdapterRegistration[];

  route(
    request:
      ModelRequest,

    routing:
      ModelRouteRequest,
  ):
    ModelRoute;

  routeAndGenerate(
    request:
      ModelRequest,

    routing:
      ModelRouteRequest,

    options:
      RouteAndGenerateOptions,
  ): Promise<
    RoutedModelResult
  >;

  snapshot():
    ModelRouterSnapshot;
}


/**
 * Private executable registration.
 */
interface RegisteredModelAdapter {
  readonly adapter:
    ModelAdapter;

  readonly registration:
    ModelAdapterRegistration;
}


/**
 * Create the canonical model router.
 */
export function createModelRouter(
  options:
    CreateModelRouterOptions = {},
): ModelRouter {
  validateOptions(
    options,
  );

  const runtime =
    createRuntime(
      options.runtime,
    );

  const id =
    options.id
    ?? createRuntimeId(
      runtime,
      "model_router",
    );

  const createdAt =
    runtime.now();

  validateTimestamp(
    createdAt,
    "modelRouter.createdAt",
  );

  const registrations =
    new Map<
      ModelAdapterId,
      RegisteredModelAdapter
    >();

  let revision:
    ModelRouterRevision =
    0;

  let registrationOrder =
    0;

  let updatedAt =
    createdAt;

  const requireRevision =
    (
      expected:
        ModelRouterRevision
        | undefined,
    ):
      void => {
      if (
        expected === undefined
      ) {
        return;
      }

      validateNonNegativeInteger(
        expected,
        "expectedRouterRevision",
      );

      if (
        expected !== revision
      ) {
        throw routerError(
          "MODEL_ROUTER_REVISION_CONFLICT",
          `Expected router revision ${expected}, but current revision is ${revision}.`,
        );
      }
    };

  const markMutated =
    ():
      string => {
      const timestamp =
        runtime.now();

      validateTimestamp(
        timestamp,
        "modelRouter.updatedAt",
      );

      if (
        Date.parse(
          timestamp,
        ) < Date.parse(
          updatedAt,
        )
      ) {
        throw routerError(
          "INVALID_MODEL_ROUTER_TIME",
          "Model router update cannot precede its prior update.",
        );
      }

      revision +=
        1;

      updatedAt =
        timestamp;

      return timestamp;
    };

  const router:
    ModelRouter = {
    id,

    type:
      MODEL_ROUTER_TYPE,

    getRevision():
      ModelRouterRevision {
      return revision;
    },

    register(
      input:
        RegisterModelAdapterInput,
    ): ModelAdapterRegistration {
      validateRegisterInput(
        input,
      );

      if (
        registrations.has(
          input.adapter.id,
        )
      ) {
        throw routerError(
          "DUPLICATE_MODEL_ADAPTER_ID",
          `Model adapter ${input.adapter.id} is already registered.`,
        );
      }

      const status =
        input.status
        ?? "enabled";

      validateDisabledReason(
        status,
        input.disabledReason,
      );

      const timestamp =
        markMutated();

      const registration =
        createRegistration({
          adapter:
            input.adapter,

          priority:
            input.priority
            ?? 100,

          tags:
            input.tags
            ?? [],

          status,

          ...(input.disabledReason !== undefined
            ? { disabledReason: input.disabledReason }
            : {}),

          registeredAt:
            timestamp,

          updatedAt:
            timestamp,

          registrationOrder,
        });

      registrationOrder +=
        1;

      registrations.set(
        input.adapter.id,
        Object.freeze({
          adapter:
            input.adapter,

          registration,
        }),
      );

      return registration;
    },

    replace(
      input:
        ReplaceModelAdapterInput,
    ): ModelAdapterRegistration {
      validateReplaceInput(
        input,
      );

      requireRevision(
        input.expectedRouterRevision,
      );

      const current =
        registrations.get(
          input.adapter.id,
        );

      if (
        current === undefined
      ) {
        throw routerError(
          "MODEL_ADAPTER_NOT_REGISTERED",
          `Model adapter ${input.adapter.id} is not registered.`,
        );
      }

      const timestamp =
        markMutated();

      const registration =
        createRegistration({
          adapter:
            input.adapter,

          priority:
            input.priority,

          tags:
            input.tags
            ?? current.registration.tags,

          status:
            current.registration.status,

          ...(current.registration.disabledReason !== undefined
            ? { disabledReason: current.registration.disabledReason }
            : {}),

          registeredAt:
            current.registration
              .registeredAt,

          updatedAt:
            timestamp,

          registrationOrder:
            current.registration
              .registrationOrder,
        });

      registrations.set(
        input.adapter.id,
        Object.freeze({
          adapter:
            input.adapter,

          registration,
        }),
      );

      return registration;
    },

    setStatus(
      input:
        SetModelAdapterStatusInput,
    ): ModelAdapterRegistration {
      validateStatusInput(
        input,
      );

      requireRevision(
        input.expectedRouterRevision,
      );

      const current =
        registrations.get(
          input.adapterId,
        );

      if (
        current === undefined
      ) {
        throw routerError(
          "MODEL_ADAPTER_NOT_REGISTERED",
          `Model adapter ${input.adapterId} is not registered.`,
        );
      }

      validateDisabledReason(
        input.status,
        input.reason,
      );

      if (
        current.registration.status
          === input.status
        && (
          input.status === "enabled"
          || current.registration
            .disabledReason === input.reason
        )
      ) {
        return current.registration;
      }

      const timestamp =
        markMutated();

      const registration =
        createRegistration({
          adapter:
            current.adapter,

          priority:
            current.registration.priority,

          tags:
            current.registration.tags,

          status:
            input.status,

          ...(input.status === "disabled" && input.reason !== undefined
            ? { disabledReason: input.reason }
            : {}),

          registeredAt:
            current.registration
              .registeredAt,

          updatedAt:
            timestamp,

          registrationOrder:
            current.registration
              .registrationOrder,
        });

      registrations.set(
        input.adapterId,
        Object.freeze({
          adapter:
            current.adapter,

          registration,
        }),
      );

      return registration;
    },

    remove(
      input:
        RemoveModelAdapterInput,
    ): boolean {
      validateRemoveInput(
        input,
      );

      requireRevision(
        input.expectedRouterRevision,
      );

      if (
        !registrations.has(
          input.adapterId,
        )
      ) {
        return false;
      }

      markMutated();

      return registrations.delete(
        input.adapterId,
      );
    },

    get(
      adapterId:
        ModelAdapterId,

      includeDisabled:
        boolean = false,
    ): ModelAdapter
      | undefined {
      validateRequiredString(
        adapterId,
        "adapterId",
      );

      validateBoolean(
        includeDisabled,
        "includeDisabled",
      );

      const registered =
        registrations.get(
          adapterId,
        );

      if (
        registered === undefined
        || (
          !includeDisabled
          && registered.registration
            .status !== "enabled"
        )
      ) {
        return undefined;
      }

      return registered.adapter;
    },

    getRegistration(
      adapterId:
        ModelAdapterId,
    ): ModelAdapterRegistration
      | undefined {
      validateRequiredString(
        adapterId,
        "adapterId",
      );

      return registrations.get(
        adapterId,
      )?.registration;
    },

    list(
      includeDisabled:
        boolean = false,
    ): readonly ModelAdapterRegistration[] {
      validateBoolean(
        includeDisabled,
        "includeDisabled",
      );

      return Object.freeze(
        [...registrations.values()]
          .map(
            registered =>
              registered.registration,
          )
          .filter(
            registration =>
              includeDisabled
              || registration.status
                === "enabled",
          )
          .sort(
            compareRegistrations,
          ),
      );
    },

    route(
      request:
        ModelRequest,

      routing:
        ModelRouteRequest,
    ): ModelRoute {
      assertModelRequest(
        request,
      );

      validateRouteRequest(
        routing,
      );

      const routedAt =
        runtime.now();

      validateTimestamp(
        routedAt,
        "modelRoute.routedAt",
      );

      const eligible =
        router.list(
          false,
        ).filter(
          registration =>
            registrationMatchesRoute(
              registration,
              routing,
            ),
        );

      if (
        routing.strategy === "exact"
      ) {
        const adapterId =
          requireString(
            routing.adapterId,
            "Exact model routing requires adapterId.",
          );

        const selected =
          eligible.find(
            registration =>
              registration.adapterId
              === adapterId,
          );

        if (
          selected === undefined
        ) {
          return createRoute({
            routerId:
              id,

            routerRevision:
              revision,

            requestId:
              request.id,

            status:
              "unavailable",

            strategy:
              routing.strategy,

            candidateAdapterIds:
              Object.freeze([]),

            diagnostics: [
              {
                code:
                  "exact-model-adapter-unavailable",

                severity:
                  "warning",

                message:
                  `Enabled model adapter ${adapterId} does not satisfy the routing requirements.`,
              },
            ],

            unknowns: [
              "No enabled exact adapter satisfied every declared routing constraint.",
            ],

            conflicts:
              Object.freeze([]),

            routedAt,
          });
        }

        return createRoute({
          routerId:
            id,

          routerRevision:
            revision,

          requestId:
            request.id,

          status:
            "selected",

          strategy:
            routing.strategy,

          selectedAdapterId:
            selected.adapterId,

          candidateAdapterIds: [
            selected.adapterId,
          ],

          diagnostics:
            Object.freeze([]),

          unknowns:
            Object.freeze([]),

          conflicts:
            Object.freeze([]),

          routedAt,
        });
      }

      if (
        routing.adapterId !== undefined
      ) {
        const preferred =
          eligible.find(
            registration =>
              registration.adapterId
              === routing.adapterId,
          );

        if (
          preferred !== undefined
        ) {
          return createRoute({
            routerId:
              id,

            routerRevision:
              revision,

            requestId:
              request.id,

            status:
              "selected",

            strategy:
              routing.strategy,

            selectedAdapterId:
              preferred.adapterId,

            candidateAdapterIds:
              eligible.map(
                registration =>
                  registration.adapterId,
              ),

            diagnostics: [
              {
                code:
                  "preferred-model-adapter-selected",

                severity:
                  "information",

                message:
                  "The explicitly preferred adapter satisfied every routing constraint.",
              },
            ],

            unknowns:
              Object.freeze([]),

            conflicts:
              Object.freeze([]),

            routedAt,
          });
        }
      }

      if (
        eligible.length === 0
      ) {
        return createRoute({
          routerId:
            id,

          routerRevision:
            revision,

          requestId:
            request.id,

          status:
            "unavailable",

          strategy:
            routing.strategy,

          candidateAdapterIds:
            Object.freeze([]),

          diagnostics: [
            {
              code:
                "model-adapter-unavailable",

              severity:
                "warning",

              message:
                "No enabled model adapter satisfies every routing constraint.",
            },
          ],

          unknowns: [
            "The router cannot establish whether an unregistered or disabled adapter could satisfy the request.",
          ],

          conflicts:
            Object.freeze([]),

          routedAt,
        });
      }

      if (
        routing.strategy === "single"
      ) {
        if (
          eligible.length !== 1
        ) {
          return ambiguousRoute({
            routerId:
              id,

            routerRevision:
              revision,

            requestId:
              request.id,

            strategy:
              routing.strategy,

            eligible,

            routedAt,

            message:
              "Single-adapter routing found multiple eligible adapters.",
          });
        }

const selected = eligible[0];

if (selected === undefined) {
  throw new Error(
    "Router invariant violated: expected one eligible adapter."
  );
}

        return selectedRoute({
          routerId:
            id,

          routerRevision:
            revision,

          requestId:
            request.id,

          strategy:
            routing.strategy,

          selected,

          eligible,

          routedAt,
        });
      }

      const first =
        eligible[0];

if (first === undefined) {
  throw new Error(
    "Router invariant violated: no eligible adapter."
  );
}

      const tied =
        eligible.filter(
          registration =>
            registration.priority
            === first.priority,
        );

      if (
        tied.length > 1
      ) {
        return ambiguousRoute({
          routerId:
            id,

          routerRevision:
            revision,

          requestId:
            request.id,

          strategy:
            routing.strategy,

          eligible:
            tied,

          routedAt,

          message:
            "Multiple eligible adapters share the highest configured routing priority.",
        });
      }

      return selectedRoute({
        routerId:
          id,

        routerRevision:
          revision,

        requestId:
          request.id,

        strategy:
          routing.strategy,

        selected:
          first,

        eligible,

        routedAt,
      });
    },

    async routeAndGenerate(
      request:
        ModelRequest,

      routing:
        ModelRouteRequest,

      generationOptions:
        RouteAndGenerateOptions,
    ): Promise<
      RoutedModelResult
    > {
      validateRouteAndGenerateOptions(
        generationOptions,
      );

      const route =
        router.route(
          request,
          routing,
        );

      if (
        route.status !== "selected"
        || route.selectedAdapterId
          === undefined
      ) {
        return Object.freeze({
          route,
        });
      }

      const adapter =
        router.get(
          route.selectedAdapterId,
        );

      if (
        adapter === undefined
      ) {
        throw routerError(
          "SELECTED_MODEL_ADAPTER_UNAVAILABLE",
          "Selected model adapter became unavailable before generation.",
        );
      }

      const options:
        GenerateWithModelOptions = {
        attribution:
          generationOptions.attribution,

        ...(generationOptions.signal
          !== undefined
          ? {
              signal:
                generationOptions.signal,
            }
          : {}),

        runtime,
      };

      const result =
        await generateWithModel(
          adapter,
          request,
          options,
        );

      return Object.freeze({
        route,
        result,
      });
    },

    snapshot():
      ModelRouterSnapshot {
      const snapshot:
        ModelRouterSnapshot = {
        type:
          MODEL_ROUTER_SNAPSHOT_TYPE,

        id,

        revision,

        registrations:
          router.list(
            true,
          ),

        createdAt,

        updatedAt,
      };

      assertModelRouterSnapshot(
        snapshot,
      );

      return deepFreeze(
        snapshot,
      );
    },
  };

  const frozenRouter =
    Object.freeze(
      router,
    );

  for (
    const adapter
    of options.adapters
    ?? []
  ) {
    frozenRouter.register(
      adapter,
    );
  }

  assertModelRouter(
    frozenRouter,
  );

  return frozenRouter;
}


/**
 * Validate the router boundary.
 */
export function assertModelRouter(
  value:
    unknown,
): asserts value is ModelRouter {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ROUTER",
      "Model router must be an ordinary object.",
    );
  }

  if (
    value.type !== MODEL_ROUTER_TYPE
  ) {
    throw routerError(
      "INVALID_MODEL_ROUTER_TYPE",
      "Model router has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "modelRouter.id",
  );

  for (
    const operation
    of [
      "getRevision",
      "register",
      "replace",
      "setStatus",
      "remove",
      "get",
      "getRegistration",
      "list",
      "route",
      "routeAndGenerate",
      "snapshot",
    ] as const
  ) {
    if (
      typeof value[
        operation
      ] !== "function"
    ) {
      throw routerError(
        "INVALID_MODEL_ROUTER",
        `modelRouter.${operation} must be a function.`,
      );
    }
  }
}


/**
 * Non-throwing router guard.
 */
export function isModelRouter(
  value:
    unknown,
): value is ModelRouter {
  try {
    assertModelRouter(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate one public registration.
 */
export function assertModelAdapterRegistration(
  value:
    unknown,
): asserts value is ModelAdapterRegistration {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ADAPTER_REGISTRATION",
      "Model adapter registration must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.adapterId,
    "modelRegistration.adapterId",
  );

  validateRequiredString(
    value.provider,
    "modelRegistration.provider",
  );

  validateRequiredString(
    value.model,
    "modelRegistration.model",
  );

  if (
    value.version !== undefined
  ) {
    validateRequiredString(
      value.version,
      "modelRegistration.version",
    );
  }

  if (
    value.deployment !== undefined
  ) {
    validateRequiredString(
      value.deployment,
      "modelRegistration.deployment",
    );
  }

  if (
    !isModelAdapterRegistrationStatus(
      value.status,
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ADAPTER_REGISTRATION_STATUS",
      "Model adapter registration has an unsupported status.",
    );
  }

  validateNonNegativeInteger(
    value.priority,
    "modelRegistration.priority",
  );

  validateCapabilities(
    value.capabilities,
    false,
  );

  validateStringCollection(
    value.tags,
    "modelRegistration.tags",
  );

  validateTimestamp(
    value.registeredAt,
    "modelRegistration.registeredAt",
  );

  validateTimestamp(
    value.updatedAt,
    "modelRegistration.updatedAt",
  );

  if (
    Date.parse(
      value.updatedAt,
    ) < Date.parse(
      value.registeredAt,
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ROUTER_TIME",
      "Model registration updatedAt cannot precede registeredAt.",
    );
  }

  validateNonNegativeInteger(
    value.registrationOrder,
    "modelRegistration.registrationOrder",
  );

  validateDisabledReason(
    value.status,
    value.disabledReason,
  );
}


/**
 * Validate one route.
 */
export function assertModelRoute(
  value:
    unknown,
): asserts value is ModelRoute {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ROUTE",
      "Model route must be an ordinary object.",
    );
  }

  if (
    value.type !== MODEL_ROUTE_TYPE
  ) {
    throw routerError(
      "INVALID_MODEL_ROUTE_TYPE",
      "Model route has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.routerId,
    "modelRoute.routerId",
  );

  validateNonNegativeInteger(
    value.routerRevision,
    "modelRoute.routerRevision",
  );

  validateRequiredString(
    value.requestId,
    "modelRoute.requestId",
  );

  if (
    !isModelRouteStatus(
      value.status,
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ROUTE_STATUS",
      "Model route has an unsupported status.",
    );
  }

  if (
    !isModelRoutingStrategy(
      value.strategy,
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ROUTING_STRATEGY",
      "Model route has an unsupported strategy.",
    );
  }

  if (
    value.selectedAdapterId
      !== undefined
  ) {
    validateRequiredString(
      value.selectedAdapterId,
      "modelRoute.selectedAdapterId",
    );
  }

  validateStringCollection(
    value.candidateAdapterIds,
    "modelRoute.candidateAdapterIds",
  );

  validateDiagnostics(
    value.diagnostics,
  );

  validateStringCollection(
    value.unknowns,
    "modelRoute.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "modelRoute.conflicts",
  );

  validateTimestamp(
    value.routedAt,
    "modelRoute.routedAt",
  );

  if (
    value.status === "selected"
    && value.selectedAdapterId
      === undefined
  ) {
    throw routerError(
      "SELECTED_MODEL_ROUTE_WITHOUT_ADAPTER",
      "Selected model route requires selectedAdapterId.",
    );
  }

  if (
    value.status !== "selected"
    && value.selectedAdapterId
      !== undefined
  ) {
    throw routerError(
      "UNSELECTED_MODEL_ROUTE_WITH_ADAPTER",
      "Only selected model routes may declare selectedAdapterId.",
    );
  }

  if (
    value.selectedAdapterId
      !== undefined
    && !value.candidateAdapterIds
      .includes(
        value.selectedAdapterId,
      )
  ) {
    throw routerError(
      "INVALID_MODEL_ROUTE_CANDIDATES",
      "Selected adapter must appear in candidateAdapterIds.",
    );
  }

  if (
    value.status === "ambiguous"
    && value.candidateAdapterIds
      .length < 2
  ) {
    throw routerError(
      "INVALID_MODEL_ROUTE_CANDIDATES",
      "Ambiguous route requires at least two candidates.",
    );
  }
}


/**
 * Validate a router snapshot.
 */
export function assertModelRouterSnapshot(
  value:
    unknown,
): asserts value is ModelRouterSnapshot {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ROUTER_SNAPSHOT",
      "Model router snapshot must be an ordinary object.",
    );
  }

  if (
    value.type
    !== MODEL_ROUTER_SNAPSHOT_TYPE
  ) {
    throw routerError(
      "INVALID_MODEL_ROUTER_SNAPSHOT_TYPE",
      "Model router snapshot has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "modelRouterSnapshot.id",
  );

  validateNonNegativeInteger(
    value.revision,
    "modelRouterSnapshot.revision",
  );

  if (
    !Array.isArray(
      value.registrations,
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ROUTER_SNAPSHOT",
      "Model router registrations must be an array.",
    );
  }

  const ids:
    string[] =
    [];

  for (
    const registration
    of value.registrations
  ) {
    assertModelAdapterRegistration(
      registration,
    );

    ids.push(
      registration.adapterId,
    );
  }

  assertUniqueStrings(
    ids,
    "modelRouterSnapshot.adapterIds",
  );

  validateTimestamp(
    value.createdAt,
    "modelRouterSnapshot.createdAt",
  );

  validateTimestamp(
    value.updatedAt,
    "modelRouterSnapshot.updatedAt",
  );

  if (
    Date.parse(
      value.updatedAt,
    ) < Date.parse(
      value.createdAt,
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ROUTER_TIME",
      "Model router snapshot updatedAt cannot precede createdAt.",
    );
  }
}


/**
 * Vocabulary guards.
 */
export function isModelAdapterRegistrationStatus(
  value:
    unknown,
): value is ModelAdapterRegistrationStatus {
  return includesString(
    MODEL_ADAPTER_REGISTRATION_STATUSES,
    value,
  );
}


export function isModelRouteStatus(
  value:
    unknown,
): value is ModelRouteStatus {
  return includesString(
    MODEL_ROUTE_STATUSES,
    value,
  );
}


export function isModelRoutingStrategy(
  value:
    unknown,
): value is ModelRoutingStrategy {
  return includesString(
    MODEL_ROUTING_STRATEGIES,
    value,
  );
}


/**
 * Materialize an immutable registration.
 */
function createRegistration(
  input:
    {
      readonly adapter:
        ModelAdapter;

      readonly priority:
        number;

      readonly tags:
        readonly string[];

      readonly status:
        ModelAdapterRegistrationStatus;

      readonly disabledReason?:
        string;

      readonly registeredAt:
        string;

      readonly updatedAt:
        string;

      readonly registrationOrder:
        number;
    },
): ModelAdapterRegistration {
  const identity =
    input.adapter.model;

  const registration:
    ModelAdapterRegistration = {
    adapterId:
      input.adapter.id,

    provider:
      identity.provider,

    model:
      identity.model,

    ...(identity.version
      !== undefined
      ? {
          version:
            identity.version,
        }
      : {}),

    ...(identity.deployment
      !== undefined
      ? {
          deployment:
            identity.deployment,
        }
      : {}),

    status:
      input.status,

    priority:
      input.priority,

    capabilities:
      Object.freeze([
        ...input.adapter
          .characteristics
          .capabilities,
      ]),

    tags:
      Object.freeze([
        ...input.tags,
      ]),

    registeredAt:
      input.registeredAt,

    updatedAt:
      input.updatedAt,

    registrationOrder:
      input.registrationOrder,

    ...(input.disabledReason
      !== undefined
      ? {
          disabledReason:
            input.disabledReason,
        }
      : {}),
  };

  assertModelAdapterRegistration(
    registration,
  );

  return deepFreeze(
    registration,
  );
}


/**
 * Structural matching.
 */
function registrationMatchesRoute(
  registration:
    ModelAdapterRegistration,

  route:
    ModelRouteRequest,
): boolean {
  if (
    route.adapterId !== undefined
    && route.strategy === "exact"
    && registration.adapterId
      !== route.adapterId
  ) {
    return false;
  }

  if (
    route.provider !== undefined
    && registration.provider
      !== route.provider
  ) {
    return false;
  }

  if (
    route.model !== undefined
    && registration.model
      !== route.model
  ) {
    return false;
  }

  if (
    route.version !== undefined
    && registration.version
      !== route.version
  ) {
    return false;
  }

  if (
    route.deployment !== undefined
    && registration.deployment
      !== route.deployment
  ) {
    return false;
  }

  if (
    route.requiredCapabilities
      .some(
        capability =>
          !registration.capabilities
            .includes(
              capability,
            ),
      )
  ) {
    return false;
  }

  if (
    route.tags.length > 0
  ) {
    const matches =
      route.tags.map(
        tag =>
          registration.tags.includes(
            tag,
          ),
      );

    if (
      route.requireAllTags
        ? !matches.every(
            Boolean,
          )
        : !matches.some(
            Boolean,
          )
    ) {
      return false;
    }
  }

  if (
    !route.allowNull
    && (
      registration.tags.includes(
        "null",
      )
      || registration.adapterId
        === "nimms.model.null"
    )
  ) {
    return false;
  }

  return true;
}


/**
 * Deterministic ordering.
 */
function compareRegistrations(
  left:
    ModelAdapterRegistration,

  right:
    ModelAdapterRegistration,
): number {
  const byPriority =
    left.priority
    - right.priority;

  if (
    byPriority !== 0
  ) {
    return byPriority;
  }

  return left.registrationOrder
    - right.registrationOrder;
}


/**
 * Selected-route helper.
 */
function selectedRoute(
  input:
    {
      readonly routerId:
        ModelRouterId;

      readonly routerRevision:
        ModelRouterRevision;

      readonly requestId:
        string;

      readonly strategy:
        ModelRoutingStrategy;

      readonly selected:
        ModelAdapterRegistration;

      readonly eligible:
        readonly ModelAdapterRegistration[];

      readonly routedAt:
        string;
    },
): ModelRoute {
  return createRoute({
    routerId:
      input.routerId,

    routerRevision:
      input.routerRevision,

    requestId:
      input.requestId,

    status:
      "selected",

    strategy:
      input.strategy,

    selectedAdapterId:
      input.selected.adapterId,

    candidateAdapterIds:
      input.eligible.map(
        registration =>
          registration.adapterId,
      ),

    diagnostics:
      Object.freeze([]),

    unknowns:
      Object.freeze([]),

    conflicts:
      Object.freeze([]),

    routedAt:
      input.routedAt,
  });
}


/**
 * Ambiguous-route helper.
 */
function ambiguousRoute(
  input:
    {
      readonly routerId:
        ModelRouterId;

      readonly routerRevision:
        ModelRouterRevision;

      readonly requestId:
        string;

      readonly strategy:
        ModelRoutingStrategy;

      readonly eligible:
        readonly ModelAdapterRegistration[];

      readonly routedAt:
        string;

      readonly message:
        string;
    },
): ModelRoute {
  return createRoute({
    routerId:
      input.routerId,

    routerRevision:
      input.routerRevision,

    requestId:
      input.requestId,

    status:
      "ambiguous",

    strategy:
      input.strategy,

    candidateAdapterIds:
      input.eligible.map(
        registration =>
          registration.adapterId,
      ),

    diagnostics: [
      {
        code:
          "ambiguous-model-route",

        severity:
          "warning",

        message:
          input.message,
      },
    ],

    unknowns: [
      "The router does not infer a semantic preference between equally eligible adapters.",
    ],

    conflicts:
      input.eligible.map(
        registration =>
          `Candidate adapter: ${registration.adapterId}`,
      ),

    routedAt:
      input.routedAt,
  });
}


/**
 * Materialize a route.
 */
function createRoute(
  input:
    Omit<
      ModelRoute,
      "type"
    >,
): ModelRoute {
  const route:
    ModelRoute = {
    type:
      MODEL_ROUTE_TYPE,

    ...input,

    candidateAdapterIds:
      Object.freeze([
        ...input.candidateAdapterIds,
      ]),

    diagnostics:
      deepFreeze([
        ...input.diagnostics,
      ]),

    unknowns:
      Object.freeze([
        ...input.unknowns,
      ]),

    conflicts:
      Object.freeze([
        ...input.conflicts,
      ]),
  };

  assertModelRoute(
    route,
  );

  return deepFreeze(
    route,
  );
}


/**
 * Construction validation.
 */
function validateOptions(
  value:
    unknown,
): asserts value is CreateModelRouterOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ROUTER_OPTIONS",
      "Model router options must be an ordinary object.",
    );
  }

  if (
    value.id !== undefined
  ) {
    validateRequiredString(
      value.id,
      "modelRouter.id",
    );
  }

  if (
    value.adapters !== undefined
  ) {
    if (
      !Array.isArray(
        value.adapters,
      )
    ) {
      throw routerError(
        "INVALID_MODEL_ROUTER_OPTIONS",
        "Initial model adapter registrations must be an array.",
      );
    }

    for (
      const input
      of value.adapters
    ) {
      validateRegisterInput(
        input,
      );
    }
  }

  if (
    value.runtime !== undefined
  ) {
    validateRuntimeInput(
      value.runtime,
    );
  }
}


function validateRegisterInput(
  value:
    unknown,
): asserts value is RegisterModelAdapterInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ADAPTER_REGISTRATION_INPUT",
      "Model adapter registration input must be an ordinary object.",
    );
  }

  assertModelAdapter(
    value.adapter,
  );

  if (
    value.priority !== undefined
  ) {
    validateNonNegativeInteger(
      value.priority,
      "modelRegistration.priority",
    );
  }

  validateStringCollection(
    value.tags
    ?? [],
    "modelRegistration.tags",
  );

  const status =
    value.status
    ?? "enabled";

  if (
    !isModelAdapterRegistrationStatus(
      status,
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ADAPTER_REGISTRATION_STATUS",
      "Model adapter registration has an unsupported status.",
    );
  }

  validateDisabledReason(
    status,
    value.disabledReason,
  );
}


function validateReplaceInput(
  value:
    unknown,
): asserts value is ReplaceModelAdapterInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ADAPTER_REGISTRATION_INPUT",
      "Model adapter replacement input must be an ordinary object.",
    );
  }

  assertModelAdapter(
    value.adapter,
  );

  validateNonNegativeInteger(
    value.priority,
    "replaceModelAdapter.priority",
  );

  validateStringCollection(
    value.tags
    ?? [],
    "replaceModelAdapter.tags",
  );

  validateNonNegativeInteger(
    value.expectedRouterRevision,
    "replaceModelAdapter.expectedRouterRevision",
  );
}


function validateStatusInput(
  value:
    unknown,
): asserts value is SetModelAdapterStatusInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ADAPTER_REGISTRATION_INPUT",
      "Model adapter status input must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.adapterId,
    "modelAdapterStatus.adapterId",
  );

  if (
    !isModelAdapterRegistrationStatus(
      value.status,
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ADAPTER_REGISTRATION_STATUS",
      "Model adapter status is unsupported.",
    );
  }

  validateDisabledReason(
    value.status,
    value.reason,
  );

  if (
    value.expectedRouterRevision
      !== undefined
  ) {
    validateNonNegativeInteger(
      value.expectedRouterRevision,
      "modelAdapterStatus.expectedRouterRevision",
    );
  }
}


function validateRemoveInput(
  value:
    unknown,
): asserts value is RemoveModelAdapterInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ADAPTER_REGISTRATION_INPUT",
      "Model adapter removal input must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.adapterId,
    "removeModelAdapter.adapterId",
  );

  if (
    value.expectedRouterRevision
      !== undefined
  ) {
    validateNonNegativeInteger(
      value.expectedRouterRevision,
      "removeModelAdapter.expectedRouterRevision",
    );
  }
}


/**
 * Route-request validation.
 */
function validateRouteRequest(
  value:
    unknown,
): asserts value is ModelRouteRequest {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ROUTE_REQUEST",
      "Model route request must be an ordinary object.",
    );
  }

  if (
    !isModelRoutingStrategy(
      value.strategy,
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ROUTING_STRATEGY",
      "Model route request has an unsupported strategy.",
    );
  }

  for (
    const [
      path,
      item,
    ]
    of [
      [
        "modelRouteRequest.adapterId",
        value.adapterId,
      ],
      [
        "modelRouteRequest.provider",
        value.provider,
      ],
      [
        "modelRouteRequest.model",
        value.model,
      ],
      [
        "modelRouteRequest.version",
        value.version,
      ],
      [
        "modelRouteRequest.deployment",
        value.deployment,
      ],
    ] as const
  ) {
    if (
      item !== undefined
    ) {
      validateRequiredString(
        item,
        path,
      );
    }
  }

  if (
    value.strategy === "exact"
    && value.adapterId === undefined
  ) {
    throw routerError(
      "EXACT_MODEL_ROUTE_WITHOUT_ADAPTER",
      "Exact model routing requires adapterId.",
    );
  }

  validateCapabilities(
    value.requiredCapabilities,
    true,
  );

  validateStringCollection(
    value.tags,
    "modelRouteRequest.tags",
  );

  validateBoolean(
    value.requireAllTags,
    "modelRouteRequest.requireAllTags",
  );

  validateBoolean(
    value.allowNull,
    "modelRouteRequest.allowNull",
  );
}


function validateRouteAndGenerateOptions(
  value:
    unknown,
): asserts value is RouteAndGenerateOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ROUTE_GENERATION_OPTIONS",
      "Routed generation options must be an ordinary object.",
    );
  }

  validateAttribution(
    value.attribution,
  );
}


/**
 * Registration-state validation.
 */
function validateDisabledReason(
  status:
    ModelAdapterRegistrationStatus,

  reason:
    unknown,
): void {
  if (
    reason !== undefined
  ) {
    validateRequiredString(
      reason,
      "modelRegistration.disabledReason",
    );
  }

  if (
    status === "disabled"
    && reason === undefined
  ) {
    throw routerError(
      "DISABLED_MODEL_ADAPTER_WITHOUT_REASON",
      "Disabled model adapter requires a reason.",
    );
  }

  if (
    status === "enabled"
    && reason !== undefined
  ) {
    throw routerError(
      "ENABLED_MODEL_ADAPTER_WITH_DISABLED_REASON",
      "Enabled model adapter cannot declare a disabled reason.",
    );
  }
}


/**
 * Error vocabulary.
 */
export type ModelRouterErrorCode =
  | "INVALID_MODEL_ROUTER_OPTIONS"
  | "INVALID_MODEL_ROUTER"
  | "INVALID_MODEL_ROUTER_TYPE"
  | "INVALID_MODEL_ADAPTER_REGISTRATION_INPUT"
  | "INVALID_MODEL_ADAPTER_REGISTRATION"
  | "INVALID_MODEL_ADAPTER_REGISTRATION_STATUS"
  | "INVALID_MODEL_ROUTE_REQUEST"
  | "INVALID_MODEL_ROUTE"
  | "INVALID_MODEL_ROUTE_TYPE"
  | "INVALID_MODEL_ROUTE_STATUS"
  | "INVALID_MODEL_ROUTING_STRATEGY"
  | "INVALID_MODEL_ROUTE_CANDIDATES"
  | "INVALID_MODEL_ROUTE_GENERATION_OPTIONS"
  | "INVALID_MODEL_ROUTE_DIAGNOSTICS"
  | "INVALID_MODEL_ROUTE_DIAGNOSTIC"
  | "INVALID_MODEL_ROUTER_SNAPSHOT"
  | "INVALID_MODEL_ROUTER_SNAPSHOT_TYPE"
  | "EXACT_MODEL_ROUTE_WITHOUT_ADAPTER"
  | "SELECTED_MODEL_ROUTE_WITHOUT_ADAPTER"
  | "UNSELECTED_MODEL_ROUTE_WITH_ADAPTER"
  | "SELECTED_MODEL_ADAPTER_UNAVAILABLE"
  | "DUPLICATE_MODEL_ADAPTER_ID"
  | "MODEL_ADAPTER_NOT_REGISTERED"
  | "MODEL_ROUTER_REVISION_CONFLICT"
  | "DISABLED_MODEL_ADAPTER_WITHOUT_REASON"
  | "ENABLED_MODEL_ADAPTER_WITH_DISABLED_REASON"
  | "INVALID_MODEL_ROUTER_ATTRIBUTION"
  | "INVALID_MODEL_ROUTER_RUNTIME"
  | "INVALID_MODEL_ROUTER_TIMESTAMP"
  | "INVALID_MODEL_ROUTER_TIME"
  | "INVALID_MODEL_ROUTER_NUMBER"
  | "INVALID_MODEL_ROUTER_FIELD"
  | "DUPLICATE_MODEL_ROUTER_VALUE";


export interface ModelRouterErrorOptions {
  readonly code:
    ModelRouterErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical router structural/runtime error.
 */
export class ModelRouterError
  extends Error {

  readonly code:
    ModelRouterErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      ModelRouterErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "ModelRouterError";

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


function routerError(
  code:
    ModelRouterErrorCode,

  message:
    string,

  path?:
    string,
): ModelRouterError {
  return new ModelRouterError({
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
 * Runtime.
 */
function validateRuntimeInput(
  value:
    unknown,
): asserts value is Partial<
  ModelRuntime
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
      value.createId !== undefined
      && typeof value.createId !== "function"
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ROUTER_RUNTIME",
      "Model router runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      ModelRuntime
    >
    | undefined,
): ModelRuntime {
  if (
    input !== undefined
  ) {
    validateRuntimeInput(
      input,
    );
  }

  return Object.freeze({
    now:
      input?.now
      ?? (() =>
        new Date()
          .toISOString()),

    createId:
      input?.createId
      ?? (
        (prefix: string) =>
          `${prefix}_${crypto.randomUUID()}`
      ),
  });
}


function createRuntimeId(
  runtime:
    ModelRuntime,

  prefix:
    string,
): string {
  const value =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    value,
    "modelRouter.runtime.createId",
  );

  return value;
}


/**
 * Attribution validation.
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
    throw routerError(
      "INVALID_MODEL_ROUTER_ATTRIBUTION",
      "Model router attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "modelRouterAttribution.observerContextId",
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
        "modelRouterAttribution",
      );
    }
  }
}


/**
 * Diagnostic validation.
 */
function validateDiagnostics(
  value:
    unknown,
): asserts value is readonly ModelRouteDiagnostic[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ROUTE_DIAGNOSTICS",
      "Model route diagnostics must be an array.",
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
      || (
        diagnostic.severity
        !== "information"
        && diagnostic.severity
        !== "warning"
        && diagnostic.severity
        !== "error"
      )
    ) {
      throw routerError(
        "INVALID_MODEL_ROUTE_DIAGNOSTIC",
        "Model route diagnostic is invalid.",
      );
    }

    validateRequiredString(
      diagnostic.code,
      "modelRouteDiagnostic.code",
    );

    validateRequiredString(
      diagnostic.message,
      "modelRouteDiagnostic.message",
    );
  }
}


/**
 * Shared structural helpers.
 */
function validateCapabilities(
  value:
    unknown,

  allowEmpty:
    boolean,
): asserts value is readonly ModelCapability[] {
  if (
    !Array.isArray(
      value,
    )
    || (
      !allowEmpty
      && value.length === 0
    )
  ) {
    throw routerError(
      "INVALID_MODEL_ROUTER_FIELD",
      "Model capabilities must be an array with the required cardinality.",
    );
  }

  for (
    const capability
    of value
  ) {
    if (
      !isModelCapability(
        capability,
      )
    ) {
      throw routerError(
        "INVALID_MODEL_ROUTER_FIELD",
        "Model capabilities contain an unsupported value.",
      );
    }
  }

  assertUniqueStrings(
    value as readonly string[],
    "modelCapabilities",
  );
}


function requireString(
  value:
    string
    | undefined,

  message:
    string,
): string {
  if (
    value === undefined
  ) {
    throw routerError(
      "INVALID_MODEL_ROUTER_FIELD",
      message,
    );
  }

  validateRequiredString(
    value,
    "modelRouter.value",
  );

  return value;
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
    throw routerError(
      "INVALID_MODEL_ROUTER_FIELD",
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


function validateBoolean(
  value:
    unknown,

  path:
    string,
): asserts value is boolean {
  if (
    typeof value !== "boolean"
  ) {
    throw routerError(
      "INVALID_MODEL_ROUTER_FIELD",
      `${path} must be boolean.`,
      path,
    );
  }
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
    throw routerError(
      "INVALID_MODEL_ROUTER_FIELD",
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
    throw routerError(
      "INVALID_MODEL_ROUTER_TIMESTAMP",
      `${path} is not a valid timestamp.`,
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
    throw routerError(
      "INVALID_MODEL_ROUTER_NUMBER",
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
      throw routerError(
        "DUPLICATE_MODEL_ROUTER_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
    );
  }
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
