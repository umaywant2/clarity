/**
 * NIMMS / SAI
 * RELATE operator.
 *
 * RELATE creates an attributable structural relationship between two
 * explicitly admitted endpoints.
 *
 * It performs:
 *
 *   subject
 *       +
 *   explicit predicate
 *       +
 *   object
 *       +
 *   direction
 *       +
 *   evidence classification
 *       +
 *   lineage attribution
 *       ↓
 *   RelationRecord
 *
 * RELATE does NOT:
 *
 *   - determine whether either endpoint is true;
 *   - determine whether correlation is causation;
 *   - infer an inverse relation;
 *   - infer symmetry from predicate wording;
 *   - declare equivalent things identical;
 *   - erase opposing evidence;
 *   - stabilize the relation;
 *   - grant authority;
 *   - classify OpenRisk;
 *   - persist the resulting record.
 *
 * Core invariants:
 *
 *   related              != equivalent
 *   relation             != causation
 *   directed             != symmetric
 *   symmetric            != bidirectional causation
 *   confidence           != truth
 *   opposing evidence    != rejection
 *   available input      != consumed input
 *   operator output      != persisted record
 */

import type {
  RelationDirection,
  RelationEndpoint,
  RelationEpistemicStatus,
  RelationParent,
  RelationRecord,
} from "../records/relation";

import {
  createRelationRecord,
  isRelationDirection,
  isRelationEpistemicStatus,
  isRelationParentRelation,
} from "../records/relation";

import {
  isSaiRecordType,
} from "../vocabulary";

import type {
  SaiOperator,
  SaiOperatorRequest,
  SaiOperatorResult,
  SaiOperatorRuntime,
} from "./operator";

import {
  canOperatorConsumeRecord,
  completeOperatorResult,
  createOperatorOutputRecord,
  createSaiOperator,
  findOperatorInputRecord,
} from "./operator";


/**
 * Canonical operator identity.
 */
export const RELATE_OPERATOR =
  "RELATE" as const;


/**
 * Input accepted by RELATE.
 *
 * Endpoint identifiers must be available through request.inputRecords or
 * the context evidence boundary.
 *
 * Endpoint types may be supplied directly. When an endpoint also
 * appears in request.inputRecords, any supplied type must agree with the
 * declared input-record type.
 */
export interface RelateInput {
  readonly subject:
    RelationEndpoint;

  readonly predicate:
    string;

  readonly object:
    RelationEndpoint;

  readonly direction?:
    RelationDirection;

  readonly epistemicStatus:
    RelationEpistemicStatus;

  /**
   * Optional declared confidence in the closed interval [0, 1].
   *
   * Confidence is descriptive. It is not a truth score.
   */
  readonly confidence?:
    number;

  /**
   * Evidence supporting the relation.
   */
  readonly supportingEvidenceIds?:
    readonly string[];

  /**
   * Evidence weighing against the relation.
   *
   * Opposing evidence remains visible in the resulting record.
   */
  readonly opposingEvidenceIds?:
    readonly string[];

  /**
   * Additional structural parents used to derive, generate, evaluate,
   * correct, or reference the relation.
   */
  readonly parentRecords?:
    readonly RelationParent[];

  /**
   * Optional branch occupied by the relation.
   */
  readonly branchId?:
    string;

  readonly labels?:
    readonly string[];

  readonly relationId?:
    string;

  readonly lineageRecordId?:
    string;
}


/**
 * Successful RELATE output.
 *
 * The relation is complete and immutable but has not been persisted.
 */
export interface RelateOutput {
  readonly relation:
    RelationRecord;

  readonly persisted:
    false;
}


/**
 * Specialized RELATE request.
 */
export type RelateRequest =
  SaiOperatorRequest<RelateInput>
  & {
    readonly operator:
      typeof RELATE_OPERATOR;
  };


/**
 * Specialized RELATE result.
 */
export type RelateResult =
  SaiOperatorResult<RelateOutput>;


/**
 * Canonical RELATE operator interface.
 */
export type RelateOperator =
  SaiOperator<
    typeof RELATE_OPERATOR,
    RelateInput,
    RelateOutput
  >;


