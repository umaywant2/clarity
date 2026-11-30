/**
 * NIMMS / SAI
 * State API schemas.
 *
 * This module defines the transport contracts for:
 *
 *   - submitting a candidate state to STABILIZE;
 *   - representing stabilized structural states;
 *   - requesting one state by identifier;
 *   - projecting state members, acceptance, lineage, conflicts,
 *     unknowns, alternatives, and supersession.
 *
 * It owns structural shape only.
 *
 * It does NOT determine:
 *
 *   - whether a candidate should be stabilized;
 *   - whether acceptance criteria are semantically satisfied;
 *   - whether a review is valid;
 *   - whether evidence is sufficient;
 *   - whether a state is universally true;
 *   - whether a state is currently authoritative;
 *   - whether a caller may view or stabilize the state;
 *   - whether supersession should occur.
 *
 * Core invariants:
 *
 *   schema-valid          != accepted
 *   accepted              != universally true
 *   stable                != permanent
 *   conditionally-stable  != failed
 *   superseded            != deleted
 *   expired               != nonexistent
 *   found                 != current
 *   review declared       != review verified
 */

import {
  z,
} from "zod";

import {
  COMMON_SCHEMA_LIMITS,
  addDuplicateIssue,
  addDuplicateObjectIdIssue,
  addOverlapIssue,
  booleanQuerySchema,
  classifiedEvidenceSchema,
  consequenceWithDefaults,
  criterionSchema,
  descriptionSchema,
  identifierArraySchema,
  identifierSchema,
  labelsSchema,
  objectiveSchema,
  regimeDimensionValueSchema,
  regimeSchema,
  shortIdentifierSchema,
  structuralNameSchema,
  timestampSchema,
} from "./common.schema";


/**
 * State lifecycle.
 *
 * `stable`
 *     Accepted working state with no retained conflicts or unknowns.
 *
 * `conditionally-stable`
 *     Accepted working state that preserves bounded conflicts,
 *     unknowns, review conditions, alternatives, or expiration.
 *
 * `historical`
 *     Retained state that is no longer active.
 *
 * `superseded`
 *     A later state replaced this state's active role without deleting
 *     it.
 *
 * `expired`
 *     The state's declared effective interval has ended.
 */
export const stateStatusSchema =
  z.enum([
    "stable",
    "conditionally-stable",
    "historical",
    "superseded",
    "expired",
  ]);


/**
 * States remain declared, inferred, or unknown.
 *
 * Stabilization does not convert structural inference into direct
 * observation.
 */
export const stateEpistemicStatusSchema =
  z.enum([
    "declared",
    "inferred",
    "unknown",
  ]);


/**
 * Basis under which a state was accepted.
 */
export const stateAcceptanceBasisSchema =
  z.enum([
    "evidence",
    "resolution",
    "review",
    "policy",
    "bounded-consensus",
  ]);


/**
 * Result of evaluating one state-acceptance criterion.
 */
export const stateAcceptanceStatusSchema =
  z.enum([
    "satisfied",
    "waived",
  ]);


/**
 * Candidate submitted to STABILIZE.
 */
export const stabilizationCandidateSchema =
  z
    .object({
      id:
        identifierSchema,

      type:
        structuralNameSchema
          .optional(),

      branch_id:
        identifierSchema
          .optional(),

      resolution_id:
        identifierSchema
          .optional(),

      parent_state_id:
        identifierSchema
          .optional(),
    })
    .strict();


/**
 * Structural members of a state.
 *
 * Member types remain separated so consumers do not need to infer the
 * nature of a record from its identifier.
 */
