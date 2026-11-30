/**
 * NIMMS / SAI
 * STABILIZE route.
 *
 * POST /v1/stabilize
 *
 * STABILIZE records a bounded structural state as the accepted working
 * state for a declared objective, regime, evidence boundary, and
 * review condition.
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
 *   stabilization service
 *       ↓
 *   OpenRisk gate
 *       ↓
 *   SAI STABILIZE
 *       ↓
 *   OpenData lineage write
 *       ↓
 *   HTTP 201
 *
 * This route MUST NOT:
 *
 *   - treat stabilization as universal truth;
 *   - stabilize unresolved material when policy forbids it;
 *   - erase unknowns, conflicts, alternatives, or opposing evidence;
 *   - overwrite or mutate historical states;
 *   - conceal superseded states;
 *   - infer review from a caller's preference;
 *   - manufacture evidence;
 *   - manufacture provenance;
 *   - execute external consequences;
 *   - silently change objective or regime;
 *   - write persistence directly;
 *   - invoke a model.
 *
 * Core invariants:
 *
 *   stabilized         != universally true
 *   accepted state     != permanent state
 *   superseded         != deleted
 *   unresolved         != absent
 *   review declared    != review verified
 *   stabilization      != external execution
 *   immutable history  != immutable future
 */

import {
  z,
} from "zod";

