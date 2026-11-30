/**
 * NIMMS / SAI
 * State route.
 *
 * GET /v1/state/:id
 *
 * Retrieves one attributable structural state by identifier.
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
 *   state service
 *       ↓
 *   OpenRisk disclosure gate
 *       ↓
 *   state repository read
 *       ↓
 *   attributable access record
 *       ↓
 *   HTTP 200
 *
 * This route MUST NOT:
 *
 *   - mutate the requested state;
 *   - treat a retrieved state as universally true;
 *   - treat a retrieved state as current merely because it exists;
 *   - hide supersession, expiration, conflicts, or unknowns;
 *   - infer a missing state;
 *   - reveal a denied state as though it were merely missing;
 *   - rewrite lineage;
 *   - broaden a closed evidence boundary;
 *   - stabilize retrieved material;
 *   - invoke a model to reconstruct missing content;
 *   - query persistence directly.
 *
 * Core invariants:
 *
 *   found        != current
 *   current      != universally true
 *   stable       != permanent
 *   superseded   != deleted
 *   expired      != nonexistent
 *   missing      != denied
 *   retrieval    != reinterpretation
 */

import {
  z,
} from "zod";

import {
  createApplicationContext,
  type ApplicationContext,
  type PartialRegimeContext,
  type RegimeContext,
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
export const stateParamsSchema =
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
 * State-view query schema.
 */
export const stateQuerySchema =
  z
    .object({
      include_members:
        z
          .preprocess(
            queryBoolean,
            z
              .boolean()
              .default(true),
          ),

      include_lineage:
        z
          .preprocess(
            queryBoolean,
            z
              .boolean()
              .default(true),
          ),

      include_acceptance:
        z
          .preprocess(
            queryBoolean,
            z
              .boolean()
              .default(true),
          ),

      include_conflicts:
        z
          .preprocess(
            queryBoolean,
            z
              .boolean()
              .default(true),
          ),

      include_unknowns:
        z
          .preprocess(
            queryBoolean,
            z
              .boolean()
              .default(true),
          ),

      include_alternatives:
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

      objective_id:
        z
          .string()
          .trim()
          .min(1)
          .max(128)
          .default(
            "state.read",
          ),

      objective:
        z
          .string()
          .trim()
          .min(1)
          .max(2_048)
          .default(
            "Retrieve one structural state within the declared authority and evidence boundary.",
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


export type StateParams =
  z.infer<
    typeof stateParamsSchema
  >;


export type StateQuery =
  z.infer<
    typeof stateQuerySchema
  >;


/**
 * State lifecycle.
 *
 * `conditionally-stable` preserves bounded unknowns or conflicts.
 *
 * `historical`, `superseded`, and `expired` remain retrievable states,
 * not missing states.
 */
export type StateStatus =
  | "stable"
  | "conditionally-stable"
  | "historical"
  | "superseded"
  | "expired";


/**
 * Structural members of a state.
 */
export interface StateMembers {
  readonly observationIds:
    readonly string[];

  readonly relationIds:
    readonly string[];

  readonly decisionIds:
    readonly string[];

  readonly recordIds:
    readonly string[];
}


/**
 * Acceptance result retained by the state.
 */
export interface StateAcceptanceResult {
  readonly criterionId:
    string;

  readonly status:
    | "satisfied"
    | "waived";

  readonly evidence:
    readonly string[];
}


/**
 * State lineage.
 */
export interface StateLineage {
  readonly recordId:
    string;

  readonly parentStateId?:
    string;

  readonly parentIds:
    readonly string[];

  readonly supersedes:
    readonly string[];

  readonly supersededBy:
    readonly string[];

  readonly preservedBranches:
    readonly string[];
}


/**
 * Canonical route-facing state representation.
 *
 * The full StateRecord will eventually live under:
 *
 *   src/sai/records/state.ts
 */
export interface StructuralState {
  readonly id:
    string;

  readonly status:
    StateStatus;

  readonly candidateId:
    string;

  readonly branchId?:
    string;

  readonly objectiveId:
    string;

  readonly epistemicStatus:
    | "declared"
    | "inferred"
    | "unknown";

  readonly regime:
    RegimeContext;

  readonly members?:
    StateMembers;

  readonly acceptance?: {
    readonly basis:
      | "evidence"
      | "resolution"
      | "review"
      | "policy"
      | "bounded-consensus";

    readonly criteria:
      readonly StateAcceptanceResult[];

    readonly reviewId?:
      string;
  };

  readonly conflicts?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly alternativeIds?:
    readonly string[];

  readonly effectiveAt:
    string;

  readonly expiresAt?:
    string;

  readonly stabilizedAt:
    string;

  readonly lineage?:
    StateLineage;
}


/**
 * Requested state projection.
 */
export interface StateProjection {
  readonly includeMembers:
    boolean;

  readonly includeLineage:
    boolean;

  readonly includeAcceptance:
    boolean;

  readonly includeConflicts:
    boolean;

  readonly includeUnknowns:
    boolean;

  readonly includeAlternatives:
    boolean;

  readonly includeSupersession:
    boolean;
}


/**
 * Command submitted to the state service.
 */
export interface GetStateCommand {
  readonly context:
    ApplicationContext;

  readonly stateId:
    string;

  readonly projection:
    StateProjection;
}


/**
 * Successful state-service result.
 */
export interface StateFoundResult {
  readonly found:
    true;

  readonly state:
    StructuralState;

  readonly access: {
    readonly recordId:
      string;

    readonly accessedAt:
      string;
  };
}


/**
 * State absence result.
 *
 * Missing and denied remain separate. The HTTP boundary may expose the
 * same general message when disclosure policy requires it, but the
 * service and audit layers retain the distinction.
 */
export type StateUnavailableResult =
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


export type GetStateResult =
  | StateFoundResult
  | StateUnavailableResult;


/**
 * State retrieval boundary.
 *
 * The service owns:
 *
 *   - repository selection;
 *   - state existence checks;
 *   - record-level authority;
 *   - disclosure controls;
 *   - projection;
 *   - attributable access recording.
 */
export interface StateService {
  get(
    command:
      GetStateCommand,
  ): Promise<GetStateResult>;
}


/**
 * Route dependencies.
 */
export interface StateRouteDependencies {
  readonly validator:
    RequestValidator;

  readonly authenticator:
    Authenticator;

  readonly authorizer:
    Authorizer;

  readonly regime:
    RegimeMiddleware;

  readonly states:
    StateService;

  readonly authorization?:
    AuthorizationRequirement;
}


/**
 * Default authority required for GET /v1/state/:id.
 */
export const DEFAULT_STATE_AUTHORIZATION:
  AuthorizationRequirement =
  Object.freeze({
    id:
      "state.read",

    authenticated:
      true,

    scopes:
      Object.freeze([
        "state:read",
      ]),

    scopeMode:
      "all",
  });


/**
 * Build GET /v1/state/:id.
 */
export function createStateRoute(
  dependencies:
    StateRouteDependencies,
): RouteDefinition {
  validateDependencies(
    dependencies,
  );

  const authorization =
    dependencies.authorization
    ?? DEFAULT_STATE_AUTHORIZATION;

  return defineRoute({
    id:
      "state.read",

    method:
      "GET",

    path:
      "/v1/state/:id",

    content:
      "none",

    handler:
      async (
        request:
          RouteRequest,
      ): Promise<Response> => {
        return handleState(
          request,
          dependencies,
          authorization,
        );
      },
  });
}


/**
 * Execute the single-state route.
 */
async function handleState(
  request:
    RouteRequest,

  dependencies:
    StateRouteDependencies,

  authorizationRequirement:
    AuthorizationRequirement,
): Promise<Response> {

  // ---------------------------------------------------------
  // 1. Validate route parameters and projection
  // ---------------------------------------------------------

  const validated =
    await dependencies.validator.validate(
      request,
      {
        params:
          stateParamsSchema,

        query:
          stateQuerySchema,
      },
    ) as ValidatedRequest<
      undefined,
      StateParams,
      StateQuery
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
    createStateContext(
      request,
      params,
      query,
      authentication,
      authorization,
    );


  // ---------------------------------------------------------
  // 5. Inspect the declared viewing regime
  //
  // The route does not change the regime stored on the state.
  // ---------------------------------------------------------

  const regime =
    dependencies.regime.inspect(
      context,
    );


  // ---------------------------------------------------------
  // 6. Retrieve the state
  // ---------------------------------------------------------

  const result =
    await dependencies.states.get(
      createGetStateCommand(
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
        "The requested state is not available to the authenticated identity.",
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
      "The requested structural state was not found.",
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
  // 8. Validate state representation
  // ---------------------------------------------------------

  validateState(
    result.state,
    params.id,
    query,
  );


  // ---------------------------------------------------------
  // 9. Return the immutable state view
  // ---------------------------------------------------------

  return ok(
    {
      state:
        result.state,

      access:
        result.access,

      viewing_regime:
        regime.regime,
    },

    request.correlationId,
  );
}


/**
 * Create the ApplicationContext carried into the state service.
 */
function createStateContext(
  request:
    RouteRequest,

  params:
    StateParams,

  query:
    StateQuery,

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
          "state-registry",
          "lineage",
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
          "state-registry-read",
          "lineage-read",
        ]),

      reviewDeclared:
        false,
    },

    epistemicStatus:
      "declared",

    labels:
      Object.freeze([
        "state-read",
      ]),
  });
}


/**
 * Normalize query regime fields for ApplicationContext.
 */
function normalizeRegime(
  query:
    StateQuery,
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
 * Construct the command accepted by the state service.
 */
function createGetStateCommand(
  params:
    StateParams,

  query:
    StateQuery,

  regime:
    RegimeResult,
): GetStateCommand {
  return deepFreeze({
    context:
      regime.context,

    stateId:
      params.id,

    projection: {
      includeMembers:
        query.include_members,

      includeLineage:
        query.include_lineage,

      includeAcceptance:
        query.include_acceptance,

      includeConflicts:
        query.include_conflicts,

      includeUnknowns:
        query.include_unknowns,

      includeAlternatives:
        query.include_alternatives,

      includeSupersession:
        query.include_supersession,
    },
  });
}


/**
 * Validate the returned structural state.
 */
function validateState(
  state:
    StructuralState,

  requestedId:
    string,

  query:
    StateQuery,
): void {
  validateRequiredString(
    state.id,
    "state.id",
  );

  if (
    state.id !== requestedId
  ) {
    throw new StateRouteConfigurationError(
      "STATE_IDENTIFIER_MISMATCH",
      "State service returned a state with another identifier.",
    );
  }

  validateStateStatus(
    state.status,
  );

  validateRequiredString(
    state.candidateId,
    "state.candidateId",
  );

  validateRequiredString(
    state.objectiveId,
    "state.objectiveId",
  );

  validateEpistemicStatus(
    state.epistemicStatus,
  );

  validateRegime(
    state.regime,
  );

  validateTimestamp(
    state.effectiveAt,
    "state.effectiveAt",
  );

  validateTimestamp(
    state.stabilizedAt,
    "state.stabilizedAt",
  );

  if (
    state.expiresAt !== undefined
  ) {
    validateTimestamp(
      state.expiresAt,
      "state.expiresAt",
    );

    if (
      Date.parse(
        state.expiresAt,
      )
      <= Date.parse(
        state.effectiveAt,
      )
    ) {
      throw new StateRouteConfigurationError(
        "INVALID_STATE_EXPIRATION",
        "State expiration must occur after its effective time.",
      );
    }
  }

  if (
    !query.include_members
    && state.members !== undefined
  ) {
    throw unrequestedProjection(
      "members",
    );
  }

  if (
    !query.include_lineage
    && state.lineage !== undefined
  ) {
    throw unrequestedProjection(
      "lineage",
    );
  }

  if (
    !query.include_acceptance
    && state.acceptance !== undefined
  ) {
    throw unrequestedProjection(
      "acceptance",
    );
  }

  if (
    !query.include_conflicts
    && state.conflicts !== undefined
    && state.conflicts.length > 0
  ) {
    throw unrequestedProjection(
      "conflicts",
    );
  }

  if (
    !query.include_unknowns
    && state.unknowns !== undefined
    && state.unknowns.length > 0
  ) {
    throw unrequestedProjection(
      "unknowns",
    );
  }

  if (
    !query.include_alternatives
    && state.alternativeIds !== undefined
    && state.alternativeIds.length > 0
  ) {
    throw unrequestedProjection(
      "alternatives",
    );
  }

  if (
    state.members !== undefined
  ) {
    validateMembers(
      state.members,
    );
  }

  if (
    state.acceptance !== undefined
  ) {
    validateAcceptance(
      state.acceptance,
    );
  }

  if (
    state.conflicts !== undefined
  ) {
    assertUniqueStrings(
      state.conflicts,
      "state conflict identifiers",
    );
  }

  if (
    state.unknowns !== undefined
  ) {
    assertUniqueStrings(
      state.unknowns,
      "state unknowns",
    );
  }

  if (
    state.alternativeIds !== undefined
  ) {
    assertUniqueStrings(
      state.alternativeIds,
      "state alternative identifiers",
    );
  }

  if (
    state.status === "stable"
    && (
      (
        state.conflicts
        ?.length
        ?? 0
      ) > 0
      || (
        state.unknowns
        ?.length
        ?? 0
      ) > 0
    )
  ) {
    throw new StateRouteConfigurationError(
      "UNBOUNDED_STABLE_STATE",
      "A fully stable state cannot retain conflicts or unknowns.",
    );
  }

  if (
    state.lineage !== undefined
  ) {
    validateLineage(
      state.lineage,
      query,
    );
  }
}


/**
 * Validate state members.
 */
function validateMembers(
  members:
    StateMembers,
): void {
  assertUniqueStrings(
    members.observationIds,
    "observation identifiers",
  );

  assertUniqueStrings(
    members.relationIds,
    "relation identifiers",
  );

  assertUniqueStrings(
    members.decisionIds,
    "decision identifiers",
  );

  assertUniqueStrings(
    members.recordIds,
    "record identifiers",
  );

  const count =
    members.observationIds.length
    + members.relationIds.length
    + members.decisionIds.length
    + members.recordIds.length;

  if (
    count === 0
  ) {
    throw new StateRouteConfigurationError(
      "EMPTY_STRUCTURAL_STATE",
      "State service returned a state with no structural members.",
    );
  }
}


/**
 * Validate state acceptance.
 */
function validateAcceptance(
  acceptance:
    NonNullable<
      StructuralState["acceptance"]
    >,
): void {
  switch (
    acceptance.basis
  ) {
    case "evidence":
    case "resolution":
    case "review":
    case "policy":
    case "bounded-consensus":
      break;

    default:
      throw new StateRouteConfigurationError(
        "INVALID_ACCEPTANCE_BASIS",
        "State service returned an unsupported acceptance basis.",
      );
  }

  if (
    acceptance.criteria.length === 0
  ) {
    throw new StateRouteConfigurationError(
      "EMPTY_ACCEPTANCE_CRITERIA",
      "State service returned no acceptance criteria.",
    );
  }

  assertUniqueStrings(
    acceptance.criteria.map(
      criterion =>
        criterion.criterionId,
    ),
    "acceptance criterion identifiers",
  );

  for (
    const criterion
    of acceptance.criteria
  ) {
    validateRequiredString(
      criterion.criterionId,
      "criterion.criterionId",
    );

    if (
      criterion.status !== "satisfied"
      && criterion.status !== "waived"
    ) {
      throw new StateRouteConfigurationError(
        "INVALID_ACCEPTANCE_STATUS",
        "State service returned an unsupported acceptance status.",
      );
    }

    assertUniqueStrings(
      criterion.evidence,
      "acceptance evidence identifiers",
    );
  }

  if (
    acceptance.reviewId !== undefined
  ) {
    validateRequiredString(
      acceptance.reviewId,
      "acceptance.reviewId",
    );
  }
}


/**
 * Validate state lineage and projection.
 */
function validateLineage(
  lineage:
    StateLineage,

  query:
    StateQuery,
): void {
  validateRequiredString(
    lineage.recordId,
    "lineage.recordId",
  );

  if (
    lineage.parentStateId !== undefined
  ) {
    validateRequiredString(
      lineage.parentStateId,
      "lineage.parentStateId",
    );
  }

  assertUniqueStrings(
    lineage.parentIds,
    "lineage parent identifiers",
  );

  assertUniqueStrings(
    lineage.supersedes,
    "lineage supersession identifiers",
  );

  assertUniqueStrings(
    lineage.supersededBy,
    "lineage superseded-by identifiers",
  );

  assertUniqueStrings(
    lineage.preservedBranches,
    "preserved branch identifiers",
  );

  if (
    !query.include_supersession
    && (
      lineage.supersedes.length > 0
      || lineage.supersededBy.length > 0
    )
  ) {
    throw unrequestedProjection(
      "supersession",
    );
  }

  if (
    lineage.parentStateId !== undefined
    && !lineage.parentIds.includes(
      lineage.parentStateId,
    )
  ) {
    throw new StateRouteConfigurationError(
      "STATE_PARENT_LINEAGE_MISMATCH",
      "The state parent is absent from its lineage parents.",
    );
  }
}


/**
 * Validate access metadata.
 */
function validateAccess(
  access:
    GetStateResult["access"],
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
 * Validate returned regime shape.
 */
function validateRegime(
  regime:
    RegimeContext,
): void {
  validateRequiredString(
    regime.id,
    "state.regime.id",
  );

  if (
    regime.coherence !== "declared"
    && regime.coherence !== "derived"
    && regime.coherence !== "unknown"
  ) {
    throw new StateRouteConfigurationError(
      "INVALID_STATE_REGIME",
      "State service returned an invalid coherence regime.",
    );
  }

  if (
    regime.drift !== "bounded"
    && regime.drift !== "unbounded"
    && regime.drift !== "unknown"
  ) {
    throw new StateRouteConfigurationError(
      "INVALID_STATE_REGIME",
      "State service returned an invalid drift regime.",
    );
  }

  if (
    regime.paradox !== "structural"
    && regime.paradox !== "operational"
    && regime.paradox !== "none"
    && regime.paradox !== "unknown"
  ) {
    throw new StateRouteConfigurationError(
      "INVALID_STATE_REGIME",
      "State service returned an invalid paradox regime.",
    );
  }
}


/**
 * Validate state lifecycle.
 */
function validateStateStatus(
  status:
    StateStatus,
): void {
  switch (status) {
    case "stable":
    case "conditionally-stable":
    case "historical":
    case "superseded":
    case "expired":
      return;

    default:
      throw new StateRouteConfigurationError(
        "INVALID_STATE_STATUS",
        "State service returned an unsupported state status.",
      );
  }
}


/**
 * Validate state epistemic status.
 */
function validateEpistemicStatus(
  status:
    StructuralState["epistemicStatus"],
): void {
  switch (status) {
    case "declared":
    case "inferred":
    case "unknown":
      return;

    default:
      throw new StateRouteConfigurationError(
        "INVALID_STATE_EPISTEMIC_STATUS",
        "State service returned an unsupported epistemic status.",
      );
  }
}


/**
 * Validate route dependency assembly.
 */
function validateDependencies(
  dependencies:
    StateRouteDependencies,
): void {
  if (
    typeof dependencies.validator?.validate
    !== "function"
  ) {
    throw new StateRouteConfigurationError(
      "VALIDATOR_UNAVAILABLE",
      "State route requires request validation.",
    );
  }

  if (
    typeof dependencies.authenticator?.authenticate
    !== "function"
  ) {
    throw new StateRouteConfigurationError(
      "AUTHENTICATOR_UNAVAILABLE",
      "State route requires authentication.",
    );
  }

  if (
    typeof dependencies.authorizer?.authorize
    !== "function"
  ) {
    throw new StateRouteConfigurationError(
      "AUTHORIZER_UNAVAILABLE",
      "State route requires authorization.",
    );
  }

  if (
    typeof dependencies.regime?.inspect
    !== "function"
  ) {
    throw new StateRouteConfigurationError(
      "REGIME_MIDDLEWARE_UNAVAILABLE",
      "State route requires regime middleware.",
    );
  }

  if (
    typeof dependencies.states?.get
    !== "function"
  ) {
    throw new StateRouteConfigurationError(
      "STATE_SERVICE_UNAVAILABLE",
      "State route requires a state service.",
    );
  }
}


/**
 * Create an invalid-projection configuration error.
 */
function unrequestedProjection(
  projection:
    string,
): StateRouteConfigurationError {
  return new StateRouteConfigurationError(
    "UNREQUESTED_STATE_PROJECTION",
    `State service returned ${projection} excluded by the request projection.`,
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
    throw new StateRouteConfigurationError(
      "INVALID_STATE_RESULT",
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
    throw new StateRouteConfigurationError(
      "INVALID_STATE_RESULT",
      `${field} is not a valid timestamp.`,
    );
  }
}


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
    throw new StateRouteConfigurationError(
      "DUPLICATE_STATE_VALUE",
      `State service returned duplicate ${label}.`,
    );
  }
}


/**
 * Route assembly or state-service output failure.
 *
 * This is not:
 *
 *   - invalid caller input;
 *   - failed authentication;
 *   - authority denial;
 *   - OpenRisk gating;
 *   - a missing state;
 *   - a superseded state;
 *   - an expired state;
 *   - a conditionally stable state;
 *   - a preserved conflict;
 *   - a preserved unknown.
 */
export class StateRouteConfigurationError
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
      "StateRouteConfigurationError";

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
