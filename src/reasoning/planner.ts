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

/**
 * Create one canonical structural planner.
 *
 * The planner:
 *
 *   - validates all supplied planning structure;
 *   - verifies optional specialist analyses belong to the same reasoning
 *     result;
 *   - enforces explicit planning bounds;
 *   - detects cycles among declared plan-step dependencies;
 *   - topologically orders acyclic steps;
 *   - evaluates applicability;
 *   - evaluates required constraints;
 *   - evaluates required reasoning dependencies;
 *   - evaluates supporting propositions;
 *   - propagates prerequisite-step readiness;
 *   - preserves evidence, assumptions, unknowns, and conflicts.
 *
 * It never executes a plan step.
 */
export function createReasoningPlanner(
  options:
    CreateReasoningPlannerOptions,
): ReasoningPlanner {
  validatePlannerOptions(
    options,
  );

  const policy =
    freezePlannerPolicy(
      options.policy,
    );

  const attribution =
    freezePlannerAttribution(
      options.attribution,
    );

  const runtime =
    createPlannerRuntime(
      options.runtime,
    );

  return Object.freeze({
    plan(
      reasoning:
        ReasoningResult,

      request:
        ReasoningPlanRequest,

      context:
        ReasoningPlannerContext = {},
    ): ReasoningPlan {
      assertReasoningResult(
        reasoning,
      );

      validatePlanRequest(
        request,
      );

      validatePlannerContext(
        reasoning,
        context,
      );

      validatePlanReferences(
        reasoning,
        request,
        context,
      );

      const plannedAt =
        runtime.now();

      validatePlannerTimestamp(
        plannedAt,
        "reasoningPlan.plannedAt",
      );

      const boundingReasons:
        string[] = [];

      if (
        request.steps.length
        > policy.maximumSteps
      ) {
        boundingReasons.push(
          "maximum-plan-steps-exceeded",
        );
      }

      if (
        request.dependencies.length
        > policy.maximumDependencies
      ) {
        boundingReasons.push(
          "maximum-plan-dependencies-exceeded",
        );
      }

      const bounded =
        boundingReasons.length > 0;

      /**
       * Cycle analysis is structural and remains useful even when the
       * request exceeds planning bounds.
       */
      const cycles =
        detectPlanCycles(
          request.steps,
          request.dependencies,
          runtime,
        );

      const cyclicStepIds =
        new Set<
          ReasoningPlanStepId
        >(
          cycles.flatMap(
            cycle =>
              cycle.stepIds,
          ),
        );

      /**
       * Topological order excludes cyclic members. Cyclic steps remain
       * present in the final plan with explicit `cyclic` status.
       */
      const orderedStepIds =
        topologicallyOrderPlanSteps(
          request.steps,
          request.dependencies,
          cyclicStepIds,
        );

      const declarations =
        new Map<
          ReasoningPlanStepId,
          ReasoningPlanStepDeclaration
        >(
          request.steps.map(
            step => [
              step.id,
              step,
            ],
          ),
        );

      const evaluated =
        new Map<
          ReasoningPlanStepId,
          ReasoningPlanStep
        >();

      let sequence =
        1;

      /**
       * Cyclic steps are materialized first without a sequence.
       *
       * Sequence represents usable topological plan order. A cycle has
       * no such canonical order.
       */
      for (
        const stepId
        of cyclicStepIds
      ) {
        const declaration =
          declarations.get(
            stepId,
          );

        if (
          declaration === undefined
        ) {
          continue;
        }

        const step =
          createCyclicPlanStep(
            reasoning,
            declaration,
            request.dependencies,
          );

        evaluated.set(
          stepId,
          step,
        );
      }

      /**
       * Acyclic steps are evaluated in topological order so readiness of
       * prerequisite plan steps is already available to downstream
       * steps.
       */
      for (
        const stepId
        of orderedStepIds
      ) {
        const declaration =
          declarations.get(
            stepId,
          );

        if (
          declaration === undefined
        ) {
          continue;
        }

        const step =
          evaluatePlanStep({
            reasoning,
            declaration,
            dependencies:
              request.dependencies,

            ...(context.constraints !== undefined
              ? { constraintEvaluation: context.constraints }
              : {}),

            ...(context.dependencies !== undefined
              ? { dependencyAnalysis: context.dependencies }
              : {}),

            evaluatedSteps:
              evaluated,

            policy,

            sequence,
          });

        evaluated.set(
          stepId,
          step,
        );

        if (
          step.sequence
          !== undefined
        ) {
          sequence += 1;
        }
      }

      /**
       * Defensive materialization.
       *
       * Every declared step must appear in the resulting plan even if an
       * unexpected graph shape prevented it from entering the normal
       * topological traversal.
       */
      for (
        const declaration
        of request.steps
      ) {
        if (
          evaluated.has(
            declaration.id,
          )
        ) {
          continue;
        }

        evaluated.set(
          declaration.id,
          createUnresolvedPlanStep(
            reasoning,
            declaration,
            request.dependencies,
            "plan-step-order-unresolved",
            [
              "Plan-step ordering could not be established.",
            ],
          ),
        );
      }

      /**
       * Preserve caller declaration order in the inventory while the
       * sequence property carries topological execution-free order.
       */
      const steps =
        Object.freeze(
          request.steps.map(
            declaration =>
              evaluated.get(
                declaration.id,
              ) as ReasoningPlanStep,
          ),
        );

      const goals =
        Object.freeze(
          request.goals.map(
            goal =>
              evaluatePlanGoal(
                reasoning,
                goal,
                steps,
              ),
          ),
        );

      const readyStepIds =
        selectPlanStepIds(
          steps,
          "ready",
        );

      const blockedStepIds =
        selectPlanStepIds(
          steps,
          "blocked",
        );

      const unresolvedStepIds =
        selectPlanStepIds(
          steps,
          "unresolved",
        );

      const finalCyclicStepIds =
        selectPlanStepIds(
          steps,
          "cyclic",
        );

      const notApplicableStepIds =
        selectPlanStepIds(
          steps,
          "not-applicable",
        );

      const outcome =
        determinePlanOutcome({
          steps,
          goals,
          bounded,
        });

      const status =
        planStatusFromOutcome(
          outcome,
        );

      const plan:
        ReasoningPlan = {
          id:
            runtime.createId(
              "reasoning_plan",
            ),

          type:
            REASONING_PLAN_TYPE,

          requestId:
            request.id,

          reasoningResultId:
            reasoning.id,

          ...(context.constraints
            !== undefined
            ? {
                constraintEvaluationId:
                  context.constraints.id,
              }
            : {}),

          ...(context.dependencies
            !== undefined
            ? {
                dependencyAnalysisId:
                  context.dependencies.id,
              }
            : {}),

          status,

          outcome,

          steps,

          goals,

          cycles,

          readyStepIds,

          blockedStepIds,

          unresolvedStepIds,

          cyclicStepIds:
            finalCyclicStepIds,

          notApplicableStepIds,

          evidenceIds:
            uniquePlannerStrings(
              steps.flatMap(
                step =>
                  step.evidenceIds,
              ),
            ),

          assumptionIds:
            uniquePlannerStrings(
              steps.flatMap(
                step =>
                  step.assumptionIds,
              ),
            ),

          unknowns:
            uniquePlannerStrings([
              ...steps.flatMap(
                step =>
                  step.unknowns,
              ),

              ...goals.flatMap(
                goal =>
                  goal.unknowns,
              ),
            ]),

          conflicts:
            uniquePlannerStrings([
              ...steps.flatMap(
                step =>
                  step.conflicts,
              ),

              ...goals.flatMap(
                goal =>
                  goal.conflicts,
              ),

              ...cycles.map(
                cycle =>
                  `Plan-step dependency cycle ${cycle.id} contains ${cycle.stepIds.join(
                    ", ",
                  )}.`,
              ),
            ]),

          bounded,

          boundingReasons:
            frozenPlannerStrings(
              boundingReasons,
            ),

          attribution,

          plannedAt,
        };

      assertReasoningPlan(
        plan,
      );

      return deepFreezePlanner(
        plan,
      );
    },
  });
}


/**
 * Evaluate one acyclic plan step.
 *
 * Readiness evaluation proceeds conservatively:
 *
 *   1. applicability;
 *   2. declared supporting propositions;
 *   3. required constraint results;
 *   4. required reasoning dependencies;
 *   5. prerequisite plan steps.
 *
 * An unresolved condition outranks readiness.
 * An explicit blocking condition outranks unresolved structure.
 */
function evaluatePlanStep(
  input:
    {
      readonly reasoning:
        ReasoningResult;

      readonly declaration:
        ReasoningPlanStepDeclaration;

      readonly dependencies:
        readonly ReasoningPlanStepDependency[];

      readonly constraintEvaluation?:
        ConstraintEvaluation;

      readonly dependencyAnalysis?:
        DependencyAnalysis;

      readonly evaluatedSteps:
        ReadonlyMap<
          ReasoningPlanStepId,
          ReasoningPlanStep
        >;

      readonly policy:
        ReasoningPlannerPolicy;

      readonly sequence:
        number;
    },
): ReasoningPlanStep {
  const {
    reasoning,
    declaration,
    dependencies,
    constraintEvaluation,
    dependencyAnalysis,
    evaluatedSteps,
    policy,
    sequence,
  } = input;

  const prerequisiteEdges =
    dependencies.filter(
      dependency =>
        dependency.dependentStepId
        === declaration.id,
    );

  const dependentEdges =
    dependencies.filter(
      dependency =>
        dependency.prerequisiteStepId
        === declaration.id,
    );

  const prerequisiteStepIds =
    uniquePlannerStrings(
      prerequisiteEdges.map(
        dependency =>
          dependency.prerequisiteStepId,
      ),
    );

  const dependentStepIds =
    uniquePlannerStrings(
      dependentEdges.map(
        dependency =>
          dependency.dependentStepId,
      ),
    );

  const evidenceIds:
    string[] = [
      ...declaration.evidenceIds,
  ];

  const assumptionIds:
    ReasoningPropositionId[] = [
      ...declaration.assumptionIds,
  ];

  const unknowns:
    string[] = [
      ...declaration.unknowns,
  ];

  const conflicts:
    string[] = [
      ...declaration.conflicts,
  ];

  const propositionStepIds:
    ReasoningStepId[] = [];

  let blockedReason:
    string
    | undefined;

  let unresolvedReason:
    string
    | undefined;

  /**
   * Applicability.
   */
  if (
    declaration.applicabilityPropositionId
    !== undefined
  ) {
    const applicability =
      getReasoningProposition(
        reasoning,
        declaration
          .applicabilityPropositionId,
      );

    if (
      applicability === undefined
    ) {
      unknowns.push(
        `Applicability proposition ${declaration.applicabilityPropositionId} is unavailable.`,
      );

      unresolvedReason ??=
        "plan-step-applicability-missing";
    } else {
      collectPropositionLineage(
        reasoning,
        applicability,
        evidenceIds,
        assumptionIds,
        unknowns,
        conflicts,
        propositionStepIds,
      );

      if (
        applicability.state
        === "unsupported"
      ) {
        return finalizePlanStep({
          declaration,
          status:
            "not-applicable",

          reason:
            "plan-step-applicability-not-supported",
          propositionStepIds,
          prerequisiteStepIds,
          dependentStepIds,
          evidenceIds,
          assumptionIds,
          unknowns,
          conflicts,
        });
      }

      if (
        applicability.state
        === "unknown"
        || applicability.state
          === "contradicted"
      ) {
        unresolvedReason ??=
          applicability.state
            === "unknown"
            ? "plan-step-applicability-unknown"
            : "plan-step-applicability-contradicted";
      }
    }
  }

  /**
   * Supporting propositions.
   *
   * These propositions justify or support the declared step. The planner
   * does not create new support from the step declaration itself.
   */
  for (
    const propositionId
    of declaration.propositionIds
  ) {
    const proposition =
      getReasoningProposition(
        reasoning,
        propositionId,
      );

    if (
      proposition === undefined
    ) {
      unknowns.push(
        `Supporting proposition ${propositionId} is unavailable.`,
      );

      unresolvedReason ??=
        "plan-step-supporting-proposition-missing";

      continue;
    }

    collectPropositionLineage(
      reasoning,
      proposition,
      evidenceIds,
      assumptionIds,
      unknowns,
      conflicts,
      propositionStepIds,
    );

    if (
      proposition.state
      === "unsupported"
    ) {
      blockedReason ??=
        "plan-step-supporting-proposition-not-supported";
    }

    if (
      proposition.state
      === "unknown"
    ) {
      unresolvedReason ??=
        "plan-step-supporting-proposition-unknown";
    }

    if (
      proposition.state
      === "contradicted"
    ) {
      if (
        policy
          .contradictedPropositionsBlock
      ) {
        blockedReason ??=
          "plan-step-supporting-proposition-contradicted";
      } else {
        unresolvedReason ??=
          "plan-step-supporting-proposition-contradicted";
      }
    }
  }

  /**
   * Required constraints.
   */
  for (
    const constraintId
    of declaration.requiredConstraintIds
  ) {
    if (
      constraintEvaluation === undefined
    ) {
      unknowns.push(
        `Constraint evaluation required for ${constraintId} was not supplied.`,
      );

      unresolvedReason ??=
        "required-constraint-analysis-missing";

      continue;
    }

    const result =
      constraintEvaluation.results.find(
        candidate =>
          candidate.constraintId
          === constraintId,
      );

    if (
      result === undefined
    ) {
      unknowns.push(
        `Required constraint result ${constraintId} is unavailable.`,
      );

      unresolvedReason ??=
        "required-constraint-result-missing";

      continue;
    }

    evidenceIds.push(
      ...result.evidenceIds,
    );

    assumptionIds.push(
      ...result.assumptionIds,
    );

    unknowns.push(
      ...result.unknowns,
    );

    conflicts.push(
      ...result.conflicts,
    );

    if (
      result.outcome === "violated"
    ) {
      blockedReason ??=
        "required-constraint-violated";
    }

    if (
      result.outcome === "unresolved"
    ) {
      if (
        policy
          .unresolvedConstraintsBlock
      ) {
        blockedReason ??=
          "required-constraint-unresolved";
      } else {
        unresolvedReason ??=
          "required-constraint-unresolved";
      }
    }

    if (
      result.outcome
      === "not-applicable"
    ) {
      unresolvedReason ??=
        "required-constraint-not-applicable";
    }
  }

  /**
   * Required reasoning dependencies.
   */
  for (
    const dependencyId
    of declaration.requiredDependencyIds
  ) {
    if (
      dependencyAnalysis === undefined
    ) {
      unknowns.push(
        `Dependency analysis required for ${dependencyId} was not supplied.`,
      );

      unresolvedReason ??=
        "required-dependency-analysis-missing";

      continue;
    }

    const result =
      dependencyAnalysis.results.find(
        candidate =>
          candidate.dependencyId
          === dependencyId,
      );

    if (
      result === undefined
    ) {
      unknowns.push(
        `Required dependency result ${dependencyId} is unavailable.`,
      );

      unresolvedReason ??=
        "required-dependency-result-missing";

      continue;
    }

    evidenceIds.push(
      ...result.evidenceIds,
    );

    assumptionIds.push(
      ...result.assumptionIds,
    );

    unknowns.push(
      ...result.unknowns,
    );

    conflicts.push(
      ...result.conflicts,
    );

    if (
      result.outcome === "blocked"
      || result.outcome === "cyclic"
    ) {
      blockedReason ??=
        result.outcome === "cyclic"
          ? "required-dependency-cyclic"
          : "required-dependency-blocked";
    }

    if (
      result.outcome === "unresolved"
    ) {
      if (
        policy
          .unresolvedDependenciesBlock
      ) {
        blockedReason ??=
          "required-dependency-unresolved";
      } else {
        unresolvedReason ??=
          "required-dependency-unresolved";
      }
    }

    if (
      result.outcome
      === "not-applicable"
    ) {
      unresolvedReason ??=
        "required-dependency-not-applicable";
    }
  }

  /**
   * Plan-step prerequisites.
   *
   * Structural ordering and readiness are separate:
   *
   * `completed-before`
   *     Requires only a valid preceding plan position.
   *
   * `ready`
   *     Requires the prerequisite step to be planning-ready.
   *
   * `applicable`
   *     Requires it not to have been classified not-applicable.
   *
   * Nothing here means that the prerequisite has actually executed.
   */
  for (
    const edge
    of prerequisiteEdges
  ) {
    const prerequisite =
      evaluatedSteps.get(
        edge.prerequisiteStepId,
      );

    if (
      prerequisite === undefined
    ) {
      unknowns.push(
        `Prerequisite plan step ${edge.prerequisiteStepId} has no evaluated planning state.`,
      );

      unresolvedReason ??=
        "prerequisite-plan-step-unresolved";

      continue;
    }

    evidenceIds.push(
      ...prerequisite.evidenceIds,
    );

    assumptionIds.push(
      ...prerequisite.assumptionIds,
    );

    unknowns.push(
      ...prerequisite.unknowns,
    );

    conflicts.push(
      ...prerequisite.conflicts,
    );

    switch (
      edge.requirement
    ) {
      case "completed-before":
        if (
          prerequisite.status
          === "cyclic"
          || prerequisite.status
            === "unresolved"
        ) {
          unresolvedReason ??=
            "ordered-prerequisite-unresolved";
        }

        if (
          prerequisite.status
          === "blocked"
        ) {
          blockedReason ??=
            "ordered-prerequisite-blocked";
        }

        break;

      case "ready":
        if (
          prerequisite.status
          === "blocked"
        ) {
          blockedReason ??=
            "required-plan-step-blocked";
        } else if (
          prerequisite.status
          !== "ready"
        ) {
          unresolvedReason ??=
            "required-plan-step-not-ready";
        }

        break;

      case "applicable":
        if (
          prerequisite.status
          === "not-applicable"
        ) {
          blockedReason ??=
            "required-plan-step-not-applicable";
        } else if (
          prerequisite.status
          === "unresolved"
          || prerequisite.status
            === "cyclic"
        ) {
          unresolvedReason ??=
            "required-plan-step-applicability-unresolved";
        }

        break;
    }
  }

  if (
    blockedReason !== undefined
  ) {
    return finalizePlanStep({
      declaration,
      status:
        "blocked",

      reason:
        blockedReason,

      sequence,

      propositionStepIds,

      prerequisiteStepIds,
      dependentStepIds,
      evidenceIds,
      assumptionIds,
      unknowns,
      conflicts,
    });
  }

  if (
    unresolvedReason !== undefined
  ) {
    return finalizePlanStep({
      declaration,
      status:
        "unresolved",

      reason:
        unresolvedReason,

      sequence,

      propositionStepIds,

      prerequisiteStepIds,
      dependentStepIds,
      evidenceIds,
      assumptionIds,
      unknowns,
      conflicts,
    });
  }

  return finalizePlanStep({
    declaration,
    status:
      "ready",

    reason:
      "plan-step-ready",

    sequence,

    propositionStepIds,

    prerequisiteStepIds,
    dependentStepIds,
    evidenceIds,
    assumptionIds,
    unknowns,
    conflicts,
  });
}


/**
 * Materialize one cyclic step.
 */
function createCyclicPlanStep(
  reasoning:
    ReasoningResult,

  declaration:
    ReasoningPlanStepDeclaration,

  dependencies:
    readonly ReasoningPlanStepDependency[],
): ReasoningPlanStep {
  const propositionStepIds:
    ReasoningStepId[] = [];

  const evidenceIds:
    string[] = [
      ...declaration.evidenceIds,
    ];

  const assumptionIds:
    ReasoningPropositionId[] = [
      ...declaration.assumptionIds,
    ];

  const unknowns:
    string[] = [
      ...declaration.unknowns,
    ];

  const conflicts:
    string[] = [
      ...declaration.conflicts,
      `Plan step ${declaration.id} participates in a dependency cycle.`,
    ];

  for (
    const propositionId
    of declaration.propositionIds
  ) {
    const proposition =
      getReasoningProposition(
        reasoning,
        propositionId,
      );

    if (
      proposition !== undefined
    ) {
      collectPropositionLineage(
        reasoning,
        proposition,
        evidenceIds,
        assumptionIds,
        unknowns,
        conflicts,
        propositionStepIds,
      );
    }
  }

  return finalizePlanStep({
    declaration,
    status:
      "cyclic",

    reason:
      "plan-step-dependency-cycle",

    propositionStepIds,

    prerequisiteStepIds:
      dependencies
        .filter(
          dependency =>
            dependency.dependentStepId
            === declaration.id,
        )
        .map(
          dependency =>
            dependency
              .prerequisiteStepId,
        ),

    dependentStepIds:
      dependencies
        .filter(
          dependency =>
            dependency.prerequisiteStepId
            === declaration.id,
        )
        .map(
          dependency =>
            dependency
              .dependentStepId,
        ),

    evidenceIds,
    assumptionIds,
    unknowns,
    conflicts,
  });
}


/**
 * Materialize an unresolved defensive step.
 */
function createUnresolvedPlanStep(
  reasoning:
    ReasoningResult,

  declaration:
    ReasoningPlanStepDeclaration,

  dependencies:
    readonly ReasoningPlanStepDependency[],

  reason:
    string,

  additionalUnknowns:
    readonly string[],
): ReasoningPlanStep {
  const propositionStepIds:
    ReasoningStepId[] = [];

  const evidenceIds:
    string[] = [
      ...declaration.evidenceIds,
    ];

  const assumptionIds:
    ReasoningPropositionId[] = [
      ...declaration.assumptionIds,
    ];

  const unknowns:
    string[] = [
      ...declaration.unknowns,
      ...additionalUnknowns,
    ];

  const conflicts:
    string[] = [
      ...declaration.conflicts,
    ];

  for (
    const propositionId
    of declaration.propositionIds
  ) {
    const proposition =
      getReasoningProposition(
        reasoning,
        propositionId,
      );

    if (
      proposition !== undefined
    ) {
      collectPropositionLineage(
        reasoning,
        proposition,
        evidenceIds,
        assumptionIds,
        unknowns,
        conflicts,
        propositionStepIds,
      );
    }
  }

  return finalizePlanStep({
    declaration,
    status:
      "unresolved",

    reason,

    propositionStepIds,

    prerequisiteStepIds:
      dependencies
        .filter(
          dependency =>
            dependency.dependentStepId
            === declaration.id,
        )
        .map(
          dependency =>
            dependency
              .prerequisiteStepId,
        ),

    dependentStepIds:
      dependencies
        .filter(
          dependency =>
            dependency.prerequisiteStepId
            === declaration.id,
        )
        .map(
          dependency =>
            dependency
              .dependentStepId,
        ),

    evidenceIds,
    assumptionIds,
    unknowns,
    conflicts,
  });
}


/**
 * Finalize one immutable plan step.
 */
