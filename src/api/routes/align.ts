/**
 * NIMMS / SAI
 * ALIGN route.
 *
 * POST /v1/align
 *
 * ALIGN evaluates whether selected structural records satisfy a
 * declared objective, constraint set, reference state, or combination
 * of those boundaries.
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
 *   alignment service
 *       ↓
 *   OpenRisk gate
 *       ↓
 *   SAI ALIGN
 *       ↓
 *   OpenData lineage write
 *       ↓
 *   HTTP 201
 *
 * This route MUST NOT:
 *
 *   - assume referenced records exist;
 *   - silently alter the declared objective;
 *   - treat similarity as alignment;
 *   - treat agreement as truth;
 *   - treat alignment as stabilization;
 *   - resolve conflicts automatically;
 *   - discard opposing evidence;
 *   - manufacture constraints;
 *   - manufacture evidence;
 *   - write structural memory directly;
 *   - call persistence directly;
 *   - call a model;
 *   - silently change regime.
 *
 * Core invariants:
 *
 *   alignment      != truth
 *   similarity     != alignment
 *   agreement      != evidence
 *   aligned        != stabilized
 *   misaligned     != rejected
 *   inconclusive   != failure
 *   constraint fit != universal validity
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
 * This should move into an alignment-specific schema module when that
 * canonical API schema is added.
 *
 * The canonical ALIGN operator contracts will eventually live under:
 *
 *   src/sai/operators/align.ts
 *   src/sai/contracts/
 */
export const alignRequestSchema =
  z
    .object({
      targets:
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
              })
              .strict(),
          )
          .min(1)
          .max(256),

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
                      "expected",
                      "boundary",
                    ]),

                expression:
                  z
                    .string()
                    .trim()
                    .min(1)
                    .max(4_096),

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

      evaluation:
        z
          .object({
            mode:
              z
                .enum([
                  "strict",
                  "bounded",
                  "comparative",
                ])
                .default(
                  "bounded",
                ),

            minimum_evidence:
              z
                .number()
                .int()
                .min(0)
                .max(10_000)
                .default(1),

            allow_unknown:
              z
                .boolean()
                .default(true),

            preserve_conflicts:
              z
                .boolean()
                .default(true),
          })
          .strict()
          .default({
            mode:
              "bounded",

            minimum_evidence:
              1,

            allow_unknown:
              true,

            preserve_conflicts:
              true,
          }),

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
                  "alignment-record",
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
        const targetIds =
          value.targets.map(
            target =>
              target.id,
          );

        if (
          new Set(
            targetIds,
          ).size
          !== targetIds.length
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "targets",
            ],

            message:
              "Alignment targets must be unique.",
          });
        }

        const constraintIds =
          value.constraints.map(
            constraint =>
              constraint.id,
          );

        if (
          new Set(
            constraintIds,
          ).size
          !== constraintIds.length
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "constraints",
            ],

            message:
              "Alignment constraint identifiers must be unique.",
          });
        }

        const hasReference =
          value.reference
            ?.state_id
          !== undefined
          || (
            value.reference
              ?.record_ids
              .length
            ?? 0
          ) > 0;

        if (
          !hasReference
          && value.constraints.length
          === 0
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "reference",
            ],

            message:
              "ALIGN requires at least one reference state, reference record, or constraint.",
          });
        }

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
export type AlignRequestBody =
  z.infer<
    typeof alignRequestSchema
  >;


/**
 * Structural target evaluated by ALIGN.
 *
 * Existence and type compatibility remain service responsibilities.
 */
export interface AlignmentTarget {
  readonly id:
    string;

  readonly type?:
    string;
}


/**
 * Declared comparison boundary.
 */
export interface AlignmentReference {
  readonly stateId?:
    string;

  readonly recordIds:
    readonly string[];
}


/**
 * Constraint evaluated during ALIGN.
 *
 * The route preserves the expression verbatim. Interpretation belongs
 * to the alignment service and deterministic reasoners.
 */
export interface AlignmentConstraint {
  readonly id:
    string;

  readonly kind:
    | "required"
    | "prohibited"
    | "expected"
    | "boundary";

  readonly expression:
    string;

  readonly weight?:
    number;
}


/**
 * Evaluation policy declared for ALIGN.
 *
 * `mode` changes how constraints are evaluated but does not permit the
 * route to downgrade unknowns or discard conflicts.
 */