export const stateMembersSchema =
  z
    .object({
      observation_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .structuralMembers,
        )
          .default([]),

      relation_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .structuralMembers,
        )
          .default([]),

      decision_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .structuralMembers,
        )
          .default([]),

      record_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .structuralMembers,
        )
          .default([]),
    })
    .strict()
    .superRefine(
      (
        value,
        context,
      ) => {
        const allMembers = [
          ...value.observation_ids,
          ...value.relation_ids,
          ...value.decision_ids,
          ...value.record_ids,
        ];

        if (
          allMembers.length
          === 0
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            message:
              "A structural state requires at least one member.",
          });
        }

        /*
         * An identifier may not silently occupy multiple member
         * categories.
         */
        const ownership =
          new Map<
            string,
            string
          >();

        const collections = [
          {
            name:
              "observation_ids",

            values:
              value.observation_ids,
          },
          {
            name:
              "relation_ids",

            values:
              value.relation_ids,
          },
          {
            name:
              "decision_ids",

            values:
              value.decision_ids,
          },
          {
            name:
              "record_ids",

            values:
              value.record_ids,
          },
        ];

        for (
          const collection
          of collections
        ) {
          for (
            const identifier
            of collection.values
          ) {
            const previous =
              ownership.get(
                identifier,
              );

            if (
              previous !== undefined
            ) {
              context.addIssue({
                code:
                  z.ZodIssueCode.custom,

                path: [
                  collection.name,
                ],

                message:
                  `Member "${identifier}" appears in both ${previous} and ${collection.name}.`,
              });

              continue;
            }

            ownership.set(
              identifier,
              collection.name,
            );
          }
        }
      },
    );


/**
 * Criterion submitted as part of a stabilization request.
 */
export const stabilizationCriterionSchema =
  criterionSchema
    .omit({
      weight:
        true,
    })
    .strict();


/**
 * Acceptance policy submitted to STABILIZE.
 */
export const stabilizationAcceptanceSchema =
  z
    .object({
      basis:
        stateAcceptanceBasisSchema,

      criteria:
        z
          .array(
            stabilizationCriterionSchema,
          )
          .min(1)
          .max(
            COMMON_SCHEMA_LIMITS
              .collection,
          ),

      effective_at:
        timestampSchema
          .optional(),

      expires_at:
        timestampSchema
          .optional(),

      require_review:
        z
          .boolean()
          .default(false),

      review_id:
        identifierSchema
          .optional(),

      allow_unknowns:
        z
          .boolean()
          .default(true),

      allow_conflicts:
        z
          .boolean()
          .default(true),

      preserve_alternatives:
        z
          .boolean()
          .default(true),
    })
    .strict()
    .superRefine(
      (
        value,
        context,
      ) => {
        addDuplicateObjectIdIssue(
          value.criteria,
          [
            "criteria",
          ],
          "Acceptance criterion identifiers must be unique.",
          context,
        );

        if (
          value.require_review
          && value.review_id
          === undefined
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "review_id",
            ],

            message:
              "A required review must declare a review identifier.",
          });
        }

        if (
          value.basis
          === "review"
          && value.review_id
          === undefined
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "review_id",
            ],

            message:
              "Review-based stabilization requires a review identifier.",
          });
        }

        if (
          value.effective_at
          !== undefined
          && value.expires_at
          !== undefined
          && Date.parse(
            value.expires_at,
          )
          <= Date.parse(
            value.effective_at,
          )
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "expires_at",
            ],

            message:
              "State expiration must occur after its effective time.",
          });
        }
      },
    );


/**
 * Unresolved structures retained during stabilization.
 */
export const stabilizationUnresolvedSchema =
  z
    .object({
      unknowns:
        z
          .array(
            descriptionSchema,
          )
          .max(
            COMMON_SCHEMA_LIMITS
              .largeCollection,
          )
          .default([]),

      conflicts:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .largeCollection,
        )
          .default([]),

      alternative_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .largeCollection,
        )
          .default([]),
    })
    .strict()
    .default({
      unknowns:
        [],

      conflicts:
        [],

      alternative_ids:
        [],
    });


/**
 * Evidence submitted to STABILIZE.
 */
export const stabilizationEvidenceSchema =
  classifiedEvidenceSchema;


/**
 * STABILIZE consequence declaration.
 *
 * C3 is the conservative default because stabilization changes the
 * accepted working-state registry and can affect downstream decisions.
 */
