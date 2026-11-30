/**
 * NIMMS / SAI
 * Lineage route.
 *
 * GET /v1/lineage/:id
 *
 * Retrieves the attributable structural lineage surrounding one
 * record, state, operation, decision, or branch.
 *
 * Execution path:
 *
 *   HTTP request
 *       ↓
 *   correlation
 *       ↓
 *   parameter/query validation
 *       ↓
 *   authentication
 *       ↓
 *   authorization / OpenIAM
 *       ↓
 *   ApplicationContext
 *       ↓
 *   regime inspection
 *       ↓
 *   lineage service
 *       ↓
 *   OpenRisk disclosure gate
 *       ↓
 *   OpenData lineage read
 *       ↓
 *   attributable access record
 *       ↓
 *   HTTP 200
 *
 * This route MUST NOT:
 *
 *   - mutate historical lineage;
 *   - infer undocumented parentage;
 *   - treat similarity as lineage;
 *   - treat correlation as causation;
 *   - treat sequence as derivation;
 *   - hide preserved branches;
 *   - erase superseded or rejected structures;
 *   - collapse multiple parents into one;
 *   - manufacture missing nodes or edges;
 *   - reveal denied nodes as though they were missing;
 *   - call a model to reconstruct ancestry;
 *   - query persistence directly.
 *
 * Core invariants:
 *
 *   correlation       != lineage
 *   similarity        != lineage
 *   sequence          != derivation
 *   parent            != cause
 *   superseded        != deleted
 *   rejected          != erased
 *   branch            != contradiction
 *   missing lineage   != absent history
 *   incomplete graph  != complete ancestry
 */

import {
  z,
} from "zod";

import {
  createApplicationContext,
  type ApplicationContext,
  type PartialRegimeContext,
} from "../../app/context";

import {
  createApplicationError,
} from "../../app/errors";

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
  ok,
} from "../response";

import {
  defineRoute,
  type RouteDefinition,
  type RouteRequest,
} from "../router";


/**
 * Convert common query-string booleans into actual booleans.
 */
const queryBoolean = (
  value:
    unknown,
): unknown => {
  if (
    value === undefined
  ) {
    return undefined;
  }

  if (
    value === true
    || value === "true"
  ) {
    return true;
  }

  if (
    value === false
    || value === "false"
  ) {
    return false;
  }

  return value;
};


/**
 * Route-parameter schema.
 */
export const lineageParamsSchema =
  z
    .object({
      id:
        z
          .string()
          .trim()
          .min(1)
          .max(256),
    })
    .strict();


/**
 * Lineage-view query schema.
 */
export const lineageQuerySchema =
  z
    .object({
      direction:
        z
          .enum([
            "ancestors",
            "descendants",
            "both",
          ])
          .default(
            "both",
          ),

      depth:
        z
          .coerce
          .number()
          .int()
          .min(0)
          .max(64)
          .default(8),

      include_root:
        z
          .preprocess(
            queryBoolean,
            z
              .boolean()
              .default(true),
          ),

      include_operations:
        z
          .preprocess(
            queryBoolean,
            z
              .boolean()
              .default(true),
          ),

      include_supersession:
        z
          .preprocess(
            queryBoolean,
            z
              .boolean()
              .default(true),
          ),

      include_branches:
        z
          .preprocess(
            queryBoolean,
            z
              .boolean()
              .default(true),
          ),

      include_rejected:
        z
          .preprocess(
            queryBoolean,
            z
              .boolean()
              .default(true),
          ),

      include_evidence:
        z
          .preprocess(
            queryBoolean,
            z
              .boolean()
              .default(false),
          ),

      objective_id:
        z
          .string()
          .trim()
          .min(1)
          .max(128)
          .default(
            "lineage.read",
          ),

      objective:
        z
          .string()
          .trim()
          .min(1)
          .max(2_048)
          .default(
            "Retrieve structural lineage within the declared authority and evidence boundary.",
          ),

      regime_id:
        z
          .string()
          .trim()
          .min(1)
          .max(128)
          .optional(),

      rtt:
        z
          .preprocess(
            queryBoolean,
            z
              .boolean()
              .optional(),
          ),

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
    })
    .strict();


