/**
 * NIMMS / SAI
 * DIFFERENTIATE operator.
 *
 * DIFFERENTIATE identifies attributable structural distinctions among
 * explicitly admitted subjects.
 *
 * It performs:
 *
 *   subjects
 *       +
 *   differentiation frame
 *       +
 *   explicit dimensions
 *       +
 *   admitted evidence
 *       ↓
 *   DifferentiationRecord
 *
 * DIFFERENTIATE may identify:
 *
 *   - distinctions;
 *   - similarities;
 *   - overlaps;
 *   - conflicts;
 *   - unknown comparisons;
 *   - indistinguishable subjects within the declared frame.
 *
 * It does NOT:
 *
 *   - declare one subject superior;
 *   - prove subjects are universally different;
 *   - prove similar subjects are identical;
 *   - convert difference into conflict;
 *   - resolve competing structures;
 *   - select a preferred subject;
 *   - stabilize a state;
 *   - invent comparison dimensions;
 *   - grant authority;
 *   - classify OpenRisk;
 *   - persist the resulting record.
 *
 * Core invariants:
 *
 *   different          != opposed
 *   similar            != identical
 *   overlap            != equivalence
 *   distinction        != preference
 *   conflict           != falsehood
 *   indistinguishable  != identical
 *   unknown comparison != runtime failure
 *   output created     != output persisted
 */

import type {
  SaiEpistemicState,
  SaiRecordType,
} from "../vocabulary";

