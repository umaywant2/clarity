/**
 * NIMMS / SAI
 * EVALUATE route.
 *
 * POST /v1/evaluate
 *
 * EVALUATE applies a declared evaluation contract to one or more
 * structural candidates.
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
 *   evaluation service
 *       ↓
 *   OpenRisk gate
 *       ↓
 *   deterministic evaluator / sandbox
 *       ↓
 *   evaluation record
 *       ↓
 *   OpenData lineage write
 *       ↓
 *   HTTP 201
 *
 * This route MUST NOT:
 *
 *   - allow a candidate to define its own evaluator;
 *   - allow a candidate to rewrite the objective;
 *   - silently alter the baseline or test set;
 *   - manufacture evidence;
 *   - treat a score as truth;
 *   - treat acceptance as stabilization;
 *   - treat rejection as deletion;
 *   - execute an accepted candidate;
 *   - conceal failed checks or disqualifiers;
 *   - collapse inconclusive results into acceptance or rejection;
 *   - invoke a model unless the evaluation contract explicitly names
 *     an optional model-backed evaluator;
 *   - allow model output to become the final evaluator;
 *   - write persistence directly;
 *   - silently change objective or regime.
 *
 * Core invariants:
 *
 *   evaluated      != true
 *   score          != authority
 *   accepted       != stabilized
 *   accepted       != executed
 *   rejected       != erased
 *   inconclusive   != failed
 *   evaluator      != candidate
 *   model judgment != final evaluation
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
 * This should move into:
 *
 *   src/api/schemas/evaluation.schema.ts
 *
 * when the canonical evaluation schema is implemented.
 *
 * Canonical evaluation contracts will eventually live under:
 *
 *   src/evaluation/evaluator.ts
 *   src/evaluation/sandbox.ts
 *   src/sai/contracts/evaluation-contract.ts
 */
export const evaluateRequestSchema =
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

                branch_id:
                  z
                    .string()
                    .trim()
                    .min(1)
                    .max(256)
                    .optional(),

                source_operation_id:
                  z
                    .string()
                    .trim()
                    .min(1)
                    .max(256)
                    .optional(),
              })
              .strict(),
          )
          .min(1)
          .max(256),

      contract:
        z
          .object({
            id:
              z
                .string()
                .trim()
                .min(1)
                .max(256),

            evaluator_id:
              z
                .string()
                .trim()
                .min(1)
                .max(256),

            evaluator_type:
              z
                .enum([
                  "deterministic",
                  "human",
                  "institutional",
                  "hybrid",
                  "model-assisted",
                ])
                .default(
                  "deterministic",
                ),

            baseline_id:
              z
                .string()
                .trim()
                .min(1)
                .max(256)
                .optional(),

            test_set_ids:
              z
                .array(
                  z
                    .string()
                    .trim()
                    .min(1)
                    .max(256),
                )
                .max(1_000)
                .default([]),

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
                          .default(true),

                      weight:
                        z
                          .number()
                          .finite()
                          .positive()
                          .max(1_000)
                          .optional(),

                      threshold:
                        z
                          .number()
                          .finite()
                          .optional(),
                    })
                    .strict(),
                )
                .min(1)
                .max(256),

            disqualifiers:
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
                    })
                    .strict(),
                )
                .max(256)
                .default([]),

            acceptance:
              z
                .object({
                  mode:
                    z
                      .enum([
                        "all-required",
                        "weighted",
                        "threshold",
                      ])
                      .default(
                        "all-required",
                      ),

                  minimum_score:
                    z
                      .number()
                      .finite()
                      .optional(),

                  minimum_evidence:
                    z
                      .number()
                      .int()
                      .min(0)
                      .max(10_000)
                      .default(1),

                  allow_unknowns:
                    z
                      .boolean()
                      .default(true),

                  allow_conflicts:
                    z
                      .boolean()
                      .default(true),
                })
                .strict()
                .default({
                  mode:
                    "all-required",

                  minimum_evidence:
                    1,

                  allow_unknowns:
                    true,

                  allow_conflicts:
                    true,
                }),

            immutable:
              z
                .boolean()
                .default(true),
          })
          .strict(),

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
                .max(1_000)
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
                .max(1_000)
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
                .max(1_000)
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
                    z.number().finite(),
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
                  "evaluation-record",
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
        validateUniqueCollection(
          value.candidates.map(
            candidate =>
              candidate.id,
          ),
          [
            "candidates",
          ],
          "Evaluation candidates must be unique.",
          context,
        );

        validateUniqueCollection(
          value.contract.criteria.map(
            criterion =>
              criterion.id,
          ),
          [
            "contract",
            "criteria",
          ],
          "Evaluation criterion identifiers must be unique.",
          context,
        );

        validateUniqueCollection(
          value.contract.disqualifiers.map(
            disqualifier =>
              disqualifier.id,
          ),
          [
            "contract",
            "disqualifiers",
          ],
          "Evaluation disqualifier identifiers must be unique.",
          context,
        );

        validateUniqueCollection(
          value.contract.test_set_ids,
          [
            "contract",
            "test_set_ids",
          ],
          "Evaluation test-set identifiers must be unique.",
          context,
        );

        if (
          value.contract.acceptance.mode
          !== "all-required"
          && value.contract.acceptance
            .minimum_score
          === undefined
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "contract",
              "acceptance",
              "minimum_score",
            ],

            message:
              "Weighted and threshold acceptance require a minimum score.",
          });
        }

        if (
          value.contract.evaluator_type
          === "model-assisted"
          && !value.contract.immutable
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "contract",
              "immutable",
            ],

            message:
              "A model-assisted evaluation contract must remain immutable during evaluation.",
          });
        }

        if (
          !value.contract.immutable
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "contract",
              "immutable",
            ],

            message:
              "The evaluation contract must be immutable during the evaluation operation.",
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
export type EvaluateRequestBody =
  z.infer<
    typeof evaluateRequestSchema
  >;


