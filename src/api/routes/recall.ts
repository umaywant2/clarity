/**
 * NIMMS / SAI
 * RECALL route.
 *
 * GET /v1/recall
 *
 * RECALL retrieves attributable structural records, states, branches,
 * operations, and lineage references from the declared evidence
 * boundary.
 *
 * Execution path:
 *
 *   HTTP request
 *       ↓
 *   correlation
 *       ↓
 *   query validation
 *       ↓
 *   authentication
 *       ↓
 *   authorization / OpenIAM
 *       ↓
 *   ApplicationContext
 *       ↓
 *   regime inspection
 *       ↓
 *   recall service
 *       ↓
 *   OpenRisk gate
 *       ↓
 *   SAI RECALL
 *       ↓
 *   OpenData read + attributable access record
 *       ↓
 *   HTTP 200
 *
 * This route MUST NOT:
 *
 *   - mutate recalled records;
 *   - rewrite historical lineage;
 *   - infer missing records;
 *   - broaden a closed evidence scope;
 *   - treat absence as proof of nonexistence;
 *   - collapse superseded, rejected, or alternate branches;
 *   - silently omit conflicts or unknowns;
 *   - return records outside verified authority;
 *   - call a model to manufacture missing material;
 *   - stabilize retrieved material;
 *   - silently change objective or regime.
 *
 * Core invariants:
 *
 *   recalled             != current
 *   recalled             != true
 *   absent               != nonexistent
 *   superseded           != deleted
 *   historical           != active
 *   access               != authority
 *   retrieval order      != importance
 *   recall               != reinterpretation
 */

import {
  z,
} from "zod";