import {
  createApplicationContext,
  type ApplicationContext,
  type ConsequenceLevel,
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
 * This should move into a stabilization-specific schema module when
 * the canonical API schema is added.
 *
 * Canonical STABILIZE contracts will eventually live under:
 *
 *   src/sai/operators/stabilize.ts
 *   src/sai/contracts/
 *   src/sai/records/state.ts
 */
export const stabilizeRequestSchema =
  z
    .object({
      candidate: z
        .object({
          id: z
            .string()
            .trim()
            .min(1)
            .max(256),

          type: z
            .string()
            .trim()
            .min(1)
            .max(128)
            .optional(),

          branch_id: z
            .string()
            .trim()
            .min(1)
            .max(256)
            .optional(),

          resolution_id: z
            .string()
            .trim()
            .min(1)
            .max(256)
            .optional(),

          parent_state_id: z
            .string()
            .trim()
            .min(1)
            .max(256)
            .optional(),
        })
        .strict(),

      members: z
        .object({
          observation_ids: z
            .array(
              z.string().trim().min(1).max(256),
            )
            .max(10_000)
            .default([]),

          relation_ids: z
            .array(
              z.string().trim().min(1).max(256),
            )
            .max(10_000)
            .default([]),

          decision_ids: z
            .array(
              z.string().trim().min(1).max(256),
            )
            .max(10_000)
            .default([]),

          record_ids: z
            .array(
              z.string().trim().min(1).max(256),
            )
            .max(10_000)
            .default([]),
        })
        .strict(),

      acceptance: z
        .object({
          basis: z
            .enum([
              "evidence",
              "resolution",
              "review",
              "policy",
              "bounded-consensus",
            ]),

          criteria: z
            .array(
              z
                .object({
                  id: z
                    .string()
                    .trim()
                    .min(1)
                    .max(128),

                  expression: z
                    .string()
                    .trim()
                    .min(1)
                    .max(4_096),

                  required: z
                    .boolean()
                    .default(true),
                })
                .strict(),
            )
            .min(1)
            .max(256),

          effective_at: z
            .string()
            .datetime({
              offset: true,
            })
            .optional(),

          expires_at: z
            .string()
            .datetime({
              offset: true,
            })
            .optional(),

          require_review: z
            .boolean()
            .default(false),

          review_id: z
            .string()
            .trim()
            .min(1)
            .max(256)
            .optional(),

          allow_unknowns: z
            .boolean()
            .default(true),

          allow_conflicts: z
            .boolean()
            .default(true),

          preserve_alternatives: z
            .boolean()
            .default(true),
        })
        .strict(),

      unresolved: z
        .object({
          unknowns: z
            .array(
              z.string().trim().min(1).max(512),
            )
            .max(1_000)
            .default([]),

          conflicts: z
            .array(
              z.string().trim().min(1).max(256),
            )
            .max(1_000)
            .default([]),

          alternative_ids: z
            .array(
              z.string().trim().min(1).max(256),
            )
            .max(1_000)
            .default([]),
        })
        .strict()
        .default({
          unknowns: [],
          conflicts: [],
          alternative_ids: [],
        }),

      evidence: z
        .object({
          supporting: z
            .array(
              z.string().trim().min(1).max(256),
            )
            .max(1_000)
            .default([]),

          opposing: z
            .array(
              z.string().trim().min(1).max(256),
            )
            .max(1_000)
            .default([]),

          excluded: z
            .array(
              z.string().trim().min(1).max(256),
            )
            .max(1_000)
            .default([]),

          permitted_domains: z
            .array(
              z.string().trim().min(1).max(128),
            )
            .max(64)
            .default([]),

          closed: z
            .boolean()
            .default(true),
        })
        .strict()
        .optional(),

      objective: z
        .object({
          id: z
            .string()
            .trim()
            .min(1)
            .max(128),

          description: z
            .string()
            .trim()
            .min(1)
            .max(2_048),

          scope: z
            .array(
              z.string().trim().min(1).max(256),
            )
            .max(64)
            .optional(),

          out_of_scope: z
            .array(
              z.string().trim().min(1).max(256),
            )
            .max(64)
            .optional(),
        })
        .strict(),

      regime: z
        .object({
          id: z
            .string()
            .trim()
            .min(1)
            .max(128)
            .optional(),

          rtt: z
            .boolean()
            .optional(),

          coherence: z
            .enum([
              "declared",
              "derived",
              "unknown",
            ])
            .optional(),

          drift: z
            .enum([
              "bounded",
              "unbounded",
              "unknown",
            ])
            .optional(),

          paradox: z
            .enum([
              "structural",
              "operational",
              "none",
              "unknown",
            ])
            .optional(),

          dimensions: z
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

      consequence: z
        .object({
          declared: z
            .enum([
              "C0",
              "C1",
              "C2",
              "C3",
              "C4",
              "C5",
              "C6",
            ])
            .default("C3"),

          reversible: z
            .boolean()
            .default(true),

          surfaces: z
            .array(
              z.string().trim().min(1).max(128),
            )
            .max(64)
            .default([
              "structural-memory",
              "state-registry",
              "branch-graph",
            ]),

          review_declared: z
            .boolean()
            .default(false),
        })
        .strict()
        .optional(),

      labels: z
        .array(
          z.string().trim().min(1).max(128),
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
        validateUniqueCollection(
          value.members.observation_ids,
          [
            "members",
            "observation_ids",
          ],
          "Observation identifiers must be unique.",
          context,
        );

        validateUniqueCollection(
          value.members.relation_ids,
          [
            "members",
            "relation_ids",
          ],
          "Relation identifiers must be unique.",
          context,
        );

        validateUniqueCollection(
          value.members.decision_ids,
          [
            "members",
            "decision_ids",
          ],
          "Decision identifiers must be unique.",
          context,
        );

        validateUniqueCollection(
          value.members.record_ids,
          [
            "members",
            "record_ids",
          ],
          "Record identifiers must be unique.",
          context,
        );

        const totalMembers =
          value.members.observation_ids.length
          + value.members.relation_ids.length
          + value.members.decision_ids.length
          + value.members.record_ids.length;

        if (
          totalMembers === 0
        ) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: [
              "members",
            ],
            message:
              "STABILIZE requires at least one structural member.",
          });
        }

        const criterionIds =
          value.acceptance.criteria.map(
            criterion =>
              criterion.id,
          );

        validateUniqueCollection(
          criterionIds,
          [
            "acceptance",
            "criteria",
          ],
          "Acceptance criterion identifiers must be unique.",
          context,
        );

        if (
          value.acceptance.require_review
          && value.acceptance.review_id
          === undefined
        ) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: [
              "acceptance",
              "review_id",
            ],
            message:
              "A required review must declare a review identifier.",
          });
        }

        if (
          value.acceptance.require_review
          && !(
            value.consequence
              ?.review_declared
            ?? false
          )
        ) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: [
              "consequence",
              "review_declared",
            ],
            message:
              "Required review must be declared at the consequence boundary.",
          });
        }

        if (
          !value.acceptance.allow_unknowns
          && value.unresolved.unknowns.length > 0
        ) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: [
              "unresolved",
              "unknowns",
            ],
            message:
              "Unknowns are present but the stabilization policy forbids them.",
          });
        }

        if (
          !value.acceptance.allow_conflicts
          && value.unresolved.conflicts.length > 0
        ) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: [
              "unresolved",
              "conflicts",
            ],
            message:
              "Conflicts are present but the stabilization policy forbids them.",
          });
        }

        if (
          !value.acceptance.preserve_alternatives
          && value.unresolved.alternative_ids.length > 0
        ) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: [
              "unresolved",
              "alternative_ids",
            ],
            message:
              "Alternative states are present but the stabilization policy does not preserve them.",
          });
        }

        if (
          value.acceptance.effective_at
          !== undefined
          && value.acceptance.expires_at
          !== undefined
          && Date.parse(
            value.acceptance.expires_at,
          )
          <= Date.parse(
            value.acceptance.effective_at,
          )
        ) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: [
              "acceptance",
              "expires_at",
            ],
            message:
              "Stabilization expiration must occur after its effective time.",
          });
        }

        validateEvidenceCollections(
          value.evidence,
          context,
        );
      },
    );


