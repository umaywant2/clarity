/**
 * NIMMS / SAI
 * ALIGN operator.
 *
 * ALIGN evaluates whether explicitly admitted structural subjects agree
 * with a declared alignment frame.
 *
 * It performs:
 *
 *   subjects
 *       +
 *   alignment frame
 *       +
 *   explicit criteria
 *       +
 *   attributable evidence
 *       ↓
 *   AlignmentRecord
 *
 * ALIGN may report:
 *
 *   - aligned;
 *   - misaligned;
 *   - inconclusive.
 *
 * It does NOT:
 *
 *   - make structures identical;
 *   - rewrite misaligned inputs;
 *   - resolve conflicts;
 *   - stabilize a state;
 *   - infer truth from agreement;
 *   - infer falsehood from disagreement;
 *   - invent evaluation criteria;
 *   - silently change objective or regime;
 *   - grant authority;
 *   - classify OpenRisk;
 *   - persist the resulting record.
 *
 * Core invariants:
 *
 *   alignment          != identity
 *   agreement          != truth
 *   misalignment       != falsehood
 *   comparison         != resolution
 *   criterion satisfied != universally valid
 *   unknown criterion  != runtime failure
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
export const ALIGN_OPERATOR =
  "ALIGN" as const;


/**
 * Alignment result classifications.
 */
export const ALIGNMENT_STATUSES =
  Object.freeze([
    "aligned",
    "misaligned",
    "inconclusive",
  ] as const);


export type AlignmentStatus =
  typeof ALIGNMENT_STATUSES[number];


/**
 * Result of evaluating one alignment criterion.
 *
 * `satisfied`
 *     Available structure satisfies the declared criterion.
 *
 * `violated`
 *     Available structure violates the declared criterion.
 *
 * `unknown`
 *     Available structure cannot determine the criterion.
 *
 * `not-applicable`
 *     The criterion does not apply to the supplied subjects.
 */
export const ALIGNMENT_CRITERION_STATUSES =
  Object.freeze([
    "satisfied",
    "violated",
    "unknown",
    "not-applicable",
  ] as const);


export type AlignmentCriterionStatus =
  typeof ALIGNMENT_CRITERION_STATUSES[number];


/**
 * Structural subject participating in alignment.
 */
export interface AlignmentSubject {
  readonly id:
    string;

  readonly type?:
    SaiRecordType;

  readonly role?:
    string;
}


/**
 * Declared alignment frame.
 *
 * The frame establishes the bounded comparison context. It does not
 * establish truth or authority.
 */
export interface AlignmentFrame {
  readonly id:
    string;

  readonly objectiveId:
    string;

  readonly regimeId:
    string;

  readonly dimensions:
    readonly string[];
}


/**
 * One explicit criterion supplied to ALIGN.
 *
 * The operator does not invent criteria. Every result must correspond
 * to one supplied criterion.
 */
export interface AlignmentCriterion {
  readonly id:
    string;

  readonly description:
    string;

  readonly dimension?:
    string;

  /**
   * Subjects to which the criterion applies.
   *
   * An empty collection means all supplied subjects.
   */
  readonly subjectIds:
    readonly string[];

  readonly required:
    boolean;
}


/**
 * Evaluation returned by the alignment evaluator.
 */
export interface AlignmentCriterionResult {
  readonly criterionId:
    string;

  readonly status:
    AlignmentCriterionStatus;

  readonly subjectIds:
    readonly string[];

  readonly evidenceIds:
    readonly string[];

  readonly conflictIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly rationale?:
    string;
}


/**
 * Input provided to the alignment evaluator.
 */
export interface AlignmentEvaluationInput {
  readonly subjects:
    readonly AlignmentSubject[];

  readonly frame:
    AlignmentFrame;

  readonly criteria:
    readonly AlignmentCriterion[];

  readonly evidenceIds:
    readonly string[];

  readonly request:
    AlignRequest;
}