function finalizePlanStep(
  input:
    {
      readonly declaration:
        ReasoningPlanStepDeclaration;

      readonly status:
        ReasoningPlanStepStatus;

      readonly reason:
        string;

      readonly sequence?:
        number;

      readonly propositionStepIds:
        readonly ReasoningStepId[];

      readonly prerequisiteStepIds:
        readonly ReasoningPlanStepId[];

      readonly dependentStepIds:
        readonly ReasoningPlanStepId[];

      readonly evidenceIds:
        readonly string[];

      readonly assumptionIds:
        readonly ReasoningPropositionId[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    },
): ReasoningPlanStep {
  return deepFreezePlanner({
    id:
      input.declaration.id,

    ...(input.sequence !== undefined
      ? {
          sequence:
            input.sequence,
        }
      : {}),

    kind:
      input.declaration.kind,

    name:
      input.declaration.name,

    description:
      input.declaration.description,

    status:
      input.status,

    reason:
      input.reason,

    propositionIds:
      frozenPlannerStrings(
        input.declaration
          .propositionIds,
      ),

    propositionStepIds:
      uniquePlannerStrings(
        input.propositionStepIds,
      ),

    prerequisiteStepIds:
      uniquePlannerStrings(
        input.prerequisiteStepIds,
      ),

    dependentStepIds:
      uniquePlannerStrings(
        input.dependentStepIds,
      ),

    requiredConstraintIds:
      frozenPlannerStrings(
        input.declaration
          .requiredConstraintIds,
      ),

    requiredDependencyIds:
      frozenPlannerStrings(
        input.declaration
          .requiredDependencyIds,
      ),

    evidenceIds:
      uniquePlannerStrings(
        input.evidenceIds,
      ),

    assumptionIds:
      uniquePlannerStrings(
        input.assumptionIds,
      ),

    unknowns:
      uniquePlannerStrings(
        input.unknowns,
      ),

    conflicts:
      uniquePlannerStrings(
        input.conflicts,
      ),
  });
}


/**
 * Collect proposition and derivation lineage without changing the
 * proposition.
 */
function collectPropositionLineage(
  reasoning:
    ReasoningResult,

  proposition:
    ReasoningProposition,

  evidenceIds:
    string[],

  assumptionIds:
    ReasoningPropositionId[],

  unknowns:
    string[],

  conflicts:
    string[],

  propositionStepIds:
    ReasoningStepId[],
): void {
  evidenceIds.push(
    ...proposition.evidenceIds,
  );

  assumptionIds.push(
    ...proposition.assumptionIds,
  );

  if (
    proposition.role === "assumption"
  ) {
    assumptionIds.push(
      proposition.id,
    );
  }

  unknowns.push(
    ...proposition.unknowns,
  );

  conflicts.push(
    ...proposition.conflicts,
  );

  propositionStepIds.push(
    ...getReasoningDerivation(
      reasoning,
      proposition.id,
    ).map(
      step =>
        step.id,
    ),
  );
}


/**
 * Evaluate one planning goal.
 *
 * A reached goal means the ReasoningResult already supports the
 * proposition. Planning does not make an unreached proposition true.
 */
function evaluatePlanGoal(
  reasoning:
    ReasoningResult,

  goal:
    ReasoningPlanGoal,

  steps:
    readonly ReasoningPlanStep[],
): ReasoningPlanGoalResult {
  const proposition =
    getReasoningProposition(
      reasoning,
      goal.propositionId,
    );

  if (
    proposition === undefined
  ) {
    return Object.freeze({
      goalId:
        goal.id,

      propositionId:
        goal.propositionId,

      reached:
        false,

      supportingPlanStepIds:
        frozenPlannerStrings(
          steps
            .filter(
              step =>
                step.propositionIds
                  .includes(
                    goal.propositionId,
                  ),
            )
            .map(
              step =>
                step.id,
            ),
        ),

      unknowns:
        Object.freeze([
          `Goal proposition ${goal.propositionId} is unavailable.`,
        ]),

      conflicts:
        Object.freeze([]),
    });
  }

  return Object.freeze({
    goalId:
      goal.id,

    propositionId:
      goal.propositionId,

    reached:
      proposition.state
      === "supported",

    propositionState:
      proposition.state,

    supportingPlanStepIds:
      frozenPlannerStrings(
        steps
          .filter(
            step =>
              step.propositionIds
                .includes(
                  goal.propositionId,
                ),
          )
          .map(
            step =>
              step.id,
          ),
      ),

    unknowns:
      proposition.unknowns,

    conflicts:
      proposition.conflicts,
  });
}


/**
 * Detect directed cycles among plan-step dependencies.
 */
function detectPlanCycles(
  steps:
    readonly ReasoningPlanStepDeclaration[],

  dependencies:
    readonly ReasoningPlanStepDependency[],

  runtime:
    ReasoningPlannerRuntime,
): readonly ReasoningPlanCycle[] {
  const stepIds =
    new Set(
      steps.map(
        step =>
          step.id,
      ),
    );

  const outgoing =
    new Map<
      ReasoningPlanStepId,
      ReasoningPlanStepDependency[]
    >();

  for (
    const dependency
    of dependencies
  ) {
    if (
      !stepIds.has(
        dependency.prerequisiteStepId,
      )
      || !stepIds.has(
        dependency.dependentStepId,
      )
    ) {
      continue;
    }

    const edges =
      outgoing.get(
        dependency.prerequisiteStepId,
      )
      ?? [];

    edges.push(
      dependency,
    );

    outgoing.set(
      dependency.prerequisiteStepId,
      edges,
    );
  }

  const visiting =
    new Set<
      ReasoningPlanStepId
    >();

  const visited =
    new Set<
      ReasoningPlanStepId
    >();

  const stack:
    ReasoningPlanStepId[] = [];

  const cycleKeys =
    new Set<string>();

  const cycles:
    ReasoningPlanCycle[] = [];

  const visit =
    (
      stepId:
        ReasoningPlanStepId,
    ): void => {
      visiting.add(
        stepId,
      );

      stack.push(
        stepId,
      );

      for (
        const edge
        of outgoing.get(
          stepId,
        )
        ?? []
      ) {
        const next =
          edge.dependentStepId;

        if (
          visiting.has(
            next,
          )
        ) {
          const start =
            stack.lastIndexOf(
              next,
            );

          const cycleSteps =
            stack.slice(
              start,
            );

          const key =
            canonicalPlanCycleKey(
              cycleSteps,
            );

          if (
            !cycleKeys.has(
              key,
            )
          ) {
            cycleKeys.add(
              key,
            );

            cycles.push(
              Object.freeze({
                id:
                  runtime.createId(
                    "reasoning_plan_cycle",
                  ),

                stepIds:
                  frozenPlannerStrings(
                    cycleSteps,
                  ),
              }),
            );
          }

          continue;
        }

        if (
          !visited.has(
            next,
          )
        ) {
          visit(
            next,
          );
        }
      }

      stack.pop();

      visiting.delete(
        stepId,
      );

      visited.add(
        stepId,
      );
    };

  for (
    const step
    of steps
  ) {
    if (
      !visited.has(
        step.id,
      )
    ) {
      visit(
        step.id,
      );
    }
  }

  return Object.freeze(
    cycles,
  );
}


/**
 * Canonical cycle key independent of traversal rotation.
 */
function canonicalPlanCycleKey(
  stepIds:
    readonly ReasoningPlanStepId[],
): string {
  if (
    stepIds.length === 0
  ) {
    return "";
  }

  const rotations =
    stepIds.map(
      (
        _,
        index,
      ) =>
        [
          ...stepIds.slice(
            index,
          ),
          ...stepIds.slice(
            0,
            index,
          ),
        ].join(
          "\u0000",
        ),
    );

  rotations.sort();

  return rotations[0] ?? "";
}


/**
 * Topologically order acyclic plan steps.
 *
 * Cyclic members are deliberately excluded because assigning them a
 * sequence would imply an ordering the dependency graph does not
 * establish.
 */
function topologicallyOrderPlanSteps(
  steps:
    readonly ReasoningPlanStepDeclaration[],

  dependencies:
    readonly ReasoningPlanStepDependency[],

  cyclicStepIds:
    ReadonlySet<
      ReasoningPlanStepId
    >,
): readonly ReasoningPlanStepId[] {
  const eligible =
    steps
      .map(
        step =>
          step.id,
      )
      .filter(
        stepId =>
          !cyclicStepIds.has(
            stepId,
          ),
      );

  const eligibleSet =
    new Set(
      eligible,
    );

  const incoming =
    new Map<
      ReasoningPlanStepId,
      number
    >();

  const outgoing =
    new Map<
      ReasoningPlanStepId,
      ReasoningPlanStepId[]
    >();

  for (
    const stepId
    of eligible
  ) {
    incoming.set(
      stepId,
      0,
    );

    outgoing.set(
      stepId,
      [],
    );
  }

  for (
    const dependency
    of dependencies
  ) {
    if (
      !eligibleSet.has(
        dependency.prerequisiteStepId,
      )
      || !eligibleSet.has(
        dependency.dependentStepId,
      )
    ) {
      continue;
    }

    outgoing
      .get(
        dependency.prerequisiteStepId,
      )
      ?.push(
        dependency.dependentStepId,
      );

    incoming.set(
      dependency.dependentStepId,
      (
        incoming.get(
          dependency.dependentStepId,
        )
        ?? 0
      ) + 1,
    );
  }

  /**
   * Declaration order is retained as the deterministic tie-breaker.
   */
  const queue =
    eligible.filter(
      stepId =>
        incoming.get(
          stepId,
        ) === 0,
    );

  const ordered:
    ReasoningPlanStepId[] = [];

  while (
    queue.length > 0
  ) {
    const current =
      queue.shift();

    if (
      current === undefined
    ) {
      break;
    }

    ordered.push(
      current,
    );

    for (
      const dependent
      of outgoing.get(
        current,
      )
      ?? []
    ) {
      const next =
        (
          incoming.get(
            dependent,
          )
          ?? 0
        ) - 1;

      incoming.set(
        dependent,
        next,
      );

      if (
        next === 0
      ) {
        queue.push(
          dependent,
        );
      }
    }
  }

  return Object.freeze(
    ordered,
  );
}


/**
 * Determine aggregate plan outcome.
 */
function determinePlanOutcome(
  input:
    {
      readonly steps:
        readonly ReasoningPlanStep[];

      readonly goals:
        readonly ReasoningPlanGoalResult[];

      readonly bounded:
        boolean;
    },
): ReasoningPlanOutcome {
  if (
    input.bounded
  ) {
    return "bounded";
  }

  if (
    input.steps.some(
      step =>
        step.status === "cyclic",
    )
  ) {
    return "cyclic";
  }

  if (
    input.steps.some(
      step =>
        step.status === "blocked",
    )
  ) {
    return "blocked";
  }

  if (
    input.steps.some(
      step =>
        step.status === "unresolved",
    )
    || input.goals.some(
      goal =>
        goal.propositionState
          === "unknown"
        || goal.propositionState
          === "contradicted",
    )
  ) {
    return "unresolved";
  }

  if (
    input.steps.length === 0
    || input.steps.every(
      step =>
        step.status
        === "not-applicable",
    )
  ) {
    return "not-applicable";
  }

  return "ready";
}


/**
 * Derive plan lifecycle status from its outcome.
 */
function planStatusFromOutcome(
  outcome:
    ReasoningPlanOutcome,
): ReasoningPlanStatus {
  switch (
    outcome
  ) {
    case "ready":
      return "ready";

    case "blocked":
      return "blocked";

    case "bounded":
      return "bounded";

    case "cyclic":
    case "unresolved":
    case "not-applicable":
      return "unresolved";
  }
}


/**
 * Select plan-step identities by status.
 */
function selectPlanStepIds(
  steps:
    readonly ReasoningPlanStep[],

  status:
    ReasoningPlanStepStatus,
): readonly ReasoningPlanStepId[] {
  return frozenPlannerStrings(
    steps
      .filter(
        step =>
          step.status === status,
      )
      .map(
        step =>
          step.id,
      ),
  );
}

/**
 * Validate a reasoning plan crossing service, repository, transport,
 * composition, or test boundaries.
 */
export function assertReasoningPlan(
  value:
    unknown,
): asserts value is ReasoningPlan {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_PLAN",
      "Reasoning plan must be an ordinary object.",
    );
  }

  if (
    value.type !== REASONING_PLAN_TYPE
  ) {
    throw plannerError(
      "INVALID_REASONING_PLAN_TYPE",
      "Reasoning plan has an invalid type discriminator.",
      "reasoningPlan.type",
    );
  }

  validatePlannerRequiredString(
    value.id,
    "reasoningPlan.id",
  );

  validatePlannerRequiredString(
    value.requestId,
    "reasoningPlan.requestId",
  );

  validatePlannerRequiredString(
    value.reasoningResultId,
    "reasoningPlan.reasoningResultId",
  );

  if (
    value.constraintEvaluationId
    !== undefined
  ) {
    validatePlannerRequiredString(
      value.constraintEvaluationId,
      "reasoningPlan.constraintEvaluationId",
    );
  }

  if (
    value.dependencyAnalysisId
    !== undefined
  ) {
    validatePlannerRequiredString(
      value.dependencyAnalysisId,
      "reasoningPlan.dependencyAnalysisId",
    );
  }

  if (
    !isReasoningPlanStatus(
      value.status,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_PLAN_STATUS",
      "Reasoning plan has an unsupported status.",
      "reasoningPlan.status",
    );
  }

  if (
    !isReasoningPlanOutcome(
      value.outcome,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_PLAN_OUTCOME",
      "Reasoning plan has an unsupported outcome.",
      "reasoningPlan.outcome",
    );
  }

  validatePlanSteps(
    value.steps,
  );

  validatePlanGoalResults(
    value.goals,
  );

  validatePlanCycles(
    value.cycles,
  );

  validatePlannerStringCollection(
    value.readyStepIds,
    "reasoningPlan.readyStepIds",
  );

  validatePlannerStringCollection(
    value.blockedStepIds,
    "reasoningPlan.blockedStepIds",
  );

  validatePlannerStringCollection(
    value.unresolvedStepIds,
    "reasoningPlan.unresolvedStepIds",
  );

  validatePlannerStringCollection(
    value.cyclicStepIds,
    "reasoningPlan.cyclicStepIds",
  );

  validatePlannerStringCollection(
    value.notApplicableStepIds,
    "reasoningPlan.notApplicableStepIds",
  );

  validatePlannerStringCollection(
    value.evidenceIds,
    "reasoningPlan.evidenceIds",
  );

  validatePlannerStringCollection(
    value.assumptionIds,
    "reasoningPlan.assumptionIds",
  );

  validatePlannerStringCollection(
    value.unknowns,
    "reasoningPlan.unknowns",
  );

  validatePlannerStringCollection(
    value.conflicts,
    "reasoningPlan.conflicts",
  );

  if (
    typeof value.bounded !== "boolean"
  ) {
    throw plannerError(
      "INVALID_REASONING_PLAN_FIELD",
      "Reasoning plan bounded flag must be boolean.",
      "reasoningPlan.bounded",
    );
  }

  validatePlannerStringCollection(
    value.boundingReasons,
    "reasoningPlan.boundingReasons",
  );

  validatePlannerAttribution(
    value.attribution,
  );

  validatePlannerTimestamp(
    value.plannedAt,
    "reasoningPlan.plannedAt",
  );

  validatePlanSemantics(
    value as unknown as
      ReasoningPlan,
  );
}


/**
 * Non-throwing plan guard.
 */
export function isReasoningPlan(
  value:
    unknown,
): value is ReasoningPlan {
  try {
    assertReasoningPlan(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Planner vocabulary guards.
 */
export function isReasoningPlanStatus(
  value:
    unknown,
): value is ReasoningPlanStatus {
  return includesPlannerString(
    REASONING_PLAN_STATUSES,
    value,
  );
}


export function isReasoningPlanStepStatus(
  value:
    unknown,
): value is ReasoningPlanStepStatus {
  return includesPlannerString(
    REASONING_PLAN_STEP_STATUSES,
    value,
  );
}


export function isReasoningPlanStepKind(
  value:
    unknown,
): value is ReasoningPlanStepKind {
  return includesPlannerString(
    REASONING_PLAN_STEP_KINDS,
    value,
  );
}


export function isReasoningPlanOutcome(
  value:
    unknown,
): value is ReasoningPlanOutcome {
  return includesPlannerString(
    REASONING_PLAN_OUTCOMES,
    value,
  );
}


export function isReasoningPlanDependencyRequirement(
  value:
    unknown,
): value is ReasoningPlanDependencyRequirement {
  return includesPlannerString(
    REASONING_PLAN_DEPENDENCY_REQUIREMENTS,
    value,
  );
}


/**
 * Return one plan step by stable identity.
 */
export function getReasoningPlanStep(
  plan:
    ReasoningPlan,

  stepId:
    ReasoningPlanStepId,
): ReasoningPlanStep
  | undefined {
  assertReasoningPlan(
    plan,
  );

  validatePlannerRequiredString(
    stepId,
    "stepId",
  );

  return plan.steps.find(
    step =>
      step.id === stepId,
  );
}


/**
 * Return one goal result.
 */
export function getReasoningPlanGoal(
  plan:
    ReasoningPlan,

  goalId:
    string,
): ReasoningPlanGoalResult
  | undefined {
  assertReasoningPlan(
    plan,
  );

  validatePlannerRequiredString(
    goalId,
    "goalId",
  );

  return plan.goals.find(
    goal =>
      goal.goalId === goalId,
  );
}


/**
 * Return plan steps having a usable topological sequence.
 *
 * Cyclic steps have no sequence and are therefore excluded.
 */
export function getOrderedReasoningPlanSteps(
  plan:
    ReasoningPlan,
): readonly (ReasoningPlanStep & {
  readonly sequence: number;
})[] {
  assertReasoningPlan(
    plan,
  );

  return Object.freeze(
    plan.steps
      .filter(
        (
          step,
        ): step is ReasoningPlanStep
          & {
            readonly sequence:
              number;
          } =>
          step.sequence
          !== undefined,
      )
      .sort(
        (
          first,
          second,
        ) =>
          first.sequence
          - second.sequence,
      ),
  );
}


/**
 * Return whether any planning structure remains unresolved.
 */
export function hasUnresolvedReasoningPlan(
  plan:
    ReasoningPlan,
): boolean {
  assertReasoningPlan(
    plan,
  );

  return (
    plan.outcome === "unresolved"
    || plan.outcome === "bounded"
    || plan.outcome === "cyclic"
    || plan.unresolvedStepIds.length > 0
    || plan.cyclicStepIds.length > 0
    || plan.unknowns.length > 0
    || plan.conflicts.length > 0
  );
}


/**
 * Return whether any step is explicitly blocked.
 */
export function hasBlockedReasoningPlanSteps(
  plan:
    ReasoningPlan,
): boolean {
  assertReasoningPlan(
    plan,
  );

  return plan.blockedStepIds
    .length > 0;
}


/**
 * Return whether the declared step graph contains a cycle.
 */
export function hasReasoningPlanCycle(
  plan:
    ReasoningPlan,
): boolean {
  assertReasoningPlan(
    plan,
  );

  return (
    plan.cycles.length > 0
    || plan.cyclicStepIds.length > 0
  );
}


/**
 * Return whether the plan is structurally ready.
 *
 * This does NOT establish permission or authorization to execute it.
 */
export function isReasoningPlanReady(
  plan:
    ReasoningPlan,
): boolean {
  assertReasoningPlan(
    plan,
  );

  return (
    plan.outcome === "ready"
    && !plan.bounded
    && plan.blockedStepIds.length === 0
    && plan.unresolvedStepIds.length === 0
    && plan.cyclicStepIds.length === 0
  );
}


/**
 * Validate planner construction options.
 */
function validatePlannerOptions(
  options:
    CreateReasoningPlannerOptions,
): void {
  if (
    !isOrdinaryPlannerRecord(
      options,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_PLANNER_OPTIONS",
      "Reasoning planner options must be an ordinary object.",
    );
  }

  validatePlannerPolicy(
    options.policy,
  );

  validatePlannerAttribution(
    options.attribution,
  );

  if (
    options.runtime !== undefined
  ) {
    validatePlannerRuntimeInput(
      options.runtime,
    );
  }
}


/**
 * Validate planning policy.
 */
function validatePlannerPolicy(
  value:
    unknown,
): asserts value is ReasoningPlannerPolicy {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_PLANNER_POLICY",
      "Reasoning planner policy must be an ordinary object.",
    );
  }

  validatePlannerPositiveInteger(
    value.maximumSteps,
    "reasoningPlannerPolicy.maximumSteps",
  );

  validatePlannerNonNegativeInteger(
    value.maximumDependencies,
    "reasoningPlannerPolicy.maximumDependencies",
  );

  for (
    const [
      name,
      flag,
    ]
    of [
      [
        "unresolvedConstraintsBlock",
        value.unresolvedConstraintsBlock,
      ],
      [
        "unresolvedDependenciesBlock",
        value.unresolvedDependenciesBlock,
      ],
      [
        "contradictedPropositionsBlock",
        value.contradictedPropositionsBlock,
      ],
    ] as const
  ) {
    if (
      typeof flag !== "boolean"
    ) {
      throw plannerError(
        "INVALID_REASONING_PLANNER_POLICY",
        `${name} must be boolean.`,
        `reasoningPlannerPolicy.${name}`,
      );
    }
  }
}


/**
 * Validate one planning request.
 */
function validatePlanRequest(
  value:
    unknown,
): asserts value is ReasoningPlanRequest {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_PLAN_REQUEST",
      "Reasoning plan request must be an ordinary object.",
    );
  }

  validatePlannerRequiredString(
    value.id,
    "reasoningPlanRequest.id",
  );

  validatePlanGoals(
    value.goals,
  );

  validatePlanStepDeclarations(
    value.steps,
  );

  validatePlanStepDependencies(
    value.dependencies,
  );

  validatePlannerTimestamp(
    value.requestedAt,
    "reasoningPlanRequest.requestedAt",
  );

  const stepIds =
    new Set(
      value.steps.map(
        step =>
          step.id,
      ),
    );

  for (
    const dependency
    of value.dependencies
  ) {
    if (
      !stepIds.has(
        dependency.prerequisiteStepId,
      )
      || !stepIds.has(
        dependency.dependentStepId,
      )
    ) {
      throw plannerError(
        "PLAN_DEPENDENCY_REFERENCES_UNKNOWN_STEP",
        `Plan dependency ${dependency.prerequisiteStepId} -> ${dependency.dependentStepId} references an undeclared step.`,
        "reasoningPlanRequest.dependencies",
      );
    }
  }
}


/**
 * Validate plan goals.
 */
function validatePlanGoals(
  value:
    unknown,
): asserts value is readonly ReasoningPlanGoal[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_PLAN_GOALS",
      "Reasoning plan goals must be an array.",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const goal
    of value
  ) {
    if (
      !isOrdinaryPlannerRecord(
        goal,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_PLAN_GOAL",
        "Reasoning plan goal must be an ordinary object.",
      );
    }

    validatePlannerRequiredString(
      goal.id,
      "reasoningPlanGoal.id",
    );

    validatePlannerRequiredString(
      goal.propositionId,
      "reasoningPlanGoal.propositionId",
    );

    validatePlannerRequiredString(
      goal.description,
      "reasoningPlanGoal.description",
    );

    identifiers.push(
      goal.id as string,
    );
  }

  assertUniquePlannerStrings(
    identifiers,
    "reasoningPlanRequest.goals",
  );
}


/**
 * Validate plan-step declarations.
 */
function validatePlanStepDeclarations(
  value:
    unknown,
): asserts value is readonly ReasoningPlanStepDeclaration[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_PLAN_STEP_DECLARATIONS",
      "Reasoning plan steps must be an array.",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const step
    of value
  ) {
    if (
      !isOrdinaryPlannerRecord(
        step,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_PLAN_STEP_DECLARATION",
        "Reasoning plan-step declaration must be an ordinary object.",
      );
    }

    validatePlannerRequiredString(
      step.id,
      "reasoningPlanStep.id",
    );

    if (
      !isReasoningPlanStepKind(
        step.kind,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_PLAN_STEP_KIND",
        "Reasoning plan step has an unsupported kind.",
        "reasoningPlanStep.kind",
      );
    }

    if (
      step.customKind !== undefined
    ) {
      validatePlannerStructuralName(
        step.customKind,
        "reasoningPlanStep.customKind",
      );
    }

    validatePlannerRequiredString(
      step.name,
      "reasoningPlanStep.name",
    );

    validatePlannerRequiredString(
      step.description,
      "reasoningPlanStep.description",
    );

    validatePlannerStringCollection(
      step.propositionIds,
      "reasoningPlanStep.propositionIds",
    );

    if (
      step.applicabilityPropositionId
      !== undefined
    ) {
      validatePlannerRequiredString(
        step.applicabilityPropositionId,
        "reasoningPlanStep.applicabilityPropositionId",
      );
    }

    validatePlannerStringCollection(
      step.requiredConstraintIds,
      "reasoningPlanStep.requiredConstraintIds",
    );

    validatePlannerStringCollection(
      step.requiredDependencyIds,
      "reasoningPlanStep.requiredDependencyIds",
    );

    validatePlannerStringCollection(
      step.evidenceIds,
      "reasoningPlanStep.evidenceIds",
    );

    validatePlannerStringCollection(
      step.assumptionIds,
      "reasoningPlanStep.assumptionIds",
    );

    validatePlannerStringCollection(
      step.unknowns,
      "reasoningPlanStep.unknowns",
    );

    validatePlannerStringCollection(
      step.conflicts,
      "reasoningPlanStep.conflicts",
    );

    if (
      step.kind === "custom"
      && step.customKind === undefined
    ) {
      throw plannerError(
        "CUSTOM_PLAN_STEP_WITHOUT_KIND",
        "Custom plan step requires an explicit customKind.",
        "reasoningPlanStep.customKind",
      );
    }

    if (
      step.kind !== "custom"
      && step.customKind !== undefined
    ) {
      throw plannerError(
        "NONCUSTOM_PLAN_STEP_WITH_CUSTOM_KIND",
        "Only custom plan steps may declare customKind.",
        "reasoningPlanStep.customKind",
      );
    }

    identifiers.push(
      step.id as string,
    );
  }

  assertUniquePlannerStrings(
    identifiers,
    "reasoningPlanRequest.steps",
  );
}


/**
 * Validate declared plan-step dependencies.
 */
function validatePlanStepDependencies(
  value:
    unknown,
): asserts value is readonly ReasoningPlanStepDependency[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_PLAN_DEPENDENCIES",
      "Reasoning plan dependencies must be an array.",
    );
  }

  const edges:
    string[] = [];

  for (
    const dependency
    of value
  ) {
    if (
      !isOrdinaryPlannerRecord(
        dependency,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_PLAN_DEPENDENCY",
        "Reasoning plan dependency must be an ordinary object.",
      );
    }

    validatePlannerRequiredString(
      dependency.prerequisiteStepId,
      "reasoningPlanDependency.prerequisiteStepId",
    );

    validatePlannerRequiredString(
      dependency.dependentStepId,
      "reasoningPlanDependency.dependentStepId",
    );

    if (
      dependency.prerequisiteStepId
      === dependency.dependentStepId
    ) {
      throw plannerError(
        "SELF_PLAN_STEP_DEPENDENCY",
        "Plan step cannot directly depend upon itself.",
        "reasoningPlanRequest.dependencies",
      );
    }

    if (
      !isReasoningPlanDependencyRequirement(
        dependency.requirement,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_PLAN_DEPENDENCY_REQUIREMENT",
        "Plan dependency has an unsupported requirement.",
        "reasoningPlanDependency.requirement",
      );
    }

    validatePlannerRequiredString(
      dependency.rationale,
      "reasoningPlanDependency.rationale",
    );

    edges.push(
      `${dependency.prerequisiteStepId}\u0000${dependency.dependentStepId}\u0000${dependency.requirement}`,
    );
  }

  assertUniquePlannerStrings(
    edges,
    "reasoningPlanRequest.dependencies",
  );
}


/**
 * Validate optional specialist analysis context.
 */
function validatePlannerContext(
  reasoning:
    ReasoningResult,

  context:
    ReasoningPlannerContext,
): void {
  if (
    !isOrdinaryPlannerRecord(
      context,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_PLANNER_CONTEXT",
      "Reasoning planner context must be an ordinary object.",
    );
  }

  if (
    context.constraints !== undefined
  ) {
    assertConstraintEvaluation(
      context.constraints,
    );

    if (
      context.constraints
        .reasoningResultId
      !== reasoning.id
    ) {
      throw plannerError(
        "PLANNER_CONSTRAINT_REASONING_MISMATCH",
        "Constraint evaluation belongs to another reasoning result.",
        "reasoningPlannerContext.constraints",
      );
    }
  }

  if (
    context.dependencies !== undefined
  ) {
    assertDependencyAnalysis(
      context.dependencies,
    );

    if (
      context.dependencies
        .reasoningResultId
      !== reasoning.id
    ) {
      throw plannerError(
        "PLANNER_DEPENDENCY_REASONING_MISMATCH",
        "Dependency analysis belongs to another reasoning result.",
        "reasoningPlannerContext.dependencies",
      );
    }
  }
}


/**
 * Validate request references against the actual reasoning and optional
 * specialist analyses.
 *
 * Missing required specialist result IDs are not rejected here. They
 * remain valid planning input and become explicit unresolved step state.
 */
function validatePlanReferences(
  reasoning:
    ReasoningResult,

  request:
    ReasoningPlanRequest,

  _context:
    ReasoningPlannerContext,
): void {
  const propositionIds =
    new Set(
      reasoning.propositions.map(
        proposition =>
          proposition.id,
      ),
    );

  for (
    const goal
    of request.goals
  ) {
    if (
      !propositionIds.has(
        goal.propositionId,
      )
    ) {
      /**
       * A missing goal proposition is meaningful unresolved planning
       * structure and is therefore not a malformed request.
       */
    }
  }

  for (
    const step
    of request.steps
  ) {
    if (
      step.assumptionIds.some(
        assumptionId =>
          !propositionIds.has(
            assumptionId,
          ),
      )
    ) {
      throw plannerError(
        "PLAN_STEP_REFERENCES_UNKNOWN_ASSUMPTION",
        `Plan step ${step.id} references an undeclared assumption.`,
        "reasoningPlanRequest.steps",
      );
    }

    /**
     * Missing support/applicability propositions are deliberately not
     * rejected. Section 2 maps them to unresolved planning state.
     */
  }
}


/**
 * Validate evaluated plan-step records.
 */
function validatePlanSteps(
  value:
    unknown,
): asserts value is readonly ReasoningPlanStep[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_PLAN_STEPS",
      "Reasoning plan steps must be an array.",
    );
  }

  const ids:
    string[] = [];

  const sequences:
    number[] = [];

  for (
    const step
    of value
  ) {
    if (
      !isOrdinaryPlannerRecord(
        step,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_PLAN_STEP",
        "Reasoning plan step must be an ordinary object.",
      );
    }

    validatePlannerRequiredString(
      step.id,
      "reasoningPlanStep.id",
    );

    if (
      step.sequence !== undefined
    ) {
      validatePlannerPositiveInteger(
        step.sequence,
        "reasoningPlanStep.sequence",
      );

      sequences.push(
        step.sequence,
      );
    }

    if (
      !isReasoningPlanStepKind(
        step.kind,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_PLAN_STEP_KIND",
        "Reasoning plan step has an unsupported kind.",
      );
    }

    validatePlannerRequiredString(
      step.name,
      "reasoningPlanStep.name",
    );

    validatePlannerRequiredString(
      step.description,
      "reasoningPlanStep.description",
    );

    if (
      !isReasoningPlanStepStatus(
        step.status,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_PLAN_STEP_STATUS",
        "Reasoning plan step has an unsupported status.",
      );
    }

    validatePlannerRequiredString(
      step.reason,
      "reasoningPlanStep.reason",
    );

    validatePlannerStringCollection(
      step.propositionIds,
      "reasoningPlanStep.propositionIds",
    );

    validatePlannerStringCollection(
      step.propositionStepIds,
      "reasoningPlanStep.propositionStepIds",
    );

    validatePlannerStringCollection(
      step.prerequisiteStepIds,
      "reasoningPlanStep.prerequisiteStepIds",
    );

    validatePlannerStringCollection(
      step.dependentStepIds,
      "reasoningPlanStep.dependentStepIds",
    );

    validatePlannerStringCollection(
      step.requiredConstraintIds,
      "reasoningPlanStep.requiredConstraintIds",
    );

    validatePlannerStringCollection(
      step.requiredDependencyIds,
      "reasoningPlanStep.requiredDependencyIds",
    );

    validatePlannerStringCollection(
      step.evidenceIds,
      "reasoningPlanStep.evidenceIds",
    );

    validatePlannerStringCollection(
      step.assumptionIds,
      "reasoningPlanStep.assumptionIds",
    );

    validatePlannerStringCollection(
      step.unknowns,
      "reasoningPlanStep.unknowns",
    );

    validatePlannerStringCollection(
      step.conflicts,
      "reasoningPlanStep.conflicts",
    );

    if (
      step.status === "cyclic"
      && step.sequence !== undefined
    ) {
      throw plannerError(
        "CYCLIC_PLAN_STEP_WITH_SEQUENCE",
        "Cyclic plan step cannot carry a topological sequence.",
        "reasoningPlanStep.sequence",
      );
    }

    if (
      step.status === "unresolved"
      && step.unknowns.length === 0
      && step.conflicts.length === 0
    ) {
      throw plannerError(
        "UNRESOLVED_PLAN_STEP_WITHOUT_STRUCTURE",
        "Unresolved plan step requires an unknown or conflict.",
        "reasoningPlanStep",
      );
    }

    if (
      step.status === "cyclic"
      && step.conflicts.length === 0
    ) {
      throw plannerError(
        "CYCLIC_PLAN_STEP_WITHOUT_CONFLICT",
        "Cyclic plan step requires explicit conflict structure.",
        "reasoningPlanStep",
      );
    }

    ids.push(
      step.id as string,
    );
  }

  assertUniquePlannerStrings(
    ids,
    "reasoningPlan.steps",
  );

  assertUniquePlannerNumbers(
    sequences,
    "reasoningPlan.steps.sequence",
  );

  if (
    sequences.length > 0
  ) {
    const ordered =
      [
        ...sequences,
      ].sort(
        (
          first,
          second,
        ) =>
          first - second,
      );

    for (
      let index = 0;
      index < ordered.length;
      index += 1
    ) {
      if (
        ordered[index] !== index + 1
      ) {
        throw plannerError(
          "INVALID_REASONING_PLAN_SEQUENCE",
          "Sequenced plan steps must use contiguous one-based ordering.",
          "reasoningPlan.steps.sequence",
        );
      }
    }
  }
}


/**
 * Validate planning-goal results.
 */
function validatePlanGoalResults(
  value:
    unknown,
): asserts value is readonly ReasoningPlanGoalResult[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_PLAN_GOAL_RESULTS",
      "Reasoning plan goal results must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const goal
    of value
  ) {
    if (
      !isOrdinaryPlannerRecord(
        goal,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_PLAN_GOAL_RESULT",
        "Reasoning plan goal result must be an ordinary object.",
      );
    }

    validatePlannerRequiredString(
      goal.goalId,
      "reasoningPlanGoalResult.goalId",
    );

    validatePlannerRequiredString(
      goal.propositionId,
      "reasoningPlanGoalResult.propositionId",
    );

    if (
      typeof goal.reached !== "boolean"
    ) {
      throw plannerError(
        "INVALID_REASONING_PLAN_FIELD",
        "Planning goal reached flag must be boolean.",
      );
    }

    if (
      goal.propositionState !== undefined
      && goal.propositionState
        !== "supported"
      && goal.propositionState
        !== "unsupported"
      && goal.propositionState
        !== "contradicted"
      && goal.propositionState
        !== "unknown"
    ) {
      throw plannerError(
        "INVALID_REASONING_PLAN_GOAL_STATE",
        "Planning goal has an unsupported proposition state.",
      );
    }

    validatePlannerStringCollection(
      goal.supportingPlanStepIds,
      "reasoningPlanGoalResult.supportingPlanStepIds",
    );

    validatePlannerStringCollection(
      goal.unknowns,
      "reasoningPlanGoalResult.unknowns",
    );

    validatePlannerStringCollection(
      goal.conflicts,
      "reasoningPlanGoalResult.conflicts",
    );

    if (
      goal.reached
      && goal.propositionState
        !== "supported"
    ) {
      throw plannerError(
        "INVALID_REASONING_PLAN_GOAL_REACHABILITY",
        "Reached planning goal requires a supported proposition.",
      );
    }

    ids.push(
      goal.goalId as string,
    );
  }

  assertUniquePlannerStrings(
    ids,
    "reasoningPlan.goals",
  );
}


/**
 * Validate cycle records.
 */
function validatePlanCycles(
  value:
    unknown,
): asserts value is readonly ReasoningPlanCycle[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_PLAN_CYCLES",
      "Reasoning plan cycles must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const cycle
    of value
  ) {
    if (
      !isOrdinaryPlannerRecord(
        cycle,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_PLAN_CYCLE",
        "Reasoning plan cycle must be an ordinary object.",
      );
    }

    validatePlannerRequiredString(
      cycle.id,
      "reasoningPlanCycle.id",
    );

    validatePlannerStringCollection(
      cycle.stepIds,
      "reasoningPlanCycle.stepIds",
    );

    if (
      cycle.stepIds.length < 2
    ) {
      throw plannerError(
        "INVALID_REASONING_PLAN_CYCLE",
        "Reasoning plan cycle requires at least two steps.",
      );
    }

    ids.push(
      cycle.id as string,
    );
  }

  assertUniquePlannerStrings(
    ids,
    "reasoningPlan.cycles",
  );
}