/**
 * Candidate submitted for evaluation.
 */
export interface EvaluationCandidate {
  readonly id:
    string;

  readonly type?:
    string;

  readonly branchId?:
    string;

  readonly sourceOperationId?:
    string;
}


/**
 * One declared evaluation criterion.
 */
export interface EvaluationCriterion {
  readonly id:
    string;

  readonly expression:
    string;

  readonly required:
    boolean;

  readonly weight?:
    number;

  readonly threshold?:
    number;
}


/**
 * One declared disqualifier.
 */
export interface EvaluationDisqualifier {
  readonly id:
    string;

  readonly expression:
    string;
}


/**
 * Acceptance policy fixed before evaluation.
 */
export interface EvaluationAcceptance {
  readonly mode:
    | "all-required"
    | "weighted"
    | "threshold";

  readonly minimumScore?:
    number;

  readonly minimumEvidence:
    number;

  readonly allowUnknowns:
    boolean;

  readonly allowConflicts:
    boolean;
}


/**
 * Immutable evaluation contract.
 */
export interface EvaluationContract {
  readonly id:
    string;

  readonly evaluatorId:
    string;

  readonly evaluatorType:
    | "deterministic"
    | "human"
    | "institutional"
    | "hybrid"
    | "model-assisted";

  readonly baselineId?:
    string;

  readonly testSetIds:
    readonly string[];

  readonly criteria:
    readonly EvaluationCriterion[];

  readonly disqualifiers:
    readonly EvaluationDisqualifier[];

  readonly acceptance:
    EvaluationAcceptance;

  readonly immutable:
    true;
}


/**
 * Evidence submitted for evaluation.
 */
export interface EvaluationEvidence {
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
 * Command submitted to the evaluation service.
 */
export interface EvaluateCommand {
  readonly context:
    ApplicationContext;

  readonly candidates:
    readonly EvaluationCandidate[];

  readonly contract:
    EvaluationContract;

  readonly evidence:
    EvaluationEvidence;

