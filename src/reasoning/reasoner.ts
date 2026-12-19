/**
 * NIMMS / Reasoning
 * Canonical structural reasoner boundary.
 *
 * A Reasoner evaluates an explicit set of propositions through declared
 * inference rules and produces an inspectable derivation record.
 *
 * It preserves:
 *
 *   - stable reasoning identity;
 *   - explicit premises;
 *   - explicit inference rules;
 *   - derived propositions;
 *   - step-by-step derivation lineage;
 *   - evidence and assumptions;
 *   - unknowns and conflicts;
 *   - conclusion status;
 *   - bounded execution;
 *   - attribution and evaluation time.
 *
 * It does NOT:
 *
 *   - retrieve missing information;
 *   - invent premises;
 *   - treat assumptions as observations;
 *   - resolve contradiction automatically;
 *   - convert uncertainty into certainty;
 *   - establish factual truth;
 *   - establish causal truth;
 *   - plan actions;
 *   - execute actions;
 *   - grant authority;
 *   - evaluate OpenRisk;
 *   - invoke an LLM;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   premise              != conclusion
 *   assumption           != observation
 *   proposition          != truth
 *   derived              != verified
 *   evidence attached    != evidence true
 *   unsupported          != false
 *   contradiction        != resolution
 *   unknown              != false
 *   confidence           != probability
 *   inference valid      != premise true
 *   conclusion reached   != conclusion true
 *   reasoning complete   != world model complete
 */


/**
 * Structural discriminator.
 */
export const REASONING_RESULT_TYPE =
  "nimms-reasoning-result" as const;


/**
 * Stable identifiers.
 */
export type ReasoningResultId =
  string;


export type ReasoningPropositionId =
  string;


export type ReasoningRuleId =
  string;


export type ReasoningStepId =
  string;


/**
 * Proposition role.
 */
export const REASONING_PROPOSITION_ROLES =
  Object.freeze([
    "premise",
    "assumption",
    "observation",
    "derived",
    "conclusion",
  ] as const);


export type ReasoningPropositionRole =
  typeof REASONING_PROPOSITION_ROLES[number];


/**
 * Proposition state.
 *
 * `supported`
 *     Current derivation contains explicit support.
 *
 * `unsupported`
 *     No current support was derived.
 *
 * `contradicted`
 *     Explicit counter-support or incompatible structure exists.
 *
 * `unknown`
 *     Available information cannot establish support state.
 *
 * A state applies only within one reasoning result.
 */
export const REASONING_PROPOSITION_STATES =
  Object.freeze([
    "supported",
    "unsupported",
    "contradicted",
    "unknown",
  ] as const);


export type ReasoningPropositionState =
  typeof REASONING_PROPOSITION_STATES[number];


/**
 * Reasoning-result outcomes.
 */
export const REASONING_OUTCOMES =
  Object.freeze([
    "concluded",
    "inconclusive",
    "conflicted",
    "deferred",
    "bounded",
  ] as const);


export type ReasoningOutcome =
  typeof REASONING_OUTCOMES[number];


/**
 * Inference-rule kinds.
 *
 * These identify structural execution behavior, not philosophical claims
 * about the rule's ultimate validity.
 */
export const REASONING_RULE_KINDS =
  Object.freeze([
    "deductive",
    "inductive",
    "abductive",
    "analogical",
    "definitional",
    "conditional",
    "equivalence",
    "custom",
  ] as const);


export type ReasoningRuleKind =
  typeof REASONING_RULE_KINDS[number];


/**
 * Rule matching mode.
 */
export const REASONING_RULE_MODES =
  Object.freeze([
    "all",
    "any",
  ] as const);


export type ReasoningRuleMode =
  typeof REASONING_RULE_MODES[number];


/**
 * Qualitative confidence.
 *
 * This is deliberately not represented as a calibrated probability.
 */
export const REASONING_CONFIDENCE_LEVELS =
  Object.freeze([
    "low",
    "moderate",
    "high",
    "unknown",
  ] as const);


export type ReasoningConfidenceLevel =
  typeof REASONING_CONFIDENCE_LEVELS[number];


/**
 * Portable proposition value.
 */
export type ReasoningValue =
  | null
  | boolean
  | number
  | string
  | readonly ReasoningValue[]
  | {
      readonly [
        key:
          string
      ]:
        ReasoningValue;
    };


/**
 * One proposition.
 *
 * `statement` is the human-readable proposition.
 *
 * `value` optionally carries a portable structured representation for
 * consumers that require more than prose.
 */
export interface ReasoningProposition {
  readonly id:
    ReasoningPropositionId;

  readonly role:
    ReasoningPropositionRole;

  readonly statement:
    string;

  readonly value?:
    ReasoningValue;

  readonly state:
    ReasoningPropositionState;

  readonly confidence?:
    ReasoningConfidenceLevel;

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly ReasoningPropositionId[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly sourceReference?:
    string;
}


/**
 * Input accepted for one initial proposition.
 *
 * Initial propositions may be premises, assumptions, or observations.
 * Derived propositions are produced by rules.
 */
export interface CreateReasoningPropositionInput {
  readonly id:
    ReasoningPropositionId;

  readonly role:
    "premise"
    | "assumption"
    | "observation";

  readonly statement:
    string;

  readonly value?:
    ReasoningValue;

  readonly state:
    ReasoningPropositionState;

  readonly confidence?:
    ReasoningConfidenceLevel;

  readonly evidenceIds?:
    readonly string[];

  readonly assumptionIds?:
    readonly ReasoningPropositionId[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly sourceReference?:
    string;
}


/**
 * Output proposition declared by a rule.
 *
 * Rule output is structural. Firing a rule constructs the declared
 * derived proposition rather than asking this module to invent one.
 */
export interface ReasoningRuleConclusion {
  readonly id:
    ReasoningPropositionId;

  readonly statement:
    string;

  readonly value?:
    ReasoningValue;

  readonly confidence?:
    ReasoningConfidenceLevel;
}


/**
 * One explicit inference rule.
 *
 * `requires` lists proposition IDs participating in the rule.
 *
 * For mode "all", every required proposition must be supported.
 *
 * For mode "any", at least one required proposition must be supported.
 */
export interface ReasoningRule {
  readonly id:
    ReasoningRuleId;

  readonly kind:
    ReasoningRuleKind;

  /**
   * Required for custom rule kinds.
   */
  readonly name?:
    string;

  readonly mode:
    ReasoningRuleMode;

  readonly requires:
    readonly ReasoningPropositionId[];

