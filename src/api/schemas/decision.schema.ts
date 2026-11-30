/**
 * NIMMS / SAI
 * Decision API schemas.
 *
 * This module defines the transport contracts for attributable
 * structural decisions.
 *
 * A decision records an explicit disposition reached from declared
 * candidates, criteria, evidence, authority, and review boundaries.
 *
 * It owns structural shape only.
 *
 * It does NOT determine:
 *
 *   - whether a decision is universally correct;
 *   - whether evidence is sufficient;
 *   - whether the selected candidate is true;
 *   - whether the decision is authorized for execution;
 *   - whether review has actually occurred;
 *   - whether a decision should be stabilized;
 *   - whether a selected option may produce external consequences;
 *   - whether rejected alternatives should disappear.
 *
 * Core invariants:
 *
 *   decided        != universally true
 *   selected       != stabilized
 *   selected       != executed
 *   rejected       != erased
 *   deferred       != failed
 *   reviewed       != infallible
 *   recommendation != authority
 *   decision       != consequence execution
 */

import {
  z,
} from "zod";

import {
  COMMON_SCHEMA_LIMITS,
  addDuplicateIssue,
  addOverlapIssue,
  classifiedEvidenceSchema,
  consequenceWithDefaults,
  criterionSchema,
  descriptionSchema,
  identifierArraySchema,
  identifierSchema,
  labeledStructuralReferenceSchema,
  labelsSchema,
  objectiveSchema,
  regimeSchema,
  shortIdentifierSchema,
  structuralNameSchema,
  timestampSchema,
} from "./common.schema";


/**
 * How the decision was reached.
 *
 * `select`
 *     One or more candidates were explicitly selected.
 *
 * `reconcile`
 *     Candidate structures were combined into a resulting candidate.
 *
 * `branch`
 *     Multiple alternatives remain active in separate branches.
 *
 * `defer`
 *     The decision boundary intentionally postpones disposition.
 *
 * `reject`
 *     No candidate was accepted under the declared criteria.
 *
 * `recommend`
 *     A non-binding recommendation was recorded.
 */
export const decisionModeSchema =
  z.enum([
    "select",
    "reconcile",
    "branch",
    "defer",
    "reject",
    "recommend",
  ]);


/**
 * Lifecycle status of a decision.
 *
 * `proposed`
 *     Decision candidate exists but has not been finalized.
 *
 * `decided`
 *     A disposition has been recorded.
 *
 * `conditionally-decided`
 *     A disposition exists with retained conditions, conflicts,
 *     unknowns, review requirements, or expiration.
 *
 * `deferred`
 *     No final disposition has been reached.
 *
 * `superseded`
 *     A later decision replaced this decision's active role without
 *     deleting its history.
 *
 * `revoked`
 *     The decision was explicitly withdrawn while remaining in
 *     lineage.
 *
 * `historical`
 *     The decision remains attributable but is no longer active.
 */
export const decisionStatusSchema =
  z.enum([
    "proposed",
    "decided",
    "conditionally-decided",
    "deferred",
    "superseded",
    "revoked",
    "historical",
  ]);


/**
 * Epistemic status retained by a decision.
 *
 * Decisions are declared, inferred, generated, or unknown. They are
 * not direct observations.
 */
export const decisionEpistemicStatusSchema =
  z.enum([
    "declared",
    "inferred",
    "generated",
    "unknown",
  ]);


/**
 * Disposition of one decision candidate.
 */
export const decisionCandidateDispositionSchema =
  z.enum([
    "selected",
    "recommended",
    "reconciled",
    "preserved",
    "branched",
    "rejected",
    "superseded",
    "deferred",
    "unresolved",
  ]);


/**
 * Review state attached to a decision.
 *
 * `required` does not mean completed.
 *
 * `completed` does not mean approved.
 */
export const decisionReviewStatusSchema =
  z.enum([
    "not-required",
    "required",
    "pending",
    "completed",
    "rejected",
  ]);


/**
 * Decision candidate.
 *
 * Candidate existence and type compatibility remain service
 * responsibilities.
 */
export const decisionCandidateSchema =
  labeledStructuralReferenceSchema
    .extend({
      branch_id:
        identifierSchema
          .optional(),

      source_operation_id:
        identifierSchema
          .optional(),

      evaluation_id:
        identifierSchema
          .optional(),

      resolution_id:
        identifierSchema
          .optional(),
    })
    .strict();


/**
 * Criterion applied during decision formation.
 */
export const decisionCriterionSchema =
  criterionSchema;