export type LineageParams =
  z.infer<
    typeof lineageParamsSchema
  >;


export type LineageQuery =
  z.infer<
    typeof lineageQuerySchema
  >;


/**
 * Direction used while traversing the lineage graph.
 */
export type LineageDirection =
  | "ancestors"
  | "descendants"
  | "both";


/**
 * Lifecycle state of a lineage node.
 */
export type LineageNodeStatus =
  | "active"
  | "historical"
  | "superseded"
  | "rejected"
  | "preserved"
  | "unresolved"
  | "expired";


/**
 * Structural type represented by a lineage node.
 */
export type LineageNodeType =
  | "observation"
  | "relation"
  | "state"
  | "decision"
  | "operation"
  | "branch"
  | "alignment"
  | "differentiation"
  | "resolution"
  | "lineage";


/**
 * Meaning of one directed lineage edge.
 *
 * Each edge has explicit semantics. A generic relationship cannot be
 * silently represented as derivation.
 */
export type LineageEdgeType =
  | "derived-from"
  | "generated-by"
  | "observed-from"
  | "relates"
  | "evaluates"
  | "resolves"
  | "stabilizes"
  | "supersedes"
  | "superseded-by"
  | "branches-from"
  | "preserves"
  | "rejects"
  | "annotates"
  | "references";


/**
 * Requested lineage projection.
 */
export interface LineageProjection {
  readonly direction:
    LineageDirection;

  readonly depth:
    number;

  readonly includeRoot:
    boolean;

  readonly includeOperations:
    boolean;

  readonly includeSupersession:
    boolean;

  readonly includeBranches:
    boolean;

  readonly includeRejected:
    boolean;

  readonly includeEvidence:
    boolean;
}


/**
 * Command submitted to the lineage service.
 */
export interface GetLineageCommand {
  readonly context:
    ApplicationContext;

  readonly rootId:
    string;

  readonly projection:
    LineageProjection;
}


/**
 * One structural node in the returned lineage graph.
 */
export interface LineageNode {
  readonly id:
    string;

  readonly type:
    LineageNodeType;

  readonly status:
    LineageNodeStatus;

  readonly epistemicStatus:
    | "observed"
    | "declared"
    | "inferred"
    | "generated"
    | "unknown";

  readonly recordedAt:
    string;

  readonly effectiveAt?:
    string;

  readonly branchId?:
    string;

  /**
   * Evidence references are included only when requested.
   */
  readonly evidenceIds?:
    readonly string[];
}


/**
 * One explicit directed edge in the lineage graph.
 */
export interface LineageEdge {
  readonly id:
    string;

  readonly type:
    LineageEdgeType;

  readonly from:
    string;

  readonly to:
    string;

  readonly recordedAt:
    string;

  /**
   * Operation that created this edge, when recorded.
   */
  readonly operationId?:
    string;

  /**
   * Evidence supporting the edge itself, when requested.
   */
  readonly evidenceIds?:
    readonly string[];
}


/**
 * Lineage graph returned by the service.
 *
 * `complete=false` is a valid result. It means the returned graph does
 * not claim to exhaust every permitted ancestor or descendant.
 */
export interface LineageGraph {
  readonly rootId:
    string;

  readonly direction:
    LineageDirection;

  readonly requestedDepth:
    number;

  readonly reachedDepth:
    number;

  readonly complete:
    boolean;

  readonly nodes:
    readonly LineageNode[];

  readonly edges:
    readonly LineageEdge[];

  readonly missingIds:
    readonly string[];

  readonly deniedIds:
    readonly string[];

  readonly unavailableDomains:
    readonly string[];