export interface AlignmentEvaluation {
  readonly mode:
    | "strict"
    | "bounded"
    | "comparative";

  readonly minimumEvidence:
    number;

  readonly allowUnknown:
    boolean;

  readonly preserveConflicts:
    boolean;
}


/**
 * Evidence submitted for alignment evaluation.
 */
export interface AlignmentEvidence {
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
 * Command submitted to the alignment service.
 */
export interface AlignCommand {
  readonly context:
    ApplicationContext;

  readonly targets:
    readonly AlignmentTarget[];

  readonly reference:
    AlignmentReference;

  readonly constraints:
    readonly AlignmentConstraint[];

  readonly evaluation:
    AlignmentEvaluation;

  readonly evidence:
    AlignmentEvidence;

  readonly labels:
    readonly string[];
}


/**
 * Alignment assessment status.
 *
 * `inconclusive` is a stable successful structural result. It is not a
 * runtime error.
 */
export type AlignmentStatus =
  | "aligned"
  | "misaligned"
  | "partially-aligned"
  | "inconclusive";


/**
 * Status of one declared constraint.
 */
export type ConstraintStatus =
  | "satisfied"
  | "violated"
  | "unknown"
  | "not-evaluated";


/**
 * Constraint-level assessment.
 */
export interface ConstraintAssessment {
  readonly constraintId:
    string;

  readonly status:
    ConstraintStatus;

  readonly evidence:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Result returned by ALIGN plus OpenData.
 */
export interface AlignResult {
  readonly alignment: {
    readonly id:
      string;

    readonly status:
      AlignmentStatus;

    readonly targets:
      readonly AlignmentTarget[];

    readonly reference:
      AlignmentReference;

    readonly assessments:
      readonly ConstraintAssessment[];

    readonly supportingEvidence:
      readonly string[];

    readonly opposingEvidence:
      readonly string[];

    readonly unknowns:
      readonly string[];

    readonly conflicts:
      readonly string[];

    readonly evaluatedAt:
      string;
  };

  readonly operation: {
    readonly id:
      string;

    readonly operator:
      "ALIGN";

    readonly contextId:
      string;
  };

  readonly lineage: {
    readonly recordId:
      string;
  };
}


/**
 * Service boundary implemented by SAI ALIGN, deterministic evaluators,
 * OpenRisk, and OpenData.
 *
 * The route cannot directly load state, interpret constraints, or
 * write an alignment record.
 */
export interface AlignmentService {
  align(
    command:
      AlignCommand,
  ): Promise<AlignResult>;
}


/**
 * Route dependencies.
 */
export interface AlignRouteDependencies {
  readonly validator:
    RequestValidator;

  readonly authenticator:
    Authenticator;

  readonly authorizer:
    Authorizer;

  readonly regime:
    RegimeMiddleware;

  readonly alignments:
    AlignmentService;

