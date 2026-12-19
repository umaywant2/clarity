/**
 * NIMMS / SAI
 * DIFFERENTIATE route.
 *
 * POST /v1/differentiate
 *
 * DIFFERENTIATE preserves meaningful distinctions among structural
 * records, states, claims, candidates, regimes, or interpretations.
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
 *   differentiation service
 *       ↓
 *   OpenRisk gate
 *       ↓
 *   SAI DIFFERENTIATE
 *       ↓
 *   OpenData lineage write
 *       ↓
 *   HTTP 201
 *
 * This route MUST NOT:
 *
 *   - assume referenced records exist;
 *   - treat difference as conflict;
 *   - treat similarity as equivalence;
 *   - force a distinction where evidence is insufficient;
 *   - collapse unresolved alternatives;
 *   - discard overlap;
 *   - resolve contradictions automatically;
 *   - rank alternatives unless ranking is explicitly declared;
 *   - manufacture comparison dimensions;
 *   - manufacture evidence;
 *   - write structural memory directly;
 *   - call persistence directly;
 *   - call a model;
 *   - silently change regime.
 *
 * Core invariants:
 *
 *   different      != opposed
 *   similar        != equivalent
 *   overlap        != identity
 *   distinction    != judgment
 *   contradiction  != deletion
 *   unresolved     != failure
 *   differentiation != resolution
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
 * This should move into a differentiation-specific schema module when
 * the canonical API schema is added.
 *
 * The canonical DIFFERENTIATE operator contracts will eventually live
 * under:
 *
 *   src/sai/operators/differentiate.ts
 *   src/sai/contracts/
 */
export const differentiateRequestSchema =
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
              })
              .strict(),
          )
          .min(2)
          .max(256),

      dimensions:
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
                      "property",
                      "relation",
                      "temporal",
                      "regime",
                      "provenance",
                      "epistemic",
                      "consequence",
                      "custom",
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
          .min(1)
          .max(256),

      evaluation:
        z
          .object({
            mode:
              z
                .enum([
                  "pairwise",
                  "setwise",
                  "boundary",
                ])
                .default(
                  "pairwise",
                ),

            preserve_overlap:
              z
                .boolean()
                .default(true),

            preserve_unknown:
              z
                .boolean()
                .default(true),

            preserve_conflicts:
              z
                .boolean()
                .default(true),

            minimum_evidence:
              z
                .number()
                .int()
                .min(0)
                .max(10_000)
                .default(1),
          })
          .strict()
          .default({
            mode:
              "pairwise",

            preserve_overlap:
              true,

            preserve_unknown:
              true,

            preserve_conflicts:
              true,

            minimum_evidence:
              1,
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
                  "differentiation-record",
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

        if (
          new Set(
            candidateIds,
          ).size
          !== candidateIds.length
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "candidates",
            ],

            message:
              "Differentiation candidates must be unique.",
          });
        }

        const dimensionIds =
          value.dimensions.map(
            dimension =>
              dimension.id,
          );

        if (
          new Set(
            dimensionIds,
          ).size
          !== dimensionIds.length
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "dimensions",
            ],

            message:
              "Differentiation dimension identifiers must be unique.",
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
export type DifferentiateRequestBody =
  z.infer<
    typeof differentiateRequestSchema
  >;


/**
 * Structural candidate participating in differentiation.
 *
 * Existence and type compatibility remain service responsibilities.
 */
export interface DifferentiationCandidate {
  readonly id:
    string;

  readonly type?:
    string;

  readonly label?:
    string;
}


/**
 * Declared dimension along which candidates are differentiated.
 *
 * The expression is preserved verbatim. Interpretation belongs to the
 * differentiation service and deterministic reasoners.
 */
export interface DifferentiationDimension {
  readonly id:
    string;

  readonly kind:
    | "property"
    | "relation"
    | "temporal"
    | "regime"
    | "provenance"
    | "epistemic"
    | "consequence"
    | "custom";

  readonly expression:
    string;

  readonly required:
    boolean;

  readonly weight?:
    number;
}


/**
 * Declared differentiation behavior.
 */
export interface DifferentiationEvaluation {
  readonly mode:
    | "pairwise"
    | "setwise"
    | "boundary";

  readonly preserveOverlap:
    boolean;

  readonly preserveUnknown:
    boolean;

  readonly preserveConflicts:
    boolean;