import {
  isSaiEpistemicState,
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
export const DIFFERENTIATE_OPERATOR =
  "DIFFERENTIATE" as const;


/**
 * Aggregate differentiation status.
 *
 * `differentiated`
 *     At least one attributable distinction was established.
 *
 * `indistinguishable`
 *     The supplied frame and evidence establish no distinction.
 *
 * `inconclusive`
 *     One or more required comparisons remain unknown.
 */
export const DIFFERENTIATION_STATUSES =
  Object.freeze([
    "differentiated",
    "indistinguishable",
    "inconclusive",
  ] as const);


export type DifferentiationStatus =
  typeof DIFFERENTIATION_STATUSES[number];


/**
 * Result of evaluating one dimension for one subject pair.
 *
 * `different`
 *     An attributable distinction exists.
 *
 * `similar`
 *     Subjects share relevant structure without being declared
 *     identical.
 *
 * `overlapping`
 *     Subjects share some structure while retaining distinction.
 *
 * `conflicting`
 *     Subjects contain incompatible structure within this dimension.
 *
 * `indistinguishable`
 *     Available structure establishes no distinction.
 *
 * `unknown`
 *     Available structure cannot determine the comparison.
 *
 * `not-applicable`
 *     The dimension does not apply to the subject pair.
 */
export const DIFFERENTIATION_RESULT_STATUSES =
  Object.freeze([
    "different",
    "similar",
    "overlapping",
    "conflicting",
    "indistinguishable",
    "unknown",
    "not-applicable",
  ] as const);


export type DifferentiationResultStatus =
  typeof DIFFERENTIATION_RESULT_STATUSES[number];


/**
 * Structural subject participating in differentiation.
 */
export interface DifferentiationSubject {
  readonly id:
    string;

  readonly type?:
    SaiRecordType;

  readonly role?:
    string;
}


/**
 * Declared differentiation frame.
 *
 * The frame bounds the comparison. It does not establish truth,
 * preference, authority, or consequence.
 */
export interface DifferentiationFrame {
  readonly id:
    string;

  readonly objectiveId:
    string;

  readonly regimeId:
    string;

  /**
   * Optional reference subject against which others are compared.
   *
   * When omitted, the evaluator may compare all declared pairs.
   */
  readonly referenceSubjectId?:
    string;
}


/**
 * One explicit dimension supplied to DIFFERENTIATE.
 *
 * The operator does not invent dimensions.
 */
export interface DifferentiationDimension {
  readonly id:
    string;

  readonly description:
    string;

  /**
   * Subjects to which the dimension applies.
   *
   * Empty means every supplied subject.
   */
  readonly subjectIds:
    readonly string[];

  /**
   * Whether an unknown result on this dimension makes the aggregate
   * differentiation inconclusive.
   */
  readonly required:
    boolean;
}


/**
 * One normalized subject pair.
 *
 * Pair order is canonicalized lexically so the evaluator cannot return
 * the same undirected comparison twice in opposite orders.
 */
export interface DifferentiationPair {
  readonly firstSubjectId:
    string;

  readonly secondSubjectId:
    string;
}


/**
 * One evaluator result.
 */
export interface DifferentiationResult {
  readonly dimensionId:
    string;

  readonly pair:
    DifferentiationPair;

  readonly status:
    DifferentiationResultStatus;

  readonly evidenceIds:
    readonly string[];

  readonly distinctionIds:
    readonly string[];

  readonly overlapIds:
    readonly string[];

  readonly conflictIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly rationale?:
    string;
}


/**
 * Evaluator input.
 */
export interface DifferentiationEvaluationInput {
  readonly subjects:
    readonly DifferentiationSubject[];

  readonly frame:
    DifferentiationFrame;

  readonly dimensions:
    readonly DifferentiationDimension[];

  readonly pairs:
    readonly DifferentiationPair[];

  readonly evidenceIds:
    readonly string[];

  readonly request:
    DifferentiateRequest;
}


/**
 * Domain-specific differentiation evaluator.
 *
 * The evaluator supplies results only. The operator validates those
 * results and derives aggregate status.
 *
 * The evaluator must not:
 *
 *   - mutate request structures;
 *   - add undeclared subjects or dimensions;
 *   - consume undeclared evidence;
 *   - persist records;
 *   - select a preferred subject;
 *   - grant authority;
 *   - invoke provider capabilities implicitly.
 */
export interface DifferentiationEvaluator {
  evaluate(
    input:
      DifferentiationEvaluationInput,
  ):
    | readonly DifferentiationResult[]
    | Promise<
        readonly DifferentiationResult[]
      >;
}


/**
 * Differentiation lineage.
 */
export interface DifferentiationLineage {
  readonly recordId:
    string;

  readonly operationId:
    string;

  readonly contextId:
    string;

  readonly parentIds:
    readonly string[];

  readonly branchId?:
    string;
}


/**
 * Immutable differentiation artifact.
 *
 * The vocabulary reserves `differentiation`, but the records directory
 * does not yet provide a dedicated canonical differentiation module.
 * This artifact therefore remains operator-owned and pre-persistence.
 */
export interface DifferentiationRecord {
  readonly id:
    string;

  readonly type:
    "differentiation";

  readonly status:
    DifferentiationStatus;

  readonly epistemicStatus:
    Extract<
      SaiEpistemicState,
      | "declared"
      | "inferred"
      | "generated"
      | "unknown"
    >;

  readonly frame:
    DifferentiationFrame;

  readonly subjects:
    readonly DifferentiationSubject[];

  readonly dimensions:
    readonly DifferentiationDimension[];

  readonly pairs:
    readonly DifferentiationPair[];

  readonly results:
    readonly DifferentiationResult[];

  readonly evidenceIds:
    readonly string[];

  readonly distinctionIds:
    readonly string[];

  readonly overlapIds:
    readonly string[];

  readonly conflictIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly labels:
    readonly string[];

  readonly evaluatedAt:
    string;

  readonly lineage:
    DifferentiationLineage;
}


/**
 * DIFFERENTIATE request input.
 */
export interface DifferentiateInput {
  readonly subjects:
    readonly DifferentiationSubject[];

  readonly frame:
    DifferentiationFrame;

  readonly dimensions:
    readonly DifferentiationDimension[];

  /**
   * Optional explicit pairs.
   *
   * When omitted, all unique subject pairs are evaluated.
   */
  readonly pairs?:
    readonly DifferentiationPair[];

  readonly evidenceIds?:
    readonly string[];

  readonly epistemicStatus:
    DifferentiationRecord[
      "epistemicStatus"
    ];

  readonly branchId?:
    string;

  readonly labels?:
    readonly string[];

  readonly differentiationId?:
    string;

  readonly lineageRecordId?:
    string;
}


/**
 * Successful DIFFERENTIATE output.
 */
export interface DifferentiateOutput {
  readonly differentiation:
    DifferentiationRecord;

  readonly persisted:
    false;
}


/**
 * Specialized request and result.
 */
export type DifferentiateRequest =
  SaiOperatorRequest<
    DifferentiateInput
  >
  & {
    readonly operator:
      typeof DIFFERENTIATE_OPERATOR;
  };


export type DifferentiateResult =
  SaiOperatorResult<
    DifferentiateOutput
  >;


/**
 * Canonical DIFFERENTIATE operator.
 */
export type DifferentiateOperator =
  SaiOperator<
    typeof DIFFERENTIATE_OPERATOR,
    DifferentiateInput,
    DifferentiateOutput
  >;


/**
 * Operator construction options.
 *
 * An evaluator is required because the kernel must not invent
 * domain-specific meanings for difference.
 */
export interface CreateDifferentiateOperatorOptions {
  readonly evaluator:
    DifferentiationEvaluator;
}


/**
 * Create the canonical DIFFERENTIATE operator.
 */
export function createDifferentiateOperator(
  options:
    CreateDifferentiateOperatorOptions,
): DifferentiateOperator {
  validateOptions(
    options,
  );

  return createSaiOperator({
    name:
      DIFFERENTIATE_OPERATOR,

    async execute(
      request:
        DifferentiateRequest,

      runtime:
        SaiOperatorRuntime,
    ): Promise<
      DifferentiateResult
    > {
      validateDifferentiateRequest(
        request,
      );

      const subjects =
        request.input.subjects.map(
          subject =>
            normalizeSubject(
              subject,
              request,
            ),
        );

      const pairs =
        request.input.pairs
        !== undefined
          ? normalizePairs(
              request.input.pairs,
            )
          : createAllPairs(
              subjects,
            );

      const evidenceIds =
        request.input.evidenceIds
        ?? [];

      const consumedRecordIds =
        uniqueStrings([
          ...subjects.map(
            subject =>
              subject.id,
          ),
          ...evidenceIds,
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
          throw differentiateError(
            "DIFFERENTIATE_INPUT_NOT_AVAILABLE",
            `DIFFERENTIATE input "${identifier}" is outside the admitted evidence boundary.`,
            request,
            "input",
            [
              identifier,
            ],
          );
        }
      }

      const rawResults =
        await options.evaluator
          .evaluate(
            Object.freeze({
              subjects:
                Object.freeze([
                  ...subjects,
                ]),

              frame:
                freezeFrame(
                  request.input.frame,
                ),

              dimensions:
                freezeDimensions(
                  request.input.dimensions,
                ),

              pairs,

              evidenceIds:
                frozenStrings(
                  evidenceIds,
                ),

              request,
            }),
          );

      const results =
        validateAndFreezeResults(
          rawResults,
          request,
          subjects,
          pairs,
          evidenceIds,
        );

      const status =
        deriveDifferentiationStatus(
          request.input.dimensions,
          results,
        );

      const differentiationId =
        request.input
          .differentiationId
        ?? runtime.createId(
          "differentiation",
        );

      const lineageRecordId =
        request.input
          .lineageRecordId
        ?? runtime.createId(
          "lineage",
        );

      validateRequiredString(
        differentiationId,
        "input.differentiationId",
        request,
      );

      validateRequiredString(
        lineageRecordId,
        "input.lineageRecordId",
        request,
      );

      if (
        differentiationId
        === lineageRecordId
      ) {
        throw differentiateError(
          "DIFFERENTIATION_LINEAGE_ID_COLLISION",
          "Differentiation and lineage records must have distinct identifiers.",
          request,
          "input.lineageRecordId",
          [
            differentiationId,
          ],
        );
      }

      const evaluatedAt =
        runtime.now();

      validateTimestamp(
        evaluatedAt,
        "runtime.now()",
        request,
      );

      if (
        Date.parse(
          evaluatedAt,
        )
        < Date.parse(
          request.requestedAt,
        )
      ) {
        throw differentiateError(
          "DIFFERENTIATE_COMPLETED_BEFORE_REQUEST",
          "DIFFERENTIATE completion cannot precede its request.",
          request,
          "runtime.now()",
        );
      }

      const distinctionIds =
        uniqueStrings(
          results.flatMap(
            result =>
              result.distinctionIds,
          ),
        );

      const overlapIds =
        uniqueStrings(
          results.flatMap(
            result =>
              result.overlapIds,
          ),
        );

      const conflictIds =
        uniqueStrings(
          results.flatMap(
            result =>
              result.conflictIds,
          ),
        );

      const unknowns =
        uniqueStrings(
          results.flatMap(
            result =>
              result.unknowns,
          ),
        );

      const differentiation:
        DifferentiationRecord =
        deepFreeze({
          id:
            differentiationId,

      type:
        "differentiation" as const,

          status,

          epistemicStatus:
            request.input
              .epistemicStatus,

          frame:
            freezeFrame(
              request.input.frame,
            ),

          subjects:
            Object.freeze(
              subjects.map(
                subject =>
                  Object.freeze({
                    ...subject,
                  }),
              ),
            ),

          dimensions:
            freezeDimensions(
              request.input.dimensions,
            ),

          pairs,

          results,

          evidenceIds:
            frozenStrings(
              evidenceIds,
            ),

          distinctionIds,

          overlapIds,

          conflictIds,

          unknowns,

          labels:
            mergeUniqueStrings(
              request.context.labels,
              request.input.labels
              ?? [],
            ),

          evaluatedAt,

          lineage:
            Object.freeze({
              recordId:
                lineageRecordId,

              operationId:
                request.id,

              contextId:
                request.context.id,

              parentIds:
                frozenStrings(
                  subjects.map(
                    subject =>
                      subject.id,
                  ),
                ),

              ...(request.input
                .branchId
                !== undefined
                ? {
                    branchId:
                      request.input
                        .branchId,
                  }
                : {}),
            }),
        });

      const outputEvidenceIds =
        uniqueStrings([
          ...evidenceIds,
          ...results.flatMap(
            result =>
              result.evidenceIds,
          ),
        ]);

      const outputRecord =
        createOperatorOutputRecord({
          id:
            differentiation.id,

          type:
            differentiation.type,

          epistemicStatus:
            differentiation
              .epistemicStatus,

          content:
            differentiation,

          parentIds:
            differentiation.lineage
              .parentIds,

          evidenceIds:
            outputEvidenceIds,
        });

      return completeOperatorResult(
        request,
        runtime,
        {
          /*
           * The generic kernel vocabulary has "differentiated" and
           * "inconclusive", but not "indistinguishable".
           *
           * A conclusive no-distinction result therefore completes as
           * "differentiated"; its finer meaning remains explicit in
           * differentiation.status.
           */
          outcome:
            status === "inconclusive"
              ? "inconclusive"
              : "differentiated",

          output:
            Object.freeze({
              differentiation,

              persisted:
                false as const,
            }),

          outputRecords: [
            outputRecord,
          ],

          consumedRecordIds,

          unknowns,

          conflicts:
            conflictIds,
        },
      );
    },
  });
}


/**
 * Derive aggregate differentiation status.
 *
 * Rules:
 *
 *   - any required unknown comparison => inconclusive;
 *   - otherwise any different, overlapping, or conflicting result
 *     establishes differentiation;
 *   - otherwise subjects are indistinguishable within this frame.
 *
 * Similarity alone does not establish differentiation.
 */
export function deriveDifferentiationStatus(
  dimensions:
    readonly DifferentiationDimension[],

  results:
    readonly DifferentiationResult[],
): DifferentiationStatus {
  const requiredDimensions =
    new Set(
      dimensions
        .filter(
          dimension =>
            dimension.required,
        )
        .map(
          dimension =>
            dimension.id,
        ),
    );

  if (
    results.some(
      result =>
        requiredDimensions.has(
          result.dimensionId,
        )
        && result.status
        === "unknown",
    )
  ) {
    return "inconclusive";
  }

  if (
    results.some(
      result =>
        result.status === "different"
        || result.status
        === "overlapping"
        || result.status
        === "conflicting",
    )
  ) {
    return "differentiated";
  }

  return "indistinguishable";
}


/**
 * Create every unique unordered pair.
 */
export function createDifferentiationPairs(
  subjects:
    readonly DifferentiationSubject[],
): readonly DifferentiationPair[] {
  return createAllPairs(
    subjects,
  );
}


/**
 * Runtime guards.
 */
export function isDifferentiationStatus(
  value:
    unknown,
): value is DifferentiationStatus {
  return includesString(
    DIFFERENTIATION_STATUSES,
    value,
  );
}


export function isDifferentiationResultStatus(
  value:
    unknown,
): value is DifferentiationResultStatus {
  return includesString(
    DIFFERENTIATION_RESULT_STATUSES,
    value,
  );
}


export function isDifferentiationEpistemicStatus(
  value:
    unknown,
): value is DifferentiationRecord[
  "epistemicStatus"
] {
  return (
    isSaiEpistemicState(
      value,
    )
    && value !== "observed"
  );
}


/**
 * Validate construction options.
 */
function validateOptions(
  options:
    CreateDifferentiateOperatorOptions,
): void {
  if (
    !isOrdinaryRecord(
      options,
    )
    || !isOrdinaryRecord(
      options.evaluator,
    )
    || typeof options.evaluator
      .evaluate
    !== "function"
  ) {
    throw new DifferentiateOperatorError({
      code:
        "INVALID_DIFFERENTIATION_EVALUATOR",

      message:
        "DIFFERENTIATE requires an evaluator with evaluate().",
    });
  }
}


/**
 * Validate request input.
 */
function validateDifferentiateRequest(
  request:
    DifferentiateRequest,
): void {
  if (
    !isOrdinaryRecord(
      request.input,
    )
  ) {
    throw differentiateError(
      "INVALID_DIFFERENTIATE_INPUT",
      "DIFFERENTIATE input must be an ordinary object.",
      request,
      "input",
    );
  }

  validateSubjects(
    request.input.subjects,
    request,
  );

  validateFrame(
    request.input.frame,
    request.input.subjects,
    request,
  );

  validateDimensions(
    request.input.dimensions,
    request.input.subjects,
    request,
  );

  if (
    request.input.pairs
    !== undefined
  ) {
    validatePairs(
      request.input.pairs,
      request.input.subjects,
      request,
    );
  }

  validateStringCollection(
    request.input.evidenceIds
    ?? [],
    "input.evidenceIds",
    request,
  );

  assertNoOverlap(
    request.input.evidenceIds
    ?? [],
    request.context
      .evidence
      .excluded,
    "DIFFERENTIATE evidence cannot be explicitly excluded.",
    request,
    "input.evidenceIds",
  );

  if (
    !isDifferentiationEpistemicStatus(
      request.input
        .epistemicStatus,
    )
  ) {
    throw differentiateError(
      "INVALID_DIFFERENTIATION_EPISTEMIC_STATUS",
      "DIFFERENTIATE cannot produce an observed or unsupported epistemic status.",
      request,
      "input.epistemicStatus",
    );
  }

  if (
    request.context
      .epistemicStatus
    === "generated"
    && request.input
      .epistemicStatus
    !== "generated"
  ) {
    throw differentiateError(
      "GENERATED_DIFFERENTIATION_STATUS_MISMATCH",
      "A generated context must retain generated differentiation posture.",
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
    throw differentiateError(
      "MODEL_DIFFERENTIATION_NOT_GENERATED",
      "Model-produced differentiation must retain generated epistemic status.",
      request,
      "input.epistemicStatus",
    );
  }

  if (
    request.input.frame
      .objectiveId
    !== request.context
      .objective.id
  ) {
    throw differentiateError(
      "DIFFERENTIATION_OBJECTIVE_MISMATCH",
      "Differentiation frame objective does not match the kernel context objective.",
      request,
      "input.frame.objectiveId",
    );
  }

  if (
    request.input.frame
      .regimeId
    !== request.context
      .regime.id
  ) {
    throw differentiateError(
      "DIFFERENTIATION_REGIME_MISMATCH",
      "Differentiation frame regime does not match the effective kernel regime.",
      request,
      "input.frame.regimeId",
    );
  }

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
    request.input
      .differentiationId
    !== undefined
  ) {
    validateRequiredString(
      request.input
        .differentiationId,
      "input.differentiationId",
      request,
    );
  }

  if (
    request.input
      .lineageRecordId
    !== undefined
  ) {
    validateRequiredString(
      request.input
        .lineageRecordId,
      "input.lineageRecordId",
      request,
    );
  }
}


/**
 * Validate subjects.
 */
function validateSubjects(
  value:
    unknown,

  request:
    DifferentiateRequest,
): asserts value is
  readonly DifferentiationSubject[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length < 2
  ) {
    throw differentiateError(
      "INSUFFICIENT_DIFFERENTIATION_SUBJECTS",
      "DIFFERENTIATE requires at least two structural subjects.",
      request,
      "input.subjects",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const subject
    of value
  ) {
    if (
      !isOrdinaryRecord(
        subject,
      )
    ) {
      throw differentiateError(
        "INVALID_DIFFERENTIATION_SUBJECT",
        "Differentiation subject must be an ordinary object.",
        request,
        "input.subjects",
      );
    }

    validateRequiredString(
      subject.id,
      "input.subjects.id",
      request,
    );

    if (
      subject.type !== undefined
      && !isSaiRecordType(
        subject.type,
      )
    ) {
      throw differentiateError(
        "INVALID_DIFFERENTIATION_SUBJECT_TYPE",
        "Differentiation subject has an unsupported record type.",
        request,
        "input.subjects.type",
        [
          subject.id as string,
        ],
      );
    }

    if (
      subject.role !== undefined
    ) {
      validateStructuralName(
        subject.role,
        "input.subjects.role",
        request,
      );
    }

    identifiers.push(
      subject.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "input.subjects",
    request,
  );
}


/**
 * Normalize a subject type from request.inputRecords.
 */
function normalizeSubject(
  subject:
    DifferentiationSubject,

  request:
    DifferentiateRequest,
): DifferentiationSubject {
  const declared =
    findOperatorInputRecord(
      request,
      subject.id,
    );

  if (
    subject.type !== undefined
    && declared !== undefined
    && subject.type !== declared.type
  ) {
    throw differentiateError(
      "DIFFERENTIATION_SUBJECT_TYPE_MISMATCH",
      `Subject "${subject.id}" conflicts with its declared input-record type.`,
      request,
      "input.subjects.type",
      [
        subject.id,
      ],
    );
  }

  return Object.freeze({
    id:
      subject.id,

    ...(subject.type
      !== undefined
      ? {
          type:
            subject.type,
        }
      : declared !== undefined
        ? {
            type:
              declared.type,
          }
        : {}),

    ...(subject.role
      !== undefined
      ? {
          role:
            subject.role,
        }
      : {}),
  });
}


/**
 * Validate the differentiation frame.
 */
function validateFrame(
  value:
    unknown,

  subjects:
    readonly DifferentiationSubject[],

  request:
    DifferentiateRequest,
): asserts value is
  DifferentiationFrame {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw differentiateError(
      "INVALID_DIFFERENTIATION_FRAME",
      "Differentiation frame must be an ordinary object.",
      request,
      "input.frame",
    );
  }

  validateRequiredString(
    value.id,
    "input.frame.id",
    request,
  );

  validateRequiredString(
    value.objectiveId,
    "input.frame.objectiveId",
    request,
  );

  validateRequiredString(
    value.regimeId,
    "input.frame.regimeId",
    request,
  );

  if (
    value.referenceSubjectId
    !== undefined
  ) {
    validateRequiredString(
      value.referenceSubjectId,
      "input.frame.referenceSubjectId",
      request,
    );

    if (
      !subjects.some(
        subject =>
          subject.id
          === value.referenceSubjectId,
      )
    ) {
      throw differentiateError(
        "UNKNOWN_REFERENCE_SUBJECT",
        "Differentiation frame references a subject absent from the request.",
        request,
        "input.frame.referenceSubjectId",
      [
        value.referenceSubjectId as string,
      ],
      );
    }
  }
}


/**
 * Validate differentiation dimensions.
 */
function validateDimensions(
  value:
    unknown,

  subjects:
    readonly DifferentiationSubject[],

  request:
    DifferentiateRequest,
): asserts value is
  readonly DifferentiationDimension[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw differentiateError(
      "EMPTY_DIFFERENTIATION_DIMENSIONS",
      "DIFFERENTIATE requires at least one explicit dimension.",
      request,
      "input.dimensions",
    );
  }

  const subjectIds =
    new Set(
      subjects.map(
        subject =>
          subject.id,
      ),
    );

  const dimensionIds:
    string[] = [];

  for (
    const dimension
    of value
  ) {
    if (
      !isOrdinaryRecord(
        dimension,
      )
    ) {
      throw differentiateError(
        "INVALID_DIFFERENTIATION_DIMENSION",
        "Differentiation dimension must be an ordinary object.",
        request,
        "input.dimensions",
      );
    }

    validateStructuralName(
      dimension.id,
      "input.dimensions.id",
      request,
    );

    validateRequiredString(
      dimension.description,
      "input.dimensions.description",
      request,
    );

    validateStringCollection(
      dimension.subjectIds,
      "input.dimensions.subjectIds",
      request,
    );

    if (
      typeof dimension.required
      !== "boolean"
    ) {
      throw differentiateError(
        "INVALID_DIFFERENTIATION_DIMENSION",
        "Differentiation dimension required flag must be boolean.",
        request,
        "input.dimensions.required",
      );
    }

for (
  const subjectId
  of (dimension.subjectIds as readonly string[])
) {
      if (
        !subjectIds.has(
          subjectId,
        )
      ) {
        throw differentiateError(
          "UNKNOWN_DIMENSION_SUBJECT",
          `Dimension "${dimension.id}" references unknown subject "${subjectId}".`,
          request,
          "input.dimensions.subjectIds",
          [
            subjectId,
          ],
        );
      }
    }

    dimensionIds.push(
      dimension.id as string,
    );
  }

  assertUniqueStrings(
    dimensionIds,
    "input.dimensions",
    request,
  );
}