/**
 * Request body inferred from the route schema.
 */
export type StabilizeRequestBody =
  z.infer<
    typeof stabilizeRequestSchema
  >;


/**
 * Candidate state submitted for stabilization.
 */
export interface StabilizationCandidate {
  readonly id:
    string;

  readonly type?:
    string;

  readonly branchId?:
    string;

  readonly resolutionId?:
    string;

  readonly parentStateId?:
    string;
}


/**
 * Structural records included in the candidate state.
 */
export interface StabilizationMembers {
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
 * Acceptance criterion used to determine whether stabilization is
 * permitted.
 */
export interface StabilizationCriterion {
  readonly id:
    string;

  readonly expression:
    string;

  readonly required:
    boolean;
}


/**
 * Declared acceptance policy.
 */
export interface StabilizationAcceptance {
  readonly basis:
    | "evidence"
    | "resolution"
    | "review"
    | "policy"
    | "bounded-consensus";

  readonly criteria:
    readonly StabilizationCriterion[];

  readonly effectiveAt?:
    string;

  readonly expiresAt?:
    string;

  readonly requireReview:
    boolean;

  readonly reviewId?:
    string;

  readonly allowUnknowns:
    boolean;

  readonly allowConflicts:
    boolean;

  readonly preserveAlternatives:
    boolean;
}


/**
 * Unresolved structures preserved by stabilization.
 */
export interface StabilizationUnresolved {
  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly alternativeIds:
    readonly string[];
}


/**
 * Evidence submitted for stabilization.
 */
export interface StabilizationEvidence {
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
 * Command submitted to the stabilization service.
 */
export interface StabilizeCommand {
  readonly context:
    ApplicationContext;

  readonly candidate:
    StabilizationCandidate;

  readonly members:
    StabilizationMembers;

  readonly acceptance:
    StabilizationAcceptance;

  readonly unresolved:
    StabilizationUnresolved;

  readonly evidence:
    StabilizationEvidence;

  readonly labels:
    readonly string[];
}


/**
 * Result state after STABILIZE.
 *
 * `conditionally-stable` preserves the fact that unknowns, conflicts,
 * review conditions, expiration, or other declared bounds remain.
 */
export type StabilizationStatus =
  | "stable"
  | "conditionally-stable";


/**
 * Result returned by STABILIZE plus OpenData.
 */
export interface StabilizeResult {
  readonly state: {
    readonly id:
      string;

    readonly status:
      StabilizationStatus;

    readonly candidateId:
      string;

    readonly parentStateId?:
      string;

    readonly branchId?:
      string;

    readonly members:
      StabilizationMembers;

    readonly acceptanceBasis:
      StabilizationAcceptance["basis"];

    readonly acceptanceCriteria:
      readonly {
        readonly criterionId:
          string;

        readonly status:
          | "satisfied"
          | "waived";

        readonly evidence:
          readonly string[];
      }[];

    readonly unknowns:
      readonly string[];

    readonly conflicts:
      readonly string[];

    readonly alternativeIds:
      readonly string[];

    readonly effectiveAt:
      string;

    readonly expiresAt?:
      string;

    readonly stabilizedAt:
      string;
  };

