/**
 * NIMMS / SAI
 * PROPOSE route.
 *
 * POST /v1/propose
 *
 * PROPOSE creates one or more attributable structural candidates for
 * later evaluation, differentiation, resolution, or stabilization.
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
 *   proposal service
 *       ↓
 *   OpenRisk gate
 *       ↓
 *   bounded candidate generation
 *       ↓
 *   proposal record
 *       ↓
 *   OpenData lineage write
 *       ↓
 *   HTTP 201
 *
 * This route MUST NOT:
 *
 *   - treat a proposal as truth;
 *   - treat a generated candidate as verified evidence;
 *   - evaluate or accept its own candidates;
 *   - stabilize a candidate;
 *   - execute a candidate;
 *   - grant a candidate authority;
 *   - silently broaden the objective;
 *   - silently alter constraints;
 *   - conceal assumptions, unknowns, conflicts, or dependencies;
 *   - manufacture source evidence;
 *   - overwrite earlier proposals;
 *   - require a probabilistic model;
 *   - allow model output to write canonical memory directly;
 *   - write persistence directly;
 *   - silently change objective or regime.
 *
 * Core invariants:
 *
 *   proposed       != accepted
 *   generated      != observed
 *   plausible      != true
 *   candidate      != action
 *   candidate      != authority
 *   ranked         != evaluated
 *   model output   != canonical state
 *   no candidates  != runtime failure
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
 *   src/api/schemas/proposal.schema.ts
 *
 * when the canonical proposal schema is implemented.
 *
 * Canonical proposal contracts will eventually live under:
 *
 *   src/sai/contracts/candidate.ts
 *   src/reasoning/planner.ts
 *   src/evaluation/sandbox.ts
 */