import {
  createApplicationContext,
  type ApplicationContext,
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
 * Structural record types available to RECALL.
 *
 * This vocabulary is intentionally explicit. Callers cannot request
 * arbitrary persistence tables or provider-specific objects.
 */
export const recallRecordTypes =
  [
    "observation",
    "relation",
    "state",
    "decision",
    "operation",
    "lineage",
    "branch",
    "alignment",
    "differentiation",
    "resolution",
  ] as const;


export type RecallRecordType =
  typeof recallRecordTypes[number];


/**
 * Record lifecycle states that may be included in a recall.
 */
export const recallRecordStatuses =
  [
    "active",
    "historical",
    "superseded",
    "rejected",
    "preserved",
    "unresolved",
    "expired",
  ] as const;


export type RecallRecordStatus =
  typeof recallRecordStatuses[number];


/**
 * Convert a scalar or repeated query parameter into a list.
 *
 * The request validator preserves duplicate query values as arrays.
 * Comma-separated values are also accepted for convenient GET usage.
 */
const queryList = (
  value:
    unknown,
): unknown => {
  if (
    value === undefined
    || value === null
    || value === ""
  ) {
    return [];
  }

  const values =
    Array.isArray(value)
      ? value
      : [
          value,
        ];

  return values.flatMap(
    item =>
      typeof item === "string"
        ? item
          .split(",")
          .map(
            entry =>
              entry.trim(),
          )
          .filter(
            entry =>
              entry.length > 0,
          )
        : [
            item,
          ],
  );
};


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
 * Temporary route-owned query schema.
 *
 * This should move into a recall-specific schema module when the
 * canonical API schema is added.
 *
 * Canonical RECALL contracts will eventually live under:
 *
 *   src/sai/operators/recall.ts
 *   src/sai/contracts/
 *   src/sai/records/
 */
export const recallQuerySchema =
  z
    .object({
      ids:
        z
          .preprocess(
            queryList,
            z
              .array(
                z
                  .string()
                  .trim()
                  .min(1)
                  .max(256),
              )
              .max(256),
          )
          .default([]),

      types:
        z
          .preprocess(
            queryList,
            z
              .array(
                z.enum(
                  recallRecordTypes,
                ),
              )
              .max(
                recallRecordTypes.length,
              ),
          )
          .default([]),

      statuses:
        z
          .preprocess(
            queryList,
            z
              .array(
                z.enum(
                  recallRecordStatuses,
                ),
              )
              .max(
                recallRecordStatuses.length,
              ),
          )
          .default([]),

      branch_id:
        z
          .string()
          .trim()
          .min(1)
          .max(256)
          .optional(),

      parent_id:
        z
          .string()
          .trim()
          .min(1)
          .max(256)
          .optional(),

      objective_id:
        z
          .string()
          .trim()
          .min(1)
          .max(128)
          .default(
            "recall.query",
          ),

      objective:
        z
          .string()
          .trim()
          .min(1)
          .max(2_048)
          .default(
            "Recall structural records within the declared scope.",
          ),

      scope:
        z
          .preprocess(
            queryList,
            z
              .array(
                z
                  .string()
                  .trim()
                  .min(1)
                  .max(256),
              )
              .max(64),
          )
          .default([]),

      out_of_scope:
        z
          .preprocess(
            queryList,
            z
              .array(
                z
                  .string()
                  .trim()
                  .min(1)
                  .max(256),
              )
              .max(64),
          )
          .default([]),

      evidence_ids:
        z
          .preprocess(
            queryList,
            z
              .array(
                z
                  .string()
                  .trim()
                  .min(1)
                  .max(256),
              )
              .max(1_000),
          )
          .default([]),

      excluded_ids:
        z
          .preprocess(
            queryList,
            z
              .array(
                z
                  .string()
                  .trim()
                  .min(1)
                  .max(256),
              )
              .max(1_000),
          )
          .default([]),

      permitted_domains:
        z
          .preprocess(
            queryList,
            z
              .array(
                z
                  .string()
                  .trim()
                  .min(1)
                  .max(128),
              )
              .max(64),
          )
          .default([]),

      closed:
        z
          .preprocess(
            queryBoolean,
            z
              .boolean()
              .default(true),
          ),

      include_content:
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

      include_superseded:
        z
          .preprocess(
            queryBoolean,
            z
              .boolean()
              .default(false),
          ),

      include_alternatives:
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

      sort:
        z
          .enum([
            "recorded_at",
            "effective_at",
            "identifier",
          ])
          .default(
            "recorded_at",
          ),

      order:
        z
          .enum([
            "asc",
            "desc",
          ])
          .default(
            "desc",
          ),

      limit:
        z
          .coerce
          .number()
          .int()
          .min(1)
          .max(250)
          .default(50),

      cursor:
        z
          .string()
          .trim()
          .min(1)
          .max(2_048)
          .optional(),

      labels:
        z
          .preprocess(
            queryList,
            z
              .array(
                z
                  .string()
                  .trim()
                  .min(1)
                  .max(128),
              )
              .max(64),
          )
          .default([]),
    })
    .strict()
    .superRefine(
      (
        value,
        context,
      ) => {
        validateUniqueQueryCollection(
          value.ids,
          [
            "ids",
          ],
          "Recall identifiers must be unique.",
          context,
        );

        validateUniqueQueryCollection(
          value.types,
          [
            "types",
          ],
          "Recall record types must be unique.",
          context,
        );

        validateUniqueQueryCollection(
          value.statuses,
          [
            "statuses",
          ],
          "Recall statuses must be unique.",
          context,
        );

        validateUniqueQueryCollection(
          value.evidence_ids,
          [
            "evidence_ids",
          ],
          "Evidence identifiers must be unique.",
          context,
        );

        validateUniqueQueryCollection(
          value.excluded_ids,
          [
            "excluded_ids",
          ],
          "Excluded identifiers must be unique.",
          context,
        );

        const excluded =
          new Set(
            value.excluded_ids,
          );

        for (
          const identifier
          of value.evidence_ids
        ) {
          if (
            excluded.has(
              identifier,
            )
          ) {
            context.addIssue({
              code:
                z.ZodIssueCode.custom,

              path: [
                "evidence_ids",
              ],

              message:
                `Identifier "${identifier}" cannot be both included and excluded.`,
            });
          }
        }

        const outOfScope =
          new Set(
            value.out_of_scope,
          );

        for (
          const item
          of value.scope
        ) {
          if (
            outOfScope.has(
              item,
            )
          ) {
            context.addIssue({
              code:
                z.ZodIssueCode.custom,

              path: [
                "scope",
              ],

              message:
                `Scope value "${item}" cannot also be out of scope.`,
            });
          }
        }

        if (
          value.cursor !== undefined
          && value.ids.length > 0
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "cursor",
            ],

            message:
              "Cursor pagination cannot be combined with exact identifier recall.",
          });
        }
      },
    );