export const stabilizationConsequenceSchema =
  consequenceWithDefaults({
    declared:
      "C3",

    reversible:
      true,

    surfaces: [
      "structural-memory",
      "state-registry",
      "branch-graph",
    ],

    reviewDeclared:
      false,
  });


/**
 * Canonical POST /v1/stabilize request.
 */
export const stabilizationRequestSchema =
  z
    .object({
      candidate:
        stabilizationCandidateSchema,

      members:
        stateMembersSchema,

      acceptance:
        stabilizationAcceptanceSchema,

      unresolved:
        stabilizationUnresolvedSchema,

      evidence:
        stabilizationEvidenceSchema
          .optional(),

      objective:
        objectiveSchema,

      regime:
        regimeSchema
          .optional(),

      consequence:
        stabilizationConsequenceSchema
          .optional(),

      labels:
        labelsSchema,
    })
    .strict()
    .superRefine(
      (
        value,
        context,
      ) => {
        if (
          value.acceptance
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
              "Required review must be declared at the consequence boundary.",
          });
        }

        if (
          !value.acceptance
            .allow_unknowns
          && value.unresolved
            .unknowns.length > 0
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "unresolved",
              "unknowns",
            ],

            message:
              "Unknowns are present but the stabilization policy forbids them.",
          });
        }

        if (
          !value.acceptance
            .allow_conflicts
          && value.unresolved
            .conflicts.length > 0
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "unresolved",
              "conflicts",
            ],

            message:
              "Conflicts are present but the stabilization policy forbids them.",
          });
        }

        if (
          !value.acceptance
            .preserve_alternatives
          && value.unresolved
            .alternative_ids
            .length > 0
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "unresolved",
              "alternative_ids",
            ],

            message:
              "Alternatives are present but the stabilization policy does not preserve them.",
          });
        }

        if (
          value.candidate
            .parent_state_id
          !== undefined
          && value.candidate
            .parent_state_id
          === value.candidate.id
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "candidate",
              "parent_state_id",
            ],

            message:
              "A candidate cannot be its own parent state.",
          });
        }
      },
    );


/**
 * Backward-compatible route name used by stabilize.ts.
 */
export const stabilizeRequestSchema =
  stabilizationRequestSchema;


/**
 * Result of evaluating one acceptance criterion.
 */
export const stateAcceptanceResultSchema =
  z
    .object({
      criterion_id:
        shortIdentifierSchema,

      status:
        stateAcceptanceStatusSchema,

      evidence:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .collection,
        )
          .default([]),
    })
    .strict();


/**
 * Acceptance information retained by a structural state.
 */
export const stateAcceptanceSchema =
  z
    .object({
      basis:
        stateAcceptanceBasisSchema,

      criteria:
        z
          .array(
            stateAcceptanceResultSchema,
          )
          .min(1)
          .max(
            COMMON_SCHEMA_LIMITS
              .collection,
          ),

      review_id:
        identifierSchema
          .optional(),
    })
    .strict()
    .superRefine(
      (
        value,
        context,
      ) => {
        addDuplicateIssue(
          value.criteria.map(
            criterion =>
              criterion.criterion_id,
          ),
          [
            "criteria",
          ],
          "State acceptance criterion identifiers must be unique.",
          context,
        );

        if (
          value.basis === "review"
          && value.review_id
          === undefined
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "review_id",
            ],

            message:
              "Review-based acceptance requires a review identifier.",
          });
        }
      },
    );


/**
 * Full regime retained by a stabilized state.
 *
 * Unlike request regimeSchema, the canonical state regime requires all
 * core fields because it records the effective regime under which the
 * state was stabilized.
 */
