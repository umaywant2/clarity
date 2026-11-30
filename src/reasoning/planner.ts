/**
 * NIMMS / Reasoning
 * Canonical structural planner.
 *
 * A ReasoningPlanner constructs an inspectable, bounded plan from:
 *
 *   - an existing ReasoningResult;
 *   - explicitly declared plan steps;
 *   - explicit step dependencies;
 *   - optional constraint analysis;
 *   - optional dependency analysis.
 *
 * It preserves:
 *
 *   - stable plan and step identity;
 *   - explicit goals;
 *   - proposition lineage;
 *   - step prerequisites;
 *   - topological ordering;
 *   - blocked and unresolved structure;
 *   - dependency cycles;
 *   - constraint and dependency references;
 *   - evidence and assumptions;
 *   - unknowns and conflicts;
 *   - bounded planning;
 *   - attribution and planning time.
 *
 * It does NOT:
 *
 *   - execute plan steps;
 *   - authorize actions;
 *   - grant permissions;
 *   - invent actions;
 *   - invent prerequisites;
 *   - resolve contradictions;
 *   - override failed constraints;
 *   - reinterpret dependency semantics;
 *   - establish feasibility outside available evidence;
 *   - establish optimality;
 *   - establish safety;
 *   - invoke an LLM;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   plan                != execution
 *   goal                != command
 *   ready               != authorized
 *   feasible            != permitted
 *   selected            != optimal
 *   prerequisite        != cause
 *   ordering            != temporal scheduling
 *   blocked             != impossible
 *   unresolved          != rejected
 *   constraint satisfied != action authorized
 *   evidence attached   != evidence true
 */

import type {
  ReasoningAttribution,
  ReasoningProposition,
  ReasoningPropositionId,
  ReasoningResult,
  ReasoningStepId,
} from "./reasoner";

import {
  assertReasoningResult,
  getReasoningDerivation,
  getReasoningProposition,
} from "./reasoner";

import type {
  ConstraintEvaluation,
  ReasoningConstraintId,
} from "./constraints";

import {
  assertConstraintEvaluation,
} from "./constraints";

import type {
  DependencyAnalysis,
  ReasoningDependencyId,
} from "./dependencies";

import {
  assertDependencyAnalysis,
} from "./dependencies";


/**
 * Structural discriminator.
 */
export const REASONING_PLAN_TYPE =
  "nimms-reasoning-plan" as const;


/**
 * Stable plan identity.
 */
export type ReasoningPlanId =
  string;


/**
 * Stable plan-step identity.
 */
export type ReasoningPlanStepId =
  string;


/**
 * Plan lifecycle.
 *
 * This describes the plan record itself, not execution state.
 */
export const REASONING_PLAN_STATUSES =
  Object.freeze([
    "draft",
    "ready",
    "blocked",
    "unresolved",
    "bounded",
    "retired",
  ] as const);


export type ReasoningPlanStatus =
  typeof REASONING_PLAN_STATUSES[number];


/**
 * Plan-step lifecycle.
 *
 * These are planning states only.
 *
 * `ready`
 *     All declared planning prerequisites are satisfied.
 *
 * `blocked`
 *     At least one explicit prerequisite is unsatisfied.
 *
 * `unresolved`
 *     Available information cannot determine readiness.
 *
 * `cyclic`
 *     The step participates in a declared step-dependency cycle.
 *
 * `not-applicable`
 *     An explicitly declared applicability proposition is not supported.
 *
 * None of these states grants execution authority.
 */
export const REASONING_PLAN_STEP_STATUSES =
  Object.freeze([
    "ready",
    "blocked",
    "unresolved",
    "cyclic",
    "not-applicable",
  ] as const);


export type ReasoningPlanStepStatus =
  typeof REASONING_PLAN_STEP_STATUSES[number];


/**
 * Plan-step kinds.
 *
 * Kinds describe proposed work structurally. They do not execute it.
 */
export const REASONING_PLAN_STEP_KINDS =
  Object.freeze([
    "observe",
    "analyze",
    "compare",
    "validate",
    "derive",
    "review",
    "decide",
    "request",
    "notify",
    "prepare",
    "custom",
  ] as const);


