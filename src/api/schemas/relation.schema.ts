/**
 * NIMMS / SAI
 * Relation API schemas.
 *
 * This module defines the transport contracts for attributable
 * structural relations entering and leaving the API boundary.
 *
 * It owns structural shape only.
 *
 * It does NOT determine:
 *
 *   - whether either endpoint exists;
 *   - whether the endpoint types are compatible;
 *   - whether the relation is true;
 *   - whether evidence is sufficient;
 *   - whether the predicate implies causation;
 *   - whether a directed relation has an inverse;
 *   - whether a relation should be stabilized;
 *   - whether the caller has authority;
 *   - whether the relation may be persisted.
 *
 * Core invariants:
 *
 *   schema-valid relation != verified relationship
 *   relation              != causation
 *   direction             != symmetry
 *   symmetric             != bidirectional causation
 *   related               != equivalent
 *   confidence            != truth
 *   recorded              != stabilized
 *   superseded            != deleted
 */

import {
  z,
} from "zod";

import {
  COMMON_SCHEMA_LIMITS,
  addDuplicateIssue,
  addOverlapIssue,
  classifiedEvidenceSchema,
  confidenceSchema,
  consequenceWithDefaults,
  identifierSchema,
  labelsSchema,
  objectiveSchema,
  regimeSchema,
  structuralNameSchema,
  structuralReferenceSchema,
  timestampSchema,
} from "./common.schema";


/**
 * Epistemic states admitted by RELATE.
 *
 * `observed` is intentionally excluded.
 *
 * Records or events may be observed, but the relationship between
 * those records is declared, inferred, generated, or unknown.
 */
export const relationEpistemicStatusSchema =
  z.enum([
    "declared",
    "inferred",
    "generated",
    "unknown",
  ]);


/**
 * Lifecycle states of a relation record.
 *
 * `recorded`
 *     Relation has been admitted into structural memory.
 *
 * `superseded`
 *     A later relation replaces the active role of this relation
 *     without deleting its history.
 *
 * `rejected`
 *     Candidate relation remains attributable in lineage but is not
 *     admitted as active structural material.
 *
 * `historical`
 *     Relation remains available for recall but is no longer active in
 *     the current relation graph.
 */
export const relationStatusSchema =
  z.enum([
    "recorded",
    "superseded",
    "rejected",
    "historical",
  ]);


/**
 * Direction declared for a relation.
 *
 * `directed`
 *
 *   subject --predicate--> object
 *
 * `symmetric`
 *
 *   subject <--predicate--> object
 *
 * Symmetry is explicit. It is never inferred from predicate wording.
 */
export const relationDirectionSchema =
  z.enum([
    "directed",
    "symmetric",
  ]);


/**
 * Predicate vocabulary.
 *
 * The schema validates only a bounded structural identifier.
 * Predicate semantics belong to the relation registry or SAI RELATE
 * operator.
 */
export const relationPredicateSchema =
  structuralNameSchema;


/**
 * Relation endpoint.
 *
 * Endpoint existence and type compatibility remain service
 * responsibilities.
 */
export const relationEndpointSchema =
  structuralReferenceSchema;


/**
 * Evidence submitted for RELATE.
 *
 * Supporting, opposing, and excluded evidence remain separate.
 * Opposing evidence does not erase the relation or its support.
 */
export const relationEvidenceSchema =
  classifiedEvidenceSchema;


/**
 * RELATE consequence declaration.
 *
 * C1 is the conservative default because recording a relation changes
 * the structural relation graph but does not itself make an external
 * decision or execute an action.
 *
 * OpenRisk may assign a different effective consequence.
 */
export const relationConsequenceSchema =
  consequenceWithDefaults({
    declared:
      "C1",

    reversible:
      true,

    surfaces: [
      "structural-memory",
      "relation-graph",
    ],

    reviewDeclared:
      false,
  });


/**
 * Canonical POST /v1/relate request.
 */
