/**
 * NIMMS / SAI
 * Observation API schemas.
 *
 * This module defines the transport contracts for attributable
 * observations entering and leaving the API boundary.
 *
 * It owns structural shape only.
 *
 * It does NOT determine:
 *
 *   - whether submitted content is true;
 *   - whether the source is trustworthy;
 *   - whether evidence is sufficient;
 *   - whether the caller has authority;
 *   - whether the observation may be persisted;
 *   - whether the observation should become part of a stable state;
 *   - whether generated material should be accepted;
 *   - whether an observation supports an inference.
 *
 * Core invariants:
 *
 *   schema-valid observation != verified truth
 *   source identity          != observer identity
 *   source identity          != authority
 *   generated                != observed
 *   recorded                 != stabilized
 *   observation              != inference
 */

import {
  z,
} from "zod";

import {
  COMMON_SCHEMA_LIMITS,
  addDuplicateIssue,
  consequenceWithDefaults,
  evidenceScopeSchema,
  identifierSchema,
  labelsSchema,
  objectiveSchema,
  regimeSchema,
  sourceSchema,
  timestampSchema,
} from "./common.schema";


/**
 * Epistemic states admitted by OBSERVE.
 *
 * `inferred` is intentionally excluded.
 *
 * Inferred material must enter through an attributable reasoning
 * operation rather than being relabeled as direct observation.
 */
export const observationEpistemicStatusSchema =
  z.enum([
    "observed",
    "declared",
    "generated",
    "unknown",
  ]);


/**
 * Lifecycle states of an observation record.
 *
 * `recorded`
 *     Observation has been accepted into structural memory.
 *
 * `superseded`
 *     A later observation or correction supersedes this record without
 *     deleting it.
 *
 * `rejected`
 *     The candidate observation was retained in lineage but was not
 *     admitted as active structural material.
 *
 * `historical`
 *     Observation remains attributable but is no longer active in the
 *     current working view.
 */
export const observationStatusSchema =
  z.enum([
    "recorded",
    "superseded",
    "rejected",
    "historical",
  ]);


/**
 * Shared observation source.
 *
 * The source describes where the observed material originated.
 *
 * It is not necessarily the authenticated caller.
 */
export const observationSourceSchema =
  sourceSchema;


/**
 * Observation content.
 *
 * Content remains opaque at this transport boundary because different
 * source types may submit text, structured JSON, measurements, tool
 * results, imported records, or generated output.
 *
 * Canonical interpretation belongs to the SAI observation record and
 * the consuming structural contracts.
 */
export const observationContentSchema =
  z.unknown();


/**
 * Optional source metadata.
 *
 * Metadata remains bounded and JSON-compatible. It can preserve source
 * details without allowing provider/runtime objects into the API
 * contract.
 */
export const observationMetadataValueSchema:
  z.ZodType<ObservationMetadataValue> =
  z.lazy(
    () =>
      z.union([
        z.string(),

        z
          .number()
          .finite(),

        z.boolean(),

        z.null(),

        z.array(
          observationMetadataValueSchema,
        ),

        z.record(
          z.string(),
          observationMetadataValueSchema,
        ),
      ]),
  );


export type ObservationMetadataValue =
  | string
  | number
  | boolean
  | null
  | readonly ObservationMetadataValue[]
  | {
      readonly [
        key: string
      ]: ObservationMetadataValue;
    };


/**
 * Bounded observation metadata.
 *
 * Metadata is descriptive only. It does not become authority,
 * evidence, provenance, or truth merely because it was submitted.
 */
export const observationMetadataSchema =
  z
    .record(
      z
        .string()
        .trim()
        .min(1)
        .max(
          COMMON_SCHEMA_LIMITS
            .shortIdentifier,
        ),
      observationMetadataValueSchema,
    )
    .superRefine(
      (
        metadata,
        context,
      ) => {
        if (
          Object.keys(
            metadata,
          ).length
          > COMMON_SCHEMA_LIMITS
            .collection
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            message:
              `Observation metadata cannot exceed ${COMMON_SCHEMA_LIMITS.collection} entries.`,
          });
        }
      },
    );


/**
 * Observation-specific evidence boundary.
 *
 * OBSERVE uses included/excluded evidence rather than classifying
 * evidence as supporting or opposing. Those classifications belong to
 * later structural operations such as RELATE, ALIGN, or EVALUATE.
 */
export const observationEvidenceSchema =
  evidenceScopeSchema;


/**
 * OBSERVE consequence declaration.
 *
 * C0 is the conservative default because the operation begins as
 * attributable structural intake.
 *
 * OpenRisk may classify the effective consequence differently when
 * the destination, source, content, or surrounding operation requires
 * it.
 */
export const observationConsequenceSchema =
  consequenceWithDefaults({
    declared:
      "C0",

    reversible:
      true,

    surfaces: [
      "structural-memory",
    ],

    reviewDeclared:
      false,
  });


/**
 * Canonical POST /v1/observe request.
 */