  readonly labels:
    readonly string[];
}


/**
 * Overall candidate evaluation outcome.
 *
 * These are structural outcomes, not HTTP failures.
 */
export type EvaluationStatus =
  | "accepted"
  | "rejected"
  | "inconclusive"
  | "disqualified"
  | "not-evaluated";


/**
 * Criterion-level result.
 */
export type CriterionEvaluationStatus =
  | "satisfied"
  | "violated"
  | "unknown"
  | "not-evaluated";


export interface CriterionEvaluation {
  readonly criterionId:
    string;

  readonly status:
    CriterionEvaluationStatus;

  readonly score?:
    number;

  readonly evidence:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly unknowns:
    readonly string[];
}


/**
 * Disqualifier-level result.
 */
export interface DisqualifierEvaluation {
  readonly disqualifierId:
    string;

  readonly triggered:
    boolean;

  readonly evidence:
    readonly string[];
}


/**
 * Evaluation of one candidate.
 */
export interface CandidateEvaluation {
  readonly candidateId:
    string;

  readonly status:
    EvaluationStatus;

  readonly score?:
    number;

  readonly criteria:
    readonly CriterionEvaluation[];

  readonly disqualifiers:
    readonly DisqualifierEvaluation[];

  readonly supportingEvidence:
    readonly string[];

  readonly opposingEvidence:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly rationale?:
    string;
}


/**
 * Result returned by EVALUATE plus OpenData.
 */
export interface EvaluateResult {
  readonly evaluation: {
    readonly id:
      string;

    readonly contractId:
      string;

    readonly evaluatorId:
      string;

    readonly evaluatorType:
      EvaluationContract["evaluatorType"];

    readonly baselineId?:
      string;

    readonly testSetIds:
      readonly string[];

    readonly candidates:
      readonly CandidateEvaluation[];

    readonly acceptedCandidateIds:
      readonly string[];

    readonly rejectedCandidateIds:
      readonly string[];

    readonly inconclusiveCandidateIds:
      readonly string[];

    readonly disqualifiedCandidateIds:
      readonly string[];

    readonly evaluatedAt:
      string;
  };

  readonly operation: {
    readonly id:
      string;

    readonly operator:
      "EVALUATE";

    readonly contextId:
      string;
  };

  readonly lineage: {
    readonly recordId:
      string;

    readonly candidateIds:
      readonly string[];

    readonly contractId:
      string;
  };
}


/**
 * Evaluation boundary implemented by deterministic evaluators,
 * sandboxing, OpenRisk, and OpenData.
 *
 * A model-assisted evaluator may contribute generated material, but
 * the service remains responsible for the final attributable result.
 */
export interface EvaluationService {
  evaluate(
    command:
      EvaluateCommand,
  ): Promise<EvaluateResult>;
}


/**
 * Route dependencies.
 */
export interface EvaluateRouteDependencies {
  readonly validator:
    RequestValidator;

  readonly authenticator:
    Authenticator;

  readonly authorizer:
    Authorizer;

  readonly regime:
    RegimeMiddleware;

  readonly evaluations:
    EvaluationService;