/**
 * Validate explicit comparison pairs.
 */
function validatePairs(
  value:
    unknown,

  subjects:
    readonly DifferentiationSubject[],

  request:
    DifferentiateRequest,
): asserts value is
  readonly DifferentiationPair[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw differentiateError(
      "EMPTY_DIFFERENTIATION_PAIRS",
      "Explicit differentiation pairs cannot be empty.",
      request,
      "input.pairs",
    );
  }

  const subjectIds =
    new Set(
      subjects.map(
        subject =>
          subject.id,
      ),
    );

  const pairKeys:
    string[] = [];

  for (
    const pair
    of value
  ) {
    if (
      !isOrdinaryRecord(
        pair,
      )
    ) {
      throw differentiateError(
        "INVALID_DIFFERENTIATION_PAIR",
        "Differentiation pair must be an ordinary object.",
        request,
        "input.pairs",
      );
    }

    validateRequiredString(
      pair.firstSubjectId,
      "input.pairs.firstSubjectId",
      request,
    );

    validateRequiredString(
      pair.secondSubjectId,
      "input.pairs.secondSubjectId",
      request,
    );

    if (
      pair.firstSubjectId
      === pair.secondSubjectId
    ) {
      throw differentiateError(
        "SELF_DIFFERENTIATION_PAIR",
        "A subject cannot be differentiated from itself.",
        request,
        "input.pairs",
      [
        pair.firstSubjectId as string,
      ],
      );
    }

    for (
      const subjectId
      of [
        pair.firstSubjectId,
        pair.secondSubjectId,
      ]
    ) {
      if (
        !subjectIds.has(
          subjectId as string,
        )
      ) {
        throw differentiateError(
          "UNKNOWN_PAIR_SUBJECT",
          `Differentiation pair references unknown subject "${subjectId}".`,
          request,
          "input.pairs",
          [
            subjectId as string,
          ],
        );
      }
    }

    pairKeys.push(
      createPairKey(
        pair.firstSubjectId as string,
        pair.secondSubjectId as string,
      ),
    );
  }

  assertUniqueStrings(
    pairKeys,
    "input.pairs",
    request,
  );
}


