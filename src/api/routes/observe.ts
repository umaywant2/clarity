/**
 * NIMMS / SAI
 * OBSERVE route.
 *
 * POST /v1/observe
 *
 * This route translates a validated HTTP request into an attributable
 * observation operation.
 *
 * Execution path:
 *
 *   HTTP request
 *       ↓
 *   correlation
 *       ↓
 *   request validation
 *       ↓
 *   authentication
 *       ↓
 *   authorization / OpenIAM
 *       ↓
 *   ApplicationContext
 *       ↓
 *   regime inspection
 *       ↓
 *   observation service
 *       ↓
 *   SAI OBSERVE
 *       ↓
 *   OpenData lineage write
 *       ↓
 *   HTTP 201
 *
 * This route MUST NOT:
 *
 *   - treat submitted content as verified truth;
 *   - infer authority from token claims;
 *   - execute persistence directly;
 *   - write structural memory directly;
 *   - call a model;
 *   - stabilize an observation automatically;
 *   - silently broaden evidence scope;
 *   - silently change regime;
 *   - manufacture provenance.
 *
 * Core invariant:
 *
 *   accepted request != verified truth
 *   observation      != inference
 *   observation      != stabilized state
 */

import {
  z,
} from "zod";

import {
  createApplicationContext,
  type ApplicationContext,
  type ConsequenceLevel,
  type EpistemicStatus,
  type PartialRegimeContext,
} from "../../app/context";

import type {
  Authenticator,
  AuthenticationResult,
} from "../middleware/authenticate";

import type {
  Authorizer,
  AuthorizationRequirement,
  AuthorizationResult,
} from "../middleware/authorize";

import {
  isObservationEpistemicStatus,
} from "../../sai/records/observation";

import type {
  RegimeMiddleware,
  RegimeResult,
} from "../middleware/regime";

import type {
  RequestValidator,
  ValidatedRequest,
} from "../middleware/validate";

import {
  created,
} from "../response";

import {
  defineRoute,
  type RouteDefinition,
  type RouteRequest,
} from "../router";


/**
 * Temporary route-owned schema.
 *
 * This should move unchanged into:
 *
 *   src/api/schemas/observation.schema.ts
 *
 * when that scaffold file is implemented.
 *
 * Keeping it here temporarily allows the route to compile and remain
 * independently testable without importing a placeholder module.
 */