/**
 * Decision behavior fixed before the decision operation.
 */
export const decisionPolicySchema =
  z
    .object({
      mode:
        decisionModeSchema,

      criteria:
        z
          .array(
            decisionCriterionSchema,
          )
          .max(
            COMMON_SCHEMA_LIMITS
              .collection,
          )
          .default([]),

      minimum_evidence:
        z
          .number()
          .int()
          .min(0)
          .max(
            COMMON_SCHEMA_LIMITS
              .structuralMembers,
          )
          .default(1),

      preserve_alternatives:
        z
          .boolean()
          .default(true),

      preserve_conflicts:
        z
          .boolean()
          .default(true),

      allow_unknowns:
        z
          .boolean()
          .default(true),

      allow_defer:
        z
          .boolean()
          .default(true),

      require_review:
        z
          .boolean()
          .default(false),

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
              criterion.id,
          ),
          [
            "criteria",
          ],
          "Decision criterion identifiers must be unique.",
          context,
        );

        if (
          (
            value.mode === "select"
            || value.mode === "reconcile"
            || value.mode === "recommend"
          )
          && value.criteria.length === 0
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "criteria",
            ],

            message:
              "Selection, reconciliation, and recommendation require at least one declared criterion.",
          });
        }

        if (
          value.mode === "defer"
          && !value.allow_defer
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "allow_defer",
            ],

            message:
              "Deferred decision mode requires allow_defer=true.",
          });
        }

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
      },
    );


/**
 * Optional references to upstream structural operations.
 */
export const decisionReferencesSchema =
  z
    .object({
      state_id:
        identifierSchema
          .optional(),

      proposal_id:
        identifierSchema
          .optional(),

      evaluation_id:
        identifierSchema
          .optional(),

      alignment_id:
        identifierSchema
          .optional(),

      differentiation_id:
        identifierSchema
          .optional(),

      resolution_id:
        identifierSchema
          .optional(),

      record_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .largeCollection,
        )
          .default([]),
    })
    .strict()
    .superRefine(
      (
        value,
        context,
      ) => {
        const references = [
          value.state_id,
          value.proposal_id,
          value.evaluation_id,
          value.alignment_id,
          value.differentiation_id,
          value.resolution_id,
          ...value.record_ids,
        ].filter(
          (
            item,
          ): item is string =>
            item !== undefined,
        );

        addDuplicateIssue(
          references,
          [],
          "Decision references must not repeat the same structural record.",
          context,
        );
      },
    );


/**
 * Evidence submitted for decision formation.
 */
export const decisionEvidenceSchema =
  classifiedEvidenceSchema;


/**
 * Decision consequence declaration.
 *
 * C2 is the conservative default because a decision is a user-facing
 * structural disposition. It does not by itself execute an external
 * consequence.
 */
export const decisionConsequenceSchema =
  consequenceWithDefaults({
    declared:
      "C2",

    reversible:
      true,

    surfaces: [
      "structural-memory",
      "decision-record",
      "candidate-graph",
    ],

    reviewDeclared:
      false,
  });


/**
 * Canonical decision request.
 *
 * This schema can support a dedicated decision route or internal
 * decision adapter without coupling the transport contract to one
 * particular operator implementation.
 */
export const decisionRequestSchema =
  z
    .object({
      candidates:
        z
          .array(
            decisionCandidateSchema,
          )
          .min(1)
          .max(
            COMMON_SCHEMA_LIMITS
              .collection,
          ),

      policy:
        decisionPolicySchema,

      references:
        decisionReferencesSchema
          .optional(),

      evidence:
        decisionEvidenceSchema
          .optional(),

      objective:
        objectiveSchema,

      regime:
        regimeSchema
          .optional(),

      consequence:
        decisionConsequenceSchema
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
        addDuplicateIssue(
          value.candidates.map(
            candidate =>
              candidate.id,
          ),
          [
            "candidates",
          ],
          "Decision candidates must be unique.",
          context,
        );

        if (
          value.policy.require_review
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
              "Required decision review must be declared at the consequence boundary.",
          });
        }

        if (
          value.policy.mode === "branch"
          && value.candidates.length < 2
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "candidates",
            ],

            message:
              "Branch decision mode requires at least two candidates.",
          });
        }

        if (
          value.policy.mode === "reconcile"
          && value.candidates.length < 2
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "candidates",
            ],

            message:
              "Reconciliation requires at least two candidates.",
          });
        }
      },
    );


/**
 * Alias suitable for a future decision route.
 */
export const decideRequestSchema =
  decisionRequestSchema;


