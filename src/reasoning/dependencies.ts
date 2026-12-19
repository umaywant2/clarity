/**
 * NIMMS / Reasoning
 * Canonical dependency analysis.
 *
 * A DependencyAnalyzer examines explicitly declared relationships among
 * reasoning propositions. It records whether dependencies are satisfied,
 * blocked, unresolved, cyclic, inactive, or unavailable.
 *
 * It preserves:
 *
 *   - stable dependency and analysis identity;
 *   - explicit source and target proposition references;
 *   - dependency kind, requirement, and lifecycle;
 *   - proposition and derivation lineage;
 *   - direct and transitive dependency structure;
 *   - cycle detection;
 *   - evidence and assumption lineage;
 *   - unknowns and conflicts;
 *   - attribution and analysis time.
 *
 * It does NOT:
 *
 *   - infer dependencies from natural language;
 *   - invent missing propositions;
 *   - treat sequence as causation;
 *   - establish causal truth;
 *   - execute dependent work;
 *   - repair blocked dependencies;
 *   - resolve contradictions;
 *   - mutate the reasoning result;
 *   - plan corrective actions;
 *   - invoke an LLM;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   dependency declared   != dependency proven
 *   dependency present    != dependency satisfied
 *   prerequisite          != cause
 *   earlier               != causal
 *   downstream            != less important
 *   missing proposition   != failed proposition
 *   unsupported           != false
 *   blocked               != impossible
 *   cycle detected        != cycle resolved
 *   transitive path       != direct edge
 *   evidence attached     != evidence true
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


/**
 * Structural discriminator.
 */
export const DEPENDENCY_ANALYSIS_TYPE =
  "nimms-dependency-analysis" as const;


/**
 * Stable identities.
 */
export type ReasoningDependencyId =
  string;


export type DependencyAnalysisId =
  string;


/**
 * Dependency lifecycle.
 */
export const REASONING_DEPENDENCY_STATUSES =
  Object.freeze([
    "active",
    "inactive",
    "retired",
    "historical",
  ] as const);


export type ReasoningDependencyStatus =
  typeof REASONING_DEPENDENCY_STATUSES[number];


/**
 * Dependency kinds.
 *
 * These are declared structural categories. They do not establish
 * causality merely by being recorded.
 */
export const REASONING_DEPENDENCY_KINDS =
  Object.freeze([
    "logical",
    "informational",
    "evidential",
    "assumptive",
    "procedural",
    "resource",
    "temporal",
    "causal-claim",
    "custom",
    "unknown",
  ] as const);


export type ReasoningDependencyKind =
  typeof REASONING_DEPENDENCY_KINDS[number];


/**
 * Requirement modes.
 *
 * `supported`
 *     The prerequisite proposition must be supported.
 *
 * `available`
 *     The prerequisite proposition must exist regardless of state.
 *
 * `resolved`
 *     The prerequisite must exist and must not be unknown or
 *     contradicted.
 *
 * `not-supported`
 *     The prerequisite must exist and must not be supported.
 *
 * `custom`
 *     Evaluation is delegated to an injected evaluator.
 */
export const REASONING_DEPENDENCY_REQUIREMENTS =
  Object.freeze([
    "supported",
    "available",
    "resolved",
    "not-supported",
    "custom",
  ] as const);


export type ReasoningDependencyRequirement =
  typeof REASONING_DEPENDENCY_REQUIREMENTS[number];


/**
 * Individual dependency outcomes.
 */
export const REASONING_DEPENDENCY_OUTCOMES =
  Object.freeze([
    "satisfied",
    "blocked",
    "unresolved",
    "cyclic",
    "not-applicable",
  ] as const);


export type ReasoningDependencyOutcome =
  typeof REASONING_DEPENDENCY_OUTCOMES[number];


/**
 * Aggregate analysis outcomes.
 */
export const DEPENDENCY_ANALYSIS_OUTCOMES =
  Object.freeze([
    "satisfied",
    "blocked",
    "unresolved",
    "cyclic",
    "not-applicable",
  ] as const);


export type DependencyAnalysisOutcome =
  typeof DEPENDENCY_ANALYSIS_OUTCOMES[number];


/**
 * One explicit dependency edge.
 *
 * `prerequisitePropositionId`
 *     Proposition upon which another proposition depends.
 *
 * `dependentPropositionId`
 *     Proposition whose availability or support is conditioned by the
 *     prerequisite.
 */
export interface ReasoningDependency {
  readonly id:
    ReasoningDependencyId;

  readonly status:
    ReasoningDependencyStatus;

  readonly kind:
    ReasoningDependencyKind;

  readonly requirement:
    ReasoningDependencyRequirement;

  /**
   * Required when kind or requirement is custom.
   */
  readonly customRequirement?:
    string;

  readonly prerequisitePropositionId:
    ReasoningPropositionId;

  readonly dependentPropositionId:
    ReasoningPropositionId;

  readonly name:
    string;

  readonly description:
    string;

  readonly rationale:
    string;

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
 * Custom dependency evaluator.
 */
export interface CustomDependencyEvaluator {
  readonly name:
    string;

  evaluate(
    input:
      {
        readonly dependency:
          ReasoningDependency;

        readonly prerequisite:
          ReasoningProposition;

        readonly dependent:
          ReasoningProposition;
      },
  ):
    | {
        readonly outcome:
          "satisfied"
          | "blocked"
          | "unresolved";

        readonly reason:
          string;

        readonly unknowns?:
          readonly string[];

        readonly conflicts?:
          readonly string[];
      };
}


/**
 * One dependency evaluation result.
 */
export interface ReasoningDependencyResult {
  readonly dependencyId:
    ReasoningDependencyId;

  readonly kind:
    ReasoningDependencyKind;

  readonly requirement:
    ReasoningDependencyRequirement;

  readonly outcome:
    ReasoningDependencyOutcome;

  readonly prerequisitePropositionId:
    ReasoningPropositionId;

  readonly dependentPropositionId:
    ReasoningPropositionId;

  readonly prerequisiteState?:
    ReasoningProposition["state"];

  readonly dependentState?:
    ReasoningProposition["state"];

  readonly prerequisiteStepIds:
    readonly ReasoningStepId[];

  readonly dependentStepIds:
    readonly ReasoningStepId[];

  readonly reason:
    string;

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
 * One detected directed cycle.
 *
 * `propositionIds` contains the cycle members in traversal order.
 *
 * `dependencyIds` contains the edges connecting those members.
 */
export interface ReasoningDependencyCycle {
  readonly id:
    string;

  readonly propositionIds:
    readonly ReasoningPropositionId[];

  readonly dependencyIds:
    readonly ReasoningDependencyId[];
}


/**
 * Canonical immutable dependency analysis.
 */
export interface DependencyAnalysis {
  readonly id:
    DependencyAnalysisId;

  readonly type:
    typeof DEPENDENCY_ANALYSIS_TYPE;

  readonly reasoningResultId:
    string;

