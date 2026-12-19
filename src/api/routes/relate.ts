/**
 * NIMMS / SAI
 * RELATE route.
 *
 * POST /v1/relate
 *
 * This route translates a validated HTTP request into an attributable
 * structural relation operation.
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
 *   relation service
 *       ↓
 *   SAI RELATE
 *       ↓
 *   OpenData lineage write
 *       ↓
 *   HTTP 201
 *
 * This route MUST NOT:
 *
 *   - assume referenced records exist;
 *   - treat a submitted relation as established truth;
 *   - infer authority from token claims;
 *   - collapse opposing relations;
 *   - silently make a directional relation symmetric;
 *   - write structural memory directly;
 *   - call persistence directly;
 *   - call a model;
 *   - stabilize the relation automatically;
 *   - manufacture evidence or provenance;
 *   - silently change regime.
 *
 * Core invariants:
 *
 *   accepted relation != verified relationship
 *   relation          != causation
 *   direction         != symmetry
 *   contradiction     != deletion
 *   related           != equivalent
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

import {
  isRelationEpistemicStatus,
} from "../../sai/records/relation";

import type {
  Authenticator,
  AuthenticationResult,
} from "../middleware/authenticate";

import type {
  Authorizer,
  AuthorizationRequirement,
  AuthorizationResult,
} from "../middleware/authorize";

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
 *   src/api/schemas/relation.schema.ts
 *
 * when that scaffold file is implemented.
 *
 * The canonical RelationRecord will eventually live in:
 *
 *   src/sai/records/relation.ts
 */
export const relateRequestSchema =
  z
    .object({
      subject:
        z
          .object({
            id:
              z
                .string()
                .trim()
                .min(1)
                .max(256),

            type:
              z
                .string()
                .trim()
                .min(1)
                .max(128)
                .optional(),
          })
          .strict(),

      predicate:
        z
          .string()
          .trim()
          .min(1)
          .max(128)
          .regex(
            /^[A-Za-z][A-Za-z0-9_.:-]*$/,
            "Predicate must use the structural identifier vocabulary.",
          ),

      object:
        z
          .object({
            id:
              z
                .string()
                .trim()
                .min(1)
                .max(256),

            type:
              z
                .string()
                .trim()
                .min(1)
                .max(128)
                .optional(),
          })
          .strict(),

      direction:
        z
          .enum([
            "directed",
            "symmetric",
          ])
          .default(
            "directed",
          ),

      epistemic_status:
        z
          .enum([
            "declared",
            "inferred",
            "generated",
            "unknown",
          ])
          .default(
            "declared",
          ),

      confidence:
        z
          .number()
          .finite()
          .min(0)
          .max(1)
          .optional(),

      evidence:
        z
          .object({
            supporting:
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

            opposing:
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
                    z
                      .number()
                      .finite(),
                    z.boolean(),
                  ]),
                )
                .optional(),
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
                .default(
                  "C1",
                ),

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
                  "relation-graph",
                ]),

            review_declared:
              z
                .boolean()
                .default(false),
          })
          .strict()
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
    .strict()
    .superRefine(
      (
        value,
        context,
      ) => {
        const supporting =
          new Set(
            value.evidence
              ?.supporting
            ?? [],
          );

        const opposing =
          new Set(
            value.evidence
              ?.opposing
            ?? [],
          );

        const excluded =
          new Set(
            value.evidence
              ?.excluded
            ?? [],
          );

        for (
          const evidenceId
          of supporting
        ) {
          if (
            opposing.has(
              evidenceId,
            )
          ) {
            context.addIssue({
              code:
                z.ZodIssueCode.custom,

              path: [
                "evidence",
                "supporting",
              ],

              message:
                `Evidence "${evidenceId}" cannot be both supporting and opposing.`,
            });
          }

          if (
            excluded.has(
              evidenceId,
            )
          ) {
            context.addIssue({
              code:
                z.ZodIssueCode.custom,

              path: [
                "evidence",
                "supporting",
              ],

              message:
                `Evidence "${evidenceId}" cannot be both supporting and excluded.`,
            });
          }
        }

        for (
          const evidenceId
          of opposing
        ) {
          if (
            excluded.has(
              evidenceId,
            )
          ) {
            context.addIssue({
              code:
                z.ZodIssueCode.custom,

              path: [
                "evidence",
                "opposing",
              ],

              message:
                `Evidence "${evidenceId}" cannot be both opposing and excluded.`,
            });
          }
        }
      },
    );