/**
 * Validate cross-field plan invariants.
 */
function validatePlanSemantics(
  plan:
    ReasoningPlan,
): void {
  if (
    plan.bounded
    !== (
      plan.boundingReasons.length > 0
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_PLAN_BOUNDARY",
      "Reasoning plan bounded flag and reasons disagree.",
    );
  }

  if (
    plan.outcome === "bounded"
    && !plan.bounded
  ) {
    throw plannerError(
      "BOUNDED_PLAN_WITHOUT_BOUNDARY",
      "Bounded plan outcome requires explicit bounding structure.",
    );
  }

  if (
    plan.status
    !== planStatusFromOutcome(
      plan.outcome,
    )
  ) {
    throw plannerError(
      "REASONING_PLAN_STATUS_OUTCOME_MISMATCH",
      "Reasoning plan status does not match its outcome.",
    );
  }

  const stepIds =
    new Set(
      plan.steps.map(
        step =>
          step.id,
      ),
    );

  const resultPartitions = [
    plan.readyStepIds,
    plan.blockedStepIds,
    plan.unresolvedStepIds,
    plan.cyclicStepIds,
    plan.notApplicableStepIds,
  ];

  const partitioned =
    resultPartitions.flat();

  if (
    partitioned.length
    !== stepIds.size
    || new Set(
      partitioned,
    ).size !== partitioned.length
    || partitioned.some(
      stepId =>
        !stepIds.has(
          stepId,
        ),
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_PLAN_STEP_PARTITION",
      "Plan status collections must partition all steps exactly once.",
    );
  }

  for (
    const step
    of plan.steps
  ) {
    const matchingCollection =
      step.status === "ready"
        ? plan.readyStepIds
        : step.status === "blocked"
          ? plan.blockedStepIds
          : step.status === "unresolved"
            ? plan.unresolvedStepIds
            : step.status === "cyclic"
              ? plan.cyclicStepIds
              : plan.notApplicableStepIds;

    if (
      !matchingCollection.includes(
        step.id,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_PLAN_STEP_PARTITION",
        `Plan step ${step.id} appears in the wrong status partition.`,
      );
    }

    if (
      step.prerequisiteStepIds.some(
        prerequisiteId =>
          !stepIds.has(
            prerequisiteId,
          ),
      )
      || step.dependentStepIds.some(
        dependentId =>
          !stepIds.has(
            dependentId,
          ),
      )
    ) {
      throw plannerError(
        "PLAN_STEP_REFERENCES_UNKNOWN_PLAN_STEP",
        `Plan step ${step.id} references an undeclared plan step.`,
      );
    }
  }

  const cycleStepIds =
    new Set(
      plan.cycles.flatMap(
        cycle =>
          cycle.stepIds,
      ),
    );

  if (
    plan.cyclicStepIds.some(
      stepId =>
        !cycleStepIds.has(
          stepId,
        ),
    )
    || [
      ...cycleStepIds,
    ].some(
      stepId =>
        !plan.cyclicStepIds
          .includes(
            stepId,
          ),
    )
  ) {
    throw plannerError(
      "REASONING_PLAN_CYCLE_MISMATCH",
      "Cycle records and cyclic step status disagree.",
    );
  }

  for (
    const cycle
    of plan.cycles
  ) {
    if (
      cycle.stepIds.some(
        stepId =>
          !stepIds.has(
            stepId,
          ),
      )
    ) {
      throw plannerError(
        "PLAN_CYCLE_REFERENCES_UNKNOWN_STEP",
        "Reasoning plan cycle references an undeclared step.",
      );
    }
  }

  for (
    const goal
    of plan.goals
  ) {
    if (
      goal.supportingPlanStepIds
        .some(
          stepId =>
            !stepIds.has(
              stepId,
            ),
        )
    ) {
      throw plannerError(
        "PLAN_GOAL_REFERENCES_UNKNOWN_STEP",
        `Planning goal ${goal.goalId} references an undeclared plan step.`,
      );
    }
  }

  const expectedOutcome =
    determinePlanOutcome({
      steps:
        plan.steps,

      goals:
        plan.goals,

      bounded:
        plan.bounded,
    });

  if (
    plan.outcome !== expectedOutcome
  ) {
    throw plannerError(
      "REASONING_PLAN_OUTCOME_MISMATCH",
      "Reasoning plan outcome does not match its evaluated structure.",
    );
  }
}


/**
 * Planner structural/runtime failure vocabulary.
 *
 * Ready, blocked, unresolved, cyclic, bounded, and not-applicable are
 * ordinary planning outcomes. They are not exceptions.
 */
export type ReasoningPlannerErrorCode =
  | "INVALID_REASONING_PLANNER_OPTIONS"
  | "INVALID_REASONING_PLANNER_POLICY"
  | "INVALID_REASONING_PLANNER_CONTEXT"
  | "PLANNER_CONSTRAINT_REASONING_MISMATCH"
  | "PLANNER_DEPENDENCY_REASONING_MISMATCH"
  | "INVALID_REASONING_PLAN_REQUEST"
  | "INVALID_REASONING_PLAN_GOALS"
  | "INVALID_REASONING_PLAN_GOAL"
  | "INVALID_REASONING_PLAN_STEP_DECLARATIONS"
  | "INVALID_REASONING_PLAN_STEP_DECLARATION"
  | "INVALID_REASONING_PLAN_STEP_KIND"
  | "CUSTOM_PLAN_STEP_WITHOUT_KIND"
  | "NONCUSTOM_PLAN_STEP_WITH_CUSTOM_KIND"
  | "PLAN_STEP_REFERENCES_UNKNOWN_ASSUMPTION"
  | "INVALID_REASONING_PLAN_DEPENDENCIES"
  | "INVALID_REASONING_PLAN_DEPENDENCY"
  | "INVALID_REASONING_PLAN_DEPENDENCY_REQUIREMENT"
  | "PLAN_DEPENDENCY_REFERENCES_UNKNOWN_STEP"
  | "SELF_PLAN_STEP_DEPENDENCY"
  | "INVALID_REASONING_PLAN"
  | "INVALID_REASONING_PLAN_TYPE"
  | "INVALID_REASONING_PLAN_STATUS"
  | "INVALID_REASONING_PLAN_OUTCOME"
  | "INVALID_REASONING_PLAN_STEPS"
  | "INVALID_REASONING_PLAN_STEP"
  | "INVALID_REASONING_PLAN_STEP_STATUS"
  | "INVALID_REASONING_PLAN_SEQUENCE"
  | "CYCLIC_PLAN_STEP_WITH_SEQUENCE"
  | "UNRESOLVED_PLAN_STEP_WITHOUT_STRUCTURE"
  | "CYCLIC_PLAN_STEP_WITHOUT_CONFLICT"
  | "INVALID_REASONING_PLAN_GOAL_RESULTS"
  | "INVALID_REASONING_PLAN_GOAL_RESULT"
  | "INVALID_REASONING_PLAN_GOAL_STATE"
  | "INVALID_REASONING_PLAN_GOAL_REACHABILITY"
  | "INVALID_REASONING_PLAN_CYCLES"
  | "INVALID_REASONING_PLAN_CYCLE"
  | "INVALID_REASONING_PLAN_BOUNDARY"
  | "BOUNDED_PLAN_WITHOUT_BOUNDARY"
  | "REASONING_PLAN_STATUS_OUTCOME_MISMATCH"
  | "INVALID_REASONING_PLAN_STEP_PARTITION"
  | "PLAN_STEP_REFERENCES_UNKNOWN_PLAN_STEP"
  | "REASONING_PLAN_CYCLE_MISMATCH"
  | "PLAN_CYCLE_REFERENCES_UNKNOWN_STEP"
  | "PLAN_GOAL_REFERENCES_UNKNOWN_STEP"
  | "REASONING_PLAN_OUTCOME_MISMATCH"
  | "INVALID_REASONING_PLAN_ATTRIBUTION"
  | "INVALID_REASONING_PLANNER_RUNTIME"
  | "INVALID_REASONING_PLAN_TIMESTAMP"
  | "INVALID_REASONING_PLAN_FIELD"
  | "INVALID_REASONING_PLAN_NUMBER"
  | "DUPLICATE_REASONING_PLAN_VALUE"
  | "INVALID_REASONING_EXECUTION_HANDOFF"
  | "INVALID_REASONING_EXECUTION_HANDOFF_TYPE"
  | "INVALID_REASONING_EXECUTION_ELIGIBILITY"
  | "ELIGIBLE_HANDOFF_WITH_INELIGIBILITY_REASONS"
  | "INELIGIBLE_HANDOFF_WITHOUT_REASON"
  | "INVALID_REASONING_EXECUTION_HANDOFF_OPTIONS"
  | "INVALID_REASONING_EXECUTION_CANDIDATES"
  | "INVALID_REASONING_EXECUTION_CANDIDATE"
  | "ELIGIBLE_CANDIDATE_WITH_INELIGIBILITY_REASONS"
  | "INELIGIBLE_CANDIDATE_WITHOUT_REASON"
  | "INVALID_REASONING_EXECUTION_REASONS"
  | "INVALID_REASONING_EXECUTION_REASON"
  | "INVALID_REASONING_AUTHORIZATION_ASSESSMENT"
  | "INVALID_REASONING_AUTHORIZATION_ASSESSMENT_TYPE"
  | "INVALID_REASONING_AUTHORIZATION_OUTCOME"
  | "INVALID_REASONING_AUTHORIZATION_CONTEXT"
  | "INVALID_REASONING_AUTHORIZATION_SUBJECT"
  | "UNKNOWN_AUTHORIZATION_SUBJECT_WITHOUT_UNKNOWN"
  | "INVALID_REASONING_AUTHORIZATION_REQUIREMENTS"
  | "INVALID_REASONING_AUTHORIZATION_REQUIREMENT"
  | "INVALID_REASONING_AUTHORIZATION_REQUIREMENT_KIND"
  | "CUSTOM_AUTHORIZATION_REQUIREMENT_WITHOUT_KIND"
  | "NONCUSTOM_AUTHORIZATION_REQUIREMENT_WITH_CUSTOM_KIND"
  | "INVALID_REASONING_AUTHORIZATION_DECISIONS"
  | "INVALID_REASONING_AUTHORIZATION_DECISION"
  | "UNRESOLVED_AUTHORIZATION_DECISION_WITHOUT_STRUCTURE"
  | "AUTHORIZATION_REQUIREMENT_REFERENCES_UNKNOWN_STEP"
  | "AUTHORIZATION_DECISION_REFERENCES_UNKNOWN_REQUIREMENT"
  | "AUTHORIZATION_DECISION_SUBJECT_MISMATCH"
  | "INVALID_REASONING_AUTHORIZATION_ASSESSMENT_OPTIONS"
  | "INVALID_REASONING_AUTHORIZATION_RESULTS"
  | "INVALID_REASONING_AUTHORIZATION_RESULT"
  | "AUTHORIZED_STEP_NOT_EXECUTION_ELIGIBLE"
  | "AUTHORIZED_STEP_WITH_UNSATISFIED_REQUIREMENT"
  | "DENIED_STEP_WITHOUT_DENIED_REQUIREMENT"
  | "INVALID_REASONING_AUTHORIZATION_PARTITION"
  | "REASONING_AUTHORIZATION_OUTCOME_MISMATCH"
  | "AUDIT_EVENT_RECORDED_BEFORE_LOG_CREATION"
  | "REASONING_AUDIT_SINK_FAILED"
  | "REASONING_AUDIT_APPEND_EVENT_MISMATCH"
  | "INVALID_REASONING_AUDIT_LOG"
  | "INVALID_REASONING_AUDIT_LOG_TYPE"
  | "INVALID_REASONING_AUDIT_LOG_TIME"
  | "INVALID_REASONING_AUDIT_LOG_OPTIONS"
  | "INVALID_REASONING_AUDIT_EVENT_INPUTS"
  | "INVALID_REASONING_AUDIT_EVENT_INPUT"
  | "INVALID_REASONING_AUDIT_EVENT_KIND"
  | "INVALID_REASONING_AUDIT_BOUNDARY"
  | "CUSTOM_AUDIT_EVENT_WITHOUT_KIND"
  | "NONCUSTOM_AUDIT_EVENT_WITH_CUSTOM_KIND"
  | "INVALID_REASONING_AUDIT_PAYLOAD"
  | "INVALID_REASONING_AUDIT_EVENTS"
  | "INVALID_REASONING_AUDIT_EVENT"
  | "INVALID_REASONING_AUDIT_SEQUENCE"
  | "INVALID_REASONING_AUDIT_LINEAGE"
  | "INVALID_REASONING_AUDIT_ACTOR"
  | "AUTHENTICATED_AUDIT_ACTOR_WITHOUT_REFERENCE"
  | "INVALID_REASONING_AUDIT_SINK"
  | "INVALID_REASONING_AUDIT_APPEND_RESULT"
  | "INVALID_REASONING_AUDIT_APPEND_OUTCOME"
  | "UNRESOLVED_AUDIT_APPEND_WITHOUT_STRUCTURE"
  | "INVALID_REASONING_RETENTION_ASSESSMENT"
  | "INVALID_REASONING_RETENTION_ASSESSMENT_TYPE"
  | "INVALID_REASONING_RETENTION_OUTCOME"
  | "INVALID_REASONING_RETENTION_POLICY"
  | "INVALID_REASONING_RETENTION_POLICY_STATUS"
  | "INVALID_REASONING_RETENTION_POLICY_VALIDITY"
  | "UNKNOWN_RETENTION_POLICY_WITHOUT_UNKNOWN"
  | "INVALID_REASONING_RETENTION_RULES"
  | "INVALID_REASONING_RETENTION_RULE"
  | "INVALID_REASONING_RETENTION_RULE_STATUS"
  | "INVALID_REASONING_RETENTION_TRIGGER"
  | "CUSTOM_RETENTION_TRIGGER_WITHOUT_NAME"
  | "NONCUSTOM_RETENTION_TRIGGER_WITH_CUSTOM_NAME"
  | "INVALID_REASONING_RETENTION_SCOPE"
  | "INVALID_REASONING_RETENTION_PERIOD"
  | "UNKNOWN_RETENTION_PERIOD_WITHOUT_UNKNOWN"
  | "INVALID_REASONING_RETENTION_HOLDS"
  | "INVALID_REASONING_RETENTION_HOLD"
  | "CUSTOM_RETENTION_HOLD_WITHOUT_KIND"
  | "NONCUSTOM_RETENTION_HOLD_WITH_CUSTOM_KIND"
  | "INVALID_REASONING_RETENTION_HOLD_VALIDITY"
  | "UNKNOWN_RETENTION_HOLD_WITHOUT_UNKNOWN"
  | "INVALID_REASONING_RETENTION_ASSESSMENT_OPTIONS"
  | "INVALID_REASONING_RETENTION_RESULTS"
  | "INVALID_REASONING_RETENTION_RESULT"
  | "INVALID_REASONING_RETENTION_DISPOSITION"
  | "HELD_RETENTION_RESULT_WITHOUT_HOLD"
  | "UNRESOLVED_RETENTION_WITHOUT_STRUCTURE"
  | "RETENTION_ACTION_ELIGIBLE_BEFORE_EXPIRY"
  | "INVALID_REASONING_RETENTION_PARTITION";

export interface ReasoningPlannerErrorOptions {
  readonly code:
    ReasoningPlannerErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical structural/runtime planner failure.
 */
export class ReasoningPlannerError
  extends Error {

  readonly code:
    ReasoningPlannerErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      ReasoningPlannerErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "ReasoningPlannerError";

    this.code =
      options.code;

    if (
      options.path !== undefined
    ) {
      this.path =
        options.path;
    }

    if (
      options.cause !== undefined
    ) {
      this.cause =
        options.cause;
    }
  }
}


/**
 * Construct bounded planner error.
 */
function plannerError(
  code:
    ReasoningPlannerErrorCode,

  message:
    string,

  path?:
    string,
): ReasoningPlannerError {
  return new ReasoningPlannerError({
    code,
    message,

    ...(path !== undefined
      ? {
          path,
        }
      : {}),
  });
}


/**
 * Validate runtime injection without invoking caller functions.
 *
 * Runtime functions are invoked only after planner creation.
 */
function validatePlannerRuntimeInput(
  value:
    unknown,
): asserts value is Partial<
  ReasoningPlannerRuntime
> {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_PLANNER_RUNTIME",
      "Reasoning planner runtime must be an ordinary object.",
    );
  }

  if (
    value.now !== undefined
    && typeof value.now !== "function"
  ) {
    throw plannerError(
      "INVALID_REASONING_PLANNER_RUNTIME",
      "Reasoning planner runtime now must be a function.",
    );
  }

  if (
    value.createId !== undefined
    && typeof value.createId
      !== "function"
  ) {
    throw plannerError(
      "INVALID_REASONING_PLANNER_RUNTIME",
      "Reasoning planner runtime createId must be a function.",
    );
  }
}


/**
 * Construct runtime.
 */
function createPlannerRuntime(
  input:
    Partial<
      ReasoningPlannerRuntime
    >
    | undefined,
): ReasoningPlannerRuntime {
  const runtime:
    ReasoningPlannerRuntime = {
      now:
        input?.now
        ?? (() =>
          new Date()
            .toISOString()),

      createId:
        input?.createId
        ?? (
          prefix =>
            `${prefix}_${crypto.randomUUID()}`
        ),
    };

  const now =
    runtime.now();

  validatePlannerTimestamp(
    now,
    "reasoningPlanner.runtime.now",
  );

  const id =
    runtime.createId(
      "reasoning_plan",
    );

  validatePlannerRequiredString(
    id,
    "reasoningPlanner.runtime.createId",
  );

  return Object.freeze(
    runtime,
  );
}


/**
 * Freeze validated planning policy.
 */
function freezePlannerPolicy(
  value:
    ReasoningPlannerPolicy,
): ReasoningPlannerPolicy {
  return Object.freeze({
    ...value,
  });
}


/**
 * Validate attribution.
 */
function validatePlannerAttribution(
  value:
    unknown,
): asserts value is ReasoningAttribution {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_PLAN_ATTRIBUTION",
      "Reasoning planner attribution must be an ordinary object.",
    );
  }

  validatePlannerRequiredString(
    value.observerContextId,
    "reasoningPlan.attribution.observerContextId",
  );

  for (
    const [
      name,
      item,
    ]
    of [
      [
        "operationId",
        value.operationId,
      ],
      [
        "contextId",
        value.contextId,
      ],
      [
        "reasonerId",
        value.reasonerId,
      ],
      [
        "reasonerVersion",
        value.reasonerVersion,
      ],
    ] as const
  ) {
    if (
      item !== undefined
    ) {
      validatePlannerRequiredString(
        item,
        `reasoningPlan.attribution.${name}`,
      );
    }
  }
}


/**
 * Freeze attribution.
 */
function freezePlannerAttribution(
  value:
    ReasoningAttribution,
): ReasoningAttribution {
  return Object.freeze({
    ...value,
  });
}


/**
 * Validate structural identifier/name.
 */
function validatePlannerStructuralName(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  validatePlannerRequiredString(
    value,
    path,
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_PLAN_FIELD",
      `${path} contains unsupported characters.`,
      path,
    );
  }
}


/**
 * Validate string collection.
 */
function validatePlannerStringCollection(
  value:
    unknown,

  path:
    string,
): asserts value is readonly string[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_PLAN_FIELD",
      `${path} must be an array.`,
      path,
    );
  }

  for (
    const item
    of value
  ) {
    validatePlannerRequiredString(
      item,
      path,
    );
  }

  assertUniquePlannerStrings(
    value as readonly string[],
    path,
  );
}


/**
 * Validate required string.
 */
function validatePlannerRequiredString(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  if (
    typeof value !== "string"
    || value.trim().length === 0
  ) {
    throw plannerError(
      "INVALID_REASONING_PLAN_FIELD",
      `${path} cannot be empty.`,
      path,
    );
  }
}


/**
 * Validate timestamp.
 */