  readonly authorization?:
    AuthorizationRequirement;
}


/**
 * Default authority required for POST /v1/align.
 */
export const DEFAULT_ALIGN_AUTHORIZATION:
  AuthorizationRequirement =
  Object.freeze({
    id:
      "align.create",

    authenticated:
      true,

    scopes:
      Object.freeze([
        "align:create",
      ]),

    scopeMode:
      "all",
  });


/**
 * Build POST /v1/align.
 */
export function createAlignRoute(
  dependencies:
    AlignRouteDependencies,
): RouteDefinition {
  validateDependencies(
    dependencies,
  );

  const authorization =
    dependencies.authorization
    ?? DEFAULT_ALIGN_AUTHORIZATION;

  return defineRoute({
    id:
      "align.create",

    method:
      "POST",

    path:
      "/v1/align",

    content:
      "json",

    handler:
      async (
        request:
          RouteRequest,
      ): Promise<Response> => {
        return handleAlign(
          request,
          dependencies,
          authorization,
        );
      },
  });
}


/**
 * Execute the ALIGN route.
 */
async function handleAlign(
  request:
    RouteRequest,

  dependencies:
    AlignRouteDependencies,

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
          alignRequestSchema,
      },
    ) as ValidatedRequest<
      AlignRequestBody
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
    createAlignmentContext(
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
  // 6. Submit the ALIGN command
  //
  // The alignment service owns:
  //
  //   target existence checks
  //   reference existence checks
  //   constraint interpretation
  //   deterministic evaluation
  //   evidence sufficiency analysis
  //   conflict preservation
  //   OpenIAM verification continuity
  //   OpenRisk classification/gating
  //   SAI ALIGN execution
  //   OpenData validation/indexing
  //   lineage write
  // ---------------------------------------------------------

  const result =
    await dependencies.alignments.align(
      createAlignCommand(
        body,
        regime,
      ),
    );


  // ---------------------------------------------------------
  // 7. Validate service output before representation
  // ---------------------------------------------------------

  validateAlignResult(
    result,
    regime.context,
  );


  // ---------------------------------------------------------
  // 8. Return the recorded alignment assessment
  //
  // An inconclusive result is still a successfully recorded ALIGN
  // operation and therefore remains HTTP 201.
  // ---------------------------------------------------------

  return created(
    {
      alignment:
        result.alignment,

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
          result.alignment.id,
        )}`,
    },
  );
}


/**
 * Create the ApplicationContext carried into the alignment service.
 */
function createAlignmentContext(
  request:
    RouteRequest,

  body:
    AlignRequestBody,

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

  const referenceRecords =
    body.reference
      ?.record_ids
    ?? [];

  const referenceState =
    body.reference
      ?.state_id;

  const includedEvidence =
    uniqueStrings([
      ...supporting,
      ...opposing,
      ...referenceRecords,

      ...(referenceState
        !== undefined
        ? [
            referenceState,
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
          "alignment-record",
        ],

      reviewDeclared:
        body.consequence
          ?.review_declared
        ?? false,
    },

    /*
     * ALIGN evaluates structural relationships and therefore begins as
     * an inferred operation rather than direct observation.
     */
    epistemicStatus:
      "inferred",

    labels:
      body.labels,
  });
}


/**
 * Normalize optional regime input for ApplicationContext.
 */
function normalizeRegime(
  regime:
    AlignRequestBody["regime"],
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
 * Construct the command accepted by the alignment service.
 */
function createAlignCommand(
  body:
    AlignRequestBody,

  regime:
    RegimeResult,
): AlignCommand {
  return deepFreeze({
    context:
      regime.context,

    targets:
      body.targets.map(
        target =>
          createTarget(
            target,
          ),
      ),

    reference: {
      ...(body.reference
        ?.state_id
        !== undefined
        ? {
            stateId:
              body.reference.state_id,
          }
        : {}),

      recordIds:
        uniqueStrings(
          body.reference
            ?.record_ids
          ?? [],
        ),
    },

    constraints:
      body.constraints.map(
        constraint => ({
          id:
            constraint.id,

          kind:
            constraint.kind,

          expression:
            constraint.expression,

          ...(constraint.weight
            !== undefined
            ? {
                weight:
                  constraint.weight,
              }
            : {}),
        }),
      ),

    evaluation: {
      mode:
        body.evaluation.mode,

      minimumEvidence:
        body.evaluation.minimum_evidence,

      allowUnknown:
        body.evaluation.allow_unknown,

      preserveConflicts:
        body.evaluation.preserve_conflicts,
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
 * Create an immutable alignment target.
 */
function createTarget(
  input: {
    readonly id:
      string;

  readonly type?:
    string | undefined;
},
): AlignmentTarget {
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
 * Validate the result returned by the alignment boundary.
 *
 * Broken output is a runtime composition failure, not a caller
 * validation error or an inconclusive alignment.
 */
function validateAlignResult(
  result:
    AlignResult,

  context:
    ApplicationContext,
): void {
  validateRequiredString(
    result.alignment.id,
    "alignment.id",
  );

  validateRequiredString(
    result.alignment.evaluatedAt,
    "alignment.evaluatedAt",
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

  validateAlignmentStatus(
    result.alignment.status,
  );

  if (
    result.operation.operator
    !== "ALIGN"
  ) {
    throw new AlignRouteConfigurationError(
      "INVALID_ALIGNMENT_OPERATOR",
      "Alignment service returned a non-ALIGN operation.",
    );
  }

  if (
    result.operation.contextId
    !== context.id
  ) {
    throw new AlignRouteConfigurationError(
      "ALIGNMENT_CONTEXT_MISMATCH",
      "Alignment service returned a result for another context.",
    );
  }

  if (
    result.alignment.targets.length
    === 0
  ) {
    throw new AlignRouteConfigurationError(
      "EMPTY_ALIGNMENT_TARGETS",
      "Alignment service returned no evaluated targets.",
    );
  }

  for (
    const target
    of result.alignment.targets
  ) {
    validateTarget(
      target,
      "alignment.targets",
    );
  }

  for (
    const assessment
    of result.alignment.assessments
  ) {
    validateConstraintAssessment(
      assessment,
    );
  }

  assertUniqueAssessmentIds(
    result.alignment.assessments,
  );

  assertNoOverlap(
    result.alignment.supportingEvidence,
    result.alignment.opposingEvidence,
    "Alignment service returned evidence as both supporting and opposing.",
  );

  validateTimestamp(
    result.alignment.evaluatedAt,
    "alignment.evaluatedAt",
  );
}


/**
 * Validate an alignment status.
 */
function validateAlignmentStatus(
  status:
    AlignmentStatus,
): void {
  switch (status) {
    case "aligned":
    case "misaligned":
    case "partially-aligned":
    case "inconclusive":
      return;
  }
}


/**
 * Validate one constraint-level assessment.
 */
function validateConstraintAssessment(
  assessment:
    ConstraintAssessment,
): void {
  validateRequiredString(
    assessment.constraintId,
    "assessment.constraintId",
  );

  switch (
    assessment.status
  ) {
    case "satisfied":
    case "violated":
    case "unknown":
    case "not-evaluated":
      break;

    default:
      throw new AlignRouteConfigurationError(
        "INVALID_CONSTRAINT_STATUS",
        "Alignment service returned an unsupported constraint status.",
      );
  }

  assertNoOverlap(
    assessment.evidence,
    assessment.conflicts,
    "Constraint assessment returned the same identifier as evidence and conflict.",
  );
}


/**
 * Ensure the service returns at most one assessment per constraint.
 */
function assertUniqueAssessmentIds(
  assessments:
    readonly ConstraintAssessment[],
): void {
  const identifiers =
    new Set<string>();

  for (
    const assessment
    of assessments
  ) {
    if (
      identifiers.has(
        assessment.constraintId,
      )
    ) {
      throw new AlignRouteConfigurationError(
        "DUPLICATE_CONSTRAINT_ASSESSMENT",
        `Alignment service returned multiple assessments for constraint ${assessment.constraintId}.`,
      );
    }

    identifiers.add(
      assessment.constraintId,
    );
  }
}


/**
 * Validate route dependency assembly.
 */
function validateDependencies(
  dependencies:
    AlignRouteDependencies,
): void {
  if (
    dependencies.validator
    === undefined
    || typeof dependencies
      .validator
      .validate
      !== "function"
  ) {
    throw new AlignRouteConfigurationError(
      "VALIDATOR_UNAVAILABLE",
      "Align route requires request validation.",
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
    throw new AlignRouteConfigurationError(
      "AUTHENTICATOR_UNAVAILABLE",
      "Align route requires authentication.",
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
    throw new AlignRouteConfigurationError(
      "AUTHORIZER_UNAVAILABLE",
      "Align route requires authorization.",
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
    throw new AlignRouteConfigurationError(
      "REGIME_MIDDLEWARE_UNAVAILABLE",
      "Align route requires regime middleware.",
    );
  }

  if (
    dependencies.alignments
    === undefined
    || typeof dependencies
      .alignments
      .align
      !== "function"
  ) {
    throw new AlignRouteConfigurationError(
      "ALIGNMENT_SERVICE_UNAVAILABLE",
      "Align route requires an alignment service.",
    );
  }
}


/**
 * Validate an alignment target returned by the service.
 */
function validateTarget(
  target:
    AlignmentTarget,

  field:
    string,
): void {
  validateRequiredString(
    target.id,
    `${field}.id`,
  );

  if (
    target.type
    !== undefined
  ) {
    validateRequiredString(
      target.type,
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
    throw new AlignRouteConfigurationError(
      "INVALID_ALIGN_RESULT",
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
    throw new AlignRouteConfigurationError(
      "INVALID_ALIGN_RESULT",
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
    throw new AlignRouteConfigurationError(
      "ALIGNMENT_EVIDENCE_CONFLICT",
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
 * Route assembly or alignment-service output failure.
 *
 * This is not:
 *
 *   - invalid caller input;
 *   - failed authentication;
 *   - authority denial;
 *   - OpenRisk gating;
 *   - misalignment;
 *   - partial alignment;
 *   - insufficient evidence;
 *   - an inconclusive result;
 *   - a rejected SAI candidate.
 */
export class AlignRouteConfigurationError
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
      "AlignRouteConfigurationError";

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