/**
 * Query inferred from the route schema.
 */
export type RecallQuery =
  z.infer<
    typeof recallQuerySchema
  >;


/**
 * Filters submitted to the recall service.
 */
export interface RecallFilter {
  readonly ids:
    readonly string[];

  readonly types:
    readonly RecallRecordType[];

  readonly statuses:
    readonly RecallRecordStatus[];

  readonly branchId?:
    string;

  readonly parentId?:
    string;
}


/**
 * Projection controls for records returned by RECALL.
 */
export interface RecallProjection {
  readonly includeContent:
    boolean;

  readonly includeLineage:
    boolean;

  readonly includeSuperseded:
    boolean;

  readonly includeAlternatives:
    boolean;

  readonly includeConflicts:
    boolean;

  readonly includeUnknowns:
    boolean;
}


/**
 * Cursor-based pagination and deterministic ordering.
 */
export interface RecallPage {
  readonly limit:
    number;

  readonly cursor?:
    string;

  readonly sort:
    | "recorded_at"
    | "effective_at"
    | "identifier";

  readonly order:
    | "asc"
    | "desc";
}


/**
 * Command submitted to the recall service.
 */
export interface RecallCommand {
  readonly context:
    ApplicationContext;

  readonly filter:
    RecallFilter;

  readonly projection:
    RecallProjection;

  readonly page:
    RecallPage;

  readonly labels:
    readonly string[];
}


/**
 * Structural record returned by RECALL.
 *
 * The route treats content as opaque structural data. Interpretation
 * remains the responsibility of the relevant record contract and SAI
 * operator.
 */
export interface RecalledRecord {
  readonly id:
    string;

  readonly type:
    RecallRecordType;

  readonly status:
    RecallRecordStatus;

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

  readonly expiresAt?:
    string;

  readonly branchId?:
    string;

  readonly parentIds:
    readonly string[];

  readonly content?:
    unknown;

  readonly lineage?: {
    readonly recordId:
      string;

    readonly parentIds:
      readonly string[];

    readonly supersedes:
      readonly string[];

    readonly preservedBranches:
      readonly string[];
  };

  readonly conflicts?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly alternatives?:
    readonly string[];
}


/**
 * Result returned by SAI RECALL plus OpenData.
 *
 * `complete=false` is a valid result. It means the returned view does
 * not claim to exhaust every matching record.
 */
export interface RecallResult {
  readonly recall: {
    readonly records:
      readonly RecalledRecord[];

    readonly returned:
      number;

    /**
     * Optional total supplied by a repository that can compute it
     * without weakening the retrieval boundary.
     */
    readonly total?:
      number;

    readonly complete:
      boolean;

    readonly nextCursor?:
      string;

    readonly missingIds:
      readonly string[];

    readonly deniedIds:
      readonly string[];

    readonly unavailableDomains:
      readonly string[];

    readonly recalledAt:
      string;
  };

  readonly operation: {
    readonly id:
      string;

    readonly operator:
      "RECALL";

    readonly contextId:
      string;
  };

  /**
   * Read operations may receive an attributable access record.
   *
   * This identifies the recall operation itself. It must not be added
   * as a parent of the records merely because they were read.
   */
  readonly access: {
    readonly recordId:
      string;
  };
}


/**
 * Service boundary implemented by SAI RECALL, repository adapters,
 * OpenIAM, OpenRisk, and OpenData access recording.
 *
 * The route cannot directly query D1, Durable Objects, R2, KV, or an
 * in-memory ledger.
 */
export interface RecallService {
  recall(
    command:
      RecallCommand,
  ): Promise<RecallResult>;
}


/**
 * Route dependencies.
 */
export interface RecallRouteDependencies {
  readonly validator:
    RequestValidator;

  readonly authenticator:
    Authenticator;

  readonly authorizer:
    Authorizer;

  readonly regime:
    RegimeMiddleware;

  readonly recalls:
    RecallService;

  readonly authorization?:
    AuthorizationRequirement;
}


/**
 * Default authority required for GET /v1/recall.
 */