  readonly minimumEvidence:
    number;
}


/**
 * Optional reference boundary.
 */
export interface DifferentiationReference {
  readonly stateId?:
    string;

  readonly recordIds:
    readonly string[];
}


/**
 * Evidence submitted for differentiation.
 */
export interface DifferentiationEvidence {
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
 * Command submitted to the differentiation service.
 */
export interface DifferentiateCommand {
  readonly context:
    ApplicationContext;

  readonly candidates:
    readonly DifferentiationCandidate[];

  readonly dimensions:
    readonly DifferentiationDimension[];

  readonly evaluation:
    DifferentiationEvaluation;

  readonly reference:
    DifferentiationReference;

  readonly evidence:
    DifferentiationEvidence;

  readonly labels:
    readonly string[];
}


/**
 * Overall result of DIFFERENTIATE.
 *
 * `inconclusive` remains a valid recorded result.
 */
export type DifferentiationStatus =
  | "differentiated"
  | "partially-differentiated"
  | "indistinguishable"
  | "inconclusive";


/**
 * Pairwise or setwise relationship discovered by DIFFERENTIATE.
 */
export type DifferentiationFindingKind =
  | "distinction"
  | "overlap"
  | "conflict"
  | "unknown";


/**
 * Status of one differentiation dimension.
 */
export type DifferentiationDimensionStatus =
  | "distinct"
  | "overlapping"
  | "conflicting"
  | "indistinguishable"
  | "unknown"
  | "not-evaluated";


/**
 * One dimension-level assessment.
 */
export interface DifferentiationAssessment {
  readonly dimensionId:
    string;

  readonly status:
    DifferentiationDimensionStatus;

  readonly candidateIds:
    readonly string[];

  readonly evidence:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * One recorded structural finding.
 */
export interface DifferentiationFinding {
  readonly id:
    string;

  readonly kind:
    DifferentiationFindingKind;

  readonly candidateIds:
    readonly string[];

  readonly dimensionIds:
    readonly string[];

  readonly evidence:
    readonly string[];

  readonly description?:
    string;
}


/**
 * Result returned by DIFFERENTIATE plus OpenData.
 */
export interface DifferentiateResult {
  readonly differentiation: {
    readonly id:
      string;

    readonly status:
      DifferentiationStatus;

    readonly candidates:
      readonly DifferentiationCandidate[];

    readonly dimensions:
      readonly DifferentiationDimension[];

    readonly assessments:
      readonly DifferentiationAssessment[];

    readonly findings:
      readonly DifferentiationFinding[];

    readonly distinctions:
      readonly string[];

    readonly overlaps:
      readonly string[];

    readonly conflicts:
      readonly string[];

    readonly unknowns:
      readonly string[];

    readonly evaluatedAt:
      string;
  };

  readonly operation: {
    readonly id:
      string;

    readonly operator:
      "DIFFERENTIATE";

    readonly contextId:
      string;
  };

  readonly lineage: {
    readonly recordId:
      string;
  };
}


/**
 * Service boundary implemented by SAI DIFFERENTIATE, deterministic
 * reasoners, OpenRisk, and OpenData.
 *
 * The route cannot directly load candidates, interpret dimension
 * expressions, compare states, or write differentiation records.
 */
export interface DifferentiationService {
  differentiate(
    command:
      DifferentiateCommand,
  ): Promise<DifferentiateResult>;
}


/**
 * Route dependencies.
 */
export interface DifferentiateRouteDependencies {
  readonly validator:
    RequestValidator;

  readonly authenticator:
    Authenticator;

  readonly authorizer:
    Authorizer;

  readonly regime:
    RegimeMiddleware;

  readonly differentiations:
    DifferentiationService;