export const effectiveStateRegimeSchema =
  z
    .object({
      id:
        shortIdentifierSchema,

      rtt:
        z.boolean(),

      coherence:
        z.enum([
          "declared",
          "derived",
          "unknown",
        ]),

      drift:
        z.enum([
          "bounded",
          "unbounded",
          "unknown",
        ]),

      paradox:
        z.enum([
          "structural",
          "operational",
          "none",
          "unknown",
        ]),

      dimensions:
        z
          .record(
            structuralNameSchema,
            regimeDimensionValueSchema,
          )
          .default({}),
    })
    .strict()
    .superRefine(
      (
        value,
        context,
      ) => {
        if (
          Object.keys(
            value.dimensions,
          ).length
          > COMMON_SCHEMA_LIMITS
            .dimensions
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "dimensions",
            ],

            message:
              `State regime dimensions cannot exceed ${COMMON_SCHEMA_LIMITS.dimensions} entries.`,
          });
        }
      },
    );


/**
 * State lineage.
 *
 * Parentage, supersession, and preserved branches remain separate
 * relationships.
 */
export const stateLineageSchema =
  z
    .object({
      record_id:
        identifierSchema,

      parent_state_id:
        identifierSchema
          .optional(),

      parent_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .collection,
        )
          .default([]),

      supersedes:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .collection,
        )
          .default([]),

      superseded_by:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .collection,
        )
          .default([]),

      preserved_branches:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .collection,
        )
          .default([]),
    })
    .strict()
    .superRefine(
      (
        value,
        context,
      ) => {
        if (
          value.parent_state_id
          !== undefined
          && !value.parent_ids.includes(
            value.parent_state_id,
          )
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "parent_state_id",
            ],

            message:
              "The parent state must also appear in lineage parent identifiers.",
          });
        }

        addOverlapIssue(
          value.supersedes,
          value.superseded_by,
          [
            "supersedes",
          ],
          "A state cannot both supersede and be superseded by the same state.",
          context,
        );
      },
    );


/**
 * Canonical structural state representation.
 */
export const structuralStateSchema =
  z
    .object({
      id:
        identifierSchema,

      status:
        stateStatusSchema,

      candidate_id:
        identifierSchema,

      branch_id:
        identifierSchema
          .optional(),

      objective_id:
        shortIdentifierSchema,

      epistemic_status:
        stateEpistemicStatusSchema,

      regime:
        effectiveStateRegimeSchema,

      members:
        stateMembersSchema
          .optional(),

      acceptance:
        stateAcceptanceSchema
          .optional(),

      conflicts:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .largeCollection,
        )
          .optional(),

      unknowns:
        z
          .array(
            descriptionSchema,
          )
          .max(
            COMMON_SCHEMA_LIMITS
              .largeCollection,
          )
          .superRefine(
            (
              values,
              context,
            ) => {
              addDuplicateIssue(
                values,
                [],
                "State unknowns must be unique.",
                context,
              );
            },
          )
          .optional(),

      alternative_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .largeCollection,
        )
          .optional(),

      effective_at:
        timestampSchema,

      expires_at:
        timestampSchema
          .optional(),

      stabilized_at:
        timestampSchema,

      lineage:
        stateLineageSchema
          .optional(),
    })
    .strict()
    .superRefine(
      (
        value,
        context,
      ) => {
        if (
          value.expires_at
          !== undefined
          && Date.parse(
            value.expires_at,
          )
          <= Date.parse(
            value.effective_at,
          )
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "expires_at",
            ],

            message:
              "State expiration must occur after its effective time.",
          });
        }

        if (
          Date.parse(
            value.stabilized_at,
          )
          > Date.parse(
            value.effective_at,
          )
          && value.status
          === "stable"
        ) {
          /*
           * A state may become effective after stabilization. It must
           * not claim to have been effective before its recorded
           * stabilization unless the lifecycle explicitly preserves a
           * historical or conditional interpretation.
           */
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "effective_at",
            ],

            message:
              "A fully stable state cannot become effective before it was stabilized.",
          });
        }

        if (
          value.status === "stable"
          && (
            (
              value.conflicts
                ?.length
              ?? 0
            ) > 0
            || (
              value.unknowns
                ?.length
              ?? 0
            ) > 0
          )
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "status",
            ],

            message:
              "A fully stable state cannot retain conflicts or unknowns.",
          });
        }

        if (
          value.lineage
          !== undefined
          && value.lineage
            .supersedes
            .includes(
              value.id,
            )
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "lineage",
              "supersedes",
            ],

            message:
              "A state cannot supersede itself.",
          });
        }

        if (
          value.lineage
          !== undefined
          && value.lineage
            .superseded_by
            .includes(
              value.id,
            )
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "lineage",
              "superseded_by",
            ],

            message:
              "A state cannot be superseded by itself.",
          });
        }

        if (
          value.branch_id
          !== undefined
          && value.alternative_ids
            ?.includes(
              value.branch_id,
            )
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "alternative_ids",
            ],

            message:
              "The active state branch cannot also be listed as an alternative state.",
          });
        }
      },
    );