/**
 * Optional semantic validator.
 *
 * The core operator validates structure and evidence admission only.
 * Domain-specific predicate registries or endpoint compatibility rules
 * may be supplied through this hook.
 *
 * The validator must not mutate the request, persist records, grant
 * authority, or silently rewrite the predicate.
 */
export interface RelateSemanticValidator {
  validate(
    input:
      Readonly<{
        subject:
          RelationEndpoint;

        predicate:
          string;

        object:
          RelationEndpoint;

        direction:
          RelationDirection;
      }>,

    request:
      RelateRequest,
  ):
    | void
    | Promise<void>;
}


/**
 * RELATE construction options.
 */
export interface CreateRelateOperatorOptions {
  readonly validateSemantics?:
    RelateSemanticValidator;
}


/**
 * Create the canonical RELATE operator.
 */
export function createRelateOperator(
  options:
    CreateRelateOperatorOptions = {},
): RelateOperator {
  return createSaiOperator({
    name:
      RELATE_OPERATOR,

    async execute(
      request:
        RelateRequest,

      runtime:
        SaiOperatorRuntime,
    ): Promise<RelateResult> {
      validateRelateRequest(
        request,
      );

      const direction =
        request.input.direction
        ?? "directed";

      const subject =
        normalizeEndpoint(
          request.input.subject,
          request,
          "input.subject",
        );

      const object =
        normalizeEndpoint(
          request.input.object,
          request,
          "input.object",
        );

      if (
        options.validateSemantics
        !== undefined
      ) {
        await options.validateSemantics
          .validate(
            Object.freeze({
              subject,
              predicate:
                request.input.predicate,

              object,
              direction,
            }),
            request,
          );
      }

      const relationId =
        request.input.relationId
        ?? runtime.createId(
          "relation",
        );

      const lineageRecordId =
        request.input.lineageRecordId
        ?? runtime.createId(
          "lineage",
        );

      validateRequiredString(
        relationId,
        "input.relationId",
        request,
      );

      validateRequiredString(
        lineageRecordId,
        "input.lineageRecordId",
        request,
      );

      if (
        relationId
        === lineageRecordId
      ) {
        throw relateError(
          "RELATION_LINEAGE_ID_COLLISION",
          "Relation and lineage records must have distinct identifiers.",
          request,
          "input.lineageRecordId",
          [
            relationId,
          ],
        );
      }

      const recordedAt =
        runtime.now();

      validateTimestamp(
        recordedAt,
        "runtime.now()",
        request,
      );

      if (
        Date.parse(
          recordedAt,
        )
        < Date.parse(
          request.requestedAt,
        )
      ) {
        throw relateError(
          "RELATE_COMPLETED_BEFORE_REQUEST",
          "RELATE completion cannot precede its request.",
          request,
          "runtime.now()",
        );
      }

      const supportingEvidenceIds =
        request.input
          .supportingEvidenceIds
        ?? [];

      const opposingEvidenceIds =
        request.input
          .opposingEvidenceIds
        ?? [];

      const parentRecords =
        request.input.parentRecords
        ?? [];

      const consumedRecordIds =
        uniqueStrings([
          subject.id,
          object.id,

          ...supportingEvidenceIds,
          ...opposingEvidenceIds,

          ...parentRecords.map(
            parent =>
              parent.id,
          ),
        ]);

      for (
        const identifier
        of consumedRecordIds
      ) {
        if (
          !canOperatorConsumeRecord(
            request,
            identifier,
          )
        ) {
          throw relateError(
            "RELATE_INPUT_NOT_AVAILABLE",
            `RELATE input "${identifier}" is outside the admitted evidence boundary.`,
            request,
            "input",
            [
              identifier,
            ],
          );
        }
      }

      const relation =
        createRelationRecord({
          id:
            relationId,

          subject,

          predicate:
            request.input.predicate,

          object,

          direction,

          epistemicStatus:
            request.input
              .epistemicStatus,

          ...(request.input.confidence
            !== undefined
            ? {
                confidence:
                  request.input
                    .confidence,
              }
            : {}),

          evidence: {
            supporting:
              supportingEvidenceIds,

            opposing:
              opposingEvidenceIds,

            excluded:
              request.context
                .evidence
                .excluded,

            permittedDomains:
              request.context
                .evidence
                .permittedDomains,

            closed:
              request.context
                .evidence
                .closed,
          },

          labels:
            mergeUniqueStrings(
              request.context.labels,
              request.input.labels
              ?? [],
            ),

          recordedAt,

          lineage: {
            recordId:
              lineageRecordId,

            operationId:
              request.id,

            contextId:
              request.context.id,

            parents:
              parentRecords,

            supersedes:
              correctedRelationIds(
                parentRecords,
              ),

            supersededBy:
              [],

            ...(request.input.branchId
              !== undefined
              ? {
                  branchId:
                    request.input
                      .branchId,
                }
              : {}),
          },
        });

      const parentIds =
        uniqueStrings([
          subject.id,
          object.id,

          ...parentRecords.map(
            parent =>
              parent.id,
          ),
        ]);

      const outputEvidenceIds =
        uniqueStrings([
          ...supportingEvidenceIds,
          ...opposingEvidenceIds,
        ]);

      const outputRecord =
        createOperatorOutputRecord({
          id:
            relation.id,

          type:
            relation.type,

          epistemicStatus:
            relation
              .epistemicStatus,

          content:
            relation,

          parentIds,

          evidenceIds:
            outputEvidenceIds,
        });

      return completeOperatorResult(
        request,
        runtime,
        {
          outcome:
            "recorded",

          output:
            Object.freeze({
              relation,

              persisted:
                false as const,
            }),

          outputRecords: [
            outputRecord,
          ],

          consumedRecordIds,

          unknowns:
            request.input
              .epistemicStatus
            === "unknown"
              ? [
                  relation.id,
                ]
              : [],

          conflicts:
            opposingEvidenceIds
              .length > 0
              ? opposingEvidenceIds
              : [],
        },
      );
    },
  });
}