export const observeRequestSchema =
  z
    .object({
      source:
        z
          .object({
            type:
              z.enum([
                "human",
                "service",
                "tool",
                "model",
                "system",
                "external",
                "unknown",
              ]),

            id:
              z
                .string()
                .trim()
                .min(1)
                .max(256),

            reference:
              z
                .string()
                .trim()
                .min(1)
                .max(2_048)
                .optional(),
          })
          .strict(),

      content:
        z
          .unknown(),

      epistemic_status:
        z
          .enum([
            "observed",
            "declared",
            "generated",
            "unknown",
          ])
          .default(
            "declared",
          ),

      objective:
        z
          .object({
            id:
              z
                .string()
                .trim()
                .min(1)
                .max(128),

            description:
              z
                .string()
                .trim()
                .min(1)
                .max(2_048),

            scope:
              z
                .array(
                  z
                    .string()
                    .trim()
                    .min(1)
                    .max(256),
                )
                .max(64)
                .optional(),

            out_of_scope:
              z
                .array(
                  z
                    .string()
                    .trim()
                    .min(1)
                    .max(256),
                )
                .max(64)
                .optional(),
          })
          .strict(),

      regime:
        z
          .object({
            id:
              z
                .string()
                .trim()
                .min(1)
                .max(128)
                .optional(),

            rtt:
              z
                .boolean()
                .optional(),

            coherence:
              z
                .enum([
                  "declared",
                  "derived",
                  "unknown",
                ])
                .optional(),

            drift:
              z
                .enum([
                  "bounded",
                  "unbounded",
                  "unknown",
                ])
                .optional(),

            paradox:
              z
                .enum([
                  "structural",
                  "operational",
                  "none",
                  "unknown",
                ])
                .optional(),

            dimensions:
              z
                .record(
                  z.string(),
                  z.union([
                    z.string(),
                    z.number().finite(),
                    z.boolean(),
                  ]),
                )
                .optional(),
          })
          .strict()
          .optional(),

      evidence:
        z
          .object({
            included:
              z
                .array(
                  z
                    .string()
                    .trim()
                    .min(1)
                    .max(256),
                )
                .max(256)
                .default([]),

            excluded:
              z
                .array(
                  z
                    .string()
                    .trim()
                    .min(1)
                    .max(256),
                )
                .max(256)
                .default([]),

            permitted_domains:
              z
                .array(
                  z
                    .string()
                    .trim()
                    .min(1)
                    .max(128),
                )
                .max(64)
                .default([]),

            closed:
              z
                .boolean()
                .default(true),
          })
          .strict()
          .optional(),

      consequence:
        z
          .object({
            declared:
              z
                .enum([
                  "C0",
                  "C1",
                  "C2",
                  "C3",
                  "C4",
                  "C5",
                  "C6",
                ])
                .default("C0"),

            reversible:
              z
                .boolean()
                .default(true),

            surfaces:
              z
                .array(
                  z
                    .string()
                    .trim()
                    .min(1)
                    .max(128),
                )
                .max(64)
                .default([
                  "structural-memory",
                ]),

            review_declared:
              z
                .boolean()
                .default(false),
          })
          .strict()
          .optional(),

      observed_at:
        z
          .string()
          .datetime({
            offset: true,
          })
          .optional(),

      labels:
        z
          .array(
            z
              .string()
              .trim()
              .min(1)
              .max(128),
          )
          .max(64)
          .default([]),
    })
    .strict();


/**
 * Request body inferred from the canonical route schema.
 */
export type ObserveRequestBody =
  z.infer<
    typeof observeRequestSchema
  >;


/**
 * Source declaration passed to the SAI observation boundary.
 *
 * This is the source of the submitted observation, not necessarily
 * the authenticated caller.
 *
 * Example:
 *
 *   authenticated caller = human operator
 *   observation source   = external sensor
 */
export interface ObservationSource {
  readonly type:
    ObserveRequestBody["source"]["type"];

  readonly id:
    string;

  readonly reference?:
    string;
}


/**
 * Canonical command passed to the observation service.
 *
 * The command contains validated structural data and verified
 * operation context. It remains a proposal to perform OBSERVE until
 * the service accepts it.
 */
export interface ObserveCommand {
  readonly context:
    ApplicationContext;

  readonly source:
    ObservationSource;

  readonly content:
    unknown;

  readonly epistemicStatus:
    Exclude<
      EpistemicStatus,
      "inferred"
    >;

  readonly observedAt?:
    string;

  readonly labels:
    readonly string[];
}


/**
 * Observation returned by the service.
 *
 * The full canonical ObservationRecord will eventually live in:
 *
 *   src/sai/records/observation.ts
 *
 * This route-facing contract intentionally includes only fields needed
 * to construct the HTTP response.
 */
export interface ObserveResult {
  readonly observation: {
    readonly id:
      string;

    readonly status:
      "recorded";

    readonly epistemicStatus:
      Exclude<
        EpistemicStatus,
        "inferred"
      >;

    readonly source:
      ObservationSource;

    readonly observedAt?:
      string;

    readonly recordedAt:
      string;
  };

  readonly operation: {
    readonly id:
      string;

    readonly operator:
      "OBSERVE";

    readonly contextId:
      string;
  };

  readonly lineage: {
    readonly recordId:
      string;
  };
}


/**
 * Boundary implemented later by the SAI OBSERVE operator plus
 * OpenData.
 *
 * The route depends on this contract rather than persistence or the
 * kernel directly.
 */
export interface ObservationService {
  observe(
    command:
      ObserveCommand,
  ): Promise<ObserveResult>;
}


/**
 * Route dependencies.
 */
export interface ObserveRouteDependencies {
  readonly validator:
    RequestValidator;

  readonly authenticator:
    Authenticator;