function validatePlannerTimestamp(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  if (
    typeof value !== "string"
    || Number.isNaN(
      Date.parse(
        value,
      ),
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_PLAN_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


/**
 * Validate positive safe integer.
 */
function validatePlannerPositiveInteger(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isSafeInteger(
      value,
    )
    || value < 1
  ) {
    throw plannerError(
      "INVALID_REASONING_PLAN_NUMBER",
      `${path} must be a positive safe integer.`,
      path,
    );
  }
}


/**
 * Validate non-negative safe integer.
 */
function validatePlannerNonNegativeInteger(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isSafeInteger(
      value,
    )
    || value < 0
  ) {
    throw plannerError(
      "INVALID_REASONING_PLAN_NUMBER",
      `${path} must be a non-negative safe integer.`,
      path,
    );
  }
}


/**
 * Ensure strings are unique.
 */
function assertUniquePlannerStrings(
  values:
    readonly string[],

  path:
    string,
): void {
  const seen =
    new Set<string>();

  for (
    const value
    of values
  ) {
    if (
      seen.has(
        value,
      )
    ) {
      throw plannerError(
        "DUPLICATE_REASONING_PLAN_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
    );
  }
}


/**
 * Ensure numeric sequence values are unique.
 */
function assertUniquePlannerNumbers(
  values:
    readonly number[],

  path:
    string,
): void {
  const seen =
    new Set<number>();

  for (
    const value
    of values
  ) {
    if (
      seen.has(
        value,
      )
    ) {
      throw plannerError(
        "DUPLICATE_REASONING_PLAN_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
    );
  }
}


/**
 * Immutable de-duplicated strings.
 */
function uniquePlannerStrings(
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
 * Copy and freeze strings.
 */
function frozenPlannerStrings(
  values:
    readonly string[],
): readonly string[] {
  return Object.freeze([
    ...values,
  ]);
}


/**
 * Generic vocabulary membership guard.
 */
function includesPlannerString<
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
 * Ordinary-object guard.
 */
function isOrdinaryPlannerRecord(
  value:
    unknown,
): value is Record<
  string,
  any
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
 * Freeze planner-owned ordinary structure.
 */
function deepFreezePlanner<T>(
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
    deepFreezePlanner(
      child,
    );
  }

  return Object.freeze(
    value,
  );
}

/**
 * SECTION 4
 * EXECUTION BOUNDARIES
 *
 * The planner may produce an execution handoff, but it does not execute
 * actions and does not authorize them.
 *
 * This section establishes the boundary between:
 *
 *   planning state
 *       and
 *   execution eligibility
 *
 * A handoff is therefore descriptive:
 *
 *   "These declared plan steps are structurally ready for a downstream
 *    execution boundary to inspect."
 *
 * It does NOT mean:
 *
 *   "These steps are authorized to execute."
 *
 * Core execution-boundary invariants:
 *
 *   planned              != executed
 *   ready                != authorized
 *   eligible             != permitted
 *   handoff created      != handoff accepted
 *   handoff accepted     != action executed
 *   execution requested  != execution started
 *   execution started    != execution completed
 *   execution completed  != goal achieved
 *   goal achieved        != result correct
 */


/**
 * Structural discriminator for planner-to-executor handoff.
 */
export const REASONING_EXECUTION_HANDOFF_TYPE =
  "nimms-reasoning-execution-handoff" as const;


/**
 * Stable handoff identity.
 */
export type ReasoningExecutionHandoffId =
  string;


/**
 * Execution eligibility.
 *
 * This is deliberately narrower than authorization.
 */
export const REASONING_EXECUTION_ELIGIBILITY =
  Object.freeze([
    "eligible",
    "ineligible",
    "unresolved",
  ] as const);


export type ReasoningExecutionEligibility =
  typeof REASONING_EXECUTION_ELIGIBILITY[number];


/**
 * Reasons a plan or step may be structurally ineligible for handoff.
 */
export const REASONING_EXECUTION_INELIGIBILITY_REASONS =
  Object.freeze([
    "plan-not-ready",
    "plan-bounded",
    "plan-has-cycle",
    "plan-has-blocked-step",
    "plan-has-unresolved-step",
    "step-not-ready",
    "step-not-sequenced",
    "step-prerequisite-not-ready",
    "step-has-unknowns",
    "step-has-conflicts",
    "goal-unresolved",
  ] as const);


export type ReasoningExecutionIneligibilityReason =
  typeof REASONING_EXECUTION_INELIGIBILITY_REASONS[number];


/**
 * One step offered to a downstream execution boundary.
 *
 * Notice what is intentionally absent:
 *
 *   - executable code;
 *   - tool identifiers;
 *   - credentials;
 *   - permissions;
 *   - authorization tokens;
 *   - side-effect instructions;
 *   - execution status.
 *
 * The handoff contains only planning structure and lineage.
 */
export interface ReasoningExecutionCandidate {
  readonly stepId:
    ReasoningPlanStepId;

  readonly sequence:
    number;

  readonly kind:
    ReasoningPlanStepKind;

  readonly name:
    string;

  readonly description:
    string;

  readonly eligibility:
    ReasoningExecutionEligibility;

  readonly ineligibilityReasons:
    readonly ReasoningExecutionIneligibilityReason[];

  readonly prerequisiteStepIds:
    readonly ReasoningPlanStepId[];

  readonly propositionIds:
    readonly ReasoningPropositionId[];

  readonly reasoningStepIds:
    readonly ReasoningStepId[];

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
 * Canonical planner-to-executor handoff.
 *
 * This object is safe to create inside the planning layer because it
 * contains no execution mechanism.
 */
export interface ReasoningExecutionHandoff {
  readonly id:
    ReasoningExecutionHandoffId;

  readonly type:
    typeof REASONING_EXECUTION_HANDOFF_TYPE;

  readonly planId:
    ReasoningPlanId;

  readonly reasoningResultId:
    string;

  readonly eligibility:
    ReasoningExecutionEligibility;

  readonly ineligibilityReasons:
    readonly ReasoningExecutionIneligibilityReason[];

  readonly candidates:
    readonly ReasoningExecutionCandidate[];

  readonly goalIds:
    readonly string[];

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly ReasoningPropositionId[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly attribution:
    ReasoningAttribution;

  readonly createdAt:
    string;
}


/**
 * Options for constructing an execution handoff.
 *
 * Strict mode prevents a handoff from being classified globally
 * eligible when any candidate retains unknown or conflict structure.
 *
 * It still does not perform authorization.
 */
export interface CreateReasoningExecutionHandoffOptions {
  readonly requireAllStepsReady:
    boolean;

  readonly requireAllGoalsReached:
    boolean;

  readonly rejectUnknowns:
    boolean;

  readonly rejectConflicts:
    boolean;

  readonly attribution:
    ReasoningAttribution;

  readonly runtime?:
    Partial<
      ReasoningPlannerRuntime
    >;
}


/**
 * Create a planner-to-executor handoff.
 *
 * This is intentionally not named `execute`, `dispatch`, `run`, or
 * `invoke`.
 *
 * The function:
 *
 *   - inspects an immutable ReasoningPlan;
 *   - identifies sequenced ready steps;
 *   - records structural execution eligibility;
 *   - preserves planning lineage;
 *   - returns an immutable handoff.
 *
 * It does NOT:
 *
 *   - execute anything;
 *   - authorize anything;
 *   - invoke tools;
 *   - invoke services;
 *   - perform network calls;
 *   - mutate the plan.
 */
export function createReasoningExecutionHandoff(
  plan:
    ReasoningPlan,

  options:
    CreateReasoningExecutionHandoffOptions,
): ReasoningExecutionHandoff {
  assertReasoningPlan(
    plan,
  );

  validateExecutionHandoffOptions(
    options,
  );

  const runtime =
    createPlannerRuntime(
      options.runtime,
    );

  const candidates =
    Object.freeze(
      getOrderedReasoningPlanSteps(
        plan,
      ).map(
        step =>
          createExecutionCandidate(
            plan,
            step,
            options,
          ),
      ),
    );

  const reasons:
    ReasoningExecutionIneligibilityReason[] =
    [];

  if (
    plan.outcome !== "ready"
  ) {
    reasons.push(
      "plan-not-ready",
    );
  }

  if (
    plan.bounded
  ) {
    reasons.push(
      "plan-bounded",
    );
  }

  if (
    plan.cyclicStepIds.length > 0
  ) {
    reasons.push(
      "plan-has-cycle",
    );
  }

  if (
    plan.blockedStepIds.length > 0
  ) {
    reasons.push(
      "plan-has-blocked-step",
    );
  }

  if (
    plan.unresolvedStepIds.length > 0
  ) {
    reasons.push(
      "plan-has-unresolved-step",
    );
  }

  if (
    options.requireAllStepsReady
    && plan.steps.some(
      step =>
        step.status !== "ready",
    )
  ) {
    reasons.push(
      "plan-not-ready",
    );
  }

  if (
    options.requireAllGoalsReached
    && plan.goals.some(
      goal =>
        !goal.reached,
    )
  ) {
    reasons.push(
      "goal-unresolved",
    );
  }

  if (
    candidates.some(
      candidate =>
        candidate.eligibility
        !== "eligible",
    )
  ) {
    reasons.push(
      "plan-not-ready",
    );
  }

  const ineligibilityReasons =
    uniqueExecutionReasons(
      reasons,
    );

  const eligibility:
    ReasoningExecutionEligibility =
    ineligibilityReasons.length === 0
      ? "eligible"
      : (
          candidates.some(
            candidate =>
              candidate.eligibility
              === "unresolved",
          )
          || plan.unknowns.length > 0
        )
          ? "unresolved"
          : "ineligible";

  const createdAt =
    runtime.now();

  validatePlannerTimestamp(
    createdAt,
    "reasoningExecutionHandoff.createdAt",
  );

  const handoff:
    ReasoningExecutionHandoff = {
      id:
        runtime.createId(
          "reasoning_execution_handoff",
        ),

      type:
        REASONING_EXECUTION_HANDOFF_TYPE,

      planId:
        plan.id,

      reasoningResultId:
        plan.reasoningResultId,

      eligibility,

      ineligibilityReasons,

      candidates,

      goalIds:
        frozenPlannerStrings(
          plan.goals.map(
            goal =>
              goal.goalId,
          ),
        ),

      evidenceIds:
        uniquePlannerStrings(
          candidates.flatMap(
            candidate =>
              candidate.evidenceIds,
          ),
        ),

      assumptionIds:
        uniquePlannerStrings(
          candidates.flatMap(
            candidate =>
              candidate.assumptionIds,
          ),
        ),

      unknowns:
        uniquePlannerStrings([
          ...plan.unknowns,

          ...candidates.flatMap(
            candidate =>
              candidate.unknowns,
          ),
        ]),

      conflicts:
        uniquePlannerStrings([
          ...plan.conflicts,

          ...candidates.flatMap(
            candidate =>
              candidate.conflicts,
          ),
        ]),

      attribution:
        freezePlannerAttribution(
          options.attribution,
        ),

      createdAt,
    };

  assertReasoningExecutionHandoff(
    handoff,
  );

  return deepFreezePlanner(
    handoff,
  );
}


/**
 * Create one execution candidate from a plan step.
 */
function createExecutionCandidate(
  plan:
    ReasoningPlan,

  step:
    ReasoningPlanStep
      & {
        readonly sequence:
          number;
      },

  options:
    CreateReasoningExecutionHandoffOptions,
): ReasoningExecutionCandidate {
  const reasons:
    ReasoningExecutionIneligibilityReason[] =
    [];

  let unresolved =
    false;

  if (
    step.status !== "ready"
  ) {
    reasons.push(
      "step-not-ready",
    );
  }

  if (
    step.sequence === undefined
  ) {
    reasons.push(
      "step-not-sequenced",
    );
  }

  for (
    const prerequisiteId
    of step.prerequisiteStepIds
  ) {
    const prerequisite =
      plan.steps.find(
        candidate =>
          candidate.id
          === prerequisiteId,
      );

    if (
      prerequisite === undefined
      || prerequisite.status
        !== "ready"
    ) {
      reasons.push(
        "step-prerequisite-not-ready",
      );

      if (
        prerequisite === undefined
        || prerequisite.status
          === "unresolved"
        || prerequisite.status
          === "cyclic"
      ) {
        unresolved =
          true;
      }
    }
  }

  if (
    options.rejectUnknowns
    && step.unknowns.length > 0
  ) {
    reasons.push(
      "step-has-unknowns",
    );

    unresolved =
      true;
  }

  if (
    options.rejectConflicts
    && step.conflicts.length > 0
  ) {
    reasons.push(
      "step-has-conflicts",
    );
  }

  const ineligibilityReasons =
    uniqueExecutionReasons(
      reasons,
    );

  const eligibility:
    ReasoningExecutionEligibility =
    ineligibilityReasons.length === 0
      ? "eligible"
      : unresolved
        ? "unresolved"
        : "ineligible";

  return deepFreezePlanner({
    stepId:
      step.id,

    sequence:
      step.sequence,

    kind:
      step.kind,

    name:
      step.name,

    description:
      step.description,

    eligibility,

    ineligibilityReasons,

    prerequisiteStepIds:
      frozenPlannerStrings(
        step.prerequisiteStepIds,
      ),

    propositionIds:
      frozenPlannerStrings(
        step.propositionIds,
      ),

    reasoningStepIds:
      frozenPlannerStrings(
        step.propositionStepIds,
      ),

    requiredConstraintIds:
      frozenPlannerStrings(
        step.requiredConstraintIds,
      ),

    requiredDependencyIds:
      frozenPlannerStrings(
        step.requiredDependencyIds,
      ),

    evidenceIds:
      frozenPlannerStrings(
        step.evidenceIds,
      ),

    assumptionIds:
      frozenPlannerStrings(
        step.assumptionIds,
      ),

    unknowns:
      frozenPlannerStrings(
        step.unknowns,
      ),

    conflicts:
      frozenPlannerStrings(
        step.conflicts,
      ),
  });
}


/**
 * Validate an execution handoff crossing a downstream boundary.
 *
 * This validates structural eligibility only. The downstream execution
 * subsystem remains responsible for its own:
 *
 *   - authorization;
 *   - safety policy;
 *   - identity;
 *   - capabilities;
 *   - resource availability;
 *   - action contract;
 *   - execution lifecycle.
 */
export function assertReasoningExecutionHandoff(
  value:
    unknown,
): asserts value is ReasoningExecutionHandoff {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_EXECUTION_HANDOFF",
      "Reasoning execution handoff must be an ordinary object.",
    );
  }

  if (
    value.type
    !== REASONING_EXECUTION_HANDOFF_TYPE
  ) {
    throw plannerError(
      "INVALID_REASONING_EXECUTION_HANDOFF_TYPE",
      "Reasoning execution handoff has an invalid type discriminator.",
      "reasoningExecutionHandoff.type",
    );
  }

  validatePlannerRequiredString(
    value.id,
    "reasoningExecutionHandoff.id",
  );

  validatePlannerRequiredString(
    value.planId,
    "reasoningExecutionHandoff.planId",
  );

  validatePlannerRequiredString(
    value.reasoningResultId,
    "reasoningExecutionHandoff.reasoningResultId",
  );

  if (
    !isReasoningExecutionEligibility(
      value.eligibility,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_EXECUTION_ELIGIBILITY",
      "Reasoning execution handoff has invalid eligibility.",
    );
  }

  validateExecutionReasons(
    value.ineligibilityReasons,
  );

  validateExecutionCandidates(
    value.candidates,
  );

  validatePlannerStringCollection(
    value.goalIds,
    "reasoningExecutionHandoff.goalIds",
  );

  validatePlannerStringCollection(
    value.evidenceIds,
    "reasoningExecutionHandoff.evidenceIds",
  );

  validatePlannerStringCollection(
    value.assumptionIds,
    "reasoningExecutionHandoff.assumptionIds",
  );

  validatePlannerStringCollection(
    value.unknowns,
    "reasoningExecutionHandoff.unknowns",
  );

  validatePlannerStringCollection(
    value.conflicts,
    "reasoningExecutionHandoff.conflicts",
  );

  validatePlannerAttribution(
    value.attribution,
  );

  validatePlannerTimestamp(
    value.createdAt,
    "reasoningExecutionHandoff.createdAt",
  );

  if (
    value.eligibility === "eligible"
    && value.ineligibilityReasons
      .length > 0
  ) {
    throw plannerError(
      "ELIGIBLE_HANDOFF_WITH_INELIGIBILITY_REASONS",
      "Eligible execution handoff cannot contain ineligibility reasons.",
    );
  }

  if (
    value.eligibility !== "eligible"
    && value.ineligibilityReasons
      .length === 0
  ) {
    throw plannerError(
      "INELIGIBLE_HANDOFF_WITHOUT_REASON",
      "Non-eligible execution handoff requires an explicit reason.",
    );
  }
}


/**
 * Non-throwing execution-handoff guard.
 */
export function isReasoningExecutionHandoff(
  value:
    unknown,
): value is ReasoningExecutionHandoff {
  try {
    assertReasoningExecutionHandoff(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Eligibility guard.
 */
export function isReasoningExecutionEligibility(
  value:
    unknown,
): value is ReasoningExecutionEligibility {
  return includesPlannerString(
    REASONING_EXECUTION_ELIGIBILITY,
    value,
  );
}


/**
 * Ineligibility-reason guard.
 */
export function isReasoningExecutionIneligibilityReason(
  value:
    unknown,
): value is ReasoningExecutionIneligibilityReason {
  return includesPlannerString(
    REASONING_EXECUTION_INELIGIBILITY_REASONS,
    value,
  );
}


/**
 * Return whether a handoff is structurally eligible for downstream
 * inspection.
 *
 * The name deliberately says `eligible`, not `authorized`.
 */
export function isReasoningExecutionEligible(
  handoff:
    ReasoningExecutionHandoff,
): boolean {
  assertReasoningExecutionHandoff(
    handoff,
  );

  return (
    handoff.eligibility === "eligible"
    && handoff.ineligibilityReasons
      .length === 0
    && handoff.candidates.every(
      candidate =>
        candidate.eligibility
        === "eligible",
    )
  );
}


/**
 * Return one candidate by plan-step identity.
 */
export function getReasoningExecutionCandidate(
  handoff:
    ReasoningExecutionHandoff,

  stepId:
    ReasoningPlanStepId,
): ReasoningExecutionCandidate
  | undefined {
  assertReasoningExecutionHandoff(
    handoff,
  );

  validatePlannerRequiredString(
    stepId,
    "stepId",
  );

  return handoff.candidates.find(
    candidate =>
      candidate.stepId === stepId,
  );
}


/**
 * Validate handoff construction options.
 */
function validateExecutionHandoffOptions(
  value:
    unknown,
): asserts value is CreateReasoningExecutionHandoffOptions {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_EXECUTION_HANDOFF_OPTIONS",
      "Reasoning execution handoff options must be an ordinary object.",
    );
  }

  for (
    const [
      name,
      flag,
    ]
    of [
      [
        "requireAllStepsReady",
        value.requireAllStepsReady,
      ],
      [
        "requireAllGoalsReached",
        value.requireAllGoalsReached,
      ],
      [
        "rejectUnknowns",
        value.rejectUnknowns,
      ],
      [
        "rejectConflicts",
        value.rejectConflicts,
      ],
    ] as const
  ) {
    if (
      typeof flag !== "boolean"
    ) {
      throw plannerError(
        "INVALID_REASONING_EXECUTION_HANDOFF_OPTIONS",
        `${name} must be boolean.`,
      );
    }
  }

  validatePlannerAttribution(
    value.attribution,
  );

  if (
    value.runtime !== undefined
  ) {
    validatePlannerRuntimeInput(
      value.runtime,
    );
  }
}


/**
 * Validate candidate collection.
 */
function validateExecutionCandidates(
  value:
    unknown,
): asserts value is readonly ReasoningExecutionCandidate[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_EXECUTION_CANDIDATES",
      "Reasoning execution candidates must be an array.",
    );
  }

  const stepIds:
    string[] = [];

  const sequences:
    number[] = [];

  for (
    const candidate
    of value
  ) {
    if (
      !isOrdinaryPlannerRecord(
        candidate,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_EXECUTION_CANDIDATE",
        "Reasoning execution candidate must be an ordinary object.",
      );
    }

    validatePlannerRequiredString(
      candidate.stepId,
      "reasoningExecutionCandidate.stepId",
    );

    validatePlannerPositiveInteger(
      candidate.sequence,
      "reasoningExecutionCandidate.sequence",
    );

    if (
      !isReasoningPlanStepKind(
        candidate.kind,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_PLAN_STEP_KIND",
        "Execution candidate has an unsupported plan-step kind.",
      );
    }

    validatePlannerRequiredString(
      candidate.name,
      "reasoningExecutionCandidate.name",
    );

    validatePlannerRequiredString(
      candidate.description,
      "reasoningExecutionCandidate.description",
    );

    if (
      !isReasoningExecutionEligibility(
        candidate.eligibility,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_EXECUTION_ELIGIBILITY",
        "Execution candidate has invalid eligibility.",
      );
    }

    validateExecutionReasons(
      candidate.ineligibilityReasons,
    );

    validatePlannerStringCollection(
      candidate.prerequisiteStepIds,
      "reasoningExecutionCandidate.prerequisiteStepIds",
    );

    validatePlannerStringCollection(
      candidate.propositionIds,
      "reasoningExecutionCandidate.propositionIds",
    );

    validatePlannerStringCollection(
      candidate.reasoningStepIds,
      "reasoningExecutionCandidate.reasoningStepIds",
    );

    validatePlannerStringCollection(
      candidate.requiredConstraintIds,
      "reasoningExecutionCandidate.requiredConstraintIds",
    );

    validatePlannerStringCollection(
      candidate.requiredDependencyIds,
      "reasoningExecutionCandidate.requiredDependencyIds",
    );

    validatePlannerStringCollection(
      candidate.evidenceIds,
      "reasoningExecutionCandidate.evidenceIds",
    );

    validatePlannerStringCollection(
      candidate.assumptionIds,
      "reasoningExecutionCandidate.assumptionIds",
    );

    validatePlannerStringCollection(
      candidate.unknowns,
      "reasoningExecutionCandidate.unknowns",
    );

    validatePlannerStringCollection(
      candidate.conflicts,
      "reasoningExecutionCandidate.conflicts",
    );

    if (
      candidate.eligibility
      === "eligible"
      && candidate
        .ineligibilityReasons
        .length > 0
    ) {
      throw plannerError(
        "ELIGIBLE_CANDIDATE_WITH_INELIGIBILITY_REASONS",
        "Eligible execution candidate cannot contain ineligibility reasons.",
      );
    }

    if (
      candidate.eligibility
      !== "eligible"
      && candidate
        .ineligibilityReasons
        .length === 0
    ) {
      throw plannerError(
        "INELIGIBLE_CANDIDATE_WITHOUT_REASON",
        "Non-eligible execution candidate requires an explicit reason.",
      );
    }

    stepIds.push(
      candidate.stepId as string,
    );

    sequences.push(
      candidate.sequence as number,
    );
  }

  assertUniquePlannerStrings(
    stepIds,
    "reasoningExecutionHandoff.candidates",
  );

  assertUniquePlannerNumbers(
    sequences,
    "reasoningExecutionHandoff.candidateSequences",
  );
}


/**
 * Validate execution ineligibility reason collection.
 */
function validateExecutionReasons(
  value:
    unknown,
): asserts value is readonly ReasoningExecutionIneligibilityReason[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_EXECUTION_REASONS",
      "Execution ineligibility reasons must be an array.",
    );
  }

  for (
    const reason
    of value
  ) {
    if (
      !isReasoningExecutionIneligibilityReason(
        reason,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_EXECUTION_REASON",
        "Execution handoff contains an unsupported ineligibility reason.",
      );
    }
  }

  assertUniquePlannerStrings(
    value as readonly string[],
    "reasoningExecutionHandoff.ineligibilityReasons",
  );
}


/**
 * Deduplicate execution reasons while preserving declaration order.
 */
function uniqueExecutionReasons(
  values:
    readonly ReasoningExecutionIneligibilityReason[],
): readonly ReasoningExecutionIneligibilityReason[] {
  return Object.freeze([
    ...new Set(
      values,
    ),
  ]);
}


/**
 * Section 4 extends the existing planner error vocabulary.
 *
 * Add these members to ReasoningPlannerErrorCode declared in Section 3:
 *
 *   | "INVALID_REASONING_EXECUTION_HANDOFF_OPTIONS"
 *   | "INVALID_REASONING_EXECUTION_HANDOFF"
 *   | "INVALID_REASONING_EXECUTION_HANDOFF_TYPE"
 *   | "INVALID_REASONING_EXECUTION_ELIGIBILITY"
 *   | "INVALID_REASONING_EXECUTION_CANDIDATES"
 *   | "INVALID_REASONING_EXECUTION_CANDIDATE"
 *   | "INVALID_REASONING_EXECUTION_REASONS"
 *   | "INVALID_REASONING_EXECUTION_REASON"
 *   | "ELIGIBLE_HANDOFF_WITH_INELIGIBILITY_REASONS"
 *   | "INELIGIBLE_HANDOFF_WITHOUT_REASON"
 *   | "ELIGIBLE_CANDIDATE_WITH_INELIGIBILITY_REASONS"
 *   | "INELIGIBLE_CANDIDATE_WITHOUT_REASON"
 */

/**
 * SECTION 5
 * AUTHORIZATION BOUNDARY
 *
 * Authorization is evaluated after structural execution eligibility and
 * before any downstream executor may consider side effects.
 *
 * This section records authorization decisions. It does not grant
 * authority by itself.
 *
 * The planner may therefore represent:
 *
 *   - what action boundary is being considered;
 *   - which subject is requesting authorization;
 *   - which explicit authorization requirements apply;
 *   - which externally supplied decisions satisfy those requirements;
 *   - whether authorization is structurally satisfied, denied, or
 *     unresolved.
 *
 * It does NOT:
 *
 *   - authenticate identities;
 *   - issue credentials;
 *   - issue tokens;
 *   - grant permissions;
 *   - evaluate IAM policy;
 *   - contact an authorization provider;
 *   - infer authorization from role names;
 *   - infer authorization from prior execution;
 *   - infer authorization from plan readiness;
 *   - execute actions.
 *
 * Core authorization invariants:
 *
 *   identity claimed         != identity authenticated
 *   authenticated            != authorized
 *   role declared            != permission granted
 *   requirement declared     != requirement satisfied
 *   authorization requested  != authorization approved
 *   authorization approved   != execution required
 *   execution eligible       != authorized
 *   authorized               != safe
 *   authorized               != correct
 *   denied                   != impossible
 *   unresolved               != denied
 */


/**
 * Structural discriminator.
 */
export const REASONING_AUTHORIZATION_ASSESSMENT_TYPE =
  "nimms-reasoning-authorization-assessment" as const;


/**
 * Stable authorization identities.
 */
export type ReasoningAuthorizationRequirementId =
  string;


export type ReasoningAuthorizationDecisionId =
  string;


export type ReasoningAuthorizationAssessmentId =
  string;


/**
 * Authorization requirement kinds.
 *
 * These describe why explicit authorization is required. They do not
 * implement the corresponding authorization mechanism.
 */
export const REASONING_AUTHORIZATION_REQUIREMENT_KINDS =
  Object.freeze([
    "identity",
    "permission",
    "role",
    "policy",
    "consent",
    "approval",
    "resource-access",
    "delegation",
    "custom",
  ] as const);


export type ReasoningAuthorizationRequirementKind =
  typeof REASONING_AUTHORIZATION_REQUIREMENT_KINDS[number];


/**
 * Externally supplied authorization decisions.
 */
export const REASONING_AUTHORIZATION_DECISIONS =
  Object.freeze([
    "approved",
    "denied",
    "unresolved",
  ] as const);


export type ReasoningAuthorizationDecision =
  typeof REASONING_AUTHORIZATION_DECISIONS[number];


/**
 * Authorization assessment outcome.
 *
 * `authorized`
 *     Every required authorization decision is explicitly approved.
 *
 * `denied`
 *     At least one required authorization decision is explicitly denied.
 *
 * `unresolved`
 *     No requirement is denied, but one or more required decisions are
 *     missing or unresolved.
 *
 * `not-required`
 *     No authorization requirements were declared for the candidate.
 */
export const REASONING_AUTHORIZATION_OUTCOMES =
  Object.freeze([
    "authorized",
    "denied",
    "unresolved",
    "not-required",
  ] as const);


export type ReasoningAuthorizationOutcome =
  typeof REASONING_AUTHORIZATION_OUTCOMES[number];


/**
 * Identity reference.
 *
 * This is an opaque attributed identifier. The planner does not
 * authenticate it.
 */
export interface ReasoningAuthorizationSubject {
  readonly id:
    string;

  readonly kind:
    "user"
    | "service"
    | "agent"
    | "process"
    | "device"
    | "external"
    | "unknown";

  readonly providerId?:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];
}


/**
 * One authorization requirement applying to one plan step.
 *
 * `resourceReference` and `actionReference` are opaque structural
 * references. They are deliberately not executable commands.
 */
export interface ReasoningAuthorizationRequirement {
  readonly id:
    ReasoningAuthorizationRequirementId;

  readonly stepId:
    ReasoningPlanStepId;

  readonly kind:
    ReasoningAuthorizationRequirementKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly resourceReference?:
    string;

  readonly actionReference?:
    string;

  readonly authorityReference?:
    string;

  readonly description:
    string;

  readonly rationale:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * One authorization decision supplied by an external authorization
 * boundary.
 *
 * The planner does not create approval decisions. It merely validates
 * and relates supplied decisions to declared requirements.
 */
export interface ReasoningAuthorizationDecisionRecord {
  readonly id:
    ReasoningAuthorizationDecisionId;

  readonly requirementId:
    ReasoningAuthorizationRequirementId;

  readonly subjectId:
    string;

  readonly decision:
    ReasoningAuthorizationDecision;

  readonly authorityReference:
    string;

  readonly reason:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly decidedAt:
    string;
}


/**
 * Authorization context supplied alongside the execution handoff.
 */
export interface ReasoningAuthorizationContext {
  readonly subject:
    ReasoningAuthorizationSubject;

  readonly requirements:
    readonly ReasoningAuthorizationRequirement[];

  readonly decisions:
    readonly ReasoningAuthorizationDecisionRecord[];
}


/**
 * Authorization result for one execution candidate.
 */
export interface ReasoningStepAuthorizationResult {
  readonly stepId:
    ReasoningPlanStepId;

  readonly executionEligibility:
    ReasoningExecutionEligibility;

  readonly outcome:
    ReasoningAuthorizationOutcome;

  readonly subjectId:
    string;

  readonly requirementIds:
    readonly ReasoningAuthorizationRequirementId[];

  readonly approvedRequirementIds:
    readonly ReasoningAuthorizationRequirementId[];

  readonly deniedRequirementIds:
    readonly ReasoningAuthorizationRequirementId[];

  readonly unresolvedRequirementIds:
    readonly ReasoningAuthorizationRequirementId[];

  readonly decisionIds:
    readonly ReasoningAuthorizationDecisionId[];

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Canonical authorization assessment.
 *
 * An authorization assessment is still not an execution request.
 */
export interface ReasoningAuthorizationAssessment {
  readonly id:
    ReasoningAuthorizationAssessmentId;

  readonly type:
    typeof REASONING_AUTHORIZATION_ASSESSMENT_TYPE;

  readonly handoffId:
    ReasoningExecutionHandoffId;

  readonly planId:
    ReasoningPlanId;

  readonly reasoningResultId:
    string;

  readonly subject:
    ReasoningAuthorizationSubject;

  readonly outcome:
    ReasoningAuthorizationOutcome;

  readonly results:
    readonly ReasoningStepAuthorizationResult[];

  readonly authorizedStepIds:
    readonly ReasoningPlanStepId[];

  readonly deniedStepIds:
    readonly ReasoningPlanStepId[];

  readonly unresolvedStepIds:
    readonly ReasoningPlanStepId[];

  readonly notRequiredStepIds:
    readonly ReasoningPlanStepId[];

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly attribution:
    ReasoningAttribution;

  readonly assessedAt:
    string;
}


/**
 * Authorization-assessment construction options.
 */
export interface CreateReasoningAuthorizationAssessmentOptions {
  readonly attribution:
    ReasoningAttribution;

  readonly runtime?:
    Partial<
      ReasoningPlannerRuntime
    >;
}


/**
 * Assess externally supplied authorization decisions against an
 * execution handoff.
 *
 * This function cannot manufacture authorization.
 */
export function createReasoningAuthorizationAssessment(
  handoff:
    ReasoningExecutionHandoff,

  context:
    ReasoningAuthorizationContext,

  options:
    CreateReasoningAuthorizationAssessmentOptions,
): ReasoningAuthorizationAssessment {
  assertReasoningExecutionHandoff(
    handoff,
  );

  validateAuthorizationContext(
    context,
  );

  validateAuthorizationAssessmentOptions(
    options,
  );

  validateAuthorizationReferences(
    handoff,
    context,
  );

  const runtime =
    createPlannerRuntime(
      options.runtime,
    );

  const assessedAt =
    runtime.now();

  validatePlannerTimestamp(
    assessedAt,
    "reasoningAuthorizationAssessment.assessedAt",
  );

  const results =
    Object.freeze(
      handoff.candidates.map(
        candidate =>
          assessCandidateAuthorization(
            candidate,
            context,
          ),
      ),
    );

  const authorizedStepIds =
    selectAuthorizedStepIds(
      results,
      "authorized",
    );

  const deniedStepIds =
    selectAuthorizedStepIds(
      results,
      "denied",
    );

  const unresolvedStepIds =
    selectAuthorizedStepIds(
      results,
      "unresolved",
    );

  const notRequiredStepIds =
    selectAuthorizedStepIds(
      results,
      "not-required",
    );

  const outcome =
    determineAuthorizationOutcome(
      results,
    );

  const assessment:
    ReasoningAuthorizationAssessment = {
      id:
        runtime.createId(
          "reasoning_authorization_assessment",
        ),

      type:
        REASONING_AUTHORIZATION_ASSESSMENT_TYPE,

      handoffId:
        handoff.id,

      planId:
        handoff.planId,

      reasoningResultId:
        handoff.reasoningResultId,

      subject:
        freezeAuthorizationSubject(
          context.subject,
        ),

      outcome,

      results,

      authorizedStepIds,

      deniedStepIds,

      unresolvedStepIds,

      notRequiredStepIds,

      evidenceIds:
        uniquePlannerStrings([
          ...context.subject.evidenceIds,

          ...results.flatMap(
            result =>
              result.evidenceIds,
          ),
        ]),

      unknowns:
        uniquePlannerStrings([
          ...context.subject.unknowns,

          ...results.flatMap(
            result =>
              result.unknowns,
          ),
        ]),

      conflicts:
        uniquePlannerStrings(
          results.flatMap(
            result =>
              result.conflicts,
          ),
        ),

      attribution:
        freezePlannerAttribution(
          options.attribution,
        ),

      assessedAt,
    };

  assertReasoningAuthorizationAssessment(
    assessment,
  );

  return deepFreezePlanner(
    assessment,
  );
}


/**
 * Assess authorization for one structurally eligible execution
 * candidate.
 *
 * Structural ineligibility is never converted into authorization.
 */
function assessCandidateAuthorization(
  candidate:
    ReasoningExecutionCandidate,

  context:
    ReasoningAuthorizationContext,
): ReasoningStepAuthorizationResult {
  const requirements =
    context.requirements.filter(
      requirement =>
        requirement.stepId
        === candidate.stepId,
    );

  if (
    candidate.eligibility
    !== "eligible"
  ) {
    return deepFreezePlanner({
      stepId:
        candidate.stepId,

      executionEligibility:
        candidate.eligibility,

      outcome:
        "unresolved",

      subjectId:
        context.subject.id,

      requirementIds:
        frozenPlannerStrings(
          requirements.map(
            requirement =>
              requirement.id,
          ),
        ),

      approvedRequirementIds:
        Object.freeze([]),

      deniedRequirementIds:
        Object.freeze([]),

      unresolvedRequirementIds:
        frozenPlannerStrings(
          requirements.map(
            requirement =>
              requirement.id,
          ),
        ),

      decisionIds:
        Object.freeze([]),

      evidenceIds:
        uniquePlannerStrings([
          ...candidate.evidenceIds,
          ...requirements.flatMap(
            requirement =>
              requirement.evidenceIds,
          ),
        ]),

      unknowns:
        uniquePlannerStrings([
          ...candidate.unknowns,
          "Execution candidate is not structurally eligible for authorization assessment.",
        ]),

      conflicts:
        uniquePlannerStrings([
          ...candidate.conflicts,

          ...requirements.flatMap(
            requirement =>
              requirement.conflicts,
          ),
        ]),
    });
  }

  if (
    requirements.length === 0
  ) {
    return deepFreezePlanner({
      stepId:
        candidate.stepId,

      executionEligibility:
        candidate.eligibility,

      outcome:
        "not-required",

      subjectId:
        context.subject.id,

      requirementIds:
        Object.freeze([]),

      approvedRequirementIds:
        Object.freeze([]),

      deniedRequirementIds:
        Object.freeze([]),

      unresolvedRequirementIds:
        Object.freeze([]),

      decisionIds:
        Object.freeze([]),

      evidenceIds:
        candidate.evidenceIds,

      unknowns:
        candidate.unknowns,

      conflicts:
        candidate.conflicts,
    });
  }

  const approved:
    ReasoningAuthorizationRequirementId[] =
    [];

  const denied:
    ReasoningAuthorizationRequirementId[] =
    [];

  const unresolved:
    ReasoningAuthorizationRequirementId[] =
    [];

  const decisionIds:
    ReasoningAuthorizationDecisionId[] =
    [];

  const evidenceIds:
    string[] = [
      ...candidate.evidenceIds,
    ];

  const unknowns:
    string[] = [
      ...candidate.unknowns,
    ];

  const conflicts:
    string[] = [
      ...candidate.conflicts,
    ];

  for (
    const requirement
    of requirements
  ) {
    evidenceIds.push(
      ...requirement.evidenceIds,
    );

    unknowns.push(
      ...requirement.unknowns,
    );

    conflicts.push(
      ...requirement.conflicts,
    );

    const decisions =
      context.decisions.filter(
        decision =>
          decision.requirementId
            === requirement.id
          && decision.subjectId
            === context.subject.id,
      );

    if (
      decisions.length === 0
    ) {
      unresolved.push(
        requirement.id,
      );

      unknowns.push(
        `Authorization requirement ${requirement.id} has no supplied decision.`,
      );

      continue;
    }

    decisionIds.push(
      ...decisions.map(
        decision =>
          decision.id,
      ),
    );

    evidenceIds.push(
      ...decisions.flatMap(
        decision =>
          decision.evidenceIds,
      ),
    );

    unknowns.push(
      ...decisions.flatMap(
        decision =>
          decision.unknowns,
      ),
    );

    conflicts.push(
      ...decisions.flatMap(
        decision =>
          decision.conflicts,
      ),
    );

    const decisionKinds =
      new Set(
        decisions.map(
          decision =>
            decision.decision,
        ),
      );

    if (
      decisionKinds.size > 1
    ) {
      unresolved.push(
        requirement.id,
      );

      conflicts.push(
        `Authorization requirement ${requirement.id} has conflicting supplied decisions.`,
      );

      continue;
    }

    const decision =
  decisions[0];

if (decision === undefined) {
  unresolved.push(requirement.id);
  unknowns.push(
    `Authorization requirement ${requirement.id} has no supplied decision.`,
  );
  continue;
}

    if (
      decision.decision === "approved"
    ) {
      approved.push(
        requirement.id,
      );
    } else if (
      decision.decision === "denied"
    ) {
      denied.push(
        requirement.id,
      );
    } else {
      unresolved.push(
        requirement.id,
      );
    }
  }

  const outcome:
    ReasoningAuthorizationOutcome =
    denied.length > 0
      ? "denied"
      : unresolved.length > 0
        ? "unresolved"
        : "authorized";

  return deepFreezePlanner({
    stepId:
      candidate.stepId,

    executionEligibility:
      candidate.eligibility,

    outcome,

    subjectId:
      context.subject.id,

    requirementIds:
      frozenPlannerStrings(
        requirements.map(
          requirement =>
            requirement.id,
        ),
      ),

    approvedRequirementIds:
      uniquePlannerStrings(
        approved,
      ),

    deniedRequirementIds:
      uniquePlannerStrings(
        denied,
      ),

    unresolvedRequirementIds:
      uniquePlannerStrings(
        unresolved,
      ),

    decisionIds:
      uniquePlannerStrings(
        decisionIds,
      ),

    evidenceIds:
      uniquePlannerStrings(
        evidenceIds,
      ),

    unknowns:
      uniquePlannerStrings(
        unknowns,
      ),

    conflicts:
      uniquePlannerStrings(
        conflicts,
      ),
  });
}


/**
 * Validate an authorization assessment crossing a downstream boundary.
 */
export function assertReasoningAuthorizationAssessment(
  value:
    unknown,
): asserts value is ReasoningAuthorizationAssessment {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_AUTHORIZATION_ASSESSMENT",
      "Reasoning authorization assessment must be an ordinary object.",
    );
  }