/**
 * Validate evaluator results.
 */
function validateAndFreezeResults(
  value:
    readonly DifferentiationResult[],

  request:
    DifferentiateRequest,

  subjects:
    readonly DifferentiationSubject[],

  pairs:
    readonly DifferentiationPair[],

  admittedEvidenceIds:
    readonly string[],
): readonly DifferentiationResult[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw differentiateError(
      "INVALID_DIFFERENTIATION_RESULTS",
      "Differentiation evaluator must return an array.",
      request,
      "results",
    );
  }

  const dimensions =
    new Map(
      request.input.dimensions.map(
        dimension => [
          dimension.id,
          dimension,
        ] as const,
      ),
    );

  const subjectIds =
    new Set(
      subjects.map(
        subject =>
          subject.id,
      ),
    );

  const pairKeys =
    new Set(
      pairs.map(
        pair =>
          createPairKey(
            pair.firstSubjectId,
            pair.secondSubjectId,
          ),
      ),
    );

  const admittedEvidence =
    new Set(
      admittedEvidenceIds,
    );

  const resultKeys:
    string[] = [];

  const results =
    value.map(
      item => {
        if (
          !isOrdinaryRecord(
            item,
          )
        ) {
          throw differentiateError(
            "INVALID_DIFFERENTIATION_RESULT",
            "Differentiation result must be an ordinary object.",
            request,
            "results",
          );
        }

        validateRequiredString(
          item.dimensionId,
          "results.dimensionId",
          request,
        );

        if (
          !dimensions.has(
            item.dimensionId,
          )
        ) {
          throw differentiateError(
            "UNDECLARED_DIFFERENTIATION_RESULT",
            `Evaluator returned undeclared dimension "${item.dimensionId}".`,
            request,
            "results.dimensionId",
            [
              item.dimensionId,
            ],
          );
        }

        validateResultPair(
          item.pair,
          subjectIds,
          pairKeys,
          request,
        );

        if (
          !isDifferentiationResultStatus(
            item.status,
          )
        ) {
          throw differentiateError(
            "INVALID_DIFFERENTIATION_RESULT_STATUS",
            "Differentiation result has an unsupported status.",
            request,
            "results.status",
          );
        }

        validateStringCollection(
          item.evidenceIds,
          "results.evidenceIds",
          request,
        );

        validateStringCollection(
          item.distinctionIds,
          "results.distinctionIds",
          request,
        );

        validateStringCollection(
          item.overlapIds,
          "results.overlapIds",
          request,
        );

        validateStringCollection(
          item.conflictIds,
          "results.conflictIds",
          request,
        );

        validateStringCollection(
          item.unknowns,
          "results.unknowns",
          request,
        );

        for (
          const evidenceId
          of item.evidenceIds
        ) {
          if (
            !admittedEvidence.has(
              evidenceId,
            )
            || !canOperatorConsumeRecord(
              request,
              evidenceId,
            )
          ) {
            throw differentiateError(
              "UNDECLARED_DIFFERENTIATION_EVIDENCE",
              `Differentiation result references undeclared evidence "${evidenceId}".`,
              request,
              "results.evidenceIds",
              [
                evidenceId,
              ],
            );
          }
        }

        if (
          item.rationale
          !== undefined
        ) {
          validateRequiredString(
            item.rationale,
            "results.rationale",
            request,
          );
        }

        validateResultSemantics(
          item as unknown as
            DifferentiationResult,
          request,
        );

        const pair =
          normalizePair(
            item.pair,
          );

        resultKeys.push(
          createResultKey(
            item.dimensionId,
            pair,
          ),
        );

        return Object.freeze({
          dimensionId:
            item.dimensionId,

          pair,

          status:
            item.status,

          evidenceIds:
            frozenStrings(
              item.evidenceIds,
            ),

          distinctionIds:
            frozenStrings(
              item.distinctionIds,
            ),

          overlapIds:
            frozenStrings(
              item.overlapIds,
            ),

          conflictIds:
            frozenStrings(
              item.conflictIds,
            ),

          unknowns:
            frozenStrings(
              item.unknowns,
            ),

          ...(item.rationale
            !== undefined
            ? {
                rationale:
                  item.rationale,
              }
            : {}),
        });
      },
    );

  assertUniqueStrings(
    resultKeys,
    "results",
    request,
  );

  const expectedResultKeys =
    expectedResults(
      request.input.dimensions,
      pairs,
    );

  assertSameIdentifierSet(
    expectedResultKeys,
    resultKeys,
    "Differentiation evaluator must return exactly one result for every applicable dimension and pair.",
    request,
    "results",
  );

  return Object.freeze(
    results,
  );
}


