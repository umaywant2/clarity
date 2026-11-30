/**
 * NIMMS / SAI
 * Common API schema vocabulary.
 *
 * This module defines reusable transport/schema primitives shared by
 * route-specific API schemas.
 *
 * It owns structural shape only.
 *
 * It does NOT determine:
 *
 *   - whether an observation is true;
 *   - whether evidence is sufficient;
 *   - whether authority is valid;
 *   - whether a consequence classification is correct;
 *   - whether a regime is appropriate;
 *   - whether a candidate should be accepted;
 *   - whether a state should be stabilized.
 *
 * Core invariant:
 *
 *   schema-valid != true
 *   schema-valid != authorized
 *   schema-valid != safe
 *   schema-valid != stabilized
 */

import {
  z,
} from "zod";


/**
 * Shared limits.
 *
 * Keeping these here prevents route schemas from quietly developing
 * incompatible identifier, label, or description boundaries.
 */
export const COMMON_SCHEMA_LIMITS =
  Object.freeze({
    identifier:
      256,

    shortIdentifier:
      128,

    label:
      128,

    description:
      2_048,

    expression:
      4_096,

    reference:
      2_048,

    collection:
      256,

    largeCollection:
      1_000,

    structuralMembers:
      10_000,

    domains:
      64,

    dimensions:
      256,
  });


/**
 * Generic structural identifier.
 */
export const identifierSchema =
  z
    .string()
    .trim()
    .min(1)
    .max(
      COMMON_SCHEMA_LIMITS.identifier,
    );


/**
 * Short identifier for objectives, constraints, dimensions, labels,
 * and similar bounded vocabulary.
 */
export const shortIdentifierSchema =
  z
    .string()
    .trim()
    .min(1)
    .max(
      COMMON_SCHEMA_LIMITS.shortIdentifier,
    );


/**
 * Identifier intended for stable structural vocabulary.
 *
 * Examples:
 *
 *   observe.create
 *   temporal.anchor
 *   constraint:required
 *
 * This schema is deliberately narrower than identifierSchema.
 */
export const structuralNameSchema =
  z
    .string()
    .trim()
    .min(1)
    .max(
      COMMON_SCHEMA_LIMITS.shortIdentifier,
    )
    .regex(
      /^[A-Za-z][A-Za-z0-9_.:-]*$/,
      "Structural identifier contains unsupported characters.",
    );


/**
 * Short human-readable label.
 */
export const labelSchema =
  z
    .string()
    .trim()
    .min(1)
    .max(
      COMMON_SCHEMA_LIMITS.label,
    );


/**
 * Human-readable description.
 */
export const descriptionSchema =
  z
    .string()
    .trim()
    .min(1)
    .max(
      COMMON_SCHEMA_LIMITS.description,
    );


/**
 * Constraint or evaluator expression.
 *
 * Expressions are validated only as bounded text here. Their grammar
 * belongs to deterministic reasoners or the operator that consumes
 * them.
 */
export const expressionSchema =
  z
    .string()
    .trim()
    .min(1)
    .max(
      COMMON_SCHEMA_LIMITS.expression,
    );


/**
 * External or internal attributable reference.
 */
export const referenceSchema =
  z
    .string()
    .trim()
    .min(1)
    .max(
      COMMON_SCHEMA_LIMITS.reference,
    );


/**
 * ISO timestamp with offset.
 *
 * API callers must supply an attributable offset rather than an
 * ambiguous local wall-clock value.
 */
export const timestampSchema =
  z
    .string()
    .datetime({
      offset:
        true,
    });


/**
 * Confidence is optional wherever used.
 *
 * Absence means no numeric confidence has been declared.
 */
export const confidenceSchema =
  z
    .number()
    .finite()
    .min(0)
    .max(1);


/**
 * Non-negative count.
 */
export const countSchema =
  z
    .number()
    .int()
    .min(0);