  readonly authorization?:
    AuthorizationRequirement;
}


/**
 * Default authority required for POST /v1/evaluate.
 */
export const DEFAULT_EVALUATE_AUTHORIZATION:
  AuthorizationRequirement =
  Object.freeze({
    id:
      "evaluate.create",

    authenticated:
      true,

    scopes:
      Object.freeze([
        "evaluate:create",
      ]),

    scopeMode:
      "all",
  });


/**
 * Build POST /v1/evaluate.
 */
export function createEvaluateRoute(
  dependencies:
    EvaluateRouteDependencies,
): RouteDefinition {
  validateDependencies(
    dependencies,
  );

  const authorization =
    dependencies.authorization
    ?? DEFAULT_EVALUATE_AUTHORIZATION;

  return defineRoute({
    id:
      "evaluate.create",

    method:
      "POST",

    path:
      "/v1/evaluate",

    content:
      "json",

    handler:
      async (
        request:
          RouteRequest,
      ): Promise<Response> => {
        return handleEvaluate(
          request,
          dependencies,
          authorization,
        );
      },
  });
}


/**
 * Execute the EVALUATE route.
 */
async function handleEvaluate(
  request:
    RouteRequest,

  dependencies:
    EvaluateRouteDependencies,

  authorizationRequirement:
    AuthorizationRequirement,
): Promise<Response> {
  const validated =
    await dependencies.validator.validate(
      request,
      {
        body:
          evaluateRequestSchema,
      },
    ) as ValidatedRequest<
      EvaluateRequestBody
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
    createEvaluationContext(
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
    await dependencies.evaluations.evaluate(
      createEvaluateCommand(
        body,
        regime,
      ),
    );

  validateEvaluateResult(
    result,
    regime.context,
    body,
  );

  return created(
    {
      evaluation:
        result.evaluation,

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
          result.evaluation.id,
        )}`,
    },
  );
}


/**
 * Create the ApplicationContext carried into the evaluation service.
 */
function createEvaluationContext(
  request:
    RouteRequest,

  body:
    EvaluateRequestBody,

  authentication:
    AuthenticationResult,

  authorization:
    AuthorizationResult,
): ApplicationContext {
  const contractReferences =
    uniqueStrings([
      body.contract.id,
      body.contract.evaluator_id,
      ...body.contract.test_set_ids,

      ...(body.contract.baseline_id
        !== undefined
        ? [
            body.contract.baseline_id,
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

      ...contractReferences,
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
          "evaluation-record",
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
    EvaluateRequestBody["regime"],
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
 * Construct the command accepted by the evaluation service.
 */
function createEvaluateCommand(
  body:
    EvaluateRequestBody,

  regime:
    RegimeResult,
): EvaluateCommand {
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

          ...(candidate.branch_id
            !== undefined
            ? {
                branchId:
                  candidate.branch_id,
              }
            : {}),

          ...(candidate.source_operation_id
            !== undefined
            ? {
                sourceOperationId:
                  candidate.source_operation_id,
              }
            : {}),
        }),
      ),

    contract: {
      id:
        body.contract.id,

      evaluatorId:
        body.contract.evaluator_id,

      evaluatorType:
        body.contract.evaluator_type,

      ...(body.contract.baseline_id
        !== undefined
        ? {
            baselineId:
              body.contract.baseline_id,
          }
        : {}),

      testSetIds:
        uniqueStrings(
          body.contract.test_set_ids,
        ),

      criteria:
        body.contract.criteria.map(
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

            ...(criterion.threshold
              !== undefined
              ? {
                  threshold:
                    criterion.threshold,
                }
              : {}),
          }),
        ),

      disqualifiers:
        body.contract.disqualifiers.map(
          disqualifier => ({
            id:
              disqualifier.id,

            expression:
              disqualifier.expression,
          }),
        ),

      acceptance: {
        mode:
          body.contract.acceptance.mode,

        ...(body.contract.acceptance
          .minimum_score
          !== undefined
          ? {
              minimumScore:
                body.contract.acceptance
                  .minimum_score,
            }
          : {}),

        minimumEvidence:
          body.contract.acceptance
            .minimum_evidence,

        allowUnknowns:
          body.contract.acceptance
            .allow_unknowns,

        allowConflicts:
          body.contract.acceptance
            .allow_conflicts,
      },

      immutable:
        true as const,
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
 * Validate the result returned by the evaluation boundary.
 */
function validateEvaluateResult(
  result:
    EvaluateResult,

  context:
    ApplicationContext,

  request:
    EvaluateRequestBody,
): void {
  validateRequiredString(
    result.evaluation.id,
    "evaluation.id",
  );

  validateRequiredString(
    result.evaluation.contractId,
    "evaluation.contractId",
  );

  validateRequiredString(
    result.evaluation.evaluatorId,
    "evaluation.evaluatorId",
  );

  validateRequiredString(
    result.evaluation.evaluatedAt,
    "evaluation.evaluatedAt",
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
    result.operation.operator
    !== "EVALUATE"
  ) {
    throw new EvaluateRouteConfigurationError(
      "INVALID_EVALUATION_OPERATOR",
      "Evaluation service returned a non-EVALUATE operation.",
    );
  }

  if (
    result.operation.contextId
    !== context.id
  ) {
    throw new EvaluateRouteConfigurationError(
      "EVALUATION_CONTEXT_MISMATCH",
      "Evaluation service returned a result for another context.",
    );
  }

  if (
    result.evaluation.contractId
    !== request.contract.id
  ) {
    throw new EvaluateRouteConfigurationError(
      "EVALUATION_CONTRACT_MISMATCH",
      "Evaluation service returned another evaluation contract.",
    );
  }

  if (
    result.evaluation.evaluatorId
    !== request.contract.evaluator_id
  ) {
    throw new EvaluateRouteConfigurationError(
      "EVALUATOR_MISMATCH",
      "Evaluation service returned another evaluator.",
    );
  }

  if (
    result.evaluation.evaluatorType
    !== request.contract.evaluator_type
  ) {
    throw new EvaluateRouteConfigurationError(
      "EVALUATOR_TYPE_MISMATCH",
      "Evaluation service returned another evaluator type.",
    );
  }

  const requestedCandidateIds =
    new Set(
      request.candidates.map(
        candidate =>
          candidate.id,
      ),
    );

  assertUniqueStrings(
    result.evaluation.candidates.map(
      candidate =>
        candidate.candidateId,
    ),
    "candidate evaluation identifiers",
  );

  for (
    const candidate
    of result.evaluation.candidates
  ) {
    if (
      !requestedCandidateIds.has(
        candidate.candidateId,
      )
    ) {
      throw new EvaluateRouteConfigurationError(
        "UNKNOWN_EVALUATED_CANDIDATE",
        `Evaluation returned unknown candidate ${candidate.candidateId}.`,
      );
    }

    validateCandidateEvaluation(
      candidate,
      request,
    );
  }

  assertDispositionConsistency(
    result.evaluation,
    requestedCandidateIds,
  );

  if (
    result.lineage.contractId
    !== result.evaluation.contractId
  ) {
    throw new EvaluateRouteConfigurationError(
      "EVALUATION_LINEAGE_CONTRACT_MISMATCH",
      "Evaluation lineage references another contract.",
    );
  }

  assertSameIdentifierSet(
    result.lineage.candidateIds,
    result.evaluation.candidates.map(
      candidate =>
        candidate.candidateId,
    ),
    "Evaluation lineage candidates do not match evaluated candidates.",
  );

  validateTimestamp(
    result.evaluation.evaluatedAt,
    "evaluation.evaluatedAt",
  );
}


/**
 * Validate one candidate evaluation.
 */
function validateCandidateEvaluation(
  evaluation:
    CandidateEvaluation,

  request:
    EvaluateRequestBody,
): void {
  validateRequiredString(
    evaluation.candidateId,
    "candidate.candidateId",
  );

  validateEvaluationStatus(
    evaluation.status,
  );

  if (
    evaluation.score !== undefined
    && !Number.isFinite(
      evaluation.score,
    )
  ) {
    throw new EvaluateRouteConfigurationError(
      "INVALID_EVALUATION_SCORE",
      "Evaluation service returned a non-finite score.",
    );
  }

  const criterionIds =
    new Set(
      request.contract.criteria.map(
        criterion =>
          criterion.id,
      ),
    );

  const disqualifierIds =
    new Set(
      request.contract.disqualifiers.map(
        disqualifier =>
          disqualifier.id,
      ),
    );

  assertUniqueStrings(
    evaluation.criteria.map(
      criterion =>
        criterion.criterionId,
    ),
    "criterion evaluation identifiers",
  );

  assertUniqueStrings(
    evaluation.disqualifiers.map(
      disqualifier =>
        disqualifier.disqualifierId,
    ),
    "disqualifier evaluation identifiers",
  );

  for (
    const criterion
    of evaluation.criteria
  ) {
    if (
      !criterionIds.has(
        criterion.criterionId,
      )
    ) {
      throw new EvaluateRouteConfigurationError(
        "UNKNOWN_EVALUATION_CRITERION",
        `Evaluation references unknown criterion ${criterion.criterionId}.`,
      );
    }

    validateCriterionEvaluation(
      criterion,
    );
  }

  for (
    const disqualifier
    of evaluation.disqualifiers
  ) {
    if (
      !disqualifierIds.has(
        disqualifier.disqualifierId,
      )
    ) {
      throw new EvaluateRouteConfigurationError(
        "UNKNOWN_EVALUATION_DISQUALIFIER",
        `Evaluation references unknown disqualifier ${disqualifier.disqualifierId}.`,
      );
    }

    assertUniqueStrings(
      disqualifier.evidence,
      "disqualifier evidence identifiers",
    );
  }

  assertNoOverlap(
    evaluation.supportingEvidence,
    evaluation.opposingEvidence,
    "Candidate evaluation returned evidence as both supporting and opposing.",
  );

  if (
    evaluation.status
    === "accepted"
    && evaluation.disqualifiers.some(
      disqualifier =>
        disqualifier.triggered,
    )
  ) {
    throw new EvaluateRouteConfigurationError(
      "ACCEPTED_DISQUALIFIED_CANDIDATE",
      "An accepted candidate cannot have a triggered disqualifier.",
    );
  }
}


/**
 * Validate one criterion result.
 */
function validateCriterionEvaluation(
  criterion:
    CriterionEvaluation,
): void {
  validateRequiredString(
    criterion.criterionId,
    "criterion.criterionId",
  );

  switch (
    criterion.status
  ) {
    case "satisfied":
    case "violated":
    case "unknown":
    case "not-evaluated":
      break;

    default:
      throw new EvaluateRouteConfigurationError(
        "INVALID_CRITERION_STATUS",
        "Evaluation service returned an unsupported criterion status.",
      );
  }

  if (
    criterion.score !== undefined
    && !Number.isFinite(
      criterion.score,
    )
  ) {
    throw new EvaluateRouteConfigurationError(
      "INVALID_CRITERION_SCORE",
      "Evaluation service returned a non-finite criterion score.",
    );
  }

  assertNoOverlap(
    criterion.evidence,
    criterion.conflicts,
    "Criterion evaluation returned the same identifier as evidence and conflict.",
  );
}


/**
 * Validate aggregate evaluation classifications.
 */
function assertDispositionConsistency(
  evaluation:
    EvaluateResult["evaluation"],

  candidateIds:
    ReadonlySet<string>,
): void {
  const collections = [
    {
      name:
        "accepted",

      values:
        evaluation.acceptedCandidateIds,
    },
    {
      name:
        "rejected",

      values:
        evaluation.rejectedCandidateIds,
    },
    {
      name:
        "inconclusive",

      values:
        evaluation.inconclusiveCandidateIds,
    },
    {
      name:
        "disqualified",

      values:
        evaluation.disqualifiedCandidateIds,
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
        throw new EvaluateRouteConfigurationError(
          "UNKNOWN_EVALUATION_CANDIDATE",
          `Evaluation classification references unknown candidate ${candidateId}.`,
        );
      }

      const existing =
        ownership.get(
          candidateId,
        );

      if (
        existing !== undefined
      ) {
        throw new EvaluateRouteConfigurationError(
          "OVERLAPPING_EVALUATION_CLASSIFICATIONS",
          `Candidate ${candidateId} appears in both ${existing} and ${collection.name}.`,
        );
      }

      ownership.set(
        candidateId,
        collection.name,
      );
    }
  }

  for (
    const candidate
    of evaluation.candidates
  ) {
    if (
      candidate.status
      === "not-evaluated"
  ) {
      continue;
    }

    const expected =
      candidate.status;

    const actual =
      ownership.get(
        candidate.candidateId,
      );

    if (
      actual !== expected
    ) {
      throw new EvaluateRouteConfigurationError(
        "EVALUATION_CLASSIFICATION_MISMATCH",
        `Candidate ${candidate.candidateId} status does not match its aggregate classification.`,
      );
    }
  }
}


function validateEvaluationStatus(
  status:
    EvaluationStatus,
): void {
  switch (status) {
    case "accepted":
    case "rejected":
    case "inconclusive":
    case "disqualified":
    case "not-evaluated":
      return;

    default:
      throw new EvaluateRouteConfigurationError(
        "INVALID_EVALUATION_STATUS",
        "Evaluation service returned an unsupported status.",
      );
  }
}


/**
 * Validate route dependency assembly.
 */
function validateDependencies(
  dependencies:
    EvaluateRouteDependencies,
): void {
  if (
    typeof dependencies.validator
      ?.validate
    !== "function"
  ) {
    throw new EvaluateRouteConfigurationError(
      "VALIDATOR_UNAVAILABLE",
      "Evaluate route requires request validation.",
    );
  }

  if (
    typeof dependencies.authenticator
      ?.authenticate
    !== "function"
  ) {
    throw new EvaluateRouteConfigurationError(
      "AUTHENTICATOR_UNAVAILABLE",
      "Evaluate route requires authentication.",
    );
  }

  if (
    typeof dependencies.authorizer
      ?.authorize
    !== "function"
  ) {
    throw new EvaluateRouteConfigurationError(
      "AUTHORIZER_UNAVAILABLE",
      "Evaluate route requires authorization.",
    );
  }

  if (
    typeof dependencies.regime
      ?.inspect
    !== "function"
  ) {
    throw new EvaluateRouteConfigurationError(
      "REGIME_MIDDLEWARE_UNAVAILABLE",
      "Evaluate route requires regime middleware.",
    );
  }

  if (
    typeof dependencies.evaluations
      ?.evaluate
    !== "function"
  ) {
    throw new EvaluateRouteConfigurationError(
      "EVALUATION_SERVICE_UNAVAILABLE",
      "Evaluate route requires an evaluation service.",
    );
  }
}


/**
 * Validate evidence classification separation.
 */
function validateEvidenceCollections(
  evidence:
    EvaluateRequestBody["evidence"],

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


function assertSameIdentifierSet(
  first:
    readonly string[],

  second:
    readonly string[],

  message:
    string,
): void {
  assertUniqueStrings(
    first,
    "lineage candidate identifiers",
  );

  assertUniqueStrings(
    second,
    "evaluated candidate identifiers",
  );

  const firstSet =
    new Set(
      first,
    );

  if (
    first.length !== second.length
    || second.some(
      value =>
        !firstSet.has(
          value,
        ),
    )
  ) {
    throw new EvaluateRouteConfigurationError(
      "EVALUATION_IDENTIFIER_SET_MISMATCH",
      message,
    );
  }
}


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
    throw new EvaluateRouteConfigurationError(
      "EVALUATION_EVIDENCE_CONFLICT",
      `${message} Conflicting identifier: ${overlap}`,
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
    throw new EvaluateRouteConfigurationError(
      "INVALID_EVALUATE_RESULT",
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
    throw new EvaluateRouteConfigurationError(
      "INVALID_EVALUATE_RESULT",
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
    throw new EvaluateRouteConfigurationError(
      "DUPLICATE_EVALUATION_VALUE",
      `Evaluation service returned duplicate ${label}.`,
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
 * Route assembly or evaluation-service output failure.
 *
 * This is not:
 *
 *   - invalid caller input;
 *   - failed authentication;
 *   - authority denial;
 *   - OpenRisk gating;
 *   - candidate rejection;
 *   - disqualification;
 *   - an inconclusive result;
 *   - a violated criterion;
 *   - insufficient evidence;
 *   - an unevaluated candidate.
 */
export class EvaluateRouteConfigurationError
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
      "EvaluateRouteConfigurationError";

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