/**
 * Validate one result pair.
 */
function validateResultPair(
  value:
    unknown,

  subjectIds:
    ReadonlySet<string>,

  pairKeys:
    ReadonlySet<string>,

  request:
    DifferentiateRequest,
): asserts value is
  DifferentiationPair {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw differentiateError(
      "INVALID_DIFFERENTIATION_PAIR",
      "Differentiation result pair must be an ordinary object.",
      request,
      "results.pair",
    );
  }

  validateRequiredString(
    value.firstSubjectId,
    "results.pair.firstSubjectId",
    request,
  );

  validateRequiredString(
    value.secondSubjectId,
    "results.pair.secondSubjectId",
    request,
  );

  if (
    value.firstSubjectId
    === value.secondSubjectId
  ) {
    throw differentiateError(
      "SELF_DIFFERENTIATION_PAIR",
      "A result cannot compare a subject with itself.",
      request,
      "results.pair",
    );
  }

if (
  !subjectIds.has(
    value.firstSubjectId as string,
  )
  || !subjectIds.has(
    value.secondSubjectId as string,
  )
) {
  throw differentiateError(
    "UNKNOWN_PAIR_SUBJECT",
    "Differentiation result references an unknown subject.",
    request,
    "results.pair",
  );
}

const key =
  createPairKey(
    value.firstSubjectId as string,
    value.secondSubjectId as string,
  );

  if (
    !pairKeys.has(
      key,
    )
  ) {
    throw differentiateError(
      "UNDECLARED_DIFFERENTIATION_PAIR",
      "Differentiation result references an undeclared comparison pair.",
      request,
      "results.pair",
      [
        key,
      ],
    );
  }
}