/**
 * Validate the RELATE-specific request.
 */
function validateRelateRequest(
  request:
    RelateRequest,
): void {
  if (
    !isOrdinaryRecord(
      request.input,
    )
  ) {
    throw relateError(
      "INVALID_RELATE_INPUT",
      "RELATE input must be an ordinary object.",
      request,
      "input",
    );
  }

  validateEndpoint(
    request.input.subject,
    "input.subject",
    request,
  );

  validatePredicate(
    request.input.predicate,
    request,
  );

  validateEndpoint(
    request.input.object,
    "input.object",
    request,
  );

  if (
    request.input.direction
    !== undefined
    && !isRelationDirection(
      request.input.direction,
    )
  ) {
    throw relateError(
      "INVALID_RELATE_DIRECTION",
      "RELATE has an unsupported direction.",
      request,
      "input.direction",
    );
  }

  if (
    !isRelationEpistemicStatus(
      request.input
        .epistemicStatus,
    )
  ) {
    throw relateError(
      "INVALID_RELATE_EPISTEMIC_STATUS",
      "RELATE cannot produce an observed or unsupported epistemic status.",
      request,
      "input.epistemicStatus",
    );
  }

  /*
   * Relationships remain interpretations even when their endpoints were
   * directly observed.
   */
  if (
    request.context
      .epistemicStatus
    === "generated"
    && request.input
      .epistemicStatus
    !== "generated"
  ) {
    throw relateError(
      "GENERATED_RELATE_STATUS_MISMATCH",
      "A generated context must retain generated relation posture.",
      request,
      "input.epistemicStatus",
    );
  }

  if (
    request.context
      .observer.type
    === "model"
    && request.input
      .epistemicStatus
    !== "generated"
  ) {
    throw relateError(
      "MODEL_RELATION_NOT_GENERATED",
      "Model-produced relations must retain generated epistemic status.",
      request,
      "input.epistemicStatus",
    );
  }

  if (
    request.input.confidence
    !== undefined
  ) {
    validateConfidence(
      request.input.confidence,
      request,
    );
  }

  validateStringCollection(
    request.input
      .supportingEvidenceIds
    ?? [],
    "input.supportingEvidenceIds",
    request,
  );

  validateStringCollection(
    request.input
      .opposingEvidenceIds
    ?? [],
    "input.opposingEvidenceIds",
    request,
  );

  assertNoOverlap(
    request.input
      .supportingEvidenceIds
    ?? [],
    request.input
      .opposingEvidenceIds
    ?? [],
    "Evidence cannot be both supporting and opposing.",
    request,
    "input",
  );

  assertNoOverlap(
    request.input
      .supportingEvidenceIds
    ?? [],
    request.context
      .evidence
      .excluded,
    "Supporting evidence cannot be explicitly excluded.",
    request,
    "input.supportingEvidenceIds",
  );

  assertNoOverlap(
    request.input
      .opposingEvidenceIds
    ?? [],
    request.context
      .evidence
      .excluded,
    "Opposing evidence cannot be explicitly excluded.",
    request,
    "input.opposingEvidenceIds",
  );

  validateParents(
    request.input.parentRecords
    ?? [],
    request,
  );

  if (
    request.input.branchId
    !== undefined
  ) {
    validateRequiredString(
      request.input.branchId,
      "input.branchId",
      request,
    );
  }

  validateStringCollection(
    request.input.labels
    ?? [],
    "input.labels",
    request,
  );

  if (
    request.input.relationId
    !== undefined
  ) {
    validateRequiredString(
      request.input.relationId,
      "input.relationId",
      request,
    );
  }

  if (
    request.input.lineageRecordId
    !== undefined
  ) {
    validateRequiredString(
      request.input
        .lineageRecordId,
      "input.lineageRecordId",
      request,
    );
  }

  if (
    request.input
      .epistemicStatus
    === "generated"
    && request.input.confidence
    !== undefined
    && (
      request.input
        .supportingEvidenceIds
      ?? []
    ).length === 0
  ) {
    throw relateError(
      "GENERATED_CONFIDENCE_WITHOUT_EVIDENCE",
      "A generated relation cannot declare confidence without supporting evidence.",
      request,
      "input.confidence",
    );
  }
}