  readonly conclusion:
    ReasoningRuleConclusion;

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
 * Goal requested from the reasoner.
 *
 * The goal does not become a premise merely because it was requested.
 */
export interface ReasoningGoal {
  readonly id:
    string;

  readonly propositionId:
    ReasoningPropositionId;

  readonly description:
    string;
}


/**
 * One inspectable inference step.
 */
export interface ReasoningStep {
  readonly id:
    ReasoningStepId;

  readonly sequence:
    number;

  readonly ruleId:
    ReasoningRuleId;

  readonly inputPropositionIds:
    readonly ReasoningPropositionId[];

  readonly outputPropositionId:
    ReasoningPropositionId;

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
 * Attribution associated with a reasoning run.
 */
export interface ReasoningAttribution {
  readonly observerContextId:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;

  readonly reasonerId?:
    string;

  readonly reasonerVersion?:
    string;
}


/**
 * Bounded reasoner policy.
 */
export interface ReasoningPolicy {
  /**
   * Maximum inference steps.
   *
   * Zero permits premise-only evaluation.
   */
  readonly maximumSteps:
    number;

  /**
   * Maximum total proposition count, including initial propositions.
   */
  readonly maximumPropositions:
    number;

  /**
   * Whether a contradicted supporting proposition prevents a rule from
   * firing.
   *
   * In this canonical implementation only `supported` satisfies a rule,
   * so this flag records policy explicitly for future specialist
   * composition and must remain true.
   */
  readonly requireSupportedInputs:
    true;

  /**
   * Whether inference stops as soon as every requested goal has been
   * reached.
   */
  readonly stopWhenGoalsReached:
    boolean;
}


/**
 * Reasoning request.
 */
export interface ReasoningRequest {
  readonly id:
    string;

  readonly propositions:
    readonly CreateReasoningPropositionInput[];

  readonly rules:
    readonly ReasoningRule[];

  readonly goals:
    readonly ReasoningGoal[];

  readonly requestedAt:
    string;
}


/**
 * One goal evaluation.
 */
export interface ReasoningGoalResult {
  readonly goalId:
    string;

  readonly propositionId:
    ReasoningPropositionId;

  readonly state:
    ReasoningPropositionState;

  readonly reached:
    boolean;