/**
 * Enforce status-specific result structure.
 */
function validateResultSemantics(
  result:
    DifferentiationResult,

  request:
    DifferentiateRequest,
): void {
  const hasDistinction =
    result.distinctionIds.length > 0;

  const hasOverlap =
    result.overlapIds.length > 0;

  const hasConflict =
    result.conflictIds.length > 0;

  const hasUnknown =
    result.unknowns.length > 0;

  if (
    result.status === "different"
    && !hasDistinction
  ) {
    throw differentiateError(
      "DIFFERENCE_WITHOUT_DISTINCTION",
      "A different result must identify at least one distinction.",
      request,
      "results.distinctionIds",
    );
  }

  if (
    result.status === "overlapping"
    && (
      !hasOverlap
      || !hasDistinction
    )
  ) {
    throw differentiateError(
      "OVERLAP_WITHOUT_STRUCTURE",
      "An overlapping result must identify both overlap and retained distinction.",
      request,
      "results",
    );
  }

  if (
    result.status === "conflicting"
    && !hasConflict
  ) {
    throw differentiateError(
      "CONFLICT_WITHOUT_CONFLICT",
      "A conflicting result must identify at least one conflict.",
      request,
      "results.conflictIds",
    );
  }

  if (
    result.status === "unknown"
    && !hasUnknown
  ) {
    throw differentiateError(
      "UNKNOWN_WITHOUT_UNKNOWN",
      "An unknown comparison must retain at least one unknown.",
      request,
      "results.unknowns",
    );
  }

  if (
    (
      result.status
      === "indistinguishable"
      || result.status
      === "not-applicable"
    )
    && (
      hasDistinction
      || hasOverlap
      || hasConflict
    )
  ) {
    throw differentiateError(
      "NONDIFFERENTIATED_RESULT_WITH_STRUCTURE",
      "An indistinguishable or not-applicable result cannot claim distinction, overlap, or conflict.",
      request,
      "results",
    );
  }
}