  if (
    value.type
    !== REASONING_AUTHORIZATION_ASSESSMENT_TYPE
  ) {
    throw plannerError(
      "INVALID_REASONING_AUTHORIZATION_ASSESSMENT_TYPE",
      "Authorization assessment has an invalid type discriminator.",
    );
  }

  validatePlannerRequiredString(
    value.id,
    "reasoningAuthorizationAssessment.id",
  );

  validatePlannerRequiredString(
    value.handoffId,
    "reasoningAuthorizationAssessment.handoffId",
  );

  validatePlannerRequiredString(
    value.planId,
    "reasoningAuthorizationAssessment.planId",
  );

  validatePlannerRequiredString(
    value.reasoningResultId,
    "reasoningAuthorizationAssessment.reasoningResultId",
  );

  validateAuthorizationSubject(
    value.subject,
  );

  if (
    !isReasoningAuthorizationOutcome(
      value.outcome,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_AUTHORIZATION_OUTCOME",
      "Authorization assessment has an unsupported outcome.",
    );
  }

  validateAuthorizationResults(
    value.results,
  );

  validatePlannerStringCollection(
    value.authorizedStepIds,
    "reasoningAuthorizationAssessment.authorizedStepIds",
  );

  validatePlannerStringCollection(
    value.deniedStepIds,
    "reasoningAuthorizationAssessment.deniedStepIds",
  );

  validatePlannerStringCollection(
    value.unresolvedStepIds,
    "reasoningAuthorizationAssessment.unresolvedStepIds",
  );

  validatePlannerStringCollection(
    value.notRequiredStepIds,
    "reasoningAuthorizationAssessment.notRequiredStepIds",
  );

  validatePlannerStringCollection(
    value.evidenceIds,
    "reasoningAuthorizationAssessment.evidenceIds",
  );

  validatePlannerStringCollection(
    value.unknowns,
    "reasoningAuthorizationAssessment.unknowns",
  );

  validatePlannerStringCollection(
    value.conflicts,
    "reasoningAuthorizationAssessment.conflicts",
  );

  validatePlannerAttribution(
    value.attribution,
  );

  validatePlannerTimestamp(
    value.assessedAt,
    "reasoningAuthorizationAssessment.assessedAt",
  );

  validateAuthorizationAssessmentSemantics(
    value as unknown as
      ReasoningAuthorizationAssessment,
  );
}


/**
 * Non-throwing authorization-assessment guard.
 */
export function isReasoningAuthorizationAssessment(
  value:
    unknown,
): value is ReasoningAuthorizationAssessment {
  try {
    assertReasoningAuthorizationAssessment(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Authorization vocabulary guards.
 */
export function isReasoningAuthorizationRequirementKind(
  value:
    unknown,
): value is ReasoningAuthorizationRequirementKind {
  return includesPlannerString(
    REASONING_AUTHORIZATION_REQUIREMENT_KINDS,
    value,
  );
}


export function isReasoningAuthorizationDecision(
  value:
    unknown,
): value is ReasoningAuthorizationDecision {
  return includesPlannerString(
    REASONING_AUTHORIZATION_DECISIONS,
    value,
  );
}


export function isReasoningAuthorizationOutcome(
  value:
    unknown,
): value is ReasoningAuthorizationOutcome {
  return includesPlannerString(
    REASONING_AUTHORIZATION_OUTCOMES,
    value,
  );
}


/**
 * Return whether a specific plan step is explicitly authorized.
 *
 * `not-required` is intentionally not equivalent to `authorized`.
 */
export function isReasoningStepAuthorized(
  assessment:
    ReasoningAuthorizationAssessment,

  stepId:
    ReasoningPlanStepId,
): boolean {
  assertReasoningAuthorizationAssessment(
    assessment,
  );

  validatePlannerRequiredString(
    stepId,
    "stepId",
  );

  return assessment.results.some(
    result =>
      result.stepId === stepId
      && result.outcome
        === "authorized",
  );
}


/**
 * Return one authorization result.
 */
export function getReasoningStepAuthorization(
  assessment:
    ReasoningAuthorizationAssessment,

  stepId:
    ReasoningPlanStepId,
): ReasoningStepAuthorizationResult
  | undefined {
  assertReasoningAuthorizationAssessment(
    assessment,
  );

  validatePlannerRequiredString(
    stepId,
    "stepId",
  );

  return assessment.results.find(
    result =>
      result.stepId === stepId,
  );
}


/**
 * Return whether unresolved authorization remains.
 */
export function hasUnresolvedReasoningAuthorization(
  assessment:
    ReasoningAuthorizationAssessment,
): boolean {
  assertReasoningAuthorizationAssessment(
    assessment,
  );

  return (
    assessment.outcome === "unresolved"
    || assessment.unresolvedStepIds
      .length > 0
    || assessment.unknowns.length > 0
    || assessment.conflicts.length > 0
  );
}


/**
 * Return whether any authorization was explicitly denied.
 */
export function hasDeniedReasoningAuthorization(
  assessment:
    ReasoningAuthorizationAssessment,
): boolean {
  assertReasoningAuthorizationAssessment(
    assessment,
  );

  return assessment.deniedStepIds
    .length > 0;
}


/**
 * Determine aggregate authorization outcome.
 */
function determineAuthorizationOutcome(
  results:
    readonly ReasoningStepAuthorizationResult[],
): ReasoningAuthorizationOutcome {
  if (
    results.some(
      result =>
        result.outcome === "denied",
    )
  ) {
    return "denied";
  }

  if (
    results.some(
      result =>
        result.outcome
        === "unresolved",
    )
  ) {
    return "unresolved";
  }

  if (
    results.length === 0
    || results.every(
      result =>
        result.outcome
        === "not-required",
    )
  ) {
    return "not-required";
  }

  return "authorized";
}


/**
 * Select step IDs by authorization outcome.
 */
function selectAuthorizedStepIds(
  results:
    readonly ReasoningStepAuthorizationResult[],

  outcome:
    ReasoningAuthorizationOutcome,
): readonly ReasoningPlanStepId[] {
  return frozenPlannerStrings(
    results
      .filter(
        result =>
          result.outcome === outcome,
      )
      .map(
        result =>
          result.stepId,
      ),
  );
}


/**
 * Validate authorization context.
 */
function validateAuthorizationContext(
  value:
    unknown,
): asserts value is ReasoningAuthorizationContext {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_AUTHORIZATION_CONTEXT",
      "Authorization context must be an ordinary object.",
    );
  }

  validateAuthorizationSubject(
    value.subject,
  );

  validateAuthorizationRequirements(
    value.requirements,
  );

  validateAuthorizationDecisionRecords(
    value.decisions,
  );
}


/**
 * Validate authorization subject.
 */
function validateAuthorizationSubject(
  value:
    unknown,
): asserts value is ReasoningAuthorizationSubject {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_AUTHORIZATION_SUBJECT",
      "Authorization subject must be an ordinary object.",
    );
  }

  validatePlannerRequiredString(
    value.id,
    "reasoningAuthorizationSubject.id",
  );

  if (
    value.kind !== "user"
    && value.kind !== "service"
    && value.kind !== "agent"
    && value.kind !== "process"
    && value.kind !== "device"
    && value.kind !== "external"
    && value.kind !== "unknown"
  ) {
    throw plannerError(
      "INVALID_REASONING_AUTHORIZATION_SUBJECT",
      "Authorization subject has an unsupported kind.",
    );
  }

  if (
    value.providerId !== undefined
  ) {
    validatePlannerRequiredString(
      value.providerId,
      "reasoningAuthorizationSubject.providerId",
    );
  }

  validatePlannerStringCollection(
    value.evidenceIds,
    "reasoningAuthorizationSubject.evidenceIds",
  );

  validatePlannerStringCollection(
    value.unknowns,
    "reasoningAuthorizationSubject.unknowns",
  );

  if (
    value.kind === "unknown"
    && value.unknowns.length === 0
  ) {
    throw plannerError(
      "UNKNOWN_AUTHORIZATION_SUBJECT_WITHOUT_UNKNOWN",
      "Unknown authorization subject requires explicit unknown structure.",
    );
  }
}


/**
 * Validate requirements.
 */
function validateAuthorizationRequirements(
  value:
    unknown,
): asserts value is readonly ReasoningAuthorizationRequirement[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_AUTHORIZATION_REQUIREMENTS",
      "Authorization requirements must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const requirement
    of value
  ) {
    if (
      !isOrdinaryPlannerRecord(
        requirement,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_AUTHORIZATION_REQUIREMENT",
        "Authorization requirement must be an ordinary object.",
      );
    }

    validatePlannerRequiredString(
      requirement.id,
      "reasoningAuthorizationRequirement.id",
    );

    validatePlannerRequiredString(
      requirement.stepId,
      "reasoningAuthorizationRequirement.stepId",
    );

    if (
      !isReasoningAuthorizationRequirementKind(
        requirement.kind,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_AUTHORIZATION_REQUIREMENT_KIND",
        "Authorization requirement has an unsupported kind.",
      );
    }

    if (
      requirement.customKind !== undefined
    ) {
      validatePlannerStructuralName(
        requirement.customKind,
        "reasoningAuthorizationRequirement.customKind",
      );
    }

    if (
      requirement.kind === "custom"
      && requirement.customKind
        === undefined
    ) {
      throw plannerError(
        "CUSTOM_AUTHORIZATION_REQUIREMENT_WITHOUT_KIND",
        "Custom authorization requirement requires customKind.",
      );
    }

    if (
      requirement.kind !== "custom"
      && requirement.customKind
        !== undefined
    ) {
      throw plannerError(
        "NONCUSTOM_AUTHORIZATION_REQUIREMENT_WITH_CUSTOM_KIND",
        "Only custom authorization requirements may declare customKind.",
      );
    }

    for (
      const [
        name,
        item,
      ]
      of [
        [
          "resourceReference",
          requirement.resourceReference,
        ],
        [
          "actionReference",
          requirement.actionReference,
        ],
        [
          "authorityReference",
          requirement.authorityReference,
        ],
      ] as const
    ) {
      if (
        item !== undefined
      ) {
        validatePlannerRequiredString(
          item,
          `reasoningAuthorizationRequirement.${name}`,
        );
      }
    }

    validatePlannerRequiredString(
      requirement.description,
      "reasoningAuthorizationRequirement.description",
    );

    validatePlannerRequiredString(
      requirement.rationale,
      "reasoningAuthorizationRequirement.rationale",
    );

    validatePlannerStringCollection(
      requirement.evidenceIds,
      "reasoningAuthorizationRequirement.evidenceIds",
    );

    validatePlannerStringCollection(
      requirement.unknowns,
      "reasoningAuthorizationRequirement.unknowns",
    );

    validatePlannerStringCollection(
      requirement.conflicts,
      "reasoningAuthorizationRequirement.conflicts",
    );

    ids.push(
      requirement.id as string,
    );
  }

  assertUniquePlannerStrings(
    ids,
    "reasoningAuthorizationContext.requirements",
  );
}


/**
 * Validate externally supplied authorization decisions.
 */
function validateAuthorizationDecisionRecords(
  value:
    unknown,
): asserts value is readonly ReasoningAuthorizationDecisionRecord[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_AUTHORIZATION_DECISIONS",
      "Authorization decisions must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const decision
    of value
  ) {
    if (
      !isOrdinaryPlannerRecord(
        decision,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_AUTHORIZATION_DECISION",
        "Authorization decision must be an ordinary object.",
      );
    }

    validatePlannerRequiredString(
      decision.id,
      "reasoningAuthorizationDecision.id",
    );

    validatePlannerRequiredString(
      decision.requirementId,
      "reasoningAuthorizationDecision.requirementId",
    );

    validatePlannerRequiredString(
      decision.subjectId,
      "reasoningAuthorizationDecision.subjectId",
    );

    if (
      !isReasoningAuthorizationDecision(
        decision.decision,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_AUTHORIZATION_DECISION",
        "Authorization decision contains an unsupported value.",
      );
    }

    validatePlannerRequiredString(
      decision.authorityReference,
      "reasoningAuthorizationDecision.authorityReference",
    );

    validatePlannerRequiredString(
      decision.reason,
      "reasoningAuthorizationDecision.reason",
    );

    validatePlannerStringCollection(
      decision.evidenceIds,
      "reasoningAuthorizationDecision.evidenceIds",
    );

    validatePlannerStringCollection(
      decision.unknowns,
      "reasoningAuthorizationDecision.unknowns",
    );

    validatePlannerStringCollection(
      decision.conflicts,
      "reasoningAuthorizationDecision.conflicts",
    );

    validatePlannerTimestamp(
      decision.decidedAt,
      "reasoningAuthorizationDecision.decidedAt",
    );

    if (
      decision.decision === "unresolved"
      && decision.unknowns.length === 0
      && decision.conflicts.length === 0
    ) {
      throw plannerError(
        "UNRESOLVED_AUTHORIZATION_DECISION_WITHOUT_STRUCTURE",
        "Unresolved authorization decision requires an unknown or conflict.",
      );
    }

    ids.push(
      decision.id as string,
    );
  }

  assertUniquePlannerStrings(
    ids,
    "reasoningAuthorizationContext.decisions",
  );
}


/**
 * Validate relationships among the handoff, requirements, and decisions.
 */
function validateAuthorizationReferences(
  handoff:
    ReasoningExecutionHandoff,

  context:
    ReasoningAuthorizationContext,
): void {
  const candidateStepIds =
    new Set(
      handoff.candidates.map(
        candidate =>
          candidate.stepId,
      ),
    );

  const requirementIds =
    new Set(
      context.requirements.map(
        requirement =>
          requirement.id,
      ),
    );

  for (
    const requirement
    of context.requirements
  ) {
    if (
      !candidateStepIds.has(
        requirement.stepId,
      )
    ) {
      throw plannerError(
        "AUTHORIZATION_REQUIREMENT_REFERENCES_UNKNOWN_STEP",
        `Authorization requirement ${requirement.id} references a step outside the execution handoff.`,
      );
    }
  }

  for (
    const decision
    of context.decisions
  ) {
    if (
      !requirementIds.has(
        decision.requirementId,
      )
    ) {
      throw plannerError(
        "AUTHORIZATION_DECISION_REFERENCES_UNKNOWN_REQUIREMENT",
        `Authorization decision ${decision.id} references an undeclared requirement.`,
      );
    }

    if (
      decision.subjectId
      !== context.subject.id
    ) {
      throw plannerError(
        "AUTHORIZATION_DECISION_SUBJECT_MISMATCH",
        `Authorization decision ${decision.id} belongs to a different subject.`,
      );
    }
  }
}


/**
 * Validate assessment construction options.
 */
function validateAuthorizationAssessmentOptions(
  value:
    unknown,
): asserts value is CreateReasoningAuthorizationAssessmentOptions {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_AUTHORIZATION_ASSESSMENT_OPTIONS",
      "Authorization assessment options must be an ordinary object.",
    );
  }

  validatePlannerAttribution(
    value.attribution,
  );

  if (
    value.runtime !== undefined
  ) {
    validatePlannerRuntimeInput(
      value.runtime,
    );
  }
}


/**
 * Validate step authorization results.
 */
function validateAuthorizationResults(
  value:
    unknown,
): asserts value is readonly ReasoningStepAuthorizationResult[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_AUTHORIZATION_RESULTS",
      "Authorization results must be an array.",
    );
  }

  const stepIds:
    string[] = [];

  for (
    const result
    of value
  ) {
    if (
      !isOrdinaryPlannerRecord(
        result,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_AUTHORIZATION_RESULT",
        "Authorization result must be an ordinary object.",
      );
    }

    validatePlannerRequiredString(
      result.stepId,
      "reasoningStepAuthorization.stepId",
    );

    if (
      !isReasoningExecutionEligibility(
        result.executionEligibility,
      )
      || !isReasoningAuthorizationOutcome(
        result.outcome,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_AUTHORIZATION_RESULT",
        "Authorization result contains unsupported state.",
      );
    }

    validatePlannerRequiredString(
      result.subjectId,
      "reasoningStepAuthorization.subjectId",
    );

    validatePlannerStringCollection(
      result.requirementIds,
      "reasoningStepAuthorization.requirementIds",
    );

    validatePlannerStringCollection(
      result.approvedRequirementIds,
      "reasoningStepAuthorization.approvedRequirementIds",
    );

    validatePlannerStringCollection(
      result.deniedRequirementIds,
      "reasoningStepAuthorization.deniedRequirementIds",
    );

    validatePlannerStringCollection(
      result.unresolvedRequirementIds,
      "reasoningStepAuthorization.unresolvedRequirementIds",
    );

    validatePlannerStringCollection(
      result.decisionIds,
      "reasoningStepAuthorization.decisionIds",
    );

    validatePlannerStringCollection(
      result.evidenceIds,
      "reasoningStepAuthorization.evidenceIds",
    );

    validatePlannerStringCollection(
      result.unknowns,
      "reasoningStepAuthorization.unknowns",
    );

    validatePlannerStringCollection(
      result.conflicts,
      "reasoningStepAuthorization.conflicts",
    );

    if (
      result.outcome === "authorized"
      && result.executionEligibility
        !== "eligible"
    ) {
      throw plannerError(
        "AUTHORIZED_STEP_NOT_EXECUTION_ELIGIBLE",
        "A structurally ineligible step cannot be marked authorized.",
      );
    }

    if (
      result.outcome === "authorized"
      && (
        result.deniedRequirementIds
          .length > 0
        || result
          .unresolvedRequirementIds
          .length > 0
      )
    ) {
      throw plannerError(
        "AUTHORIZED_STEP_WITH_UNSATISFIED_REQUIREMENT",
        "Authorized step cannot retain denied or unresolved requirements.",
      );
    }

    if (
      result.outcome === "denied"
      && result.deniedRequirementIds
        .length === 0
    ) {
      throw plannerError(
        "DENIED_STEP_WITHOUT_DENIED_REQUIREMENT",
        "Denied authorization requires at least one denied requirement.",
      );
    }

    stepIds.push(
      result.stepId as string,
    );
  }

  assertUniquePlannerStrings(
    stepIds,
    "reasoningAuthorizationAssessment.results",
  );
}


/**
 * Validate aggregate authorization semantics.
 */
function validateAuthorizationAssessmentSemantics(
  assessment:
    ReasoningAuthorizationAssessment,
): void {
  const resultIds =
    new Set(
      assessment.results.map(
        result =>
          result.stepId,
      ),
    );

  const partitioned = [
    ...assessment.authorizedStepIds,
    ...assessment.deniedStepIds,
    ...assessment.unresolvedStepIds,
    ...assessment.notRequiredStepIds,
  ];

  if (
    partitioned.length
    !== resultIds.size
    || new Set(
      partitioned,
    ).size !== partitioned.length
    || partitioned.some(
      stepId =>
        !resultIds.has(
          stepId,
        ),
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_AUTHORIZATION_PARTITION",
      "Authorization outcome collections must partition all results exactly once.",
    );
  }

  if (
    assessment.outcome
    !== determineAuthorizationOutcome(
      assessment.results,
    )
  ) {
    throw plannerError(
      "REASONING_AUTHORIZATION_OUTCOME_MISMATCH",
      "Aggregate authorization outcome does not match its results.",
    );
  }
}


/**
 * Freeze the supplied authorization subject.
 */
function freezeAuthorizationSubject(
  subject:
    ReasoningAuthorizationSubject,
): ReasoningAuthorizationSubject {
  return Object.freeze({
    ...subject,

    evidenceIds:
      frozenPlannerStrings(
        subject.evidenceIds,
      ),

    unknowns:
      frozenPlannerStrings(
        subject.unknowns,
      ),
  });
}


/**
 * Section 5 extends ReasoningPlannerErrorCode.
 *
 * Add the following members to the union declared in Section 3.
 *
 * They remain planner structural errors. Authorization approve/deny
 * outcomes themselves are not exceptions.
 *
 *   | "INVALID_REASONING_AUTHORIZATION_CONTEXT"
 *   | "INVALID_REASONING_AUTHORIZATION_SUBJECT"
 *   | "UNKNOWN_AUTHORIZATION_SUBJECT_WITHOUT_UNKNOWN"
 *   | "INVALID_REASONING_AUTHORIZATION_REQUIREMENTS"
 *   | "INVALID_REASONING_AUTHORIZATION_REQUIREMENT"
 *   | "INVALID_REASONING_AUTHORIZATION_REQUIREMENT_KIND"
 *   | "CUSTOM_AUTHORIZATION_REQUIREMENT_WITHOUT_KIND"
 *   | "NONCUSTOM_AUTHORIZATION_REQUIREMENT_WITH_CUSTOM_KIND"
 *   | "INVALID_REASONING_AUTHORIZATION_DECISIONS"
 *   | "INVALID_REASONING_AUTHORIZATION_DECISION"
 *   | "UNRESOLVED_AUTHORIZATION_DECISION_WITHOUT_STRUCTURE"
 *   | "AUTHORIZATION_REQUIREMENT_REFERENCES_UNKNOWN_STEP"
 *   | "AUTHORIZATION_DECISION_REFERENCES_UNKNOWN_REQUIREMENT"
 *   | "AUTHORIZATION_DECISION_SUBJECT_MISMATCH"
 *   | "INVALID_REASONING_AUTHORIZATION_ASSESSMENT_OPTIONS"
 *   | "INVALID_REASONING_AUTHORIZATION_ASSESSMENT"
 *   | "INVALID_REASONING_AUTHORIZATION_ASSESSMENT_TYPE"
 *   | "INVALID_REASONING_AUTHORIZATION_OUTCOME"
 *   | "INVALID_REASONING_AUTHORIZATION_RESULTS"
 *   | "INVALID_REASONING_AUTHORIZATION_RESULT"
 *   | "AUTHORIZED_STEP_NOT_EXECUTION_ELIGIBLE"
 *   | "AUTHORIZED_STEP_WITH_UNSATISFIED_REQUIREMENT"
 *   | "DENIED_STEP_WITHOUT_DENIED_REQUIREMENT"
 *   | "INVALID_REASONING_AUTHORIZATION_PARTITION"
 *   | "REASONING_AUTHORIZATION_OUTCOME_MISMATCH"
 */

/**
 * SECTION 6
 * AUDIT LOGGING BOUNDARY
 *
 * Audit logging records structural events produced by reasoning,
 * planning, execution-handoff, and authorization boundaries.
 *
 * This section defines immutable audit records and an optional audit sink
 * boundary.
 *
 * It preserves:
 *
 *   - stable audit-event identity;
 *   - event ordering within one audit log;
 *   - event type and source boundary;
 *   - reasoning, plan, handoff, and authorization lineage;
 *   - actor/subject references when explicitly available;
 *   - evidence, assumptions, unknowns, and conflicts;
 *   - event timestamps;
 *   - immutable event payloads;
 *   - optional append-only sink submission.
 *
 * It does NOT:
 *
 *   - claim durable persistence;
 *   - claim tamper evidence;
 *   - claim cryptographic integrity;
 *   - authenticate actors;
 *   - authorize actions;
 *   - execute actions;
 *   - modify prior events;
 *   - infer missing events;
 *   - interpret absence of an event as proof an event did not occur;
 *   - treat a recorded event as proof that its underlying claim is true.
 *
 * Core audit invariants:
 *
 *   event recorded        != event true
 *   event created         != event persisted
 *   append requested      != append confirmed
 *   audit identity        != authenticated identity
 *   sequence              != wall-clock order
 *   timestamp             != trusted timestamp
 *   missing event         != event disproven
 *   authorization logged  != authorization granted
 *   execution logged      != execution verified
 *   immutable object      != tamper-evident record
 */


/**
 * Structural discriminator.
 */
export const REASONING_AUDIT_LOG_TYPE =
  "nimms-reasoning-audit-log" as const;


/**
 * Stable audit identities.
 */
export type ReasoningAuditLogId =
  string;


export type ReasoningAuditEventId =
  string;


/**
 * Audit event kinds.
 */
export const REASONING_AUDIT_EVENT_KINDS =
  Object.freeze([
    "reasoning-observed",
    "plan-created",
    "plan-bounded",
    "plan-blocked",
    "plan-unresolved",
    "plan-cycle-detected",
    "execution-handoff-created",
    "execution-eligible",
    "execution-ineligible",
    "authorization-assessed",
    "authorization-approved",
    "authorization-denied",
    "authorization-unresolved",
    "custom",
  ] as const);


export type ReasoningAuditEventKind =
  typeof REASONING_AUDIT_EVENT_KINDS[number];


/**
 * Boundary from which an audit event originated.
 */
export const REASONING_AUDIT_BOUNDARIES =
  Object.freeze([
    "reasoning",
    "planning",
    "execution-handoff",
    "authorization",
    "external",
  ] as const);


export type ReasoningAuditBoundary =
  typeof REASONING_AUDIT_BOUNDARIES[number];


/**
 * Audit append outcome.
 *
 * These outcomes describe an audit sink operation only.
 */
export const REASONING_AUDIT_APPEND_OUTCOMES =
  Object.freeze([
    "appended",
    "rejected",
    "unresolved",
  ] as const);


export type ReasoningAuditAppendOutcome =
  typeof REASONING_AUDIT_APPEND_OUTCOMES[number];


/**
 * Portable audit payload.
 *
 * The payload deliberately excludes functions, symbols, bigint values,
 * undefined values, and other runtime-only structure.
 */
export type ReasoningAuditValue =
  | null
  | boolean
  | number
  | string
  | readonly ReasoningAuditValue[]
  | {
      readonly [
        key:
          string
      ]:
        ReasoningAuditValue;
    };


/**
 * Source-record lineage carried by one audit event.
 *
 * Fields are optional because each boundary naturally knows different
 * identities.
 */
export interface ReasoningAuditLineage {
  readonly reasoningResultId?:
    string;

  readonly planId?:
    ReasoningPlanId;

  readonly handoffId?:
    ReasoningExecutionHandoffId;

  readonly authorizationAssessmentId?:
    ReasoningAuthorizationAssessmentId;

  readonly planStepId?:
    ReasoningPlanStepId;

  readonly authorizationDecisionIds:
    readonly ReasoningAuthorizationDecisionId[];
}


/**
 * Actor/subject reference retained by an audit event.
 *
 * This is attribution, not authentication.
 */
export interface ReasoningAuditActor {
  readonly id:
    string;

  readonly kind:
    "user"
    | "service"
    | "agent"
    | "process"
    | "device"
    | "external"
    | "unknown";

  readonly providerId?:
    string;

  readonly authenticated:
    boolean;

  /**
   * When authentication was not independently established by the caller,
   * this must remain false.
   *
   * The audit layer never authenticates the actor itself.
   */
  readonly authenticationReference?:
    string;
}


/**
 * One immutable audit event.
 */
export interface ReasoningAuditEvent {
  readonly id:
    ReasoningAuditEventId;

  /**
   * Sequence is local to one ReasoningAuditLog.
   *
   * It provides deterministic log order but does not establish trusted
   * real-world chronology.
   */
  readonly sequence:
    number;

  readonly kind:
    ReasoningAuditEventKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly boundary:
    ReasoningAuditBoundary;

  readonly lineage:
    ReasoningAuditLineage;

  readonly actor?:
    ReasoningAuditActor;

  readonly message:
    string;

  readonly payload:
    Readonly<
      Record<
        string,
        ReasoningAuditValue
      >
    >;

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly ReasoningPropositionId[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly occurredAt:
    string;

  readonly recordedAt:
    string;
}


/**
 * Canonical immutable audit log.
 *
 * This is an in-memory structural record. Immutability does not imply
 * durable persistence or tamper evidence.
 */
export interface ReasoningAuditLog {
  readonly id:
    ReasoningAuditLogId;

  readonly type:
    typeof REASONING_AUDIT_LOG_TYPE;

  readonly events:
    readonly ReasoningAuditEvent[];

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly ReasoningPropositionId[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly attribution:
    ReasoningAttribution;

  readonly createdAt:
    string;

  readonly updatedAt:
    string;
}


/**
 * New audit-event input.
 *
 * Sequence, event identity, and recordedAt are assigned by the audit-log
 * constructor rather than supplied by the caller.
 */
export interface CreateReasoningAuditEventInput {
  readonly kind:
    ReasoningAuditEventKind;

  readonly customKind?:
    string;

  readonly boundary:
    ReasoningAuditBoundary;

  readonly lineage?:
    Partial<
      ReasoningAuditLineage
    >;

  readonly actor?:
    ReasoningAuditActor;

  readonly message:
    string;

  readonly payload?:
    Readonly<
      Record<
        string,
        ReasoningAuditValue
      >
    >;

  readonly evidenceIds?:
    readonly string[];