export const proposeRequestSchema =
  z
    .object({
      proposal:
        z
          .object({
            kind:
              z
                .enum([
                  "plan",
                  "relation",
                  "state",
                  "decision",
                  "interpretation",
                  "configuration",
                  "workflow",
                  "hypothesis",
                  "custom",
                ]),

            requested_count:
              z
                .number()
                .int()
                .min(1)
                .max(64)
                .default(1),

            generation_mode:
              z
                .enum([
                  "deterministic",
                  "template",
                  "search",
                  "human-supplied",
                  "model-assisted",
                ])
                .default(
                  "deterministic",
                ),

            template_id:
              z
                .string()
                .trim()
                .min(1)
                .max(256)
                .optional(),

            model_adapter:
              z
                .string()
                .trim()
                .min(1)
                .max(256)
                .optional(),

            preserve_alternatives:
              z
                .boolean()
                .default(true),

            allow_empty:
              z
                .boolean()
                .default(true),
          })
          .strict(),

      inputs:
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

                role:
                  z
                    .enum([
                      "source",
                      "baseline",
                      "constraint",
                      "reference",
                      "example",
                      "counterstate",
                      "context",
                    ]),

                required:
                  z
                    .boolean()
                    .default(true),
              })
              .strict(),
          )
          .max(1_000)
          .default([]),

      constraints:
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

                kind:
                  z
                    .enum([
                      "required",
                      "prohibited",
                      "boundary",
                      "preference",
                      "resource",
                      "temporal",
                      "authority",
                      "consequence",
                    ]),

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
              })
              .strict(),
          )
          .max(256)
          .default([]),

      assumptions:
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

                statement:
                  z
                    .string()
                    .trim()
                    .min(1)
                    .max(4_096),

                status:
                  z
                    .enum([
                      "declared",
                      "supported",
                      "contested",
                      "unknown",
                    ])
                    .default(
                      "declared",
                    ),

                evidence_ids:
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
              .strict(),
          )
          .max(256)
          .default([]),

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
                  "proposal-record",
                  "candidate-graph",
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
          value.inputs.map(
            input =>
              input.id,
          ),
          [
            "inputs",
          ],
          "Proposal input identifiers must be unique.",
          context,
        );

        validateUniqueCollection(
          value.constraints.map(
            constraint =>
              constraint.id,
          ),
          [
            "constraints",
          ],
          "Proposal constraint identifiers must be unique.",
          context,
        );

        validateUniqueCollection(
          value.assumptions.map(
            assumption =>
              assumption.id,
          ),
          [
            "assumptions",
          ],
          "Proposal assumption identifiers must be unique.",
          context,
        );

        if (
          value.proposal.generation_mode
          === "template"
          && value.proposal.template_id
          === undefined
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "proposal",
              "template_id",
            ],

            message:
              "Template generation requires a template identifier.",
          });
        }

        if (
          value.proposal.generation_mode
          === "model-assisted"
          && value.proposal.model_adapter
          === undefined
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "proposal",
              "model_adapter",
            ],

            message:
              "Model-assisted generation requires an explicit model adapter.",
          });
        }

        if (
          value.proposal.generation_mode
          !== "model-assisted"
          && value.proposal.model_adapter
          !== undefined
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "proposal",
              "model_adapter",
            ],

            message:
              "A model adapter may be declared only for model-assisted generation.",
          });
        }

        for (
          const [
            assumptionIndex,
            assumption,
          ]
          of value.assumptions.entries()
        ) {
          validateUniqueCollection(
            assumption.evidence_ids,
            [
              "assumptions",
              assumptionIndex,
              "evidence_ids",
            ],
            "Assumption evidence identifiers must be unique.",
            context,
          );

          if (
            assumption.status
            === "supported"
            && assumption.evidence_ids.length
            === 0
          ) {
            context.addIssue({
              code:
                z.ZodIssueCode.custom,

              path: [
                "assumptions",
                assumptionIndex,
                "evidence_ids",
              ],

              message:
                "A supported assumption requires attributable evidence.",
            });
          }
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
export type ProposeRequestBody =
  z.infer<
    typeof proposeRequestSchema
  >;


/**
 * Input made available to candidate generation.
 */
export interface ProposalInput {
  readonly id:
    string;

  readonly type?:
    string;

  readonly role:
    | "source"
    | "baseline"
    | "constraint"
    | "reference"
    | "example"
    | "counterstate"
    | "context";

  readonly required:
    boolean;
}


/**
 * Constraint applied to candidate generation.
 */
export interface ProposalConstraint {
  readonly id:
    string;

  readonly kind:
    | "required"
    | "prohibited"
    | "boundary"
    | "preference"
    | "resource"
    | "temporal"
    | "authority"
    | "consequence";

  readonly expression:
    string;

  readonly required:
    boolean;

  readonly weight?:
    number;
}


/**
 * Assumption preserved by the proposal record.
 */
export interface ProposalAssumption {
  readonly id:
    string;

  readonly statement:
    string;

  readonly status:
    | "declared"
    | "supported"
    | "contested"
    | "unknown";

  readonly evidenceIds:
    readonly string[];
}


/**
 * Candidate-generation policy.
 */
export interface ProposalSpecification {
  readonly kind:
    | "plan"
    | "relation"
    | "state"
    | "decision"
    | "interpretation"
    | "configuration"
    | "workflow"
    | "hypothesis"
    | "custom";

  readonly requestedCount:
    number;

  readonly generationMode:
    | "deterministic"
    | "template"
    | "search"
    | "human-supplied"
    | "model-assisted";

  readonly templateId?:
    string;

  readonly modelAdapter?:
    string;

  readonly preserveAlternatives:
    boolean;

  readonly allowEmpty:
    boolean;
}


/**
 * Evidence submitted for proposal generation.
 */
export interface ProposalEvidence {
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
 * Command submitted to the proposal service.
 */
export interface ProposeCommand {
  readonly context:
    ApplicationContext;

  readonly specification:
    ProposalSpecification;

  readonly inputs:
    readonly ProposalInput[];

  readonly constraints:
    readonly ProposalConstraint[];

  readonly assumptions:
    readonly ProposalAssumption[];

  readonly evidence:
    ProposalEvidence;

  readonly labels:
    readonly string[];
}


/**
 * Proposal-level status.
 *
 * `empty` is a valid result when the request permits no candidate to
 * be generated from the declared evidence and constraints.
 */
export type ProposalStatus =
  | "proposed"
  | "partially-proposed"
  | "empty"
  | "inconclusive";


/**
 * One generated structural candidate.
 *
 * `content` remains opaque at the route boundary. Its canonical schema
 * is determined by the candidate type and later validation contracts.
 */
export interface ProposedCandidate {
  readonly id:
    string;

  readonly kind:
    ProposalSpecification["kind"];

  readonly epistemicStatus:
    "generated";

  readonly generationMode:
    ProposalSpecification["generationMode"];

  readonly content:
    unknown;

  readonly sourceInputIds:
    readonly string[];

  readonly satisfiedConstraintIds:
    readonly string[];

  readonly unsatisfiedConstraintIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly evidenceIds:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly branchId?:
    string;

  readonly model?: {
    readonly adapter:
      string;

    readonly outputId:
      string;
  };
}


/**
 * Result returned by PROPOSE plus OpenData.
 */
export interface ProposeResult {
  readonly proposal: {
    readonly id:
      string;

    readonly status:
      ProposalStatus;

    readonly kind:
      ProposalSpecification["kind"];

    readonly generationMode:
      ProposalSpecification["generationMode"];

    readonly requestedCount:
      number;

    readonly candidates:
      readonly ProposedCandidate[];

    readonly preservedAlternativeIds:
      readonly string[];

    readonly conflicts:
      readonly string[];

    readonly unknowns:
      readonly string[];

    readonly proposedAt:
      string;
  };

  readonly operation: {
    readonly id:
      string;

    readonly operator:
      "PROPOSE";

    readonly contextId:
      string;
  };

  readonly lineage: {
    readonly recordId:
      string;

    readonly candidateIds:
      readonly string[];

    readonly inputIds:
      readonly string[];
  };
}


/**
 * Proposal boundary implemented by deterministic planners, templates,
 * bounded search, human-supplied candidate adapters, optional
 * model-assisted generation, OpenRisk, and OpenData.
 *
 * The service creates candidates only. It cannot evaluate, accept,
 * stabilize, authorize, or execute them.
 */
export interface ProposalService {
  propose(
    command:
      ProposeCommand,
  ): Promise<ProposeResult>;
}


/**
 * Route dependencies.
 */
export interface ProposeRouteDependencies {
  readonly validator:
    RequestValidator;

  readonly authenticator:
    Authenticator;

  readonly authorizer:
    Authorizer;

  readonly regime:
    RegimeMiddleware;

  readonly proposals:
    ProposalService;

  readonly authorization?:
    AuthorizationRequirement;
}


/**
 * Default authority required for POST /v1/propose.
 */
export const DEFAULT_PROPOSE_AUTHORIZATION:
  AuthorizationRequirement =
  Object.freeze({
    id:
      "propose.create",

    authenticated:
      true,

    scopes:
      Object.freeze([
        "propose:create",
      ]),

    scopeMode:
      "all",
  });


/**
 * Build POST /v1/propose.
 */
export function createProposeRoute(
  dependencies:
    ProposeRouteDependencies,
): RouteDefinition {
  validateDependencies(
    dependencies,
  );

  const authorization =
    dependencies.authorization
    ?? DEFAULT_PROPOSE_AUTHORIZATION;

  return defineRoute({
    id:
      "propose.create",

    method:
      "POST",

    path:
      "/v1/propose",

    content:
      "json",

    handler:
      async (
        request:
          RouteRequest,
      ): Promise<Response> => {
        return handlePropose(
          request,
          dependencies,
          authorization,
        );
      },
  });
}


/**
 * Execute the PROPOSE route.
 */
async function handlePropose(
  request:
    RouteRequest,

  dependencies:
    ProposeRouteDependencies,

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
          proposeRequestSchema,
      },
    ) as ValidatedRequest<
      ProposeRequestBody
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
    createProposalContext(
      request,
      body,
      authentication,
      authorization,
    );


  // ---------------------------------------------------------
  // 5. Inspect the declared regime
  //
  // Candidate generation does not silently alter the regime.
  // ---------------------------------------------------------

  const regime =
    dependencies.regime.inspect(
      context,
    );


  // ---------------------------------------------------------
  // 6. Submit the PROPOSE command
  //
  // The proposal service owns:
  //
  //   input existence checks
  //   constraint interpretation
  //   deterministic planning
  //   template expansion
  //   bounded search
  //   optional model-adapter invocation
  //   generated-output quarantine
  //   conflict and unknown preservation
  //   alternative-branch creation
  //   OpenIAM verification continuity
  //   OpenRisk classification/gating
  //   OpenData validation/indexing
  //   lineage write
  //
  // It does not own evaluation, stabilization, or execution.
  // ---------------------------------------------------------

  const result =
    await dependencies.proposals.propose(
      createProposeCommand(
        body,
        regime,
      ),
    );


  // ---------------------------------------------------------
  // 7. Validate service output before representation
  // ---------------------------------------------------------

  validateProposeResult(
    result,
    regime.context,
    body,
  );


  // ---------------------------------------------------------
  // 8. Return the recorded proposal
  //
  // Empty and inconclusive proposals are still attributable proposal
  // operations and therefore return HTTP 201.
  // ---------------------------------------------------------

  return created(
    {
      proposal:
        result.proposal,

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
          result.proposal.id,
        )}`,
    },
  );
}


/**
 * Create the ApplicationContext carried into the proposal service.
 */
function createProposalContext(
  request:
    RouteRequest,

  body:
    ProposeRequestBody,

  authentication:
    AuthenticationResult,

  authorization:
    AuthorizationResult,
): ApplicationContext {
  const assumptionEvidence =
    body.assumptions.flatMap(
      assumption =>
        assumption.evidence_ids,
    );

  const includedEvidence =
    uniqueStrings([
      ...(body.evidence
        ?.supporting
        ?? []),

      ...(body.evidence
        ?.opposing
        ?? []),

      ...body.inputs.map(
        input =>
          input.id,
      ),

      ...assumptionEvidence,

      ...(body.proposal.template_id
        !== undefined
        ? [
            body.proposal.template_id,
          ]
        : []),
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
          "proposal-record",
          "candidate-graph",
        ],

      reviewDeclared:
        body.consequence
          ?.review_declared
        ?? false,
    },

    /*
     * A proposal is generated material, regardless of whether its
     * source is deterministic, human-supplied, template-based, search,
     * or model-assisted.
     */
    epistemicStatus:
      "generated",

    labels:
      body.labels,
  });
}


/**
 * Normalize optional regime input.
 */
function normalizeRegime(
  regime:
    ProposeRequestBody["regime"],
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
 * Construct the command accepted by the proposal service.
 */
function createProposeCommand(
  body:
    ProposeRequestBody,

  regime:
    RegimeResult,
): ProposeCommand {
  return deepFreeze({
    context:
      regime.context,

    specification: {
      kind:
        body.proposal.kind,

      requestedCount:
        body.proposal.requested_count,

      generationMode:
        body.proposal.generation_mode,

      ...(body.proposal.template_id
        !== undefined
        ? {
            templateId:
              body.proposal.template_id,
          }
        : {}),

      ...(body.proposal.model_adapter
        !== undefined
        ? {
            modelAdapter:
              body.proposal.model_adapter,
          }
        : {}),

      preserveAlternatives:
        body.proposal
          .preserve_alternatives,

      allowEmpty:
        body.proposal.allow_empty,
    },

    inputs:
      body.inputs.map(
        input => ({
          id:
            input.id,

          ...(input.type
            !== undefined
            ? {
                type:
                  input.type,
              }
            : {}),

          role:
            input.role,

          required:
            input.required,
        }),
      ),

    constraints:
      body.constraints.map(
        constraint => ({
          id:
            constraint.id,

          kind:
            constraint.kind,

          expression:
            constraint.expression,

          required:
            constraint.required,

          ...(constraint.weight
            !== undefined
            ? {
                weight:
                  constraint.weight,
              }
            : {}),
        }),
      ),

    assumptions:
      body.assumptions.map(
        assumption => ({
          id:
            assumption.id,

          statement:
            assumption.statement,

          status:
            assumption.status,

          evidenceIds:
            uniqueStrings(
              assumption.evidence_ids,
            ),
        }),
      ),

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
 * Validate the result returned by the proposal boundary.
 */
function validateProposeResult(
  result:
    ProposeResult,

  context:
    ApplicationContext,

  request:
    ProposeRequestBody,
): void {
  validateRequiredString(
    result.proposal.id,
    "proposal.id",
  );

  validateRequiredString(
    result.proposal.proposedAt,
    "proposal.proposedAt",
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

  validateProposalStatus(
    result.proposal.status,
  );

  if (
    result.operation.operator
    !== "PROPOSE"
  ) {
    throw new ProposeRouteConfigurationError(
      "INVALID_PROPOSAL_OPERATOR",
      "Proposal service returned a non-PROPOSE operation.",
    );
  }

  if (
    result.operation.contextId
    !== context.id
  ) {
    throw new ProposeRouteConfigurationError(
      "PROPOSAL_CONTEXT_MISMATCH",
      "Proposal service returned a result for another context.",
    );
  }

  if (
    result.proposal.kind
    !== request.proposal.kind
  ) {
    throw new ProposeRouteConfigurationError(
      "PROPOSAL_KIND_MISMATCH",
      "Proposal service returned another candidate kind.",
    );
  }

  if (
    result.proposal.generationMode
    !== request.proposal.generation_mode
  ) {
    throw new ProposeRouteConfigurationError(
      "PROPOSAL_GENERATION_MODE_MISMATCH",
      "Proposal service returned another generation mode.",
    );
  }

  if (
    result.proposal.requestedCount
    !== request.proposal.requested_count
  ) {
    throw new ProposeRouteConfigurationError(
      "PROPOSAL_COUNT_MISMATCH",
      "Proposal service returned another requested candidate count.",
    );
  }

  if (
    result.proposal.candidates.length
    > result.proposal.requestedCount
  ) {
    throw new ProposeRouteConfigurationError(
      "PROPOSAL_COUNT_EXCEEDED",
      "Proposal service returned more candidates than requested.",
    );
  }

  if (
    result.proposal.status === "empty"
    && result.proposal.candidates.length > 0
  ) {
    throw new ProposeRouteConfigurationError(
      "EMPTY_PROPOSAL_WITH_CANDIDATES",
      "An empty proposal cannot contain candidates.",
    );
  }

  if (
    result.proposal.status !== "empty"
    && result.proposal.candidates.length === 0
  ) {
    throw new ProposeRouteConfigurationError(
      "NONEMPTY_PROPOSAL_WITHOUT_CANDIDATES",
      "A non-empty proposal must contain at least one candidate.",
    );
  }

  if (
    result.proposal.status === "empty"
    && !request.proposal.allow_empty
  ) {
    throw new ProposeRouteConfigurationError(
      "UNPERMITTED_EMPTY_PROPOSAL",
      "Proposal service returned an empty result when the request forbids it.",
    );
  }

  assertUniqueStrings(
    result.proposal.candidates.map(
      candidate =>
        candidate.id,
    ),
    "proposal candidate identifiers",
  );

  const inputIds =
    new Set(
      request.inputs.map(
        input =>
          input.id,
      ),
    );

  const constraintIds =
    new Set(
      request.constraints.map(
        constraint =>
          constraint.id,
      ),
    );

  const assumptionIds =
    new Set(
      request.assumptions.map(
        assumption =>
          assumption.id,
      ),
    );

  for (
    const candidate
    of result.proposal.candidates
  ) {
    validateCandidate(
      candidate,
      request,
      inputIds,
      constraintIds,
      assumptionIds,
    );
  }

  if (
    !request.proposal
      .preserve_alternatives
    && result.proposal
      .preservedAlternativeIds
      .length > 0
  ) {
    throw new ProposeRouteConfigurationError(
      "UNREQUESTED_PROPOSAL_ALTERNATIVES",
      "Proposal service preserved alternatives when the request excluded them.",
    );
  }

  assertUniqueStrings(
    result.proposal
      .preservedAlternativeIds,
    "preserved alternative identifiers",
  );

  assertUniqueStrings(
    result.proposal.conflicts,
    "proposal conflict identifiers",
  );

  assertUniqueStrings(
    result.proposal.unknowns,
    "proposal unknowns",
  );

  assertSameIdentifierSet(
    result.lineage.candidateIds,
    result.proposal.candidates.map(
      candidate =>
        candidate.id,
    ),
    "Proposal lineage candidates do not match returned candidates.",
  );

  assertSameIdentifierSet(
    result.lineage.inputIds,
    request.inputs.map(
      input =>
        input.id,
    ),
    "Proposal lineage inputs do not match supplied inputs.",
  );

  validateTimestamp(
    result.proposal.proposedAt,
    "proposal.proposedAt",
  );
}


/**
 * Validate one proposed candidate.
 */
function validateCandidate(
  candidate:
    ProposedCandidate,

  request:
    ProposeRequestBody,

  inputIds:
    ReadonlySet<string>,

  constraintIds:
    ReadonlySet<string>,

  assumptionIds:
    ReadonlySet<string>,
): void {
  validateRequiredString(
    candidate.id,
    "candidate.id",
  );

  if (
    candidate.kind
    !== request.proposal.kind
  ) {
    throw new ProposeRouteConfigurationError(
      "CANDIDATE_KIND_MISMATCH",
      "Proposal service returned a candidate of another kind.",
    );
  }

  if (
    candidate.epistemicStatus
    !== "generated"
  ) {
    throw new ProposeRouteConfigurationError(
      "INVALID_CANDIDATE_EPISTEMIC_STATUS",
      "A proposed candidate must retain generated epistemic status.",
    );
  }

  if (
    candidate.generationMode
    !== request.proposal
      .generation_mode
  ) {
    throw new ProposeRouteConfigurationError(
      "CANDIDATE_GENERATION_MODE_MISMATCH",
      "Candidate generation mode does not match the proposal.",
    );
  }

  assertUniqueStrings(
    candidate.sourceInputIds,
    "candidate source input identifiers",
  );

  assertUniqueStrings(
    candidate.satisfiedConstraintIds,
    "satisfied constraint identifiers",
  );

  assertUniqueStrings(
    candidate.unsatisfiedConstraintIds,
    "unsatisfied constraint identifiers",
  );

  assertUniqueStrings(
    candidate.assumptionIds,
    "candidate assumption identifiers",
  );

  assertUniqueStrings(
    candidate.evidenceIds,
    "candidate evidence identifiers",
  );

  assertUniqueStrings(
    candidate.conflicts,
    "candidate conflict identifiers",
  );

  assertUniqueStrings(
    candidate.unknowns,
    "candidate unknowns",
  );

  assertKnownIdentifiers(
    candidate.sourceInputIds,
    inputIds,
    "candidate input",
  );

  assertKnownIdentifiers(
    candidate.satisfiedConstraintIds,
    constraintIds,
    "satisfied constraint",
  );

  assertKnownIdentifiers(
    candidate.unsatisfiedConstraintIds,
    constraintIds,
    "unsatisfied constraint",
  );

  assertKnownIdentifiers(
    candidate.assumptionIds,
    assumptionIds,
    "candidate assumption",
  );

  assertNoOverlap(
    candidate.satisfiedConstraintIds,
    candidate.unsatisfiedConstraintIds,
    "A candidate cannot both satisfy and fail the same constraint.",
  );

  const requiredInputs =
    request.inputs
      .filter(
        input =>
          input.required,
      )
      .map(
        input =>
          input.id,
      );

  for (
    const requiredInput
    of requiredInputs
  ) {
    if (
      !candidate.sourceInputIds.includes(
        requiredInput,
      )
    ) {
      throw new ProposeRouteConfigurationError(
        "REQUIRED_PROPOSAL_INPUT_MISSING",
        `Candidate ${candidate.id} does not reference required input ${requiredInput}.`,
      );
    }
  }

  if (
    request.proposal.generation_mode
    === "model-assisted"
  ) {
    if (
      candidate.model === undefined
    ) {
      throw new ProposeRouteConfigurationError(
        "MODEL_PROVENANCE_MISSING",
        "A model-assisted candidate must carry model provenance.",
      );
    }

    validateRequiredString(
      candidate.model.adapter,
      "candidate.model.adapter",
    );

    validateRequiredString(
      candidate.model.outputId,
      "candidate.model.outputId",
    );

    if (
      candidate.model.adapter
      !== request.proposal
        .model_adapter
    ) {
      throw new ProposeRouteConfigurationError(
        "MODEL_ADAPTER_MISMATCH",
        "Candidate model adapter does not match the requested adapter.",
      );
    }
  } else if (
    candidate.model !== undefined
  ) {
    throw new ProposeRouteConfigurationError(
      "UNDECLARED_MODEL_PROVENANCE",
      "A non-model proposal returned model provenance.",
    );
  }

  if (
    candidate.branchId !== undefined
  ) {
    validateRequiredString(
      candidate.branchId,
      "candidate.branchId",
    );
  }
}


/**
 * Validate proposal status.
 */
function validateProposalStatus(
  status:
    ProposalStatus,
): void {
  switch (status) {
    case "proposed":
    case "partially-proposed":
    case "empty":
    case "inconclusive":
      return;

    default:
      throw new ProposeRouteConfigurationError(
        "INVALID_PROPOSAL_STATUS",
        "Proposal service returned an unsupported status.",
      );
  }
}


/**
 * Validate route dependency assembly.
 */
function validateDependencies(
  dependencies:
    ProposeRouteDependencies,
): void {
  if (
    typeof dependencies.validator
      ?.validate
    !== "function"
  ) {
    throw new ProposeRouteConfigurationError(
      "VALIDATOR_UNAVAILABLE",
      "Propose route requires request validation.",
    );
  }

  if (
    typeof dependencies.authenticator
      ?.authenticate
    !== "function"
  ) {
    throw new ProposeRouteConfigurationError(
      "AUTHENTICATOR_UNAVAILABLE",
      "Propose route requires authentication.",
    );
  }

  if (
    typeof dependencies.authorizer
      ?.authorize
    !== "function"
  ) {
    throw new ProposeRouteConfigurationError(
      "AUTHORIZER_UNAVAILABLE",
      "Propose route requires authorization.",
    );
  }

  if (
    typeof dependencies.regime
      ?.inspect
    !== "function"
  ) {
    throw new ProposeRouteConfigurationError(
      "REGIME_MIDDLEWARE_UNAVAILABLE",
      "Propose route requires regime middleware.",
    );
  }

  if (
    typeof dependencies.proposals
      ?.propose
    !== "function"
  ) {
    throw new ProposeRouteConfigurationError(
      "PROPOSAL_SERVICE_UNAVAILABLE",
      "Propose route requires a proposal service.",
    );
  }
}


/**
 * Validate evidence classification separation.
 */
function validateEvidenceCollections(
  evidence:
    ProposeRequestBody["evidence"],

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


/**
 * Validate identifiers against a known collection.
 */
function assertKnownIdentifiers(
  values:
    readonly string[],

  known:
    ReadonlySet<string>,

  label:
    string,
): void {
  for (
    const value
    of values
  ) {
    if (
      !known.has(
        value,
      )
    ) {
      throw new ProposeRouteConfigurationError(
        "UNKNOWN_PROPOSAL_REFERENCE",
        `Proposal service returned unknown ${label} ${value}.`,
      );
    }
  }
}


/**
 * Validate two collections describe the same identifier set.
 */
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
    "lineage identifiers",
  );

  assertUniqueStrings(
    second,
    "result identifiers",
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
    throw new ProposeRouteConfigurationError(
      "PROPOSAL_IDENTIFIER_SET_MISMATCH",
      message,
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
    throw new ProposeRouteConfigurationError(
      "PROPOSAL_CLASSIFICATION_CONFLICT",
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
    throw new ProposeRouteConfigurationError(
      "INVALID_PROPOSE_RESULT",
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
    throw new ProposeRouteConfigurationError(
      "INVALID_PROPOSE_RESULT",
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
    throw new ProposeRouteConfigurationError(
      "DUPLICATE_PROPOSAL_VALUE",
      `Proposal service returned duplicate ${label}.`,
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
 * Route assembly or proposal-service output failure.
 *
 * This is not:
 *
 *   - invalid caller input;
 *   - failed authentication;
 *   - authority denial;
 *   - OpenRisk gating;
 *   - an empty proposal;
 *   - an inconclusive proposal;
 *   - an unsatisfied candidate constraint;
 *   - a preserved conflict;
 *   - a preserved unknown;
 *   - a generated model candidate.
 */
export class ProposeRouteConfigurationError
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
      "ProposeRouteConfigurationError";

    this.code =
      code;
  }
}


/**
 * Freeze ordinary route-owned records.
 *
 * Host/runtime objects and opaque candidate content remain untouched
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