/**
 * Validate one endpoint.
 */
function validateEndpoint(
  value:
    unknown,

  path:
    string,

  request:
    RelateRequest,
): asserts value is RelationEndpoint {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw relateError(
      "INVALID_RELATE_ENDPOINT",
      `${path} must be an ordinary object.`,
      request,
      path,
    );
  }

  validateRequiredString(
    value.id,
    `${path}.id`,
    request,
  );

  if (
    value.type !== undefined
    && !isSaiRecordType(
      value.type,
    )
  ) {
    throw relateError(
      "INVALID_RELATE_ENDPOINT_TYPE",
      `${path} has an unsupported record type.`,
      request,
      `${path}.type`,
      [
        value.id as string,
      ],
    );
  }
}


/**
 * Normalize endpoint type from the declared input-record reference.
 *
 * If both input and request reference declare a type, the types must
 * agree.
 */
function normalizeEndpoint(
  endpoint:
    RelationEndpoint,

  request:
    RelateRequest,

  path:
    string,
): RelationEndpoint {
  const declared =
    findOperatorInputRecord(
      request,
      endpoint.id,
    );

  if (
    endpoint.type !== undefined
    && declared !== undefined
    && endpoint.type
    !== declared.type
  ) {
    throw relateError(
      "RELATE_ENDPOINT_TYPE_MISMATCH",
      `Endpoint "${endpoint.id}" conflicts with its declared input-record type.`,
      request,
      `${path}.type`,
      [
        endpoint.id,
      ],
    );
  }

  return Object.freeze({
    id:
      endpoint.id,

    ...(endpoint.type !== undefined
      ? {
          type:
            endpoint.type,
        }
      : declared !== undefined
        ? {
            type:
              declared.type,
          }
        : {}),
  });
}


/**
 * Validate predicate syntax.
 *
 * This is lexical validation only. Domain meaning belongs to an optional
 * semantic validator or predicate registry.
 */
function validatePredicate(
  value:
    unknown,

  request:
    RelateRequest,
): asserts value is string {
  validateRequiredString(
    value,
    "input.predicate",
    request,
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw relateError(
      "INVALID_RELATE_PREDICATE",
      "RELATE predicate contains unsupported characters.",
      request,
      "input.predicate",
    );
  }
}


/**
 * Validate declared confidence.
 */
function validateConfidence(
  value:
    unknown,

  request:
    RelateRequest,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isFinite(
      value,
    )
    || value < 0
    || value > 1
  ) {
    throw relateError(
      "INVALID_RELATE_CONFIDENCE",
      "RELATE confidence must be finite and between 0 and 1.",
      request,
      "input.confidence",
    );
  }
}