  readonly authorization?:
    AuthorizationRequirement;
}


/**
 * Default authority required for POST /v1/differentiate.
 */
export const DEFAULT_DIFFERENTIATE_AUTHORIZATION:
  AuthorizationRequirement =
  Object.freeze({
    id:
      "differentiate.create",

    authenticated:
      true,

    scopes:
      Object.freeze([
        "differentiate:create",
      ]),

    scopeMode:
      "all",
  });


/**
 * Build POST /v1/differentiate.
 */
export function createDifferentiateRoute(
  dependencies:
    DifferentiateRouteDependencies,
): RouteDefinition {
  validateDependencies(
    dependencies,
  );

  const authorization =
    dependencies.authorization
    ?? DEFAULT_DIFFERENTIATE_AUTHORIZATION;

  return defineRoute({
    id:
      "differentiate.create",

    method:
      "POST",

    path:
      "/v1/differentiate",

    content:
      "json",

    handler:
      async (
        request:
          RouteRequest,
      ): Promise<Response> => {
        return handleDifferentiate(
          request,
          dependencies,
          authorization,
        );
      },
  });
}


/**
 * Execute the DIFFERENTIATE route.
 */
async function handleDifferentiate(
  request:
    RouteRequest,

  dependencies:
    DifferentiateRouteDependencies,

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
          differentiateRequestSchema,
      },
    ) as ValidatedRequest<
      DifferentiateRequestBody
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
    createDifferentiationContext(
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
  // 6. Submit the DIFFERENTIATE command
  //
  // The differentiation service owns:
  //
  //   candidate existence checks
  //   reference existence checks
  //   dimension interpretation
  //   pairwise/setwise comparison
  //   evidence sufficiency analysis
  //   distinction preservation
  //   overlap preservation
  //   conflict preservation
  //   unknown preservation
  //   OpenIAM verification continuity
  //   OpenRisk classification/gating
  //   SAI DIFFERENTIATE execution
  //   OpenData validation/indexing
  //   lineage write
  // ---------------------------------------------------------

  const result =
    await dependencies
      .differentiations
      .differentiate(
        createDifferentiateCommand(
          body,
          regime,
        ),
      );


  // ---------------------------------------------------------
  // 7. Validate service output before representation
  // ---------------------------------------------------------

  validateDifferentiateResult(
    result,
    regime.context,
  );


  // ---------------------------------------------------------
  // 8. Return the recorded differentiation assessment
  //
  // Indistinguishable and inconclusive results remain successfully
  // recorded DIFFERENTIATE operations and therefore return HTTP 201.
  // ---------------------------------------------------------

  return created(
    {
      differentiation:
        result.differentiation,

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
          result.differentiation.id,
        )}`,
    },
  );
}


/**
 * Create the ApplicationContext carried into the differentiation
 * service.
 */
function createDifferentiationContext(
  request:
    RouteRequest,

  body:
    DifferentiateRequestBody,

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
          "differentiation-record",
        ],

      reviewDeclared:
        body.consequence
          ?.review_declared
        ?? false,
    },

    /*
     * DIFFERENTIATE derives structural distinctions and therefore
     * begins as inferred rather than observed.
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
    DifferentiateRequestBody["regime"],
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
 * Construct the command accepted by the differentiation service.
 */
function createDifferentiateCommand(
  body:
    DifferentiateRequestBody,

  regime:
    RegimeResult,
): DifferentiateCommand {
  return deepFreeze({
    context:
      regime.context,

    candidates:
      body.candidates.map(
        candidate =>
          createCandidate(
            candidate,
          ),
      ),

    dimensions:
      body.dimensions.map(
        dimension => ({
          id:
            dimension.id,

          kind:
            dimension.kind,

          expression:
            dimension.expression,

          required:
            dimension.required,

          ...(dimension.weight
            !== undefined
            ? {
                weight:
                  dimension.weight,
              }
            : {}),
        }),
      ),

    evaluation: {
      mode:
        body.evaluation.mode,

      preserveOverlap:
        body.evaluation.preserve_overlap,

      preserveUnknown:
        body.evaluation.preserve_unknown,

      preserveConflicts:
        body.evaluation.preserve_conflicts,

      minimumEvidence:
        body.evaluation.minimum_evidence,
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
 * Create an immutable differentiation candidate.
 */
function createCandidate(
  input: {
    readonly id:
      string;

readonly type?:
  string | undefined;

readonly label?:
  string | undefined;

},
): DifferentiationCandidate {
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

    ...(input.label
      !== undefined
      ? {
          label:
            input.label,
        }
      : {}),
  });
}


/**
 * Validate the result returned by the differentiation boundary.
 *
 * Broken output is a runtime composition failure, not an
 * indistinguishable or inconclusive structural result.
 */
function validateDifferentiateResult(
  result:
    DifferentiateResult,

  context:
    ApplicationContext,
): void {
  validateRequiredString(
    result.differentiation.id,
    "differentiation.id",
  );

  validateRequiredString(
    result.differentiation.evaluatedAt,
    "differentiation.evaluatedAt",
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

  validateDifferentiationStatus(
    result.differentiation.status,
  );

  if (
    result.operation.operator
    !== "DIFFERENTIATE"
  ) {
    throw new DifferentiateRouteConfigurationError(
      "INVALID_DIFFERENTIATION_OPERATOR",
      "Differentiation service returned a non-DIFFERENTIATE operation.",
    );
  }

  if (
    result.operation.contextId
    !== context.id
  ) {
    throw new DifferentiateRouteConfigurationError(
      "DIFFERENTIATION_CONTEXT_MISMATCH",
      "Differentiation service returned a result for another context.",
    );
  }

  if (
    result.differentiation
      .candidates.length
    < 2
  ) {
    throw new DifferentiateRouteConfigurationError(
      "INSUFFICIENT_DIFFERENTIATION_CANDIDATES",
      "Differentiation service returned fewer than two candidates.",
    );
  }

  if (
    result.differentiation
      .dimensions.length
    === 0
  ) {
    throw new DifferentiateRouteConfigurationError(
      "EMPTY_DIFFERENTIATION_DIMENSIONS",
      "Differentiation service returned no evaluated dimensions.",
    );
  }

  assertUniqueCandidateIds(
    result.differentiation.candidates,
  );

  assertUniqueDimensionIds(
    result.differentiation.dimensions,
  );

  assertUniqueAssessmentIds(
    result.differentiation.assessments,
  );

  assertUniqueFindingIds(
    result.differentiation.findings,
  );

  const candidateIds =
    new Set(
      result.differentiation
        .candidates
        .map(
          candidate =>
            candidate.id,
        ),
    );

  const dimensionIds =
    new Set(
      result.differentiation
        .dimensions
        .map(
          dimension =>
            dimension.id,
        ),
    );

  for (
    const candidate
    of result.differentiation
      .candidates
  ) {
    validateCandidate(
      candidate,
    );
  }

  for (
    const dimension
    of result.differentiation
      .dimensions
  ) {
    validateDimension(
      dimension,
    );
  }

  for (
    const assessment
    of result.differentiation
      .assessments
  ) {
    validateAssessment(
      assessment,
      candidateIds,
      dimensionIds,
    );
  }

  for (
    const finding
    of result.differentiation
      .findings
  ) {
    validateFinding(
      finding,
      candidateIds,
      dimensionIds,
    );
  }

  assertDisjointCollections(
    [
      {
        name:
          "distinctions",

        values:
          result.differentiation
            .distinctions,
      },
      {
        name:
          "overlaps",

        values:
          result.differentiation
            .overlaps,
      },
      {
        name:
          "conflicts",

        values:
          result.differentiation
            .conflicts,
      },
      {
        name:
          "unknowns",

        values:
          result.differentiation
            .unknowns,
      },
    ],
  );

  validateTimestamp(
    result.differentiation
      .evaluatedAt,
    "differentiation.evaluatedAt",
  );
}


/**
 * Validate the overall differentiation status.
 */
function validateDifferentiationStatus(
  status:
    DifferentiationStatus,
): void {
  switch (status) {
    case "differentiated":
    case "partially-differentiated":
    case "indistinguishable":
    case "inconclusive":
      return;

    default:
      throw new DifferentiateRouteConfigurationError(
        "INVALID_DIFFERENTIATION_STATUS",
        "Differentiation service returned an unsupported status.",
      );
  }
}


/**
 * Validate one candidate returned by the service.
 */
function validateCandidate(
  candidate:
    DifferentiationCandidate,
): void {
  validateRequiredString(
    candidate.id,
    "candidate.id",
  );

  if (
    candidate.type
    !== undefined
  ) {
    validateRequiredString(
      candidate.type,
      "candidate.type",
    );
  }

  if (
    candidate.label
    !== undefined
  ) {
    validateRequiredString(
      candidate.label,
      "candidate.label",
    );
  }
}


/**
 * Validate one dimension returned by the service.
 */
function validateDimension(
  dimension:
    DifferentiationDimension,
): void {
  validateRequiredString(
    dimension.id,
    "dimension.id",
  );

  validateRequiredString(
    dimension.expression,
    "dimension.expression",
  );

  switch (
    dimension.kind
  ) {
    case "property":
    case "relation":
    case "temporal":
    case "regime":
    case "provenance":
    case "epistemic":
    case "consequence":
    case "custom":
      break;

    default:
      throw new DifferentiateRouteConfigurationError(
        "INVALID_DIFFERENTIATION_DIMENSION",
        "Differentiation service returned an unsupported dimension kind.",
      );
  }

  if (
    dimension.weight
    !== undefined
    && (
      !Number.isFinite(
        dimension.weight,
      )
      || dimension.weight <= 0
      || dimension.weight > 1_000
    )
  ) {
    throw new DifferentiateRouteConfigurationError(
      "INVALID_DIFFERENTIATION_WEIGHT",
      "Differentiation service returned an invalid dimension weight.",
    );
  }
}


/**
 * Validate one dimension-level assessment.
 */
function validateAssessment(
  assessment:
    DifferentiationAssessment,

  candidateIds:
    ReadonlySet<string>,

  dimensionIds:
    ReadonlySet<string>,
): void {
  validateRequiredString(
    assessment.dimensionId,
    "assessment.dimensionId",
  );

  if (
    !dimensionIds.has(
      assessment.dimensionId,
    )
  ) {
    throw new DifferentiateRouteConfigurationError(
      "UNKNOWN_ASSESSMENT_DIMENSION",
      `Assessment references unknown dimension ${assessment.dimensionId}.`,
    );
  }

  validateDimensionStatus(
    assessment.status,
  );

  if (
    assessment.candidateIds.length
    < 2
  ) {
    throw new DifferentiateRouteConfigurationError(
      "INSUFFICIENT_ASSESSMENT_CANDIDATES",
      "A differentiation assessment must reference at least two candidates.",
    );
  }

  assertKnownIdentifiers(
    assessment.candidateIds,
    candidateIds,
    "assessment candidate",
  );

  assertUniqueStrings(
    assessment.candidateIds,
    "assessment candidate identifiers",
  );

  assertNoOverlap(
    assessment.evidence,
    assessment.conflicts,
    "Assessment returned the same identifier as evidence and conflict.",
  );
}


/**
 * Validate one finding.
 */
function validateFinding(
  finding:
    DifferentiationFinding,

  candidateIds:
    ReadonlySet<string>,

  dimensionIds:
    ReadonlySet<string>,
): void {
  validateRequiredString(
    finding.id,
    "finding.id",
  );

  validateFindingKind(
    finding.kind,
  );

  if (
    finding.candidateIds.length
    < 2
  ) {
    throw new DifferentiateRouteConfigurationError(
      "INSUFFICIENT_FINDING_CANDIDATES",
      "A differentiation finding must reference at least two candidates.",
    );
  }

  if (
    finding.dimensionIds.length
    === 0
  ) {
    throw new DifferentiateRouteConfigurationError(
      "EMPTY_FINDING_DIMENSIONS",
      "A differentiation finding must reference at least one dimension.",
    );
  }

  assertKnownIdentifiers(
    finding.candidateIds,
    candidateIds,
    "finding candidate",
  );

  assertKnownIdentifiers(
    finding.dimensionIds,
    dimensionIds,
    "finding dimension",
  );

  assertUniqueStrings(
    finding.candidateIds,
    "finding candidate identifiers",
  );

  assertUniqueStrings(
    finding.dimensionIds,
    "finding dimension identifiers",
  );

  if (
    finding.description
    !== undefined
  ) {
    validateRequiredString(
      finding.description,
      "finding.description",
    );
  }
}


/**
 * Validate a dimension status.
 */
function validateDimensionStatus(
  status:
    DifferentiationDimensionStatus,
): void {
  switch (status) {
    case "distinct":
    case "overlapping":
    case "conflicting":
    case "indistinguishable":
    case "unknown":
    case "not-evaluated":
      return;

    default:
      throw new DifferentiateRouteConfigurationError(
        "INVALID_DIFFERENTIATION_DIMENSION_STATUS",
        "Differentiation service returned an unsupported dimension status.",
      );
  }
}


/**
 * Validate a finding kind.
 */
function validateFindingKind(
  kind:
    DifferentiationFindingKind,
): void {
  switch (kind) {
    case "distinction":
    case "overlap":
    case "conflict":
    case "unknown":
      return;

    default:
      throw new DifferentiateRouteConfigurationError(
        "INVALID_DIFFERENTIATION_FINDING",
        "Differentiation service returned an unsupported finding kind.",
      );
  }
}


/**
 * Validate runtime route assembly.
 */
function validateDependencies(
  dependencies:
    DifferentiateRouteDependencies,
): void {
  if (
    dependencies.validator
    === undefined
    || typeof dependencies
      .validator
      .validate
      !== "function"
  ) {
    throw new DifferentiateRouteConfigurationError(
      "VALIDATOR_UNAVAILABLE",
      "Differentiate route requires request validation.",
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
    throw new DifferentiateRouteConfigurationError(
      "AUTHENTICATOR_UNAVAILABLE",
      "Differentiate route requires authentication.",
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
    throw new DifferentiateRouteConfigurationError(
      "AUTHORIZER_UNAVAILABLE",
      "Differentiate route requires authorization.",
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
    throw new DifferentiateRouteConfigurationError(
      "REGIME_MIDDLEWARE_UNAVAILABLE",
      "Differentiate route requires regime middleware.",
    );
  }

  if (
    dependencies.differentiations
    === undefined
    || typeof dependencies
      .differentiations
      .differentiate
      !== "function"
  ) {
    throw new DifferentiateRouteConfigurationError(
      "DIFFERENTIATION_SERVICE_UNAVAILABLE",
      "Differentiate route requires a differentiation service.",
    );
  }
}


/**
 * Ensure candidate identifiers are unique.
 */
function assertUniqueCandidateIds(
  candidates:
    readonly DifferentiationCandidate[],
): void {
  assertUniqueStrings(
    candidates.map(
      candidate =>
        candidate.id,
    ),
    "candidate identifiers",
  );
}


/**
 * Ensure dimension identifiers are unique.
 */
function assertUniqueDimensionIds(
  dimensions:
    readonly DifferentiationDimension[],
): void {
  assertUniqueStrings(
    dimensions.map(
      dimension =>
        dimension.id,
    ),
    "dimension identifiers",
  );
}


/**
 * Ensure one assessment per dimension.
 */
function assertUniqueAssessmentIds(
  assessments:
    readonly DifferentiationAssessment[],
): void {
  assertUniqueStrings(
    assessments.map(
      assessment =>
        assessment.dimensionId,
    ),
    "assessment dimension identifiers",
  );
}


/**
 * Ensure finding identifiers are unique.
 */
function assertUniqueFindingIds(
  findings:
    readonly DifferentiationFinding[],
): void {
  assertUniqueStrings(
    findings.map(
      finding =>
        finding.id,
    ),
    "finding identifiers",
  );
}


/**
 * Validate identifiers against a known set.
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
      throw new DifferentiateRouteConfigurationError(
        "UNKNOWN_DIFFERENTIATION_REFERENCE",
        `Differentiation service returned unknown ${label} ${value}.`,
      );
    }
  }
}


/**
 * Ensure one collection does not contain duplicates.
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
    throw new DifferentiateRouteConfigurationError(
      "DUPLICATE_DIFFERENTIATION_VALUE",
      `Differentiation service returned duplicate ${label}.`,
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
    throw new DifferentiateRouteConfigurationError(
      "DIFFERENTIATION_EVIDENCE_CONFLICT",
      `${message} Conflicting identifier: ${overlap}`,
    );
  }
}


/**
 * Ensure aggregate output categories remain disjoint.
 *
 * Distinction, overlap, conflict, and unknown identifiers represent
 * different finding classes and must not silently share identifiers.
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
    assertUniqueStrings(
      collection.values,
      `${collection.name} identifiers`,
    );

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
        throw new DifferentiateRouteConfigurationError(
          "OVERLAPPING_DIFFERENTIATION_CATEGORIES",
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
    throw new DifferentiateRouteConfigurationError(
      "INVALID_DIFFERENTIATE_RESULT",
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
    throw new DifferentiateRouteConfigurationError(
      "INVALID_DIFFERENTIATE_RESULT",
      `${field} is not a valid timestamp.`,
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
 * Route assembly or differentiation-service output failure.
 *
 * This is not:
 *
 *   - invalid caller input;
 *   - failed authentication;
 *   - authority denial;
 *   - OpenRisk gating;
 *   - a discovered distinction;
 *   - a discovered overlap;
 *   - a conflict;
 *   - an unknown;
 *   - an indistinguishable result;
 *   - an inconclusive result;
 *   - a rejected SAI candidate.
 */
export class DifferentiateRouteConfigurationError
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
      "DifferentiateRouteConfigurationError";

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