export type ReasoningPlanStepKind =
  typeof REASONING_PLAN_STEP_KINDS[number];


/**
 * Plan outcomes.
 */
export const REASONING_PLAN_OUTCOMES =
  Object.freeze([
    "ready",
    "blocked",
    "unresolved",
    "cyclic",
    "bounded",
    "not-applicable",
  ] as const);


export type ReasoningPlanOutcome =
  typeof REASONING_PLAN_OUTCOMES[number];


/**
 * Step-dependency requirement.
 *
 * `completed-before`
 *     Structural ordering only. Since this planner does not execute
 *     steps, the relation means the prerequisite step must precede the
 *     dependent step in the plan.
 *
 * `ready`
 *     The prerequisite step must itself be planning-ready.
 *
 * `applicable`
 *     The prerequisite step must not be not-applicable.
 */
export const REASONING_PLAN_DEPENDENCY_REQUIREMENTS =
  Object.freeze([
    "completed-before",
    "ready",
    "applicable",
  ] as const);


export type ReasoningPlanDependencyRequirement =
  typeof REASONING_PLAN_DEPENDENCY_REQUIREMENTS[number];


/**
 * One declared dependency between plan steps.
 *
 * Direction is always:
 *
 *   prerequisiteStepId -> dependentStepId
 */
export interface ReasoningPlanStepDependency {
  readonly prerequisiteStepId:
    ReasoningPlanStepId;

  readonly dependentStepId:
    ReasoningPlanStepId;

  readonly requirement:
    ReasoningPlanDependencyRequirement;

  readonly rationale:
    string;
}


/**
 * One explicit plan step supplied by the caller.
 *
 * The planner never invents actions. It evaluates and orders these
 * declared steps.
 */
export interface ReasoningPlanStepDeclaration {
  readonly id:
    ReasoningPlanStepId;

  readonly kind:
    ReasoningPlanStepKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly name:
    string;

  readonly description:
    string;

  /**
   * Propositions supporting or motivating this step.
   */
  readonly propositionIds:
    readonly ReasoningPropositionId[];

  /**
   * Optional proposition controlling applicability.
   *
   * Supported:
   *     step is applicable.
   *
   * Unsupported:
   *     step is not applicable.
   *
   * Unknown or contradicted:
   *     applicability is unresolved.
   */
  readonly applicabilityPropositionId?:
    ReasoningPropositionId;

  /**
   * Constraint results that must be satisfied before this step can be
   * considered ready.
   */
  readonly requiredConstraintIds:
    readonly ReasoningConstraintId[];