/**
 * Result for one candidate participating in a decision.
 */
export const decisionCandidateResultSchema =
  z
    .object({
      candidate_id:
        identifierSchema,

      disposition:
        decisionCandidateDispositionSchema,

      evidence_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .largeCollection,
        )
          .default([]),

      criterion_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .collection,
        )
          .default([]),

      rationale:
        descriptionSchema
          .optional(),

      resulting_branch_id:
        identifierSchema
          .optional(),
    })
    .strict();


/**
 * Review record retained by a decision.
 */
export const decisionReviewSchema =
  z
    .object({
      status:
        decisionReviewStatusSchema,

      review_id:
        identifierSchema
          .optional(),

      reviewer_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .collection,
        )
          .default([]),

      completed_at:
        timestampSchema
          .optional(),

      outcome:
        z
          .enum([
            "approved",
            "rejected",
            "changes-requested",
            "recorded",
          ])
          .optional(),
    })
    .strict()
    .superRefine(
      (
        value,
        context,
      ) => {
        if (
          value.status === "not-required"
          && (
            value.review_id !== undefined
            || value.reviewer_ids.length > 0
            || value.completed_at !== undefined
            || value.outcome !== undefined
          )
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            message:
              "A non-required review cannot carry review-completion metadata.",
          });
        }

        if (
          (
            value.status === "required"
            || value.status === "pending"
            || value.status === "completed"
            || value.status === "rejected"
          )
          && value.review_id === undefined
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "review_id",
            ],

            message:
              "The declared review state requires a review identifier.",
          });
        }

        if (
          value.status === "completed"
          && value.completed_at === undefined
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "completed_at",
            ],

            message:
              "A completed review requires a completion timestamp.",
          });
        }

        if (
          value.status === "completed"
          && value.outcome === undefined
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "outcome",
            ],

            message:
              "A completed review requires an explicit outcome.",
          });
        }

        if (
          value.status === "rejected"
          && value.outcome !== "rejected"
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "outcome",
            ],

            message:
              "A rejected review state must retain the rejected outcome.",
          });
        }
      },
    );


/**
 * Decision lineage.
 *
 * Inputs, upstream operations, supersession, and branches remain
 * separate relationships.
 */
export const decisionLineageSchema =
  z
    .object({
      record_id:
        identifierSchema,

      parent_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .collection,
        )
          .default([]),

      source_operation_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .collection,
        )
          .default([]),

      candidate_ids:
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

      preserved_branch_ids:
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
        addOverlapIssue(
          value.supersedes,
          value.superseded_by,
          [
            "supersedes",
          ],
          "A decision cannot both supersede and be superseded by the same decision.",
          context,
        );
      },
    );


/**
 * Canonical decision record.
 */
