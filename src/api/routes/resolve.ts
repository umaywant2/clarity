/**
 * NIMMS / SAI
 * RESOLVE route.
 *
 * POST /v1/resolve
 *
 * RESOLVE attempts a bounded structural resolution among declared
 * alternatives, conflicts, contradictions, or unresolved states.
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
 *   resolution service
 *       ↓
 *   OpenRisk gate
 *       ↓
 *   SAI RESOLVE
 *       ↓
 *   OpenData lineage write
 *       ↓
 *   HTTP 201
 *
 * This route MUST NOT:
 *
 *   - assume referenced candidates exist;
 *   - manufacture missing evidence;
 *   - hide unresolved alternatives;
 *   - convert preference into truth;
 *   - overwrite historical records;
 *   - delete rejected or superseded branches;
 *   - treat consensus as proof;
 *   - force a resolution when evidence is insufficient;
 *   - stabilize a resolution automatically;
 *   - execute the selected candidate;
 *   - silently change objective or regime;
 *   - write structural memory directly;
 *   - call persistence directly;
 *   - call a model.
 *
 * Core invariants:
 *
 *   resolution requested != resolution achieved
 *   selected             != true
 *   rejected             != erased
 *   superseded           != deleted
 *   deferred             != failed
 *   unresolved           != error
 *   resolved             != stabilized
 *   resolution           != execution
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
 * This should move into a resolution-specific schema module when the
 * canonical API schema is added.
 *
 * Canonical RESOLVE contracts will eventually live under:
 *
 *   src/sai/operators/resolve.ts
 *   src/sai/contracts/
 */