  readonly assumptionIds?:
    readonly ReasoningPropositionId[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly occurredAt:
    string;
}


/**
 * Audit-log construction input.
 */
export interface CreateReasoningAuditLogOptions {
  readonly attribution:
    ReasoningAttribution;

  readonly events?:
    readonly CreateReasoningAuditEventInput[];

  readonly runtime?:
    Partial<
      ReasoningPlannerRuntime
    >;
}


/**
 * Create one canonical immutable audit log.
 */
export function createReasoningAuditLog(
  options:
    CreateReasoningAuditLogOptions,
): ReasoningAuditLog {
  validateAuditLogOptions(
    options,
  );

  const runtime =
    createPlannerRuntime(
      options.runtime,
    );

  const createdAt =
    runtime.now();

  validatePlannerTimestamp(
    createdAt,
    "reasoningAuditLog.createdAt",
  );

  const events:
    ReasoningAuditEvent[] = [];

  for (
    const input
    of options.events
      ?? []
  ) {
    events.push(
      materializeAuditEvent(
        input,
        events.length + 1,
        runtime,
      ),
    );
  }

  const lastEvent =
    events.at(-1);

  const updatedAt =
    lastEvent !== undefined
      ? lastEvent.recordedAt
      : createdAt;

  const log =
    buildReasoningAuditLog({
      id:
        runtime.createId(
          "reasoning_audit_log",
        ),

      events,

      attribution:
        options.attribution,

      createdAt,

      updatedAt,
    });

  assertReasoningAuditLog(
    log,
  );

  return log;
}


/**
 * Append one audit event immutably.
 *
 * The existing log is never mutated.
 *
 * A new ReasoningAuditLog is returned with the same log identity and a
 * new final event.
 */
export function appendReasoningAuditEvent(
  log:
    ReasoningAuditLog,

  input:
    CreateReasoningAuditEventInput,

  runtimeInput?:
    Partial<
      ReasoningPlannerRuntime
    >,
): ReasoningAuditLog {
  assertReasoningAuditLog(
    log,
  );

  validateAuditEventInput(
    input,
  );

  const runtime =
    createPlannerRuntime(
      runtimeInput,
    );

  const event =
    materializeAuditEvent(
      input,
      log.events.length + 1,
      runtime,
    );

  if (
    Date.parse(
      event.recordedAt,
    ) < Date.parse(
      log.createdAt,
    )
  ) {
    throw plannerError(
      "AUDIT_EVENT_RECORDED_BEFORE_LOG_CREATION",
      "Audit event cannot be recorded before the audit log was created.",
    );
  }

  const next =
    buildReasoningAuditLog({
      id:
        log.id,

      events: [
        ...log.events,
        event,
      ],

      attribution:
        log.attribution,

      createdAt:
        log.createdAt,

      updatedAt:
        event.recordedAt,
    });

  assertReasoningAuditLog(
    next,
  );

  return next;
}


/**
 * Create audit events directly from a ReasoningPlan.
 *
 * This records planning state without inventing execution state.
 */
export function createReasoningPlanAuditEvents(
  plan:
    ReasoningPlan,

  occurredAt:
    string,
): readonly CreateReasoningAuditEventInput[] {
  assertReasoningPlan(
    plan,
  );

  validatePlannerTimestamp(
    occurredAt,
    "reasoningPlanAudit.occurredAt",
  );

  const events:
    CreateReasoningAuditEventInput[] = [
      {
        kind:
          "plan-created",

        boundary:
          "planning",

        lineage: {
          reasoningResultId:
            plan.reasoningResultId,

          planId:
            plan.id,

          authorizationDecisionIds:
            Object.freeze([]),
        },

        message:
          "Reasoning plan created.",

        payload: {
          status:
            plan.status,

          outcome:
            plan.outcome,

          stepCount:
            plan.steps.length,

          goalCount:
            plan.goals.length,
        },

        evidenceIds:
          plan.evidenceIds,

        assumptionIds:
          plan.assumptionIds,

        unknowns:
          plan.unknowns,

        conflicts:
          plan.conflicts,

        occurredAt,
      },
    ];

  if (
    plan.bounded
  ) {
    events.push({
      kind:
        "plan-bounded",

      boundary:
        "planning",

      lineage: {
        reasoningResultId:
          plan.reasoningResultId,

        planId:
          plan.id,

        authorizationDecisionIds:
          Object.freeze([]),
      },

      message:
        "Reasoning plan reached an explicit planning bound.",

      payload: {
        boundingReasons:
          [
            ...plan.boundingReasons,
          ],
      },

      evidenceIds:
        plan.evidenceIds,

      assumptionIds:
        plan.assumptionIds,

      unknowns:
        plan.unknowns,

      conflicts:
        plan.conflicts,

      occurredAt,
    });
  }

  if (
    plan.blockedStepIds.length > 0
  ) {
    events.push({
      kind:
        "plan-blocked",

      boundary:
        "planning",

      lineage: {
        reasoningResultId:
          plan.reasoningResultId,

        planId:
          plan.id,

        authorizationDecisionIds:
          Object.freeze([]),
      },

      message:
        "Reasoning plan contains blocked steps.",

      payload: {
        blockedStepIds:
          [
            ...plan.blockedStepIds,
          ],
      },

      evidenceIds:
        plan.evidenceIds,

      assumptionIds:
        plan.assumptionIds,

      unknowns:
        plan.unknowns,

      conflicts:
        plan.conflicts,

      occurredAt,
    });
  }

  if (
    plan.unresolvedStepIds.length > 0
  ) {
    events.push({
      kind:
        "plan-unresolved",

      boundary:
        "planning",

      lineage: {
        reasoningResultId:
          plan.reasoningResultId,

        planId:
          plan.id,

        authorizationDecisionIds:
          Object.freeze([]),
      },

      message:
        "Reasoning plan contains unresolved steps.",

      payload: {
        unresolvedStepIds:
          [
            ...plan.unresolvedStepIds,
          ],
      },

      evidenceIds:
        plan.evidenceIds,

      assumptionIds:
        plan.assumptionIds,

      unknowns:
        plan.unknowns,

      conflicts:
        plan.conflicts,

      occurredAt,
    });
  }

  for (
    const cycle
    of plan.cycles
  ) {
    events.push({
      kind:
        "plan-cycle-detected",

      boundary:
        "planning",

      lineage: {
        reasoningResultId:
          plan.reasoningResultId,

        planId:
          plan.id,

        authorizationDecisionIds:
          Object.freeze([]),
      },

      message:
        "Plan-step dependency cycle detected.",

      payload: {
        cycleId:
          cycle.id,

        stepIds:
          [
            ...cycle.stepIds,
          ],
      },

      evidenceIds:
        plan.evidenceIds,

      assumptionIds:
        plan.assumptionIds,

      unknowns:
        plan.unknowns,

      conflicts:
        plan.conflicts,

      occurredAt,
    });
  }

  return deepFreezePlanner(
    events,
  );
}


/**
 * Create audit events from one execution handoff.
 *
 * The events describe eligibility only.
 */
export function createReasoningExecutionHandoffAuditEvents(
  handoff:
    ReasoningExecutionHandoff,

  occurredAt:
    string,
): readonly CreateReasoningAuditEventInput[] {
  assertReasoningExecutionHandoff(
    handoff,
  );

  validatePlannerTimestamp(
    occurredAt,
    "reasoningExecutionHandoffAudit.occurredAt",
  );

  const events:
    CreateReasoningAuditEventInput[] = [
      {
        kind:
          "execution-handoff-created",

        boundary:
          "execution-handoff",

        lineage: {
          reasoningResultId:
            handoff.reasoningResultId,

          planId:
            handoff.planId,

          handoffId:
            handoff.id,

          authorizationDecisionIds:
            Object.freeze([]),
        },

        message:
          "Execution handoff created.",

        payload: {
          eligibility:
            handoff.eligibility,

          candidateCount:
            handoff.candidates.length,
        },

        evidenceIds:
          handoff.evidenceIds,

        unknowns:
          handoff.unknowns,

        conflicts:
          handoff.conflicts,

        occurredAt,
      },
    ];

  for (
    const candidate
    of handoff.candidates
  ) {
    events.push({
      kind:
        candidate.eligibility
        === "eligible"
          ? "execution-eligible"
          : "execution-ineligible",

      boundary:
        "execution-handoff",

      lineage: {
        reasoningResultId:
          handoff.reasoningResultId,

        planId:
          handoff.planId,

        handoffId:
          handoff.id,

        planStepId:
          candidate.stepId,

        authorizationDecisionIds:
          Object.freeze([]),
      },

      message:
        candidate.eligibility
        === "eligible"
          ? "Plan step is structurally eligible for downstream execution inspection."
          : "Plan step is not structurally eligible for downstream execution inspection.",

      payload: {
        eligibility:
          candidate.eligibility,

        sequence:
          candidate.sequence,

        ineligibilityReasons:
          [
            ...candidate
              .ineligibilityReasons,
          ],
      },

      evidenceIds:
        candidate.evidenceIds,

      assumptionIds:
        candidate.assumptionIds,

      unknowns:
        candidate.unknowns,

      conflicts:
        candidate.conflicts,

      occurredAt,
    });
  }

  return deepFreezePlanner(
    events,
  );
}


/**
 * Create audit events from an authorization assessment.
 *
 * Approval events represent supplied authorization evidence already
 * evaluated by Section 5. Creating the event does not grant permission.
 */
export function createReasoningAuthorizationAuditEvents(
  assessment:
    ReasoningAuthorizationAssessment,

  occurredAt:
    string,
): readonly CreateReasoningAuditEventInput[] {
  assertReasoningAuthorizationAssessment(
    assessment,
  );

  validatePlannerTimestamp(
    occurredAt,
    "reasoningAuthorizationAudit.occurredAt",
  );

  const actor:
    ReasoningAuditActor = {
      id:
        assessment.subject.id,

      kind:
        assessment.subject.kind,

      ...(assessment.subject
        .providerId !== undefined
        ? {
            providerId:
              assessment.subject
                .providerId,
          }
        : {}),

      authenticated:
        false,
    };

  const events:
    CreateReasoningAuditEventInput[] = [
      {
        kind:
          "authorization-assessed",

        boundary:
          "authorization",

        lineage: {
          reasoningResultId:
            assessment
              .reasoningResultId,

          planId:
            assessment.planId,

          handoffId:
            assessment.handoffId,

          authorizationAssessmentId:
            assessment.id,

          authorizationDecisionIds:
            uniquePlannerStrings(
              assessment.results
                .flatMap(
                  result =>
                    result.decisionIds,
                ),
            ),
        },

        actor,

        message:
          "Authorization assessment recorded.",

        payload: {
          outcome:
            assessment.outcome,

          resultCount:
            assessment.results.length,
        },

        evidenceIds:
          assessment.evidenceIds,

        unknowns:
          assessment.unknowns,

        conflicts:
          assessment.conflicts,

        occurredAt,
      },
    ];

  for (
    const result
    of assessment.results
  ) {
    const kind:
      ReasoningAuditEventKind =
      result.outcome === "authorized"
        ? "authorization-approved"
        : result.outcome === "denied"
          ? "authorization-denied"
          : "authorization-unresolved";

    events.push({
      kind,

      boundary:
        "authorization",

      lineage: {
        reasoningResultId:
          assessment
            .reasoningResultId,

        planId:
          assessment.planId,

        handoffId:
          assessment.handoffId,

        authorizationAssessmentId:
          assessment.id,

        planStepId:
          result.stepId,

        authorizationDecisionIds:
          result.decisionIds,
      },

      actor,

      message:
        result.outcome === "authorized"
          ? "Authorization requirements are explicitly approved for this structurally eligible plan step."
          : result.outcome === "denied"
            ? "Authorization is explicitly denied for this plan step."
            : result.outcome === "not-required"
              ? "No authorization requirement is declared for this plan step."
              : "Authorization remains unresolved for this plan step.",

      payload: {
        outcome:
          result.outcome,

        executionEligibility:
          result.executionEligibility,

        requirementIds:
          [
            ...result.requirementIds,
          ],

        approvedRequirementIds:
          [
            ...result
              .approvedRequirementIds,
          ],

        deniedRequirementIds:
          [
            ...result
              .deniedRequirementIds,
          ],

        unresolvedRequirementIds:
          [
            ...result
              .unresolvedRequirementIds,
          ],
      },

      evidenceIds:
        result.evidenceIds,

      unknowns:
        result.unknowns,

      conflicts:
        result.conflicts,

      occurredAt,
    });
  }

  return deepFreezePlanner(
    events,
  );
}


/**
 * Optional external audit sink.
 *
 * The sink boundary is intentionally tiny. A sink receives one immutable
 * event and reports only the outcome of the attempted append.
 *
 * Implementations may represent a database, file, event stream, remote
 * audit service, test collector, or another append-only destination.
 *
 * This contract does not claim that any particular sink is durable or
 * tamper-evident.
 */
export interface ReasoningAuditSink {
  append(
    event:
      ReasoningAuditEvent,
  ):
    | ReasoningAuditAppendResult
    | Promise<
        ReasoningAuditAppendResult
      >;
}


/**
 * Result returned by an external audit sink.
 */
export interface ReasoningAuditAppendResult {
  readonly eventId:
    ReasoningAuditEventId;

  readonly outcome:
    ReasoningAuditAppendOutcome;

  readonly sinkReference?:
    string;

  readonly reason?:
    string;

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Submit every event from an audit log to an external sink in log order.
 *
 * Submission order follows local audit sequence.
 *
 * This procedure does not claim transactional atomicity across multiple
 * appends.
 */
export async function submitReasoningAuditLog(
  log:
    ReasoningAuditLog,

  sink:
    ReasoningAuditSink,
): Promise<
  readonly ReasoningAuditAppendResult[]
> {
  assertReasoningAuditLog(
    log,
  );

  validateAuditSink(
    sink,
  );

  const results:
    ReasoningAuditAppendResult[] = [];

  for (
    const event
    of log.events
  ) {
    let result:
      ReasoningAuditAppendResult;

    try {
      result =
        await sink.append(
          event,
        );
    } catch (
      error:
        unknown
    ) {
      throw new ReasoningPlannerError({
        code:
          "REASONING_AUDIT_SINK_FAILED",

        message:
          `Audit sink failed while appending event ${event.id}.`,

        cause:
          error,
      });
    }

    validateAuditAppendResult(
      result,
    );

    if (
      result.eventId !== event.id
    ) {
      throw plannerError(
        "REASONING_AUDIT_APPEND_EVENT_MISMATCH",
        "Audit sink returned a result for another event.",
      );
    }

    results.push(
      deepFreezePlanner({
        ...result,

        unknowns: [
          ...result.unknowns,
        ],

        conflicts: [
          ...result.conflicts,
        ],
      }),
    );
  }

  return Object.freeze(
    results,
  );
}


/**
 * Validate an audit log.
 */
export function assertReasoningAuditLog(
  value:
    unknown,
): asserts value is ReasoningAuditLog {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_AUDIT_LOG",
      "Reasoning audit log must be an ordinary object.",
    );
  }

  if (
    value.type
    !== REASONING_AUDIT_LOG_TYPE
  ) {
    throw plannerError(
      "INVALID_REASONING_AUDIT_LOG_TYPE",
      "Reasoning audit log has an invalid type discriminator.",
    );
  }

  validatePlannerRequiredString(
    value.id,
    "reasoningAuditLog.id",
  );

  validateAuditEvents(
    value.events,
  );

  validatePlannerStringCollection(
    value.evidenceIds,
    "reasoningAuditLog.evidenceIds",
  );

  validatePlannerStringCollection(
    value.assumptionIds,
    "reasoningAuditLog.assumptionIds",
  );

  validatePlannerStringCollection(
    value.unknowns,
    "reasoningAuditLog.unknowns",
  );

  validatePlannerStringCollection(
    value.conflicts,
    "reasoningAuditLog.conflicts",
  );

  validatePlannerAttribution(
    value.attribution,
  );

  validatePlannerTimestamp(
    value.createdAt,
    "reasoningAuditLog.createdAt",
  );

  validatePlannerTimestamp(
    value.updatedAt,
    "reasoningAuditLog.updatedAt",
  );

  if (
    Date.parse(
      value.updatedAt,
    ) < Date.parse(
      value.createdAt,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_AUDIT_LOG_TIME",
      "Audit log updatedAt cannot precede createdAt.",
    );
  }

  validateAuditLogSemantics(
    value as unknown as
      ReasoningAuditLog,
  );
}


/**
 * Non-throwing audit-log guard.
 */
export function isReasoningAuditLog(
  value:
    unknown,
): value is ReasoningAuditLog {
  try {
    assertReasoningAuditLog(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Audit vocabulary guards.
 */
export function isReasoningAuditEventKind(
  value:
    unknown,
): value is ReasoningAuditEventKind {
  return includesPlannerString(
    REASONING_AUDIT_EVENT_KINDS,
    value,
  );
}


export function isReasoningAuditBoundary(
  value:
    unknown,
): value is ReasoningAuditBoundary {
  return includesPlannerString(
    REASONING_AUDIT_BOUNDARIES,
    value,
  );
}


export function isReasoningAuditAppendOutcome(
  value:
    unknown,
): value is ReasoningAuditAppendOutcome {
  return includesPlannerString(
    REASONING_AUDIT_APPEND_OUTCOMES,
    value,
  );
}


/**
 * Return one audit event.
 */
export function getReasoningAuditEvent(
  log:
    ReasoningAuditLog,

  eventId:
    ReasoningAuditEventId,
): ReasoningAuditEvent
  | undefined {
  assertReasoningAuditLog(
    log,
  );

  validatePlannerRequiredString(
    eventId,
    "eventId",
  );

  return log.events.find(
    event =>
      event.id === eventId,
  );
}


/**
 * Return audit events relating to one plan step.
 */
export function getReasoningPlanStepAuditEvents(
  log:
    ReasoningAuditLog,

  stepId:
    ReasoningPlanStepId,
): readonly ReasoningAuditEvent[] {
  assertReasoningAuditLog(
    log,
  );

  validatePlannerRequiredString(
    stepId,
    "stepId",
  );

  return Object.freeze(
    log.events.filter(
      event =>
        event.lineage.planStepId
        === stepId,
    ),
  );
}


/**
 * Materialize one immutable event.
 */
function materializeAuditEvent(
  input:
    CreateReasoningAuditEventInput,

  sequence:
    number,

  runtime:
    ReasoningPlannerRuntime,
): ReasoningAuditEvent {
  validateAuditEventInput(
    input,
  );

  validatePlannerPositiveInteger(
    sequence,
    "reasoningAuditEvent.sequence",
  );

  const recordedAt =
    runtime.now();

  validatePlannerTimestamp(
    recordedAt,
    "reasoningAuditEvent.recordedAt",
  );

  return deepFreezePlanner({
    id:
      runtime.createId(
        "reasoning_audit_event",
      ),

    sequence,

    kind:
      input.kind,

    ...(input.customKind
      !== undefined
      ? {
          customKind:
            input.customKind,
        }
      : {}),

    boundary:
      input.boundary,

    lineage:
      freezeAuditLineage(
        input.lineage
        ?? {},
      ),

    ...(input.actor !== undefined
      ? {
          actor:
            freezeAuditActor(
              input.actor,
            ),
        }
      : {}),

    message:
      input.message,

    payload:
      cloneAuditPayload(
        input.payload
        ?? {},
      ),

    evidenceIds:
      frozenPlannerStrings(
        input.evidenceIds
        ?? [],
      ),

    assumptionIds:
      frozenPlannerStrings(
        input.assumptionIds
        ?? [],
      ),

    unknowns:
      frozenPlannerStrings(
        input.unknowns
        ?? [],
      ),

    conflicts:
      frozenPlannerStrings(
        input.conflicts
        ?? [],
      ),

    occurredAt:
      input.occurredAt,

    recordedAt,
  });
}


/**
 * Build aggregate audit-log structure.
 */
function buildReasoningAuditLog(
  input:
    {
      readonly id:
        ReasoningAuditLogId;

      readonly events:
        readonly ReasoningAuditEvent[];

      readonly attribution:
        ReasoningAttribution;

      readonly createdAt:
        string;

      readonly updatedAt:
        string;
    },
): ReasoningAuditLog {
  return deepFreezePlanner({
    id:
      input.id,

    type:
      REASONING_AUDIT_LOG_TYPE,

    events: [
      ...input.events,
    ],

    evidenceIds:
      uniquePlannerStrings(
        input.events.flatMap(
          event =>
            event.evidenceIds,
        ),
      ),

    assumptionIds:
      uniquePlannerStrings(
        input.events.flatMap(
          event =>
            event.assumptionIds,
        ),
      ),

    unknowns:
      uniquePlannerStrings(
        input.events.flatMap(
          event =>
            event.unknowns,
        ),
      ),

    conflicts:
      uniquePlannerStrings(
        input.events.flatMap(
          event =>
            event.conflicts,
        ),
      ),

    attribution:
      freezePlannerAttribution(
        input.attribution,
      ),

    createdAt:
      input.createdAt,

    updatedAt:
      input.updatedAt,
  });
}


/**
 * Validate log construction options.
 */
function validateAuditLogOptions(
  value:
    unknown,
): asserts value is CreateReasoningAuditLogOptions {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_AUDIT_LOG_OPTIONS",
      "Reasoning audit-log options must be an ordinary object.",
    );
  }

  validatePlannerAttribution(
    value.attribution,
  );

  if (
    value.events !== undefined
  ) {
    if (
      !Array.isArray(
        value.events,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_AUDIT_EVENT_INPUTS",
        "Audit event inputs must be an array.",
      );
    }

    for (
      const event
      of value.events
    ) {
      validateAuditEventInput(
        event,
      );
    }
  }

  if (
    value.runtime !== undefined
  ) {
    validatePlannerRuntimeInput(
      value.runtime,
    );
  }
}


/**
 * Validate one audit-event input.
 */
function validateAuditEventInput(
  value:
    unknown,
): asserts value is CreateReasoningAuditEventInput {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_AUDIT_EVENT_INPUT",
      "Audit event input must be an ordinary object.",
    );
  }

  if (
    !isReasoningAuditEventKind(
      value.kind,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_AUDIT_EVENT_KIND",
      "Audit event has an unsupported kind.",
    );
  }

  if (
    !isReasoningAuditBoundary(
      value.boundary,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_AUDIT_BOUNDARY",
      "Audit event has an unsupported boundary.",
    );
  }

  if (
    value.customKind !== undefined
  ) {
    validatePlannerStructuralName(
      value.customKind,
      "reasoningAuditEvent.customKind",
    );
  }

  if (
    value.kind === "custom"
    && value.customKind === undefined
  ) {
    throw plannerError(
      "CUSTOM_AUDIT_EVENT_WITHOUT_KIND",
      "Custom audit event requires customKind.",
    );
  }

  if (
    value.kind !== "custom"
    && value.customKind !== undefined
  ) {
    throw plannerError(
      "NONCUSTOM_AUDIT_EVENT_WITH_CUSTOM_KIND",
      "Only custom audit events may declare customKind.",
    );
  }

  if (
    value.lineage !== undefined
  ) {
    validateAuditLineage(
      normalizeAuditLineage(
        value.lineage,
      ),
    );
  }

  if (
    value.actor !== undefined
  ) {
    validateAuditActor(
      value.actor,
    );
  }

  validatePlannerRequiredString(
    value.message,
    "reasoningAuditEvent.message",
  );

  if (
    value.payload !== undefined
    && (
      !isOrdinaryPlannerRecord(
        value.payload,
      )
      || !isAuditValue(
        value.payload,
      )
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_AUDIT_PAYLOAD",
      "Audit payload must contain portable values.",
    );
  }

  validatePlannerStringCollection(
    value.evidenceIds
    ?? [],
    "reasoningAuditEvent.evidenceIds",
  );

  validatePlannerStringCollection(
    value.assumptionIds
    ?? [],
    "reasoningAuditEvent.assumptionIds",
  );

  validatePlannerStringCollection(
    value.unknowns
    ?? [],
    "reasoningAuditEvent.unknowns",
  );

  validatePlannerStringCollection(
    value.conflicts
    ?? [],
    "reasoningAuditEvent.conflicts",
  );

  validatePlannerTimestamp(
    value.occurredAt,
    "reasoningAuditEvent.occurredAt",
  );
}


/**
 * Validate materialized audit events.
 */
function validateAuditEvents(
  value:
    unknown,
): asserts value is readonly ReasoningAuditEvent[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_AUDIT_EVENTS",
      "Reasoning audit events must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    let index = 0;
    index < value.length;
    index += 1
  ) {
    const event =
      value[index];

    if (
      !isOrdinaryPlannerRecord(
        event,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_AUDIT_EVENT",
        "Reasoning audit event must be an ordinary object.",
      );
    }

    validatePlannerRequiredString(
      event.id,
      "reasoningAuditEvent.id",
    );

    if (
      event.sequence !== index + 1
    ) {
      throw plannerError(
        "INVALID_REASONING_AUDIT_SEQUENCE",
        "Audit event sequence must be contiguous and one-based.",
      );
    }

    if (
      !isReasoningAuditEventKind(
        event.kind,
      )
      || !isReasoningAuditBoundary(
        event.boundary,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_AUDIT_EVENT",
        "Audit event contains unsupported vocabulary.",
      );
    }

    if (
      event.customKind !== undefined
    ) {
      validatePlannerStructuralName(
        event.customKind,
        "reasoningAuditEvent.customKind",
      );
    }

    if (
      event.kind === "custom"
      && event.customKind === undefined
    ) {
      throw plannerError(
        "CUSTOM_AUDIT_EVENT_WITHOUT_KIND",
        "Custom audit event requires customKind.",
      );
    }

    validateAuditLineage(
      event.lineage,
    );

    if (
      event.actor !== undefined
    ) {
      validateAuditActor(
        event.actor,
      );
    }

    validatePlannerRequiredString(
      event.message,
      "reasoningAuditEvent.message",
    );

    if (
      !isOrdinaryPlannerRecord(
        event.payload,
      )
      || !isAuditValue(
        event.payload,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_AUDIT_PAYLOAD",
        "Audit event payload must contain portable values.",
      );
    }

    validatePlannerStringCollection(
      event.evidenceIds,
      "reasoningAuditEvent.evidenceIds",
    );

    validatePlannerStringCollection(
      event.assumptionIds,
      "reasoningAuditEvent.assumptionIds",
    );

    validatePlannerStringCollection(
      event.unknowns,
      "reasoningAuditEvent.unknowns",
    );

    validatePlannerStringCollection(
      event.conflicts,
      "reasoningAuditEvent.conflicts",
    );

    validatePlannerTimestamp(
      event.occurredAt,
      "reasoningAuditEvent.occurredAt",
    );

    validatePlannerTimestamp(
      event.recordedAt,
      "reasoningAuditEvent.recordedAt",
    );

    ids.push(
      event.id as string,
    );
  }

  assertUniquePlannerStrings(
    ids,
    "reasoningAuditLog.events",
  );
}


/**
 * Validate lineage.
 */
function validateAuditLineage(
  value:
    unknown,
): asserts value is ReasoningAuditLineage {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_AUDIT_LINEAGE",
      "Audit lineage must be an ordinary object.",
    );
  }

  for (
    const item
    of [
      value.reasoningResultId,
      value.planId,
      value.handoffId,
      value.authorizationAssessmentId,
      value.planStepId,
    ]
  ) {
    if (
      item !== undefined
    ) {
      validatePlannerRequiredString(
        item,
        "reasoningAuditLineage",
      );
    }
  }

  validatePlannerStringCollection(
    value.authorizationDecisionIds,
    "reasoningAuditLineage.authorizationDecisionIds",
  );
}


/**
 * Normalize partial lineage input.
 */
function normalizeAuditLineage(
  value:
    Partial<
      ReasoningAuditLineage
    >,
): ReasoningAuditLineage {
  return {
    ...(value.reasoningResultId
      !== undefined
      ? {
          reasoningResultId:
            value.reasoningResultId,
        }
      : {}),

    ...(value.planId !== undefined
      ? {
          planId:
            value.planId,
        }
      : {}),

    ...(value.handoffId !== undefined
      ? {
          handoffId:
            value.handoffId,
        }
      : {}),

    ...(value.authorizationAssessmentId
      !== undefined
      ? {
          authorizationAssessmentId:
            value
              .authorizationAssessmentId,
        }
      : {}),

    ...(value.planStepId !== undefined
      ? {
          planStepId:
            value.planStepId,
        }
      : {}),

    authorizationDecisionIds:
      value.authorizationDecisionIds
      ?? [],
  };
}


/**
 * Freeze lineage.
 */
function freezeAuditLineage(
  value:
    Partial<
      ReasoningAuditLineage
    >,
): ReasoningAuditLineage {
  const normalized =
    normalizeAuditLineage(
      value,
    );

  return Object.freeze({
    ...normalized,

    authorizationDecisionIds:
      frozenPlannerStrings(
        normalized
          .authorizationDecisionIds,
      ),
  });
}


/**
 * Validate audit actor.
 */
function validateAuditActor(
  value:
    unknown,
): asserts value is ReasoningAuditActor {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_AUDIT_ACTOR",
      "Audit actor must be an ordinary object.",
    );
  }

  validatePlannerRequiredString(
    value.id,
    "reasoningAuditActor.id",
  );

  if (
    value.kind !== "user"
    && value.kind !== "service"
    && value.kind !== "agent"
    && value.kind !== "process"
    && value.kind !== "device"
    && value.kind !== "external"
    && value.kind !== "unknown"
  ) {
    throw plannerError(
      "INVALID_REASONING_AUDIT_ACTOR",
      "Audit actor has an unsupported kind.",
    );
  }

  if (
    value.providerId !== undefined
  ) {
    validatePlannerRequiredString(
      value.providerId,
      "reasoningAuditActor.providerId",
    );
  }

  if (
    typeof value.authenticated
    !== "boolean"
  ) {
    throw plannerError(
      "INVALID_REASONING_AUDIT_ACTOR",
      "Audit actor authenticated flag must be boolean.",
    );
  }

  if (
    value.authenticationReference
    !== undefined
  ) {
    validatePlannerRequiredString(
      value.authenticationReference,
      "reasoningAuditActor.authenticationReference",
    );
  }

  if (
    value.authenticated
    && value.authenticationReference
      === undefined
  ) {
    throw plannerError(
      "AUTHENTICATED_AUDIT_ACTOR_WITHOUT_REFERENCE",
      "Authenticated audit actor requires an authentication reference.",
    );
  }
}


