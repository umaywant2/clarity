/**
 * NIMMS / SAI
 * STABILIZE operator.
 *
 * STABILIZE admits one bounded candidate as a canonical working state
 * under an explicit objective, effective regime, acceptance basis, and
 * set of acceptance criteria.
 *
 * It performs:
 *
 *   candidate
 *       +
 *   typed structural members
 *       +
 *   complete effective regime
 *       +
 *   explicit acceptance criteria
 *       +
 *   retained conflicts, unknowns, and alternatives
 *       +
 *   lineage attribution
 *       ↓
 *   StateRecord
 *
 * STABILIZE may produce:
 *
 *   - a stable working state;
 *   - a conditionally stable working state;
 *   - a structurally rejected result when acceptance fails.
 *
 * It does NOT:
 *
 *   - prove the candidate universally true;
 *   - execute the candidate;
 *   - erase unresolved structure;
 *   - erase preserved branches;
 *   - invent acceptance criteria;
 *   - change the effective objective;
 *   - change the effective regime;
 *   - grant authority;
 *   - classify OpenRisk;
 *   - persist the resulting state.
 *
 * Core invariants:
 *
 *   stabilized          != universally true
 *   accepted            != executable
 *   stable              != permanent
 *   conditionally-stable != failed
 *   waived              != satisfied
 *   rejected            != erased
 *   parent              != cause
 *   branch preserved    != branch selected
 *   output created      != output persisted
 */

import type {
  StateAcceptanceBasis,
  StateAcceptanceCriterion,
  StateEpistemicStatus,
  StateMembers,
  StateRecord,
  StateRegime,
  StateStatus,
  StateUnresolved,
} from "../records/state";

import {
  createStateRecord,
  isStateAcceptanceBasis,
  isStateAcceptanceStatus,
  isStateEpistemicStatus,
} from "../records/state";

import type {
  SaiRecordType,
} from "../vocabulary";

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
  rejectOperatorResult,
} from "./operator";


/**
 * Canonical operator identity.
 */
export const STABILIZE_OPERATOR =
  "STABILIZE" as const;


/**
 * Candidate presented to STABILIZE.
 *
 * The candidate is a structural record reference. Candidate content is
 * supplied through the request's declared record boundary rather than
 * being duplicated here.
 */
export interface StabilizationCandidate {
  readonly id:
    string;

  readonly type?:
    SaiRecordType;

  readonly branchId?:
    string;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Structural member proposed for the stabilized state.
 *
 * The state record stores typed member collections. This input structure
 * lets STABILIZE validate and classify each member before constructing
 * those collections.
 */
export interface StabilizationMember {
  readonly id:
    string;

  readonly type:
    SaiRecordType;
}


/**
 * Acceptance criterion declared by the caller.
 *
 * The evaluator may mark a criterion satisfied, waived, or unsatisfied.
 * Only satisfied and waived criteria are admitted to a StateRecord.
 */
export interface StabilizationCriterion {
  readonly id:
    string;

  readonly description:
    string;

  readonly required:
    boolean;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Evaluator-level criterion status.
 *
 * `unsatisfied` exists at the operator boundary but not in the canonical
 * StateRecord. A required unsatisfied criterion rejects stabilization.
 */
export const STABILIZATION_CRITERION_STATUSES =
  Object.freeze([
    "satisfied",
    "waived",
    "unsatisfied",
    "unknown",
  ] as const);


export type StabilizationCriterionStatus =
  typeof STABILIZATION_CRITERION_STATUSES[number];


/**
 * One evaluator result.
 */
export interface StabilizationCriterionResult {
  readonly criterionId:
    string;

  readonly status:
    StabilizationCriterionStatus;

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
 * Result returned by the stabilization evaluator.
 *
 * The evaluator does not create StateRecord directly. It supplies the
 * bounded assessment from which the operator derives acceptance,
 * lifecycle, unresolved structure, and rejection.
 */
export interface StabilizationEvaluation {
  readonly criteria:
    readonly StabilizationCriterionResult[];

  readonly conflicts:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly alternativeIds:
    readonly string[];

  readonly accepted:
    boolean;

  readonly rationale?:
    string;
}


/**
 * Input provided to the domain-specific stabilization evaluator.
 */
export interface StabilizationEvaluationInput {
  readonly candidate:
    StabilizationCandidate;

  readonly members:
    readonly StabilizationMember[];

  readonly acceptanceBasis:
    StateAcceptanceBasis;

  readonly criteria:
    readonly StabilizationCriterion[];

  readonly preservedBranchIds:
    readonly string[];

  readonly request:
    StabilizeRequest;
}


/**
 * Domain-specific stabilization evaluator.
 *
 * The evaluator must not:
 *
 *   - mutate request structures;
 *   - add undeclared criteria;
 *   - consume undeclared evidence;
 *   - change objective or regime;
 *   - create or persist StateRecord;
 *   - grant authority;
 *   - invoke provider capabilities implicitly.
 */
export interface StabilizationEvaluator {
  evaluate(
    input:
      StabilizationEvaluationInput,
  ):
    | StabilizationEvaluation
    | Promise<StabilizationEvaluation>;
}


/**
 * STABILIZE request input.
 */
export interface StabilizeInput {
  readonly candidate:
    StabilizationCandidate;

