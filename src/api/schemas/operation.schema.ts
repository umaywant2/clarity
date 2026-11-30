/**
 * NIMMS / SAI
 * Operation API schemas.
 *
 * This module defines the canonical transport representation for an
 * attributable structural operation.
 *
 * An operation records:
 *
 *   - what was requested;
 *   - which operator was involved;
 *   - which context governed the operation;
 *   - what authority/risk boundary was encountered;
 *   - whether execution occurred;
 *   - which structural records were consumed or produced;
 *   - what lineage was written;
 *   - how the operation terminated.
 *
 * It owns structural shape only.
 *
 * It does NOT determine:
 *
 *   - whether an observation is true;
 *   - whether authority should be granted;
 *   - whether OpenRisk should permit execution;
 *   - whether evidence is sufficient;
 *   - whether a candidate should be accepted;
 *   - whether an output should be stabilized;
 *   - whether a completed operation establishes truth.
 *
 * Core invariants:
 *
 *   requested       != authorized
 *   authorized      != executed
 *   executed        != successful
 *   successful      != true
 *   denied          != failed
 *   gated           != failed
 *   rejected        != erased
 *   capability      != authority
 *   model output    != canonical state
 *   operation       != lineage
 */

import {
  z,
} from "zod";

import {
  COMMON_SCHEMA_LIMITS,
  addDuplicateIssue,
  addOverlapIssue,
  consequenceLevelSchema,
  descriptionSchema,
  identifierArraySchema,
  identifierSchema,
  shortIdentifierSchema,
  structuralNameSchema,
  timestampSchema,
} from "./common.schema";


/**
 * Canonical SAI operators.
 *
 * PROPOSE and EVALUATE are included as application-level structural
 * operators because the API already exposes them as attributable
 * operations.
 */
export const operationOperatorSchema =
  z.enum([
    "OBSERVE",
    "RELATE",
    "ALIGN",
    "DIFFERENTIATE",
    "RESOLVE",
    "STABILIZE",
    "RECALL",
    "PROPOSE",
    "EVALUATE",
    "DECIDE",
  ]);


/**
 * Broad operation class.
 *
 * This is intentionally separate from the operator name so consumers
 * do not need to derive mutation semantics from string matching.
 */
export const operationClassSchema =
  z.enum([
    "read",
    "write",
    "evaluate",
    "transform",
    "propose",
  ]);


/**
 * Operation lifecycle.
 *
 * `requested`
 *     Operation exists but has not crossed authority/risk gates.
 *
 * `authorized`
 *     Required authority has been verified.
 *
 * `gated`
 *     OpenRisk prevented execution or requires escalation/review.
 *
 * `executing`
 *     Operator execution has begun.
 *
 * `completed`
 *     Operator finished and its result was recorded.
 *
 * `denied`
 *     Authority verification explicitly denied execution.
 *
 * `rejected`
 *     Operation or candidate was structurally rejected after
 *     evaluation without being erased.
 *
 * `failed`
 *     Runtime execution failed.
 *
 * `canceled`
 *     Operation was intentionally abandoned before completion.
 */
export const operationStatusSchema =
  z.enum([
    "requested",
    "authorized",
    "gated",
    "executing",
    "completed",
    "denied",
    "rejected",
    "failed",
    "canceled",
  ]);


/**
 * Whether the operator produced a structural outcome.
 *
 * Operation status and outcome remain separate.
 *
 * Example:
 *
 *   status  = completed
 *   outcome = inconclusive
 *
 * is entirely valid.
 */
export const operationOutcomeSchema =
  z.enum([
    "accepted",
    "recorded",
    "resolved",
    "partially-resolved",
    "stabilized",
    "conditionally-stabilized",
    "recalled",
    "proposed",
    "evaluated",
    "inconclusive",
    "deferred",
    "branched",
    "rejected",
    "denied",
    "gated",
    "no-result",
    "failed",
  ]);


/**
 * Origin of an operation.
 */
export const operationOriginSchema =
  z.enum([
    "http",
    "queue",
    "scheduled",
    "mcp",
    "internal",
    "test",
  ]);