  /**
   * Reasoning dependencies that must be satisfied before this step can
   * be considered ready.
   */
  readonly requiredDependencyIds:
    readonly ReasoningDependencyId[];

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly ReasoningPropositionId[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Requested planning goal.
 *
 * A goal identifies desired proposition support. It is not an action and
 * does not become a command merely because the planner receives it.
 */
export interface ReasoningPlanGoal {
  readonly id:
    string;

  readonly propositionId:
    ReasoningPropositionId;

  readonly description:
    string;
}


/**
 * Planning policy.
 */
export interface ReasoningPlannerPolicy {
  /**
   * Maximum number of declared plan steps admitted into one plan.
   */
  readonly maximumSteps:
    number;

  /**
   * Maximum number of dependency edges admitted into one plan.
   */
  readonly maximumDependencies:
    number;

  /**
   * When true, unresolved required constraints block readiness.
   */
  readonly unresolvedConstraintsBlock:
    boolean;

  /**
   * When true, unresolved required reasoning dependencies block
   * readiness.
   */
  readonly unresolvedDependenciesBlock:
    boolean;

  /**
   * When true, a contradicted supporting proposition prevents a step
   * from becoming ready.
   */
  readonly contradictedPropositionsBlock:
    boolean;
}


/**
 * Planning request.
 */
export interface ReasoningPlanRequest {
  readonly id:
    string;

  readonly goals:
    readonly ReasoningPlanGoal[];

  readonly steps:
    readonly ReasoningPlanStepDeclaration[];

  readonly dependencies:
    readonly ReasoningPlanStepDependency[];

  readonly requestedAt:
    string;
}


/**
 * One evaluated plan step.
 *
 * This is a planning artifact only. No field represents execution.
 */
export interface ReasoningPlanStep {
  readonly id:
    ReasoningPlanStepId;

  readonly sequence?:
    number;

  readonly kind:
    ReasoningPlanStepKind;

  readonly name:
    string;

  readonly description:
    string;

  readonly status:
    ReasoningPlanStepStatus;

  readonly reason:
    string;

  readonly propositionIds:
    readonly ReasoningPropositionId[];

  readonly propositionStepIds:
    readonly ReasoningStepId[];

  readonly prerequisiteStepIds:
    readonly ReasoningPlanStepId[];

  readonly dependentStepIds:
    readonly ReasoningPlanStepId[];

  readonly requiredConstraintIds:
    readonly ReasoningConstraintId[];

  readonly requiredDependencyIds:
    readonly ReasoningDependencyId[];

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly ReasoningPropositionId[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * One detected plan-step dependency cycle.
 */
export interface ReasoningPlanCycle {
  readonly id:
    string;

  readonly stepIds:
    readonly ReasoningPlanStepId[];
}


/**
 * One planning-goal result.
 */
export interface ReasoningPlanGoalResult {
  readonly goalId:
    string;

  readonly propositionId:
    ReasoningPropositionId;

  readonly reached:
    boolean;

  readonly propositionState?:
    ReasoningProposition["state"];

  readonly supportingPlanStepIds:
    readonly ReasoningPlanStepId[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Canonical immutable planning result.
 */
export interface ReasoningPlan {
  readonly id:
    ReasoningPlanId;

  readonly type:
    typeof REASONING_PLAN_TYPE;

  readonly requestId:
    string;

  readonly reasoningResultId:
    string;

  readonly constraintEvaluationId?:
    string;

  readonly dependencyAnalysisId?:
    string;

  readonly status:
    ReasoningPlanStatus;

  readonly outcome:
    ReasoningPlanOutcome;

  readonly steps:
    readonly ReasoningPlanStep[];

  readonly goals:
    readonly ReasoningPlanGoalResult[];

  readonly cycles:
    readonly ReasoningPlanCycle[];

  readonly readyStepIds:
    readonly ReasoningPlanStepId[];

  readonly blockedStepIds:
    readonly ReasoningPlanStepId[];

  readonly unresolvedStepIds:
    readonly ReasoningPlanStepId[];

  readonly cyclicStepIds:
    readonly ReasoningPlanStepId[];

  readonly notApplicableStepIds:
    readonly ReasoningPlanStepId[];

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly ReasoningPropositionId[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly bounded:
    boolean;

  readonly boundingReasons:
    readonly string[];

  readonly attribution:
    ReasoningAttribution;

  readonly plannedAt:
    string;
}


/**
 * Optional specialist analyses supplied to the planner.
 *
 * Their absence does not mean their corresponding concerns are
 * satisfied. A step that explicitly requires one of their result IDs
 * becomes unresolved when that analysis was not supplied.
 */
export interface ReasoningPlannerContext {
  readonly constraints?:
    ConstraintEvaluation;

  readonly dependencies?:
    DependencyAnalysis;
}


/**
 * Injectable planner runtime.
 */
export interface ReasoningPlannerRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Planner construction options.
 */
export interface CreateReasoningPlannerOptions {
  readonly policy:
    ReasoningPlannerPolicy;

  readonly attribution:
    ReasoningAttribution;

  readonly runtime?:
    Partial<
      ReasoningPlannerRuntime
    >;
}


/**
 * Public planner boundary.
 */
export interface ReasoningPlanner {
  plan(
    reasoning:
      ReasoningResult,

    request:
      ReasoningPlanRequest,

    context?:
      ReasoningPlannerContext,
  ): ReasoningPlan;
}