  readonly outcome:
    DependencyAnalysisOutcome;

  readonly results:
    readonly ReasoningDependencyResult[];

  readonly cycles:
    readonly ReasoningDependencyCycle[];

  readonly satisfiedDependencyIds:
    readonly ReasoningDependencyId[];

  readonly blockedDependencyIds:
    readonly ReasoningDependencyId[];

  readonly unresolvedDependencyIds:
    readonly ReasoningDependencyId[];

  readonly cyclicDependencyIds:
    readonly ReasoningDependencyId[];

  readonly notApplicableDependencyIds:
    readonly ReasoningDependencyId[];

  readonly rootPropositionIds:
    readonly ReasoningPropositionId[];

  readonly leafPropositionIds:
    readonly ReasoningPropositionId[];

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

  readonly analyzedAt:
    string;
}


/**
 * Injectable runtime.
 */
export interface DependencyAnalyzerRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Analyzer construction options.
 */
export interface CreateDependencyAnalyzerOptions {
  readonly attribution:
    ReasoningAttribution;

  readonly customEvaluators?:
    readonly CustomDependencyEvaluator[];

  readonly runtime?:
    Partial<
      DependencyAnalyzerRuntime
    >;
}


/**
 * Public dependency-analysis boundary.
 */
export interface DependencyAnalyzer {
  analyze(
    reasoning:
      ReasoningResult,

    dependencies:
      readonly ReasoningDependency[],
  ): DependencyAnalysis;
}


/**
 * Create one canonical dependency analyzer.
 */
export function createDependencyAnalyzer(
  options:
    CreateDependencyAnalyzerOptions,
): DependencyAnalyzer {
  validateOptions(
    options,
  );

  const attribution =
    freezeAttribution(
      options.attribution,
    );

  const runtime =
    createRuntime(
      options.runtime,
    );

  const customEvaluators =
    new Map<
      string,
      CustomDependencyEvaluator
    >();

  for (
    const evaluator
    of options.customEvaluators
      ?? []
  ) {
    customEvaluators.set(
      evaluator.name,
      evaluator,
    );
  }

  return Object.freeze({
    analyze(
      reasoning:
        ReasoningResult,

      dependencies:
        readonly ReasoningDependency[],
    ): DependencyAnalysis {
      assertReasoningResult(
        reasoning,
      );

      validateDependencies(
        dependencies,
      );

      validateDependencyAssumptions(
        reasoning,
        dependencies,
      );

      const analyzedAt =
        runtime.now();

      validateTimestamp(
        analyzedAt,
        "dependencyAnalysis.analyzedAt",
      );

      const activeDependencies =
        dependencies.filter(
          dependency =>
            dependency.status === "active",
        );

      const cycles =
        detectDependencyCycles(
          activeDependencies,
          runtime,
        );

      const cyclicIds =
        new Set(
          cycles.flatMap(
            cycle =>
              cycle.dependencyIds,
          ),
        );

      const results =
        Object.freeze(
          dependencies.map(
            dependency => {
              if (
                dependency.status
                !== "active"
              ) {
                return createInactiveResult(
                  reasoning,
                  dependency,
                );
              }

              if (
                cyclicIds.has(
                  dependency.id,
                )
              ) {
                return createCyclicResult(
                  reasoning,
                  dependency,
                );
              }

              return evaluateDependency(
                reasoning,
                dependency,
                customEvaluators,
              );
            },
          ),
        );

      const graph =
        createGraphSummary(
          activeDependencies,
        );

      const analysis:
        DependencyAnalysis = {
          id:
            runtime.createId(
              "dependency_analysis",
            ),

          type:
            DEPENDENCY_ANALYSIS_TYPE,

          reasoningResultId:
            reasoning.id,

          outcome:
            determineAnalysisOutcome(
              results,
            ),

          results,

          cycles,

          satisfiedDependencyIds:
            selectDependencyIds(
              results,
              "satisfied",
            ),

          blockedDependencyIds:
            selectDependencyIds(
              results,
              "blocked",
            ),

          unresolvedDependencyIds:
            selectDependencyIds(
              results,
              "unresolved",
            ),

          cyclicDependencyIds:
            selectDependencyIds(
              results,
              "cyclic",
            ),

          notApplicableDependencyIds:
            selectDependencyIds(
              results,
              "not-applicable",
            ),

          rootPropositionIds:
            graph.rootPropositionIds,

          leafPropositionIds:
            graph.leafPropositionIds,

          evidenceIds:
            uniqueStrings(
              results.flatMap(
                result =>
                  result.evidenceIds,
              ),
            ),

          assumptionIds:
            uniqueStrings(
              results.flatMap(
                result =>
                  result.assumptionIds,
              ),
            ),

          unknowns:
            uniqueStrings(
              results.flatMap(
                result =>
                  result.unknowns,
              ),
            ),

          conflicts:
            uniqueStrings(
              results.flatMap(
                result =>
                  result.conflicts,
              ),
            ),

          attribution,

          analyzedAt,
        };

      assertDependencyAnalysis(
        analysis,
      );

      return deepFreeze(
        analysis,
      );
    },
  });
}


/**
 * Evaluate one standalone dependency.
 *
 * Standalone evaluation does not detect graph cycles because a single
 * dependency edge cannot represent a multi-edge cycle.
 */
export function evaluateReasoningDependency(
  reasoning:
    ReasoningResult,

  dependency:
    ReasoningDependency,

  customEvaluators:
    readonly CustomDependencyEvaluator[] = [],
): ReasoningDependencyResult {
  assertReasoningResult(
    reasoning,
  );

  validateDependencies([
    dependency,
  ]);

  validateDependencyAssumptions(
    reasoning,
    [
      dependency,
    ],
  );

  if (
    dependency.status !== "active"
  ) {
    return createInactiveResult(
      reasoning,
      dependency,
    );
  }

  const evaluators =
    new Map(
      customEvaluators.map(
        evaluator => [
          evaluator.name,
          evaluator,
        ],
      ),
    );

  return evaluateDependency(
    reasoning,
    dependency,
    evaluators,
  );
}


/**
 * Evaluate one active, acyclic dependency.
 */
function evaluateDependency(
  reasoning:
    ReasoningResult,

  dependency:
    ReasoningDependency,

  customEvaluators:
    ReadonlyMap<
      string,
      CustomDependencyEvaluator
    >,
): ReasoningDependencyResult {
  const prerequisite =
    getReasoningProposition(
      reasoning,
      dependency
        .prerequisitePropositionId,
    );

  const dependent =
    getReasoningProposition(
      reasoning,
      dependency
        .dependentPropositionId,
    );

  if (
    prerequisite === undefined
    || dependent === undefined
  ) {
    return createMissingResult(
      reasoning,
      dependency,
      prerequisite,
      dependent,
    );
  }

  switch (
    dependency.requirement
  ) {
    case "available":
      return createResult(
        reasoning,
        dependency,
        prerequisite,
        dependent,
        "satisfied",
        "prerequisite-available",
      );

    case "supported":
      if (
        prerequisite.state === "unknown"
      ) {
        return createResult(
          reasoning,
          dependency,
          prerequisite,
          dependent,
          "unresolved",
          "prerequisite-state-unknown",
          prerequisite.unknowns,
          prerequisite.conflicts,
        );
      }

      if (
        prerequisite.state
        === "contradicted"
      ) {
        return createResult(
          reasoning,
          dependency,
          prerequisite,
          dependent,
          "unresolved",
          "prerequisite-state-contradicted",
          prerequisite.unknowns,
          prerequisite.conflicts,
        );
      }

      return createResult(
        reasoning,
        dependency,
        prerequisite,
        dependent,
        prerequisite.state
          === "supported"
          ? "satisfied"
          : "blocked",
        prerequisite.state
          === "supported"
          ? "prerequisite-supported"
          : "prerequisite-not-supported",
      );

    case "resolved":
      if (
        prerequisite.state === "unknown"
        || prerequisite.state
          === "contradicted"
      ) {
        return createResult(
          reasoning,
          dependency,
          prerequisite,
          dependent,
          "unresolved",
          prerequisite.state
            === "unknown"
            ? "prerequisite-unresolved"
            : "prerequisite-contradicted",
          prerequisite.unknowns,
          prerequisite.conflicts,
        );
      }

      return createResult(
        reasoning,
        dependency,
        prerequisite,
        dependent,
        "satisfied",
        "prerequisite-resolved",
      );

    case "not-supported":
      if (
        prerequisite.state === "unknown"
        || prerequisite.state
          === "contradicted"
      ) {
        return createResult(
          reasoning,
          dependency,
          prerequisite,
          dependent,
          "unresolved",
          "prerequisite-support-unresolved",
          prerequisite.unknowns,
          prerequisite.conflicts,
        );
      }

      return createResult(
        reasoning,
        dependency,
        prerequisite,
        dependent,
        prerequisite.state
          !== "supported"
          ? "satisfied"
          : "blocked",
        prerequisite.state
          !== "supported"
          ? "prerequisite-not-supported"
          : "prerequisite-supported",
      );

    case "custom": {
      const evaluator =
        dependency.customRequirement
        !== undefined
          ? customEvaluators.get(
              dependency.customRequirement,
            )
          : undefined;

      if (
        evaluator === undefined
      ) {
        return createResult(
          reasoning,
          dependency,
          prerequisite,
          dependent,
          "unresolved",
          "custom-dependency-evaluator-missing",
          [
            `Custom evaluator ${dependency.customRequirement ?? "unknown"} is unavailable.`,
          ],
        );
      }

      const custom =
        evaluator.evaluate({
          dependency,
          prerequisite,
          dependent,
        });

      validateCustomResult(
        custom,
      );

      return createResult(
        reasoning,
        dependency,
        prerequisite,
        dependent,
        custom.outcome,
        custom.reason,
        custom.unknowns
          ?? [],
        custom.conflicts
          ?? [],
      );
    }
  }
}


/**
 * Create one immutable dependency result.
 */
function createResult(
  reasoning:
    ReasoningResult,

  dependency:
    ReasoningDependency,

  prerequisite:
    ReasoningProposition,

  dependent:
    ReasoningProposition,

  outcome:
    ReasoningDependencyOutcome,

  reason:
    string,

  additionalUnknowns:
    readonly string[] = [],

  additionalConflicts:
    readonly string[] = [],
): ReasoningDependencyResult {
  return deepFreeze({
    dependencyId:
      dependency.id,

    kind:
      dependency.kind,

    requirement:
      dependency.requirement,

    outcome,

    prerequisitePropositionId:
      dependency
        .prerequisitePropositionId,

    dependentPropositionId:
      dependency
        .dependentPropositionId,

    prerequisiteState:
      prerequisite.state,

    dependentState:
      dependent.state,

    prerequisiteStepIds:
      getStepIds(
        reasoning,
        prerequisite.id,
      ),

    dependentStepIds:
      getStepIds(
        reasoning,
        dependent.id,
      ),

    reason,

    evidenceIds:
      uniqueStrings([
        ...dependency.evidenceIds,
        ...prerequisite.evidenceIds,
        ...dependent.evidenceIds,
      ]),

    assumptionIds:
      uniqueStrings([
        ...dependency.assumptionIds,
        ...prerequisite.assumptionIds,
        ...dependent.assumptionIds,

        ...(prerequisite.role
          === "assumption"
          ? [
              prerequisite.id,
            ]
          : []),

        ...(dependent.role
          === "assumption"
          ? [
              dependent.id,
            ]
          : []),
      ]),

    unknowns:
      uniqueStrings([
        ...dependency.unknowns,
        ...prerequisite.unknowns,
        ...dependent.unknowns,
        ...additionalUnknowns,
      ]),

    conflicts:
      uniqueStrings([
        ...dependency.conflicts,
        ...prerequisite.conflicts,
        ...dependent.conflicts,
        ...additionalConflicts,
      ]),
  });
}


/**
 * Missing proposition references remain unresolved.
 */
function createMissingResult(
  reasoning:
    ReasoningResult,

  dependency:
    ReasoningDependency,

  prerequisite:
    ReasoningProposition
    | undefined,

  dependent:
    ReasoningProposition
    | undefined,
): ReasoningDependencyResult {
  const prerequisiteValue =
    prerequisite
    ?? createUnavailableProposition(
      dependency
        .prerequisitePropositionId,
    );

  const dependentValue =
    dependent
    ?? createUnavailableProposition(
      dependency
        .dependentPropositionId,
    );

  return createResult(
    reasoning,
    dependency,
    prerequisiteValue,
    dependentValue,
    "unresolved",
    "dependency-proposition-missing",
    [
      ...(prerequisite === undefined
        ? [
            `Prerequisite proposition ${dependency.prerequisitePropositionId} is missing.`,
          ]
        : []),

      ...(dependent === undefined
        ? [
            `Dependent proposition ${dependency.dependentPropositionId} is missing.`,
          ]
        : []),
    ],
  );
}


/**
 * Inactive dependencies remain inspectable as not applicable.
 */
function createInactiveResult(
  reasoning:
    ReasoningResult,

  dependency:
    ReasoningDependency,
): ReasoningDependencyResult {
  const prerequisite =
    getReasoningProposition(
      reasoning,
      dependency
        .prerequisitePropositionId,
    )
    ?? createUnavailableProposition(
      dependency
        .prerequisitePropositionId,
    );

  const dependent =
    getReasoningProposition(
      reasoning,
      dependency
        .dependentPropositionId,
    )
    ?? createUnavailableProposition(
      dependency
        .dependentPropositionId,
    );

  return createResult(
    reasoning,
    dependency,
    prerequisite,
    dependent,
    "not-applicable",
    "dependency-not-active",
  );
}


/**
 * Cyclic dependencies remain explicit rather than being evaluated as
 * ordinary prerequisite satisfaction.
 */
function createCyclicResult(
  reasoning:
    ReasoningResult,

  dependency:
    ReasoningDependency,
): ReasoningDependencyResult {
  const prerequisite =
    getReasoningProposition(
      reasoning,
      dependency
        .prerequisitePropositionId,
    )
    ?? createUnavailableProposition(
      dependency
        .prerequisitePropositionId,
    );

  const dependent =
    getReasoningProposition(
      reasoning,
      dependency
        .dependentPropositionId,
    )
    ?? createUnavailableProposition(
      dependency
        .dependentPropositionId,
    );

  return createResult(
    reasoning,
    dependency,
    prerequisite,
    dependent,
    "cyclic",
    "dependency-participates-in-cycle",
    [],
    [
      `Dependency ${dependency.id} participates in a directed cycle.`,
    ],
  );
}


/**
 * Explicit placeholder for an unavailable referenced proposition.
 */
function createUnavailableProposition(
  id:
    ReasoningPropositionId,
): ReasoningProposition {
  return Object.freeze({
    id,

    role:
      "premise",

    statement:
      "Unavailable proposition",

    state:
      "unknown",

    evidenceIds:
      Object.freeze([]),

    assumptionIds:
      Object.freeze([]),

    unknowns:
      Object.freeze([
        "Referenced proposition is unavailable.",
      ]),

    conflicts:
      Object.freeze([]),
  });
}


/**
 * Detect directed dependency cycles.
 *
 * The algorithm uses depth-first traversal over active dependency edges.
 * Duplicate rotations of the same cycle are collapsed through a
 * canonical cycle key.
 */
function detectDependencyCycles(
  dependencies:
    readonly ReasoningDependency[],

  runtime:
    DependencyAnalyzerRuntime,
): readonly ReasoningDependencyCycle[] {
  const outgoing =
    new Map<
      ReasoningPropositionId,
      ReasoningDependency[]
    >();

  for (
    const dependency
    of dependencies
  ) {
    const edges =
      outgoing.get(
        dependency
          .prerequisitePropositionId,
      )
      ?? [];

    edges.push(
      dependency,
    );

    outgoing.set(
      dependency
        .prerequisitePropositionId,
      edges,
    );
  }

  const visiting =
    new Set<
      ReasoningPropositionId
    >();

  const visited =
    new Set<
      ReasoningPropositionId
    >();

  const propositionStack:
    ReasoningPropositionId[] = [];

  const dependencyStack:
    ReasoningDependencyId[] = [];

  const cycleKeys =
    new Set<string>();

  const cycles:
    ReasoningDependencyCycle[] = [];

  const visit =
    (
      propositionId:
        ReasoningPropositionId,
    ): void => {
      visiting.add(
        propositionId,
      );

      propositionStack.push(
        propositionId,
      );

      for (
        const dependency
        of outgoing.get(
          propositionId,
        )
        ?? []
      ) {
        const next =
          dependency
            .dependentPropositionId;

        if (
          visiting.has(
            next,
          )
        ) {
          const start =
            propositionStack
              .lastIndexOf(
                next,
              );

          const propositionIds =
            propositionStack.slice(
              start,
            );

          const dependencyIds = [
            ...dependencyStack.slice(
              start,
            ),
            dependency.id,
          ];

          const key =
            canonicalCycleKey(
              dependencyIds,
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
                    "dependency_cycle",
                  ),

                propositionIds:
                  frozenStrings(
                    propositionIds,
                  ),

                dependencyIds:
                  frozenStrings(
                    dependencyIds,
                  ),
              }),
            );
          }