  readonly operation: {
    readonly id:
      string;

    readonly operator:
      "STABILIZE";

    readonly contextId:
      string;
  };

  readonly lineage: {
    readonly recordId:
      string;

    readonly parentStateId?:
      string;

    readonly supersedes:
      readonly string[];

    readonly preservedBranches:
      readonly string[];
  };
}


/**
 * Service boundary implemented by SAI STABILIZE, OpenRisk, review
 * verification, state persistence, and OpenData.
 *
 * The route cannot directly:
 *
 *   - declare a state stable;
 *   - verify review;
 *   - supersede a prior state;
 *   - mutate a branch;
 *   - write the canonical state registry.
 */
export interface StabilizationService {
  stabilize(
    command:
      StabilizeCommand,
  ): Promise<StabilizeResult>;
}


/**
 * Route dependencies.
 */
export interface StabilizeRouteDependencies {
  readonly validator:
    RequestValidator;

  readonly authenticator:
    Authenticator;

  readonly authorizer:
    Authorizer;

  readonly regime:
    RegimeMiddleware;

  readonly stabilizations:
    StabilizationService;

  readonly authorization?:
    AuthorizationRequirement;
}


/**
 * STABILIZE requires stronger authority than the earlier inferential
 * operators because it changes the accepted working-state registry.
 */
export const DEFAULT_STABILIZE_AUTHORIZATION:
  AuthorizationRequirement =
  Object.freeze({
    id:
      "stabilize.create",

    authenticated:
      true,

    scopes:
      Object.freeze([
        "stabilize:create",
      ]),

    scopeMode:
      "all",
  });


/**
 * Build POST /v1/stabilize.
 */
export function createStabilizeRoute(
  dependencies:
    StabilizeRouteDependencies,
): RouteDefinition {
  validateDependencies(
    dependencies,
  );

  const authorization =
    dependencies.authorization
    ?? DEFAULT_STABILIZE_AUTHORIZATION;

  return defineRoute({
    id:
      "stabilize.create",

    method:
      "POST",

    path:
      "/v1/stabilize",

    content:
      "json",

    handler:
      async (
        request:
          RouteRequest,
      ): Promise<Response> => {
        return handleStabilize(
          request,
          dependencies,
          authorization,
        );
      },
  });
}


/**
 * Execute the STABILIZE route.
 */
async function handleStabilize(
  request:
    RouteRequest,

  dependencies:
    StabilizeRouteDependencies,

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
          stabilizeRequestSchema,
      },
    ) as ValidatedRequest<
      StabilizeRequestBody
    >;

  const body =
    validated.body;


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
    createStabilizationContext(
      request,
      body,
      authentication,
      authorization,
    );


  // ---------------------------------------------------------
  // 5. Inspect the declared regime
  //
  // STABILIZE does not silently alter the regime being stabilized.
  // ---------------------------------------------------------

  const regime =
    dependencies.regime.inspect(
      context,
    );


  // ---------------------------------------------------------
  // 6. Submit the STABILIZE command
  //
  // The stabilization service owns:
  //
  //   candidate and member existence checks
  //   resolution continuity checks
  //   parent-state and branch verification
  //   review verification
  //   acceptance-criterion evaluation
  //   evidence sufficiency analysis
  //   OpenIAM verification continuity
  //   OpenRisk classification/gating
  //   SAI STABILIZE execution
  //   immutable state creation
  //   supersession recording
  //   alternative-branch preservation
  //   OpenData validation/indexing
  //   lineage write
  // ---------------------------------------------------------

  const result =
    await dependencies
      .stabilizations
      .stabilize(
        createStabilizeCommand(
          body,
          regime,
        ),
      );


  // ---------------------------------------------------------
  // 7. Validate service output before representation
  // ---------------------------------------------------------

  validateStabilizeResult(
    result,
    regime.context,
  );


  // ---------------------------------------------------------
  // 8. Return the newly stabilized state
  // ---------------------------------------------------------

  return created(
    {
      state:
        result.state,

      operation:
        result.operation,

      lineage:
        result.lineage,

      regime:
        regime.regime,
    },

    request.correlationId,

    {
      location:
        `/v1/state/${encodeURIComponent(
          result.state.id,
        )}`,
    },
  );
}


