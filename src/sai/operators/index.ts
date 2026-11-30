/**
 * NIMMS / SAI
 * Canonical operators public boundary.
 *
 * This module is the internal public entry point for the seven
 * canonical SAI structural operators:
 *
 *   OBSERVE
 *   RELATE
 *   ALIGN
 *   DIFFERENTIATE
 *   RESOLVE
 *   STABILIZE
 *   RECALL
 *
 * It exposes:
 *
 *   - the reusable operator contract;
 *   - operator construction helpers;
 *   - operator-specific factories;
 *   - operator-specific request/result types;
 *   - evaluator/provider extension contracts;
 *   - runtime guards and structural helper functions;
 *   - operator-specific bounded error types;
 *   - canonical operator-set composition.
 *
 * It does NOT:
 *
 *   - authenticate callers;
 *   - grant authority;
 *   - classify OpenRisk;
 *   - provide persistence;
 *   - install model providers;
 *   - install tool providers;
 *   - execute transport logic;
 *   - treat operator availability as authorization;
 *   - treat successful execution as truth.
 *
 * Dependency direction:
 *
 *   vocabulary
 *       ↑
 *   kernel
 *       ↑
 *   records / observer
 *       ↑
 *   operators/operator.ts
 *       ↑
 *   individual operators
 *       ↑
 *   operators/index.ts
 *       ↑
 *   application composition
 *
 * Core invariants:
 *
 *   operator exists      != operator authorized
 *   operator installed   != operation permitted
 *   completed            != true
 *   output created       != output persisted
 *   rejected             != runtime failure
 *   inconclusive         != runtime failure
 *   no-result            != runtime failure
 */


/**
 * Reusable operator contract.
 */
export {
  createSaiOperator,
  toKernelOperator,

  assertOperatorResult,

  completeOperatorResult,
  rejectOperatorResult,

  createOperatorOutputRecord,

  canOperatorConsumeRecord,
  findOperatorInputRecord,

  SaiOperatorError,
} from "./operator";

export type {
  SaiOperator,
  SaiOperatorContext,
  SaiOperatorRequest,
  SaiOperatorResult,

  SaiOperatorOutputRecord,
  SaiOperatorRecordReference,
  SaiOperatorRuntime,

  SaiOperatorExecute,
  CreateSaiOperatorInput,

  SaiOperatorErrorCode,
  SaiOperatorErrorOptions,
} from "./operator";


/**
 * OBSERVE
 *
 * Admits attributable material as an immutable observation without
 * promoting that material into truth, inference, or persistence.
 */
export {
  OBSERVE_OPERATOR,

  createObserveOperator,
  rejectObservation,

  ObserveOperatorError,
} from "./observe";

export type {
  ObserveInput,
  ObserveOutput,

  ObserveRequest,
  ObserveResult,
  ObserveOperator,

  ObserveContentValidator,
  CreateObserveOperatorOptions,

  ObserveOperatorErrorCode,
  ObserveOperatorErrorOptions,
} from "./observe";


/**
 * RELATE
 *
 * Creates an explicit attributable relationship without silently
 * converting relation into equivalence or causation.
 */
export {
  RELATE_OPERATOR,

  createRelateOperator,

  RelateOperatorError,
} from "./relate";

export type {
  RelateInput,
  RelateOutput,

  RelateRequest,
  RelateResult,
  RelateOperator,

  RelateSemanticValidator,
  CreateRelateOperatorOptions,

  RelateOperatorErrorCode,
  RelateOperatorErrorOptions,
} from "./relate";


/**
 * ALIGN
 *
 * Evaluates explicit subjects against an explicit frame and explicit
 * criteria.
 */
export {
  ALIGN_OPERATOR,

  ALIGNMENT_STATUSES,
  ALIGNMENT_CRITERION_STATUSES,

  createAlignOperator,
  deriveAlignmentStatus,

  isAlignmentStatus,
  isAlignmentCriterionStatus,
  isAlignmentEpistemicStatus,

  AlignOperatorError,
} from "./align";

export type {
  AlignmentStatus,
  AlignmentCriterionStatus,

  AlignmentSubject,
  AlignmentFrame,
  AlignmentCriterion,
  AlignmentCriterionResult,

  AlignmentEvaluationInput,
  AlignmentEvaluator,

  AlignmentLineage,
  AlignmentRecord,

  AlignInput,
  AlignOutput,
  AlignRequest,
  AlignResult,
  AlignOperator,

  CreateAlignOperatorOptions,

  AlignOperatorErrorCode,
  AlignOperatorErrorOptions,
} from "./align";