/**
 * Authority verification outcome retained by the operation.
 *
 * This records what the authority boundary concluded.
 *
 * It does not itself perform authorization.
 */
export const operationAuthorityStatusSchema =
  z.enum([
    "not-checked",
    "verified",
    "denied",
    "revoked",
    "invalid-delegation",
  ]);


/**
 * Authority record retained by an operation.
 */
export const operationAuthoritySchema =
  z
    .object({
      status:
        operationAuthorityStatusSchema,

      subject:
        identifierSchema
          .optional(),

      verifier:
        structuralNameSchema
          .optional(),

      scopes:
        z
          .array(
            structuralNameSchema,
          )
          .max(
            COMMON_SCHEMA_LIMITS
              .collection,
          )
          .default([]),

      delegation_id:
        identifierSchema
          .optional(),

      review_id:
        identifierSchema
          .optional(),

      verified_at:
        timestampSchema
          .optional(),
    })
    .strict()
    .superRefine(
      (
        value,
        context,
      ) => {
        addDuplicateIssue(
          value.scopes,
          [
            "scopes",
          ],
          "Verified authority scopes must be unique.",
          context,
        );

        if (
          value.status === "verified"
          && (
            value.subject === undefined
            || value.verifier === undefined
          )
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            message:
              "Verified authority requires a subject and verifier.",
          });
        }

        if (
          value.status === "not-checked"
          && (
            value.subject !== undefined
            || value.verifier !== undefined
            || value.scopes.length > 0
            || value.delegation_id !== undefined
            || value.verified_at !== undefined
          )
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            message:
              "Unchecked authority cannot carry verified authority metadata.",
          });
        }
      },
    );


/**
 * OpenRisk decision retained by an operation.
 */
export const operationRiskStatusSchema =
  z.enum([
    "not-classified",
    "classified",
    "allowed",
    "gated",
    "review-required",
    "escalated",
  ]);


/**
 * Risk/consequence record.
 *
 * Declared and effective consequence remain separate because OpenRisk
 * may classify an operation differently from its initiating request.
 */
export const operationRiskSchema =
  z
    .object({
      status:
        operationRiskStatusSchema,

      declared_consequence:
        consequenceLevelSchema,

      effective_consequence:
        consequenceLevelSchema
          .optional(),

      reversible:
        z.boolean(),

      surfaces:
        z
          .array(
            structuralNameSchema,
          )
          .max(
            COMMON_SCHEMA_LIMITS
              .domains,
          )
          .default([]),

      review_required:
        z
          .boolean()
          .default(false),

      review_id:
        identifierSchema
          .optional(),

      classifier:
        structuralNameSchema
          .optional(),

      classified_at:
        timestampSchema
          .optional(),
    })
    .strict()
    .superRefine(
      (
        value,
        context,
      ) => {
        addDuplicateIssue(
          value.surfaces,
          [
            "surfaces",
          ],
          "Operation consequence surfaces must be unique.",
          context,
        );

        if (
          value.status !== "not-classified"
          && value.effective_consequence
          === undefined
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "effective_consequence",
            ],

            message:
              "A classified operation requires an effective consequence.",
          });
        }

        if (
          value.status === "not-classified"
          && (
            value.effective_consequence !== undefined
            || value.classifier !== undefined
            || value.classified_at !== undefined
          )
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            message:
              "An unclassified operation cannot carry classification metadata.",
          });
        }

        if (
          value.review_required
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
              "A required review must identify its review record.",
          });
        }
      },
    );


/**
 * Structural records consumed by an operation.
 *
 * Inputs remain explicit rather than being reverse-engineered from
 * output lineage.
 */
export const operationInputsSchema =
  z
    .object({
      record_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .structuralMembers,
        )
          .default([]),

      evidence_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .largeCollection,
        )
          .default([]),

      state_ids:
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

      operation_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .collection,
        )
          .default([]),
    })
    .strict();