/**
 * Alignment evaluator.
 *
 * The evaluator supplies criterion results only. The operator validates
 * them and derives the aggregate alignment status.
 *
 * The evaluator must not:
 *
 *   - mutate request structures;
 *   - introduce undeclared criteria;
 *   - consume undeclared evidence;
 *   - persist records;
 *   - grant authority;
 *   - invoke provider capabilities implicitly.
 */
export interface AlignmentEvaluator {
  evaluate(
    input:
      AlignmentEvaluationInput,
  ):
    | readonly AlignmentCriterionResult[]
    | Promise<
        readonly AlignmentCriterionResult[]
      >;
}


/**
 * Alignment lineage.
 */
export interface AlignmentLineage {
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
 * Canonical immutable alignment output.
 *
 * AlignmentRecord is currently an operator-owned structural artifact.
 * The canonical vocabulary reserves the `alignment` discriminator, but
 * the records directory does not yet provide a dedicated alignment
 * module.
 */
export interface AlignmentRecord {
  readonly id:
    string;

  readonly type:
    "alignment";

  readonly status:
    AlignmentStatus;

  readonly epistemicStatus:
    Extract<
      SaiEpistemicState,
      | "declared"
      | "inferred"
      | "generated"
      | "unknown"
    >;

  readonly frame:
    AlignmentFrame;

  readonly subjects:
    readonly AlignmentSubject[];

  readonly criteria:
    readonly AlignmentCriterion[];

  readonly results:
    readonly AlignmentCriterionResult[];

  readonly evidenceIds:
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
    AlignmentLineage;
}


/**
 * ALIGN request input.
 */
export interface AlignInput {
  readonly subjects:
    readonly AlignmentSubject[];

  readonly frame:
    AlignmentFrame;

  readonly criteria:
    readonly AlignmentCriterion[];

  readonly evidenceIds?:
    readonly string[];

  readonly epistemicStatus:
    AlignmentRecord[
      "epistemicStatus"
    ];

  readonly branchId?:
    string;

  readonly labels?:
    readonly string[];

  readonly alignmentId?:
    string;

  readonly lineageRecordId?:
    string;
}


/**
 * Successful ALIGN output.
 */
export interface AlignOutput {
  readonly alignment:
    AlignmentRecord;