/**
 * Validate explicit parent relationships.
 */
function validateParents(
  parents:
    readonly RelationParent[],

  request:
    RelateRequest,
): void {
  if (
    !Array.isArray(
      parents,
    )
  ) {
    throw relateError(
      "INVALID_RELATE_PARENTS",
      "RELATE parents must be an array.",
      request,
      "input.parentRecords",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const parent
    of parents
  ) {
    if (
      !isOrdinaryRecord(
        parent,
      )
    ) {
      throw relateError(
        "INVALID_RELATE_PARENT",
        "RELATE parent must be an ordinary object.",
        request,
        "input.parentRecords",
      );
    }

    validateRequiredString(
      parent.id,
      "input.parentRecords.id",
      request,
    );

    if (
      !isRelationParentRelation(
        parent.relation,
      )
    ) {
      throw relateError(
        "INVALID_RELATE_PARENT_RELATION",
        "RELATE parent has an unsupported relationship.",
        request,
        "input.parentRecords.relation",
        [
          parent.id,
        ],
      );
    }

    identifiers.push(
      parent.id,
    );
  }

  assertUniqueStrings(
    identifiers,
    "input.parentRecords",
    request,
  );
}


/**
 * Relations corrected by the new relation become explicit supersession
 * targets.
 */
function correctedRelationIds(
  parents:
    readonly RelationParent[],
): readonly string[] {
  return Object.freeze(
    parents
      .filter(
        parent =>
          parent.relation
          === "corrects",
      )
      .map(
        parent =>
          parent.id,
      ),
  );
}


/**
 * RELATE-specific error vocabulary.
 *
 * These errors represent malformed input or violated RELATE boundaries.
 *
 * They do not mean:
 *
 *   - a relation is false;
 *   - opposing evidence wins;
 *   - confidence is too low;
 *   - correlation is causal;
 *   - authority was denied;
 *   - OpenRisk gated execution.
 */
export type RelateOperatorErrorCode =
  | "INVALID_RELATE_INPUT"
  | "INVALID_RELATE_ENDPOINT"
  | "INVALID_RELATE_ENDPOINT_TYPE"
  | "RELATE_ENDPOINT_TYPE_MISMATCH"
  | "INVALID_RELATE_PREDICATE"
  | "INVALID_RELATE_DIRECTION"
  | "INVALID_RELATE_EPISTEMIC_STATUS"
  | "GENERATED_RELATE_STATUS_MISMATCH"
  | "MODEL_RELATION_NOT_GENERATED"
  | "INVALID_RELATE_CONFIDENCE"
  | "GENERATED_CONFIDENCE_WITHOUT_EVIDENCE"
  | "INVALID_RELATE_PARENTS"
  | "INVALID_RELATE_PARENT"
  | "INVALID_RELATE_PARENT_RELATION"
  | "RELATE_INPUT_NOT_AVAILABLE"
  | "RELATION_LINEAGE_ID_COLLISION"
  | "RELATE_COMPLETED_BEFORE_REQUEST"
  | "INVALID_RELATE_TIMESTAMP"
  | "INVALID_RELATE_VALUE"
  | "DUPLICATE_RELATE_VALUE"
  | "OVERLAPPING_RELATE_VALUES";


export interface RelateOperatorErrorOptions {
  readonly code:
    RelateOperatorErrorCode;

  readonly message:
    string;

  readonly requestId?:
    string;

  readonly contextId?:
    string;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  readonly cause?:
    unknown;
}


/**
 * Canonical RELATE-specific failure.
 */
export class RelateOperatorError
  extends Error {

  readonly code:
    RelateOperatorErrorCode;

  readonly operator =
    RELATE_OPERATOR;

  readonly requestId?:
    string;

  readonly contextId?:
    string;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      RelateOperatorErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "RelateOperatorError";

    this.code =
      options.code;

    if (
      options.requestId
      !== undefined
    ) {
      this.requestId =
        options.requestId;
    }

    if (
      options.contextId
      !== undefined
    ) {
      this.contextId =
        options.contextId;
    }

    if (
      options.path
      !== undefined
    ) {
      this.path =
        options.path;
    }

    if (
      options.identifiers
      !== undefined
    ) {
      this.identifiers =
        Object.freeze([
          ...options.identifiers,
        ]);
    }

    if (
      options.cause
      !== undefined
    ) {
      this.cause =
        options.cause;
    }
  }
}