/**
 * Positive bounded weight.
 */
export const weightSchema =
  z
    .number()
    .finite()
    .positive()
    .max(1_000);


/**
 * Epistemic vocabulary shared across the API.
 *
 * Route-specific operations should narrow this when needed.
 *
 * Examples:
 *
 *   OBSERVE excludes "inferred".
 *   RELATE excludes "observed".
 *   PROPOSE requires "generated".
 */
export const epistemicStatusSchema =
  z.enum([
    "observed",
    "declared",
    "inferred",
    "generated",
    "unknown",
  ]);


/**
 * Consequence vocabulary.
 */
export const consequenceLevelSchema =
  z.enum([
    "C0",
    "C1",
    "C2",
    "C3",
    "C4",
    "C5",
    "C6",
  ]);


/**
 * Canonical regime dimensions.
 */
export const coherenceSchema =
  z.enum([
    "declared",
    "derived",
    "unknown",
  ]);


export const driftSchema =
  z.enum([
    "bounded",
    "unbounded",
    "unknown",
  ]);


export const paradoxSchema =
  z.enum([
    "structural",
    "operational",
    "none",
    "unknown",
  ]);


/**
 * Extension regime values deliberately remain primitive.
 *
 * Their meaning is not interpreted by the schema layer.
 */
export const regimeDimensionValueSchema =
  z.union([
    z
      .string()
      .trim()
      .min(1),

    z
      .number()
      .finite(),

    z.boolean(),
  ]);


/**
 * Shared regime schema.
 *
 * Everything is optional because callers may declare only dimensions
 * that differ from the application's conservative defaults.
 */
export const regimeSchema =
  z
    .object({
      id:
        shortIdentifierSchema
          .optional(),

      rtt:
        z
          .boolean()
          .optional(),

      coherence:
        coherenceSchema
          .optional(),

      drift:
        driftSchema
          .optional(),

      paradox:
        paradoxSchema
          .optional(),

      dimensions:
        z
          .record(
            structuralNameSchema,
            regimeDimensionValueSchema,
          )
          .superRefine(
            (
              dimensions,
              context,
            ) => {
              if (
                Object.keys(
                  dimensions,
                ).length
                > COMMON_SCHEMA_LIMITS
                  .dimensions
              ) {
                context.addIssue({
                  code:
                    z.ZodIssueCode.custom,

                  message:
                    `Regime dimensions cannot exceed ${COMMON_SCHEMA_LIMITS.dimensions} entries.`,
                });
              }
            },
          )
          .optional(),
    })
    .strict();


/**
 * Shared objective declaration.
 */
export const objectiveSchema =
  z
    .object({
      id:
        shortIdentifierSchema,

      description:
        descriptionSchema,

      scope:
        z
          .array(
            identifierSchema,
          )
          .max(
            COMMON_SCHEMA_LIMITS
              .domains,
          )
          .optional(),

      out_of_scope:
        z
          .array(
            identifierSchema,
          )
          .max(
            COMMON_SCHEMA_LIMITS
              .domains,
          )
          .optional(),
    })
    .strict()
    .superRefine(
      (
        value,
        context,
      ) => {
        if (
          value.scope
          !== undefined
        ) {
          addDuplicateIssue(
            value.scope,
            [
              "scope",
            ],
            "Objective scope values must be unique.",
            context,
          );
        }

        if (
          value.out_of_scope
          !== undefined
        ) {
          addDuplicateIssue(
            value.out_of_scope,
            [
              "out_of_scope",
            ],
            "Objective out-of-scope values must be unique.",
            context,
          );
        }

        addOverlapIssue(
          value.scope
          ?? [],
          value.out_of_scope
          ?? [],
          [
            "scope",
          ],
          "A value cannot be both in scope and out of scope.",
          context,
        );
      },
    );


/**
 * Generic evidence boundary.
 *
 * Some routes need richer supporting/opposing classifications. Those
 * can compose classifiedEvidenceSchema below.
 */