  readonly truncatedAtIds:
    readonly string[];

  readonly retrievedAt:
    string;
}


/**
 * Successful lineage-service result.
 */
export interface LineageFoundResult {
  readonly found:
    true;

  readonly lineage:
    LineageGraph;

  readonly access: {
    readonly recordId:
      string;

    readonly accessedAt:
      string;
  };
}


/**
 * Missing and denied remain separate service outcomes.
 */
export type LineageUnavailableResult =
  | {
      readonly found:
        false;

      readonly reason:
        "missing";

      readonly access: {
        readonly recordId:
          string;

        readonly accessedAt:
          string;
      };
    }
  | {
      readonly found:
        false;

      readonly reason:
        "denied";

      readonly access: {
        readonly recordId:
          string;

        readonly accessedAt:
          string;
      };
    };


export type GetLineageResult =
  | LineageFoundResult
  | LineageUnavailableResult;


/**
 * Lineage retrieval boundary.
 *
 * The service owns:
 *
 *   - lineage-repository selection;
 *   - root existence checks;
 *   - graph traversal;
 *   - cycle protection;
 *   - authority filtering;
 *   - disclosure controls;
 *   - incomplete-domain reporting;
 *   - attributable access recording.
 */
export interface LineageService {
  get(
    command:
      GetLineageCommand,
  ): Promise<GetLineageResult>;
}


/**
 * Route dependencies.
 */
export interface LineageRouteDependencies {
  readonly validator:
    RequestValidator;

  readonly authenticator:
    Authenticator;

  readonly authorizer:
    Authorizer;

  readonly regime:
    RegimeMiddleware;

  readonly lineage:
    LineageService;

  readonly authorization?:
    AuthorizationRequirement;
}


/**
 * Default authority required for GET /v1/lineage/:id.
 */
export const DEFAULT_LINEAGE_AUTHORIZATION:
  AuthorizationRequirement =
  Object.freeze({
    id:
      "lineage.read",

    authenticated:
      true,

    scopes:
      Object.freeze([
        "lineage:read",
      ]),

    scopeMode:
      "all",
  });


/**
 * Build GET /v1/lineage/:id.
 */
export function createLineageRoute(
  dependencies:
    LineageRouteDependencies,
): RouteDefinition {
  validateDependencies(
    dependencies,
  );

  const authorization =
    dependencies.authorization
    ?? DEFAULT_LINEAGE_AUTHORIZATION;

  return defineRoute({
    id:
      "lineage.read",

    method:
      "GET",

    path:
      "/v1/lineage/:id",

    content:
      "none",

    handler:
      async (
        request:
          RouteRequest,
      ): Promise<Response> => {
        return handleLineage(
          request,
          dependencies,
          authorization,
        );
      },
  });
}


/**
 * Execute the lineage route.
 */