  readonly authorizer:
    Authorizer;

  readonly regime:
    RegimeMiddleware;

  readonly observations:
    ObservationService;

  /**
   * Authorization requirement may be replaced during composition, but
   * the default route contract requires authenticated observe:create.
   */
  readonly authorization?:
    AuthorizationRequirement;
}


/**
 * Default authority requirement for POST /v1/observe.
 */
export const DEFAULT_OBSERVE_AUTHORIZATION:
  AuthorizationRequirement =
  Object.freeze({
    id:
      "observe.create",

    authenticated:
      true,

    scopes:
      Object.freeze([
        "observe:create",
      ]),

    scopeMode:
      "all",
  });


/**
 * Build POST /v1/observe.
 */
export function createObserveRoute(
  dependencies:
    ObserveRouteDependencies,
): RouteDefinition {
  validateDependencies(
    dependencies,
  );

  const authorization =
    dependencies.authorization
    ?? DEFAULT_OBSERVE_AUTHORIZATION;

  return defineRoute({
    id:
      "observe.create",

    method:
      "POST",

    path:
      "/v1/observe",

    content:
      "json",

    handler:
      async (
        request:
          RouteRequest,
      ): Promise<Response> => {
        return handleObserve(
          request,
          dependencies,
          authorization,
        );
      },
  });
}


/**
 * Execute the observation route.
 */
async function handleObserve(
  request:
    RouteRequest,

  dependencies:
    ObserveRouteDependencies,

  authorizationRequirement:
    AuthorizationRequirement,
): Promise<Response> {

  // ---------------------------------------------------------
  // 1. Validate transport structure
  // ---------------------------------------------------------

  const validated =
    await dependencies.validator.validate(
      request,
      {
        body:
          observeRequestSchema,
      },
    ) as ValidatedRequest<
      ObserveRequestBody
    >;

  const body =
    validated.body;


  // ---------------------------------------------------------
  // 2. Establish attributable caller identity
  // ---------------------------------------------------------

  const authentication =
    await dependencies.authenticator.authenticate(
      request.request,
      request.env,
      request.runtime,
    );


  // ---------------------------------------------------------
  // 3. Verify effective authority
  // ---------------------------------------------------------

  const authorization =
    await dependencies.authorizer.authorize(
      authentication,
      authorizationRequirement,
      request.request,
      request.env,
      request.runtime,
    );


  // ---------------------------------------------------------
  // 4. Create immutable operation context
  // ---------------------------------------------------------

  const context =
    createObservationContext(
      request,
      body,
      authentication,
      authorization,
    );


  // ---------------------------------------------------------
  // 5. Inspect the declared regime
  //
  // The route does not approve or alter the regime.
  // ---------------------------------------------------------

  const regime =
    dependencies.regime.inspect(
      context,
    );


  // ---------------------------------------------------------
  // 6. Submit the OBSERVE command
  //
  // The observation service owns:
  //
  //   OpenIAM verification continuity
  //   OpenRisk classification/gating
  //   SAI OBSERVE execution
  //   OpenData validation/indexing
  //   lineage write
  // ---------------------------------------------------------

  const result =
    await dependencies.observations.observe(
      createObserveCommand(
        body,
        regime,
      ),
    );


  // ---------------------------------------------------------
  // 7. Validate service output before representation
  // ---------------------------------------------------------

  validateObserveResult(
    result,
    regime.context,
  );


  // ---------------------------------------------------------
  // 8. Return the recorded observation
  // ---------------------------------------------------------

  return created(
    {
      observation:
        result.observation,

      operation:
        result.operation,

      lineage:
        result.lineage,

      regime:
        result.operation.contextId
        === regime.context.id
          ? regime.regime
          : undefined,
    },

    request.correlationId,

    {
      location:
        `/v1/state/${encodeURIComponent(
          result.observation.id,
        )}`,
    },
  );
}


/**
 * Create the ApplicationContext carried into the observation service.
 */