/**
 * State representation returned immediately by STABILIZE.
 *
 * This is narrower than the full read representation because it carries
 * only the lifecycle states that STABILIZE can create directly.
 */
export const stabilizedStateSchema =
  structuralStateSchema
    .extend({
      status:
        z.enum([
          "stable",
          "conditionally-stable",
        ]),

      members:
        stateMembersSchema,

      acceptance:
        stateAcceptanceSchema,

      conflicts:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .largeCollection,
        )
          .default([]),

      unknowns:
        z
          .array(
            descriptionSchema,
          )
          .max(
            COMMON_SCHEMA_LIMITS
              .largeCollection,
          )
          .default([]),

      alternative_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .largeCollection,
        )
          .default([]),

      lineage:
        stateLineageSchema,
    })
    .strict();


/**
 * STABILIZE operation representation.
 */
export const stabilizationOperationSchema =
  z
    .object({
      id:
        identifierSchema,

      operator:
        z.literal(
          "STABILIZE",
        ),

      context_id:
        identifierSchema,
    })
    .strict();


/**
 * Canonical STABILIZE result.
 */
export const stabilizationResultSchema =
  z
    .object({
      state:
        stabilizedStateSchema,

      operation:
        stabilizationOperationSchema,

      lineage:
        stateLineageSchema,
    })
    .strict()
    .superRefine(
      (
        value,
        context,
      ) => {
        if (
          value.state.lineage
            .record_id
          !== value.lineage.record_id
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "lineage",
              "record_id",
            ],

            message:
              "State lineage and result lineage must identify the same record.",
          });
        }

        if (
          value.state.lineage
            .parent_state_id
          !== value.lineage
            .parent_state_id
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "lineage",
              "parent_state_id",
            ],

            message:
              "State lineage and result lineage must identify the same parent state.",
          });
        }
      },
    );


/**
 * Route parameters for GET /v1/state/:id.
 */
export const stateParamsSchema =
  z
    .object({
      id:
        identifierSchema,
    })
    .strict();


/**
 * State-view query.
 */