/**
 * Request body inferred from the route schema.
 */
export type RelateRequestBody =
  z.infer<
    typeof relateRequestSchema
  >;


/**
 * Reference to a structural record participating in a relation.
 *
 * Existence and type compatibility must be verified by the relation
 * service. The route validates only the declared shape.
 */
export interface RelationEndpoint {
  readonly id:
    string;

  readonly type?:
    string;
}


/**
 * Direction declared for a relation.
 *
 * "directed"
 *
 *   subject --predicate--> object
 *
 * "symmetric"
 *
 *   subject <--predicate--> object
 *
 * Symmetry is explicit. It is never inferred from predicate wording.
 */
export type RelationDirection =
  | "directed"
  | "symmetric";


/**
 * Evidence supplied for a relation.
 *
 * Supporting and opposing evidence remain separate collections.
 * Opposing evidence does not erase the relation or its support.
 */
export interface RelationEvidence {
  readonly supporting:
    readonly string[];

  readonly opposing:
    readonly string[];

  readonly excluded:
    readonly string[];

  readonly permittedDomains:
    readonly string[];

  readonly closed:
    boolean;
}


/**
 * Command submitted to the relation service.
 */
export interface RelateCommand {
  readonly context:
    ApplicationContext;

  readonly subject:
    RelationEndpoint;

  readonly predicate:
    string;

  readonly object:
    RelationEndpoint;

  readonly direction:
    RelationDirection;

  readonly epistemicStatus:
    Exclude<
      EpistemicStatus,
      "observed"
    >;

  readonly confidence?:
    number;

  readonly evidence:
    RelationEvidence;

  readonly labels:
    readonly string[];
}


/**
 * Result returned by the relation service.
 *
 * The full canonical RelationRecord will later replace this
 * route-facing contract.
 */
export interface RelateResult {
  readonly relation: {
    readonly id:
      string;

    readonly status:
      "recorded";

    readonly subject:
      RelationEndpoint;

    readonly predicate:
      string;

    readonly object:
      RelationEndpoint;

    readonly direction:
      RelationDirection;

    readonly epistemicStatus:
      Exclude<
        EpistemicStatus,
        "observed"
      >;

    readonly confidence?:
      number;

    readonly evidence: {
      readonly supporting:
        readonly string[];

      readonly opposing:
        readonly string[];
    };

    readonly recordedAt:
      string;
  };

  readonly operation: {
    readonly id:
      string;

    readonly operator:
      "RELATE";

    readonly contextId:
      string;
  };

  readonly lineage: {
    readonly recordId:
      string;
  };
}


/**
 * Service boundary implemented by SAI RELATE plus OpenData.
 *
 * The route cannot directly query or modify the relation graph.
 */
export interface RelationService {
  relate(
    command:
      RelateCommand,
  ): Promise<RelateResult>;
}


/**
 * Route dependencies.
 */
export interface RelateRouteDependencies {
  readonly validator:
    RequestValidator;

  readonly authenticator:
    Authenticator;

  readonly authorizer:
    Authorizer;

  readonly regime:
    RegimeMiddleware;

  readonly relations:
    RelationService;

  readonly authorization?:
    AuthorizationRequirement;
}


/**
 * Default authority required for POST /v1/relate.
 */
export const DEFAULT_RELATE_AUTHORIZATION:
  AuthorizationRequirement =
  Object.freeze({
    id:
      "relate.create",

    authenticated:
      true,

    scopes:
      Object.freeze([
        "relate:create",
      ]),

    scopeMode:
      "all",
  });


/**
 * Build POST /v1/relate.
 */
export function createRelateRoute(
  dependencies:
    RelateRouteDependencies,
): RouteDefinition {
  validateDependencies(
    dependencies,
  );

  const authorization =
    dependencies.authorization
    ?? DEFAULT_RELATE_AUTHORIZATION;

  return defineRoute({
    id:
      "relate.create",

    method:
      "POST",

    path:
      "/v1/relate",

    content:
      "json",

    handler:
      async (
        request:
          RouteRequest,
      ): Promise<Response> => {
        return handleRelate(
          request,
          dependencies,
          authorization,
        );
      },
  });
}


/**
 * Execute the relation route.
 */