/**
 * Freeze actor.
 */
function freezeAuditActor(
  value:
    ReasoningAuditActor,
): ReasoningAuditActor {
  return Object.freeze({
    ...value,
  });
}


/**
 * Validate audit-log semantics.
 */
function validateAuditLogSemantics(
  log:
    ReasoningAuditLog,
): void {
  if (
    log.events.length === 0
  ) {
    if (
      log.updatedAt !== log.createdAt
    ) {
      throw plannerError(
        "INVALID_REASONING_AUDIT_LOG_TIME",
        "Empty audit log must have equal createdAt and updatedAt.",
      );
    }

    return;
  }

  const finalEvent =
    log.events.at(-1);

  if (finalEvent === undefined) {
    throw plannerError(
      "INVALID_REASONING_AUDIT_LOG_TIME",
      "Nonempty audit log must contain a final event.",
    );
  }

  if (
    log.updatedAt
    !== finalEvent.recordedAt
  ) {
    throw plannerError(
      "INVALID_REASONING_AUDIT_LOG_TIME",
      "Audit log updatedAt must equal its final event recordedAt.",
    );
  }

  if (
    log.events.some(
      event =>
        Date.parse(
          event.recordedAt,
        ) < Date.parse(
          log.createdAt,
        ),
    )
  ) {
    throw plannerError(
      "AUDIT_EVENT_RECORDED_BEFORE_LOG_CREATION",
      "Audit event cannot be recorded before audit-log creation.",
    );
  }
}


/**
 * Validate external audit sink.
 */
function validateAuditSink(
  value:
    unknown,
): asserts value is ReasoningAuditSink {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
    || typeof value.append
      !== "function"
  ) {
    throw plannerError(
      "INVALID_REASONING_AUDIT_SINK",
      "Reasoning audit sink requires append().",
    );
  }
}


/**
 * Validate external sink result.
 */
function validateAuditAppendResult(
  value:
    unknown,
): asserts value is ReasoningAuditAppendResult {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_AUDIT_APPEND_RESULT",
      "Audit append result must be an ordinary object.",
    );
  }

  validatePlannerRequiredString(
    value.eventId,
    "reasoningAuditAppendResult.eventId",
  );

  if (
    !isReasoningAuditAppendOutcome(
      value.outcome,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_AUDIT_APPEND_OUTCOME",
      "Audit append result has an unsupported outcome.",
    );
  }

  if (
    value.sinkReference !== undefined
  ) {
    validatePlannerRequiredString(
      value.sinkReference,
      "reasoningAuditAppendResult.sinkReference",
    );
  }

  if (
    value.reason !== undefined
  ) {
    validatePlannerRequiredString(
      value.reason,
      "reasoningAuditAppendResult.reason",
    );
  }

  validatePlannerStringCollection(
    value.unknowns,
    "reasoningAuditAppendResult.unknowns",
  );

  validatePlannerStringCollection(
    value.conflicts,
    "reasoningAuditAppendResult.conflicts",
  );

  if (
    value.outcome === "unresolved"
    && value.unknowns.length === 0
    && value.conflicts.length === 0
  ) {
    throw plannerError(
      "UNRESOLVED_AUDIT_APPEND_WITHOUT_STRUCTURE",
      "Unresolved audit append requires an unknown or conflict.",
    );
  }
}


/**
 * Portable audit-value guard.
 */
function isAuditValue(
  value:
    unknown,
): value is ReasoningAuditValue {
  if (
    value === null
    || typeof value === "string"
    || typeof value === "boolean"
  ) {
    return true;
  }

  if (
    typeof value === "number"
  ) {
    return Number.isFinite(
      value,
    );
  }

  if (
    Array.isArray(
      value,
    )
  ) {
    return value.every(
      item =>
        isAuditValue(
          item,
        ),
    );
  }

  if (
    !isOrdinaryPlannerRecord(
      value,
    )
  ) {
    return false;
  }

  return Object.values(
    value,
  ).every(
    item =>
      isAuditValue(
        item,
      ),
  );
}


/**
 * Clone portable audit payload.
 */
function cloneAuditPayload(
  value:
    Readonly<
      Record<
        string,
        ReasoningAuditValue
      >
    >,
): Readonly<
  Record<
    string,
    ReasoningAuditValue
  >
> {
  return Object.freeze(
    Object.fromEntries(
      Object.entries(
        value,
      ).map(
        (
          [
            key,
            item,
          ],
        ) => [
          key,
          cloneAuditValue(
            item,
          ),
        ],
      ),
    ),
  );
}


function cloneAuditValue(
  value:
    ReasoningAuditValue,
): ReasoningAuditValue {
  if (
    value === null
    || typeof value !== "object"
  ) {
    return value;
  }

  if (
    Array.isArray(
      value,
    )
  ) {
    return Object.freeze(
      value.map(
        item =>
          cloneAuditValue(
            item,
          ),
      ),
    );
  }

  return Object.freeze(
    Object.fromEntries(
      Object.entries(
        value,
      ).map(
        (
          [
            key,
            item,
          ],
        ) => [
          key,
          cloneAuditValue(
            item,
          ),
        ],
      ),
    ),
  );
}


/**
 * Section 6 extends ReasoningPlannerErrorCode.
 *
 * Add the following members to the union declared in Section 3:
 *
 *   | "INVALID_REASONING_AUDIT_LOG_OPTIONS"
 *   | "INVALID_REASONING_AUDIT_EVENT_INPUTS"
 *   | "INVALID_REASONING_AUDIT_EVENT_INPUT"
 *   | "INVALID_REASONING_AUDIT_LOG"
 *   | "INVALID_REASONING_AUDIT_LOG_TYPE"
 *   | "INVALID_REASONING_AUDIT_LOG_TIME"
 *   | "INVALID_REASONING_AUDIT_EVENTS"
 *   | "INVALID_REASONING_AUDIT_EVENT"
 *   | "INVALID_REASONING_AUDIT_EVENT_KIND"
 *   | "INVALID_REASONING_AUDIT_BOUNDARY"
 *   | "INVALID_REASONING_AUDIT_SEQUENCE"
 *   | "CUSTOM_AUDIT_EVENT_WITHOUT_KIND"
 *   | "NONCUSTOM_AUDIT_EVENT_WITH_CUSTOM_KIND"
 *   | "INVALID_REASONING_AUDIT_PAYLOAD"
 *   | "INVALID_REASONING_AUDIT_LINEAGE"
 *   | "INVALID_REASONING_AUDIT_ACTOR"
 *   | "AUTHENTICATED_AUDIT_ACTOR_WITHOUT_REFERENCE"
 *   | "AUDIT_EVENT_RECORDED_BEFORE_LOG_CREATION"
 *   | "INVALID_REASONING_AUDIT_SINK"
 *   | "REASONING_AUDIT_SINK_FAILED"
 *   | "INVALID_REASONING_AUDIT_APPEND_RESULT"
 *   | "INVALID_REASONING_AUDIT_APPEND_OUTCOME"
 *   | "REASONING_AUDIT_APPEND_EVENT_MISMATCH"
 *   | "UNRESOLVED_AUDIT_APPEND_WITHOUT_STRUCTURE"
 */

/**
 * SECTION 7
 * RETENTION POLICY BOUNDARY
 *
 * Retention policy evaluates how long reasoning audit records should be
 * retained and what disposition should be considered when a retention
 * boundary is reached.
 *
 * This section preserves:
 *
 *   - stable policy and assessment identity;
 *   - explicit policy applicability;
 *   - retention periods and triggering events;
 *   - legal, regulatory, contractual, and operational holds;
 *   - per-event retention decisions;
 *   - expiry calculations;
 *   - disposition recommendations;
 *   - evidence, unknowns, conflicts, and attribution;
 *   - immutable policy-evaluation records.
 *
 * It does NOT:
 *
 *   - delete audit events;
 *   - archive audit events;
 *   - move records between storage tiers;
 *   - enforce legal holds;
 *   - determine legal obligations;
 *   - infer jurisdiction;
 *   - override an explicit hold;
 *   - shorten retention silently;
 *   - guarantee that a record remains stored;
 *   - guarantee secure destruction;
 *   - modify an existing audit log;
 *   - contact a storage provider.
 *
 * Core retention invariants:
 *
 *   retention policy        != storage enforcement
 *   eligible for deletion   != deleted
 *   eligible for archive    != archived
 *   retention expired       != disposal authorized
 *   disposition recommended != disposition executed
 *   legal hold declared     != legal validity established
 *   longer retention        != greater truth
 *   indefinite retention    != permanent storage guaranteed
 *   event timestamp         != trusted legal timestamp
 *   missing policy          != permission to delete
 */


/**
 * Structural discriminator.
 */
export const REASONING_RETENTION_ASSESSMENT_TYPE =
  "nimms-reasoning-retention-assessment" as const;


/**
 * Stable retention identities.
 */
export type ReasoningRetentionPolicyId =
  string;


export type ReasoningRetentionRuleId =
  string;


export type ReasoningRetentionHoldId =
  string;


export type ReasoningRetentionAssessmentId =
  string;


/**
 * Retention-policy lifecycle.
 */
export const REASONING_RETENTION_POLICY_STATUSES =
  Object.freeze([
    "draft",
    "active",
    "inactive",
    "retired",
    "historical",
  ] as const);


export type ReasoningRetentionPolicyStatus =
  typeof REASONING_RETENTION_POLICY_STATUSES[number];


/**
 * Events from which a retention period may begin.
 */
export const REASONING_RETENTION_TRIGGERS =
  Object.freeze([
    "occurred-at",
    "recorded-at",
    "log-created-at",
    "log-updated-at",
    "authorization-assessed-at",
    "custom",
  ] as const);


export type ReasoningRetentionTrigger =
  typeof REASONING_RETENTION_TRIGGERS[number];


/**
 * Supported retention duration modes.
 *
 * `duration`
 *     Retain for an explicit number of milliseconds from the trigger.
 *
 * `until`
 *     Retain until an explicit timestamp.
 *
 * `indefinite`
 *     No calculated expiry is declared.
 *
 * `unknown`
 *     Available information cannot establish the duration.
 */
export const REASONING_RETENTION_MODES =
  Object.freeze([
    "duration",
    "until",
    "indefinite",
    "unknown",
  ] as const);


export type ReasoningRetentionMode =
  typeof REASONING_RETENTION_MODES[number];


/**
 * Hold kinds.
 *
 * These are declarations supplied to the retention layer. Their legal or
 * organizational validity is not determined here.
 */
export const REASONING_RETENTION_HOLD_KINDS =
  Object.freeze([
    "legal",
    "regulatory",
    "contractual",
    "investigation",
    "security",
    "operational",
    "user-request",
    "custom",
    "unknown",
  ] as const);


export type ReasoningRetentionHoldKind =
  typeof REASONING_RETENTION_HOLD_KINDS[number];


/**
 * Hold lifecycle.
 */
export const REASONING_RETENTION_HOLD_STATUSES =
  Object.freeze([
    "active",
    "released",
    "expired",
    "unknown",
  ] as const);


export type ReasoningRetentionHoldStatus =
  typeof REASONING_RETENTION_HOLD_STATUSES[number];


/**
 * Recommended record disposition.
 *
 * These values are recommendations only.
 */
export const REASONING_RETENTION_DISPOSITIONS =
  Object.freeze([
    "retain",
    "retain-on-hold",
    "review",
    "archive-eligible",
    "delete-eligible",
    "unresolved",
  ] as const);


export type ReasoningRetentionDisposition =
  typeof REASONING_RETENTION_DISPOSITIONS[number];


/**
 * Aggregate retention outcomes.
 */
export const REASONING_RETENTION_OUTCOMES =
  Object.freeze([
    "retained",
    "held",
    "action-eligible",
    "mixed",
    "unresolved",
    "not-applicable",
  ] as const);


export type ReasoningRetentionOutcome =
  typeof REASONING_RETENTION_OUTCOMES[number];


/**
 * Retention duration declaration.
 */
export type ReasoningRetentionPeriod =
  | {
      readonly mode:
        "duration";

      readonly durationMilliseconds:
        number;
    }
  | {
      readonly mode:
        "until";

      readonly retainUntil:
        string;
    }
  | {
      readonly mode:
        "indefinite";
    }
  | {
      readonly mode:
        "unknown";

      readonly unknowns:
        readonly string[];
    };


/**
 * Policy applicability filter.
 *
 * Empty eventKinds or boundaries mean the rule does not restrict that
 * dimension.
 */
export interface ReasoningRetentionScope {
  readonly eventKinds:
    readonly ReasoningAuditEventKind[];

  readonly boundaries:
    readonly ReasoningAuditBoundary[];

  readonly planIds:
    readonly ReasoningPlanId[];

  readonly stepIds:
    readonly ReasoningPlanStepId[];

  readonly actorKinds:
    readonly ReasoningAuditActor["kind"][];

  readonly customLabels:
    readonly string[];
}


/**
 * One retention rule.
 *
 * When several active rules apply to the same event, the longest
 * calculable retention period wins. Indefinite retention outranks every
 * finite period.
 *
 * Unknown applicable rules preserve unresolved structure and never
 * shorten retention.
 */
export interface ReasoningRetentionRule {
  readonly id:
    ReasoningRetentionRuleId;

  readonly status:
    "active"
    | "inactive"
    | "retired"
    | "historical";

  readonly name:
    string;

  readonly description:
    string;

  readonly scope:
    ReasoningRetentionScope;

  readonly trigger:
    ReasoningRetentionTrigger;

  /**
   * Required when trigger is custom.
   */
  readonly customTrigger?:
    string;

  readonly period:
    ReasoningRetentionPeriod;

  /**
   * Recommended disposition after the retention boundary.
   *
   * Only review, archive-eligible, and delete-eligible are valid terminal
   * recommendations.
   */
  readonly dispositionAfterExpiry:
    "review"
    | "archive-eligible"
    | "delete-eligible";

  readonly priority:
    number;

  readonly rationale:
    string;

  readonly authorityReference?:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Canonical retention policy.
 */
export interface ReasoningRetentionPolicy {
  readonly id:
    ReasoningRetentionPolicyId;

  readonly status:
    ReasoningRetentionPolicyStatus;

  readonly name:
    string;

  readonly version:
    string;

  readonly description:
    string;

  /**
   * Applied when no active rule matches an event.
   *
   * An unknown default period produces unresolved retention rather than
   * permission to dispose of the record.
   */
  readonly defaultPeriod:
    ReasoningRetentionPeriod;

  readonly defaultDispositionAfterExpiry:
    "review"
    | "archive-eligible"
    | "delete-eligible";

  readonly rules:
    readonly ReasoningRetentionRule[];

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly effectiveFrom:
    string;

  readonly effectiveUntil?:
    string;
}


/**
 * One explicitly declared retention hold.
 */
export interface ReasoningRetentionHold {
  readonly id:
    ReasoningRetentionHoldId;

  readonly status:
    ReasoningRetentionHoldStatus;

  readonly kind:
    ReasoningRetentionHoldKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly eventIds:
    readonly ReasoningAuditEventId[];

  readonly planIds:
    readonly ReasoningPlanId[];

  readonly stepIds:
    readonly ReasoningPlanStepId[];

  readonly reason:
    string;

  readonly authorityReference?:
    string;

  readonly effectiveFrom:
    string;

  readonly effectiveUntil?:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Retention result for one audit event.
 */
export interface ReasoningAuditEventRetentionResult {
  readonly eventId:
    ReasoningAuditEventId;

  readonly disposition:
    ReasoningRetentionDisposition;

  readonly applicableRuleIds:
    readonly ReasoningRetentionRuleId[];

  readonly activeHoldIds:
    readonly ReasoningRetentionHoldId[];

  readonly triggerAt?:
    string;

  readonly retainUntil?:
    string;

  readonly expired:
    boolean;

  readonly reason:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Canonical retention assessment.
 *
 * This artifact recommends disposition. It performs no disposition.
 */
export interface ReasoningRetentionAssessment {
  readonly id:
    ReasoningRetentionAssessmentId;

  readonly type:
    typeof REASONING_RETENTION_ASSESSMENT_TYPE;

  readonly auditLogId:
    ReasoningAuditLogId;

  readonly policyId:
    ReasoningRetentionPolicyId;

  readonly policyVersion:
    string;

  readonly outcome:
    ReasoningRetentionOutcome;

  readonly results:
    readonly ReasoningAuditEventRetentionResult[];

  readonly retainedEventIds:
    readonly ReasoningAuditEventId[];

  readonly heldEventIds:
    readonly ReasoningAuditEventId[];

  readonly reviewEligibleEventIds:
    readonly ReasoningAuditEventId[];

  readonly archiveEligibleEventIds:
    readonly ReasoningAuditEventId[];

  readonly deleteEligibleEventIds:
    readonly ReasoningAuditEventId[];

  readonly unresolvedEventIds:
    readonly ReasoningAuditEventId[];

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly attribution:
    ReasoningAttribution;

  readonly evaluatedAt:
    string;
}


/**
 * Retention-evaluator construction options.
 */
export interface CreateReasoningRetentionAssessmentOptions {
  readonly holds?:
    readonly ReasoningRetentionHold[];

  /**
   * Explicit evaluation time.
   *
   * Supplying this separately from runtime.now() makes retention testing
   * deterministic without claiming that the value is trusted legal time.
   */
  readonly evaluatedAt?:
    string;

  readonly attribution:
    ReasoningAttribution;

  readonly runtime?:
    Partial<
      ReasoningPlannerRuntime
    >;
}


/**
 * Evaluate one audit log against an explicit retention policy.
 *
 * This function calculates disposition eligibility only.
 */
export function createReasoningRetentionAssessment(
  log:
    ReasoningAuditLog,

  policy:
    ReasoningRetentionPolicy,

  options:
    CreateReasoningRetentionAssessmentOptions,
): ReasoningRetentionAssessment {
  assertReasoningAuditLog(
    log,
  );

  validateRetentionPolicy(
    policy,
  );

  validateRetentionAssessmentOptions(
    options,
  );

  const runtime =
    createPlannerRuntime(
      options.runtime,
    );

  const evaluatedAt =
    options.evaluatedAt
    ?? runtime.now();

  validatePlannerTimestamp(
    evaluatedAt,
    "reasoningRetentionAssessment.evaluatedAt",
  );

  const holds =
    options.holds
    ?? [];

  validateRetentionHolds(
    holds,
  );

  const policyApplicable =
    isRetentionPolicyEffective(
      policy,
      evaluatedAt,
    );

  const results =
    Object.freeze(
      log.events.map(
        event =>
          policyApplicable
            ? evaluateAuditEventRetention({
                event,
                log,
                policy,
                holds,
                evaluatedAt,
              })
            : createInactivePolicyRetentionResult(
                event,
                policy,
              ),
      ),
    );

  const outcome =
    determineRetentionOutcome(
      policy,
      policyApplicable,
      results,
    );

  const assessment:
    ReasoningRetentionAssessment = {
      id:
        runtime.createId(
          "reasoning_retention_assessment",
        ),

      type:
        REASONING_RETENTION_ASSESSMENT_TYPE,

      auditLogId:
        log.id,

      policyId:
        policy.id,

      policyVersion:
        policy.version,

      outcome,

      results,

      retainedEventIds:
        selectRetentionEventIds(
          results,
          "retain",
        ),

      heldEventIds:
        selectRetentionEventIds(
          results,
          "retain-on-hold",
        ),

      reviewEligibleEventIds:
        selectRetentionEventIds(
          results,
          "review",
        ),

      archiveEligibleEventIds:
        selectRetentionEventIds(
          results,
          "archive-eligible",
        ),

      deleteEligibleEventIds:
        selectRetentionEventIds(
          results,
          "delete-eligible",
        ),

      unresolvedEventIds:
        selectRetentionEventIds(
          results,
          "unresolved",
        ),

      evidenceIds:
        uniquePlannerStrings([
          ...policy.evidenceIds,

          ...results.flatMap(
            result =>
              result.evidenceIds,
          ),
        ]),

      unknowns:
        uniquePlannerStrings([
          ...policy.unknowns,

          ...results.flatMap(
            result =>
              result.unknowns,
          ),
        ]),

      conflicts:
        uniquePlannerStrings([
          ...policy.conflicts,

          ...results.flatMap(
            result =>
              result.conflicts,
          ),
        ]),

      attribution:
        freezePlannerAttribution(
          options.attribution,
        ),

      evaluatedAt,
    };

  assertReasoningRetentionAssessment(
    assessment,
  );

  return deepFreezePlanner(
    assessment,
  );
}


/**
 * Evaluate retention for one event.
 */
function evaluateAuditEventRetention(
  input:
    {
      readonly event:
        ReasoningAuditEvent;

      readonly log:
        ReasoningAuditLog;

      readonly policy:
        ReasoningRetentionPolicy;

      readonly holds:
        readonly ReasoningRetentionHold[];

      readonly evaluatedAt:
        string;
    },
): ReasoningAuditEventRetentionResult {
  const {
    event,
    log,
    policy,
    holds,
    evaluatedAt,
  } = input;

  const applicableRules =
    policy.rules
      .filter(
        rule =>
          rule.status === "active"
          && retentionRuleApplies(
            rule,
            event,
          ),
      )
      .sort(
        (
          first,
          second,
        ) =>
          second.priority
          - first.priority,
      );

  const activeHolds =
    holds.filter(
      hold =>
        retentionHoldApplies(
          hold,
          event,
          evaluatedAt,
        ),
    );

  const evidenceIds:
    string[] = [
      ...event.evidenceIds,
      ...policy.evidenceIds,

      ...applicableRules.flatMap(
        rule =>
          rule.evidenceIds,
      ),

      ...activeHolds.flatMap(
        hold =>
          hold.evidenceIds,
      ),
  ];

  const unknowns:
    string[] = [
      ...event.unknowns,
      ...policy.unknowns,

      ...applicableRules.flatMap(
        rule =>
          rule.unknowns,
      ),

      ...activeHolds.flatMap(
        hold =>
          hold.unknowns,
      ),
  ];

  const conflicts:
    string[] = [
      ...event.conflicts,
      ...policy.conflicts,

      ...applicableRules.flatMap(
        rule =>
          rule.conflicts,
      ),

      ...activeHolds.flatMap(
        hold =>
          hold.conflicts,
      ),
  ];

  if (
    activeHolds.length > 0
  ) {
    return deepFreezePlanner({
      eventId:
        event.id,

      disposition:
        "retain-on-hold",

      applicableRuleIds:
        frozenPlannerStrings(
          applicableRules.map(
            rule =>
              rule.id,
          ),
        ),

      activeHoldIds:
        frozenPlannerStrings(
          activeHolds.map(
            hold =>
              hold.id,
          ),
        ),

      expired:
        false,

      reason:
        "active-retention-hold",

      evidenceIds:
        uniquePlannerStrings(
          evidenceIds,
        ),

      unknowns:
        uniquePlannerStrings(
          unknowns,
        ),

      conflicts:
        uniquePlannerStrings(
          conflicts,
        ),
    });
  }

  const applicablePeriods =
    applicableRules.length > 0
      ? applicableRules.map(
          rule => ({
            rule,
            period:
              rule.period,

            disposition:
              rule
                .dispositionAfterExpiry,
          }),
        )
      : [
          {
            rule:
              undefined,

            period:
              policy.defaultPeriod,

            disposition:
              policy
                .defaultDispositionAfterExpiry,
          },
        ];

  if (
    applicablePeriods.some(
      candidate =>
        candidate.period.mode
        === "unknown",
    )
  ) {
    unknowns.push(
      "One or more applicable retention periods are unresolved.",
    );

    return deepFreezePlanner({
      eventId:
        event.id,

      disposition:
        "unresolved",

      applicableRuleIds:
        frozenPlannerStrings(
          applicableRules.map(
            rule =>
              rule.id,
          ),
        ),

      activeHoldIds:
        Object.freeze([]),

      expired:
        false,

      reason:
        "retention-period-unresolved",

      evidenceIds:
        uniquePlannerStrings(
          evidenceIds,
        ),

      unknowns:
        uniquePlannerStrings(
          unknowns,
        ),

      conflicts:
        uniquePlannerStrings(
          conflicts,
        ),
    });
  }

  if (
    applicablePeriods.some(
      candidate =>
        candidate.period.mode
        === "indefinite",
    )
  ) {
    return deepFreezePlanner({
      eventId:
        event.id,

      disposition:
        "retain",

      applicableRuleIds:
        frozenPlannerStrings(
          applicableRules.map(
            rule =>
              rule.id,
          ),
        ),

      activeHoldIds:
        Object.freeze([]),

      expired:
        false,

      reason:
        "indefinite-retention",

      evidenceIds:
        uniquePlannerStrings(
          evidenceIds,
        ),

      unknowns:
        uniquePlannerStrings(
          unknowns,
        ),

      conflicts:
        uniquePlannerStrings(
          conflicts,
        ),
    });
  }

  const calculated =
    applicablePeriods.map(
      candidate => {
        const triggerAt =
          resolveRetentionTrigger({
            trigger:
              candidate.rule?.trigger
              ?? "recorded-at",

        ...(candidate.rule?.customTrigger !== undefined
          ? { customTrigger: candidate.rule.customTrigger }
          : {}),

        event,
        log,
      });

        if (
          triggerAt === undefined
        ) {
          return {
            ...candidate,

            triggerAt:
              undefined,

            retainUntil:
              undefined,
          };
        }

        return {
          ...candidate,

          triggerAt,

          retainUntil:
            calculateRetentionBoundary(
              candidate.period,
              triggerAt,
            ),
        };
      },
    );

  if (
    calculated.some(
      candidate =>
        candidate.triggerAt
          === undefined
        || candidate.retainUntil
          === undefined,
    )
  ) {
    unknowns.push(
      "One or more applicable retention boundaries could not be calculated.",
    );

    return deepFreezePlanner({
      eventId:
        event.id,

      disposition:
        "unresolved",

      applicableRuleIds:
        frozenPlannerStrings(
          applicableRules.map(
            rule =>
              rule.id,
          ),
        ),

      activeHoldIds:
        Object.freeze([]),

      expired:
        false,

      reason:
        "retention-boundary-unresolved",

      evidenceIds:
        uniquePlannerStrings(
          evidenceIds,
        ),

      unknowns:
        uniquePlannerStrings(
          unknowns,
        ),

      conflicts:
        uniquePlannerStrings(
          conflicts,
        ),
    });
  }

  const selected =
    calculated.reduce(
      (
        current,
        candidate,
      ) =>
        Date.parse(
          candidate.retainUntil as string,
        ) > Date.parse(
          current.retainUntil as string,
        )
          ? candidate
          : current,
    );

    const retainUntil =
      selected.retainUntil as string;

    const triggerAt =
      selected.triggerAt as string;

  const expired =
    Date.parse(
      evaluatedAt,
    ) >= Date.parse(
      retainUntil,
    );

  return deepFreezePlanner({
    eventId:
      event.id,

    disposition:
      expired
        ? selected.disposition
        : "retain",

    applicableRuleIds:
      frozenPlannerStrings(
        applicableRules.map(
          rule =>
            rule.id,
        ),
      ),

    activeHoldIds:
      Object.freeze([]),

    triggerAt,

    retainUntil,

    expired,

    reason:
      expired
        ? "retention-boundary-reached"
        : "retention-period-active",

    evidenceIds:
      uniquePlannerStrings(
        evidenceIds,
      ),

    unknowns:
      uniquePlannerStrings(
        unknowns,
      ),

    conflicts:
      uniquePlannerStrings(
        conflicts,
      ),
  });
}


/**
 * Return whether one rule applies to one audit event.
 */
function retentionRuleApplies(
  rule:
    ReasoningRetentionRule,

  event:
    ReasoningAuditEvent,
): boolean {
  const scope =
    rule.scope;

  if (
    scope.eventKinds.length > 0
    && !scope.eventKinds.includes(
      event.kind,
    )
  ) {
    return false;
  }

  if (
    scope.boundaries.length > 0
    && !scope.boundaries.includes(
      event.boundary,
    )
  ) {
    return false;
  }

  if (
    scope.planIds.length > 0
    && (
      event.lineage.planId
        === undefined
      || !scope.planIds.includes(
        event.lineage.planId,
      )
    )
  ) {
    return false;
  }

  if (
    scope.stepIds.length > 0
    && (
      event.lineage.planStepId
        === undefined
      || !scope.stepIds.includes(
        event.lineage.planStepId,
      )
    )
  ) {
    return false;
  }

  if (
    scope.actorKinds.length > 0
    && (
      event.actor === undefined
      || !scope.actorKinds.includes(
        event.actor.kind,
      )
    )
  ) {
    return false;
  }

  if (
    scope.customLabels.length > 0
  ) {
    return false;
  }

  return true;
}


/**
 * Return whether one active hold applies to one event.
 */
function retentionHoldApplies(
  hold:
    ReasoningRetentionHold,

  event:
    ReasoningAuditEvent,

  evaluatedAt:
    string,
): boolean {
  if (
    hold.status !== "active"
  ) {
    return false;
  }

  if (
    Date.parse(
      evaluatedAt,
    ) < Date.parse(
      hold.effectiveFrom,
    )
  ) {
    return false;
  }

  if (
    hold.effectiveUntil !== undefined
    && Date.parse(
      evaluatedAt,
    ) >= Date.parse(
      hold.effectiveUntil,
    )
  ) {
    return false;
  }

  const hasScope =
    hold.eventIds.length > 0
    || hold.planIds.length > 0
    || hold.stepIds.length > 0;

  if (
    !hasScope
  ) {
    return true;
  }

  return (
    hold.eventIds.includes(
      event.id,
    )
    || (
      event.lineage.planId
      !== undefined
      && hold.planIds.includes(
        event.lineage.planId,
      )
    )
    || (
      event.lineage.planStepId
      !== undefined
      && hold.stepIds.includes(
        event.lineage.planStepId,
      )
    )
  );
}


/**
 * Resolve the timestamp from which retention begins.
 */
function resolveRetentionTrigger(
  input:
    {
      readonly trigger:
        ReasoningRetentionTrigger;

      readonly customTrigger?:
        string;

      readonly event:
        ReasoningAuditEvent;

      readonly log:
        ReasoningAuditLog;
    },
): string
  | undefined {
  switch (
    input.trigger
  ) {
    case "occurred-at":
      return input.event
        .occurredAt;

    case "recorded-at":
      return input.event
        .recordedAt;

    case "log-created-at":
      return input.log
        .createdAt;

    case "log-updated-at":
      return input.log
        .updatedAt;

    case "authorization-assessed-at":
      return input.event.boundary
        === "authorization"
          ? input.event
              .occurredAt
          : undefined;

    case "custom":
      return undefined;
  }
}


/**
 * Calculate one finite retention boundary.
 */
function calculateRetentionBoundary(
  period:
    ReasoningRetentionPeriod,

  triggerAt:
    string,
): string
  | undefined {
  if (
    period.mode === "until"
  ) {
    return period.retainUntil;
  }

  if (
    period.mode !== "duration"
  ) {
    return undefined;
  }

  const boundary =
    Date.parse(
      triggerAt,
    )
    + period.durationMilliseconds;

  if (
    !Number.isFinite(
      boundary,
    )
  ) {
    return undefined;
  }

  return new Date(
    boundary,
  ).toISOString();
}


/**
 * Create a result when the policy is not currently applicable.
 */
function createInactivePolicyRetentionResult(
  event:
    ReasoningAuditEvent,

  policy:
    ReasoningRetentionPolicy,
): ReasoningAuditEventRetentionResult {
  return deepFreezePlanner({
    eventId:
      event.id,

    disposition:
      "unresolved",

    applicableRuleIds:
      Object.freeze([]),

    activeHoldIds:
      Object.freeze([]),

    expired:
      false,

    reason:
      "retention-policy-not-effective",

    evidenceIds:
      uniquePlannerStrings([
        ...event.evidenceIds,
        ...policy.evidenceIds,
      ]),

    unknowns:
      uniquePlannerStrings([
        ...event.unknowns,
        ...policy.unknowns,
        "Retention policy is not currently effective.",
      ]),

    conflicts:
      uniquePlannerStrings([
        ...event.conflicts,
        ...policy.conflicts,
      ]),
  });
}


/**
 * Determine whether a policy is effective at the evaluation time.
 */
function isRetentionPolicyEffective(
  policy:
    ReasoningRetentionPolicy,

  evaluatedAt:
    string,
): boolean {
  if (
    policy.status !== "active"
  ) {
    return false;
  }

  const time =
    Date.parse(
      evaluatedAt,
    );

  return (
    time >= Date.parse(
      policy.effectiveFrom,
    )
    && (
      policy.effectiveUntil
      === undefined
      || time < Date.parse(
        policy.effectiveUntil,
      )
    )
  );
}


/**
 * Determine aggregate retention outcome.
 */
function determineRetentionOutcome(
  policy:
    ReasoningRetentionPolicy,

  policyApplicable:
    boolean,

  results:
    readonly ReasoningAuditEventRetentionResult[],
): ReasoningRetentionOutcome {
  if (
    !policyApplicable
  ) {
    return "not-applicable";
  }

  if (
    results.some(
      result =>
        result.disposition
        === "unresolved",
    )
  ) {
    return "unresolved";
  }

  if (
    results.length === 0
  ) {
    return policy.status
      === "active"
        ? "retained"
        : "not-applicable";
  }

  const dispositions =
    new Set(
      results.map(
        result =>
          result.disposition,
      ),
    );

  if (
    dispositions.size > 1
  ) {
    return "mixed";
  }

  if (
    dispositions.has(
      "retain-on-hold",
    )
  ) {
    return "held";
  }

  if (
    dispositions.has(
      "review",
    )
    || dispositions.has(
      "archive-eligible",
    )
    || dispositions.has(
      "delete-eligible",
    )
  ) {
    return "action-eligible";
  }

  return "retained";
}


/**
 * Validate a retention assessment crossing a boundary.
 */
export function assertReasoningRetentionAssessment(
  value:
    unknown,
): asserts value is ReasoningRetentionAssessment {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_RETENTION_ASSESSMENT",
      "Reasoning retention assessment must be an ordinary object.",
    );
  }