  readonly members:
    readonly StabilizationMember[];

  readonly acceptanceBasis:
    StateAcceptanceBasis;

  readonly criteria:
    readonly StabilizationCriterion[];

  readonly epistemicStatus:
    StateEpistemicStatus;

  /**
   * Required when acceptanceBasis is "review".
   */
  readonly reviewId?:
    string;

  /**
   * Immediate parent state when this state replaces an earlier working
   * state.
   */
  readonly parentStateId?:
    string;

  /**
   * Active branch occupied by the new state.
   */
  readonly branchId?:
    string;

  /**
   * Alternative branches intentionally retained.
   */
  readonly preservedBranchIds?:
    readonly string[];

  readonly effectiveAt:
    string;

  readonly expiresAt?:
    string;

  readonly labels?:
    readonly string[];

  readonly stateId?:
    string;

  readonly lineageRecordId?:
    string;
}


/**
 * Successful stabilization output.
 */
export interface StabilizedOutput {
  readonly state:
    StateRecord;

  readonly persisted:
    false;
}


/**
 * Structurally rejected stabilization output.
 *
 * No StateRecord is fabricated when required acceptance fails.
 */
export interface RejectedStabilizationOutput {
  readonly accepted:
    false;

  readonly candidateId:
    string;

  readonly reason:
    string;

  readonly criterionResults:
    readonly StabilizationCriterionResult[];