/**
 * Create the ApplicationContext carried into the stabilization
 * service.
 */
function createStabilizationContext(
  request:
    RouteRequest,

  body:
    StabilizeRequestBody,

  authentication:
    AuthenticationResult,

  authorization:
    AuthorizationResult,
): ApplicationContext {
  const memberIds =
    uniqueStrings([
      ...body.members.observation_ids,
      ...body.members.relation_ids,
      ...body.members.decision_ids,
      ...body.members.record_ids,
    ]);

  const referenceIds =
    uniqueStrings([
      body.candidate.id,

      ...(body.candidate.branch_id
        !== undefined
        ? [
            body.candidate.branch_id,
          ]
        : []),

      ...(body.candidate.resolution_id
        !== undefined
        ? [
            body.candidate.resolution_id,
          ]
        : []),

      ...(body.candidate.parent_state_id
        !== undefined
        ? [
            body.candidate.parent_state_id,
          ]
        : []),
    ]);

  const includedEvidence =
    uniqueStrings([
      ...body.evidence
        ?.supporting
        ?? [],

      ...body.evidence
        ?.opposing
        ?? [],

      ...memberIds,
      ...referenceIds,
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

    authority:
      authorization.claim,

    consequence: {
      declared:
        (
          body.consequence
            ?.declared
          ?? "C3"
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
          "state-registry",
          "branch-graph",
        ],

      reviewDeclared:
        body.consequence
          ?.review_declared
        ?? false,
    },

    /*
     * STABILIZE accepts a bounded inferred state. It does not convert
     * that state into direct observation.
     */
    epistemicStatus:
      "inferred",

    labels:
      body.labels,
  });
}


/**
 * Normalize optional regime input.
 */