export const relationRequestSchema =
  z
    .object({
      subject:
        relationEndpointSchema,

      predicate:
        relationPredicateSchema,

      object:
        relationEndpointSchema,

      direction:
        relationDirectionSchema
          .default(
            "directed",
          ),

      epistemic_status:
        relationEpistemicStatusSchema
          .default(
            "declared",
          ),

      confidence:
        confidenceSchema
          .optional(),

      evidence:
        relationEvidenceSchema
          .optional(),

      objective:
        objectiveSchema,

      regime:
        regimeSchema
          .optional(),

      consequence:
        relationConsequenceSchema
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
        /*
         * A relation may legitimately be self-referential, but it must
         * be explicit enough to survive inspection.
         *
         * Unknown endpoint types on a self-relation make the structural
         * meaning too ambiguous at the API boundary.
         */
        if (
          value.subject.id
          === value.object.id
          && value.subject.type
          === undefined
          && value.object.type
          === undefined
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "object",
              "type",
            ],

            message:
              "A self-referential relation must declare endpoint type information.",
          });
        }

        /*
         * When both endpoint references identify the same record, their
         * declared types cannot conflict.
         */
        if (
          value.subject.id
          === value.object.id
          && value.subject.type
          !== undefined
          && value.object.type
          !== undefined
          && value.subject.type
          !== value.object.type
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "object",
              "type",
            ],

            message:
              "The same endpoint identifier cannot declare conflicting types.",
          });
        }

        /*
         * The shared evidence schema already enforces uniqueness and
         * separation. Retain the operation-level checks so the complete
         * RELATE contract remains independently inspectable.
         */
        if (
          value.evidence
          !== undefined
        ) {
          addDuplicateIssue(
            value.evidence.supporting,
            [
              "evidence",
              "supporting",
            ],
            "Supporting relation evidence identifiers must be unique.",
            context,
          );

          addDuplicateIssue(
            value.evidence.opposing,
            [
              "evidence",
              "opposing",
            ],
            "Opposing relation evidence identifiers must be unique.",
            context,
          );

          addDuplicateIssue(
            value.evidence.excluded,
            [
              "evidence",
              "excluded",
            ],
            "Excluded relation evidence identifiers must be unique.",
            context,
          );

          addOverlapIssue(
            value.evidence.supporting,
            value.evidence.opposing,
            [
              "evidence",
              "supporting",
            ],
            "Relation evidence cannot be both supporting and opposing.",
            context,
          );

          addOverlapIssue(
            value.evidence.supporting,
            value.evidence.excluded,
            [
              "evidence",
              "supporting",
            ],
            "Relation evidence cannot be both supporting and excluded.",
            context,
          );

          addOverlapIssue(
            value.evidence.opposing,
            value.evidence.excluded,
            [
              "evidence",
              "opposing",
            ],
            "Relation evidence cannot be both opposing and excluded.",
            context,
          );
        }
      },
    );


/**
 * Backward-compatible route name.
 *
 * src/api/routes/relate.ts currently defines and consumes
 * `relateRequestSchema`. Keeping this alias makes migration to the
 * dedicated schema module a simple import change.
 */
export const relateRequestSchema =
  relationRequestSchema;


/**
 * Evidence retained on a recorded relation.
 *
 * Full evidence scope may be retained by the canonical kernel record,
 * while the ordinary API summary exposes the evidence classifications
 * needed to interpret the relation.
 */