export const evidenceScopeSchema =
  z
    .object({
      included:
        z
          .array(
            identifierSchema,
          )
          .max(
            COMMON_SCHEMA_LIMITS
              .largeCollection,
          )
          .default([]),

      excluded:
        z
          .array(
            identifierSchema,
          )
          .max(
            COMMON_SCHEMA_LIMITS
              .largeCollection,
          )
          .default([]),

      permitted_domains:
        z
          .array(
            structuralNameSchema,
          )
          .max(
            COMMON_SCHEMA_LIMITS
              .domains,
          )
          .default([]),

      closed:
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
        addDuplicateIssue(
          value.included,
          [
            "included",
          ],
          "Included evidence identifiers must be unique.",
          context,
        );

        addDuplicateIssue(
          value.excluded,
          [
            "excluded",
          ],
          "Excluded evidence identifiers must be unique.",
          context,
        );

        addDuplicateIssue(
          value.permitted_domains,
          [
            "permitted_domains",
          ],
          "Permitted evidence domains must be unique.",
          context,
        );

        addOverlapIssue(
          value.included,
          value.excluded,
          [
            "included",
          ],
          "Evidence cannot be both included and excluded.",
          context,
        );
      },
    );


/**
 * Evidence where support and opposition must remain distinguishable.
 */
export const classifiedEvidenceSchema =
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

      excluded:
        z
          .array(
            identifierSchema,
          )
          .max(
            COMMON_SCHEMA_LIMITS
              .largeCollection,
          )
          .default([]),

      permitted_domains:
        z
          .array(
            structuralNameSchema,
          )
          .max(
            COMMON_SCHEMA_LIMITS
              .domains,
          )
          .default([]),

      closed:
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
        addDuplicateIssue(
          value.supporting,
          [
            "supporting",
          ],
          "Supporting evidence identifiers must be unique.",
          context,
        );

        addDuplicateIssue(
          value.opposing,
          [
            "opposing",
          ],
          "Opposing evidence identifiers must be unique.",
          context,
        );

        addDuplicateIssue(
          value.excluded,
          [
            "excluded",
          ],
          "Excluded evidence identifiers must be unique.",
          context,
        );

        addDuplicateIssue(
          value.permitted_domains,
          [
            "permitted_domains",
          ],
          "Permitted evidence domains must be unique.",
          context,
        );

        addOverlapIssue(
          value.supporting,
          value.opposing,
          [
            "supporting",
          ],
          "Evidence cannot be both supporting and opposing.",
          context,
        );

        addOverlapIssue(
          value.supporting,
          value.excluded,
          [
            "supporting",
          ],
          "Evidence cannot be both supporting and excluded.",
          context,
        );

        addOverlapIssue(
          value.opposing,
          value.excluded,
          [
            "opposing",
          ],
          "Evidence cannot be both opposing and excluded.",
          context,
        );
      },
    );


/**
 * Shared consequence declaration.
 *
 * Defaults belong to route-specific schemas because OBSERVE, RELATE,
 * EVALUATE, STABILIZE, etc. have different default consequence
 * classifications.
 */
export const consequenceSchema =
  z
    .object({
      declared:
        consequenceLevelSchema,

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
          ),

      review_declared:
        z.boolean(),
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
          "Consequence surfaces must be unique.",
          context,
        );
      },
    );


/**
 * Factory for a route-specific consequence schema.
 *
 * This keeps route defaults explicit while sharing validation.
 *
 * Example:
 *
 *   consequenceWithDefaults({
 *     declared: "C1",
 *     surfaces: [
 *       "structural-memory",
 *       "relation-graph",
 *     ],
 *   })
 */