/**
 * Build all unique unordered subject pairs.
 */
function createAllPairs(
  subjects:
    readonly DifferentiationSubject[],
): readonly DifferentiationPair[] {
  const pairs:
    DifferentiationPair[] = [];

  for (
    let firstIndex = 0;
    firstIndex
    < subjects.length - 1;
    firstIndex += 1
  ) {
    for (
      let secondIndex =
        firstIndex + 1;
      secondIndex
      < subjects.length;
      secondIndex += 1
    ) {
      const firstSubject =
        subjects[firstIndex];

      const secondSubject =
        subjects[secondIndex];

      if (
        firstSubject === undefined
        || secondSubject === undefined
      ) {
        continue;
      }

      pairs.push(
        normalizePair({
          firstSubjectId:
            firstSubject.id,

          secondSubjectId:
            secondSubject.id,
        }),
      );
    }
  }

  return Object.freeze(
    pairs,
  );
}


/**
 * Normalize explicit pairs and preserve request order.
 */
function normalizePairs(
  pairs:
    readonly DifferentiationPair[],
): readonly DifferentiationPair[] {
  return Object.freeze(
    pairs.map(
      normalizePair,
    ),
  );
}


/**
 * Canonicalize an unordered pair lexically.
 */
function normalizePair(
  pair:
    DifferentiationPair,
): DifferentiationPair {
  const [
    firstSubjectId,
    secondSubjectId,
  ] =
    pair.firstSubjectId
      .localeCompare(
        pair.secondSubjectId,
      ) <= 0
      ? [
          pair.firstSubjectId,
          pair.secondSubjectId,
        ]
      : [
          pair.secondSubjectId,
          pair.firstSubjectId,
        ];

  return Object.freeze({
    firstSubjectId,
    secondSubjectId,
  });
}


/**
 * Determine which dimension/pair results the evaluator must return.
 */
function expectedResults(
  dimensions:
    readonly DifferentiationDimension[],

  pairs:
    readonly DifferentiationPair[],
): readonly string[] {
  const results:
    string[] = [];

  for (
    const dimension
    of dimensions
  ) {
    const applicableSubjects =
      dimension.subjectIds.length
      === 0
        ? undefined
        : new Set(
            dimension.subjectIds,
          );

    for (
      const pair
      of pairs
    ) {
      if (
        applicableSubjects
        !== undefined
        && (
          !applicableSubjects.has(
            pair.firstSubjectId,
          )
          || !applicableSubjects.has(
            pair.secondSubjectId,
          )
        )
      ) {
        continue;
      }

      results.push(
        createResultKey(
          dimension.id,
          pair,
        ),
      );
    }
  }

  return Object.freeze(
    results,
  );
}


/**
 * Freeze frame structure.
 */
function freezeFrame(
  frame:
    DifferentiationFrame,
): DifferentiationFrame {
  return Object.freeze({
    id:
      frame.id,

    objectiveId:
      frame.objectiveId,

    regimeId:
      frame.regimeId,

    ...(frame.referenceSubjectId
      !== undefined
      ? {
          referenceSubjectId:
            frame.referenceSubjectId,
        }
      : {}),
  });
}


/**
 * Freeze dimensions.
 */
function freezeDimensions(
  dimensions:
    readonly DifferentiationDimension[],
): readonly DifferentiationDimension[] {
  return Object.freeze(
    dimensions.map(
      dimension =>
        Object.freeze({
          id:
            dimension.id,

          description:
            dimension.description,

          subjectIds:
            frozenStrings(
              dimension.subjectIds,
            ),

          required:
            dimension.required,
        }),
    ),
  );
}


/**
 * Stable unordered pair key.
 */
function createPairKey(
  firstSubjectId:
    string,

  secondSubjectId:
    string,
): string {
  return firstSubjectId
    .localeCompare(
      secondSubjectId,
    ) <= 0
    ? `${firstSubjectId}::${secondSubjectId}`
    : `${secondSubjectId}::${firstSubjectId}`;
}


/**
 * Stable dimension/pair result key.
 */
function createResultKey(
  dimensionId:
    string,

  pair:
    DifferentiationPair,
): string {
  return `${dimensionId}::${createPairKey(
    pair.firstSubjectId,
    pair.secondSubjectId,
  )}`;
}


/**
 * DIFFERENTIATE error vocabulary.
 *
 * These errors represent malformed input, invalid evaluator output, or
 * violated evidence and attribution boundaries.
 *
 * They do not mean:
 *
 *   - subjects are equivalent;
 *   - subjects are incompatible;
 *   - one subject is preferred;
 *   - a conflict has been resolved;
 *   - authority was denied;
 *   - OpenRisk gated execution.
 */