function normalizeRegime(
  regime:
    StabilizeRequestBody["regime"],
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
 * Construct the command accepted by the stabilization service.
 */
function createStabilizeCommand(
  body:
    StabilizeRequestBody,

  regime:
    RegimeResult,
): StabilizeCommand {
  return deepFreeze({
    context:
      regime.context,

    candidate: {
      id:
        body.candidate.id,

      ...(body.candidate.type
        !== undefined
        ? {
            type:
              body.candidate.type,
          }
        : {}),

      ...(body.candidate.branch_id
        !== undefined
        ? {
            branchId:
              body.candidate.branch_id,
          }
        : {}),

      ...(body.candidate.resolution_id
        !== undefined
        ? {
            resolutionId:
              body.candidate.resolution_id,
          }
        : {}),

      ...(body.candidate.parent_state_id
        !== undefined
        ? {
            parentStateId:
              body.candidate.parent_state_id,
          }
        : {}),
    },

    members: {
      observationIds:
        uniqueStrings(
          body.members.observation_ids,
        ),

      relationIds:
        uniqueStrings(
          body.members.relation_ids,
        ),

      decisionIds:
        uniqueStrings(
          body.members.decision_ids,
        ),

      recordIds:
        uniqueStrings(
          body.members.record_ids,
        ),
    },

    acceptance: {
      basis:
        body.acceptance.basis,

      criteria:
        body.acceptance.criteria.map(
          criterion => ({
            id:
              criterion.id,

            expression:
              criterion.expression,

            required:
              criterion.required,
          }),
        ),

      ...(body.acceptance.effective_at
        !== undefined
        ? {
            effectiveAt:
              body.acceptance.effective_at,
          }
        : {}),

      ...(body.acceptance.expires_at
        !== undefined
        ? {
            expiresAt:
              body.acceptance.expires_at,
          }
        : {}),

      requireReview:
        body.acceptance.require_review,

      ...(body.acceptance.review_id
        !== undefined
        ? {
            reviewId:
              body.acceptance.review_id,
          }
        : {}),

      allowUnknowns:
        body.acceptance.allow_unknowns,

      allowConflicts:
        body.acceptance.allow_conflicts,

      preserveAlternatives:
        body.acceptance
          .preserve_alternatives,
    },

    unresolved: {
      unknowns:
        uniqueStrings(
          body.unresolved.unknowns,
        ),

      conflicts:
        uniqueStrings(
          body.unresolved.conflicts,
        ),

      alternativeIds:
        uniqueStrings(
          body.unresolved.alternative_ids,
        ),
    },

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
 * Validate the result returned by the stabilization boundary.
 *
 * Broken output is a runtime composition failure, not a conditional
 * stabilization or an unresolved structural condition.
 */
function validateStabilizeResult(
  result:
    StabilizeResult,

  context:
    ApplicationContext,
): void {
  validateRequiredString(
    result.state.id,
    "state.id",
  );

  validateRequiredString(
    result.state.candidateId,
    "state.candidateId",
  );

  validateRequiredString(
    result.state.effectiveAt,
    "state.effectiveAt",
  );

  validateRequiredString(
    result.state.stabilizedAt,
    "state.stabilizedAt",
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

  validateStabilizationStatus(
    result.state.status,
  );

  if (
    result.operation.operator
    !== "STABILIZE"
  ) {
    throw new StabilizeRouteConfigurationError(
      "INVALID_STABILIZATION_OPERATOR",
      "Stabilization service returned a non-STABILIZE operation.",
    );
  }

  if (
    result.operation.contextId
    !== context.id
  ) {
    throw new StabilizeRouteConfigurationError(
      "STABILIZATION_CONTEXT_MISMATCH",
      "Stabilization service returned a result for another context.",
    );
  }

  validateMembers(
    result.state.members,
  );

  validateAcceptanceCriteria(
    result.state.acceptanceCriteria,
  );

  assertUniqueStrings(
    result.state.unknowns,
    "state unknowns",
  );

  assertUniqueStrings(
    result.state.conflicts,
    "state conflicts",
  );

  assertUniqueStrings(
    result.state.alternativeIds,
    "state alternative identifiers",
  );

  assertUniqueStrings(
    result.lineage.supersedes,
    "superseded state identifiers",
  );

  assertUniqueStrings(
    result.lineage.preservedBranches,
    "preserved branch identifiers",
  );

  if (
    result.state.status === "stable"
    && (
      result.state.unknowns.length > 0
      || result.state.conflicts.length > 0
    )
  ) {
    throw new StabilizeRouteConfigurationError(
      "UNBOUNDED_STABLE_STATE",
      "A fully stable state cannot retain unknowns or conflicts.",
    );
  }

  if (
    result.state.parentStateId
    !== undefined
    && result.lineage.parentStateId
    !== result.state.parentStateId
  ) {
    throw new StabilizeRouteConfigurationError(
      "PARENT_STATE_LINEAGE_MISMATCH",
      "State parent does not match the lineage parent.",
    );
  }

  if (
    result.state.parentStateId
    !== undefined
    && !result.lineage.supersedes.includes(
      result.state.parentStateId,
    )
  ) {
    throw new StabilizeRouteConfigurationError(
      "PARENT_STATE_NOT_SUPERSEDED",
      "A parent state must be represented in the supersession lineage.",
    );
  }

  validateTimestamp(
    result.state.effectiveAt,
    "state.effectiveAt",
  );

  validateTimestamp(
    result.state.stabilizedAt,
    "state.stabilizedAt",
  );

  if (
    result.state.expiresAt
    !== undefined
  ) {
    validateTimestamp(
      result.state.expiresAt,
      "state.expiresAt",
    );

    if (
      Date.parse(
        result.state.expiresAt,
      )
      <= Date.parse(
        result.state.effectiveAt,
      )
    ) {
      throw new StabilizeRouteConfigurationError(
        "INVALID_STATE_EXPIRATION",
        "Stabilized state expiration must occur after its effective time.",
      );
    }
  }
}


/**
 * Validate the state status.
 */
function validateStabilizationStatus(
  status:
    StabilizationStatus,
): void {
  switch (status) {
    case "stable":
    case "conditionally-stable":
      return;

    default:
      throw new StabilizeRouteConfigurationError(
        "INVALID_STABILIZATION_STATUS",
        "Stabilization service returned an unsupported status.",
      );
  }
}


/**
 * Validate stabilized state members.
 */
function validateMembers(
  members:
    StabilizationMembers,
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

  const total =
    members.observationIds.length
    + members.relationIds.length
    + members.decisionIds.length
    + members.recordIds.length;

  if (
    total === 0
  ) {
    throw new StabilizeRouteConfigurationError(
      "EMPTY_STABILIZED_STATE",
      "Stabilization service returned a state with no members.",
    );
  }
}


/**
 * Validate acceptance-criterion results.
 */
function validateAcceptanceCriteria(
  criteria:
    StabilizeResult["state"]["acceptanceCriteria"],
): void {
  if (
    criteria.length === 0
  ) {
    throw new StabilizeRouteConfigurationError(
      "EMPTY_ACCEPTANCE_RESULTS",
      "Stabilization service returned no acceptance results.",
    );
  }

  assertUniqueStrings(
    criteria.map(
      criterion =>
        criterion.criterionId,
    ),
    "acceptance criterion identifiers",
  );

  for (
    const criterion
    of criteria
  ) {
    validateRequiredString(
      criterion.criterionId,
      "criterion.criterionId",
    );

    if (
      criterion.status !== "satisfied"
      && criterion.status !== "waived"
    ) {
      throw new StabilizeRouteConfigurationError(
        "INVALID_ACCEPTANCE_STATUS",
        "Stabilization service returned an unsupported acceptance status.",
      );
    }

    assertUniqueStrings(
      criterion.evidence,
      "criterion evidence identifiers",
    );
  }
}


/**
 * Validate route dependency assembly.
 */
function validateDependencies(
  dependencies:
    StabilizeRouteDependencies,
): void {
  if (
    typeof dependencies.validator?.validate
    !== "function"
  ) {
    throw new StabilizeRouteConfigurationError(
      "VALIDATOR_UNAVAILABLE",
      "Stabilize route requires request validation.",
    );
  }

  if (
    typeof dependencies.authenticator?.authenticate
    !== "function"
  ) {
    throw new StabilizeRouteConfigurationError(
      "AUTHENTICATOR_UNAVAILABLE",
      "Stabilize route requires authentication.",
    );
  }

  if (
    typeof dependencies.authorizer?.authorize
    !== "function"
  ) {
    throw new StabilizeRouteConfigurationError(
      "AUTHORIZER_UNAVAILABLE",
      "Stabilize route requires authorization.",
    );
  }

  if (
    typeof dependencies.regime?.inspect
    !== "function"
  ) {
    throw new StabilizeRouteConfigurationError(
      "REGIME_MIDDLEWARE_UNAVAILABLE",
      "Stabilize route requires regime middleware.",
    );
  }

  if (
    typeof dependencies.stabilizations?.stabilize
    !== "function"
  ) {
    throw new StabilizeRouteConfigurationError(
      "STABILIZATION_SERVICE_UNAVAILABLE",
      "Stabilize route requires a stabilization service.",
    );
  }
}


/**
 * Validate evidence classification separation.
 */
function validateEvidenceCollections(
  evidence:
    StabilizeRequestBody["evidence"],

  context:
    z.RefinementCtx,
): void {
  const supporting =
    new Set(
      evidence?.supporting
      ?? [],
    );

  const opposing =
    new Set(
      evidence?.opposing
      ?? [],
    );

  const excluded =
    new Set(
      evidence?.excluded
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
      || excluded.has(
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
          `Evidence "${evidenceId}" has conflicting classifications.`,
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
}


/**
 * Validate uniqueness during schema refinement.
 */
function validateUniqueCollection(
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
    throw new StabilizeRouteConfigurationError(
      "INVALID_STABILIZE_RESULT",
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
    throw new StabilizeRouteConfigurationError(
      "INVALID_STABILIZE_RESULT",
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
    throw new StabilizeRouteConfigurationError(
      "DUPLICATE_STABILIZATION_VALUE",
      `Stabilization service returned duplicate ${label}.`,
    );
  }
}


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
 * Route assembly or stabilization-service output failure.
 *
 * This is not:
 *
 *   - invalid caller input;
 *   - failed authentication;
 *   - authority denial;
 *   - OpenRisk gating;
 *   - a conditionally stable result;
 *   - a preserved unknown;
 *   - a preserved conflict;
 *   - a preserved alternative;
 *   - an expired state;
 *   - a superseded historical state.
 */
export class StabilizeRouteConfigurationError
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
      "StabilizeRouteConfigurationError";

    this.code =
      code;
  }
}


/**
 * Freeze ordinary route-owned records.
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