export const observationRequestSchema =
  z
    .object({
      source:
        observationSourceSchema,

      content:
        observationContentSchema,

      epistemic_status:
        observationEpistemicStatusSchema
          .default(
            "declared",
          ),

      objective:
        objectiveSchema,

      regime:
        regimeSchema
          .optional(),

      evidence:
        observationEvidenceSchema
          .optional(),

      consequence:
        observationConsequenceSchema
          .optional(),

      observed_at:
        timestampSchema
          .optional(),

      metadata:
        observationMetadataSchema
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
         * z.unknown() permits undefined as a value, so explicitly
         * require the content property to exist.
         *
         * An observation may intentionally contain JSON null, but it
         * may not silently omit its observed material.
         */
        if (
          !Object.prototype
            .hasOwnProperty
            .call(
              value,
              "content",
            )
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "content",
            ],

            message:
              "Observation content is required.",
          });
        }

        /*
         * Material attributed directly to a model must retain
         * generated epistemic status.
         *
         * A model can describe or transform observations, but its own
         * output is generated material rather than direct observation.
         */
        if (
          value.source.type
          === "model"
          && value.epistemic_status
          !== "generated"
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "epistemic_status",
            ],

            message:
              "Model-sourced material must use generated epistemic status.",
          });
        }

        /*
         * Evidence collections are already checked by the shared
         * evidence schema. Retain an explicit request-level check so
         * the full observation contract remains independently
         * inspectable.
         */
        if (
          value.evidence
          !== undefined
        ) {
          addDuplicateIssue(
            value.evidence.included,
            [
              "evidence",
              "included",
            ],
            "Included observation evidence identifiers must be unique.",
            context,
          );

          addDuplicateIssue(
            value.evidence.excluded,
            [
              "evidence",
              "excluded",
            ],
            "Excluded observation evidence identifiers must be unique.",
            context,
          );
        }
      },
    );


/**
 * Backward-compatible route name.
 *
 * src/api/routes/observe.ts currently exports and consumes
 * `observeRequestSchema`. Keeping this alias lets the route migrate to
 * the dedicated schema file without changing its public schema name.
 */
export const observeRequestSchema =
  observationRequestSchema;


/**
 * Observation identity and lifecycle returned by the service.
 *
 * This schema deliberately excludes arbitrary content. It can be
 * composed into either a summary response or a full observation
 * response without forcing every caller to retrieve the content body.
 */
export const observationSummarySchema =
  z
    .object({
      id:
        identifierSchema,

      status:
        observationStatusSchema,

      epistemic_status:
        observationEpistemicStatusSchema,

      source:
        observationSourceSchema,

      observed_at:
        timestampSchema
          .optional(),

      recorded_at:
        timestampSchema,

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
          value.supersedes,
          [
            "supersedes",
          ],
          "Superseded observation identifiers must be unique.",
          context,
        );

        addDuplicateIssue(
          value.superseded_by,
          [
            "superseded_by",
          ],
          "Superseding observation identifiers must be unique.",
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
              "An observation cannot supersede itself.",
          });
        }

        const supersededBy =
          new Set(
            value.superseded_by,
          );

        const overlap =
          value.supersedes.find(
            identifier =>
              supersededBy.has(
                identifier,
              ),
          );

        if (
          overlap !== undefined
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "supersedes",
            ],

            message:
              `Observation "${overlap}" cannot be represented as both superseded and superseding.`,
          });
        }

        if (
          value.source.type
          === "model"
          && value.epistemic_status
          !== "generated"
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "epistemic_status",
            ],

            message:
              "Model-sourced observations must retain generated epistemic status.",
          });
        }
      },
    );


/**
 * Full observation representation.
 *
 * The content remains exactly the material admitted by OBSERVE. This
 * schema does not reinterpret or enrich it.
 */
export const observationRecordSchema =
  observationSummarySchema
    .extend({
      content:
        observationContentSchema,

      evidence:
        observationEvidenceSchema,

      metadata:
        observationMetadataSchema
          .optional(),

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
                "Observation lineage parent identifiers must be unique.",
                context,
              );

              addDuplicateIssue(
                value.source_record_ids,
                [
                  "source_record_ids",
                ],
                "Observation source-record identifiers must be unique.",
                context,
              );
            },
          ),
    })
    .strict();


/**
 * Operation representation returned with a successful OBSERVE result.
 */
export const observationOperationSchema =
  z
    .object({
      id:
        identifierSchema,

      operator:
        z.literal(
          "OBSERVE",
        ),

      context_id:
        identifierSchema,
    })
    .strict();


/**
 * Lineage representation returned with a successful OBSERVE result.
 */
export const observationLineageSchema =
  z
    .object({
      record_id:
        identifierSchema,
    })
    .strict();


/**
 * Canonical service/API result shape for a recorded observation.
 *
 * Route serialization may convert field naming to the established
 * route-facing camelCase contract until the API response vocabulary is
 * normalized across all routes.
 */
export const observationResultSchema =
  z
    .object({
      observation:
        observationSummarySchema,

      operation:
        observationOperationSchema,

      lineage:
        observationLineageSchema,
    })
    .strict();


/**
 * Inferred API types.
 */
export type ObservationEpistemicStatus =
  z.infer<
    typeof observationEpistemicStatusSchema
  >;


export type ObservationStatus =
  z.infer<
    typeof observationStatusSchema
  >;


export type ObservationSource =
  z.infer<
    typeof observationSourceSchema
  >;


export type ObservationMetadata =
  z.infer<
    typeof observationMetadataSchema
  >;


export type ObservationEvidence =
  z.infer<
    typeof observationEvidenceSchema
  >;


export type ObservationConsequence =
  z.infer<
    typeof observationConsequenceSchema
  >;


export type ObservationRequest =
  z.infer<
    typeof observationRequestSchema
  >;


/**
 * Backward-compatible route type name.
 */
export type ObserveRequestBody =
  ObservationRequest;


export type ObservationSummary =
  z.infer<
    typeof observationSummarySchema
  >;


export type ObservationRecord =
  z.infer<
    typeof observationRecordSchema
  >;


export type ObservationOperation =
  z.infer<
    typeof observationOperationSchema
  >;


export type ObservationLineage =
  z.infer<
    typeof observationLineageSchema
  >;


export type ObservationResult =
  z.infer<
    typeof observationResultSchema
  >;