export const decisionRecordSchema =
  z
    .object({
      id:
        identifierSchema,

      status:
        decisionStatusSchema,

      mode:
        decisionModeSchema,

      epistemic_status:
        decisionEpistemicStatusSchema,

      objective_id:
        shortIdentifierSchema,

      candidates:
        z
          .array(
            decisionCandidateResultSchema,
          )
          .min(1)
          .max(
            COMMON_SCHEMA_LIMITS
              .collection,
          ),

      selected_candidate_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .collection,
        )
          .default([]),

      recommended_candidate_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .collection,
        )
          .default([]),

      rejected_candidate_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .collection,
        )
          .default([]),

      preserved_candidate_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .collection,
        )
          .default([]),

      resulting_candidate_id:
        identifierSchema
          .optional(),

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
          .default([])
          .superRefine(
            (
              values,
              context,
            ) => {
              addDuplicateIssue(
                values,
                [],
                "Decision unknowns must be unique.",
                context,
              );
            },
          ),

      conditions:
        z
          .array(
            descriptionSchema,
          )
          .max(
            COMMON_SCHEMA_LIMITS
              .collection,
          )
          .default([])
          .superRefine(
            (
              values,
              context,
            ) => {
              addDuplicateIssue(
                values,
                [],
                "Decision conditions must be unique.",
                context,
              );
            },
          ),

      rationale:
        descriptionSchema
          .optional(),

      review:
        decisionReviewSchema,

      effective_at:
        timestampSchema
          .optional(),

      expires_at:
        timestampSchema
          .optional(),

      decided_at:
        timestampSchema,

      lineage:
        decisionLineageSchema,

      labels:
        labelsSchema,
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
              candidate.candidate_id,
          );

        const knownCandidates =
          new Set(
            candidateIds,
          );

        addDuplicateIssue(
          candidateIds,
          [
            "candidates",
          ],
          "Decision candidate results must be unique.",
          context,
        );

        validateKnownCandidateIds(
          value.selected_candidate_ids,
          knownCandidates,
          [
            "selected_candidate_ids",
          ],
          "Selected candidate",
          context,
        );

        validateKnownCandidateIds(
          value.recommended_candidate_ids,
          knownCandidates,
          [
            "recommended_candidate_ids",
          ],
          "Recommended candidate",
          context,
        );

        validateKnownCandidateIds(
          value.rejected_candidate_ids,
          knownCandidates,
          [
            "rejected_candidate_ids",
          ],
          "Rejected candidate",
          context,
        );

        validateKnownCandidateIds(
          value.preserved_candidate_ids,
          knownCandidates,
          [
            "preserved_candidate_ids",
          ],
          "Preserved candidate",
          context,
        );

        addOverlapIssue(
          value.selected_candidate_ids,
          value.rejected_candidate_ids,
          [
            "selected_candidate_ids",
          ],
          "A candidate cannot be both selected and rejected.",
          context,
        );

        addOverlapIssue(
          value.recommended_candidate_ids,
          value.rejected_candidate_ids,
          [
            "recommended_candidate_ids",
          ],
          "A candidate cannot be both recommended and rejected.",
          context,
        );

        if (
          value.resulting_candidate_id
          !== undefined
          && !knownCandidates.has(
            value.resulting_candidate_id,
          )
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "resulting_candidate_id",
            ],

            message:
              "The resulting candidate must appear in the decision candidate results.",
          });
        }

        if (
          value.mode === "select"
          && value.status === "decided"
          && value.selected_candidate_ids.length === 0
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "selected_candidate_ids",
            ],

            message:
              "A completed selection decision requires at least one selected candidate.",
          });
        }

        if (
          value.mode === "recommend"
          && value.status === "decided"
          && value.recommended_candidate_ids.length === 0
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "recommended_candidate_ids",
            ],

            message:
              "A completed recommendation requires at least one recommended candidate.",
          });
        }

        if (
          value.mode === "reconcile"
          && value.status === "decided"
          && value.resulting_candidate_id === undefined
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "resulting_candidate_id",
            ],

            message:
              "A completed reconciliation requires a resulting candidate.",
          });
        }

        if (
          value.mode === "defer"
          && value.status !== "deferred"
          && value.status !== "conditionally-decided"
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "status",
            ],

            message:
              "Deferred decision mode requires deferred or conditionally-decided status.",
          });
        }

        if (
          value.status === "decided"
          && (
            value.conflicts.length > 0
            || value.unknowns.length > 0
            || value.conditions.length > 0
            || value.review.status === "pending"
            || value.review.status === "required"
          )
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "status",
            ],

            message:
              "A decision retaining conflicts, unknowns, conditions, or pending review must be conditionally decided.",
          });
        }

        if (
          value.effective_at !== undefined
          && value.expires_at !== undefined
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
              "Decision expiration must occur after its effective time.",
          });
        }

        if (
          value.lineage
            .supersedes
            .includes(
              value.id,
            )
          || value.lineage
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
            ],

            message:
              "A decision cannot supersede itself.",
          });
        }

        const lineageCandidates =
          new Set(
            value.lineage
              .candidate_ids,
          );

        if (
          candidateIds.some(
            candidateId =>
              !lineageCandidates.has(
                candidateId,
              ),
          )
          || value.lineage
            .candidate_ids
            .some(
              candidateId =>
                !knownCandidates.has(
                  candidateId,
                ),
            )
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "lineage",
              "candidate_ids",
            ],

            message:
              "Decision lineage candidates must exactly match the decision candidate results.",
          });
        }

        for (
          const candidate
          of value.candidates
        ) {
          validateCandidateDispositionMembership(
            candidate,
            value,
            context,
          );
        }
      },
    );


/**
 * Summary projection suitable for recall and state membership.
 */
export const decisionSummarySchema =
  decisionRecordSchema
    .omit({
      conflicts:
        true,

      unknowns:
        true,

      conditions:
        true,

      rationale:
        true,

      lineage:
        true,
    })
    .extend({
      conflict_count:
        z
          .number()
          .int()
          .min(0),

      unknown_count:
        z
          .number()
          .int()
          .min(0),

      condition_count:
        z
          .number()
          .int()
          .min(0),

      lineage_record_id:
        identifierSchema,
    })
    .strict();


/**
 * Decision operation representation.
 *
 * This remains deliberately generic because the decision may originate
 * from a dedicated DECIDE boundary or from a bounded RESOLVE workflow.
 */