/**
 * Structural records produced by an operation.
 *
 * An operation can complete with no outputs, for example an
 * inconclusive evaluation or bounded recall with no visible matches.
 */
export const operationOutputsSchema =
  z
    .object({
      record_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .structuralMembers,
        )
          .default([]),

      state_ids:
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

      branch_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .collection,
        )
          .default([]),

      lineage_record_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .collection,
        )
          .default([]),
    })
    .strict();


/**
 * Model involvement in an operation.
 *
 * This schema records model participation only.
 *
 * It grants no authority and does not change epistemic status.
 */
export const operationModelSchema =
  z
    .object({
      adapter:
        structuralNameSchema,

      model:
        z
          .string()
          .trim()
          .min(1)
          .max(256)
          .optional(),

      input_id:
        identifierSchema
          .optional(),

      output_id:
        identifierSchema,

      role:
        z.enum([
          "candidate-generation",
          "extraction",
          "summarization",
          "classification-assist",
          "evaluation-assist",
        ]),
    })
    .strict();


/**
 * Tool involvement in an operation.
 *
 * Tool capability remains separate from the authority record above.
 */
export const operationToolSchema =
  z
    .object({
      tool_id:
        identifierSchema,

      invocation_id:
        identifierSchema,

      status:
        z.enum([
          "requested",
          "authorized",
          "executed",
          "denied",
          "failed",
        ]),

      consequence:
        consequenceLevelSchema,
    })
    .strict();


/**
 * Timing retained by an operation.
 */
export const operationTimingSchema =
  z
    .object({
      requested_at:
        timestampSchema,

      authorized_at:
        timestampSchema
          .optional(),

      started_at:
        timestampSchema
          .optional(),

      completed_at:
        timestampSchema
          .optional(),
    })
    .strict()
    .superRefine(
      (
        value,
        context,
      ) => {
        const requested =
          Date.parse(
            value.requested_at,
          );

        if (
          value.authorized_at !== undefined
          && Date.parse(
            value.authorized_at,
          ) < requested
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "authorized_at",
            ],

            message:
              "Authorization cannot precede the operation request.",
          });
        }

        if (
          value.started_at !== undefined
          && Date.parse(
            value.started_at,
          ) < requested
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "started_at",
            ],

            message:
              "Operation execution cannot precede the request.",
          });
        }

        if (
          value.completed_at !== undefined
          && value.started_at !== undefined
          && Date.parse(
            value.completed_at,
          ) < Date.parse(
            value.started_at,
          )
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "completed_at",
            ],

            message:
              "Operation completion cannot precede execution start.",
          });
        }
      },
    );


/**
 * Bounded failure representation.
 *
 * Failure details intentionally remain simple and attributable. Raw
 * stack traces, provider objects, secrets, and arbitrary exception
 * payloads do not belong in canonical operation records.
 */
export const operationFailureSchema =
  z
    .object({
      code:
        structuralNameSchema,

      category:
        structuralNameSchema,

      message:
        descriptionSchema,

      retryable:
        z.boolean(),

      failed_at:
        timestampSchema,
    })
    .strict();


/**
 * Operation lineage.
 *
 * Parent operations, input records, outputs, and resulting branches
 * remain separate relationships.
 */
export const operationLineageSchema =
  z
    .object({
      record_id:
        identifierSchema,

      parent_operation_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .collection,
        )
          .default([]),

      input_record_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .structuralMembers,
        )
          .default([]),

      output_record_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .structuralMembers,
        )
          .default([]),

      branch_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .collection,
        )
          .default([]),

      supersedes_operation_ids:
        identifierArraySchema(
          COMMON_SCHEMA_LIMITS
            .collection,
        )
          .default([]),
    })
    .strict();


/**
 * Canonical operation record.
 */