function createObservationContext(
  request:
    RouteRequest,

  body:
    ObserveRequestBody,

  authentication:
    AuthenticationResult,

  authorization:
    AuthorizationResult,
): ApplicationContext {
  const observer =
    authentication.observer;

  return createApplicationContext({
    correlationId:
      request.correlationId,

    origin:
      "http",

    observer,

    objective: {
      id:
        body.objective.id,

      description:
        body.objective.description,

      ...(body.objective.scope
        !== undefined
        ? {
            scope:
              body.objective.scope,
          }
        : {}),

      ...(body.objective.out_of_scope
        !== undefined
        ? {
            outOfScope:
              body.objective.out_of_scope,
          }
        : {}),
    },

    regime:
      normalizeRegime(
        body.regime,
      ),

    evidence: {
      included:
        body.evidence
          ?.included
        ?? [],

      excluded:
        body.evidence
          ?.excluded
        ?? [],

      permittedDomains:
        body.evidence
          ?.permitted_domains
        ?? [],

      closed:
        body.evidence
          ?.closed
        ?? true,
    },

    /*
     * Only verified effective authority enters the operation context.
     */
    authority:
      authorization.claim,

    consequence: {
      declared:
        (
          body.consequence
            ?.declared
          ?? "C0"
        ) as ConsequenceLevel,

      reversible:
        body.consequence
          ?.reversible
        ?? true,

      surfaces:
        body.consequence
          ?.surfaces
        ?? [
          "structural-memory",
        ],

      reviewDeclared:
        body.consequence
          ?.review_declared
        ?? false,
    },

    epistemicStatus:
      body.epistemic_status,

    labels:
      body.labels,

...(body.observed_at !== undefined
  ? {
      sourceTime:
        body.observed_at,
    }
  : {}),
  });
}


/**
 * Normalize optional regime input for ApplicationContext.
 */
function normalizeRegime(
  regime:
    ObserveRequestBody["regime"],
): PartialRegimeContext {
  if (
    regime === undefined
  ) {
    return {};
  }

  return {
    ...(regime.id
      !== undefined
      ? {
          id:
            regime.id,
        }
      : {}),

    ...(regime.rtt
      !== undefined
      ? {
          rtt:
            regime.rtt,
        }
      : {}),

    ...(regime.coherence
      !== undefined
      ? {
          coherence:
            regime.coherence,
        }
      : {}),

    ...(regime.drift
      !== undefined
      ? {
          drift:
            regime.drift,
        }
      : {}),

    ...(regime.paradox
      !== undefined
      ? {
          paradox:
            regime.paradox,
        }
      : {}),

    ...(regime.dimensions
      !== undefined
      ? {
          dimensions:
            regime.dimensions,
        }
      : {}),
  };
}


/**
 * Construct the command accepted by the observation service.
 */
function createObserveCommand(
  body:
    ObserveRequestBody,

  regime:
    RegimeResult,
): ObserveCommand {
  return deepFreeze({
    context:
      regime.context,

    source: {
      type:
        body.source.type,

      id:
        body.source.id,

      ...(body.source.reference
        !== undefined
        ? {
            reference:
              body.source.reference,
          }
        : {}),
    },

    content:
      body.content,

    epistemicStatus:
      body.epistemic_status,

    ...(body.observed_at
      !== undefined
      ? {
          observedAt:
            body.observed_at,
        }
      : {}),

    labels:
      Object.freeze([
        ...body.labels,
      ]),
  });
}


/**
 * Validate the result returned by the observation boundary.
 *
 * Broken service output is a runtime composition failure, not a caller
 * validation error.
 */