export const resolveRequestSchema =
  z
    .object({
      candidates:
        z
          .array(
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

                label:
                  z
                    .string()
                    .trim()
                    .min(1)
                    .max(256)
                    .optional(),

                branch_id:
                  z
                    .string()
                    .trim()
                    .min(1)
                    .max(256)
                    .optional(),
              })
              .strict(),
          )
          .min(2)
          .max(256),

      conflicts:
        z
          .array(
            z
              .object({
                id:
                  z
                    .string()
                    .trim()
                    .min(1)
                    .max(256),

                candidate_ids:
                  z
                    .array(
                      z
                        .string()
                        .trim()
                        .min(1)
                        .max(256),
                    )
                    .min(2)
                    .max(256),

                kind:
                  z
                    .enum([
                      "contradiction",
                      "constraint",
                      "evidence",
                      "regime",
                      "authority",
                      "consequence",
                      "interpretation",
                      "unknown",
                    ]),

                description:
                  z
                    .string()
                    .trim()
                    .min(1)
                    .max(4_096)
                    .optional(),
              })
              .strict(),
          )
          .min(1)
          .max(256),

      strategy:
        z
          .object({
            mode:
              z
                .enum([
                  "select",
                  "reconcile",
                  "branch",
                  "defer",
                ])
                .default(
                  "reconcile",
                ),

            criteria:
              z
                .array(
                  z
                    .object({
                      id:
                        z
                          .string()
                          .trim()
                          .min(1)
                          .max(128),

                      expression:
                        z
                          .string()
                          .trim()
                          .min(1)
                          .max(4_096),

                      required:
                        z
                          .boolean()
                          .default(false),

                      weight:
                        z
                          .number()
                          .finite()
                          .positive()
                          .max(1_000)
                          .optional(),
                    })
                    .strict(),
                )
                .max(256)
                .default([]),

            minimum_evidence:
              z
                .number()
                .int()
                .min(0)
                .max(10_000)
                .default(1),

            preserve_alternatives:
              z
                .boolean()
                .default(true),

            preserve_conflicts:
              z
                .boolean()
                .default(true),

            allow_unresolved:
              z
                .boolean()
                .default(true),

            require_review:
              z
                .boolean()
                .default(false),
          })
          .strict()
          .default({
            mode:
              "reconcile",

            criteria:
              [],

            minimum_evidence:
              1,

            preserve_alternatives:
              true,

            preserve_conflicts:
              true,

            allow_unresolved:
              true,

            require_review:
              false,
          }),

      reference:
        z
          .object({
            state_id:
              z
                .string()
                .trim()
                .min(1)
                .max(256)
                .optional(),

            differentiation_id:
              z
                .string()
                .trim()
                .min(1)
                .max(256)
                .optional(),

            alignment_id:
              z
                .string()
                .trim()
                .min(1)
                .max(256)
                .optional(),

            record_ids:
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
          })
          .strict()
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
                  "C2",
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
                  "resolution-record",
                  "branch-graph",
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
        const candidateIds =
          value.candidates.map(
            candidate =>
              candidate.id,
          );

        const knownCandidates =
          new Set(
            candidateIds,
          );

        if (
          knownCandidates.size
          !== candidateIds.length
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "candidates",
            ],

            message:
              "Resolution candidates must be unique.",
          });
        }

        const conflictIds =
          value.conflicts.map(
            conflict =>
              conflict.id,
          );

        if (
          new Set(
            conflictIds,
          ).size
          !== conflictIds.length
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "conflicts",
            ],

            message:
              "Resolution conflict identifiers must be unique.",
          });
        }

        for (
          const [
            conflictIndex,
            conflict,
          ]
          of value.conflicts.entries()
        ) {
          const referenced =
            new Set(
              conflict.candidate_ids,
            );

          if (
            referenced.size
            !== conflict
              .candidate_ids
              .length
          ) {
            context.addIssue({
              code:
                z.ZodIssueCode.custom,

              path: [
                "conflicts",
                conflictIndex,
                "candidate_ids",
              ],

              message:
                "A conflict cannot reference the same candidate more than once.",
            });
          }

          for (
            const candidateId
            of conflict.candidate_ids
          ) {
            if (
              !knownCandidates.has(
                candidateId,
              )
            ) {
              context.addIssue({
                code:
                  z.ZodIssueCode.custom,

                path: [
                  "conflicts",
                  conflictIndex,
                  "candidate_ids",
                ],

                message:
                  `Conflict references unknown candidate "${candidateId}".`,
              });
            }
          }
        }

        const criteriaIds =
          value.strategy.criteria.map(
            criterion =>
              criterion.id,
          );

        if (
          new Set(
            criteriaIds,
          ).size
          !== criteriaIds.length
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "strategy",
              "criteria",
            ],

            message:
              "Resolution criterion identifiers must be unique.",
          });
        }

        if (
          (
            value.strategy.mode
            === "select"
            || value.strategy.mode
            === "reconcile"
          )
          && value.strategy
            .criteria.length
          === 0
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "strategy",
              "criteria",
            ],

            message:
              "Selection and reconciliation require at least one declared criterion.",
          });
        }

        if (
          value.strategy.mode
          === "defer"
          && !value.strategy
            .allow_unresolved
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "strategy",
              "allow_unresolved",
            ],

            message:
              "Deferred resolution requires allow_unresolved=true.",
          });
        }

        if (
          value.strategy
            .require_review
          && !(
            value.consequence
              ?.review_declared
            ?? false
          )
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "consequence",
              "review_declared",
            ],

            message:
              "Resolution strategy requires an explicitly declared review.",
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
export type ResolveRequestBody =
  z.infer<
    typeof resolveRequestSchema
  >;


/**
 * Candidate participating in resolution.
 */
export interface ResolutionCandidate {
  readonly id:
    string;

  readonly type?:
    string;

  readonly label?:
    string;

  readonly branchId?:
    string;
}


/**
 * Declared conflict among candidates.
 */
export interface ResolutionConflict {
  readonly id:
    string;

  readonly candidateIds:
    readonly string[];

  readonly kind:
    | "contradiction"
    | "constraint"
    | "evidence"
    | "regime"
    | "authority"
    | "consequence"
    | "interpretation"
    | "unknown";