async function handleRelate(
  request:
    RouteRequest,

  dependencies:
    RelateRouteDependencies,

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
          relateRequestSchema,
      },
    ) as ValidatedRequest<
      RelateRequestBody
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
    createRelationContext(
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
  // 6. Submit the RELATE command
  //
  // The relation service owns:
  //
  //   endpoint existence checks
  //   endpoint compatibility checks
  //   OpenIAM verification continuity
  //   OpenRisk classification/gating
  //   SAI RELATE execution
  //   graph update
  //   OpenData validation/indexing
  //   lineage write
  // ---------------------------------------------------------

  const result =
    await dependencies.relations.relate(
      createRelateCommand(
        body,
        regime,
      ),
    );


  // ---------------------------------------------------------
  // 7. Validate service output before representation
  // ---------------------------------------------------------

  validateRelateResult(
    result,
    regime.context,
  );


  // ---------------------------------------------------------
  // 8. Return the recorded relation
  // ---------------------------------------------------------

  return created(
    {
      relation:
        result.relation,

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
          result.relation.id,
        )}`,
    },
  );
}


/**
 * Create the ApplicationContext carried into the relation service.
 */
function createRelationContext(
  request:
    RouteRequest,

  body:
    RelateRequestBody,

  authentication:
    AuthenticationResult,

  authorization:
    AuthorizationResult,
): ApplicationContext {
  const supporting =
    body.evidence
      ?.supporting
    ?? [];

  const opposing =
    body.evidence
      ?.opposing
    ?? [];

  const includedEvidence =
    uniqueStrings([
      ...supporting,
      ...opposing,
    ]);

  return createApplicationContext({
    correlationId:
      request.correlationId,

    origin:
      "http",

    observer:
      authentication.observer,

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
        includedEvidence,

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
          ?? "C1"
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
          "relation-graph",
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
  });
}


/**
 * Normalize optional regime input for ApplicationContext.
 */
function normalizeRegime(
  regime:
    RelateRequestBody["regime"],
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
 * Construct the command accepted by the relation service.
 */
function createRelateCommand(
  body:
    RelateRequestBody,

  regime:
    RegimeResult,
): RelateCommand {
  return deepFreeze({
    context:
      regime.context,

    subject:
      createEndpoint(
        body.subject,
      ),

    predicate:
      body.predicate,

    object:
      createEndpoint(
        body.object,
      ),

    direction:
      body.direction,

    epistemicStatus:
      body.epistemic_status,

    ...(body.confidence
      !== undefined
      ? {
          confidence:
            body.confidence,
        }
      : {}),

    evidence: {
      supporting:
        uniqueStrings(
          body.evidence
            ?.supporting
          ?? [],
        ),

      opposing:
        uniqueStrings(
          body.evidence
            ?.opposing
          ?? [],
        ),

      excluded:
        uniqueStrings(
          body.evidence
            ?.excluded
          ?? [],
        ),

      permittedDomains:
        uniqueStrings(
          body.evidence
            ?.permitted_domains
          ?? [],
        ),

      closed:
        body.evidence
          ?.closed
        ?? true,
    },

    labels:
      uniqueStrings(
        body.labels,
      ),
  });
}


/**
 * Create an immutable relation endpoint.
 */
function createEndpoint(
  input: {
    readonly id:
      string;

    readonly type?:
      string | undefined;
  },
): RelationEndpoint {
  return Object.freeze({
    id:
      input.id,

    ...(input.type
      !== undefined
      ? {
          type:
            input.type,
        }
      : {}),
  });
}


/**
 * Validate result returned by the relation boundary.
 *
 * Broken output is a runtime composition failure, not a caller
 * validation error.
 */
function validateRelateResult(
  result:
    RelateResult,

  context:
    ApplicationContext,
): void {
  validateRequiredString(
    result.relation.id,
    "relation.id",
  );

  validateEndpoint(
    result.relation.subject,
    "relation.subject",
  );

  validateRequiredString(
    result.relation.predicate,
    "relation.predicate",
  );

  validateEndpoint(
    result.relation.object,
    "relation.object",
  );

  validateRequiredString(
    result.relation.recordedAt,
    "relation.recordedAt",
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
    result.relation.status
    !== "recorded"
  ) {
    throw new RelateRouteConfigurationError(
      "INVALID_RELATION_STATUS",
      "Relation service returned an unsupported status.",
    );
  }

  if (
    result.operation.operator
    !== "RELATE"
  ) {
    throw new RelateRouteConfigurationError(
      "INVALID_RELATION_OPERATOR",
      "Relation service returned a non-RELATE operation.",
    );
  }

  if (
    result.operation.contextId
    !== context.id
  ) {
    throw new RelateRouteConfigurationError(
      "RELATION_CONTEXT_MISMATCH",
      "Relation service returned a result for another context.",
    );
  }

  if (
    result.relation.direction
    !== "directed"
    && result.relation.direction
    !== "symmetric"
  ) {
    throw new RelateRouteConfigurationError(
      "INVALID_RELATION_DIRECTION",
      "Relation service returned an unsupported direction.",
    );
  }

if (
  !isRelationEpistemicStatus(
    result.relation.epistemicStatus,
  )
) {
  throw new RelateRouteConfigurationError(
    "INVALID_RELATION_EPISTEMIC_STATUS",
    "RELATE returned an unsupported relation epistemic status.",
  );
}

  if (
    result.relation.confidence
    !== undefined
    && (
      !Number.isFinite(
        result.relation.confidence,
      )
      || result.relation.confidence < 0
      || result.relation.confidence > 1
    )
  ) {
    throw new RelateRouteConfigurationError(
      "INVALID_RELATION_CONFIDENCE",
      "Relation service returned invalid confidence.",
    );
  }

  validateTimestamp(
    result.relation.recordedAt,
    "relation.recordedAt",
  );

  assertNoOverlap(
    result.relation.evidence.supporting,
    result.relation.evidence.opposing,
    "Relation service returned evidence as both supporting and opposing.",
  );
}


/**
 * Validate route dependency assembly.
 */
function validateDependencies(
  dependencies:
    RelateRouteDependencies,
): void {
  if (
    dependencies.validator
    === undefined
    || typeof dependencies
      .validator
      .validate
      !== "function"
  ) {
    throw new RelateRouteConfigurationError(
      "VALIDATOR_UNAVAILABLE",
      "Relate route requires request validation.",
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
    throw new RelateRouteConfigurationError(
      "AUTHENTICATOR_UNAVAILABLE",
      "Relate route requires authentication.",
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
    throw new RelateRouteConfigurationError(
      "AUTHORIZER_UNAVAILABLE",
      "Relate route requires authorization.",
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
    throw new RelateRouteConfigurationError(
      "REGIME_MIDDLEWARE_UNAVAILABLE",
      "Relate route requires regime middleware.",
    );
  }

  if (
    dependencies.relations
    === undefined
    || typeof dependencies
      .relations
      .relate
      !== "function"
  ) {
    throw new RelateRouteConfigurationError(
      "RELATION_SERVICE_UNAVAILABLE",
      "Relate route requires a relation service.",
    );
  }
}


/**
 * Validate a relation endpoint returned by the service.
 */
function validateEndpoint(
  endpoint:
    RelationEndpoint,

  field:
    string,
): void {
  validateRequiredString(
    endpoint.id,
    `${field}.id`,
  );

  if (
    endpoint.type
    !== undefined
  ) {
    validateRequiredString(
      endpoint.type,
      `${field}.type`,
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
    throw new RelateRouteConfigurationError(
      "INVALID_RELATE_RESULT",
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
    throw new RelateRouteConfigurationError(
      "INVALID_RELATE_RESULT",
      `${field} is not a valid timestamp.`,
    );
  }
}


/**
 * Ensure two structural collections do not overlap.
 */
function assertNoOverlap(
  first:
    readonly string[],

  second:
    readonly string[],

  message:
    string,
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
    throw new RelateRouteConfigurationError(
      "RELATION_EVIDENCE_CONFLICT",
      `${message} Conflicting identifier: ${overlap}`,
    );
  }
}


/**
 * De-duplicate and freeze a string collection while preserving order.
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
 * Route assembly or relation-service output failure.
 *
 * This is not:
 *
 *   - invalid caller input;
 *   - failed authentication;
 *   - authority denial;
 *   - OpenRisk gating;
 *   - contradictory evidence;
 *   - an unresolved relation;
 *   - a rejected SAI candidate.
 */
export class RelateRouteConfigurationError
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
      "RelateRouteConfigurationError";

    this.code =
      code;
  }
}


/**
 * Freeze ordinary route-owned records.
 *
 * Host/runtime objects remain untouched.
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