function validateObserveResult(
  result:
    ObserveResult,

  context:
    ApplicationContext,
): void {
  validateRequiredString(
    result.observation.id,
    "observation.id",
  );

  validateRequiredString(
    result.observation.recordedAt,
    "observation.recordedAt",
  );

  validateRequiredString(
    result.operation.id,
    "operation.id",
  );

  validateRequiredString(
    result.operation.contextId,
    "operation.contextId",
  );

  validateRequiredString(
    result.lineage.recordId,
    "lineage.recordId",
  );

  if (
    result.observation.status
    !== "recorded"
  ) {
    throw new ObserveRouteConfigurationError(
      "INVALID_OBSERVATION_STATUS",
      "Observation service returned an unsupported status.",
    );
  }

  if (
    result.operation.operator
    !== "OBSERVE"
  ) {
    throw new ObserveRouteConfigurationError(
      "INVALID_OBSERVATION_OPERATOR",
      "Observation service returned a non-OBSERVE operation.",
    );
  }

  if (
    result.operation.contextId
    !== context.id
  ) {
    throw new ObserveRouteConfigurationError(
      "OBSERVATION_CONTEXT_MISMATCH",
      "Observation service returned a result for another context.",
    );
  }

if (
  !isObservationEpistemicStatus(
    result.observation.epistemicStatus,
  )
) {
  throw new ObserveRouteConfigurationError(
    "INVALID_OBSERVATION_EPISTEMIC_STATUS",
    "OBSERVE returned an unsupported observation epistemic status.",
  );
}

  validateTimestamp(
    result.observation.recordedAt,
    "observation.recordedAt",
  );

  if (
    result.observation.observedAt
    !== undefined
  ) {
    validateTimestamp(
      result.observation.observedAt,
      "observation.observedAt",
    );
  }
}


/**
 * Validate runtime route composition.
 */
function validateDependencies(
  dependencies:
    ObserveRouteDependencies,
): void {
  if (
    dependencies.validator
    === undefined
    || typeof dependencies
      .validator
      .validate
      !== "function"
  ) {
    throw new ObserveRouteConfigurationError(
      "VALIDATOR_UNAVAILABLE",
      "Observe route requires request validation.",
    );
  }

  if (
    dependencies.authenticator
    === undefined
    || typeof dependencies
      .authenticator
      .authenticate
      !== "function"
  ) {
    throw new ObserveRouteConfigurationError(
      "AUTHENTICATOR_UNAVAILABLE",
      "Observe route requires authentication.",
    );
  }

  if (
    dependencies.authorizer
    === undefined
    || typeof dependencies
      .authorizer
      .authorize
      !== "function"
  ) {
    throw new ObserveRouteConfigurationError(
      "AUTHORIZER_UNAVAILABLE",
      "Observe route requires authorization.",
    );
  }

  if (
    dependencies.regime
    === undefined
    || typeof dependencies
      .regime
      .inspect
      !== "function"
  ) {
    throw new ObserveRouteConfigurationError(
      "REGIME_MIDDLEWARE_UNAVAILABLE",
      "Observe route requires regime middleware.",
    );
  }

  if (
    dependencies.observations
    === undefined
    || typeof dependencies
      .observations
      .observe
      !== "function"
  ) {
    throw new ObserveRouteConfigurationError(
      "OBSERVATION_SERVICE_UNAVAILABLE",
      "Observe route requires an observation service.",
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
    value.trim().length
    === 0
  ) {
    throw new ObserveRouteConfigurationError(
      "INVALID_OBSERVE_RESULT",
      `${field} cannot be empty.`,
    );
  }
}


function validateTimestamp(
  value:
    string,

  field:
    string,
): void {
  if (
    Number.isNaN(
      Date.parse(value),
    )
  ) {
    throw new ObserveRouteConfigurationError(
      "INVALID_OBSERVE_RESULT",
      `${field} is not a valid timestamp.`,
    );
  }
}


/**
 * ObserveRouteConfigurationError represents a broken route assembly or
 * invalid observation-service output.
 *
 * It is not:
 *
 *   - invalid caller input;
 *   - authentication failure;
 *   - authorization denial;
 *   - OpenRisk gating;
 *   - an unresolved observation;
 *   - an SAI structural result.
 */
export class ObserveRouteConfigurationError
  extends Error {

  readonly code:
    string;

  constructor(
    code:
      string,

    message:
      string,
  ) {
    super(message);

    this.name =
      "ObserveRouteConfigurationError";

    this.code =
      code;
  }
}


/**
 * Freeze ordinary route-owned records.
 *
 * Request, environment bindings, streams, and other host objects are
 * left untouched.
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