  readonly stepIds:
    readonly ReasoningStepId[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Canonical immutable reasoning result.
 */
export interface ReasoningResult {
  readonly id:
    ReasoningResultId;

  readonly type:
    typeof REASONING_RESULT_TYPE;

  readonly requestId:
    string;

  readonly outcome:
    ReasoningOutcome;

  readonly propositions:
    readonly ReasoningProposition[];

  readonly steps:
    readonly ReasoningStep[];

  readonly goals:
    readonly ReasoningGoalResult[];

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

  readonly reasonedAt:
    string;
}


/**
 * Injectable runtime.
 */
export interface ReasonerRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Reasoner construction options.
 */
export interface CreateReasonerOptions {
  readonly policy:
    ReasoningPolicy;

  readonly attribution:
    ReasoningAttribution;

  readonly runtime?:
    Partial<
      ReasonerRuntime
    >;
}


/**
 * Public reasoner boundary.
 */
export interface Reasoner {
  reason(
    request:
      ReasoningRequest,
  ): ReasoningResult;
}


/**
 * Create one deterministic structural reasoner.
 *
 * The canonical reasoner performs bounded forward chaining over
 * explicitly declared proposition IDs.
 *
 * It never creates new rule meaning. A rule already contains its output
 * proposition, rationale, assumptions, evidence, unknowns, and
 * conflicts.
 */
export function createReasoner(
  options:
    CreateReasonerOptions,
): Reasoner {
  validateOptions(
    options,
  );

  const policy =
    freezePolicy(
      options.policy,
    );

  const attribution =
    freezeAttribution(
      options.attribution,
    );

  const runtime =
    createRuntime(
      options.runtime,
    );

  return Object.freeze({
    reason(
      request:
        ReasoningRequest,
    ): ReasoningResult {
      validateRequest(
        request,
      );

      const reasonedAt =
        runtime.now();

      validateTimestamp(
        reasonedAt,
        "reasoningResult.reasonedAt",
      );

      const propositions =
        new Map<
          ReasoningPropositionId,
          ReasoningProposition
        >();

      for (
        const input
        of request.propositions
      ) {
        propositions.set(
          input.id,
          freezeInitialProposition(
            input,
          ),
        );
      }

      const steps:
        ReasoningStep[] = [];

      const firedRules =
        new Set<
          ReasoningRuleId
        >();

      const boundingReasons:
        string[] = [];

      let bounded =
        false;

      /*
       * Premise-only evaluation is valid.
       */
      if (
        propositions.size
        > policy.maximumPropositions
      ) {
        bounded = true;

        boundingReasons.push(
          "maximum-propositions-reached",
        );
      }

      if (
        !bounded
      ) {
        let changed =
          true;

        while (
          changed
        ) {
          changed = false;

          if (
            policy.stopWhenGoalsReached
            && allGoalsReached(
              request.goals,
              propositions,
            )
          ) {
            break;
          }

          for (
            const rule
            of request.rules
          ) {
            if (
              firedRules.has(
                rule.id,
              )
            ) {
              continue;
            }

            if (
              !canRuleFire(
                rule,
                propositions,
              )
            ) {
              continue;
            }

            if (
              steps.length
              >= policy.maximumSteps
            ) {
              bounded = true;

              boundingReasons.push(
                "maximum-steps-reached",
              );

              changed = false;
              break;
            }

            const existing =
              propositions.get(
                rule.conclusion.id,
              );

            if (
              existing !== undefined
            ) {
              /*
               * A rule cannot silently overwrite an existing proposition.
               * Equivalent IDs must agree structurally.
               */
              if (
                !samePropositionConclusion(
                  existing,
                  rule.conclusion,
                )
              ) {
                const conflict =
                  `Rule ${rule.id} derives proposition ${rule.conclusion.id} with incompatible content.`;

                propositions.set(
                  existing.id,
                  Object.freeze({
                    ...existing,

                    state:
                      "contradicted",

                    conflicts:
                      uniqueStrings([
                        ...existing.conflicts,
                        conflict,
                      ]),
                  }),
                );
              }

              firedRules.add(
                rule.id,
              );

              continue;
            }

            if (
              propositions.size
              >= policy.maximumPropositions
            ) {
              bounded = true;

              boundingReasons.push(
                "maximum-propositions-reached",
              );

              changed = false;
              break;
            }

            const supportedInputs =
              rule.requires
                .map(
                  propositionId =>
                    propositions.get(
                      propositionId,
                    ),
                )
                .filter(
                  (
                    proposition,
                  ): proposition is ReasoningProposition =>
                    proposition !== undefined
                    && proposition.state
                      === "supported",
                );

            const evidenceIds =
              uniqueStrings([
                ...rule.evidenceIds,

                ...supportedInputs
                  .flatMap(
                    proposition =>
                      proposition.evidenceIds,
                  ),
              ]);

            const assumptionIds =
              uniqueStrings([
                ...rule.assumptionIds,

                ...supportedInputs
                  .flatMap(
                    proposition => [
                      ...proposition
                        .assumptionIds,

                      ...(proposition.role
                        === "assumption"
                        ? [
                            proposition.id,
                          ]
                        : []),
                    ],
                  ),
              ]);

            const unknowns =
              uniqueStrings([
                ...rule.unknowns,

                ...supportedInputs
                  .flatMap(
                    proposition =>
                      proposition.unknowns,
                  ),
              ]);

            const conflicts =
              uniqueStrings([
                ...rule.conflicts,

                ...supportedInputs
                  .flatMap(
                    proposition =>
                      proposition.conflicts,
                  ),
              ]);

            const derived:
              ReasoningProposition = {
                id:
                  rule.conclusion.id,

                role:
                  request.goals.some(
                    goal =>
                      goal.propositionId
                      === rule.conclusion.id,
                  )
                    ? "conclusion"
                    : "derived",

                statement:
                  rule.conclusion.statement,

                ...(rule.conclusion.value
                  !== undefined
                  ? {
                      value:
                        cloneReasoningValue(
                          rule.conclusion.value,
                        ),
                    }
                  : {}),

                state:
                  conflicts.length > 0
                    ? "contradicted"
                    : unknowns.length > 0
                      ? "unknown"
                      : "supported",

                ...(rule.conclusion
                  .confidence
                  !== undefined
                  ? {
                      confidence:
                        rule.conclusion
                          .confidence,
                    }
                  : {}),

                evidenceIds,

                assumptionIds,

                unknowns,

                conflicts,
              };

            propositions.set(
              derived.id,
              deepFreeze(
                derived,
              ),
            );

            const step:
              ReasoningStep = {
                id:
                  runtime.createId(
                    "reasoning_step",
                  ),

                sequence:
                  steps.length + 1,

                ruleId:
                  rule.id,

                inputPropositionIds:
                  frozenStrings(
                    supportedInputs.map(
                      proposition =>
                        proposition.id,
                    ),
                  ),

                outputPropositionId:
                  derived.id,

                evidenceIds,

                assumptionIds,

                unknowns,

                conflicts,
              };

            steps.push(
              Object.freeze(
                step,
              ),
            );

            firedRules.add(
              rule.id,
            );

            changed = true;
          }

          if (
            bounded
          ) {
            break;
          }
        }
      }

      const propositionValues =
        Object.freeze([
          ...propositions.values(),
        ]);

      const goalResults =
        Object.freeze(
          request.goals.map(
            goal =>
              evaluateGoal(
                goal,
                propositions,
                steps,
              ),
          ),
        );

      const allEvidence =
        uniqueStrings(
          propositionValues.flatMap(
            proposition =>
              proposition.evidenceIds,
          ),
        );

      const allAssumptions =
        uniqueStrings([
          ...propositionValues
            .filter(
              proposition =>
                proposition.role
                === "assumption",
            )
            .map(
              proposition =>
                proposition.id,
            ),

          ...propositionValues
            .flatMap(
              proposition =>
                proposition
                  .assumptionIds,
            ),
        ]);

      const allUnknowns =
        uniqueStrings(
          propositionValues.flatMap(
            proposition =>
              proposition.unknowns,
          ),
        );

      const allConflicts =
        uniqueStrings(
          propositionValues.flatMap(
            proposition =>
              proposition.conflicts,
          ),
        );

      const outcome =
        determineOutcome(
          goalResults,
          bounded,
          allUnknowns,
          allConflicts,
        );

      return freezeResult({
        id:
          runtime.createId(
            "reasoning_result",
          ),

        type:
          REASONING_RESULT_TYPE,

        requestId:
          request.id,

        outcome,

        propositions:
          propositionValues,

        steps:
          Object.freeze(
            steps,
          ),

        goals:
          goalResults,

        evidenceIds:
          allEvidence,

        assumptionIds:
          allAssumptions,

        unknowns:
          allUnknowns,

        conflicts:
          allConflicts,

        bounded,

        boundingReasons:
          uniqueStrings(
            boundingReasons,
          ),

        attribution,

        reasonedAt,
      });
    },
  });
}


/**
 * Validate one result crossing service, repository, transport, or test
 * boundaries.
 */
export function assertReasoningResult(
  value:
    unknown,
): asserts value is ReasoningResult {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw reasoningError(
      "INVALID_REASONING_RESULT",
      "Reasoning result must be an ordinary object.",
    );
  }

  if (
    value.type
    !== REASONING_RESULT_TYPE
  ) {
    throw reasoningError(
      "INVALID_REASONING_RESULT_TYPE",
      "Reasoning result has an invalid type discriminator.",
      "reasoningResult.type",
    );
  }

  validateRequiredString(
    value.id,
    "reasoningResult.id",
  );

  validateRequiredString(
    value.requestId,
    "reasoningResult.requestId",
  );

  if (
    !isReasoningOutcome(
      value.outcome,
    )
  ) {
    throw reasoningError(
      "INVALID_REASONING_OUTCOME",
      "Reasoning result has an unsupported outcome.",
      "reasoningResult.outcome",
    );
  }

  validatePropositions(
    value.propositions,
  );

  validateSteps(
    value.steps,
  );

  validateGoalResults(
    value.goals,
  );

  validateStringCollection(
    value.evidenceIds,
    "reasoningResult.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "reasoningResult.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "reasoningResult.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "reasoningResult.conflicts",
  );

  if (
    typeof value.bounded
    !== "boolean"
  ) {
    throw reasoningError(
      "INVALID_REASONING_FIELD",
      "Reasoning bounded flag must be boolean.",
      "reasoningResult.bounded",
    );
  }

  validateStringCollection(
    value.boundingReasons,
    "reasoningResult.boundingReasons",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.reasonedAt,
    "reasoningResult.reasonedAt",
  );

  validateResultSemantics(
    value as unknown as
      ReasoningResult,
  );
}


/**
 * Non-throwing result guard.
 */
export function isReasoningResult(
  value:
    unknown,
): value is ReasoningResult {
  try {
    assertReasoningResult(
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
export function isReasoningPropositionRole(
  value:
    unknown,
): value is ReasoningPropositionRole {
  return includesString(
    REASONING_PROPOSITION_ROLES,
    value,
  );
}


export function isReasoningPropositionState(
  value:
    unknown,
): value is ReasoningPropositionState {
  return includesString(
    REASONING_PROPOSITION_STATES,
    value,
  );
}


export function isReasoningOutcome(
  value:
    unknown,
): value is ReasoningOutcome {
  return includesString(
    REASONING_OUTCOMES,
    value,
  );
}


export function isReasoningRuleKind(
  value:
    unknown,
): value is ReasoningRuleKind {
  return includesString(
    REASONING_RULE_KINDS,
    value,
  );
}


export function isReasoningRuleMode(
  value:
    unknown,
): value is ReasoningRuleMode {
  return includesString(
    REASONING_RULE_MODES,
    value,
  );
}


export function isReasoningConfidenceLevel(
  value:
    unknown,
): value is ReasoningConfidenceLevel {
  return includesString(
    REASONING_CONFIDENCE_LEVELS,
    value,
  );
}


/**
 * Return one proposition by stable identity.
 */
export function getReasoningProposition(
  result:
    ReasoningResult,

  propositionId:
    ReasoningPropositionId,
): ReasoningProposition
  | undefined {
  assertReasoningResult(
    result,
  );

  validateRequiredString(
    propositionId,
    "propositionId",
  );

  return result.propositions
    .find(
      proposition =>
        proposition.id
        === propositionId,
    );
}


/**
 * Return derivation steps that produced, directly or indirectly,
 * one proposition.
 */
export function getReasoningDerivation(
  result:
    ReasoningResult,

  propositionId:
    ReasoningPropositionId,
): readonly ReasoningStep[] {
  assertReasoningResult(
    result,
  );

  validateRequiredString(
    propositionId,
    "propositionId",
  );

  const required =
    new Set<
      ReasoningPropositionId
    >([
      propositionId,
    ]);

  const selected:
    ReasoningStep[] = [];

  for (
    let index =
      result.steps.length - 1;
    index >= 0;
    index -= 1
  ) {
    const step =
      result.steps[index];
    if (step === undefined) {
      continue;
    }

    if (
      required.has(
        step.outputPropositionId,
      )
    ) {
      selected.push(
        step,
      );

      for (
        const inputId
        of step.inputPropositionIds
      ) {
        required.add(
          inputId,
        );
      }
    }
  }

  selected.reverse();

  return Object.freeze(
    selected,
  );
}


/**
 * Return whether unresolved structure remains.
 */
export function hasUnresolvedReasoning(
  result:
    ReasoningResult,
): boolean {
  assertReasoningResult(
    result,
  );

  return (
    result.outcome === "inconclusive"
    || result.outcome === "conflicted"
    || result.outcome === "deferred"
    || result.outcome === "bounded"
    || result.bounded
    || result.unknowns.length > 0
    || result.conflicts.length > 0
    || result.goals.some(
      goal =>
        !goal.reached,
    )
  );
}


/**
 * Return whether every requested goal is supported.
 */
export function areReasoningGoalsReached(
  result:
    ReasoningResult,
): boolean {
  assertReasoningResult(
    result,
  );

  return (
    result.goals.length > 0
    && result.goals.every(
      goal =>
        goal.reached
        && goal.state
          === "supported",
    )
  );
}


/**
 * Return whether explicit conflict is present.
 */
export function hasReasoningConflict(
  result:
    ReasoningResult,
): boolean {
  assertReasoningResult(
    result,
  );

  return (
    result.conflicts.length > 0
    || result.propositions.some(
      proposition =>
        proposition.state
        === "contradicted",
    )
  );
}


/**
 * Evaluate one rule.
 */
function canRuleFire(
  rule:
    ReasoningRule,

  propositions:
    ReadonlyMap<
      ReasoningPropositionId,
      ReasoningProposition
    >,
): boolean {
  const inputs =
    rule.requires.map(
      propositionId =>
        propositions.get(
          propositionId,
        ),
    );

  if (
    rule.mode === "all"
  ) {
    return inputs.every(
      proposition =>
        proposition !== undefined
        && proposition.state
          === "supported",
    );
  }

  return inputs.some(
    proposition =>
      proposition !== undefined
      && proposition.state
        === "supported",
  );
}


/**
 * Return whether all requested goals have already reached supported
 * propositions.
 */
function allGoalsReached(
  goals:
    readonly ReasoningGoal[],

  propositions:
    ReadonlyMap<
      ReasoningPropositionId,
      ReasoningProposition
    >,
): boolean {
  return (
    goals.length > 0
    && goals.every(
      goal =>
        propositions.get(
          goal.propositionId,
        )?.state
        === "supported",
    )
  );
}


/**
 * Evaluate one goal.
 */
function evaluateGoal(
  goal:
    ReasoningGoal,

  propositions:
    ReadonlyMap<
      ReasoningPropositionId,
      ReasoningProposition
    >,

  steps:
    readonly ReasoningStep[],
): ReasoningGoalResult {
  const proposition =
    propositions.get(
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

      state:
        "unsupported",

      reached:
        false,

      stepIds:
        Object.freeze([]),

      unknowns:
        Object.freeze([]),

      conflicts:
        Object.freeze([]),
    });
  }

  return Object.freeze({
    goalId:
      goal.id,

    propositionId:
      goal.propositionId,

    state:
      proposition.state,

    reached:
      proposition.state
      === "supported",

    stepIds:
      frozenStrings(
        steps
          .filter(
            step =>
              step.outputPropositionId
              === goal.propositionId,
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
 * Determine run outcome.
 */
function determineOutcome(
  goals:
    readonly ReasoningGoalResult[],

  bounded:
    boolean,

  unknowns:
    readonly string[],

  conflicts:
    readonly string[],
): ReasoningOutcome {
  if (
    bounded
  ) {
    return "bounded";
  }

  if (
    conflicts.length > 0
    || goals.some(
      goal =>
        goal.state
        === "contradicted",
    )
  ) {
    return "conflicted";
  }

  if (
    unknowns.length > 0
    || goals.some(
      goal =>
        goal.state === "unknown",
    )
  ) {
    return "deferred";
  }

  if (
    goals.length > 0
    && goals.every(
      goal =>
        goal.reached,
    )
  ) {
    return "concluded";
  }

  return "inconclusive";
}


/**
 * Validate construction.
 */
function validateOptions(
  options:
    CreateReasonerOptions,
): void {
  if (
    !isOrdinaryRecord(
      options,
    )
  ) {
    throw reasoningError(
      "INVALID_REASONER_OPTIONS",
      "Reasoner options must be an ordinary object.",
    );
  }

  validatePolicy(
    options.policy,
  );

  validateAttribution(
    options.attribution,
  );
}


/**
 * Validate reasoning policy.
 */
function validatePolicy(
  value:
    unknown,
): asserts value is ReasoningPolicy {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw reasoningError(
      "INVALID_REASONING_POLICY",
      "Reasoning policy must be an ordinary object.",
    );
  }

  validateNonNegativeInteger(
    value.maximumSteps,
    "reasoningPolicy.maximumSteps",
  );

  validatePositiveInteger(
    value.maximumPropositions,
    "reasoningPolicy.maximumPropositions",
  );

  if (
    value.requireSupportedInputs
    !== true
  ) {
    throw reasoningError(
      "INVALID_REASONING_POLICY",
      "Canonical reasoner requires supported rule inputs.",
    );
  }

  if (
    typeof value.stopWhenGoalsReached
    !== "boolean"
  ) {
    throw reasoningError(
      "INVALID_REASONING_FIELD",
      "stopWhenGoalsReached must be boolean.",
    );
  }
}


/**
 * Validate request.
 */
function validateRequest(
  request:
    ReasoningRequest,
): void {
  if (
    !isOrdinaryRecord(
      request,
    )
  ) {
    throw reasoningError(
      "INVALID_REASONING_REQUEST",
      "Reasoning request must be an ordinary object.",
    );
  }

  validateRequiredString(
    request.id,
    "reasoningRequest.id",
  );

  validateInitialPropositions(
    request.propositions,
  );

  validateRules(
    request.rules,
  );

  validateGoals(
    request.goals,
  );

  validateTimestamp(
    request.requestedAt,
    "reasoningRequest.requestedAt",
  );

  const initialIds =
    new Set(
      request.propositions.map(
        proposition =>
          proposition.id,
      ),
    );

  const derivableIds =
    new Set(
      request.rules.map(
        rule =>
          rule.conclusion.id,
      ),
    );

  const knownIds =
    new Set([
      ...initialIds,
      ...derivableIds,
    ]);

  for (
    const rule
    of request.rules
  ) {
    const unknownInputs =
      rule.requires.filter(
        propositionId =>
          !knownIds.has(
            propositionId,
          ),
      );

    if (
      unknownInputs.length > 0
    ) {
      throw reasoningError(
        "RULE_REFERENCES_UNKNOWN_PROPOSITION",
        `Reasoning rule ${rule.id} references undeclared propositions.`,
        "reasoningRequest.rules",
      );
    }

    const unknownAssumptions =
      rule.assumptionIds.filter(
        propositionId =>
          !initialIds.has(
            propositionId,
          ),
      );

    if (
      unknownAssumptions.length > 0
    ) {
      throw reasoningError(
        "RULE_REFERENCES_UNKNOWN_ASSUMPTION",
        `Reasoning rule ${rule.id} references undeclared assumptions.`,
        "reasoningRequest.rules",
      );
    }
  }

  for (
    const goal
    of request.goals
  ) {
    if (
      !knownIds.has(
        goal.propositionId,
      )
    ) {
      throw reasoningError(
        "GOAL_REFERENCES_UNKNOWN_PROPOSITION",
        `Reasoning goal ${goal.id} references an undeclared proposition.`,
        "reasoningRequest.goals",
      );
    }
  }
}


/**
 * Validate initial propositions.
 */
function validateInitialPropositions(
  value:
    unknown,
): asserts value is readonly CreateReasoningPropositionInput[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw reasoningError(
      "INVALID_REASONING_PROPOSITIONS",
      "Initial propositions must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const proposition
    of value
  ) {
    if (
      !isOrdinaryRecord(
        proposition,
      )
    ) {
      throw reasoningError(
        "INVALID_REASONING_PROPOSITION",
        "Reasoning proposition must be an ordinary object.",
      );
    }

    validateRequiredString(
      proposition.id,
      "reasoningProposition.id",
    );

    if (
      proposition.role
      !== "premise"
      && proposition.role
      !== "assumption"
      && proposition.role
      !== "observation"
    ) {
      throw reasoningError(
        "INVALID_REASONING_PROPOSITION_ROLE",
        "Initial proposition has an unsupported role.",
      );
    }

    validatePropositionCommon(
      proposition,
    );

    ids.push(
      proposition.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "reasoningRequest.propositions",
  );
}


/**
 * Validate canonical proposition collection.
 */
function validatePropositions(
  value:
    unknown,
): asserts value is readonly ReasoningProposition[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw reasoningError(
      "INVALID_REASONING_PROPOSITIONS",
      "Reasoning propositions must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const proposition
    of value
  ) {
    if (
      !isOrdinaryRecord(
        proposition,
      )
    ) {
      throw reasoningError(
        "INVALID_REASONING_PROPOSITION",
        "Reasoning proposition must be an ordinary object.",
      );
    }

    validateRequiredString(
      proposition.id,
      "reasoningProposition.id",
    );

    if (
      !isReasoningPropositionRole(
        proposition.role,
      )
    ) {
      throw reasoningError(
        "INVALID_REASONING_PROPOSITION_ROLE",
        "Reasoning proposition has an unsupported role.",
      );
    }

    validatePropositionCommon(
      proposition,
    );

    ids.push(
      proposition.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "reasoningResult.propositions",
  );
}


/**
 * Validate common proposition structure.
 */
function validatePropositionCommon(
  proposition:
    Record<
      string,
      any
    >,
): void {
  validateRequiredString(
    proposition.statement,
    "reasoningProposition.statement",
  );

  if (
    proposition.value !== undefined
    && !isReasoningValue(
      proposition.value,
    )
  ) {
    throw reasoningError(
      "INVALID_REASONING_VALUE",
      "Reasoning proposition contains a nonportable value.",
    );
  }

  if (
    !isReasoningPropositionState(
      proposition.state,
    )
  ) {
    throw reasoningError(
      "INVALID_REASONING_PROPOSITION_STATE",
      "Reasoning proposition has an unsupported state.",
    );
  }

  if (
    proposition.confidence
    !== undefined
    && !isReasoningConfidenceLevel(
      proposition.confidence,
    )
  ) {
    throw reasoningError(
      "INVALID_REASONING_CONFIDENCE",
      "Reasoning proposition has unsupported confidence.",
    );
  }

  validateStringCollection(
    proposition.evidenceIds
    ?? [],
    "reasoningProposition.evidenceIds",
  );

  validateStringCollection(
    proposition.assumptionIds
    ?? [],
    "reasoningProposition.assumptionIds",
  );

  validateStringCollection(
    proposition.unknowns
    ?? [],
    "reasoningProposition.unknowns",
  );

  validateStringCollection(
    proposition.conflicts
    ?? [],
    "reasoningProposition.conflicts",
  );

  if (
    proposition.sourceReference
    !== undefined
  ) {
    validateRequiredString(
      proposition.sourceReference,
      "reasoningProposition.sourceReference",
    );
  }

  if (
    proposition.state === "unknown"
    && (
      proposition.unknowns
      ?? []
    ).length === 0
  ) {
    throw reasoningError(
      "UNKNOWN_PROPOSITION_WITHOUT_UNKNOWN",
      "Unknown proposition state requires an explicit unknown.",
    );
  }

  if (
    proposition.state
    === "contradicted"
    && (
      proposition.conflicts
      ?? []
    ).length === 0
  ) {
    throw reasoningError(
      "CONTRADICTED_PROPOSITION_WITHOUT_CONFLICT",
      "Contradicted proposition requires an explicit conflict.",
    );
  }
}


/**
 * Validate rules.
 */
function validateRules(
  value:
    unknown,
): asserts value is readonly ReasoningRule[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw reasoningError(
      "INVALID_REASONING_RULES",
      "Reasoning rules must be an array.",
    );
  }

  const ids:
    string[] = [];

  const conclusionIds:
    string[] = [];

  for (
    const rule
    of value
  ) {
    if (
      !isOrdinaryRecord(
        rule,
      )
    ) {
      throw reasoningError(
        "INVALID_REASONING_RULE",
        "Reasoning rule must be an ordinary object.",
      );
    }

    validateRequiredString(
      rule.id,
      "reasoningRule.id",
    );

    if (
      !isReasoningRuleKind(
        rule.kind,
      )
    ) {
      throw reasoningError(
        "INVALID_REASONING_RULE_KIND",
        "Reasoning rule has an unsupported kind.",
      );
    }

    if (
      rule.kind === "custom"
    ) {
      validateRequiredString(
        rule.name,
        "reasoningRule.name",
      );
    } else if (
      rule.name !== undefined
    ) {
      throw reasoningError(
        "NAMED_NONCUSTOM_REASONING_RULE",
        "Only custom reasoning rules may declare a custom name.",
      );
    }

    if (
      !isReasoningRuleMode(
        rule.mode,
      )
    ) {
      throw reasoningError(
        "INVALID_REASONING_RULE_MODE",
        "Reasoning rule has an unsupported matching mode.",
      );
    }

    validateStringCollection(
      rule.requires,
      "reasoningRule.requires",
    );

    if (
      rule.requires.length === 0
    ) {
      throw reasoningError(
        "EMPTY_REASONING_RULE_REQUIREMENTS",
        "Reasoning rule requires at least one input proposition.",
      );
    }

    validateRuleConclusion(
      rule.conclusion,
    );

    validateRequiredString(
      rule.rationale,
      "reasoningRule.rationale",
    );

    validateStringCollection(
      rule.evidenceIds,
      "reasoningRule.evidenceIds",
    );

    validateStringCollection(
      rule.assumptionIds,
      "reasoningRule.assumptionIds",
    );

    validateStringCollection(
      rule.unknowns,
      "reasoningRule.unknowns",
    );

    validateStringCollection(
      rule.conflicts,
      "reasoningRule.conflicts",
    );

    ids.push(
      rule.id as string,
    );

    conclusionIds.push(
      (rule.conclusion as ReasoningRuleConclusion).id,
    );
  }

  assertUniqueStrings(
    ids,
    "reasoningRequest.rules",
  );

  /*
   * One canonical rule owns one derived proposition identity.
   * Specialist reasoning layers can later define merging explicitly.
   */
  assertUniqueStrings(
    conclusionIds,
    "reasoningRequest.ruleConclusions",
  );
}


/**
 * Validate one rule conclusion.
 */
function validateRuleConclusion(
  value:
    unknown,
): asserts value is ReasoningRuleConclusion {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw reasoningError(
      "INVALID_REASONING_RULE_CONCLUSION",
      "Reasoning rule conclusion must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "reasoningRule.conclusion.id",
  );

  validateRequiredString(
    value.statement,
    "reasoningRule.conclusion.statement",
  );

  if (
    value.value !== undefined
    && !isReasoningValue(
      value.value,
    )
  ) {
    throw reasoningError(
      "INVALID_REASONING_VALUE",
      "Reasoning conclusion contains a nonportable value.",
    );
  }

  if (
    value.confidence !== undefined
    && !isReasoningConfidenceLevel(
      value.confidence,
    )
  ) {
    throw reasoningError(
      "INVALID_REASONING_CONFIDENCE",
      "Reasoning conclusion has unsupported confidence.",
    );
  }
}


/**
 * Validate goals.
 */
function validateGoals(
  value:
    unknown,
): asserts value is readonly ReasoningGoal[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw reasoningError(
      "INVALID_REASONING_GOALS",
      "Reasoning goals must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const goal
    of value
  ) {
    if (
      !isOrdinaryRecord(
        goal,
      )
    ) {
      throw reasoningError(
        "INVALID_REASONING_GOAL",
        "Reasoning goal must be an ordinary object.",
      );
    }

    validateRequiredString(
      goal.id,
      "reasoningGoal.id",
    );

    validateRequiredString(
      goal.propositionId,
      "reasoningGoal.propositionId",
    );

    validateRequiredString(
      goal.description,
      "reasoningGoal.description",
    );

    ids.push(
      goal.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "reasoningRequest.goals",
  );
}


/**
 * Validate derivation steps.
 */
function validateSteps(
  value:
    unknown,
): asserts value is readonly ReasoningStep[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw reasoningError(
      "INVALID_REASONING_STEPS",
      "Reasoning steps must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    let index = 0;
    index < value.length;
    index += 1
  ) {
    const step =
      value[index];

    if (
      !isOrdinaryRecord(
        step,
      )
    ) {
      throw reasoningError(
        "INVALID_REASONING_STEP",
        "Reasoning step must be an ordinary object.",
      );
    }

    validateRequiredString(
      step.id,
      "reasoningStep.id",
    );

    if (
      step.sequence !== index + 1
    ) {
      throw reasoningError(
        "INVALID_REASONING_STEP_SEQUENCE",
        "Reasoning step sequence must be contiguous and one-based.",
      );
    }

    validateRequiredString(
      step.ruleId,
      "reasoningStep.ruleId",
    );

    validateStringCollection(
      step.inputPropositionIds,
      "reasoningStep.inputPropositionIds",
    );

    validateRequiredString(
      step.outputPropositionId,
      "reasoningStep.outputPropositionId",
    );

    validateStringCollection(
      step.evidenceIds,
      "reasoningStep.evidenceIds",
    );

    validateStringCollection(
      step.assumptionIds,
      "reasoningStep.assumptionIds",
    );

    validateStringCollection(
      step.unknowns,
      "reasoningStep.unknowns",
    );

    validateStringCollection(
      step.conflicts,
      "reasoningStep.conflicts",
    );

    ids.push(
      step.id as string,
    );
  }

  assertUniqueStrings(
    ids,
    "reasoningResult.steps",
  );
}


/**
 * Validate goal results.
 */
function validateGoalResults(
  value:
    unknown,
): asserts value is readonly ReasoningGoalResult[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw reasoningError(
      "INVALID_REASONING_GOAL_RESULTS",
      "Reasoning goal results must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const goal
    of value
  ) {
    if (
      !isOrdinaryRecord(
        goal,
      )
    ) {
      throw reasoningError(
        "INVALID_REASONING_GOAL_RESULT",
        "Reasoning goal result must be an ordinary object.",
      );
    }

    validateRequiredString(
      goal.goalId,
      "reasoningGoalResult.goalId",
    );

    validateRequiredString(
      goal.propositionId,
      "reasoningGoalResult.propositionId",
    );

    if (
      !isReasoningPropositionState(
        goal.state,
      )
    ) {
      throw reasoningError(
        "INVALID_REASONING_PROPOSITION_STATE",
        "Reasoning goal has unsupported proposition state.",
      );
    }

    if (
      typeof goal.reached
      !== "boolean"
    ) {
      throw reasoningError(
        "INVALID_REASONING_FIELD",
        "Reasoning goal reached flag must be boolean.",
      );
    }

    validateStringCollection(
      goal.stepIds,
      "reasoningGoalResult.stepIds",
    );

    validateStringCollection(
      goal.unknowns,
      "reasoningGoalResult.unknowns",
    );

    validateStringCollection(
      goal.conflicts,
      "reasoningGoalResult.conflicts",
    );

    if (
      goal.reached
      !== (
        goal.state === "supported"
      )
    ) {
      throw reasoningError(
        "INVALID_REASONING_GOAL_REACHABILITY",
        "Goal reachability must agree with supported state.",
      );
    }

    ids.push(
      goal.goalId as string,
    );
  }

  assertUniqueStrings(
    ids,
    "reasoningResult.goals",
  );
}


/**
 * Validate result semantics.
 */
function validateResultSemantics(
  result:
    ReasoningResult,
): void {
  if (
    result.bounded
    !== (
      result.boundingReasons.length
      > 0
    )
  ) {
    throw reasoningError(
      "INVALID_REASONING_BOUNDARY",
      "Reasoning bounded flag and reasons disagree.",
    );
  }

  if (
    result.outcome === "bounded"
    && !result.bounded
  ) {
    throw reasoningError(
      "BOUNDED_OUTCOME_WITHOUT_BOUNDARY",
      "Bounded outcome requires an explicit reasoning boundary.",
    );
  }

  if (
    result.outcome === "concluded"
    && (
      result.goals.length === 0
      || !result.goals.every(
        goal =>
          goal.reached,
      )
    )
  ) {
    throw reasoningError(
      "CONCLUDED_WITHOUT_REACHED_GOALS",
      "Concluded reasoning requires every requested goal to be reached.",
    );
  }

  if (
    result.outcome === "conflicted"
    && result.conflicts.length === 0
    && !result.propositions.some(
      proposition =>
        proposition.state
        === "contradicted",
    )
  ) {
    throw reasoningError(
      "CONFLICTED_REASONING_WITHOUT_CONFLICT",
      "Conflicted reasoning requires explicit conflict structure.",
    );
  }

  const propositionIds =
    new Set(
      result.propositions.map(
        proposition =>
          proposition.id,
      ),
    );

  const stepIds =
    new Set(
      result.steps.map(
        step =>
          step.id,
      ),
    );

  for (
    const step
    of result.steps
  ) {
    if (
      !propositionIds.has(
        step.outputPropositionId,
      )
      || step.inputPropositionIds
        .some(
          propositionId =>
            !propositionIds.has(
              propositionId,
            ),
        )
    ) {
      throw reasoningError(
        "STEP_REFERENCES_UNKNOWN_PROPOSITION",
        "Reasoning step references an undeclared proposition.",
      );
    }
  }

  for (
    const goal
    of result.goals
  ) {
    if (
      goal.stepIds.some(
        stepId =>
          !stepIds.has(
            stepId,
          ),
      )
    ) {
      throw reasoningError(
        "GOAL_REFERENCES_UNKNOWN_STEP",
        "Reasoning goal references an undeclared step.",
      );
    }
  }
}


/**
 * Compare existing proposition with one rule conclusion.
 */
function samePropositionConclusion(
  proposition:
    ReasoningProposition,

  conclusion:
    ReasoningRuleConclusion,
): boolean {
  return (
    proposition.statement
    === conclusion.statement
    && sameReasoningValue(
      proposition.value,
      conclusion.value,
    )
  );
}


/**
 * Portable structural value equality.
 */
function sameReasoningValue(
  first:
    ReasoningValue
    | undefined,

  second:
    ReasoningValue
    | undefined,
): boolean {
  if (
    first === undefined
    || second === undefined
  ) {
    return first === second;
  }

  return JSON.stringify(
    first,
  ) === JSON.stringify(
    second,
  );
}


/**
 * Freeze initial proposition.
 */
function freezeInitialProposition(
  input:
    CreateReasoningPropositionInput,
): ReasoningProposition {
  return deepFreeze({
    id:
      input.id,

    role:
      input.role,

    statement:
      input.statement,

    ...(input.value !== undefined
      ? {
          value:
            cloneReasoningValue(
              input.value,
            ),
        }
      : {}),

    state:
      input.state,

    ...(input.confidence !== undefined
      ? {
          confidence:
            input.confidence,
        }
      : {}),

    evidenceIds:
      [
        ...(input.evidenceIds
          ?? []),
      ],

    assumptionIds:
      [
        ...(input.assumptionIds
          ?? []),
      ],

    unknowns:
      [
        ...(input.unknowns
          ?? []),
      ],

    conflicts:
      [
        ...(input.conflicts
          ?? []),
      ],

    ...(input.sourceReference
      !== undefined
      ? {
          sourceReference:
            input.sourceReference,
        }
      : {}),
  });
}


/**
 * Freeze policy.
 */
function freezePolicy(
  value:
    ReasoningPolicy,
): ReasoningPolicy {
  return Object.freeze({
    ...value,
  });
}


/**
 * Validate attribution.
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
    throw reasoningError(
      "INVALID_REASONING_ATTRIBUTION",
      "Reasoning attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "reasoningAttribution.observerContextId",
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
      validateRequiredString(
        item,
        `reasoningAttribution.${name}`,
      );
    }
  }
}


/**
 * Freeze attribution.
 */
function freezeAttribution(
  value:
    ReasoningAttribution,
): ReasoningAttribution {
  return Object.freeze({
    ...value,
  });
}


/**
 * Runtime construction.
 */
function createRuntime(
  input:
    Partial<
      ReasonerRuntime
    >
    | undefined,
): ReasonerRuntime {
  const runtime:
    ReasonerRuntime = {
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
    "reasoner.runtime.now",
  );

  validateRequiredString(
    runtime.createId(
      "reasoning_result",
    ),
    "reasoner.runtime.createId",
  );

  return Object.freeze(
    runtime,
  );
}


/**
 * Freeze a completed result.
 */
function freezeResult(
  result:
    ReasoningResult,
): ReasoningResult {
  assertReasoningResult(
    result,
  );

  return deepFreeze({
    ...result,

    propositions: [
      ...result.propositions,
    ],

    steps: [
      ...result.steps,
    ],

    goals: [
      ...result.goals,
    ],

    evidenceIds: [
      ...result.evidenceIds,
    ],

    assumptionIds: [
      ...result.assumptionIds,
    ],

    unknowns: [
      ...result.unknowns,
    ],

    conflicts: [
      ...result.conflicts,
    ],

    boundingReasons: [
      ...result.boundingReasons,
    ],
  });
}


/**
 * Reasoner structural/runtime failure vocabulary.
 *
 * Inconclusive, conflicted, deferred, and bounded are ordinary reasoning
 * outcomes. They are not exceptions.
 */
export type ReasoningErrorCode =
  | "INVALID_REASONER_OPTIONS"
  | "INVALID_REASONING_POLICY"
  | "INVALID_REASONING_REQUEST"
  | "INVALID_REASONING_RESULT"
  | "INVALID_REASONING_RESULT_TYPE"
  | "INVALID_REASONING_OUTCOME"
  | "INVALID_REASONING_PROPOSITIONS"
  | "INVALID_REASONING_PROPOSITION"
  | "INVALID_REASONING_PROPOSITION_ROLE"
  | "INVALID_REASONING_PROPOSITION_STATE"
  | "INVALID_REASONING_CONFIDENCE"
  | "INVALID_REASONING_VALUE"
  | "UNKNOWN_PROPOSITION_WITHOUT_UNKNOWN"
  | "CONTRADICTED_PROPOSITION_WITHOUT_CONFLICT"
  | "INVALID_REASONING_RULES"
  | "INVALID_REASONING_RULE"
  | "INVALID_REASONING_RULE_KIND"
  | "NAMED_NONCUSTOM_REASONING_RULE"
  | "INVALID_REASONING_RULE_MODE"
  | "EMPTY_REASONING_RULE_REQUIREMENTS"
  | "INVALID_REASONING_RULE_CONCLUSION"
  | "RULE_REFERENCES_UNKNOWN_PROPOSITION"
  | "RULE_REFERENCES_UNKNOWN_ASSUMPTION"
  | "INVALID_REASONING_GOALS"
  | "INVALID_REASONING_GOAL"
  | "GOAL_REFERENCES_UNKNOWN_PROPOSITION"
  | "INVALID_REASONING_STEPS"
  | "INVALID_REASONING_STEP"
  | "INVALID_REASONING_STEP_SEQUENCE"
  | "INVALID_REASONING_GOAL_RESULTS"
  | "INVALID_REASONING_GOAL_RESULT"
  | "INVALID_REASONING_GOAL_REACHABILITY"
  | "INVALID_REASONING_BOUNDARY"
  | "BOUNDED_OUTCOME_WITHOUT_BOUNDARY"
  | "CONCLUDED_WITHOUT_REACHED_GOALS"
  | "CONFLICTED_REASONING_WITHOUT_CONFLICT"
  | "STEP_REFERENCES_UNKNOWN_PROPOSITION"
  | "GOAL_REFERENCES_UNKNOWN_STEP"
  | "INVALID_REASONING_ATTRIBUTION"
  | "INVALID_REASONING_TIMESTAMP"
  | "INVALID_REASONING_FIELD"
  | "INVALID_REASONING_COUNT"
  | "DUPLICATE_REASONING_VALUE";


export interface ReasoningErrorOptions {
  readonly code:
    ReasoningErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical structural/runtime reasoning failure.
 */
export class ReasoningError
  extends Error {

  readonly code:
    ReasoningErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      ReasoningErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "ReasoningError";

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
 * Construct bounded reasoning error.
 */
function reasoningError(
  code:
    ReasoningErrorCode,

  message:
    string,

  path?:
    string,
): ReasoningError {
  return new ReasoningError({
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
 * Portable reasoning-value guard.
 */
function isReasoningValue(
  value:
    unknown,
): value is ReasoningValue {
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
        isReasoningValue(
          item,
        ),
    );
  }

  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    return false;
  }

  return Object.values(
    value,
  ).every(
    item =>
      isReasoningValue(
        item,
      ),
  );
}


/**
 * Clone portable reasoning value.
 */
function cloneReasoningValue(
  value:
    ReasoningValue,
): ReasoningValue {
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
          cloneReasoningValue(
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
          cloneReasoningValue(
            item,
          ),
        ],
      ),
    ),
  );
}


/**
 * Validate string collection.
 */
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
    throw reasoningError(
      "INVALID_REASONING_FIELD",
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


/**
 * Validate required string.
 */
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
    throw reasoningError(
      "INVALID_REASONING_FIELD",
      `${path} cannot be empty.`,
      path,
    );
  }
}


/**
 * Validate timestamp.
 */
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
    throw reasoningError(
      "INVALID_REASONING_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


/**
 * Validate positive safe integer.
 */
function validatePositiveInteger(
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
    throw reasoningError(
      "INVALID_REASONING_COUNT",
      `${path} must be a positive safe integer.`,
      path,
    );
  }
}


/**
 * Validate non-negative safe integer.
 */
function validateNonNegativeInteger(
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
    throw reasoningError(
      "INVALID_REASONING_COUNT",
      `${path} must be a non-negative safe integer.`,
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
      throw reasoningError(
        "DUPLICATE_REASONING_VALUE",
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
 * Copy and freeze strings.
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
      vocabulary as readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Ordinary-object guard.
 */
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


/**
 * Freeze ordinary reasoner-owned structure.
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