export const operationRecordSchema =
  z
    .object({
      id:
        identifierSchema,

      operator:
        operationOperatorSchema,

      class:
        operationClassSchema,

      status:
        operationStatusSchema,

      outcome:
        operationOutcomeSchema
          .optional(),

      context_id:
        identifierSchema,

      correlation_id:
        z
          .string()
          .trim()
          .min(1)
          .max(128)
          .regex(
            /^[A-Za-z0-9._:-]+$/,
            "Operation correlation identifier is invalid.",
          ),

      origin:
        operationOriginSchema,

      observer_id:
        identifierSchema,

      objective_id:
        shortIdentifierSchema,

      regime_id:
        shortIdentifierSchema,

      authority:
        operationAuthoritySchema,

      risk:
        operationRiskSchema,

      inputs:
        operationInputsSchema,

      outputs:
        operationOutputsSchema,

      model:
        operationModelSchema
          .optional(),

      tools:
        z
          .array(
            operationToolSchema,
          )
          .max(
            COMMON_SCHEMA_LIMITS
              .collection,
          )
          .default([]),

      timing:
        operationTimingSchema,

      failure:
        operationFailureSchema
          .optional(),

      lineage:
        operationLineageSchema,

      labels:
        z
          .array(
            structuralNameSchema,
          )
          .max(
            COMMON_SCHEMA_LIMITS
              .domains,
          )
          .default([]),
    })
    .strict()
    .superRefine(
      (
        value,
        context,
      ) => {
        addDuplicateIssue(
          value.tools.map(
            tool =>
              tool.invocation_id,
          ),
          [
            "tools",
          ],
          "Tool invocation identifiers must be unique.",
          context,
        );

        addDuplicateIssue(
          value.labels,
          [
            "labels",
          ],
          "Operation labels must be unique.",
          context,
        );


        // ---------------------------------------------------
        // Authority / lifecycle consistency
        // ---------------------------------------------------

        if (
          value.status === "authorized"
          && value.authority.status
          !== "verified"
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "authority",
              "status",
            ],

            message:
              "An authorized operation requires verified authority.",
          });
        }

        if (
          value.status === "denied"
          && ![
            "denied",
            "revoked",
            "invalid-delegation",
          ].includes(
            value.authority.status,
          )
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "authority",
              "status",
            ],

            message:
              "A denied operation requires an explicit authority denial state.",
          });
        }


        // ---------------------------------------------------
        // Risk / lifecycle consistency
        // ---------------------------------------------------

        if (
          value.status === "gated"
          && ![
            "gated",
            "review-required",
            "escalated",
          ].includes(
            value.risk.status,
          )
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "risk",
              "status",
            ],

            message:
              "A gated operation requires an explicit OpenRisk gate, review, or escalation state.",
          });
        }


        // ---------------------------------------------------
        // Execution invariants
        // ---------------------------------------------------

        if (
          (
            value.status === "executing"
            || value.status === "completed"
          )
          && value.authority.status
          !== "verified"
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "authority",
              "status",
            ],

            message:
              "An executing or completed operation requires verified authority.",
          });
        }

        if (
          (
            value.status === "executing"
            || value.status === "completed"
          )
          && value.risk.status
          !== "allowed"
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "risk",
              "status",
            ],

            message:
              "An executing or completed operation requires an allowed OpenRisk state.",
          });
        }


        // ---------------------------------------------------
        // Outcome consistency
        // ---------------------------------------------------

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
              "A completed operation requires an explicit structural outcome.",
          });
        }

        if (
          value.status !== "completed"
          && value.outcome !== undefined
          && ![
            "gated",
            "denied",
            "rejected",
            "failed",
          ].includes(
            value.outcome,
          )
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "outcome",
            ],

            message:
              "A non-completed operation cannot declare a successful structural outcome.",
          });
        }

        if (
          value.status === "denied"
          && value.outcome !== "denied"
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "outcome",
            ],

            message:
              "A denied operation must retain denied outcome.",
          });
        }

        if (
          value.status === "gated"
          && value.outcome !== "gated"
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "outcome",
            ],

            message:
              "A gated operation must retain gated outcome.",
          });
        }

        if (
          value.status === "failed"
          && value.outcome !== "failed"
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "outcome",
            ],

            message:
              "A failed operation must retain failed outcome.",
          });
        }


        // ---------------------------------------------------
        // Failure consistency
        // ---------------------------------------------------

        if (
          value.status === "failed"
          && value.failure === undefined
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "failure",
            ],

            message:
              "A failed operation requires bounded failure metadata.",
          });
        }

        if (
          value.status !== "failed"
          && value.failure !== undefined
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "failure",
            ],

            message:
              "Failure metadata may appear only on a failed operation.",
          });
        }


        // ---------------------------------------------------
        // Timing consistency
        // ---------------------------------------------------

        if (
          value.status === "authorized"
          && value.timing.authorized_at
          === undefined
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "timing",
              "authorized_at",
            ],

            message:
              "An authorized operation requires an authorization timestamp.",
          });
        }

        if (
          value.status === "executing"
          && value.timing.started_at
          === undefined
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "timing",
              "started_at",
            ],

            message:
              "An executing operation requires a start timestamp.",
          });
        }

        if (
          value.status === "completed"
          && value.timing.completed_at
          === undefined
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "timing",
              "completed_at",
            ],

            message:
              "A completed operation requires a completion timestamp.",
          });
        }


        // ---------------------------------------------------
        // Lineage consistency
        // ---------------------------------------------------

        assertSameIdentifierSet(
          value.inputs.record_ids,
          value.lineage.input_record_ids,
          [
            "lineage",
            "input_record_ids",
          ],
          "Operation lineage input records must match operation input records.",
          context,
        );

        assertSameIdentifierSet(
          value.outputs.record_ids,
          value.lineage.output_record_ids,
          [
            "lineage",
            "output_record_ids",
          ],
          "Operation lineage output records must match operation output records.",
          context,
        );

        addOverlapIssue(
          value.lineage.parent_operation_ids,
          value.lineage.supersedes_operation_ids,
          [
            "lineage",
            "parent_operation_ids",
          ],
          "An operation cannot use the same operation as both parent and superseded operation.",
          context,
        );

        if (
          value.lineage
            .parent_operation_ids
            .includes(
              value.id,
            )
          || value.lineage
            .supersedes_operation_ids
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
              "An operation cannot be its own parent or superseded operation.",
          });
        }


        // ---------------------------------------------------
        // Model boundary
        // ---------------------------------------------------

        if (
          value.model !== undefined
          && value.model.output_id
          !== undefined
          && value.outputs
            .record_ids
            .includes(
              value.model.output_id,
            )
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "model",
              "output_id",
            ],

            message:
              "Raw model output cannot be represented directly as a canonical operation output record.",
          });
        }


        // ---------------------------------------------------
        // Tool boundary
        // ---------------------------------------------------

        for (
          const [
            index,
            tool,
          ]
          of value.tools.entries()
        ) {
          if (
            tool.status === "executed"
            && value.authority.status
            !== "verified"
          ) {
            context.addIssue({
              code:
                z.ZodIssueCode.custom,

              path: [
                "tools",
                index,
                "status",
              ],

              message:
                "An executed tool requires verified operation authority.",
            });
          }

          if (
            tool.status === "executed"
            && value.risk.status
            !== "allowed"
          ) {
            context.addIssue({
              code:
                z.ZodIssueCode.custom,

              path: [
                "tools",
                index,
                "status",
              ],

              message:
                "An executed tool requires an allowed OpenRisk state.",
            });
          }
        }
      },
    );