  readonly persisted:
    false;
}


/**
 * Specialized ALIGN request.
 */
export type AlignRequest =
  SaiOperatorRequest<AlignInput>
  & {
    readonly operator:
      typeof ALIGN_OPERATOR;
  };


/**
 * Specialized ALIGN result.
 */
export type AlignResult =
  SaiOperatorResult<AlignOutput>;


/**
 * Canonical ALIGN operator interface.
 */
export type AlignOperator =
  SaiOperator<
    typeof ALIGN_OPERATOR,
    AlignInput,
    AlignOutput
  >;


/**
 * ALIGN construction options.
 *
 * The evaluator is required because the kernel must not silently invent
 * domain-specific alignment semantics.
 */
export interface CreateAlignOperatorOptions {
  readonly evaluator:
    AlignmentEvaluator;
}


/**
 * Create the canonical ALIGN operator.
 */
export function createAlignOperator(
  options:
    CreateAlignOperatorOptions,
): AlignOperator {
  validateOptions(
    options,
  );

  return createSaiOperator({
    name:
      ALIGN_OPERATOR,

    async execute(
      request:
        AlignRequest,

      runtime:
        SaiOperatorRuntime,
    ): Promise<AlignResult> {
      validateAlignRequest(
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
          throw alignError(
            "ALIGN_INPUT_NOT_AVAILABLE",
            `ALIGN input "${identifier}" is outside the admitted evidence boundary.`,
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
                request.input.frame,

              criteria:
                request.input.criteria,

              evidenceIds:
                Object.freeze([
                  ...evidenceIds,
                ]),

              request,
            }),
          );

      const results =
        validateAndFreezeResults(
          rawResults,
          request,
          subjects,
          evidenceIds,
        );

      const status =
        deriveAlignmentStatus(
          request.input.criteria,
          results,
        );

      const alignmentId =
        request.input.alignmentId
        ?? runtime.createId(
          "alignment",
        );

      const lineageRecordId =
        request.input.lineageRecordId
        ?? runtime.createId(
          "lineage",
        );

      validateRequiredString(
        alignmentId,
        "input.alignmentId",
        request,
      );

      validateRequiredString(
        lineageRecordId,
        "input.lineageRecordId",
        request,
      );

      if (
        alignmentId
        === lineageRecordId
      ) {
        throw alignError(
          "ALIGNMENT_LINEAGE_ID_COLLISION",
          "Alignment and lineage records must have distinct identifiers.",
          request,
          "input.lineageRecordId",
          [
            alignmentId,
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
        throw alignError(
          "ALIGN_COMPLETED_BEFORE_REQUEST",
          "ALIGN completion cannot precede its request.",
          request,
          "runtime.now()",
        );
      }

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

      const alignment:
        AlignmentRecord =
        deepFreeze({
          id:
            alignmentId,

          type:
            "alignment" as const,

          status,

          epistemicStatus:
            request.input
              .epistemicStatus,

          frame: {
            id:
              request.input.frame.id,

            objectiveId:
              request.input.frame
                .objectiveId,

            regimeId:
              request.input.frame
                .regimeId,

            dimensions:
              frozenStrings(
                request.input.frame
                  .dimensions,
              ),
          },

          subjects:
            Object.freeze(
              subjects.map(
                subject =>
                  Object.freeze({
                    ...subject,
                  }),
              ),
            ),

          criteria:
            Object.freeze(
              request.input.criteria
                .map(
                  criterion =>
                    Object.freeze({
                      id:
                        criterion.id,

                      description:
                        criterion.description,

                      ...(criterion.dimension
                        !== undefined
                        ? {
                            dimension:
                              criterion.dimension,
                          }
                        : {}),

                      subjectIds:
                        frozenStrings(
                          criterion.subjectIds,
                        ),

                      required:
                        criterion.required,
                    }),
                ),
            ),

          results,

          evidenceIds:
            frozenStrings(
              evidenceIds,
            ),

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

              ...(request.input.branchId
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
            alignment.id,

          type:
            alignment.type,

          epistemicStatus:
            alignment
              .epistemicStatus,

          content:
            alignment,

          parentIds:
            alignment.lineage
              .parentIds,

          evidenceIds:
            outputEvidenceIds,
        });

      return completeOperatorResult(
        request,
        runtime,
        {
          outcome:
            status,

          output:
            Object.freeze({
              alignment,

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
 * Derive the aggregate alignment status.
 *
 * Rules:
 *
 *   - any required violated criterion => misaligned;
 *   - any required unknown criterion => inconclusive;
 *   - all required criteria satisfied or not applicable => aligned;
 *   - with no required criteria, any violation => misaligned;
 *   - with no required criteria, any unknown => inconclusive;
 *   - otherwise => aligned.
 */
export function deriveAlignmentStatus(
  criteria:
    readonly AlignmentCriterion[],

  results:
    readonly AlignmentCriterionResult[],
): AlignmentStatus {
  const resultByCriterion =
    new Map(
      results.map(
        result => [
          result.criterionId,
          result,
        ] as const,
      ),
    );

  const required =
    criteria.filter(
      criterion =>
        criterion.required,
    );

  const effectiveCriteria =
    required.length > 0
      ? required
      : criteria;

  if (
    effectiveCriteria.some(
      criterion =>
        resultByCriterion
          .get(
            criterion.id,
          )
          ?.status
        === "violated",
    )
  ) {
    return "misaligned";
  }

  if (
    effectiveCriteria.some(
      criterion =>
        resultByCriterion
          .get(
            criterion.id,
          )
          ?.status
        === "unknown",
    )
  ) {
    return "inconclusive";
  }

  return "aligned";
}


/**
 * Validate operator construction.
 */
function validateOptions(
  options:
    CreateAlignOperatorOptions,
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
    throw new AlignOperatorError({
      code:
        "INVALID_ALIGN_EVALUATOR",

      message:
        "ALIGN requires an evaluator with evaluate().",
    });
  }
}


/**
 * Validate the ALIGN request.
 */
function validateAlignRequest(
  request:
    AlignRequest,
): void {
  if (
    !isOrdinaryRecord(
      request.input,
    )
  ) {
    throw alignError(
      "INVALID_ALIGN_INPUT",
      "ALIGN input must be an ordinary object.",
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
    request,
  );

  validateCriteria(
    request.input.criteria,
    request.input.subjects,
    request,
  );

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
    "ALIGN evidence cannot be explicitly excluded.",
    request,
    "input.evidenceIds",
  );

  if (
    !isAlignmentEpistemicStatus(
      request.input
        .epistemicStatus,
    )
  ) {
    throw alignError(
      "INVALID_ALIGN_EPISTEMIC_STATUS",
      "ALIGN has an unsupported epistemic status.",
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
    throw alignError(
      "GENERATED_ALIGN_STATUS_MISMATCH",
      "A generated context must retain generated alignment posture.",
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
    throw alignError(
      "MODEL_ALIGNMENT_NOT_GENERATED",
      "Model-produced alignment must retain generated epistemic status.",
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
    throw alignError(
      "ALIGN_OBJECTIVE_MISMATCH",
      "Alignment frame objective does not match the kernel context objective.",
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
    throw alignError(
      "ALIGN_REGIME_MISMATCH",
      "Alignment frame regime does not match the effective kernel regime.",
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
    request.input.alignmentId
    !== undefined
  ) {
    validateRequiredString(
      request.input.alignmentId,
      "input.alignmentId",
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
}


/**
 * Validate subjects.
 */
function validateSubjects(
  value:
    unknown,

  request:
    AlignRequest,
): asserts value is
  readonly AlignmentSubject[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length < 2
  ) {
    throw alignError(
      "INSUFFICIENT_ALIGN_SUBJECTS",
      "ALIGN requires at least two structural subjects.",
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
      throw alignError(
        "INVALID_ALIGN_SUBJECT",
        "Alignment subject must be an ordinary object.",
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
      throw alignError(
        "INVALID_ALIGN_SUBJECT_TYPE",
        "Alignment subject has an unsupported record type.",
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
    AlignmentSubject,

  request:
    AlignRequest,
): AlignmentSubject {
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
    throw alignError(
      "ALIGN_SUBJECT_TYPE_MISMATCH",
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

    ...(subject.type !== undefined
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

    ...(subject.role !== undefined
      ? {
          role:
            subject.role,
        }
      : {}),
  });
}


/**
 * Validate the alignment frame.
 */
function validateFrame(
  value:
    unknown,

  request:
    AlignRequest,
): asserts value is AlignmentFrame {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw alignError(
      "INVALID_ALIGNMENT_FRAME",
      "Alignment frame must be an ordinary object.",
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

  validateStringCollection(
    value.dimensions,
    "input.frame.dimensions",
    request,
  );

  if (
    (
      value.dimensions as
        readonly string[]
    ).length === 0
  ) {
    throw alignError(
      "EMPTY_ALIGNMENT_DIMENSIONS",
      "Alignment frame requires at least one dimension.",
      request,
      "input.frame.dimensions",
    );
  }
}


/**
 * Validate declared criteria.
 */
function validateCriteria(
  value:
    unknown,

  subjects:
    readonly AlignmentSubject[],

  request:
    AlignRequest,
): asserts value is
  readonly AlignmentCriterion[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw alignError(
      "EMPTY_ALIGNMENT_CRITERIA",
      "ALIGN requires at least one explicit criterion.",
      request,
      "input.criteria",
    );
  }

  const subjectIds =
    new Set(
      subjects.map(
        subject =>
          subject.id,
      ),
    );

  const criterionIds:
    string[] = [];

  for (
    const criterion
    of value
  ) {
    if (
      !isOrdinaryRecord(
        criterion,
      )
    ) {
      throw alignError(
        "INVALID_ALIGNMENT_CRITERION",
        "Alignment criterion must be an ordinary object.",
        request,
        "input.criteria",
      );
    }

    validateRequiredString(
      criterion.id,
      "input.criteria.id",
      request,
    );

    validateRequiredString(
      criterion.description,
      "input.criteria.description",
      request,
    );

    if (
      criterion.dimension
      !== undefined
    ) {
      validateStructuralName(
        criterion.dimension,
        "input.criteria.dimension",
        request,
      );
    }

    validateStringCollection(
      criterion.subjectIds,
      "input.criteria.subjectIds",
      request,
    );

    if (
      typeof criterion.required
      !== "boolean"
    ) {
      throw alignError(
        "INVALID_ALIGNMENT_CRITERION",
        "Alignment criterion required flag must be boolean.",
        request,
        "input.criteria.required",
      );
    }

    for (
      const subjectId
      of criterion.subjectIds
      as readonly string[]
    ) {
      if (
        !subjectIds.has(
          subjectId,
        )
      ) {
        throw alignError(
          "UNKNOWN_CRITERION_SUBJECT",
          `Criterion "${criterion.id}" references unknown subject "${subjectId}".`,
          request,
          "input.criteria.subjectIds",
          [
            subjectId,
          ],
        );
      }
    }

    criterionIds.push(
      criterion.id as string,
    );
  }

  assertUniqueStrings(
    criterionIds,
    "input.criteria",
    request,
  );
}


/**
 * Validate evaluator results and return immutable copies.
 */
function validateAndFreezeResults(
  value:
    readonly AlignmentCriterionResult[],

  request:
    AlignRequest,

  subjects:
    readonly AlignmentSubject[],

  admittedEvidenceIds:
    readonly string[],
): readonly AlignmentCriterionResult[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw alignError(
      "INVALID_ALIGNMENT_RESULTS",
      "Alignment evaluator must return an array.",
      request,
      "results",
    );
  }

  const criteria =
    new Map(
      request.input.criteria.map(
        criterion => [
          criterion.id,
          criterion,
        ] as const,
      ),
    );

  const subjectsById =
    new Set(
      subjects.map(
        subject =>
          subject.id,
      ),
    );

  const admittedEvidence =
    new Set(
      admittedEvidenceIds,
    );

  const resultIds:
    string[] = [];

  const results =
    value.map(
      criterionResult => {
        if (
          !isOrdinaryRecord(
            criterionResult,
          )
        ) {
          throw alignError(
            "INVALID_ALIGNMENT_RESULT",
            "Alignment criterion result must be an ordinary object.",
            request,
            "results",
          );
        }

        validateRequiredString(
          criterionResult.criterionId,
          "results.criterionId",
          request,
        );

        if (
          !criteria.has(
            criterionResult.criterionId,
          )
        ) {
          throw alignError(
            "UNDECLARED_ALIGNMENT_RESULT",
            `Evaluator returned undeclared criterion "${criterionResult.criterionId}".`,
            request,
            "results.criterionId",
            [
              criterionResult
                .criterionId,
            ],
          );
        }

        if (
          !isAlignmentCriterionStatus(
            criterionResult.status,
          )
        ) {
          throw alignError(
            "INVALID_ALIGNMENT_RESULT_STATUS",
            "Alignment criterion result has an unsupported status.",
            request,
            "results.status",
          );
        }

        validateStringCollection(
          criterionResult.subjectIds,
          "results.subjectIds",
          request,
        );

        validateStringCollection(
          criterionResult.evidenceIds,
          "results.evidenceIds",
          request,
        );

        validateStringCollection(
          criterionResult.conflictIds,
          "results.conflictIds",
          request,
        );

        validateStringCollection(
          criterionResult.unknowns,
          "results.unknowns",
          request,
        );

        for (
          const subjectId
          of criterionResult.subjectIds
        ) {
          if (
            !subjectsById.has(
              subjectId,
            )
          ) {
            throw alignError(
              "UNKNOWN_RESULT_SUBJECT",
              `Alignment result references unknown subject "${subjectId}".`,
              request,
              "results.subjectIds",
              [
                subjectId,
              ],
            );
          }
        }

        for (
          const evidenceId
          of criterionResult.evidenceIds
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
            throw alignError(
              "UNDECLARED_RESULT_EVIDENCE",
              `Alignment result references undeclared evidence "${evidenceId}".`,
              request,
              "results.evidenceIds",
              [
                evidenceId,
              ],
            );
          }
        }

        if (
          criterionResult.rationale
          !== undefined
        ) {
          validateRequiredString(
            criterionResult.rationale,
            "results.rationale",
            request,
          );
        }

        if (
          criterionResult.status
          === "violated"
          && criterionResult
            .conflictIds
            .length === 0
        ) {
          throw alignError(
            "VIOLATION_WITHOUT_CONFLICT",
            "A violated criterion must identify at least one conflict.",
            request,
            "results.conflictIds",
            [
              criterionResult
                .criterionId,
            ],
          );
        }

        if (
          criterionResult.status
          === "unknown"
          && criterionResult
            .unknowns
            .length === 0
        ) {
          throw alignError(
            "UNKNOWN_WITHOUT_UNKNOWN",
            "An unknown criterion result must retain at least one unknown.",
            request,
            "results.unknowns",
            [
              criterionResult
                .criterionId,
            ],
          );
        }

        resultIds.push(
          criterionResult
            .criterionId,
        );

        return Object.freeze({
          criterionId:
            criterionResult
              .criterionId,

          status:
            criterionResult.status,

          subjectIds:
            frozenStrings(
              criterionResult
                .subjectIds,
            ),

          evidenceIds:
            frozenStrings(
              criterionResult
                .evidenceIds,
            ),

          conflictIds:
            frozenStrings(
              criterionResult
                .conflictIds,
            ),

          unknowns:
            frozenStrings(
              criterionResult
                .unknowns,
            ),

          ...(criterionResult
            .rationale
            !== undefined
            ? {
                rationale:
                  criterionResult
                    .rationale,
              }
            : {}),
        });
      },
    );

  assertUniqueStrings(
    resultIds,
    "results",
    request,
  );

  const criterionIds =
    request.input.criteria
      .map(
        criterion =>
          criterion.id,
      );

  assertSameIdentifierSet(
    criterionIds,
    resultIds,
    "Alignment evaluator must return exactly one result for every declared criterion.",
    request,
    "results",
  );

  return Object.freeze(
    results,
  );
}


/**
 * Runtime guards.
 */
export function isAlignmentStatus(
  value:
    unknown,
): value is AlignmentStatus {
  return includesString(
    ALIGNMENT_STATUSES,
    value,
  );
}


export function isAlignmentCriterionStatus(
  value:
    unknown,
): value is AlignmentCriterionStatus {
  return includesString(
    ALIGNMENT_CRITERION_STATUSES,
    value,
  );
}


export function isAlignmentEpistemicStatus(
  value:
    unknown,
): value is AlignmentRecord[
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
 * ALIGN error vocabulary.
 */
export type AlignOperatorErrorCode =
  | "INVALID_ALIGN_EVALUATOR"
  | "INVALID_ALIGN_INPUT"
  | "INSUFFICIENT_ALIGN_SUBJECTS"
  | "INVALID_ALIGN_SUBJECT"
  | "INVALID_ALIGN_SUBJECT_TYPE"
  | "ALIGN_SUBJECT_TYPE_MISMATCH"
  | "INVALID_ALIGNMENT_FRAME"
  | "EMPTY_ALIGNMENT_DIMENSIONS"
  | "EMPTY_ALIGNMENT_CRITERIA"
  | "INVALID_ALIGNMENT_CRITERION"
  | "UNKNOWN_CRITERION_SUBJECT"
  | "INVALID_ALIGN_EPISTEMIC_STATUS"
  | "GENERATED_ALIGN_STATUS_MISMATCH"
  | "MODEL_ALIGNMENT_NOT_GENERATED"
  | "ALIGN_OBJECTIVE_MISMATCH"
  | "ALIGN_REGIME_MISMATCH"
  | "ALIGN_INPUT_NOT_AVAILABLE"
  | "INVALID_ALIGNMENT_RESULTS"
  | "INVALID_ALIGNMENT_RESULT"
  | "UNDECLARED_ALIGNMENT_RESULT"
  | "INVALID_ALIGNMENT_RESULT_STATUS"
  | "UNKNOWN_RESULT_SUBJECT"
  | "UNDECLARED_RESULT_EVIDENCE"
  | "VIOLATION_WITHOUT_CONFLICT"
  | "UNKNOWN_WITHOUT_UNKNOWN"
  | "ALIGNMENT_RESULT_SET_MISMATCH"
  | "ALIGNMENT_LINEAGE_ID_COLLISION"
  | "ALIGN_COMPLETED_BEFORE_REQUEST"
  | "INVALID_ALIGN_TIMESTAMP"
  | "INVALID_ALIGN_VALUE"
  | "DUPLICATE_ALIGN_VALUE"
  | "OVERLAPPING_ALIGN_VALUES";


export interface AlignOperatorErrorOptions {
  readonly code:
    AlignOperatorErrorCode;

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
 * Canonical ALIGN-specific failure.
 */
export class AlignOperatorError
  extends Error {

  readonly code:
    AlignOperatorErrorCode;

  readonly operator =
    ALIGN_OPERATOR;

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
      AlignOperatorErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "AlignOperatorError";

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
 * Construct a request-attributed ALIGN error.
 */
function alignError(
  code:
    AlignOperatorErrorCode,

  message:
    string,

  request:
    AlignRequest,

  path?:
    string,

  identifiers?:
    readonly string[],
): AlignOperatorError {
  return new AlignOperatorError({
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
    AlignRequest,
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
    throw alignError(
      "INVALID_ALIGN_VALUE",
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
    AlignRequest,
): asserts value is readonly string[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw alignError(
      "INVALID_ALIGN_VALUE",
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
    AlignRequest,
): asserts value is string {
  if (
    typeof value !== "string"
    || value.trim().length === 0
  ) {
    throw alignError(
      "INVALID_ALIGN_VALUE",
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
    AlignRequest,
): asserts value is string {
  if (
    typeof value !== "string"
    || Number.isNaN(
      Date.parse(
        value,
      ),
    )
  ) {
    throw alignError(
      "INVALID_ALIGN_TIMESTAMP",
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
    AlignRequest,
): void {
  const duplicates =
    duplicateValues(
      values,
    );

  if (
    duplicates.length > 0
  ) {
    throw alignError(
      "DUPLICATE_ALIGN_VALUE",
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
    AlignRequest,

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
    throw alignError(
      "OVERLAPPING_ALIGN_VALUES",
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
    AlignRequest,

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
    throw alignError(
      "ALIGNMENT_RESULT_SET_MISMATCH",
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
 * Return one immutable, de-duplicated identifier collection while
 * preserving first appearance order.
 *
 * De-duplication is intentional where one record may act as subject,
 * evidence, and criterion support.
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
 * Freeze ordinary ALIGN-owned values.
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