export function consequenceWithDefaults(
  defaults: {
    readonly declared:
      z.infer<
        typeof consequenceLevelSchema
      >;

    readonly reversible?:
      boolean;

    readonly surfaces:
      readonly string[];

    readonly reviewDeclared?:
      boolean;
  },
) {
  const surfaces =
    Object.freeze([
      ...defaults.surfaces,
    ]);

  return z
    .object({
      declared:
        consequenceLevelSchema
          .default(
            defaults.declared,
          ),

      reversible:
        z
          .boolean()
          .default(
            defaults.reversible
            ?? true,
          ),

      surfaces:
        z
          .array(
            structuralNameSchema,
          )
          .max(
            COMMON_SCHEMA_LIMITS
              .domains,
          )
          .default(
            surfaces,
          ),

      review_declared:
        z
          .boolean()
          .default(
            defaults.reviewDeclared
            ?? false,
          ),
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
          "Consequence surfaces must be unique.",
          context,
        );
      },
    );
}


/**
 * Generic structural reference.
 */
export const structuralReferenceSchema =
  z
    .object({
      id:
        identifierSchema,

      type:
        structuralNameSchema
          .optional(),
    })
    .strict();


/**
 * Structural reference carrying an optional label.
 */
export const labeledStructuralReferenceSchema =
  structuralReferenceSchema
    .extend({
      label:
        labelSchema
          .optional(),
    })
    .strict();


/**
 * Source declaration shared by observation-like ingress.
 *
 * Source identity is not observer identity and does not grant
 * authority.
 */
export const sourceTypeSchema =
  z.enum([
    "human",
    "service",
    "tool",
    "model",
    "system",
    "external",
    "unknown",
  ]);


export const sourceSchema =
  z
    .object({
      type:
        sourceTypeSchema,

      id:
        identifierSchema,

      reference:
        referenceSchema
          .optional(),
    })
    .strict();


/**
 * Generic criterion schema.
 *
 * Route-specific schemas may extend this with thresholds or other
 * evaluator-specific fields.
 */
export const criterionSchema =
  z
    .object({
      id:
        shortIdentifierSchema,

      expression:
        expressionSchema,

      required:
        z
          .boolean()
          .default(true),

      weight:
        weightSchema
          .optional(),
    })
    .strict();


/**
 * Generic assumption status.
 */
export const assumptionStatusSchema =
  z.enum([
    "declared",
    "supported",
    "contested",
    "unknown",
  ]);


/**
 * Shared assumption schema.
 */
export const assumptionSchema =
  z
    .object({
      id:
        shortIdentifierSchema,

      statement:
        expressionSchema,

      status:
        assumptionStatusSchema
          .default(
            "declared",
          ),

      evidence_ids:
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
          value.evidence_ids,
          [
            "evidence_ids",
          ],
          "Assumption evidence identifiers must be unique.",
          context,
        );

        if (
          value.status
          === "supported"
          && value.evidence_ids.length
          === 0
        ) {
          context.addIssue({
            code:
              z.ZodIssueCode.custom,

            path: [
              "evidence_ids",
            ],

            message:
              "A supported assumption requires attributable evidence.",
          });
        }
      },
    );


/**
 * Shared label collection.
 */
export const labelsSchema =
  z
    .array(
      labelSchema,
    )
    .max(
      COMMON_SCHEMA_LIMITS.domains,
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
          "Labels must be unique.",
          context,
        );
      },
    );


/**
 * Shared string-identifier collection.
 */
export function identifierArraySchema(
  maximum:
    number =
      COMMON_SCHEMA_LIMITS.collection,
) {
  return z
    .array(
      identifierSchema,
    )
    .max(
      maximum,
    )
    .superRefine(
      (
        values,
        context,
      ) => {
        addDuplicateIssue(
          values,
          [],
          "Identifiers must be unique.",
          context,
        );
      },
    );
}


/**
 * Query helpers
 *
 * RequestValidator preserves repeated query keys as arrays. API schemas
 * can therefore accept both:
 *
 *   ?id=a&id=b
 *
 * and:
 *
 *   ?id=a,b
 */