          continue;
        }

        if (
          visited.has(
            next,
          )
        ) {
          continue;
        }

        dependencyStack.push(
          dependency.id,
        );

        visit(
          next,
        );

        dependencyStack.pop();
      }

      propositionStack.pop();

      visiting.delete(
        propositionId,
      );

      visited.add(
        propositionId,
      );
    };

  const propositionIds =
    uniqueStrings(
      dependencies.flatMap(
        dependency => [
          dependency
            .prerequisitePropositionId,
          dependency
            .dependentPropositionId,
        ],
      ),
    );

  for (
    const propositionId
    of propositionIds
  ) {
    if (
      !visited.has(
        propositionId,
      )
    ) {
      visit(
        propositionId,
      );
    }
  }

  return Object.freeze(
    cycles,
  );
}


/**
 * Canonicalize a cycle independently of its traversal rotation.
 */
function canonicalCycleKey(
  dependencyIds:
    readonly ReasoningDependencyId[],
): string {
  if (
    dependencyIds.length === 0
  ) {
    return "";
  }

  const rotations =
    dependencyIds.map(
      (
        _,
        index,
      ) =>
        [
          ...dependencyIds.slice(
            index,
          ),
          ...dependencyIds.slice(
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
 * Create root and leaf graph summaries.
 *
 * Root propositions have outgoing active edges and no incoming active
 * edges. Leaf propositions have incoming active edges and no outgoing
 * active edges.
 */
function createGraphSummary(
  dependencies:
    readonly ReasoningDependency[],
): {
  readonly rootPropositionIds:
    readonly ReasoningPropositionId[];

  readonly leafPropositionIds:
    readonly ReasoningPropositionId[];
} {
  const incoming =
    new Set<
      ReasoningPropositionId
    >();

  const outgoing =
    new Set<
      ReasoningPropositionId
    >();

  for (
    const dependency
    of dependencies
  ) {
    outgoing.add(
      dependency
        .prerequisitePropositionId,
    );

    incoming.add(
      dependency
        .dependentPropositionId,
    );
  }

  return {
    rootPropositionIds:
      frozenStrings(
        [
          ...outgoing,
        ].filter(
          propositionId =>
            !incoming.has(
              propositionId,
            ),
        ),
      ),

    leafPropositionIds:
      frozenStrings(
        [
          ...incoming,
        ].filter(
          propositionId =>
            !outgoing.has(
              propositionId,
            ),
        ),
      ),
  };
}


/**
 * Return all direct prerequisites of one proposition.
 */
export function getDirectPrerequisites(
  analysis:
    DependencyAnalysis,

  propositionId:
    ReasoningPropositionId,
): readonly ReasoningPropositionId[] {
  assertDependencyAnalysis(
    analysis,
  );

  validateRequiredString(
    propositionId,
    "propositionId",
  );

  return uniqueStrings(
    analysis.results
      .filter(
        result =>
          result.dependentPropositionId
          === propositionId
          && result.outcome
            !== "not-applicable",
      )
      .map(
        result =>
          result
            .prerequisitePropositionId,
      ),
  );
}


/**
 * Return all direct dependents of one proposition.
 */
export function getDirectDependents(
  analysis:
    DependencyAnalysis,

  propositionId:
    ReasoningPropositionId,
): readonly ReasoningPropositionId[] {
  assertDependencyAnalysis(
    analysis,
  );

  validateRequiredString(
    propositionId,
    "propositionId",
  );

  return uniqueStrings(
    analysis.results
      .filter(
        result =>
          result.prerequisitePropositionId
          === propositionId
          && result.outcome
            !== "not-applicable",
      )
      .map(
        result =>
          result
            .dependentPropositionId,
      ),
  );
}


/**
 * Return transitive prerequisites in traversal order.
 *
 * The result contains proposition identities only. It does not collapse
 * direct and transitive dependency semantics.
 */
export function getTransitivePrerequisites(
  analysis:
    DependencyAnalysis,

  propositionId:
    ReasoningPropositionId,
): readonly ReasoningPropositionId[] {
  assertDependencyAnalysis(
    analysis,
  );

  validateRequiredString(
    propositionId,
    "propositionId",
  );

  return traverseDependencies(
    analysis,
    propositionId,
    "prerequisites",
  );
}


/**
 * Return transitive dependents in traversal order.
 */
export function getTransitiveDependents(
  analysis:
    DependencyAnalysis,

  propositionId:
    ReasoningPropositionId,
): readonly ReasoningPropositionId[] {
  assertDependencyAnalysis(
    analysis,
  );

  validateRequiredString(
    propositionId,
    "propositionId",
  );

  return traverseDependencies(
    analysis,
    propositionId,
    "dependents",
  );
}


/**
 * Return one dependency result by identity.
 */
export function getDependencyResult(
  analysis:
    DependencyAnalysis,

  dependencyId:
    ReasoningDependencyId,
): ReasoningDependencyResult
  | undefined {
  assertDependencyAnalysis(
    analysis,
  );

  validateRequiredString(
    dependencyId,
    "dependencyId",
  );

  return analysis.results.find(
    result =>
      result.dependencyId
      === dependencyId,
  );
}


/**
 * Return whether blocked dependencies exist.
 */
export function hasBlockedDependencies(
  analysis:
    DependencyAnalysis,
): boolean {
  assertDependencyAnalysis(
    analysis,
  );

  return analysis.blockedDependencyIds
    .length > 0;
}


/**
 * Return whether unresolved dependency structure exists.
 */
export function hasUnresolvedDependencies(
  analysis:
    DependencyAnalysis,
): boolean {
  assertDependencyAnalysis(
    analysis,
  );

  return (
    analysis.outcome === "unresolved"
    || analysis.unresolvedDependencyIds
      .length > 0
    || analysis.unknowns.length > 0
    || analysis.conflicts.length > 0
  );
}


/**
 * Return whether the active dependency graph contains a cycle.
 */
export function hasDependencyCycle(
  analysis:
    DependencyAnalysis,
): boolean {
  assertDependencyAnalysis(
    analysis,
  );

  return (
    analysis.cycles.length > 0
    || analysis.cyclicDependencyIds
      .length > 0
  );
}


/**
 * Traverse the analyzed graph.
 */
function traverseDependencies(
  analysis:
    DependencyAnalysis,

  startingPropositionId:
    ReasoningPropositionId,

  direction:
    "prerequisites"
    | "dependents",
): readonly ReasoningPropositionId[] {
  const visited =
    new Set<
      ReasoningPropositionId
    >();

  const ordered:
    ReasoningPropositionId[] = [];

  const visit =
    (
      propositionId:
        ReasoningPropositionId,
    ): void => {
      const adjacent =
        direction === "prerequisites"
          ? getDirectPrerequisites(
              analysis,
              propositionId,
            )
          : getDirectDependents(
              analysis,
              propositionId,
            );

      for (
        const next
        of adjacent
      ) {
        if (
          next === startingPropositionId
          || visited.has(
            next,
          )
        ) {
          continue;
        }

        visited.add(
          next,
        );

        ordered.push(
          next,
        );

        visit(
          next,
        );
      }
    };

  visit(
    startingPropositionId,
  );

  return frozenStrings(
    ordered,
  );
}


/**
 * Validate aggregate dependency analysis.
 */
export function assertDependencyAnalysis(
  value:
    unknown,
): asserts value is DependencyAnalysis {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw dependencyError(
      "INVALID_DEPENDENCY_ANALYSIS",
      "Dependency analysis must be an ordinary object.",
    );
  }

  if (
    value.type
    !== DEPENDENCY_ANALYSIS_TYPE
  ) {
    throw dependencyError(
      "INVALID_DEPENDENCY_ANALYSIS_TYPE",
      "Dependency analysis has an invalid type discriminator.",
      "dependencyAnalysis.type",
    );
  }

  validateRequiredString(
    value.id,
    "dependencyAnalysis.id",
  );

  validateRequiredString(
    value.reasoningResultId,
    "dependencyAnalysis.reasoningResultId",
  );

  if (
    !isDependencyAnalysisOutcome(
      value.outcome,
    )
  ) {
    throw dependencyError(
      "INVALID_DEPENDENCY_ANALYSIS_OUTCOME",
      "Dependency analysis has an unsupported outcome.",
    );
  }

  validateResults(
    value.results,
  );

  validateCycles(
    value.cycles,
  );

  validateStringCollection(
    value.satisfiedDependencyIds,
    "dependencyAnalysis.satisfiedDependencyIds",
  );

  validateStringCollection(
    value.blockedDependencyIds,
    "dependencyAnalysis.blockedDependencyIds",
  );

  validateStringCollection(
    value.unresolvedDependencyIds,
    "dependencyAnalysis.unresolvedDependencyIds",
  );

  validateStringCollection(
    value.cyclicDependencyIds,
    "dependencyAnalysis.cyclicDependencyIds",
  );

  validateStringCollection(
    value.notApplicableDependencyIds,
    "dependencyAnalysis.notApplicableDependencyIds",
  );

  validateStringCollection(
    value.rootPropositionIds,
    "dependencyAnalysis.rootPropositionIds",
  );

  validateStringCollection(
    value.leafPropositionIds,
    "dependencyAnalysis.leafPropositionIds",
  );

  validateStringCollection(
    value.evidenceIds,
    "dependencyAnalysis.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "dependencyAnalysis.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "dependencyAnalysis.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "dependencyAnalysis.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.analyzedAt,
    "dependencyAnalysis.analyzedAt",
  );

  validateAnalysisSemantics(
    value as unknown as
      DependencyAnalysis,
  );
}


/**
 * Non-throwing analysis guard.
 */
export function isDependencyAnalysis(
  value:
    unknown,
): value is DependencyAnalysis {
  try {
    assertDependencyAnalysis(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Vocabulary guards.
 */
export function isReasoningDependencyStatus(
  value:
    unknown,
): value is ReasoningDependencyStatus {
  return includesString(
    REASONING_DEPENDENCY_STATUSES,
    value,
  );
}


export function isReasoningDependencyKind(
  value:
    unknown,
): value is ReasoningDependencyKind {
  return includesString(
    REASONING_DEPENDENCY_KINDS,
    value,
  );
}


export function isReasoningDependencyRequirement(
  value:
    unknown,
): value is ReasoningDependencyRequirement {
  return includesString(
    REASONING_DEPENDENCY_REQUIREMENTS,
    value,
  );
}


export function isReasoningDependencyOutcome(
  value:
    unknown,
): value is ReasoningDependencyOutcome {
  return includesString(
    REASONING_DEPENDENCY_OUTCOMES,
    value,
  );
}


export function isDependencyAnalysisOutcome(
  value:
    unknown,
): value is DependencyAnalysisOutcome {
  return includesString(
    DEPENDENCY_ANALYSIS_OUTCOMES,
    value,
  );
}


/**
 * Determine aggregate analysis outcome.
 */
function determineAnalysisOutcome(
  results:
    readonly ReasoningDependencyResult[],
): DependencyAnalysisOutcome {
  if (
    results.some(
      result =>
        result.outcome === "cyclic",
    )
  ) {
    return "cyclic";
  }

  if (
    results.some(
      result =>
        result.outcome === "blocked",
    )
  ) {
    return "blocked";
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
        === "not-applicable",
    )
  ) {
    return "not-applicable";
  }

  return "satisfied";
}


/**
 * Validate analyzer options.
 */
function validateOptions(
  options:
    CreateDependencyAnalyzerOptions,
): void {
  if (
    !isOrdinaryRecord(
      options,
    )
  ) {
    throw dependencyError(
      "INVALID_DEPENDENCY_ANALYZER_OPTIONS",
      "Dependency analyzer options must be an ordinary object.",
    );
  }

  validateAttribution(
    options.attribution,
  );

  if (
    options.customEvaluators
    !== undefined
  ) {
    validateCustomEvaluators(
      options.customEvaluators,
    );
  }
}


/**
 * Validate dependency declarations.
 */
function validateDependencies(
  value:
    unknown,
): asserts value is readonly ReasoningDependency[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw dependencyError(
      "INVALID_REASONING_DEPENDENCIES",
      "Reasoning dependencies must be an array.",
    );
  }

  const identifiers:
    string[] = [];

  const edges:
    string[] = [];

  for (
    const dependency
    of value
  ) {
    if (
      !isOrdinaryRecord(
        dependency,
      )
    ) {
      throw dependencyError(
        "INVALID_REASONING_DEPENDENCY",
        "Reasoning dependency must be an ordinary object.",
      );
    }

    validateRequiredString(
      dependency.id,
      "reasoningDependency.id",
    );

    if (
      !isReasoningDependencyStatus(
        dependency.status,
      )
    ) {
      throw dependencyError(
        "INVALID_REASONING_DEPENDENCY_STATUS",
        "Reasoning dependency has an unsupported status.",
      );
    }

    if (
      !isReasoningDependencyKind(
        dependency.kind,
      )
    ) {
      throw dependencyError(
        "INVALID_REASONING_DEPENDENCY_KIND",
        "Reasoning dependency has an unsupported kind.",
      );
    }

    if (
      !isReasoningDependencyRequirement(
        dependency.requirement,
      )
    ) {
      throw dependencyError(
        "INVALID_REASONING_DEPENDENCY_REQUIREMENT",
        "Reasoning dependency has an unsupported requirement.",
      );
    }

    if (
      dependency.customRequirement
      !== undefined
    ) {
      validateStructuralName(
        dependency.customRequirement,
        "reasoningDependency.customRequirement",
      );
    }

    validateRequiredString(
      dependency
        .prerequisitePropositionId,
      "reasoningDependency.prerequisitePropositionId",
    );

    validateRequiredString(
      dependency
        .dependentPropositionId,
      "reasoningDependency.dependentPropositionId",
    );

    validateRequiredString(
      dependency.name,
      "reasoningDependency.name",
    );

    validateRequiredString(
      dependency.description,
      "reasoningDependency.description",
    );

    validateRequiredString(
      dependency.rationale,
      "reasoningDependency.rationale",
    );

    validateStringCollection(
      dependency.evidenceIds,
      "reasoningDependency.evidenceIds",
    );

    validateStringCollection(
      dependency.assumptionIds,
      "reasoningDependency.assumptionIds",
    );

    validateStringCollection(
      dependency.unknowns,
      "reasoningDependency.unknowns",
    );

    validateStringCollection(
      dependency.conflicts,
      "reasoningDependency.conflicts",
    );

    validateDependencySemantics(
      dependency as unknown as
        ReasoningDependency,
    );

    identifiers.push(
      dependency.id as string,
    );

    edges.push(
      `${dependency.prerequisitePropositionId}\u0000${dependency.dependentPropositionId}`,
    );
  }

  assertUniqueStrings(
    identifiers,
    "reasoningDependencies",
  );

  assertUniqueStrings(
    edges,
    "reasoningDependencyEdges",
  );
}


/**
 * Validate dependency semantics.
 */
function validateDependencySemantics(
  dependency:
    ReasoningDependency,
): void {
  if (
    dependency
      .prerequisitePropositionId
    === dependency
      .dependentPropositionId
  ) {
    throw dependencyError(
      "SELF_DEPENDENCY",
      "A proposition cannot directly depend upon itself.",
    );
  }

  const custom =
    dependency.kind === "custom"
    || dependency.requirement
      === "custom";

  if (
    custom
    && dependency.customRequirement
      === undefined
  ) {
    throw dependencyError(
      "CUSTOM_DEPENDENCY_WITHOUT_REQUIREMENT",
      "Custom dependency requires a custom requirement name.",
    );
  }

  if (
    !custom
    && dependency.customRequirement
      !== undefined
  ) {
    throw dependencyError(
      "NONCUSTOM_DEPENDENCY_WITH_CUSTOM_REQUIREMENT",
      "Only custom dependencies may declare customRequirement.",
    );
  }

  if (
    dependency.kind === "unknown"
    && dependency.unknowns.length
      === 0
  ) {
    throw dependencyError(
      "UNKNOWN_DEPENDENCY_WITHOUT_UNKNOWN",
      "Unknown dependency kind requires an explicit unknown.",
    );
  }
}


/**
 * Validate referenced assumption identities.
 */
function validateDependencyAssumptions(
  reasoning:
    ReasoningResult,

  dependencies:
    readonly ReasoningDependency[],
): void {
  const propositionIds =
    new Set(
      reasoning.propositions.map(
        proposition =>
          proposition.id,
      ),
    );

  for (
    const dependency
    of dependencies
  ) {
    if (
      dependency.assumptionIds.some(
        assumptionId =>
          !propositionIds.has(
            assumptionId,
          ),
      )
    ) {
      throw dependencyError(
        "DEPENDENCY_REFERENCES_UNKNOWN_ASSUMPTION",
        `Dependency ${dependency.id} references an unknown assumption.`,
      );
    }
  }
}


/**
 * Validate custom evaluators.
 */
function validateCustomEvaluators(
  value:
    unknown,
): asserts value is readonly CustomDependencyEvaluator[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw dependencyError(
      "INVALID_CUSTOM_DEPENDENCY_EVALUATORS",
      "Custom dependency evaluators must be an array.",
    );
  }

  const names:
    string[] = [];

  for (
    const evaluator
    of value
  ) {
    if (
      !isOrdinaryRecord(
        evaluator,
      )
      || typeof evaluator.evaluate
        !== "function"
    ) {
      throw dependencyError(
        "INVALID_CUSTOM_DEPENDENCY_EVALUATOR",
        "Custom dependency evaluator is invalid.",
      );
    }

    validateStructuralName(
      evaluator.name,
      "customDependencyEvaluator.name",
    );

    names.push(
      evaluator.name,
    );
  }

  assertUniqueStrings(
    names,
    "customDependencyEvaluators",
  );
}


/**
 * Validate one custom result.
 */
function validateCustomResult(
  value:
    unknown,
): asserts value is {
  readonly outcome:
    "satisfied"
    | "blocked"
    | "unresolved";

  readonly reason:
    string;

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];
} {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.outcome !== "satisfied"
      && value.outcome !== "blocked"
      && value.outcome !== "unresolved"
    )
  ) {
    throw dependencyError(
      "INVALID_CUSTOM_DEPENDENCY_RESULT",
      "Custom dependency evaluator returned an invalid result.",
    );
  }

  validateRequiredString(
    value.reason,
    "customDependencyResult.reason",
  );

  if (
    value.unknowns !== undefined
  ) {
    validateStringCollection(
      value.unknowns,
      "customDependencyResult.unknowns",
    );
  }

  if (
    value.conflicts !== undefined
  ) {
    validateStringCollection(
      value.conflicts,
      "customDependencyResult.conflicts",
    );
  }

  if (
    value.outcome === "unresolved"
    && (
      value.unknowns
      ?? []
    ).length === 0
    && (
      value.conflicts
      ?? []
    ).length === 0
  ) {
    throw dependencyError(
      "UNRESOLVED_CUSTOM_DEPENDENCY_WITHOUT_STRUCTURE",
      "Unresolved custom dependency requires an unknown or conflict.",
    );
  }
}