/**
 * DIFFERENTIATE
 *
 * Identifies bounded attributable distinctions without converting
 * difference into opposition, preference, or falsehood.
 */
export {
  DIFFERENTIATE_OPERATOR,

  DIFFERENTIATION_STATUSES,
  DIFFERENTIATION_RESULT_STATUSES,

  createDifferentiateOperator,
  createDifferentiationPairs,
  deriveDifferentiationStatus,

  isDifferentiationStatus,
  isDifferentiationResultStatus,
  isDifferentiationEpistemicStatus,

  DifferentiateOperatorError,
} from "./differentiate";

export type {
  DifferentiationStatus,
  DifferentiationResultStatus,

  DifferentiationSubject,
  DifferentiationFrame,
  DifferentiationDimension,
  DifferentiationPair,
  DifferentiationResult,

  DifferentiationEvaluationInput,
  DifferentiationEvaluator,

  DifferentiationLineage,
  DifferentiationRecord,

  DifferentiateInput,
  DifferentiateOutput,
  DifferentiateRequest,
  DifferentiateResult,
  DifferentiateOperator,

  CreateDifferentiateOperatorOptions,

  DifferentiateOperatorErrorCode,
  DifferentiateOperatorErrorOptions,
} from "./differentiate";


/**
 * RESOLVE
 *
 * Converts explicit candidates and explicit criteria into an
 * attributable bounded decision while preserving rejection, deferral,
 * branching, review, uncertainty, and recommendation as distinct
 * structures.
 */
export {
  RESOLVE_OPERATOR,

  createResolveOperator,
  rejectResolution,

  deriveDecisionStatus,
  isResolutionCandidate,

  ResolveOperatorError,
} from "./resolve";

export type {
  ResolutionCandidate,
  ResolutionCriterion,

  ResolutionCandidateResult,

  ResolutionEvaluation,
  ResolutionEvaluationInput,
  ResolutionEvaluator,

  ResolutionReview,

  ResolveInput,

  ResolveOutput,
  RejectedResolveOutput,
  ResolveOutputValue,

  ResolveRequest,
  ResolveResult,
  ResolveOperator,

  CreateResolveOperatorOptions,

  ResolveOperatorErrorCode,
  ResolveOperatorErrorOptions,
} from "./resolve";


/**
 * STABILIZE
 *
 * Converts an accepted bounded candidate into a canonical working state
 * without converting stabilization into truth, execution, permanence,
 * or persistence.
 */
export {
  STABILIZE_OPERATOR,

  STABILIZATION_CRITERION_STATUSES,

  createStabilizeOperator,

  deriveStabilizedStateStatus,
  isStabilizationCriterionStatus,

  StabilizeOperatorError,
} from "./stabilize";

export type {
  StabilizationCandidate,
  StabilizationMember,
  StabilizationCriterion,

  StabilizationCriterionStatus,
  StabilizationCriterionResult,

  StabilizationEvaluation,
  StabilizationEvaluationInput,
  StabilizationEvaluator,

  StabilizeInput,

  StabilizedOutput,
  RejectedStabilizationOutput,
  StabilizeOutput,

  StabilizeRequest,
  StabilizeResult,
  StabilizeOperator,

  CreateStabilizeOperatorOptions,

  StabilizeOperatorErrorCode,
  StabilizeOperatorErrorOptions,
} from "./stabilize";


/**
 * RECALL
 *
 * Retrieves attributable structural history through an explicit
 * read-only provider boundary without converting retrieval into truth,
 * relevance, currentness, or mutation authority.
 */
export {
  RECALL_OPERATOR,

  RECALL_MODES,
  RECALL_DIRECTIONS,
  RECALL_COMPLETENESS_STATES,

  createRecallOperator,

  isRecallMode,
  isRecallDirection,
  isRecallCompleteness,

  RecallOperatorError,
} from "./recall";

export type {
  RecallMode,
  RecallDirection,
  RecallCompleteness,

  RecallTimeRange,
  RecallFilters,
  RecallQuery,

  RecallProviderRequest,
  RecallProviderMatch,
  RecallProviderResult,
  RecallProvider,

  RecalledRecord,

  RecallInput,
  RecallOutput,

  RecallRequest,
  RecallResult,
  RecallOperator,

  CreateRecallOperatorOptions,

  RecallOperatorErrorCode,
  RecallOperatorErrorOptions,
} from "./recall";


/**
 * Local operator imports for composition helpers.
 *
 * These imports intentionally follow the public operator contract rather
 * than depending directly on implementation internals.
 */
import type {
  SaiOperator,
} from "./operator";

import {
  toKernelOperator,
} from "./operator";