  readonly persisted:
    false;
}


/**
 * Specialized request and result.
 */
export type StabilizeRequest =
  SaiOperatorRequest<StabilizeInput>
  & {
    readonly operator:
      typeof STABILIZE_OPERATOR;
  };


export type StabilizeOutput =
  | StabilizedOutput
  | RejectedStabilizationOutput;


export type StabilizeResult =
  SaiOperatorResult<StabilizeOutput>;


/**
 * Canonical STABILIZE operator.
 */
export type StabilizeOperator =
  SaiOperator<
    typeof STABILIZE_OPERATOR,
    StabilizeInput,
    StabilizeOutput
  >;


/**
 * Operator construction options.
 *
 * An evaluator is required because the kernel cannot invent
 * domain-specific acceptance semantics.
 */
export interface CreateStabilizeOperatorOptions {
  readonly evaluator:
    StabilizationEvaluator;
}


/**
 * Create the canonical STABILIZE operator.
 */
export function createStabilizeOperator(
  options:
    CreateStabilizeOperatorOptions,
): StabilizeOperator {
  validateOptions(
    options,
  );

  return createSaiOperator({
    name:
      STABILIZE_OPERATOR,

    async execute(
      request:
        StabilizeRequest,

      runtime:
        SaiOperatorRuntime,
    ): Promise<StabilizeResult> {
      validateStabilizeRequest(
        request,
      );

      const candidate =
        normalizeCandidate(
          request.input.candidate,
          request,
        );

      const members =
        request.input.members.map(
          member =>
            normalizeMember(
              member,
              request,
            ),
        );

      const preservedBranchIds =
        request.input
          .preservedBranchIds
        ?? [];

      const allEvidenceIds =
        uniqueStrings([
          ...candidate.evidenceIds,

          ...request.input.criteria
            .flatMap(
              criterion =>
                criterion.evidenceIds,
            ),
        ]);

      const consumedRecordIds =
        uniqueStrings([
          candidate.id,

          ...members.map(
            member =>
              member.id,
          ),

          ...allEvidenceIds,

          ...(request.input
            .parentStateId
            !== undefined
            ? [
                request.input
                  .parentStateId,
              ]
            : []),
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
          throw stabilizeError(
            "STABILIZE_INPUT_NOT_AVAILABLE",
            `STABILIZE input "${identifier}" is outside the admitted evidence boundary.`,
            request,
            "input",
            [
              identifier,
            ],
          );
        }
      }

      const evaluation =
        await options.evaluator
          .evaluate(
            Object.freeze({
              candidate,

              members:
                Object.freeze([
                  ...members,
                ]),

              acceptanceBasis:
                request.input
                  .acceptanceBasis,

              criteria:
                freezeCriteria(
                  request.input.criteria,
                ),

              preservedBranchIds:
                frozenStrings(
                  preservedBranchIds,
                ),

              request,
            }),
          );

      const normalizedEvaluation =
        validateAndFreezeEvaluation(
          evaluation,
          request,
          allEvidenceIds,
        );

      const rejectedCriteria =
        normalizedEvaluation
          .criteria
          .filter(
            criterion =>
              criterion.status
              === "unsatisfied"
              || criterion.status
              === "unknown",
          );

      const requiredCriterionIds =
        new Set(
          request.input.criteria
            .filter(
              criterion =>
                criterion.required,
            )
            .map(
              criterion =>
                criterion.id,
            ),
        );

      const requiredRejections =
        rejectedCriteria.filter(
          criterion =>
            requiredCriterionIds.has(
              criterion.criterionId,
            ),
        );

      if (
        !normalizedEvaluation.accepted
        || requiredRejections.length > 0
      ) {
        const reason =
          normalizedEvaluation.rationale
          ?? (
            requiredRejections.length > 0
              ? "One or more required stabilization criteria were not accepted."
              : "The stabilization evaluator rejected the candidate."
          );

        return rejectOperatorResult(
          request,
          runtime,
          {
            output:
              Object.freeze({
                accepted:
                  false as const,

                candidateId:
                  candidate.id,

                reason,

                criterionResults:
                  normalizedEvaluation
                    .criteria,

                persisted:
                  false as const,
              }),

            consumedRecordIds,

            unknowns:
              normalizedEvaluation
                .unknowns,

            conflicts:
              normalizedEvaluation
                .conflicts,
          },
        );
      }

      const stateId =
        request.input.stateId
        ?? runtime.createId(
          "state",
        );

      const lineageRecordId =
        request.input
          .lineageRecordId
        ?? runtime.createId(
          "lineage",
        );

      validateRequiredString(
        stateId,
        "input.stateId",
        request,
      );

      validateRequiredString(
        lineageRecordId,
        "input.lineageRecordId",
        request,
      );

      if (
        stateId === lineageRecordId
      ) {
        throw stabilizeError(
          "STATE_LINEAGE_ID_COLLISION",
          "State and lineage records must have distinct identifiers.",
          request,
          "input.lineageRecordId",
          [
            stateId,
          ],
        );
      }

      const stabilizedAt =
        runtime.now();

      validateTimestamp(
        stabilizedAt,
        "runtime.now()",
        request,
      );

      if (
        Date.parse(
          stabilizedAt,
        )
        < Date.parse(
          request.requestedAt,
        )
      ) {
        throw stabilizeError(
          "STABILIZE_COMPLETED_BEFORE_REQUEST",
          "STABILIZE completion cannot precede its request.",
          request,
          "runtime.now()",
        );
      }

      const unresolved:
        StateUnresolved = {
        conflicts:
          normalizedEvaluation
            .conflicts,

        unknowns:
          normalizedEvaluation
            .unknowns,

        alternativeIds:
          normalizedEvaluation
            .alternativeIds,
      };

      const status =
        deriveStabilizedStateStatus(
          normalizedEvaluation,
          request.input.criteria,
        );

      const acceptanceCriteria:
        readonly StateAcceptanceCriterion[] =
        Object.freeze(
          normalizedEvaluation
            .criteria
            .map(
              criterion => {
                if (
                  criterion.status
                  !== "satisfied"
                  && criterion.status
                  !== "waived"
                ) {
                  throw stabilizeError(
                    "UNACCEPTED_CRITERION_IN_STATE",
                    "An accepted state cannot retain an unsatisfied or unknown acceptance result.",
                    request,
                    "evaluation.criteria",
                    [
                      criterion
                        .criterionId,
                    ],
                  );
                }

                return Object.freeze({
                  criterionId:
                    criterion
                      .criterionId,

                  status:
                    criterion.status,

                  evidenceIds:
                    criterion
                      .evidenceIds,
                });
              },
            ),
        );

      const state =
        createStateRecord({
          id:
            stateId,

          status,

          candidateId:
            candidate.id,

          objectiveId:
            request.context
              .objective.id,

          epistemicStatus:
            request.input
              .epistemicStatus,

          regime:
            createEffectiveRegime(
              request,
            ),

          members:
            classifyStateMembers(
              members,
            ),

          acceptance: {
            basis:
              request.input
                .acceptanceBasis,

            criteria:
              acceptanceCriteria,

            ...(request.input.reviewId
              !== undefined
              ? {
                  reviewId:
                    request.input
                      .reviewId,
                }
              : {}),
          },

          unresolved,

          labels:
            mergeUniqueStrings(
              request.context.labels,
              request.input.labels
              ?? [],
            ),

          effectiveAt:
            request.input
              .effectiveAt,

          ...(request.input.expiresAt
            !== undefined
            ? {
                expiresAt:
                  request.input
                    .expiresAt,
              }
            : {}),

          stabilizedAt,

          lineage: {
            recordId:
              lineageRecordId,

            operationId:
              request.id,

            contextId:
              request.context.id,

            parents:
              createStateParents(
                candidate.id,
                request.input
                  .parentStateId,
                request.input
                  .branchId,
              ),

            ...(request.input
              .parentStateId
              !== undefined
              ? {
                  parentStateId:
                    request.input
                      .parentStateId,
                }
              : {}),

            ...(request.input.branchId
              !== undefined
              ? {
                  branchId:
                    request.input
                      .branchId,
                }
              : {}),

            supersedes:
              request.input
                .parentStateId
              !== undefined
                ? [
                    request.input
                      .parentStateId,
                  ]
                : [],

            supersededBy:
              [],

            preservedBranchIds,
          },
        });

      const outputEvidenceIds =
        uniqueStrings([
          ...allEvidenceIds,

          ...normalizedEvaluation
            .criteria
            .flatMap(
              criterion =>
                criterion.evidenceIds,
            ),
        ]);

      const outputRecord =
        createOperatorOutputRecord({
          id:
            state.id,

          type:
            state.type,

          epistemicStatus:
            state
              .epistemicStatus,

          content:
            state,

          parentIds:
            uniqueStrings([
              candidate.id,

              ...members.map(
                member =>
                  member.id,
              ),

              ...(request.input
                .parentStateId
                !== undefined
                ? [
                    request.input
                      .parentStateId,
                  ]
                : []),
            ]),

          evidenceIds:
            outputEvidenceIds,
        });

      return completeOperatorResult(
        request,
        runtime,
        {
          outcome:
            status === "stable"
              ? "stabilized"
              : "conditionally-stabilized",

          output:
            Object.freeze({
              state,

              persisted:
                false as const,
            }),

          outputRecords: [
            outputRecord,
          ],

          consumedRecordIds,

          unknowns:
            state.unresolved
              .unknowns,

          conflicts:
            state.unresolved
              .conflicts,
        },
      );
    },
  });
}


/**
 * Derive state lifecycle from accepted evaluation.
 *
 * Any retained conflict, unknown, alternative, waived required
 * criterion, or unknown optional criterion makes the state conditional.
 */
export function deriveStabilizedStateStatus(
  evaluation:
    StabilizationEvaluation,

  criteria:
    readonly StabilizationCriterion[],
):
  | "stable"
  | "conditionally-stable" {
  if (
    evaluation.conflicts.length > 0
    || evaluation.unknowns.length > 0
    || evaluation.alternativeIds
      .length > 0
  ) {
    return "conditionally-stable";
  }

  const criteriaById =
    new Map(
      criteria.map(
        criterion => [
          criterion.id,
          criterion,
        ] as const,
      ),
    );

  if (
    evaluation.criteria.some(
      result =>
        result.status === "waived"
        && criteriaById
          .get(
            result.criterionId,
          )
          ?.required
        === true,
    )
  ) {
    return "conditionally-stable";
  }

  return "stable";
}


/**
 * Runtime guards.
 */
export function isStabilizationCriterionStatus(
  value:
    unknown,
): value is StabilizationCriterionStatus {
  return (
    typeof value === "string"
    && (
      STABILIZATION_CRITERION_STATUSES as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Validate operator construction.
 */
function validateOptions(
  options:
    CreateStabilizeOperatorOptions,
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
    throw new StabilizeOperatorError({
      code:
        "INVALID_STABILIZATION_EVALUATOR",

      message:
        "STABILIZE requires an evaluator with evaluate().",
    });
  }
}


/**
 * Validate the STABILIZE request.
 */
function validateStabilizeRequest(
  request:
    StabilizeRequest,
): void {
  if (
    !isOrdinaryRecord(
      request.input,
    )
  ) {
    throw stabilizeError(
      "INVALID_STABILIZE_INPUT",
      "STABILIZE input must be an ordinary object.",
      request,
      "input",
    );
  }

  validateCandidate(
    request.input.candidate,
    request,
  );

  validateMembers(
    request.input.members,
    request,
  );

  validateCriteria(
    request.input.criteria,
    request,
  );

  if (
    !isStateAcceptanceBasis(
      request.input
        .acceptanceBasis,
    )
  ) {
    throw stabilizeError(
      "INVALID_STABILIZATION_BASIS",
      "STABILIZE has an unsupported acceptance basis.",
      request,
      "input.acceptanceBasis",
    );
  }

  if (
    !isStateEpistemicStatus(
      request.input
        .epistemicStatus,
    )
  ) {
    throw stabilizeError(
      "INVALID_STABILIZATION_EPISTEMIC_STATUS",
      "STABILIZE has an unsupported epistemic status.",
      request,
      "input.epistemicStatus",
    );
  }

  /*
   * StateRecord intentionally excludes generated status. A generated
   * candidate must be reviewed or otherwise admitted under a declared,
   * inferred, or unknown working-state posture before stabilization.
   */
  if (
    request.context
      .observer.type
    === "model"
    && request.input
      .epistemicStatus
    !== "unknown"
  ) {
    throw stabilizeError(
      "MODEL_STABILIZATION_REQUIRES_UNKNOWN_POSTURE",
      "A model observer may stabilize only an explicitly unknown working-state posture.",
      request,
      "input.epistemicStatus",
    );
  }

  if (
    request.input
      .acceptanceBasis
    === "review"
    && request.input.reviewId
    === undefined
  ) {
    throw stabilizeError(
      "REVIEW_STABILIZATION_WITHOUT_REVIEW",
      "Review-based stabilization requires a review identifier.",
      request,
      "input.reviewId",
    );
  }

  if (
    request.input.reviewId
    !== undefined
  ) {
    validateRequiredString(
      request.input.reviewId,
      "input.reviewId",
      request,
    );
  }

  if (
    request.input.parentStateId
    !== undefined
  ) {
    validateRequiredString(
      request.input
        .parentStateId,
      "input.parentStateId",
      request,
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
    request.input
      .preservedBranchIds
    ?? [],
    "input.preservedBranchIds",
    request,
  );

  if (
    request.input.branchId
    !== undefined
    && (
      request.input
        .preservedBranchIds
      ?? []
    ).includes(
      request.input.branchId,
    )
  ) {
    throw stabilizeError(
      "ACTIVE_BRANCH_PRESERVED_AS_ALTERNATIVE",
      "The active state branch cannot also be preserved as an alternative branch.",
      request,
      "input.preservedBranchIds",
      [
        request.input.branchId,
      ],
    );
  }

  validateTimestamp(
    request.input.effectiveAt,
    "input.effectiveAt",
    request,
  );

  if (
    request.input.expiresAt
    !== undefined
  ) {
    validateTimestamp(
      request.input.expiresAt,
      "input.expiresAt",
      request,
    );

    if (
      Date.parse(
        request.input.expiresAt,
      )
      <= Date.parse(
        request.input.effectiveAt,
      )
    ) {
      throw stabilizeError(
        "INVALID_STABILIZATION_EXPIRATION",
        "State expiration must follow effective time.",
        request,
        "input.expiresAt",
      );
    }
  }

  validateStringCollection(
    request.input.labels
    ?? [],
    "input.labels",
    request,
  );

  if (
    request.input.stateId
    !== undefined
  ) {
    validateRequiredString(
      request.input.stateId,
      "input.stateId",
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
 * Validate the candidate.
 */
function validateCandidate(
  value:
    unknown,

  request:
    StabilizeRequest,
): asserts value is StabilizationCandidate {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw stabilizeError(
      "INVALID_STABILIZATION_CANDIDATE",
      "Stabilization candidate must be an ordinary object.",
      request,
      "input.candidate",
    );
  }

  validateRequiredString(
    value.id,
    "input.candidate.id",
    request,
  );

  if (
    value.type !== undefined
    && !isSaiRecordType(
      value.type,
    )
  ) {
    throw stabilizeError(
      "INVALID_STABILIZATION_CANDIDATE_TYPE",
      "Stabilization candidate has an unsupported record type.",
      request,
      "input.candidate.type",
      [
        value.id as string,
      ],
    );
  }

  if (
    value.branchId
    !== undefined
  ) {
    validateRequiredString(
      value.branchId,
      "input.candidate.branchId",
      request,
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "input.candidate.evidenceIds",
    request,
  );

  assertNoOverlap(
    value.evidenceIds as
      readonly string[],
    request.context
      .evidence
      .excluded,
    "Candidate evidence cannot be explicitly excluded.",
    request,
    "input.candidate.evidenceIds",
  );
}


/**
 * Normalize candidate type from request.inputRecords.
 */
function normalizeCandidate(
  candidate:
    StabilizationCandidate,

  request:
    StabilizeRequest,
): StabilizationCandidate {
  const declared =
    findOperatorInputRecord(
      request,
      candidate.id,
    );

  if (
    candidate.type !== undefined
    && declared !== undefined
    && candidate.type
    !== declared.type
  ) {
    throw stabilizeError(
      "STABILIZATION_CANDIDATE_TYPE_MISMATCH",
      `Candidate "${candidate.id}" conflicts with its declared input-record type.`,
      request,
      "input.candidate.type",
      [
        candidate.id,
      ],
    );
  }

  if (
    request.input.branchId
    !== undefined
    && candidate.branchId
    !== undefined
    && request.input.branchId
    !== candidate.branchId
  ) {
    throw stabilizeError(
      "STABILIZATION_BRANCH_MISMATCH",
      "Candidate branch does not match the requested active state branch.",
      request,
      "input.branchId",
      [
        candidate.id,
      ],
    );
  }

  return Object.freeze({
    id:
      candidate.id,

    ...(candidate.type
      !== undefined
      ? {
          type:
            candidate.type,
        }
      : declared !== undefined
        ? {
            type:
              declared.type,
          }
        : {}),

    ...(candidate.branchId
      !== undefined
      ? {
          branchId:
            candidate.branchId,
        }
      : {}),

    evidenceIds:
      frozenStrings(
        candidate.evidenceIds,
      ),
  });
}


/**
 * Validate structural members.
 */
function validateMembers(
  value:
    unknown,

  request:
    StabilizeRequest,
): asserts value is
  readonly StabilizationMember[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw stabilizeError(
      "EMPTY_STABILIZATION_MEMBERS",
      "STABILIZE requires at least one structural member.",
      request,
      "input.members",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const member
    of value
  ) {
    if (
      !isOrdinaryRecord(
        member,
      )
    ) {
      throw stabilizeError(
        "INVALID_STABILIZATION_MEMBER",
        "Stabilization member must be an ordinary object.",
        request,
        "input.members",
      );
    }

    validateRequiredString(
      member.id,
      "input.members.id",
      request,
    );

    if (
      !isSaiRecordType(
        member.type,
      )
    ) {
      throw stabilizeError(
        "INVALID_STABILIZATION_MEMBER_TYPE",
        "Stabilization member has an unsupported record type.",
        request,
        "input.members.type",
        [
          member.id as string,
        ],
      );
    }

    identifiers.push(
      member.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "input.members",
    request,
  );
}


/**
 * Normalize member type against request.inputRecords.
 */
function normalizeMember(
  member:
    StabilizationMember,

  request:
    StabilizeRequest,
): StabilizationMember {
  const declared =
    findOperatorInputRecord(
      request,
      member.id,
    );

  if (
    declared !== undefined
    && member.type !== declared.type
  ) {
    throw stabilizeError(
      "STABILIZATION_MEMBER_TYPE_MISMATCH",
      `Member "${member.id}" conflicts with its declared input-record type.`,
      request,
      "input.members.type",
      [
        member.id,
      ],
    );
  }

  return Object.freeze({
    id:
      member.id,

    type:
      member.type,
  });
}


/**
 * Validate declared criteria.
 */
function validateCriteria(
  value:
    unknown,

  request:
    StabilizeRequest,
): asserts value is
  readonly StabilizationCriterion[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw stabilizeError(
      "EMPTY_STABILIZATION_CRITERIA",
      "STABILIZE requires at least one explicit acceptance criterion.",
      request,
      "input.criteria",
    );
  }

  const identifiers:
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
      throw stabilizeError(
        "INVALID_STABILIZATION_CRITERION",
        "Stabilization criterion must be an ordinary object.",
        request,
        "input.criteria",
      );
    }

    validateStructuralName(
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
      typeof criterion.required
      !== "boolean"
    ) {
      throw stabilizeError(
        "INVALID_STABILIZATION_CRITERION",
        "Stabilization criterion required flag must be boolean.",
        request,
        "input.criteria.required",
      );
    }

    validateStringCollection(
      criterion.evidenceIds,
      "input.criteria.evidenceIds",
      request,
    );

    assertNoOverlap(
      criterion.evidenceIds as
        readonly string[],
      request.context
        .evidence
        .excluded,
      "Acceptance evidence cannot be explicitly excluded.",
      request,
      "input.criteria.evidenceIds",
    );

    identifiers.push(
      criterion.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "input.criteria",
    request,
  );
}


/**
 * Validate and freeze evaluator output.
 */
function validateAndFreezeEvaluation(
  value:
    StabilizationEvaluation,

  request:
    StabilizeRequest,

  admittedEvidenceIds:
    readonly string[],
): StabilizationEvaluation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw stabilizeError(
      "INVALID_STABILIZATION_EVALUATION",
      "Stabilization evaluator must return an ordinary object.",
      request,
      "evaluation",
    );
  }

  if (
    !Array.isArray(
      value.criteria,
    )
  ) {
    throw stabilizeError(
      "INVALID_STABILIZATION_RESULTS",
      "Stabilization criterion results must be an array.",
      request,
      "evaluation.criteria",
    );
  }

  const declaredCriteria =
    new Set(
      request.input.criteria
        .map(
          criterion =>
            criterion.id,
        ),
    );

  const admittedEvidence =
    new Set(
      admittedEvidenceIds,
    );

  const resultIds:
    string[] = [];

  const criteria =
    value.criteria.map(
      criterion => {
        if (
          !isOrdinaryRecord(
            criterion,
          )
        ) {
          throw stabilizeError(
            "INVALID_STABILIZATION_RESULT",
            "Stabilization criterion result must be an ordinary object.",
            request,
            "evaluation.criteria",
          );
        }

        validateRequiredString(
          criterion.criterionId,
          "evaluation.criteria.criterionId",
          request,
        );

        if (
          !declaredCriteria.has(
            criterion.criterionId,
          )
        ) {
          throw stabilizeError(
            "UNDECLARED_STABILIZATION_CRITERION",
            `Evaluator returned undeclared criterion "${criterion.criterionId}".`,
            request,
            "evaluation.criteria.criterionId",
            [
              criterion
                .criterionId,
            ],
          );
        }

        if (
          !isStabilizationCriterionStatus(
            criterion.status,
          )
        ) {
          throw stabilizeError(
            "INVALID_STABILIZATION_RESULT_STATUS",
            "Stabilization criterion result has an unsupported status.",
            request,
            "evaluation.criteria.status",
          );
        }

        validateStringCollection(
          criterion.evidenceIds,
          "evaluation.criteria.evidenceIds",
          request,
        );

        validateStringCollection(
          criterion.conflictIds,
          "evaluation.criteria.conflictIds",
          request,
        );

        validateStringCollection(
          criterion.unknowns,
          "evaluation.criteria.unknowns",
          request,
        );

        for (
          const evidenceId
          of criterion.evidenceIds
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
            throw stabilizeError(
              "UNDECLARED_STABILIZATION_EVIDENCE",
              `Criterion result references undeclared evidence "${evidenceId}".`,
              request,
              "evaluation.criteria.evidenceIds",
              [
                evidenceId,
              ],
            );
          }
        }

        if (
          criterion.rationale
          !== undefined
        ) {
          validateRequiredString(
            criterion.rationale,
            "evaluation.criteria.rationale",
            request,
          );
        }

        if (
          criterion.status
          === "unsatisfied"
          && criterion
            .conflictIds
            .length === 0
        ) {
          throw stabilizeError(
            "UNSATISFIED_CRITERION_WITHOUT_CONFLICT",
            "An unsatisfied criterion must retain at least one conflict.",
            request,
            "evaluation.criteria.conflictIds",
            [
              criterion
                .criterionId,
            ],
          );
        }

        if (
          criterion.status
          === "unknown"
          && criterion
            .unknowns
            .length === 0
        ) {
          throw stabilizeError(
            "UNKNOWN_CRITERION_WITHOUT_UNKNOWN",
            "An unknown criterion result must retain at least one unknown.",
            request,
            "evaluation.criteria.unknowns",
            [
              criterion
                .criterionId,
            ],
          );
        }

        resultIds.push(
          criterion.criterionId,
        );

        return Object.freeze({
          criterionId:
            criterion.criterionId,

          status:
            criterion.status,

          evidenceIds:
            frozenStrings(
              criterion.evidenceIds,
            ),

          conflictIds:
            frozenStrings(
              criterion.conflictIds,
            ),

          unknowns:
            frozenStrings(
              criterion.unknowns,
            ),

          ...(criterion.rationale
            !== undefined
            ? {
                rationale:
                  criterion.rationale,
              }
            : {}),
        });
      },
    );

  assertUniqueStrings(
    resultIds,
    "evaluation.criteria",
    request,
  );

  assertSameIdentifierSet(
    request.input.criteria
      .map(
        criterion =>
          criterion.id,
      ),
    resultIds,
    "Stabilization evaluator must return exactly one result per declared criterion.",
    request,
    "evaluation.criteria",
  );

  validateStringCollection(
    value.conflicts,
    "evaluation.conflicts",
    request,
  );

  validateStringCollection(
    value.unknowns,
    "evaluation.unknowns",
    request,
  );

  validateStringCollection(
    value.alternativeIds,
    "evaluation.alternativeIds",
    request,
  );

  if (
    typeof value.accepted
    !== "boolean"
  ) {
    throw stabilizeError(
      "INVALID_STABILIZATION_ACCEPTANCE",
      "Stabilization evaluation accepted flag must be boolean.",
      request,
      "evaluation.accepted",
    );
  }

  if (
    value.rationale !== undefined
  ) {
    validateRequiredString(
      value.rationale,
      "evaluation.rationale",
      request,
    );
  }

  return Object.freeze({
    criteria:
      Object.freeze(
        criteria,
      ),

    conflicts:
      uniqueStrings([
        ...value.conflicts,

        ...criteria.flatMap(
          criterion =>
            criterion.conflictIds,
        ),
      ]),

    unknowns:
      uniqueStrings([
        ...value.unknowns,

        ...criteria.flatMap(
          criterion =>
            criterion.unknowns,
        ),
      ]),

    alternativeIds:
      frozenStrings(
        value.alternativeIds,
      ),

    accepted:
      value.accepted,

    ...(value.rationale
      !== undefined
      ? {
          rationale:
            value.rationale,
        }
      : {}),
  });
}


/**
 * Construct the complete regime required by StateRecord.
 *
 * STABILIZE copies the effective kernel regime. It does not derive or
 * alter regime state.
 */
function createEffectiveRegime(
  request:
    StabilizeRequest,
): StateRegime {
  return Object.freeze({
    id:
      request.context
        .regime.id,

    rtt:
      request.context
        .regime.rtt,

    coherence:
      request.context
        .regime.coherence,

    drift:
      request.context
        .regime.drift,

    paradox:
      request.context
        .regime.paradox,

    dimensions:
      Object.freeze({
        ...request.context
          .regime.dimensions,
      }),
  });
}


/**
 * Classify typed members into the canonical StateMembers structure.
 *
 * Reserved record types without dedicated state collections are retained
 * in recordIds.
 */
function classifyStateMembers(
  members:
    readonly StabilizationMember[],
): StateMembers {
  const observationIds:
    string[] = [];

  const relationIds:
    string[] = [];

  const decisionIds:
    string[] = [];

  const recordIds:
    string[] = [];

  for (
    const member
    of members
  ) {
    switch (member.type) {
      case "observation":
        observationIds.push(
          member.id,
        );

        break;

      case "relation":
        relationIds.push(
          member.id,
        );

        break;

      case "decision":
        decisionIds.push(
          member.id,
        );

        break;

      default:
        recordIds.push(
          member.id,
        );
    }
  }

  return Object.freeze({
    observationIds:
      Object.freeze(
        observationIds,
      ),

    relationIds:
      Object.freeze(
        relationIds,
      ),

    decisionIds:
      Object.freeze(
        decisionIds,
      ),

    recordIds:
      Object.freeze(
        recordIds,
      ),
  });
}


/**
 * Construct typed state parents.
 */
function createStateParents(
  candidateId:
    string,

  parentStateId:
    string | undefined,

  branchId:
    string | undefined,
): readonly {
  readonly id:
    string;

  readonly relation:
    | "stabilized-from"
    | "derived-from"
    | "branches-from";
}[] {
  return Object.freeze([
    Object.freeze({
      id:
        candidateId,

      relation:
        "stabilized-from"
        as const,
    }),

    ...(parentStateId
      !== undefined
      ? [
          Object.freeze({
            id:
              parentStateId,

            relation:
              "derived-from"
              as const,
          }),
        ]
      : []),

    ...(branchId !== undefined
      ? [
          Object.freeze({
            id:
              branchId,

            relation:
              "branches-from"
              as const,
          }),
        ]
      : []),
  ]);
}


/**
 * Freeze declared criteria.
 */
function freezeCriteria(
  criteria:
    readonly StabilizationCriterion[],
): readonly StabilizationCriterion[] {
  return Object.freeze(
    criteria.map(
      criterion =>
        Object.freeze({
          id:
            criterion.id,

          description:
            criterion.description,

          required:
            criterion.required,

          evidenceIds:
            frozenStrings(
              criterion.evidenceIds,
            ),
        }),
    ),
  );
}


/**
 * STABILIZE error vocabulary.
 *
 * These errors represent malformed operator input, invalid evaluator
 * output, or violated attribution and evidence boundaries.
 *
 * They do not mean:
 *
 *   - a state is false;
 *   - stabilization was semantically unwise;
 *   - a candidate legitimately failed acceptance;
 *   - uncertainty remains;
 *   - an alternative branch remains open;
 *   - authority was denied;
 *   - OpenRisk gated execution.
 */
export type StabilizeOperatorErrorCode =
  | "INVALID_STABILIZATION_EVALUATOR"
  | "INVALID_STABILIZE_INPUT"
  | "INVALID_STABILIZATION_CANDIDATE"
  | "INVALID_STABILIZATION_CANDIDATE_TYPE"
  | "STABILIZATION_CANDIDATE_TYPE_MISMATCH"
  | "STABILIZATION_BRANCH_MISMATCH"
  | "EMPTY_STABILIZATION_MEMBERS"
  | "INVALID_STABILIZATION_MEMBER"
  | "INVALID_STABILIZATION_MEMBER_TYPE"
  | "STABILIZATION_MEMBER_TYPE_MISMATCH"
  | "EMPTY_STABILIZATION_CRITERIA"
  | "INVALID_STABILIZATION_CRITERION"
  | "INVALID_STABILIZATION_BASIS"
  | "INVALID_STABILIZATION_EPISTEMIC_STATUS"
  | "MODEL_STABILIZATION_REQUIRES_UNKNOWN_POSTURE"
  | "REVIEW_STABILIZATION_WITHOUT_REVIEW"
  | "ACTIVE_BRANCH_PRESERVED_AS_ALTERNATIVE"
  | "INVALID_STABILIZATION_EXPIRATION"
  | "STABILIZE_INPUT_NOT_AVAILABLE"
  | "INVALID_STABILIZATION_EVALUATION"
  | "INVALID_STABILIZATION_RESULTS"
  | "INVALID_STABILIZATION_RESULT"
  | "UNDECLARED_STABILIZATION_CRITERION"
  | "INVALID_STABILIZATION_RESULT_STATUS"
  | "UNDECLARED_STABILIZATION_EVIDENCE"
  | "UNSATISFIED_CRITERION_WITHOUT_CONFLICT"
  | "UNKNOWN_CRITERION_WITHOUT_UNKNOWN"
  | "INVALID_STABILIZATION_ACCEPTANCE"
  | "STABILIZATION_RESULT_SET_MISMATCH"
  | "UNACCEPTED_CRITERION_IN_STATE"
  | "STATE_LINEAGE_ID_COLLISION"
  | "STABILIZE_COMPLETED_BEFORE_REQUEST"
  | "INVALID_STABILIZATION_TIMESTAMP"
  | "INVALID_STABILIZATION_VALUE"
  | "DUPLICATE_STABILIZATION_VALUE"
  | "OVERLAPPING_STABILIZATION_VALUES";


export interface StabilizeOperatorErrorOptions {
  readonly code:
    StabilizeOperatorErrorCode;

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
 * Canonical STABILIZE-specific failure.
 */
export class StabilizeOperatorError
  extends Error {

  readonly code:
    StabilizeOperatorErrorCode;

  readonly operator =
    STABILIZE_OPERATOR;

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
      StabilizeOperatorErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "StabilizeOperatorError";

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
 * Construct a request-attributed STABILIZE error.
 */
function stabilizeError(
  code:
    StabilizeOperatorErrorCode,

  message:
    string,

  request:
    StabilizeRequest,

  path?:
    string,

  identifiers?:
    readonly string[],
): StabilizeOperatorError {
  return new StabilizeOperatorError({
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
    StabilizeRequest,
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
    throw stabilizeError(
      "INVALID_STABILIZATION_VALUE",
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
    StabilizeRequest,
): asserts value is readonly string[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw stabilizeError(
      "INVALID_STABILIZATION_VALUE",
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
    StabilizeRequest,
): asserts value is string {
  if (
    typeof value !== "string"
    || value.trim().length === 0
  ) {
    throw stabilizeError(
      "INVALID_STABILIZATION_VALUE",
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
    StabilizeRequest,
): asserts value is string {
  if (
    typeof value !== "string"
    || Number.isNaN(
      Date.parse(
        value,
      ),
    )
  ) {
    throw stabilizeError(
      "INVALID_STABILIZATION_TIMESTAMP",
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
    StabilizeRequest,
): void {
  const duplicates =
    duplicateValues(
      values,
    );

  if (
    duplicates.length > 0
  ) {
    throw stabilizeError(
      "DUPLICATE_STABILIZATION_VALUE",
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
    StabilizeRequest,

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
    throw stabilizeError(
      "OVERLAPPING_STABILIZATION_VALUES",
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
    StabilizeRequest,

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
    throw stabilizeError(
      "STABILIZATION_RESULT_SET_MISMATCH",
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
 *
 * De-duplication is intentional where the candidate or a member also
 * serves as acceptance evidence.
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