/**
 * Validate result collection.
 */
function validateResults(
  value:
    unknown,
): asserts value is readonly ReasoningDependencyResult[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw dependencyError(
      "INVALID_DEPENDENCY_RESULTS",
      "Dependency results must be an array.",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const result
    of value
  ) {
    if (
      !isOrdinaryRecord(
        result,
      )
    ) {
      throw dependencyError(
        "INVALID_DEPENDENCY_RESULT",
        "Dependency result must be an ordinary object.",
      );
    }

    validateRequiredString(
      result.dependencyId,
      "dependencyResult.dependencyId",
    );

    if (
      !isReasoningDependencyKind(
        result.kind,
      )
      || !isReasoningDependencyRequirement(
        result.requirement,
      )
      || !isReasoningDependencyOutcome(
        result.outcome,
      )
    ) {
      throw dependencyError(
        "INVALID_DEPENDENCY_RESULT",
        "Dependency result contains unsupported vocabulary.",
      );
    }

    validateRequiredString(
      result.prerequisitePropositionId,
      "dependencyResult.prerequisitePropositionId",
    );

    validateRequiredString(
      result.dependentPropositionId,
      "dependencyResult.dependentPropositionId",
    );

    validateStringCollection(
      result.prerequisiteStepIds,
      "dependencyResult.prerequisiteStepIds",
    );

    validateStringCollection(
      result.dependentStepIds,
      "dependencyResult.dependentStepIds",
    );

    validateRequiredString(
      result.reason,
      "dependencyResult.reason",
    );

    validateStringCollection(
      result.evidenceIds,
      "dependencyResult.evidenceIds",
    );

    validateStringCollection(
      result.assumptionIds,
      "dependencyResult.assumptionIds",
    );

    validateStringCollection(
      result.unknowns,
      "dependencyResult.unknowns",
    );

    validateStringCollection(
      result.conflicts,
      "dependencyResult.conflicts",
    );

    if (
      result.outcome === "unresolved"
      && result.unknowns.length === 0
      && result.conflicts.length === 0
    ) {
      throw dependencyError(
        "UNRESOLVED_DEPENDENCY_WITHOUT_STRUCTURE",
        "Unresolved dependency requires an unknown or conflict.",
      );
    }

    if (
      result.outcome === "cyclic"
      && result.conflicts.length === 0
    ) {
      throw dependencyError(
        "CYCLIC_DEPENDENCY_WITHOUT_CONFLICT",
        "Cyclic dependency requires explicit conflict structure.",
      );
    }

    identifiers.push(
      result.dependencyId as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "dependencyAnalysis.results",
  );
}


/**
 * Validate cycle collection.
 */
function validateCycles(
  value:
    unknown,
): asserts value is readonly ReasoningDependencyCycle[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw dependencyError(
      "INVALID_DEPENDENCY_CYCLES",
      "Dependency cycles must be an array.",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const cycle
    of value
  ) {
    if (
      !isOrdinaryRecord(
        cycle,
      )
    ) {
      throw dependencyError(
        "INVALID_DEPENDENCY_CYCLE",
        "Dependency cycle must be an ordinary object.",
      );
    }

    validateRequiredString(
      cycle.id,
      "dependencyCycle.id",
    );

    validateStringCollection(
      cycle.propositionIds,
      "dependencyCycle.propositionIds",
    );

    validateStringCollection(
      cycle.dependencyIds,
      "dependencyCycle.dependencyIds",
    );

    if (
      cycle.propositionIds.length < 2
      || cycle.dependencyIds.length
        !== cycle.propositionIds.length
    ) {
      throw dependencyError(
        "INVALID_DEPENDENCY_CYCLE",
        "Dependency cycle requires equal proposition and edge counts of at least two.",
      );
    }

    identifiers.push(
      cycle.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "dependencyAnalysis.cycles",
  );
}


/**
 * Validate aggregate analysis semantics.
 */
function validateAnalysisSemantics(
  analysis:
    DependencyAnalysis,
): void {
  const resultIds =
    new Set(
      analysis.results.map(
        result =>
          result.dependencyId,
      ),
    );

  const partitioned = [
    ...analysis.satisfiedDependencyIds,
    ...analysis.blockedDependencyIds,
    ...analysis.unresolvedDependencyIds,
    ...analysis.cyclicDependencyIds,
    ...analysis.notApplicableDependencyIds,
  ];

  if (
    partitioned.length
    !== resultIds.size
    || new Set(
      partitioned,
    ).size !== partitioned.length
    || partitioned.some(
      dependencyId =>
        !resultIds.has(
          dependencyId,
        ),
    )
  ) {
    throw dependencyError(
      "INVALID_DEPENDENCY_RESULT_PARTITION",
      "Outcome collections must partition dependency results exactly once.",
    );
  }

  if (
    analysis.outcome
    !== determineAnalysisOutcome(
      analysis.results,
    )
  ) {
    throw dependencyError(
      "DEPENDENCY_ANALYSIS_OUTCOME_MISMATCH",
      "Aggregate dependency outcome does not match its results.",
    );
  }

  const cycleDependencyIds =
    new Set(
      analysis.cycles.flatMap(
        cycle =>
          cycle.dependencyIds,
      ),
    );

  if (
    analysis.cyclicDependencyIds.some(
      dependencyId =>
        !cycleDependencyIds.has(
          dependencyId,
        ),
    )
    || [
      ...cycleDependencyIds,
    ].some(
      dependencyId =>
        !analysis.cyclicDependencyIds
          .includes(
            dependencyId,
          ),
    )
  ) {
    throw dependencyError(
      "DEPENDENCY_CYCLE_RESULT_MISMATCH",
      "Cycle records and cyclic dependency results disagree.",
    );
  }
}


/**
 * Select dependency IDs by outcome.
 */
function selectDependencyIds(
  results:
    readonly ReasoningDependencyResult[],

  outcome:
    ReasoningDependencyOutcome,
): readonly ReasoningDependencyId[] {
  return frozenStrings(
    results
      .filter(
        result =>
          result.outcome === outcome,
      )
      .map(
        result =>
          result.dependencyId,
      ),
  );
}


/**
 * Return derivation-step identities for one proposition.
 */
function getStepIds(
  reasoning:
    ReasoningResult,

  propositionId:
    ReasoningPropositionId,
): readonly ReasoningStepId[] {
  return frozenStrings(
    getReasoningDerivation(
      reasoning,
      propositionId,
    ).map(
      step =>
        step.id,
    ),
  );
}


/**
 * Dependency structural/runtime failure vocabulary.
 *
 * Satisfied, blocked, unresolved, cyclic, and not-applicable are normal
 * analysis outcomes rather than exceptions.
 */
export type DependencyErrorCode =
  | "INVALID_DEPENDENCY_ANALYZER_OPTIONS"
  | "INVALID_REASONING_DEPENDENCIES"
  | "INVALID_REASONING_DEPENDENCY"
  | "INVALID_REASONING_DEPENDENCY_STATUS"
  | "INVALID_REASONING_DEPENDENCY_KIND"
  | "INVALID_REASONING_DEPENDENCY_REQUIREMENT"
  | "SELF_DEPENDENCY"
  | "CUSTOM_DEPENDENCY_WITHOUT_REQUIREMENT"
  | "NONCUSTOM_DEPENDENCY_WITH_CUSTOM_REQUIREMENT"
  | "UNKNOWN_DEPENDENCY_WITHOUT_UNKNOWN"
  | "DEPENDENCY_REFERENCES_UNKNOWN_ASSUMPTION"
  | "INVALID_CUSTOM_DEPENDENCY_EVALUATORS"
  | "INVALID_CUSTOM_DEPENDENCY_EVALUATOR"
  | "INVALID_CUSTOM_DEPENDENCY_RESULT"
  | "UNRESOLVED_CUSTOM_DEPENDENCY_WITHOUT_STRUCTURE"
  | "INVALID_DEPENDENCY_ANALYSIS"
  | "INVALID_DEPENDENCY_ANALYSIS_TYPE"
  | "INVALID_DEPENDENCY_ANALYSIS_OUTCOME"
  | "INVALID_DEPENDENCY_RESULTS"
  | "INVALID_DEPENDENCY_RESULT"
  | "UNRESOLVED_DEPENDENCY_WITHOUT_STRUCTURE"
  | "CYCLIC_DEPENDENCY_WITHOUT_CONFLICT"
  | "INVALID_DEPENDENCY_CYCLES"
  | "INVALID_DEPENDENCY_CYCLE"
  | "INVALID_DEPENDENCY_RESULT_PARTITION"
  | "DEPENDENCY_ANALYSIS_OUTCOME_MISMATCH"
  | "DEPENDENCY_CYCLE_RESULT_MISMATCH"
  | "INVALID_DEPENDENCY_ATTRIBUTION"
  | "INVALID_DEPENDENCY_TIMESTAMP"
  | "INVALID_DEPENDENCY_FIELD"
  | "DUPLICATE_DEPENDENCY_VALUE";


export interface DependencyErrorOptions {
  readonly code:
    DependencyErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical structural dependency failure.
 */
export class DependencyError
  extends Error {

  readonly code:
    DependencyErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      DependencyErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "DependencyError";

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


function dependencyError(
  code:
    DependencyErrorCode,

  message:
    string,

  path?:
    string,
): DependencyError {
  return new DependencyError({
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
 * Shared structural helpers.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is ReasoningAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw dependencyError(
      "INVALID_DEPENDENCY_ATTRIBUTION",
      "Dependency attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "dependencyAttribution.observerContextId",
  );

  for (
    const item
    of [
      value.operationId,
      value.contextId,
      value.reasonerId,
      value.reasonerVersion,
    ]
  ) {
    if (
      item !== undefined
    ) {
      validateRequiredString(
        item,
        "dependencyAttribution",
      );
    }
  }
}


function freezeAttribution(
  value:
    ReasoningAttribution,
): ReasoningAttribution {
  return Object.freeze({
    ...value,
  });
}


function createRuntime(
  input:
    Partial<
      DependencyAnalyzerRuntime
    >
    | undefined,
): DependencyAnalyzerRuntime {
  const runtime:
    DependencyAnalyzerRuntime = {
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

  validateTimestamp(
    runtime.now(),
    "dependencyAnalyzer.runtime.now",
  );

  validateRequiredString(
    runtime.createId(
      "dependency_analysis",
    ),
    "dependencyAnalyzer.runtime.createId",
  );

  return Object.freeze(
    runtime,
  );
}


function validateStructuralName(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  validateRequiredString(
    value,
    path,
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw dependencyError(
      "INVALID_DEPENDENCY_FIELD",
      `${path} contains unsupported characters.`,
      path,
    );
  }
}


function validateStringCollection(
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
    throw dependencyError(
      "INVALID_DEPENDENCY_FIELD",
      `${path} must be an array.`,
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
    );
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
  );
}


function validateRequiredString(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  if (
    typeof value !== "string"
    || value.trim().length === 0
  ) {
    throw dependencyError(
      "INVALID_DEPENDENCY_FIELD",
      `${path} cannot be empty.`,
      path,
    );
  }
}


function validateTimestamp(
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
    throw dependencyError(
      "INVALID_DEPENDENCY_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


function assertUniqueStrings(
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
      throw dependencyError(
        "DUPLICATE_DEPENDENCY_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
    );
  }
}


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


function frozenStrings(
  values:
    readonly string[],
): readonly string[] {
  return Object.freeze([
    ...values,
  ]);
}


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
      vocabulary as readonly string[]
    ).includes(
      value,
    )
  );
}


function isOrdinaryRecord(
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