export function queryList(
  value:
    unknown,
): unknown {
  if (
    value === undefined
    || value === null
    || value === ""
  ) {
    return [];
  }

  const values =
    Array.isArray(
      value,
    )
      ? value
      : [
          value,
        ];

  return values.flatMap(
    entry =>
      typeof entry
      === "string"
        ? entry
          .split(",")
          .map(
            item =>
              item.trim(),
          )
          .filter(
            item =>
              item.length
              > 0,
          )
        : [
            entry,
          ],
  );
}


/**
 * Parse common query-string boolean representations.
 *
 * Anything other than explicit true/false values is preserved so Zod
 * can reject it rather than coercing arbitrary strings to true.
 */
export function queryBoolean(
  value:
    unknown,
): unknown {
  if (
    value === undefined
  ) {
    return undefined;
  }

  if (
    value === true
    || value === "true"
  ) {
    return true;
  }

  if (
    value === false
    || value === "false"
  ) {
    return false;
  }

  return value;
}


/**
 * Factory for a repeated/comma-separated identifier query parameter.
 */
export function identifierQuerySchema(
  maximum:
    number =
      COMMON_SCHEMA_LIMITS.collection,
) {
  return z.preprocess(
    queryList,
    identifierArraySchema(
      maximum,
    ),
  );
}


/**
 * Factory for a query boolean.
 */
export function booleanQuerySchema(
  defaultValue?:
    boolean,
) {
  const schema =
    z.boolean();

  return z.preprocess(
    queryBoolean,
    defaultValue === undefined
      ? schema.optional()
      : schema.default(
          defaultValue,
        ),
  );
}


/**
 * Common structural helpers.
 *
 * These remain exported because route-specific schemas often need
 * cross-field checks that cannot be expressed by composing leaf
 * schemas alone.
 */


/**
 * Add a Zod issue when a collection contains duplicate values.
 */
export function addDuplicateIssue(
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
 * Add a Zod issue when two collections overlap.
 */
export function addOverlapIssue(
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
    overlap === undefined
  ) {
    return;
  }

  context.addIssue({
    code:
      z.ZodIssueCode.custom,

    path: [
      ...path,
    ],

    message:
      `${message} Conflicting identifier: ${overlap}`,
  });
}


/**
 * Add a Zod issue when a collection of objects contains duplicate
 * identifiers.
 */
export function addDuplicateObjectIdIssue<
  T extends {
    readonly id:
      string;
  },
>(
  values:
    readonly T[],

  path:
    readonly (
      string | number
    )[],

  message:
    string,

  context:
    z.RefinementCtx,
): void {
  addDuplicateIssue(
    values.map(
      value =>
        value.id,
    ),
    path,
    message,
    context,
  );
}


/**
 * Inferred common API types.
 */
export type EpistemicStatus =
  z.infer<
    typeof epistemicStatusSchema
  >;


export type ConsequenceLevel =
  z.infer<
    typeof consequenceLevelSchema
  >;


export type ApiRegime =
  z.infer<
    typeof regimeSchema
  >;


export type ApiObjective =
  z.infer<
    typeof objectiveSchema
  >;


export type EvidenceScope =
  z.infer<
    typeof evidenceScopeSchema
  >;


export type ClassifiedEvidence =
  z.infer<
    typeof classifiedEvidenceSchema
  >;


export type ApiConsequence =
  z.infer<
    typeof consequenceSchema
  >;


export type StructuralReference =
  z.infer<
    typeof structuralReferenceSchema
  >;


export type LabeledStructuralReference =
  z.infer<
    typeof labeledStructuralReferenceSchema
  >;


export type ApiSource =
  z.infer<
    typeof sourceSchema
  >;


export type ApiCriterion =
  z.infer<
    typeof criterionSchema
  >;


export type ApiAssumption =
  z.infer<
    typeof assumptionSchema
  >;