async function handleLineage(
  request:
    RouteRequest,

  dependencies:
    LineageRouteDependencies,

  authorizationRequirement:
    AuthorizationRequirement,
): Promise<Response> {

  // ---------------------------------------------------------
  // 1. Validate route parameters and graph projection
  // ---------------------------------------------------------

  const validated =
    await dependencies.validator.validate(
      request,
      {
        params:
          lineageParamsSchema,

        query:
          lineageQuerySchema,
      },
    ) as ValidatedRequest<
      undefined,
      LineageParams,
      LineageQuery
    >;

  const params =
    validated.params;

  const query =
    validated.query;


  // ---------------------------------------------------------
  // 2. Establish attributable identity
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
  // 4. Create immutable read context
  // ---------------------------------------------------------

  const context =
    createLineageContext(
      request,
      params,
      query,
      authentication,
      authorization,
    );


  // ---------------------------------------------------------
  // 5. Inspect the declared viewing regime
  //
  // The viewing regime does not alter historical lineage.
  // ---------------------------------------------------------

  const regime =
    dependencies.regime.inspect(
      context,
    );


  // ---------------------------------------------------------
  // 6. Retrieve the bounded lineage graph
  // ---------------------------------------------------------

  const result =
    await dependencies.lineage.get(
      createGetLineageCommand(
        params,
        query,
        regime,
      ),
    );


  // ---------------------------------------------------------
  // 7. Validate access metadata and absence outcome
  // ---------------------------------------------------------

  validateAccess(
    result.access,
  );

  if (
    !result.found
  ) {
    if (
      result.reason
      === "denied"
    ) {
      throw createApplicationError(
        "AUTHORITY_DENIED",
        "The requested lineage is not available to the authenticated identity.",
        {
          category:
            "authorization",

          status:
            403,

          retryable:
            false,

          expose:
            true,

          details: {
            requirement:
              authorizationRequirement.id,
          },
        },
      );
    }

    throw createApplicationError(
      "NOT_FOUND",
      "The requested lineage root was not found.",
      {
        category:
          "request",

        status:
          404,

        retryable:
          false,

        expose:
          true,
      },
    );
  }


  // ---------------------------------------------------------
  // 8. Validate lineage representation
  // ---------------------------------------------------------

  validateLineageGraph(
    result.lineage,
    params.id,
    query,
  );


  // ---------------------------------------------------------
  // 9. Return the immutable bounded lineage view
  // ---------------------------------------------------------

  return ok(
    {
      lineage:
        result.lineage,

      access:
        result.access,

      viewing_regime:
        regime.regime,
    },

    request.correlationId,
  );
}


/**
 * Create the ApplicationContext carried into the lineage service.
 */
function createLineageContext(
  request:
    RouteRequest,

  params:
    LineageParams,

  query:
    LineageQuery,

  authentication:
    AuthenticationResult,

  authorization:
    AuthorizationResult,
): ApplicationContext {
  return createApplicationContext({
    correlationId:
      request.correlationId,

    origin:
      "http",

    observer:
      authentication.observer,

    objective: {
      id:
        query.objective_id,

      description:
        query.objective,

      scope:
        Object.freeze([
          params.id,
        ]),
    },

    regime:
      normalizeRegime(
        query,
      ),

    evidence: {
      included:
        Object.freeze([
          params.id,
        ]),

      excluded:
        Object.freeze([]),

      permittedDomains:
        Object.freeze([
          "lineage",
          "structural-memory",
        ]),

      closed:
        true,
    },

    authority:
      authorization.claim,

    consequence: {
      declared:
        "C0",

      reversible:
        true,

      surfaces:
        Object.freeze([
          "lineage-read",
          "structural-memory-read",
        ]),

      reviewDeclared:
        false,
    },

    epistemicStatus:
      "declared",

    labels:
      Object.freeze([
        "lineage-read",
      ]),
  });
}


/**
 * Normalize query regime fields for ApplicationContext.
 */
function normalizeRegime(
  query:
    LineageQuery,
): PartialRegimeContext {
  return {
    ...(query.regime_id
      !== undefined
      ? {
          id:
            query.regime_id,
        }
      : {}),

    ...(query.rtt
      !== undefined
      ? {
          rtt:
            query.rtt,
        }
      : {}),

    ...(query.coherence
      !== undefined
      ? {
          coherence:
            query.coherence,
        }
      : {}),

    ...(query.drift
      !== undefined
      ? {
          drift:
            query.drift,
        }
      : {}),

    ...(query.paradox
      !== undefined
      ? {
          paradox:
            query.paradox,
        }
      : {}),
  };
}


/**
 * Construct the command accepted by the lineage service.
 */
function createGetLineageCommand(
  params:
    LineageParams,

  query:
    LineageQuery,

  regime:
    RegimeResult,
): GetLineageCommand {
  return deepFreeze({
    context:
      regime.context,

    rootId:
      params.id,

    projection: {
      direction:
        query.direction,

      depth:
        query.depth,

      includeRoot:
        query.include_root,

      includeOperations:
        query.include_operations,

      includeSupersession:
        query.include_supersession,

      includeBranches:
        query.include_branches,

      includeRejected:
        query.include_rejected,

      includeEvidence:
        query.include_evidence,
    },
  });
}