/**
 * Compact operation summary suitable for lineage, recall, and
 * state-history views.
 */
export const operationSummarySchema =
  operationRecordSchema
    .pick({
      id:
        true,

      operator:
        true,

      class:
        true,

      status:
        true,

      outcome:
        true,

      context_id:
        true,

      correlation_id:
        true,

      origin:
        true,

      objective_id:
        true,

      regime_id:
        true,

      timing:
        true,
    })
    .extend({
      authority_status:
        operationAuthorityStatusSchema,

      risk_status:
        operationRiskStatusSchema,

      declared_consequence:
        consequenceLevelSchema,

      effective_consequence:
        consequenceLevelSchema
          .optional(),

      lineage_record_id:
        identifierSchema,
    })
    .strict();


/**
 * Operation reference embedded by individual route results.
 *
 * This is intentionally small. The complete operation record remains
 * separately addressable.
 */
export const operationReferenceSchema =
  z
    .object({
      id:
        identifierSchema,

      operator:
        operationOperatorSchema,

      context_id:
        identifierSchema,
    })
    .strict();


/**
 * Canonical operation access record.
 *
 * Reading an operation does not alter operation lineage.
 */
export const operationAccessSchema =
  z
    .object({
      record_id:
        identifierSchema,

      accessed_at:
        timestampSchema,
    })
    .strict();