export const decisionOperationSchema =
  z
    .object({
      id:
        identifierSchema,

      operator:
        z.enum([
          "DECIDE",
          "RESOLVE",
        ]),

      context_id:
        identifierSchema,
    })
    .strict();


/**
 * Canonical decision result.
 */
export const decisionResultSchema =
  z
    .object({
      decision:
        decisionRecordSchema,

      operation:
        decisionOperationSchema,

      lineage:
        decisionLineageSchema,
    })
    .strict()
    .superRefine(
      (
        value,
        context,
      ) => {
        if (
          value.decision.lineage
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
              "Decision lineage and result lineage must identify the same record.",
          });
        }
      },
    );


/**
 * Validate aggregate candidate references.
 */
function validateKnownCandidateIds(
  values:
    readonly string[],

  known:
    ReadonlySet<string>,

  path:
    readonly (
      string | number
    )[],

  label:
    string,

  context:
    z.RefinementCtx,
): void {
  for (
    const identifier
    of values
  ) {
    if (
      !known.has(
        identifier,
      )
    ) {
      context.addIssue({
        code:
          z.ZodIssueCode.custom,

        path: [
          ...path,
        ],

        message:
          `${label} "${identifier}" is absent from the decision candidate results.`,
      });
    }
  }
}


/**
 * Ensure candidate-level disposition agrees with aggregate decision
 * collections.
 */
function validateCandidateDispositionMembership(
  candidate:
    z.infer<
      typeof decisionCandidateResultSchema
    >,

  decision:
    {
      readonly selected_candidate_ids:
        readonly string[];

      readonly recommended_candidate_ids:
        readonly string[];

      readonly rejected_candidate_ids:
        readonly string[];

      readonly preserved_candidate_ids:
        readonly string[];
    },

  context:
    z.RefinementCtx,
): void {
  const identifier =
    candidate.candidate_id;

  const expectedCollection =
    candidate.disposition === "selected"
      ? decision.selected_candidate_ids
      : candidate.disposition === "recommended"
        ? decision.recommended_candidate_ids
        : candidate.disposition === "rejected"
          ? decision.rejected_candidate_ids
          : candidate.disposition === "preserved"
            ? decision.preserved_candidate_ids
            : null;

  if (
    expectedCollection !== null
    && !expectedCollection.includes(
      identifier,
    )
  ) {
    context.addIssue({
      code:
        z.ZodIssueCode.custom,

      path: [
        "candidates",
      ],

      message:
        `Candidate "${identifier}" disposition does not match its aggregate decision classification.`,
    });
  }
}


/**
 * Inferred API types.
 */
export type DecisionMode =
  z.infer<
    typeof decisionModeSchema
  >;


export type DecisionStatus =
  z.infer<
    typeof decisionStatusSchema
  >;


export type DecisionEpistemicStatus =
  z.infer<
    typeof decisionEpistemicStatusSchema
  >;


export type DecisionCandidateDisposition =
  z.infer<
    typeof decisionCandidateDispositionSchema
  >;


export type DecisionReviewStatus =
  z.infer<
    typeof decisionReviewStatusSchema
  >;


export type DecisionCandidate =
  z.infer<
    typeof decisionCandidateSchema
  >;


export type DecisionCriterion =
  z.infer<
    typeof decisionCriterionSchema
  >;


export type DecisionPolicy =
  z.infer<
    typeof decisionPolicySchema
  >;


export type DecisionReferences =
  z.infer<
    typeof decisionReferencesSchema
  >;


export type DecisionEvidence =
  z.infer<
    typeof decisionEvidenceSchema
  >;


export type DecisionConsequence =
  z.infer<
    typeof decisionConsequenceSchema
  >;


export type DecisionRequest =
  z.infer<
    typeof decisionRequestSchema
  >;


export type DecideRequestBody =
  DecisionRequest;


export type DecisionCandidateResult =
  z.infer<
    typeof decisionCandidateResultSchema
  >;


export type DecisionReview =
  z.infer<
    typeof decisionReviewSchema
  >;


export type DecisionLineage =
  z.infer<
    typeof decisionLineageSchema
  >;


export type DecisionRecord =
  z.infer<
    typeof decisionRecordSchema
  >;


export type DecisionSummary =
  z.infer<
    typeof decisionSummarySchema
  >;


export type DecisionOperation =
  z.infer<
    typeof decisionOperationSchema
  >;


export type DecisionResult =
  z.infer<
    typeof decisionResultSchema
  >;