/**
 * Validate the returned lineage graph.
 *
 * Broken output is a runtime composition failure, not an incomplete or
 * partially denied graph.
 */
function validateLineageGraph(
  graph:
    LineageGraph,

  requestedRootId:
    string,

  query:
    LineageQuery,
): void {
  validateRequiredString(
    graph.rootId,
    "lineage.rootId",
  );

  if (
    graph.rootId
    !== requestedRootId
  ) {
    throw new LineageRouteConfigurationError(
      "LINEAGE_ROOT_MISMATCH",
      "Lineage service returned a graph for another root.",
    );
  }

  if (
    graph.direction
    !== query.direction
  ) {
    throw new LineageRouteConfigurationError(
      "LINEAGE_DIRECTION_MISMATCH",
      "Lineage service returned another traversal direction.",
    );
  }

  if (
    graph.requestedDepth
    !== query.depth
  ) {
    throw new LineageRouteConfigurationError(
      "LINEAGE_DEPTH_MISMATCH",
      "Lineage service returned another requested depth.",
    );
  }

  if (
    !Number.isInteger(
      graph.reachedDepth,
    )
    || graph.reachedDepth < 0
    || graph.reachedDepth
      > graph.requestedDepth
  ) {
    throw new LineageRouteConfigurationError(
      "INVALID_LINEAGE_DEPTH",
      "Lineage service returned an invalid reached depth.",
    );
  }

  validateTimestamp(
    graph.retrievedAt,
    "lineage.retrievedAt",
  );

  assertUniqueStrings(
    graph.nodes.map(
      node =>
        node.id,
    ),
    "lineage node identifiers",
  );

  assertUniqueStrings(
    graph.edges.map(
      edge =>
        edge.id,
    ),
    "lineage edge identifiers",
  );

  assertUniqueStrings(
    graph.missingIds,
    "missing lineage identifiers",
  );

  assertUniqueStrings(
    graph.deniedIds,
    "denied lineage identifiers",
  );

  assertUniqueStrings(
    graph.unavailableDomains,
    "unavailable lineage domains",
  );

  assertUniqueStrings(
    graph.truncatedAtIds,
    "truncated lineage identifiers",
  );

  const nodeIds =
    new Set(
      graph.nodes.map(
        node =>
          node.id,
      ),
    );

  const returnedIds =
    graph.nodes.map(
      node =>
        node.id,
    );

  assertDisjointCollections(
    [
      {
        name:
          "returned",

        values:
          returnedIds,
      },
      {
        name:
          "missing",

        values:
          graph.missingIds,
      },
      {
        name:
          "denied",

        values:
          graph.deniedIds,
      },
    ],
  );

  if (
    query.include_root
    && !nodeIds.has(
      graph.rootId,
    )
  ) {
    throw new LineageRouteConfigurationError(
      "LINEAGE_ROOT_NOT_RETURNED",
      "Lineage service omitted the requested root.",
    );
  }

  if (
    !query.include_root
    && nodeIds.has(
      graph.rootId,
    )
  ) {
    throw unrequestedProjection(
      "root node",
    );
  }

  for (
    const node
    of graph.nodes
  ) {
    validateLineageNode(
      node,
      query,
    );
  }

  for (
    const edge
    of graph.edges
  ) {
    validateLineageEdge(
      edge,
      nodeIds,
      graph,
      query,
    );
  }

  if (
    graph.complete
    && (
      graph.truncatedAtIds.length > 0
      || graph.unavailableDomains.length > 0
    )
  ) {
    throw new LineageRouteConfigurationError(
      "COMPLETE_LINEAGE_WITH_GAPS",
      "A complete lineage graph cannot report truncation or unavailable domains.",
    );
  }

  if (
    !graph.complete
    && graph.truncatedAtIds.length === 0
    && graph.unavailableDomains.length === 0
    && graph.deniedIds.length === 0
  ) {
    throw new LineageRouteConfigurationError(
      "INCOMPLETE_LINEAGE_WITHOUT_BOUNDARY",
      "An incomplete lineage graph must identify a truncation, unavailable domain, or denied node.",
    );
  }
}