/**
 * Construct a request-attributed RELATE error.
 */
function relateError(
  code:
    RelateOperatorErrorCode,

  message:
    string,

  request:
    RelateRequest,

  path?:
    string,

  identifiers?:
    readonly string[],
): RelateOperatorError {
  return new RelateOperatorError({
    code,
    message,

    requestId:
      request.id,

    contextId:
      request.context.id,

    ...(path !== undefined
      ? {
          path,
        }
      : {}),

    ...(identifiers !== undefined
      ? {
          identifiers:
            Object.freeze([
              ...identifiers,
            ]),
        }
      : {}),
  });
}


/**
 * Validate a string collection.
 */
function validateStringCollection(
  value:
    unknown,

  path:
    string,

  request:
    RelateRequest,
): asserts value is readonly string[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw relateError(
      "INVALID_RELATE_VALUE",
      `${path} must be an array.`,
      request,
      path,
    );
  }

  for (
    const item
    of value
  ) {
    validateRequiredString(
      item,
      path,
      request,
    );
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
    request,
  );
}


/**
 * Validate a required string.
 */
function validateRequiredString(
  value:
    unknown,

  path:
    string,

  request:
    RelateRequest,
): asserts value is string {
  if (
    typeof value !== "string"
    || value.trim().length === 0
  ) {
    throw relateError(
      "INVALID_RELATE_VALUE",
      `${path} cannot be empty.`,
      request,
      path,
    );
  }
}


/**
 * Validate a timestamp.
 */
function validateTimestamp(
  value:
    unknown,

  path:
    string,

  request:
    RelateRequest,
): asserts value is string {
  if (
    typeof value !== "string"
    || Number.isNaN(
      Date.parse(
        value,
      ),
    )
  ) {
    throw relateError(
      "INVALID_RELATE_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      request,
      path,
    );
  }
}


/**
 * Ensure values are unique.
 */
function assertUniqueStrings(
  values:
    readonly string[],

  path:
    string,

  request:
    RelateRequest,
): void {
  const duplicates =
    duplicateValues(
      values,
    );

  if (
    duplicates.length > 0
  ) {
    throw relateError(
      "DUPLICATE_RELATE_VALUE",
      `${path} contains duplicate values.`,
      request,
      path,
      duplicates,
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

  request:
    RelateRequest,

  path:
    string,
): void {
  const secondSet =
    new Set(
      second,
    );

  const overlap =
    [
      ...new Set(
        first.filter(
          value =>
            secondSet.has(
              value,
            ),
        ),
      ),
    ];

  if (
    overlap.length > 0
  ) {
    throw relateError(
      "OVERLAPPING_RELATE_VALUES",
      message,
      request,
      path,
      overlap,
    );
  }
}


/**
 * Return duplicate values while preserving first duplicate order.
 */
function duplicateValues(
  values:
    readonly string[],
): readonly string[] {
  const seen =
    new Set<string>();

  const duplicates:
    string[] = [];

  for (
    const value
    of values
  ) {
    if (
      seen.has(
        value,
      )
      && !duplicates.includes(
        value,
      )
    ) {
      duplicates.push(
        value,
      );
    }

    seen.add(
      value,
    );
  }

  return duplicates;
}


/**
 * Return one immutable, de-duplicated identifier collection while
 * preserving first appearance order.
 *
 * De-duplication is intentional here because the same structural record
 * may legitimately act as an endpoint, parent, and evidence source.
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
 * Merge context and request labels without duplicating meaning.
 */
function mergeUniqueStrings(
  first:
    readonly string[],

  second:
    readonly string[],
): readonly string[] {
  return uniqueStrings([
    ...first,
    ...second,
  ]);
}


/**
 * Test for an ordinary structural object.
 */
function isOrdinaryRecord(
  value:
    unknown,
): value is Record<
  string,
  unknown
> {
  if (
    value === null
    || typeof value !== "object"
    || Array.isArray(
      value,
    )
  ) {
    return false;
  }

  const prototype =
    Object.getPrototypeOf(
      value,
    );

  return (
    prototype === Object.prototype
    || prototype === null
  );
}
