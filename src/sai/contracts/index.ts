/**
 * NIMMS / SAI
 * Canonical contracts public boundary.
 *
 * This module is the internal public entry point for structures crossing
 * SAI boundaries.
 *
 * Contracts describe portable structural inputs, outputs, candidates,
 * and evaluation policy.
 *
 * They do NOT:
 *
 *   - execute operators;
 *   - evaluate candidates by themselves;
 *   - grant authority;
 *   - replace OpenRisk;
 *   - persist records;
 *   - invoke tools or models;
 *   - provide transport;
 *   - provide infrastructure;
 *   - convert structural validity into truth.
 *
 * Exposed concerns:
 *
 *   operator-request
 *       Portable request envelope crossing into operator execution.
 *
 *   operator-result
 *       Portable result envelope crossing out of operator execution.
 *
 *   evaluation-contract
 *       Explicit reusable grammar describing how bounded structural
 *       evaluation should occur.
 *
 *   candidate
 *       Canonical candidate structures supplied for evaluation or
 *       structural consideration.
 *
 * Dependency direction:
 *
 *   vocabulary
 *       ↑
 *   operators / kernel contracts
 *       ↑
 *   contracts
 *       ↑
 *   application / adapters / OpenLoop
 *
 * Core invariants:
 *
 *   request valid        != execution authorized
 *   request created      != request executed
 *   result returned      != result true
 *   result produced      != result persisted
 *   criterion declared   != criterion satisfied
 *   score                != confidence
 *   candidate represented != candidate accepted
 *   accepted             != executable
 *   contract             != provider implementation
 */


/**
 * OPERATOR REQUEST
 *
 * Portable inbound operator-execution contract.
 *
 * OperatorRequest specializes the existing SaiOperatorRequest /
 * SaiKernelRequest envelope rather than defining a competing request
 * model.
 */
export {
  createOperatorRequest,

  assertOperatorRequest,
  isOperatorRequest,

  hasOperatorInputRecord,
  getOperatorInputRecord,

  isOperatorRecordExcluded,
  isOperatorRecordAvailable,

  OperatorRequestError,
} from "./operator-request";

export type {
  OperatorRequest,
  CreateOperatorRequestInput,

  OperatorRequestErrorCode,
  OperatorRequestErrorOptions,
} from "./operator-request";


/**
 * OPERATOR RESULT
 *
 * Portable outbound operator-execution contract.
 *
 * OperatorResult specializes the existing SaiOperatorResult /
 * SaiKernelResult envelope. Proposed output records are not persisted by
 * this contract.
 */
export {
  OPERATOR_RESULT_STATUSES,
  OPERATOR_RESULT_OUTCOMES,

  createOperatorResult,
  createCompletedOperatorResult,
  createRejectedOperatorResult,

  assertOperatorResult,
  isOperatorResult,

  isOperatorResultStatus,
  isOperatorResultOutcome,

  isCompletedOperatorResult,
  isRejectedOperatorResult,
  hasUnresolvedOperatorResult,

  getOperatorOutputRecord,
  didOperatorConsumeRecord,

  OperatorResultError,
} from "./operator-result";

export type {
  OperatorResult,
  OperatorResultStatus,
  OperatorResultOutcome,

  CreateOperatorResultInput,

  OperatorResultErrorCode,
  OperatorResultErrorOptions,
} from "./operator-result";


/**
 * EVALUATION CONTRACT
 *
 * Explicit bounded policy describing how structural candidates or
 * subjects should be evaluated.
 *
 * The contract declares criteria and disqualifiers but does not perform
 * candidate evaluation itself.
 */
export {
  EVALUATION_CONTRACT_TYPE,

  EVALUATION_CONTRACT_STATUSES,
  EVALUATION_VALUE_KINDS,
  EVALUATION_COMPARATORS,
  EVALUATION_MISSING_EVIDENCE_POLICIES,
  EVALUATION_CRITERION_STATUSES,
  EVALUATION_AGGREGATION_MODES,
  EVALUATION_DISQUALIFIER_EFFECTS,

  createEvaluationContract,

  assertEvaluationContract,
  isEvaluationContract,

  assertEvaluationCriterion,
  assertEvaluationDisqualifier,

  isEvaluationContractStatus,
  isEvaluationValueKind,
  isEvaluationComparator,
  isEvaluationMissingEvidencePolicy,
  isEvaluationCriterionStatus,
  isEvaluationAggregationMode,
  isEvaluationDisqualifierEffect,

  isEvaluationContractEffective,

  getEvaluationCriterion,
  getRejectingDisqualifiers,

  EvaluationContractError,
} from "./evaluation-contract";

export type {
  EvaluationContractStatus,

  EvaluationValueKind,
  EvaluationComparator,
  EvaluationMissingEvidencePolicy,
  EvaluationCriterionStatus,

  EvaluationAggregationMode,
  EvaluationDisqualifierEffect,

  EvaluationScalar,
  EvaluationTarget,

  EvaluationCriterion,
  CreateEvaluationCriterionInput,

  EvaluationDisqualifier,
  CreateEvaluationDisqualifierInput,

  EvaluationAggregation,
  EvaluationContractAttribution,

  EvaluationContract,
  CreateEvaluationContractInput,

  EvaluationContractErrorCode,
  EvaluationContractErrorOptions,
} from "./evaluation-contract";


/**
 * CANDIDATE
 *
 * Canonical candidate structures crossing evaluation and structural
 * consideration boundaries.
 *
 * Candidate ownership remains in candidate.ts. This barrel re-exports
 * that module so the contracts subsystem has one coherent public entry
 * point.
 */
export * from "./candidate";