/**
 * Validate one lineage node.
 */
function validateLineageNode(
  node:
    LineageNode,

  query:
    LineageQuery,
): void {
  validateRequiredString(
    node.id,
    "node.id",
  );

  validateNodeType(
    node.type,
  );

  validateNodeStatus(
    node.status,
  );

  validateEpistemicStatus(
    node.epistemicStatus,
  );

  validateTimestamp(
    node.recordedAt,
    "node.recordedAt",
  );

  if (
    node.effectiveAt
    !== undefined
  ) {
    validateTimestamp(
      node.effectiveAt,
      "node.effectiveAt",
    );
  }

  if (
    node.branchId
    !== undefined
  ) {
    validateRequiredString(
      node.branchId,
      "node.branchId",
    );
  }

  if (
    !query.include_operations
    && node.type === "operation"
  ) {
    throw unrequestedProjection(
      "operation node",
    );
  }

  if (
    !query.include_rejected
    && node.status === "rejected"
  ) {
    throw unrequestedProjection(
      "rejected node",
    );
  }

  if (
    !query.include_branches
    && (
      node.type === "branch"
      || node.branchId !== undefined
    )
  ) {
    throw unrequestedProjection(
      "branch node",
    );
  }

  if (
    !query.include_evidence
    && node.evidenceIds !== undefined
    && node.evidenceIds.length > 0
  ) {
    throw unrequestedProjection(
      "node evidence",
    );
  }

  if (
    node.evidenceIds !== undefined
  ) {
    assertUniqueStrings(
      node.evidenceIds,
      "node evidence identifiers",
    );
  }
}


/**
 * Validate one lineage edge.
 *
 * Endpoints may be absent from `nodes` only when the graph explicitly
 * classifies them as missing, denied, or truncated.
 */
function validateLineageEdge(
  edge:
    LineageEdge,

  returnedNodeIds:
    ReadonlySet<string>,

  graph:
    LineageGraph,

  query:
    LineageQuery,
): void {
  validateRequiredString(
    edge.id,
    "edge.id",
  );

  validateRequiredString(
    edge.from,
    "edge.from",
  );

  validateRequiredString(
    edge.to,
    "edge.to",
  );

  if (
    edge.from === edge.to
  ) {
    throw new LineageRouteConfigurationError(
      "SELF_REFERENTIAL_LINEAGE_EDGE",
      "Lineage service returned a self-referential edge.",
    );
  }

  validateEdgeType(
    edge.type,
  );

  validateTimestamp(
    edge.recordedAt,
    "edge.recordedAt",
  );

  if (
    edge.operationId
    !== undefined
  ) {
    validateRequiredString(
      edge.operationId,
      "edge.operationId",
    );

    if (
      !query.include_operations
    ) {
      throw unrequestedProjection(
        "edge operation",
      );
    }
  }

  if (
    !query.include_supersession
    && (
      edge.type === "supersedes"
      || edge.type === "superseded-by"
    )
  ) {
    throw unrequestedProjection(
      "supersession edge",
    );
  }

  if (
    !query.include_branches
    && (
      edge.type === "branches-from"
      || edge.type === "preserves"
    )
  ) {
    throw unrequestedProjection(
      "branch edge",
    );
  }

  if (
    !query.include_rejected
    && edge.type === "rejects"
  ) {
    throw unrequestedProjection(
      "rejection edge",
    );
  }

  if (
    !query.include_evidence
    && edge.evidenceIds !== undefined
    && edge.evidenceIds.length > 0
  ) {
    throw unrequestedProjection(
      "edge evidence",
    );
  }

  if (
    edge.evidenceIds !== undefined
  ) {
    assertUniqueStrings(
      edge.evidenceIds,
      "edge evidence identifiers",
    );
  }

  validateEdgeEndpoint(
    edge.from,
    returnedNodeIds,
    graph,
    "from",
  );

  validateEdgeEndpoint(
    edge.to,
    returnedNodeIds,
    graph,
    "to",
  );
}