export const DEFAULT_RECALL_AUTHORIZATION:
  AuthorizationRequirement =
  Object.freeze({
    id:
      "recall.read",

    authenticated:
      true,

    scopes:
      Object.freeze([
        "recall:read",
      ]),

    scopeMode:
      "all",
  });


/**
 * Build GET /v1/recall.
 */
export function createRecallRoute(
  dependencies:
    RecallRouteDependencies,
): RouteDefinition {
  validateDependencies(
    dependencies,
  );

  const authorization =
    dependencies.authorization
    ?? DEFAULT_RECALL_AUTHORIZATION;

  return defineRoute({
    id:
      "recall.read",

    method:
      "GET",

    path:
      "/v1/recall",

    content:
      "none",

    handler:
      async (
        request:
          RouteRequest,
      ): Promise<Response> => {
        return handleRecall(
          request,
          dependencies,
          authorization,
        );
      },
  });
}


/**
 * Execute the RECALL route.
 */
async function handleRecall(
  request:
    RouteRequest,

  dependencies:
    RecallRouteDependencies,

  authorizationRequirement:
    AuthorizationRequirement,
): Promise<Response> {

  // ---------------------------------------------------------
  // 1. Validate query structure
  // ---------------------------------------------------------

  const validated =
    await dependencies.validator.validate(
      request,
      {
        query:
          recallQuerySchema,
      },
    ) as ValidatedRequest<
      undefined,
      undefined,
      RecallQuery
    >;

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
  // 4. Create immutable operation context
  // ---------------------------------------------------------

  const context =
    createRecallContext(
      request,
      query,
      authentication,
      authorization,
    );


  // ---------------------------------------------------------
  // 5. Inspect the declared regime
  //
  // RECALL does not change the regime of returned records.
  // ---------------------------------------------------------

  const regime =
    dependencies.regime.inspect(
      context,
    );


  // ---------------------------------------------------------
  // 6. Submit the RECALL command
  //
  // The recall service owns:
  //
  //   record existence checks
  //   repository selection
  //   evidence-domain boundaries
  //   record-level authority checks
  //   field-level disclosure controls
  //   branch and lineage traversal
  //   pagination
  //   OpenIAM verification continuity
  //   OpenRisk classification/gating
  //   SAI RECALL execution
  //   attributable access recording
  // ---------------------------------------------------------

  const result =
    await dependencies.recalls.recall(
      createRecallCommand(
        query,
        regime,
      ),
    );


  // ---------------------------------------------------------
  // 7. Validate service output before representation
  // ---------------------------------------------------------

  validateRecallResult(
    result,
    regime.context,
    query,
  );


  // ---------------------------------------------------------
  // 8. Return the structural recall view
  //
  // Missing, denied, incomplete, or empty results remain successful
  // RECALL outcomes and do not become fabricated records or generic
  // runtime failures.
  // ---------------------------------------------------------

  return ok(
    {
      recall:
        result.recall,

      operation:
        result.operation,

      access:
        result.access,

      regime:
        regime.regime,
    },

    request.correlationId,
  );
}


/**
 * Create the ApplicationContext carried into the recall service.
 */
function createRecallContext(
  request:
    RouteRequest,

  query:
    RecallQuery,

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

      ...(query.scope.length > 0
        ? {
            scope:
              query.scope,
          }
        : {}),

      ...(query.out_of_scope.length > 0
        ? {
            outOfScope:
              query.out_of_scope,
          }
        : {}),
    },

    regime:
      normalizeRegime(
        query,
      ),

    evidence: {
      included:
        uniqueStrings(
          query.evidence_ids,
        ),

      excluded:
        uniqueStrings(
          query.excluded_ids,
        ),

      permittedDomains:
        uniqueStrings(
          query.permitted_domains,
        ),

      closed:
        query.closed,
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
          "structural-memory-read",
          "lineage-read",
        ]),

      reviewDeclared:
        false,
    },

    /*
     * RECALL retrieves existing material. It does not assign one
     * epistemic status to every recalled record.
     *
     * The initiating operation is therefore declared, while each
     * returned record preserves its own epistemic status.
     */
    epistemicStatus:
      "declared",

    labels:
      query.labels,
  });
}


/**
 * Normalize query regime fields for ApplicationContext.
 */