export type DifferentiateOperatorErrorCode =
  | "INVALID_DIFFERENTIATION_EVALUATOR"
  | "INVALID_DIFFERENTIATE_INPUT"
  | "INSUFFICIENT_DIFFERENTIATION_SUBJECTS"
  | "INVALID_DIFFERENTIATION_SUBJECT"
  | "INVALID_DIFFERENTIATION_SUBJECT_TYPE"
  | "DIFFERENTIATION_SUBJECT_TYPE_MISMATCH"
  | "INVALID_DIFFERENTIATION_FRAME"
  | "UNKNOWN_REFERENCE_SUBJECT"
  | "EMPTY_DIFFERENTIATION_DIMENSIONS"
  | "INVALID_DIFFERENTIATION_DIMENSION"
  | "UNKNOWN_DIMENSION_SUBJECT"
  | "EMPTY_DIFFERENTIATION_PAIRS"
  | "INVALID_DIFFERENTIATION_PAIR"
  | "SELF_DIFFERENTIATION_PAIR"
  | "UNKNOWN_PAIR_SUBJECT"
  | "INVALID_DIFFERENTIATION_EPISTEMIC_STATUS"
  | "GENERATED_DIFFERENTIATION_STATUS_MISMATCH"
  | "MODEL_DIFFERENTIATION_NOT_GENERATED"
  | "DIFFERENTIATION_OBJECTIVE_MISMATCH"
  | "DIFFERENTIATION_REGIME_MISMATCH"
  | "DIFFERENTIATE_INPUT_NOT_AVAILABLE"
  | "INVALID_DIFFERENTIATION_RESULTS"
  | "INVALID_DIFFERENTIATION_RESULT"
  | "UNDECLARED_DIFFERENTIATION_RESULT"
  | "UNDECLARED_DIFFERENTIATION_PAIR"
  | "INVALID_DIFFERENTIATION_RESULT_STATUS"
  | "UNDECLARED_DIFFERENTIATION_EVIDENCE"
  | "DIFFERENCE_WITHOUT_DISTINCTION"
  | "OVERLAP_WITHOUT_STRUCTURE"
  | "CONFLICT_WITHOUT_CONFLICT"
  | "UNKNOWN_WITHOUT_UNKNOWN"
  | "NONDIFFERENTIATED_RESULT_WITH_STRUCTURE"
  | "DIFFERENTIATION_RESULT_SET_MISMATCH"
  | "DIFFERENTIATION_LINEAGE_ID_COLLISION"
  | "DIFFERENTIATE_COMPLETED_BEFORE_REQUEST"
  | "INVALID_DIFFERENTIATION_TIMESTAMP"
  | "INVALID_DIFFERENTIATION_VALUE"
  | "DUPLICATE_DIFFERENTIATION_VALUE"
  | "OVERLAPPING_DIFFERENTIATION_VALUES";


export interface DifferentiateOperatorErrorOptions {
  readonly code:
    DifferentiateOperatorErrorCode;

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
 * Canonical DIFFERENTIATE-specific failure.
 */
export class DifferentiateOperatorError
  extends Error {

  readonly code:
    DifferentiateOperatorErrorCode;

  readonly operator =
    DIFFERENTIATE_OPERATOR;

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
      DifferentiateOperatorErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "DifferentiateOperatorError";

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
 * Construct a request-attributed error.
 */
function differentiateError(
  code:
    DifferentiateOperatorErrorCode,

  message:
    string,

  request:
    DifferentiateRequest,

  path?:
    string,

  identifiers?:
    readonly string[],
): DifferentiateOperatorError {
  return new DifferentiateOperatorError({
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
 * Validate structural-name syntax.
 */
function validateStructuralName(
  value:
    unknown,

  path:
    string,

  request:
    DifferentiateRequest,
): asserts value is string {
  validateRequiredString(
    value,
    path,
    request,
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw differentiateError(
      "INVALID_DIFFERENTIATION_VALUE",
      `${path} contains unsupported characters.`,
      request,
      path,
    );
  }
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
    DifferentiateRequest,
): asserts value is readonly string[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw differentiateError(
      "INVALID_DIFFERENTIATION_VALUE",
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
    DifferentiateRequest,
): asserts value is string {
  if (
    typeof value !== "string"
    || value.trim().length === 0
  ) {
    throw differentiateError(
      "INVALID_DIFFERENTIATION_VALUE",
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
    DifferentiateRequest,
): asserts value is string {
  if (
    typeof value !== "string"
    || Number.isNaN(
      Date.parse(
        value,
      ),
    )
  ) {
    throw differentiateError(
      "INVALID_DIFFERENTIATION_TIMESTAMP",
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
    DifferentiateRequest,
): void {
  const duplicates =
    duplicateValues(
      values,
    );

  if (
    duplicates.length > 0
  ) {
    throw differentiateError(
      "DUPLICATE_DIFFERENTIATION_VALUE",
      `${path} contains duplicate values.`,
      request,
      path,
      duplicates,
    );
  }
}


/**
 * Ensure collections do not overlap.
 */
function assertNoOverlap(
  first:
    readonly string[],

  second:
    readonly string[],

  message:
    string,

  request:
    DifferentiateRequest,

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
          identifier =>
            secondSet.has(
              identifier,
            ),
        ),
      ),
    ];

  if (
    overlap.length > 0
  ) {
    throw differentiateError(
      "OVERLAPPING_DIFFERENTIATION_VALUES",
      message,
      request,
      path,
      overlap,
    );
  }
}


/**
 * Ensure two collections describe the same identifier set.
 */
function assertSameIdentifierSet(
  first:
    readonly string[],

  second:
    readonly string[],

  message:
    string,

  request:
    DifferentiateRequest,

  path:
    string,
): void {
  const firstSet =
    new Set(
      first,
    );

  if (
    first.length !== second.length
    || second.some(
      identifier =>
        !firstSet.has(
          identifier,
        ),
    )
  ) {
    throw differentiateError(
      "DIFFERENTIATION_RESULT_SET_MISMATCH",
      message,
      request,
      path,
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
 * Return one immutable, de-duplicated collection.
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
 * Copy and freeze a validated collection.
 */
function frozenStrings(
  values:
    readonly string[],
): readonly string[] {
  return Object.freeze([
    ...values,
  ]);
}


/**
 * Merge context and request labels.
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
 * Generic tuple-membership guard.
 */
function includesString<
  T extends readonly string[],
>(
  vocabulary:
    T,

  value:
    unknown,
): value is T[number] {
  return (
    typeof value === "string"
    && (
      vocabulary as
        readonly string[]
    ).includes(
      value,
    )
  );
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


/**
 * Freeze ordinary DIFFERENTIATE-owned values.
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