/**
 * Validate a lineage edge endpoint against returned or explicitly
 * unavailable graph identifiers.
 */
function validateEdgeEndpoint(
  identifier:
    string,

  returnedNodeIds:
    ReadonlySet<string>,

  graph:
    LineageGraph,

  field:
    string,
): void {
  if (
    returnedNodeIds.has(
      identifier,
    )
  ) {
    return;
  }

  const explicitlyUnavailable =
    graph.missingIds.includes(
      identifier,
    )
    || graph.deniedIds.includes(
      identifier,
    )
    || graph.truncatedAtIds.includes(
      identifier,
    );

  if (
    !explicitlyUnavailable
  ) {
    throw new LineageRouteConfigurationError(
      "UNKNOWN_LINEAGE_EDGE_ENDPOINT",
      `Lineage edge ${field} endpoint ${identifier} is absent from the returned graph and its declared boundaries.`,
    );
  }
}


/**
 * Validate access metadata.
 */
function validateAccess(
  access:
    GetLineageResult["access"],
): void {
  validateRequiredString(
    access.recordId,
    "access.recordId",
  );

  validateTimestamp(
    access.accessedAt,
    "access.accessedAt",
  );
}


/**
 * Validate route dependency assembly.
 */
function validateDependencies(
  dependencies:
    LineageRouteDependencies,
): void {
  if (
    typeof dependencies.validator
      ?.validate
    !== "function"
  ) {
    throw new LineageRouteConfigurationError(
      "VALIDATOR_UNAVAILABLE",
      "Lineage route requires request validation.",
    );
  }

  if (
    typeof dependencies.authenticator
      ?.authenticate
    !== "function"
  ) {
    throw new LineageRouteConfigurationError(
      "AUTHENTICATOR_UNAVAILABLE",
      "Lineage route requires authentication.",
    );
  }

  if (
    typeof dependencies.authorizer
      ?.authorize
    !== "function"
  ) {
    throw new LineageRouteConfigurationError(
      "AUTHORIZER_UNAVAILABLE",
      "Lineage route requires authorization.",
    );
  }

  if (
    typeof dependencies.regime
      ?.inspect
    !== "function"
  ) {
    throw new LineageRouteConfigurationError(
      "REGIME_MIDDLEWARE_UNAVAILABLE",
      "Lineage route requires regime middleware.",
    );
  }

  if (
    typeof dependencies.lineage
      ?.get
    !== "function"
  ) {
    throw new LineageRouteConfigurationError(
      "LINEAGE_SERVICE_UNAVAILABLE",
      "Lineage route requires a lineage service.",
    );
  }
}


/**
 * Validate a lineage node type.
 */
function validateNodeType(
  value:
    LineageNodeType,
): void {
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
      return;

    default:
      throw new LineageRouteConfigurationError(
        "INVALID_LINEAGE_NODE_TYPE",
        "Lineage service returned an unsupported node type.",
      );
  }
}


/**
 * Validate a lineage lifecycle status.
 */
function validateNodeStatus(
  value:
    LineageNodeStatus,
): void {
  switch (value) {
    case "active":
    case "historical":
    case "superseded":
    case "rejected":
    case "preserved":
    case "unresolved":
    case "expired":
      return;

    default:
      throw new LineageRouteConfigurationError(
        "INVALID_LINEAGE_NODE_STATUS",
        "Lineage service returned an unsupported node status.",
      );
  }
}