function normalizeRegime(
  query:
    RecallQuery,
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
 * Construct the command accepted by the recall service.
 */
function createRecallCommand(
  query:
    RecallQuery,

  regime:
    RegimeResult,
): RecallCommand {
  return deepFreeze({
    context:
      regime.context,

    filter: {
      ids:
        uniqueStrings(
          query.ids,
        ),

      types:
        Object.freeze([
          ...query.types,
        ]),

      statuses:
        Object.freeze([
          ...query.statuses,
        ]),

      ...(query.branch_id
        !== undefined
        ? {
            branchId:
              query.branch_id,
          }
        : {}),

      ...(query.parent_id
        !== undefined
        ? {
            parentId:
              query.parent_id,
          }
        : {}),
    },

    projection: {
      includeContent:
        query.include_content,

      includeLineage:
        query.include_lineage,

      includeSuperseded:
        query.include_superseded,

      includeAlternatives:
        query.include_alternatives,

      includeConflicts:
        query.include_conflicts,

      includeUnknowns:
        query.include_unknowns,
    },

    page: {
      limit:
        query.limit,

      ...(query.cursor
        !== undefined
        ? {
            cursor:
              query.cursor,
          }
        : {}),

      sort:
        query.sort,

      order:
        query.order,
    },

    labels:
      uniqueStrings(
        query.labels,
      ),
  });
}


/**
 * Validate the result returned by RECALL.
 *
 * Broken output is a runtime composition failure, not an empty,
 * incomplete, denied, or partially available recall.
 */
function validateRecallResult(
  result:
    RecallResult,

  context:
    ApplicationContext,

  query:
    RecallQuery,
): void {
  validateRequiredString(
    result.operation.id,
    "operation.id",
  );

  validateRequiredString(
    result.operation.contextId,
    "operation.contextId",
  );

  validateRequiredString(
    result.access.recordId,
    "access.recordId",
  );

  validateRequiredString(
    result.recall.recalledAt,
    "recall.recalledAt",
  );

  if (
    result.operation.operator
    !== "RECALL"
  ) {
    throw new RecallRouteConfigurationError(
      "INVALID_RECALL_OPERATOR",
      "Recall service returned a non-RECALL operation.",
    );
  }

  if (
    result.operation.contextId
    !== context.id
  ) {
    throw new RecallRouteConfigurationError(
      "RECALL_CONTEXT_MISMATCH",
      "Recall service returned a result for another context.",
    );
  }

  if (
    result.recall.returned
    !== result.recall.records.length
  ) {
    throw new RecallRouteConfigurationError(
      "RECALL_COUNT_MISMATCH",
      "Recall service returned an inconsistent record count.",
    );
  }

  if (
    result.recall.returned
    > query.limit
  ) {
    throw new RecallRouteConfigurationError(
      "RECALL_LIMIT_EXCEEDED",
      "Recall service returned more records than the requested limit.",
    );
  }

  if (
    result.recall.total
    !== undefined
    && (
      !Number.isSafeInteger(
        result.recall.total,
      )
      || result.recall.total < 0
      || result.recall.total
        < result.recall.returned
    )
  ) {
    throw new RecallRouteConfigurationError(
      "INVALID_RECALL_TOTAL",
      "Recall service returned an invalid total.",
    );
  }

  if (
    result.recall.complete
    && result.recall.nextCursor
    !== undefined
  ) {
    throw new RecallRouteConfigurationError(
      "COMPLETE_RECALL_WITH_CURSOR",
      "A complete recall cannot return a continuation cursor.",
    );
  }

  if (
    !result.recall.complete
    && result.recall.nextCursor
    === undefined
    && result.recall.unavailableDomains.length
    === 0
  ) {
    throw new RecallRouteConfigurationError(
      "INCOMPLETE_RECALL_WITHOUT_CONTINUATION",
      "An incomplete recall requires a continuation cursor or unavailable domain.",
    );
  }

  assertUniqueStrings(
    result.recall.records.map(
      record =>
        record.id,
    ),
    "recalled record identifiers",
  );

  assertUniqueStrings(
    result.recall.missingIds,
    "missing identifiers",
  );

  assertUniqueStrings(
    result.recall.deniedIds,
    "denied identifiers",
  );

  assertUniqueStrings(
    result.recall.unavailableDomains,
    "unavailable domains",
  );

  assertDisjointCollections(
    [
      {
        name:
          "returned",

        values:
          result.recall.records.map(
            record =>
              record.id,
          ),
      },
      {
        name:
          "missing",

        values:
          result.recall.missingIds,
      },
      {
        name:
          "denied",

        values:
          result.recall.deniedIds,
      },
    ],
  );

  for (
    const record
    of result.recall.records
  ) {
    validateRecalledRecord(
      record,
      query,
    );
  }

  validateTimestamp(
    result.recall.recalledAt,
    "recall.recalledAt",
  );
}


/**
 * Validate one recalled record and projection behavior.
 */
function validateRecalledRecord(
  record:
    RecalledRecord,

  query:
    RecallQuery,
): void {
  validateRequiredString(
    record.id,
    "record.id",
  );

  validateRecordType(
    record.type,
  );

  validateRecordStatus(
    record.status,
  );

  validateEpistemicStatus(
    record.epistemicStatus,
  );

  validateTimestamp(
    record.recordedAt,
    "record.recordedAt",
  );

  if (
    record.effectiveAt
    !== undefined
  ) {
    validateTimestamp(
      record.effectiveAt,
      "record.effectiveAt",
    );
  }

  if (
    record.expiresAt
    !== undefined
  ) {
    validateTimestamp(
      record.expiresAt,
      "record.expiresAt",
    );
  }

  if (
    record.branchId
    !== undefined
  ) {
    validateRequiredString(
      record.branchId,
      "record.branchId",
    );
  }

  assertUniqueStrings(
    record.parentIds,
    "record parent identifiers",
  );

  if (
    !query.include_content
    && record.content !== undefined
  ) {
    throw new RecallRouteConfigurationError(
      "UNREQUESTED_RECALL_CONTENT",
      "Recall service returned content that was excluded by projection.",
    );
  }

  if (
    !query.include_lineage
    && record.lineage !== undefined
  ) {
    throw new RecallRouteConfigurationError(
      "UNREQUESTED_RECALL_LINEAGE",
      "Recall service returned lineage that was excluded by projection.",
    );
  }

  if (
    !query.include_conflicts
    && record.conflicts !== undefined
    && record.conflicts.length > 0
  ) {
    throw new RecallRouteConfigurationError(
      "UNREQUESTED_RECALL_CONFLICTS",
      "Recall service returned conflicts that were excluded by projection.",
    );
  }

  if (
    !query.include_unknowns
    && record.unknowns !== undefined
    && record.unknowns.length > 0
  ) {
    throw new RecallRouteConfigurationError(
      "UNREQUESTED_RECALL_UNKNOWNS",
      "Recall service returned unknowns that were excluded by projection.",
    );
  }

  if (
    !query.include_alternatives
    && record.alternatives !== undefined
    && record.alternatives.length > 0
  ) {
    throw new RecallRouteConfigurationError(
      "UNREQUESTED_RECALL_ALTERNATIVES",
      "Recall service returned alternatives that were excluded by projection.",
    );
  }

  if (
    !query.include_superseded
    && record.status === "superseded"
  ) {
    throw new RecallRouteConfigurationError(
      "UNREQUESTED_SUPERSEDED_RECORD",
      "Recall service returned a superseded record outside the requested projection.",
    );
  }

  if (
    record.lineage !== undefined
  ) {
    validateRequiredString(
      record.lineage.recordId,
      "record.lineage.recordId",
    );

    assertUniqueStrings(
      record.lineage.parentIds,
      "lineage parent identifiers",
    );

    assertUniqueStrings(
      record.lineage.supersedes,
      "lineage supersession identifiers",
    );

    assertUniqueStrings(
      record.lineage.preservedBranches,
      "lineage preserved branch identifiers",
    );
  }

  if (
    record.conflicts !== undefined
  ) {
    assertUniqueStrings(
      record.conflicts,
      "record conflict identifiers",
    );
  }

  if (
    record.unknowns !== undefined
  ) {
    assertUniqueStrings(
      record.unknowns,
      "record unknowns",
    );
  }

  if (
    record.alternatives !== undefined
  ) {
    assertUniqueStrings(
      record.alternatives,
      "record alternative identifiers",
    );
  }
}


/**
 * Validate route dependency assembly.
 */
function validateDependencies(
  dependencies:
    RecallRouteDependencies,
): void {
  if (
    typeof dependencies.validator?.validate
    !== "function"
  ) {
    throw new RecallRouteConfigurationError(
      "VALIDATOR_UNAVAILABLE",
      "Recall route requires request validation.",
    );
  }

  if (
    typeof dependencies.authenticator?.authenticate
    !== "function"
  ) {
    throw new RecallRouteConfigurationError(
      "AUTHENTICATOR_UNAVAILABLE",
      "Recall route requires authentication.",
    );
  }

  if (
    typeof dependencies.authorizer?.authorize
    !== "function"
  ) {
    throw new RecallRouteConfigurationError(
      "AUTHORIZER_UNAVAILABLE",
      "Recall route requires authorization.",
    );
  }

  if (
    typeof dependencies.regime?.inspect
    !== "function"
  ) {
    throw new RecallRouteConfigurationError(
      "REGIME_MIDDLEWARE_UNAVAILABLE",
      "Recall route requires regime middleware.",
    );
  }

  if (
    typeof dependencies.recalls?.recall
    !== "function"
  ) {
    throw new RecallRouteConfigurationError(
      "RECALL_SERVICE_UNAVAILABLE",
      "Recall route requires a recall service.",
    );
  }
}


/**
 * Validate a canonical record type.
 */
function validateRecordType(
  value:
    RecallRecordType,
): void {
  if (
    !recallRecordTypes.includes(
      value,
    )
  ) {
    throw new RecallRouteConfigurationError(
      "INVALID_RECALL_RECORD_TYPE",
      "Recall service returned an unsupported record type.",
    );
  }
}


/**
 * Validate a canonical record status.
 */
function validateRecordStatus(
  value:
    RecallRecordStatus,
): void {
  if (
    !recallRecordStatuses.includes(
      value,
    )
  ) {
    throw new RecallRouteConfigurationError(
      "INVALID_RECALL_RECORD_STATUS",
      "Recall service returned an unsupported record status.",
    );
  }
}


/**
 * Validate epistemic status retained by recalled records.
 */
function validateEpistemicStatus(
  value:
    RecalledRecord["epistemicStatus"],
): void {
  switch (value) {
    case "observed":
    case "declared":
    case "inferred":
    case "generated":
    case "unknown":
      return;

    default:
      throw new RecallRouteConfigurationError(
        "INVALID_RECALL_EPISTEMIC_STATUS",
        "Recall service returned an unsupported epistemic status.",
      );
  }
}


/**
 * Validate uniqueness during query refinement.
 */
function validateUniqueQueryCollection(
  values:
    readonly string[],

  path:
    readonly (
      string | number
    )[],

  message:
    string,

  context:
    z.RefinementCtx,
): void {
  if (
    new Set(
      values,
    ).size
    !== values.length
  ) {
    context.addIssue({
      code:
        z.ZodIssueCode.custom,

      path: [
        ...path,
      ],

      message,
    });
  }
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
    throw new RecallRouteConfigurationError(
      "INVALID_RECALL_RESULT",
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
    throw new RecallRouteConfigurationError(
      "INVALID_RECALL_RESULT",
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
    ).size
    !== values.length
  ) {
    throw new RecallRouteConfigurationError(
      "DUPLICATE_RECALL_VALUE",
      `Recall service returned duplicate ${label}.`,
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
        throw new RecallRouteConfigurationError(
          "OVERLAPPING_RECALL_CATEGORIES",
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
 * Route assembly or recall-service output failure.
 *
 * This is not:
 *
 *   - invalid caller input;
 *   - failed authentication;
 *   - authority denial;
 *   - OpenRisk gating;
 *   - an empty result;
 *   - a missing record;
 *   - a denied record;
 *   - an unavailable evidence domain;
 *   - an incomplete page;
 *   - a superseded state;
 *   - an unresolved record;
 *   - an expired record.
 */
export class RecallRouteConfigurationError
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
      "RecallRouteConfigurationError";

    this.code =
      code;
  }
}


/**
 * Freeze ordinary route-owned records.
 *
 * Host/runtime objects and opaque recalled content remain untouched
 * unless they are ordinary application-owned records.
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