import type {
  ObserveOperator,
} from "./observe";

import {
  OBSERVE_OPERATOR,
} from "./observe";


import type {
  RelateOperator,
} from "./relate";

import {
  RELATE_OPERATOR,
} from "./relate";


import type {
  AlignOperator,
} from "./align";

import {
  ALIGN_OPERATOR,
} from "./align";


import type {
  DifferentiateOperator,
} from "./differentiate";

import {
  DIFFERENTIATE_OPERATOR,
} from "./differentiate";


import type {
  ResolveOperator,
} from "./resolve";

import {
  RESOLVE_OPERATOR,
} from "./resolve";


import type {
  StabilizeOperator,
} from "./stabilize";

import {
  STABILIZE_OPERATOR,
} from "./stabilize";


import type {
  RecallOperator,
} from "./recall";

import {
  RECALL_OPERATOR,
} from "./recall";


import type {
  SaiKernelOperator,
} from "../kernel";


/**
 * Canonical operator implementation union.
 *
 * Individual implementations retain their specialized request and result
 * types. The union is primarily useful for registries, inspection, and
 * installation.
 */
export type SaiCanonicalOperator =
  | ObserveOperator
  | RelateOperator
  | AlignOperator
  | DifferentiateOperator
  | ResolveOperator
  | StabilizeOperator
  | RecallOperator;


/**
 * Canonical SAI operator identity implemented by this directory.
 */
export type SaiCanonicalOperatorName =
  SaiCanonicalOperator["name"];


/**
 * Canonical operator order.
 *
 * This mirrors the structural grammar and gives inspection, tests, and
 * deterministic installation one stable ordering.
 */
export const SAI_CANONICAL_OPERATOR_NAMES =
  Object.freeze([
    OBSERVE_OPERATOR,
    RELATE_OPERATOR,
    ALIGN_OPERATOR,
    DIFFERENTIATE_OPERATOR,
    RESOLVE_OPERATOR,
    STABILIZE_OPERATOR,
    RECALL_OPERATOR,
  ] as const satisfies
    readonly SaiCanonicalOperatorName[]);


/**
 * Complete operator set.
 *
 * This structure requires exactly one implementation of every
 * canonical kernel operator.
 */
export interface SaiCanonicalOperatorSet {
  readonly OBSERVE:
    ObserveOperator;

  readonly RELATE:
    RelateOperator;

  readonly ALIGN:
    AlignOperator;

  readonly DIFFERENTIATE:
    DifferentiateOperator;

  readonly RESOLVE:
    ResolveOperator;

  readonly STABILIZE:
    StabilizeOperator;

  readonly RECALL:
    RecallOperator;
}


/**
 * Input used to create a complete canonical operator set.
 *
 * Keeping this separate gives composition roots one explicit contract
 * to satisfy.
 */
export type CreateSaiCanonicalOperatorSetInput =
  SaiCanonicalOperatorSet;


/**
 * Create one immutable complete canonical operator set.
 *
 * This validates operator identity only.
 *
 * It does NOT:
 *
 *   - grant execution authority;
 *   - classify consequence;
 *   - install persistence;
 *   - install model/tool providers;
 *   - execute the operators.
 */
export function createSaiCanonicalOperatorSet(
  input:
    CreateSaiCanonicalOperatorSetInput,
): SaiCanonicalOperatorSet {
  assertOperatorIdentity(
    input.OBSERVE,
    OBSERVE_OPERATOR,
  );

  assertOperatorIdentity(
    input.RELATE,
    RELATE_OPERATOR,
  );

  assertOperatorIdentity(
    input.ALIGN,
    ALIGN_OPERATOR,
  );

  assertOperatorIdentity(
    input.DIFFERENTIATE,
    DIFFERENTIATE_OPERATOR,
  );

  assertOperatorIdentity(
    input.RESOLVE,
    RESOLVE_OPERATOR,
  );

  assertOperatorIdentity(
    input.STABILIZE,
    STABILIZE_OPERATOR,
  );

  assertOperatorIdentity(
    input.RECALL,
    RECALL_OPERATOR,
  );

  return Object.freeze({
    OBSERVE:
      input.OBSERVE,

    RELATE:
      input.RELATE,

    ALIGN:
      input.ALIGN,

    DIFFERENTIATE:
      input.DIFFERENTIATE,

    RESOLVE:
      input.RESOLVE,

    STABILIZE:
      input.STABILIZE,

    RECALL:
      input.RECALL,
  });
}


/**
 * Return the complete canonical operator set as a stable ordered array.
 */