export const stateQuerySchema =
  z
    .object({
      include_members:
        booleanQuerySchema(
          true,
        ),

      include_lineage:
        booleanQuerySchema(
          true,
        ),

      include_acceptance:
        booleanQuerySchema(
          true,
        ),

      include_conflicts:
        booleanQuerySchema(
          true,
        ),

      include_unknowns:
        booleanQuerySchema(
          true,
        ),

      include_alternatives:
        booleanQuerySchema(
          true,
        ),

      include_supersession:
        booleanQuerySchema(
          true,
        ),

      objective_id:
        shortIdentifierSchema
          .default(
            "state.read",
          ),

      objective:
        descriptionSchema
          .default(
            "Retrieve one structural state within the declared authority and evidence boundary.",
          ),

      regime_id:
        shortIdentifierSchema
          .optional(),

      rtt:
        booleanQuerySchema(),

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


/**
 * Attributable state-access record.
 */
export const stateAccessSchema =
  z
    .object({
      record_id:
        identifierSchema,

      accessed_at:
        timestampSchema,
    })
    .strict();


/**
 * Successful state retrieval.
 */
export const stateFoundResultSchema =
  z
    .object({
      found:
        z.literal(
          true,
        ),

      state:
        structuralStateSchema,

      access:
        stateAccessSchema,
    })
    .strict();


/**
 * Missing state result.
 */
export const stateMissingResultSchema =
  z
    .object({
      found:
        z.literal(
          false,
        ),

      reason:
        z.literal(
          "missing",
        ),

      access:
        stateAccessSchema,
    })
    .strict();


/**
 * Denied state result.
 *
 * Missing and denied remain separate service outcomes, even when the
 * HTTP disclosure policy later chooses a less specific public message.
 */
export const stateDeniedResultSchema =
  z
    .object({
      found:
        z.literal(
          false,
        ),

      reason:
        z.literal(
          "denied",
        ),

      access:
        stateAccessSchema,
    })
    .strict();


/**
 * State-service result.
 */
export const getStateResultSchema =
  z.discriminatedUnion(
    "found",
    [
      stateFoundResultSchema,
      stateMissingResultSchema,
      stateDeniedResultSchema,
    ],
  );


/**
 * Public state-route response body before the generic API envelope is
 * added by response.ts.
 */
export const stateResponseSchema =
  z
    .object({
      state:
        structuralStateSchema,

      access:
        stateAccessSchema,

      viewing_regime:
        effectiveStateRegimeSchema,
    })
    .strict();


/**
 * Inferred API types.
 */
export type StateStatus =
  z.infer<
    typeof stateStatusSchema
  >;


export type StateEpistemicStatus =
  z.infer<
    typeof stateEpistemicStatusSchema
  >;


export type StateAcceptanceBasis =
  z.infer<
    typeof stateAcceptanceBasisSchema
  >;


export type StateAcceptanceStatus =
  z.infer<
    typeof stateAcceptanceStatusSchema
  >;


export type StabilizationCandidate =
  z.infer<
    typeof stabilizationCandidateSchema
  >;


export type StateMembers =
  z.infer<
    typeof stateMembersSchema
  >;


export type StabilizationCriterion =
  z.infer<
    typeof stabilizationCriterionSchema
  >;


export type StabilizationAcceptance =
  z.infer<
    typeof stabilizationAcceptanceSchema
  >;


export type StabilizationUnresolved =
  z.infer<
    typeof stabilizationUnresolvedSchema
  >;


export type StabilizationEvidence =
  z.infer<
    typeof stabilizationEvidenceSchema
  >;


export type StabilizationConsequence =
  z.infer<
    typeof stabilizationConsequenceSchema
  >;


export type StabilizationRequest =
  z.infer<
    typeof stabilizationRequestSchema
  >;


/**
 * Backward-compatible route type name.
 */
export type StabilizeRequestBody =
  StabilizationRequest;


export type StateAcceptanceResult =
  z.infer<
    typeof stateAcceptanceResultSchema
  >;


export type StateAcceptance =
  z.infer<
    typeof stateAcceptanceSchema
  >;


export type EffectiveStateRegime =
  z.infer<
    typeof effectiveStateRegimeSchema
  >;


export type StateLineage =
  z.infer<
    typeof stateLineageSchema
  >;


export type StructuralState =
  z.infer<
    typeof structuralStateSchema
  >;


export type StabilizedState =
  z.infer<
    typeof stabilizedStateSchema
  >;


export type StabilizationOperation =
  z.infer<
    typeof stabilizationOperationSchema
  >;


export type StabilizationResult =
  z.infer<
    typeof stabilizationResultSchema
  >;


export type StateParams =
  z.infer<
    typeof stateParamsSchema
  >;


export type StateQuery =
  z.infer<
    typeof stateQuerySchema
  >;


export type StateAccess =
  z.infer<
    typeof stateAccessSchema
  >;


export type StateFoundResult =
  z.infer<
    typeof stateFoundResultSchema
  >;


export type StateMissingResult =
  z.infer<
    typeof stateMissingResultSchema
  >;


export type StateDeniedResult =
  z.infer<
    typeof stateDeniedResultSchema
  >;


export type GetStateResult =
  z.infer<
    typeof getStateResultSchema
  >;


export type StateResponse =
  z.infer<
    typeof stateResponseSchema
  >;