  readonly description?:
    string;
}


/**
 * Criterion applied during resolution.
 */
export interface ResolutionCriterion {
  readonly id:
    string;

  readonly expression:
    string;

  readonly required:
    boolean;

  readonly weight?:
    number;
}


/**
 * Declared resolution behavior.
 */
export interface ResolutionStrategy {
  readonly mode:
    | "select"
    | "reconcile"
    | "branch"
    | "defer";

  readonly criteria:
    readonly ResolutionCriterion[];

  readonly minimumEvidence:
    number;

  readonly preserveAlternatives:
    boolean;

  readonly preserveConflicts:
    boolean;

  readonly allowUnresolved:
    boolean;

  readonly requireReview:
    boolean;
}


/**
 * Optional reference boundary.
 */
export interface ResolutionReference {
  readonly stateId?:
    string;

  readonly differentiationId?:
    string;

  readonly alignmentId?:
    string;

  readonly recordIds:
    readonly string[];
}


/**
 * Evidence submitted for resolution.
 */
export interface ResolutionEvidence {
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
 * Command submitted to the resolution service.
 */
export interface ResolveCommand {
  readonly context:
    ApplicationContext;

  readonly candidates:
    readonly ResolutionCandidate[];

  readonly conflicts:
    readonly ResolutionConflict[];

  readonly strategy:
    ResolutionStrategy;

  readonly reference:
    ResolutionReference;

  readonly evidence:
    ResolutionEvidence;

  readonly labels:
    readonly string[];
}


/**
 * Overall result of RESOLVE.
 *
 * These outcomes are structural results, not transport failures.
 */
export type ResolutionStatus =
  | "resolved"
  | "partially-resolved"
  | "branched"
  | "deferred"
  | "unresolved";


/**
 * Disposition of one candidate.
 */
export type CandidateDisposition =
  | "selected"
  | "reconciled"
  | "preserved"
  | "superseded"
  | "rejected"
  | "deferred"
  | "unresolved";


/**
 * Candidate outcome.
 */
export interface CandidateResolution {
  readonly candidateId:
    string;

  readonly disposition:
    CandidateDisposition;

  readonly evidence:
    readonly string[];

  readonly rationale?:
    string;

  readonly resultingBranchId?:
    string;
}


/**
 * Conflict outcome.
 */
export type ConflictResolutionStatus =
  | "resolved"
  | "partially-resolved"
  | "preserved"
  | "deferred"
  | "unresolved";


export interface ConflictResolution {
  readonly conflictId:
    string;

  readonly status:
    ConflictResolutionStatus;

  readonly candidateIds:
    readonly string[];

  readonly evidence:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly rationale?:
    string;
}


/**
 * Result returned by RESOLVE plus OpenData.
 */
export interface ResolveResult {
  readonly resolution: {
    readonly id:
      string;

    readonly status:
      ResolutionStatus;

    readonly strategy:
      ResolutionStrategy["mode"];

    readonly candidates:
      readonly CandidateResolution[];

    readonly conflicts:
      readonly ConflictResolution[];

    readonly selectedCandidateIds:
      readonly string[];

    readonly preservedCandidateIds:
      readonly string[];

    readonly supersededCandidateIds:
      readonly string[];

    readonly rejectedCandidateIds:
      readonly string[];

    readonly branchIds:
      readonly string[];

    readonly unresolvedConflictIds:
      readonly string[];

    readonly unknowns:
      readonly string[];

    readonly resolvedAt:
      string;
  };

  readonly operation: {
    readonly id:
      string;

    readonly operator:
      "RESOLVE";

    readonly contextId:
      string;
  };