/**
 * Operation query parameters suitable for future operation retrieval
 * endpoints.
 */
export const operationQuerySchema =
  z
    .object({
      operator:
        operationOperatorSchema
          .optional(),

      status:
        operationStatusSchema
          .optional(),

      outcome:
        operationOutcomeSchema
          .optional(),

      context_id:
        identifierSchema
          .optional(),

      correlation_id:
        z
          .string()
          .trim()
          .min(1)
          .max(128)
          .regex(
            /^[A-Za-z0-9._:-]+$/,
          )
          .optional(),

      observer_id:
        identifierSchema
          .optional(),

      objective_id:
        shortIdentifierSchema
          .optional(),

      regime_id:
        shortIdentifierSchema
          .optional(),

      parent_operation_id:
        identifierSchema
          .optional(),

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
          .max(
            COMMON_SCHEMA_LIMITS
              .reference,
          )
          .optional(),
    })
    .strict();


/**
 * Ensure two collections describe exactly the same identifier set.
 *
 * Ordering is intentionally irrelevant for lineage equality.
 */
function assertSameIdentifierSet(
  first:
    readonly string[],

  second:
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
    first.length !== second.length
  ) {
    context.addIssue({
      code:
        z.ZodIssueCode.custom,

      path: [
        ...path,
      ],

      message,
    });

    return;
  }

  const firstSet =
    new Set(
      first,
    );

  if (
    second.some(
      identifier =>
        !firstSet.has(
          identifier,
        ),
    )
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
 * Inferred API types.
 */
export type OperationOperator =
  z.infer<
    typeof operationOperatorSchema
  >;


export type OperationClass =
  z.infer<
    typeof operationClassSchema
  >;


export type OperationStatus =
  z.infer<
    typeof operationStatusSchema
  >;


export type OperationOutcome =
  z.infer<
    typeof operationOutcomeSchema
  >;


export type OperationOrigin =
  z.infer<
    typeof operationOriginSchema
  >;


export type OperationAuthorityStatus =
  z.infer<
    typeof operationAuthorityStatusSchema
  >;


export type OperationAuthority =
  z.infer<
    typeof operationAuthoritySchema
  >;


export type OperationRiskStatus =
  z.infer<
    typeof operationRiskStatusSchema
  >;


export type OperationRisk =
  z.infer<
    typeof operationRiskSchema
  >;


export type OperationInputs =
  z.infer<
    typeof operationInputsSchema
  >;


export type OperationOutputs =
  z.infer<
    typeof operationOutputsSchema
  >;


export type OperationModel =
  z.infer<
    typeof operationModelSchema
  >;


export type OperationTool =
  z.infer<
    typeof operationToolSchema
  >;


export type OperationTiming =
  z.infer<
    typeof operationTimingSchema
  >;


export type OperationFailure =
  z.infer<
    typeof operationFailureSchema
  >;


export type OperationLineage =
  z.infer<
    typeof operationLineageSchema
  >;


export type OperationRecord =
  z.infer<
    typeof operationRecordSchema
  >;


export type OperationSummary =
  z.infer<
    typeof operationSummarySchema
  >;


export type OperationReference =
  z.infer<
    typeof operationReferenceSchema
  >;


export type OperationAccess =
  z.infer<
    typeof operationAccessSchema
  >;


export type OperationQuery =
  z.infer<
    typeof operationQuerySchema
  >;