/**
 * Validate the original epistemic state retained by a lineage node.
 */
function validateEpistemicStatus(
  value:
    LineageNode[
      "epistemicStatus"
    ],
): void {
  switch (value) {
    case "observed":
    case "declared":
    case "inferred":
    case "generated":
    case "unknown":
      return;

    default:
      throw new LineageRouteConfigurationError(
        "INVALID_LINEAGE_EPISTEMIC_STATUS",
        "Lineage service returned an unsupported epistemic status.",
      );
  }
}


/**
 * Validate explicit lineage-edge semantics.
 */
function validateEdgeType(
  value:
    LineageEdgeType,
): void {
  switch (value) {
    case "derived-from":
    case "generated-by":
    case "observed-from":
    case "relates":
    case "evaluates":
    case "resolves":
    case "stabilizes":
    case "supersedes":
    case "superseded-by":
    case "branches-from":
    case "preserves":
    case "rejects":
    case "annotates":
    case "references":
      return;

    default:
      throw new LineageRouteConfigurationError(
        "INVALID_LINEAGE_EDGE_TYPE",
        "Lineage service returned an unsupported edge type.",
      );
  }
}


/**
 * Create an invalid-projection configuration error.
 */
function unrequestedProjection(
  projection:
    string,
): LineageRouteConfigurationError {
  return new LineageRouteConfigurationError(
    "UNREQUESTED_LINEAGE_PROJECTION",
    `Lineage service returned ${projection} excluded by the request projection.`,
  );
}


function validateRequiredString(
  value:
    string,

  field:
    string,
): void {
  if (
    value.trim().length === 0
  ) {
    throw new LineageRouteConfigurationError(
      "INVALID_LINEAGE_RESULT",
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
      Date.parse(
        value,
      ),
    )
  ) {
    throw new LineageRouteConfigurationError(
      "INVALID_LINEAGE_RESULT",
      `${field} is not a valid timestamp.`,
    );
  }
}


/**
 * Ensure a collection contains no duplicate identifiers.
 */
function assertUniqueStrings(
  values:
    readonly string[],

  label:
    string,
): void {
  if (
    new Set(
      values,
    ).size !== values.length
  ) {
    throw new LineageRouteConfigurationError(
      "DUPLICATE_LINEAGE_VALUE",
      `Lineage service returned duplicate ${label}.`,
    );
  }
}


/**
 * Ensure returned, missing, and denied identifiers do not overlap.
 */
function assertDisjointCollections(
  collections:
    readonly {
      readonly name:
        string;

      readonly values:
        readonly string[];
    }[],
): void {
  const ownership =
    new Map<
      string,
      string
    >();

  for (
    const collection
    of collections
  ) {
    for (
      const value
      of collection.values
    ) {
      const existing =
        ownership.get(
          value,
        );

      if (
        existing !== undefined
      ) {
        throw new LineageRouteConfigurationError(
          "OVERLAPPING_LINEAGE_CATEGORIES",
          `Identifier ${value} appears in both ${existing} and ${collection.name}.`,
        );
      }

      ownership.set(
        value,
        collection.name,
      );
    }
  }
}


/**
 * Route assembly or lineage-service output failure.
 *
 * This is not:
 *
 *   - invalid caller input;
 *   - failed authentication;
 *   - authority denial;
 *   - OpenRisk gating;
 *   - a missing lineage root;
 *   - a denied node;
 *   - an incomplete graph;
 *   - a truncated graph;
 *   - a superseded node;
 *   - a rejected branch;
 *   - an unavailable evidence domain.
 */
export class LineageRouteConfigurationError
  extends Error {

  readonly code:
    string;

  constructor(
    code:
      string,

    message:
      string,
  ) {
    super(
      message,
    );

    this.name =
      "LineageRouteConfigurationError";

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