export function listSaiCanonicalOperators(
  operators:
    SaiCanonicalOperatorSet,
): readonly SaiCanonicalOperator[] {
  return Object.freeze([
    operators.OBSERVE,
    operators.RELATE,
    operators.ALIGN,
    operators.DIFFERENTIATE,
    operators.RESOLVE,
    operators.STABILIZE,
    operators.RECALL,
  ]);
}


/**
 * Lookup one canonical operator by name.
 *
 * The generic return type preserves its specialized operator interface.
 */
export function getSaiCanonicalOperator<
  TName extends
    SaiCanonicalOperatorName,
>(
  operators:
    SaiCanonicalOperatorSet,

  name:
    TName,
): Extract<
  SaiCanonicalOperator,
  {
    readonly name:
      TName;
  }
> {
  return operators[
    name
  ] as Extract<
    SaiCanonicalOperator,
    {
      readonly name:
        TName;
    }
  >;
}


/**
 * Adapt a complete specialized operator set to the generic operator array
 * accepted by the kernel.
 *
 * Adapter construction does not execute an operator and does not grant
 * authority.
 */
export function toKernelOperators(
  operators:
    SaiCanonicalOperatorSet,
): readonly SaiKernelOperator[] {
  return Object.freeze(
    listSaiCanonicalOperators(
      operators,
    ).map(
      operator =>
        toKernelOperator(
          operator as SaiOperator,
        ),
    ),
  );
}


/**
 * Return whether a value is one of the seven canonical operator names.
 */
export function isSaiCanonicalOperatorName(
  value:
    unknown,
): value is SaiCanonicalOperatorName {
  return (
    typeof value === "string"
    && (
      SAI_CANONICAL_OPERATOR_NAMES as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Return whether a structural operator object carries a canonical
 * operator identity.
 *
 * This checks identity and execute capability only. It does not prove
 * that execute() obeys its semantic contract.
 */
export function isSaiCanonicalOperator(
  value:
    unknown,
): value is SaiCanonicalOperator {
  if (
    value === null
    || typeof value !== "object"
  ) {
    return false;
  }

  const candidate =
    value as {
      readonly name?:
        unknown;

      readonly execute?:
        unknown;
    };

  return (
    isSaiCanonicalOperatorName(
      candidate.name,
    )
    && typeof candidate.execute
      === "function"
  );
}


/**
 * Operators-index error vocabulary.
 *
 * These failures represent malformed operator composition.
 *
 * They do NOT mean:
 *
 *   - authority was denied;
 *   - OpenRisk gated an operation;
 *   - an operator returned a structural rejection;
 *   - reasoning was inconclusive;
 *   - recall found no records.
 */
export type SaiOperatorSetErrorCode =
  | "INVALID_CANONICAL_OPERATOR"
  | "CANONICAL_OPERATOR_NAME_MISMATCH";


export interface SaiOperatorSetErrorOptions {
  readonly code:
    SaiOperatorSetErrorCode;

  readonly message:
    string;

  readonly expectedOperator?:
    SaiCanonicalOperatorName;

  readonly actualOperator?:
    string;
}


/**
 * Canonical operator-set composition failure.
 */
export class SaiOperatorSetError
  extends Error {

  readonly code:
    SaiOperatorSetErrorCode;

  readonly expectedOperator?:
    SaiCanonicalOperatorName;

  readonly actualOperator?:
    string;

  constructor(
    options:
      SaiOperatorSetErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "SaiOperatorSetError";

    this.code =
      options.code;

    if (
      options.expectedOperator
      !== undefined
    ) {
      this.expectedOperator =
        options.expectedOperator;
    }

    if (
      options.actualOperator
      !== undefined
    ) {
      this.actualOperator =
        options.actualOperator;
    }
  }
}


/**
 * Validate an operator's declared identity while composing a complete
 * operator set.
 */
function assertOperatorIdentity<
  TName extends
    SaiCanonicalOperatorName,
>(
  operator:
    SaiOperator,

  expected:
    TName,
): void {
  if (
    operator === null
    || typeof operator
    !== "object"
    || typeof operator.execute
    !== "function"
  ) {
    throw new SaiOperatorSetError({
      code:
        "INVALID_CANONICAL_OPERATOR",

      message:
        `Canonical operator ${expected} must provide execute().`,

      expectedOperator:
        expected,
    });
  }

  if (
    operator.name !== expected
  ) {
    throw new SaiOperatorSetError({
      code:
        "CANONICAL_OPERATOR_NAME_MISMATCH",

      message:
        `Expected canonical operator ${expected}, received ${operator.name}.`,

      expectedOperator:
        expected,

      actualOperator:
        operator.name,
    });
  }
}