export const relationRecordedEvidenceSchema =
  z
    .object({
      supporting:
        z
          .array(
            identifierSchema,
          )
          .max(
            COMMON_SCHEMA_LIMITS
              .largeCollection,
          )
          .default([]),

      opposing:
        z
          .array(
            identifierSchema,
          )
          .max(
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
        addDuplicateIssue(
          value.supporting,
          [
            "supporting",
          ],
          "Recorded supporting evidence identifiers must be unique.",
          context,
        );

        addDuplicateIssue(
          value.opposing,
          [
            "opposing",
          ],
          "Recorded opposing evidence identifiers must be unique.",
          context,
        );

        addOverlapIssue(
          value.supporting,
          value.opposing,
          [
            "supporting",
          ],
          "Recorded evidence cannot be both supporting and opposing.",
          context,
        );
      },
    );


/**
 * Summary of one attributable relation.
 *
 * This shape corresponds to the current route-facing RELATE result
 * while preserving enough information to inspect direction,
 * epistemic status, confidence, and evidentiary tension.
 */
export const relationSummarySchema =
  z
    .object({
      id:
        identifierSchema,

      status:
        relationStatusSchema,

      subject:
        relationEndpointSchema,

      predicate:
        relationPredicateSchema,

      object:
        relationEndpointSchema,

      direction:
        relationDirectionSchema,

      epistemic_status:
        relationEpistemicStatusSchema,

      confidence:
        confidenceSchema
          .optional(),

      evidence:
        relationRecordedEvidenceSchema,

      recorded_at:
        timestampSchema,

      labels:
        labelsSchema,

      supersedes:
        z
          .array(
            identifierSchema,
          )
          .max(
            COMMON_SCHEMA_LIMITS
              .collection,
          )
          .default([]),

      superseded_by:
        z
          .array(
            identifierSchema,
          )
          .max(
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
        addDuplicateIssue(
          value.supersedes,
          [
            "supersedes",
          ],
          "Superseded relation identifiers must be unique.",
          context,
        );

        addDuplicateIssue(
          value.superseded_by,
          [
            "superseded_by",
          ],
          "Superseding relation identifiers must be unique.",
          context,
        );

        if (
          value.supersedes.includes(
            value.id,
          )
          || value.superseded_by.includes(
            value.id,
          )
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "id",
            ],

            message:
              "A relation cannot supersede itself.",
          });
        }

        addOverlapIssue(
          value.supersedes,
          value.superseded_by,
          [
            "supersedes",
          ],
          "A relation cannot be represented as both superseded and superseding for the same record.",
          context,
        );

        if (
          value.subject.id
          === value.object.id
          && value.subject.type
          !== undefined
          && value.object.type
          !== undefined
          && value.subject.type
          !== value.object.type
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "object",
              "type",
            ],

            message:
              "The same relation endpoint cannot retain conflicting types.",
          });
        }
      },
    );


/**
 * Full relation representation.
 *
 * The full evidence scope and lineage are retained without converting
 * opposition, uncertainty, or supersession into deletion.
 */
export const relationRecordSchema =
  relationSummarySchema
    .extend({
      evidence_scope:
        relationEvidenceSchema,

      lineage:
        z
          .object({
            record_id:
              identifierSchema,

            parent_ids:
              z
                .array(
                  identifierSchema,
                )
                .max(
                  COMMON_SCHEMA_LIMITS
                    .collection,
                )
                .default([]),

            source_record_ids:
              z
                .array(
                  identifierSchema,
                )
                .max(
                  COMMON_SCHEMA_LIMITS
                    .collection,
                )
                .default([]),

            branch_id:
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
                value.parent_ids,
                [
                  "parent_ids",
                ],
                "Relation lineage parent identifiers must be unique.",
                context,
              );

              addDuplicateIssue(
                value.source_record_ids,
                [
                  "source_record_ids",
                ],
                "Relation source-record identifiers must be unique.",
                context,
              );

              addOverlapIssue(
                value.parent_ids,
                value.source_record_ids,
                [
                  "parent_ids",
                ],
                "A lineage identifier cannot be both a parent and an evidence source without an explicit separate edge.",
                context,
              );
            },
          ),
    })
    .strict();


/**
 * Operation representation returned with a successful RELATE result.
 */
export const relationOperationSchema =
  z
    .object({
      id:
        identifierSchema,

      operator:
        z.literal(
          "RELATE",
        ),

      context_id:
        identifierSchema,
    })
    .strict();


/**
 * Lineage representation returned with a successful RELATE result.
 */
export const relationLineageSchema =
  z
    .object({
      record_id:
        identifierSchema,
    })
    .strict();


/**
 * Canonical service/API result shape for a recorded relation.
 *
 * Route serialization may temporarily retain camelCase property names
 * until response vocabulary is normalized across the API.
 */
export const relationResultSchema =
  z
    .object({
      relation:
        relationSummarySchema,

      operation:
        relationOperationSchema,

      lineage:
        relationLineageSchema,
    })
    .strict();