  if (
    value.type
    !== REASONING_RETENTION_ASSESSMENT_TYPE
  ) {
    throw plannerError(
      "INVALID_REASONING_RETENTION_ASSESSMENT_TYPE",
      "Retention assessment has an invalid type discriminator.",
    );
  }

  validatePlannerRequiredString(
    value.id,
    "reasoningRetentionAssessment.id",
  );

  validatePlannerRequiredString(
    value.auditLogId,
    "reasoningRetentionAssessment.auditLogId",
  );

  validatePlannerRequiredString(
    value.policyId,
    "reasoningRetentionAssessment.policyId",
  );

  validatePlannerRequiredString(
    value.policyVersion,
    "reasoningRetentionAssessment.policyVersion",
  );

  if (
    !isReasoningRetentionOutcome(
      value.outcome,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_RETENTION_OUTCOME",
      "Retention assessment has an unsupported outcome.",
    );
  }

  validateRetentionResults(
    value.results,
  );

  validatePlannerStringCollection(
    value.retainedEventIds,
    "reasoningRetentionAssessment.retainedEventIds",
  );

  validatePlannerStringCollection(
    value.heldEventIds,
    "reasoningRetentionAssessment.heldEventIds",
  );

  validatePlannerStringCollection(
    value.reviewEligibleEventIds,
    "reasoningRetentionAssessment.reviewEligibleEventIds",
  );

  validatePlannerStringCollection(
    value.archiveEligibleEventIds,
    "reasoningRetentionAssessment.archiveEligibleEventIds",
  );

  validatePlannerStringCollection(
    value.deleteEligibleEventIds,
    "reasoningRetentionAssessment.deleteEligibleEventIds",
  );

  validatePlannerStringCollection(
    value.unresolvedEventIds,
    "reasoningRetentionAssessment.unresolvedEventIds",
  );

  validatePlannerStringCollection(
    value.evidenceIds,
    "reasoningRetentionAssessment.evidenceIds",
  );

  validatePlannerStringCollection(
    value.unknowns,
    "reasoningRetentionAssessment.unknowns",
  );

  validatePlannerStringCollection(
    value.conflicts,
    "reasoningRetentionAssessment.conflicts",
  );

  validatePlannerAttribution(
    value.attribution,
  );

  validatePlannerTimestamp(
    value.evaluatedAt,
    "reasoningRetentionAssessment.evaluatedAt",
  );

  validateRetentionAssessmentSemantics(
    value as unknown as
      ReasoningRetentionAssessment,
  );
}


/**
 * Non-throwing retention-assessment guard.
 */
export function isReasoningRetentionAssessment(
  value:
    unknown,
): value is ReasoningRetentionAssessment {
  try {
    assertReasoningRetentionAssessment(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Retention vocabulary guards.
 */
export function isReasoningRetentionPolicyStatus(
  value:
    unknown,
): value is ReasoningRetentionPolicyStatus {
  return includesPlannerString(
    REASONING_RETENTION_POLICY_STATUSES,
    value,
  );
}


export function isReasoningRetentionTrigger(
  value:
    unknown,
): value is ReasoningRetentionTrigger {
  return includesPlannerString(
    REASONING_RETENTION_TRIGGERS,
    value,
  );
}


export function isReasoningRetentionMode(
  value:
    unknown,
): value is ReasoningRetentionMode {
  return includesPlannerString(
    REASONING_RETENTION_MODES,
    value,
  );
}


export function isReasoningRetentionHoldKind(
  value:
    unknown,
): value is ReasoningRetentionHoldKind {
  return includesPlannerString(
    REASONING_RETENTION_HOLD_KINDS,
    value,
  );
}


export function isReasoningRetentionHoldStatus(
  value:
    unknown,
): value is ReasoningRetentionHoldStatus {
  return includesPlannerString(
    REASONING_RETENTION_HOLD_STATUSES,
    value,
  );
}


export function isReasoningRetentionDisposition(
  value:
    unknown,
): value is ReasoningRetentionDisposition {
  return includesPlannerString(
    REASONING_RETENTION_DISPOSITIONS,
    value,
  );
}


export function isReasoningRetentionOutcome(
  value:
    unknown,
): value is ReasoningRetentionOutcome {
  return includesPlannerString(
    REASONING_RETENTION_OUTCOMES,
    value,
  );
}


/**
 * Return one event-retention result.
 */
export function getReasoningRetentionResult(
  assessment:
    ReasoningRetentionAssessment,

  eventId:
    ReasoningAuditEventId,
): ReasoningAuditEventRetentionResult
  | undefined {
  assertReasoningRetentionAssessment(
    assessment,
  );

  validatePlannerRequiredString(
    eventId,
    "eventId",
  );

  return assessment.results.find(
    result =>
      result.eventId === eventId,
  );
}


/**
 * Return whether any event is eligible for deletion review.
 *
 * Eligibility is not deletion authorization.
 */
export function hasDeleteEligibleReasoningAuditEvents(
  assessment:
    ReasoningRetentionAssessment,
): boolean {
  assertReasoningRetentionAssessment(
    assessment,
  );

  return assessment
    .deleteEligibleEventIds
    .length > 0;
}


/**
 * Return whether an active hold prevents disposition of any event.
 */
export function hasHeldReasoningAuditEvents(
  assessment:
    ReasoningRetentionAssessment,
): boolean {
  assertReasoningRetentionAssessment(
    assessment,
  );

  return assessment.heldEventIds
    .length > 0;
}


/**
 * Return whether unresolved retention remains.
 */
export function hasUnresolvedReasoningRetention(
  assessment:
    ReasoningRetentionAssessment,
): boolean {
  assertReasoningRetentionAssessment(
    assessment,
  );

  return (
    assessment.outcome
      === "unresolved"
    || assessment.unresolvedEventIds
      .length > 0
    || assessment.unknowns.length > 0
    || assessment.conflicts.length > 0
  );
}


/**
 * Select event IDs by disposition.
 */
function selectRetentionEventIds(
  results:
    readonly ReasoningAuditEventRetentionResult[],

  disposition:
    ReasoningRetentionDisposition,
): readonly ReasoningAuditEventId[] {
  return frozenPlannerStrings(
    results
      .filter(
        result =>
          result.disposition
          === disposition,
      )
      .map(
        result =>
          result.eventId,
      ),
  );
}


/**
 * Validate retention-policy structure.
 */
function validateRetentionPolicy(
  value:
    unknown,
): asserts value is ReasoningRetentionPolicy {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_RETENTION_POLICY",
      "Reasoning retention policy must be an ordinary object.",
    );
  }

  validatePlannerRequiredString(
    value.id,
    "reasoningRetentionPolicy.id",
  );

  if (
    !isReasoningRetentionPolicyStatus(
      value.status,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_RETENTION_POLICY_STATUS",
      "Retention policy has an unsupported status.",
    );
  }

  validatePlannerRequiredString(
    value.name,
    "reasoningRetentionPolicy.name",
  );

  validatePlannerRequiredString(
    value.version,
    "reasoningRetentionPolicy.version",
  );

  validatePlannerRequiredString(
    value.description,
    "reasoningRetentionPolicy.description",
  );

  validateRetentionPeriod(
    value.defaultPeriod,
    "reasoningRetentionPolicy.defaultPeriod",
  );

  validateTerminalRetentionDisposition(
    value.defaultDispositionAfterExpiry,
    "reasoningRetentionPolicy.defaultDispositionAfterExpiry",
  );

  validateRetentionRules(
    value.rules,
  );

  validatePlannerStringCollection(
    value.evidenceIds,
    "reasoningRetentionPolicy.evidenceIds",
  );

  validatePlannerStringCollection(
    value.unknowns,
    "reasoningRetentionPolicy.unknowns",
  );

  validatePlannerStringCollection(
    value.conflicts,
    "reasoningRetentionPolicy.conflicts",
  );

  validatePlannerTimestamp(
    value.effectiveFrom,
    "reasoningRetentionPolicy.effectiveFrom",
  );

  if (
    value.effectiveUntil
    !== undefined
  ) {
    validatePlannerTimestamp(
      value.effectiveUntil,
      "reasoningRetentionPolicy.effectiveUntil",
    );

    if (
      Date.parse(
        value.effectiveUntil,
      ) <= Date.parse(
        value.effectiveFrom,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_RETENTION_POLICY_VALIDITY",
        "Retention policy effectiveUntil must follow effectiveFrom.",
      );
    }
  }

  if (
    value.defaultPeriod.mode
    === "unknown"
    && value.unknowns.length
      === 0
    && value.defaultPeriod
      .unknowns.length === 0
  ) {
    throw plannerError(
      "UNKNOWN_RETENTION_POLICY_WITHOUT_UNKNOWN",
      "Unknown default retention requires explicit unknown structure.",
    );
  }
}


/**
 * Validate retention rules.
 */
function validateRetentionRules(
  value:
    unknown,
): asserts value is readonly ReasoningRetentionRule[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_RETENTION_RULES",
      "Retention rules must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const rule
    of value
  ) {
    if (
      !isOrdinaryPlannerRecord(
        rule,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_RETENTION_RULE",
        "Retention rule must be an ordinary object.",
      );
    }

    validatePlannerRequiredString(
      rule.id,
      "reasoningRetentionRule.id",
    );

    if (
      rule.status !== "active"
      && rule.status !== "inactive"
      && rule.status !== "retired"
      && rule.status !== "historical"
    ) {
      throw plannerError(
        "INVALID_REASONING_RETENTION_RULE_STATUS",
        "Retention rule has an unsupported status.",
      );
    }

    validatePlannerRequiredString(
      rule.name,
      "reasoningRetentionRule.name",
    );

    validatePlannerRequiredString(
      rule.description,
      "reasoningRetentionRule.description",
    );

    validateRetentionScope(
      rule.scope,
    );

    if (
      !isReasoningRetentionTrigger(
        rule.trigger,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_RETENTION_TRIGGER",
        "Retention rule has an unsupported trigger.",
      );
    }

    if (
      rule.customTrigger
      !== undefined
    ) {
      validatePlannerStructuralName(
        rule.customTrigger,
        "reasoningRetentionRule.customTrigger",
      );
    }

    if (
      rule.trigger === "custom"
      && rule.customTrigger
        === undefined
    ) {
      throw plannerError(
        "CUSTOM_RETENTION_TRIGGER_WITHOUT_NAME",
        "Custom retention trigger requires customTrigger.",
      );
    }

    if (
      rule.trigger !== "custom"
      && rule.customTrigger
        !== undefined
    ) {
      throw plannerError(
        "NONCUSTOM_RETENTION_TRIGGER_WITH_CUSTOM_NAME",
        "Only custom retention triggers may declare customTrigger.",
      );
    }

    validateRetentionPeriod(
      rule.period,
      "reasoningRetentionRule.period",
    );

    validateTerminalRetentionDisposition(
      rule.dispositionAfterExpiry,
      "reasoningRetentionRule.dispositionAfterExpiry",
    );

    validatePlannerNonNegativeInteger(
      rule.priority,
      "reasoningRetentionRule.priority",
    );

    validatePlannerRequiredString(
      rule.rationale,
      "reasoningRetentionRule.rationale",
    );

    if (
      rule.authorityReference
      !== undefined
    ) {
      validatePlannerRequiredString(
        rule.authorityReference,
        "reasoningRetentionRule.authorityReference",
      );
    }

    validatePlannerStringCollection(
      rule.evidenceIds,
      "reasoningRetentionRule.evidenceIds",
    );

    validatePlannerStringCollection(
      rule.unknowns,
      "reasoningRetentionRule.unknowns",
    );

    validatePlannerStringCollection(
      rule.conflicts,
      "reasoningRetentionRule.conflicts",
    );

    ids.push(
      rule.id as string,
    );
  }

  assertUniquePlannerStrings(
    ids,
    "reasoningRetentionPolicy.rules",
  );
}


/**
 * Validate one retention scope.
 */
function validateRetentionScope(
  value:
    unknown,
): asserts value is ReasoningRetentionScope {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_RETENTION_SCOPE",
      "Retention scope must be an ordinary object.",
    );
  }

  if (
    !Array.isArray(
      value.eventKinds,
    )
    || value.eventKinds.some(
      item =>
        !isReasoningAuditEventKind(
          item,
        ),
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_RETENTION_SCOPE",
      "Retention scope contains an unsupported audit-event kind.",
    );
  }

  if (
    !Array.isArray(
      value.boundaries,
    )
    || value.boundaries.some(
      item =>
        !isReasoningAuditBoundary(
          item,
        ),
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_RETENTION_SCOPE",
      "Retention scope contains an unsupported audit boundary.",
    );
  }

  validatePlannerStringCollection(
    value.planIds,
    "reasoningRetentionScope.planIds",
  );

  validatePlannerStringCollection(
    value.stepIds,
    "reasoningRetentionScope.stepIds",
  );

  if (
    !Array.isArray(
      value.actorKinds,
    )
    || value.actorKinds.some(
      item =>
        item !== "user"
        && item !== "service"
        && item !== "agent"
        && item !== "process"
        && item !== "device"
        && item !== "external"
        && item !== "unknown",
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_RETENTION_SCOPE",
      "Retention scope contains an unsupported actor kind.",
    );
  }

  validatePlannerStringCollection(
    value.customLabels,
    "reasoningRetentionScope.customLabels",
  );
}


/**
 * Validate one retention period.
 */
function validateRetentionPeriod(
  value:
    unknown,

  path:
    string,
): asserts value is ReasoningRetentionPeriod {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
    || !isReasoningRetentionMode(
      value.mode,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_RETENTION_PERIOD",
      `${path} is invalid.`,
      path,
    );
  }

  switch (
    value.mode
  ) {
    case "duration":
      validatePlannerPositiveInteger(
        value.durationMilliseconds,
        `${path}.durationMilliseconds`,
      );
      return;

    case "until":
      validatePlannerTimestamp(
        value.retainUntil,
        `${path}.retainUntil`,
      );
      return;

    case "indefinite":
      return;

    case "unknown":
      validatePlannerStringCollection(
        value.unknowns,
        `${path}.unknowns`,
      );

      if (
        value.unknowns.length === 0
      ) {
        throw plannerError(
          "UNKNOWN_RETENTION_PERIOD_WITHOUT_UNKNOWN",
          "Unknown retention period requires explicit unknown structure.",
          path,
        );
      }

      return;
  }
}


/**
 * Validate retention holds.
 */
function validateRetentionHolds(
  value:
    unknown,
): asserts value is readonly ReasoningRetentionHold[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_RETENTION_HOLDS",
      "Retention holds must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const hold
    of value
  ) {
    if (
      !isOrdinaryPlannerRecord(
        hold,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_RETENTION_HOLD",
        "Retention hold must be an ordinary object.",
      );
    }

    validatePlannerRequiredString(
      hold.id,
      "reasoningRetentionHold.id",
    );

    if (
      !isReasoningRetentionHoldStatus(
        hold.status,
      )
      || !isReasoningRetentionHoldKind(
        hold.kind,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_RETENTION_HOLD",
        "Retention hold contains unsupported vocabulary.",
      );
    }

    if (
      hold.customKind !== undefined
    ) {
      validatePlannerStructuralName(
        hold.customKind,
        "reasoningRetentionHold.customKind",
      );
    }

    if (
      hold.kind === "custom"
      && hold.customKind === undefined
    ) {
      throw plannerError(
        "CUSTOM_RETENTION_HOLD_WITHOUT_KIND",
        "Custom retention hold requires customKind.",
      );
    }

    if (
      hold.kind !== "custom"
      && hold.customKind !== undefined
    ) {
      throw plannerError(
        "NONCUSTOM_RETENTION_HOLD_WITH_CUSTOM_KIND",
        "Only custom retention holds may declare customKind.",
      );
    }

    validatePlannerStringCollection(
      hold.eventIds,
      "reasoningRetentionHold.eventIds",
    );

    validatePlannerStringCollection(
      hold.planIds,
      "reasoningRetentionHold.planIds",
    );

    validatePlannerStringCollection(
      hold.stepIds,
      "reasoningRetentionHold.stepIds",
    );

    validatePlannerRequiredString(
      hold.reason,
      "reasoningRetentionHold.reason",
    );

    if (
      hold.authorityReference
      !== undefined
    ) {
      validatePlannerRequiredString(
        hold.authorityReference,
        "reasoningRetentionHold.authorityReference",
      );
    }

    validatePlannerTimestamp(
      hold.effectiveFrom,
      "reasoningRetentionHold.effectiveFrom",
    );

    if (
      hold.effectiveUntil
      !== undefined
    ) {
      validatePlannerTimestamp(
        hold.effectiveUntil,
        "reasoningRetentionHold.effectiveUntil",
      );

      if (
        Date.parse(
          hold.effectiveUntil,
        ) <= Date.parse(
          hold.effectiveFrom,
        )
      ) {
        throw plannerError(
          "INVALID_REASONING_RETENTION_HOLD_VALIDITY",
          "Retention hold effectiveUntil must follow effectiveFrom.",
        );
      }
    }

    validatePlannerStringCollection(
      hold.evidenceIds,
      "reasoningRetentionHold.evidenceIds",
    );

    validatePlannerStringCollection(
      hold.unknowns,
      "reasoningRetentionHold.unknowns",
    );

    validatePlannerStringCollection(
      hold.conflicts,
      "reasoningRetentionHold.conflicts",
    );

    if (
      (
        hold.kind === "unknown"
        || hold.status === "unknown"
      )
      && hold.unknowns.length === 0
    ) {
      throw plannerError(
        "UNKNOWN_RETENTION_HOLD_WITHOUT_UNKNOWN",
        "Unknown retention hold structure requires an explicit unknown.",
      );
    }

    ids.push(
      hold.id as string,
    );
  }

  assertUniquePlannerStrings(
    ids,
    "reasoningRetentionHolds",
  );
}


/**
 * Validate assessment options.
 */
function validateRetentionAssessmentOptions(
  value:
    unknown,
): asserts value is CreateReasoningRetentionAssessmentOptions {
  if (
    !isOrdinaryPlannerRecord(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_RETENTION_ASSESSMENT_OPTIONS",
      "Retention assessment options must be an ordinary object.",
    );
  }

  if (
    value.holds !== undefined
  ) {
    validateRetentionHolds(
      value.holds,
    );
  }

  if (
    value.evaluatedAt !== undefined
  ) {
    validatePlannerTimestamp(
      value.evaluatedAt,
      "reasoningRetentionAssessment.evaluatedAt",
    );
  }

  validatePlannerAttribution(
    value.attribution,
  );

  if (
    value.runtime !== undefined
  ) {
    validatePlannerRuntimeInput(
      value.runtime,
    );
  }
}


/**
 * Validate event-retention results.
 */
function validateRetentionResults(
  value:
    unknown,
): asserts value is readonly ReasoningAuditEventRetentionResult[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_RETENTION_RESULTS",
      "Retention results must be an array.",
    );
  }

  const eventIds:
    string[] = [];

  for (
    const result
    of value
  ) {
    if (
      !isOrdinaryPlannerRecord(
        result,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_RETENTION_RESULT",
        "Retention result must be an ordinary object.",
      );
    }

    validatePlannerRequiredString(
      result.eventId,
      "reasoningRetentionResult.eventId",
    );

    if (
      !isReasoningRetentionDisposition(
        result.disposition,
      )
    ) {
      throw plannerError(
        "INVALID_REASONING_RETENTION_DISPOSITION",
        "Retention result has an unsupported disposition.",
      );
    }

    validatePlannerStringCollection(
      result.applicableRuleIds,
      "reasoningRetentionResult.applicableRuleIds",
    );

    validatePlannerStringCollection(
      result.activeHoldIds,
      "reasoningRetentionResult.activeHoldIds",
    );

    if (
      result.triggerAt !== undefined
    ) {
      validatePlannerTimestamp(
        result.triggerAt,
        "reasoningRetentionResult.triggerAt",
      );
    }

    if (
      result.retainUntil !== undefined
    ) {
      validatePlannerTimestamp(
        result.retainUntil,
        "reasoningRetentionResult.retainUntil",
      );
    }

    if (
      typeof result.expired
      !== "boolean"
    ) {
      throw plannerError(
        "INVALID_REASONING_RETENTION_RESULT",
        "Retention result expired flag must be boolean.",
      );
    }

    validatePlannerRequiredString(
      result.reason,
      "reasoningRetentionResult.reason",
    );

    validatePlannerStringCollection(
      result.evidenceIds,
      "reasoningRetentionResult.evidenceIds",
    );

    validatePlannerStringCollection(
      result.unknowns,
      "reasoningRetentionResult.unknowns",
    );

    validatePlannerStringCollection(
      result.conflicts,
      "reasoningRetentionResult.conflicts",
    );

    if (
      result.disposition
        === "retain-on-hold"
      && result.activeHoldIds.length
        === 0
    ) {
      throw plannerError(
        "HELD_RETENTION_RESULT_WITHOUT_HOLD",
        "Hold disposition requires an active hold reference.",
      );
    }

    if (
      result.disposition
        === "unresolved"
      && result.unknowns.length === 0
      && result.conflicts.length === 0
    ) {
      throw plannerError(
        "UNRESOLVED_RETENTION_WITHOUT_STRUCTURE",
        "Unresolved retention requires an unknown or conflict.",
      );
    }

    if (
      (
        result.disposition
          === "archive-eligible"
        || result.disposition
          === "delete-eligible"
        || result.disposition
          === "review"
      )
      && !result.expired
    ) {
      throw plannerError(
        "RETENTION_ACTION_ELIGIBLE_BEFORE_EXPIRY",
        "Disposition action eligibility requires an expired retention boundary.",
      );
    }

    eventIds.push(
      result.eventId as string,
    );
  }

  assertUniquePlannerStrings(
    eventIds,
    "reasoningRetentionAssessment.results",
  );
}


/**
 * Validate aggregate retention semantics.
 */
function validateRetentionAssessmentSemantics(
  assessment:
    ReasoningRetentionAssessment,
): void {
  const resultIds =
    new Set(
      assessment.results.map(
        result =>
          result.eventId,
      ),
    );

  const partitioned = [
    ...assessment.retainedEventIds,
    ...assessment.heldEventIds,
    ...assessment.reviewEligibleEventIds,
    ...assessment.archiveEligibleEventIds,
    ...assessment.deleteEligibleEventIds,
    ...assessment.unresolvedEventIds,
  ];

  if (
    partitioned.length
    !== resultIds.size
    || new Set(
      partitioned,
    ).size !== partitioned.length
    || partitioned.some(
      eventId =>
        !resultIds.has(
          eventId,
        ),
    )
  ) {
    throw plannerError(
      "INVALID_REASONING_RETENTION_PARTITION",
      "Retention disposition collections must partition all results exactly once.",
    );
  }
}


/**
 * Validate a terminal post-expiry disposition.
 */
function validateTerminalRetentionDisposition(
  value:
    unknown,

  path:
    string,
): asserts value is
  | "review"
  | "archive-eligible"
  | "delete-eligible" {
  if (
    value !== "review"
    && value !== "archive-eligible"
    && value !== "delete-eligible"
  ) {
    throw plannerError(
      "INVALID_REASONING_RETENTION_DISPOSITION",
      `${path} has an unsupported disposition.`,
      path,
    );
  }
}


/**
 * Section 7 extends ReasoningPlannerErrorCode.
 *
 * Add these members to the union declared in Section 3:
 *
 *   | "INVALID_REASONING_RETENTION_POLICY"
 *   | "INVALID_REASONING_RETENTION_POLICY_STATUS"
 *   | "INVALID_REASONING_RETENTION_POLICY_VALIDITY"
 *   | "UNKNOWN_RETENTION_POLICY_WITHOUT_UNKNOWN"
 *   | "INVALID_REASONING_RETENTION_RULES"
 *   | "INVALID_REASONING_RETENTION_RULE"
 *   | "INVALID_REASONING_RETENTION_RULE_STATUS"
 *   | "INVALID_REASONING_RETENTION_SCOPE"
 *   | "INVALID_REASONING_RETENTION_TRIGGER"
 *   | "CUSTOM_RETENTION_TRIGGER_WITHOUT_NAME"
 *   | "NONCUSTOM_RETENTION_TRIGGER_WITH_CUSTOM_NAME"
 *   | "INVALID_REASONING_RETENTION_PERIOD"
 *   | "UNKNOWN_RETENTION_PERIOD_WITHOUT_UNKNOWN"
 *   | "INVALID_REASONING_RETENTION_DISPOSITION"
 *   | "INVALID_REASONING_RETENTION_HOLDS"
 *   | "INVALID_REASONING_RETENTION_HOLD"
 *   | "INVALID_REASONING_RETENTION_HOLD_VALIDITY"
 *   | "CUSTOM_RETENTION_HOLD_WITHOUT_KIND"
 *   | "NONCUSTOM_RETENTION_HOLD_WITH_CUSTOM_KIND"
 *   | "UNKNOWN_RETENTION_HOLD_WITHOUT_UNKNOWN"
 *   | "INVALID_REASONING_RETENTION_ASSESSMENT_OPTIONS"
 *   | "INVALID_REASONING_RETENTION_ASSESSMENT"
 *   | "INVALID_REASONING_RETENTION_ASSESSMENT_TYPE"
 *   | "INVALID_REASONING_RETENTION_OUTCOME"
 *   | "INVALID_REASONING_RETENTION_RESULTS"
 *   | "INVALID_REASONING_RETENTION_RESULT"
 *   | "HELD_RETENTION_RESULT_WITHOUT_HOLD"
 *   | "UNRESOLVED_RETENTION_WITHOUT_STRUCTURE"
 *   | "RETENTION_ACTION_ELIGIBLE_BEFORE_EXPIRY"
 *   | "INVALID_REASONING_RETENTION_PARTITION"
 */