  readonly lineage: {
    readonly recordId:
      string;
  };
}


/**
 * Service boundary implemented by SAI RESOLVE, deterministic
 * evaluators, OpenRisk, and OpenData.
 *
 * The route cannot directly load candidates, mutate branches, choose a
 * winner, or persist the resolution.
 */
export interface ResolutionService {
  resolve(
    command:
      ResolveCommand,
  ): Promise<ResolveResult>;
}


/**
 * Route dependencies.
 */
export interface ResolveRouteDependencies {
  readonly validator:
    RequestValidator;

  readonly authenticator:
    Authenticator;

  readonly authorizer:
    Authorizer;

  readonly regime:
    RegimeMiddleware;

  readonly resolutions:
    ResolutionService;

  readonly authorization?:
    AuthorizationRequirement;
}


/**
 * Default authority required for POST /v1/resolve.
 */
export const DEFAULT_RESOLVE_AUTHORIZATION:
  AuthorizationRequirement =
  Object.freeze({
    id:
      "resolve.create",

    authenticated:
      true,

    scopes:
      Object.freeze([
        "resolve:create",
      ]),

    scopeMode:
      "all",
  });


/**
 * Build POST /v1/resolve.
 */
export function createResolveRoute(
  dependencies:
    ResolveRouteDependencies,
): RouteDefinition {
  validateDependencies(
    dependencies,
  );

  const authorization =
    dependencies.authorization
    ?? DEFAULT_RESOLVE_AUTHORIZATION;

  return defineRoute({
    id:
      "resolve.create",

    method:
      "POST",

    path:
      "/v1/resolve",

    content:
      "json",

    handler:
      async (
        request:
          RouteRequest,
      ): Promise<Response> => {
        return handleResolve(
          request,
          dependencies,
          authorization,
        );
      },
  });
}


/**
 * Execute the RESOLVE route.
 */
async function handleResolve(
  request:
    RouteRequest,

  dependencies:
    ResolveRouteDependencies,

  authorizationRequirement:
    AuthorizationRequirement,
): Promise<Response> {
  const validated =
    await dependencies.validator.validate(
      request,
      {
        body:
          resolveRequestSchema,
      },
    ) as ValidatedRequest<
      ResolveRequestBody
    >;

  const body =
    validated.body;

  const authentication =
    await dependencies.authenticator.authenticate(
      request.request,
      request.env,
      request.runtime,
    );

  const authorization =
    await dependencies.authorizer.authorize(
      authentication,
      authorizationRequirement,
      request.request,
      request.env,
      request.runtime,
    );

  const context =
    createResolutionContext(
      request,
      body,
      authentication,
      authorization,
    );

  const regime =
    dependencies.regime.inspect(
      context,
    );

  const result =
    await dependencies.resolutions.resolve(
      createResolveCommand(
        body,
        regime,
      ),
    );

  validateResolveResult(
    result,
    regime.context,
  );

  return created(
    {
      resolution:
        result.resolution,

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
          result.resolution.id,
        )}`,
    },
  );
}


/**
 * Create the ApplicationContext carried into the resolution service.
 */
function createResolutionContext(
  request:
    RouteRequest,

  body:
    ResolveRequestBody,

  authentication:
    AuthenticationResult,

  authorization:
    AuthorizationResult,
): ApplicationContext {
  const referenceIds =
    uniqueStrings([
      ...(body.reference
        ?.record_ids
        ?? []),

      ...(body.reference
        ?.state_id
        !== undefined
        ? [
            body.reference.state_id,
          ]
        : []),

      ...(body.reference
        ?.differentiation_id
        !== undefined
        ? [
            body.reference
              .differentiation_id,
          ]
        : []),

      ...(body.reference
        ?.alignment_id
        !== undefined
        ? [
            body.reference
              .alignment_id,
          ]
        : []),
    ]);

  const includedEvidence =
    uniqueStrings([
      ...(body.evidence
        ?.supporting
        ?? []),

      ...(body.evidence
        ?.opposing
        ?? []),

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
          ?? "C2"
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
          "resolution-record",
          "branch-graph",
        ],

      reviewDeclared:
        body.consequence
          ?.review_declared
        ?? false,
    },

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
    ResolveRequestBody["regime"],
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
 * Construct the command accepted by the resolution service.
 */
function createResolveCommand(
  body:
    ResolveRequestBody,

  regime:
    RegimeResult,
): ResolveCommand {
  return deepFreeze({
    context:
      regime.context,

    candidates:
      body.candidates.map(
        candidate => ({
          id:
            candidate.id,

          ...(candidate.type
            !== undefined
            ? {
                type:
                  candidate.type,
              }
            : {}),

          ...(candidate.label
            !== undefined
            ? {
                label:
                  candidate.label,
              }
            : {}),

          ...(candidate.branch_id
            !== undefined
            ? {
                branchId:
                  candidate.branch_id,
              }
            : {}),
        }),
      ),

    conflicts:
      body.conflicts.map(
        conflict => ({
          id:
            conflict.id,

          candidateIds:
            uniqueStrings(
              conflict.candidate_ids,
            ),

          kind:
            conflict.kind,

          ...(conflict.description
            !== undefined
            ? {
                description:
                  conflict.description,
              }
            : {}),
        }),
      ),

    strategy: {
      mode:
        body.strategy.mode,

      criteria:
        body.strategy.criteria.map(
          criterion => ({
            id:
              criterion.id,

            expression:
              criterion.expression,

            required:
              criterion.required,

            ...(criterion.weight
              !== undefined
              ? {
                  weight:
                    criterion.weight,
                }
              : {}),
          }),
        ),

      minimumEvidence:
        body.strategy.minimum_evidence,

      preserveAlternatives:
        body.strategy
          .preserve_alternatives,

      preserveConflicts:
        body.strategy
          .preserve_conflicts,

      allowUnresolved:
        body.strategy
          .allow_unresolved,

      requireReview:
        body.strategy
          .require_review,
    },

    reference: {
      ...(body.reference
        ?.state_id
        !== undefined
        ? {
            stateId:
              body.reference.state_id,
          }
        : {}),

      ...(body.reference
        ?.differentiation_id
        !== undefined
        ? {
            differentiationId:
              body.reference
                .differentiation_id,
          }
        : {}),

      ...(body.reference
        ?.alignment_id
        !== undefined
        ? {
            alignmentId:
              body.reference
                .alignment_id,
          }
        : {}),

      recordIds:
        uniqueStrings(
          body.reference
            ?.record_ids
          ?? [],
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
 * Validate the result returned by the resolution boundary.
 */
function validateResolveResult(
  result:
    ResolveResult,

  context:
    ApplicationContext,
): void {
  validateRequiredString(
    result.resolution.id,
    "resolution.id",
  );

  validateRequiredString(
    result.resolution.resolvedAt,
    "resolution.resolvedAt",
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

  validateResolutionStatus(
    result.resolution.status,
  );

  if (
    result.operation.operator
    !== "RESOLVE"
  ) {
    throw new ResolveRouteConfigurationError(
      "INVALID_RESOLUTION_OPERATOR",
      "Resolution service returned a non-RESOLVE operation.",
    );
  }

  if (
    result.operation.contextId
    !== context.id
  ) {
    throw new ResolveRouteConfigurationError(
      "RESOLUTION_CONTEXT_MISMATCH",
      "Resolution service returned a result for another context.",
    );
  }

  const candidateIds =
    new Set(
      result.resolution
        .candidates
        .map(
          candidate =>
            candidate.candidateId,
        ),
    );

  assertUniqueStrings(
    [...candidateIds],
    "resolution candidate identifiers",
  );

  for (
    const candidate
    of result.resolution.candidates
  ) {
    validateCandidateResolution(
      candidate,
    );
  }

  for (
    const conflict
    of result.resolution.conflicts
  ) {
    validateConflictResolution(
      conflict,
      candidateIds,
    );
  }

  assertDispositionConsistency(
    result.resolution,
    candidateIds,
  );

  if (
    result.resolution.status
    === "resolved"
    && result.resolution
      .unresolvedConflictIds
      .length > 0
  ) {
    throw new ResolveRouteConfigurationError(
      "RESOLVED_WITH_UNRESOLVED_CONFLICTS",
      "A resolved result cannot retain unresolved conflict identifiers.",
    );
  }

  if (
    result.resolution.status
    === "branched"
    && result.resolution
      .branchIds.length === 0
  ) {
    throw new ResolveRouteConfigurationError(
      "BRANCHED_WITHOUT_BRANCHES",
      "A branched resolution must return at least one branch identifier.",
    );
  }

  validateTimestamp(
    result.resolution.resolvedAt,
    "resolution.resolvedAt",
  );
}


/**
 * Validate one candidate disposition.
 */
function validateCandidateResolution(
  candidate:
    CandidateResolution,
): void {
  validateRequiredString(
    candidate.candidateId,
    "candidate.candidateId",
  );

  switch (
    candidate.disposition
  ) {
    case "selected":
    case "reconciled":
    case "preserved":
    case "superseded":
    case "rejected":
    case "deferred":
    case "unresolved":
      break;

    default:
      throw new ResolveRouteConfigurationError(
        "INVALID_CANDIDATE_DISPOSITION",
        "Resolution service returned an unsupported candidate disposition.",
      );
  }

  if (
    candidate.rationale
    !== undefined
  ) {
    validateRequiredString(
      candidate.rationale,
      "candidate.rationale",
    );
  }

  if (
    candidate.resultingBranchId
    !== undefined
  ) {
    validateRequiredString(
      candidate.resultingBranchId,
      "candidate.resultingBranchId",
    );
  }
}


/**
 * Validate one conflict resolution.
 */
function validateConflictResolution(
  conflict:
    ConflictResolution,

  candidateIds:
    ReadonlySet<string>,
): void {
  validateRequiredString(
    conflict.conflictId,
    "conflict.conflictId",
  );

  switch (
    conflict.status
  ) {
    case "resolved":
    case "partially-resolved":
    case "preserved":
    case "deferred":
    case "unresolved":
      break;

    default:
      throw new ResolveRouteConfigurationError(
        "INVALID_CONFLICT_RESOLUTION_STATUS",
        "Resolution service returned an unsupported conflict status.",
      );
  }

  if (
    conflict.candidateIds.length
    < 2
  ) {
    throw new ResolveRouteConfigurationError(
      "INSUFFICIENT_CONFLICT_CANDIDATES",
      "A conflict resolution must reference at least two candidates.",
    );
  }

  assertUniqueStrings(
    conflict.candidateIds,
    "conflict candidate identifiers",
  );

  for (
    const candidateId
    of conflict.candidateIds
  ) {
    if (
      !candidateIds.has(
        candidateId,
      )
    ) {
      throw new ResolveRouteConfigurationError(
        "UNKNOWN_CONFLICT_CANDIDATE",
        `Conflict resolution references unknown candidate ${candidateId}.`,
      );
    }
  }

  if (
    conflict.rationale
    !== undefined
  ) {
    validateRequiredString(
      conflict.rationale,
      "conflict.rationale",
    );
  }
}


/**
 * Validate aggregate disposition collections.
 */
function assertDispositionConsistency(
  resolution:
    ResolveResult["resolution"],

  candidateIds:
    ReadonlySet<string>,
): void {
  const collections = [
    {
      name:
        "selected",

      values:
        resolution
          .selectedCandidateIds,
    },
    {
      name:
        "preserved",

      values:
        resolution
          .preservedCandidateIds,
    },
    {
      name:
        "superseded",

      values:
        resolution
          .supersededCandidateIds,
    },
    {
      name:
        "rejected",

      values:
        resolution
          .rejectedCandidateIds,
    },
  ] as const;

  const ownership =
    new Map<
      string,
      string
    >();

  for (
    const collection
    of collections
  ) {
    assertUniqueStrings(
      collection.values,
      `${collection.name} candidate identifiers`,
    );

    for (
      const candidateId
      of collection.values
    ) {
      if (
        !candidateIds.has(
          candidateId,
        )
      ) {
        throw new ResolveRouteConfigurationError(
          "UNKNOWN_RESOLUTION_CANDIDATE",
          `Resolution category references unknown candidate ${candidateId}.`,
        );
      }

      const existing =
        ownership.get(
          candidateId,
        );

      if (
        existing !== undefined
      ) {
        throw new ResolveRouteConfigurationError(
          "OVERLAPPING_RESOLUTION_DISPOSITIONS",
          `Candidate ${candidateId} appears in both ${existing} and ${collection.name}.`,
        );
      }

      ownership.set(
        candidateId,
        collection.name,
      );
    }
  }
}


function validateResolutionStatus(
  status:
    ResolutionStatus,
): void {
  switch (status) {
    case "resolved":
    case "partially-resolved":
    case "branched":
    case "deferred":
    case "unresolved":
      return;

    default:
      throw new ResolveRouteConfigurationError(
        "INVALID_RESOLUTION_STATUS",
        "Resolution service returned an unsupported status.",
      );
  }
}


/**
 * Validate route dependency assembly.
 */
function validateDependencies(
  dependencies:
    ResolveRouteDependencies,
): void {
  if (
    typeof dependencies
      .validator
      ?.validate
    !== "function"
  ) {
    throw new ResolveRouteConfigurationError(
      "VALIDATOR_UNAVAILABLE",
      "Resolve route requires request validation.",
    );
  }

  if (
    typeof dependencies
      .authenticator
      ?.authenticate
    !== "function"
  ) {
    throw new ResolveRouteConfigurationError(
      "AUTHENTICATOR_UNAVAILABLE",
      "Resolve route requires authentication.",
    );
  }

  if (
    typeof dependencies
      .authorizer
      ?.authorize
    !== "function"
  ) {
    throw new ResolveRouteConfigurationError(
      "AUTHORIZER_UNAVAILABLE",
      "Resolve route requires authorization.",
    );
  }

  if (
    typeof dependencies
      .regime
      ?.inspect
    !== "function"
  ) {
    throw new ResolveRouteConfigurationError(
      "REGIME_MIDDLEWARE_UNAVAILABLE",
      "Resolve route requires regime middleware.",
    );
  }

  if (
    typeof dependencies
      .resolutions
      ?.resolve
    !== "function"
  ) {
    throw new ResolveRouteConfigurationError(
      "RESOLUTION_SERVICE_UNAVAILABLE",
      "Resolve route requires a resolution service.",
    );
  }
}


/**
 * Validate evidence collection separation within the request schema.
 */
function validateEvidenceCollections(
  evidence:
    ResolveRequestBody["evidence"],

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
    throw new ResolveRouteConfigurationError(
      "INVALID_RESOLVE_RESULT",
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
    throw new ResolveRouteConfigurationError(
      "INVALID_RESOLVE_RESULT",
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
    ).size
    !== values.length
  ) {
    throw new ResolveRouteConfigurationError(
      "DUPLICATE_RESOLUTION_VALUE",
      `Resolution service returned duplicate ${label}.`,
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
 * Route assembly or resolution-service output failure.
 *
 * This is not:
 *
 *   - invalid caller input;
 *   - failed authentication;
 *   - authority denial;
 *   - OpenRisk gating;
 *   - candidate rejection;
 *   - partial resolution;
 *   - deferred resolution;
 *   - unresolved conflict;
 *   - a preserved branch;
 *   - an inconclusive structural result.
 */
export class ResolveRouteConfigurationError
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
      "ResolveRouteConfigurationError";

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