/**
 * Optional inverse declaration.
 *
 * An inverse is an explicit structural relationship between
 * predicates. It is never inferred from the relation's direction.
 *
 * Example:
 *
 *   parent-of
 *       inverse
 *   child-of
 */
export const relationInverseSchema =
  z
    .object({
      predicate:
        relationPredicateSchema,

      inverse_predicate:
        relationPredicateSchema,
    })
    .strict()
    .superRefine(
      (
        value,
        context,
      ) => {
        if (
          value.predicate
          === value.inverse_predicate
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "inverse_predicate",
            ],

            message:
              "A predicate may be its own inverse only when modeled explicitly as a symmetric predicate.",
          });
        }
      },
    );


/**
 * Optional relation-type registry entry.
 *
 * This schema does not execute registry policy. It provides an
 * inspectable declaration for predicate direction, endpoint types,
 * and inverse relationships.
 */
export const relationTypeSchema =
  z
    .object({
      predicate:
        relationPredicateSchema,

      direction:
        relationDirectionSchema,

      subject_types:
        z
          .array(
            structuralNameSchema,
          )
          .max(
            COMMON_SCHEMA_LIMITS
              .collection,
          )
          .default([]),

      object_types:
        z
          .array(
            structuralNameSchema,
          )
          .max(
            COMMON_SCHEMA_LIMITS
              .collection,
          )
          .default([]),

      inverse_predicate:
        relationPredicateSchema
          .optional(),

      transitive:
        z
          .boolean()
          .default(false),

      reflexive:
        z
          .boolean()
          .default(false),
    })
    .strict()
    .superRefine(
      (
        value,
        context,
      ) => {
        addDuplicateIssue(
          value.subject_types,
          [
            "subject_types",
          ],
          "Relation subject types must be unique.",
          context,
        );

        addDuplicateIssue(
          value.object_types,
          [
            "object_types",
          ],
          "Relation object types must be unique.",
          context,
        );

        if (
          value.direction
          === "symmetric"
          && value.inverse_predicate
          !== undefined
          && value.inverse_predicate
          !== value.predicate
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "inverse_predicate",
            ],

            message:
              "A symmetric relation cannot declare a different inverse predicate.",
          });
        }

        if (
          value.direction
          === "directed"
          && value.inverse_predicate
          === value.predicate
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "inverse_predicate",
            ],

            message:
              "A directed relation cannot declare itself as its own inverse.",
          });
        }
      },
    );


/**
 * Inferred API types.
 */
export type RelationEpistemicStatus =
  z.infer<
    typeof relationEpistemicStatusSchema
  >;


export type RelationStatus =
  z.infer<
    typeof relationStatusSchema
  >;


export type RelationDirection =
  z.infer<
    typeof relationDirectionSchema
  >;


export type RelationPredicate =
  z.infer<
    typeof relationPredicateSchema
  >;


export type RelationEndpoint =
  z.infer<
    typeof relationEndpointSchema
  >;


export type RelationEvidence =
  z.infer<
    typeof relationEvidenceSchema
  >;


export type RelationConsequence =
  z.infer<
    typeof relationConsequenceSchema
  >;


export type RelationRequest =
  z.infer<
    typeof relationRequestSchema
  >;


/**
 * Backward-compatible route type name.
 */
export type RelateRequestBody =
  RelationRequest;


export type RelationRecordedEvidence =
  z.infer<
    typeof relationRecordedEvidenceSchema
  >;


export type RelationSummary =
  z.infer<
    typeof relationSummarySchema
  >;


export type RelationRecord =
  z.infer<
    typeof relationRecordSchema
  >;


export type RelationOperation =
  z.infer<
    typeof relationOperationSchema
  >;


export type RelationLineage =
  z.infer<
    typeof relationLineageSchema
  >;


export type RelationResult =
  z.infer<
    typeof relationResultSchema
  >;


export type RelationInverse =
  z.infer<
    typeof relationInverseSchema
  >;


export type RelationType =
  z.infer<
    typeof relationTypeSchema
  >;
