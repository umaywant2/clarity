/**
 * NIMMS / SAI
 * Consequence classification.
 *
 * Classification converts an explicit structural Consequence into one
 * canonical C0-C6 consequence level under one explicit classification
 * policy.
 *
 * It evaluates:
 *
 *   consequence effects
 *       +
 *   affected surfaces
 *       +
 *   scope and boundary crossing
 *       +
 *   duration and realization
 *       +
 *   conflicts and unknowns
 *       +
 *   explicit classification policy
 *       ↓
 *   ConsequenceClassification
 *
 * Classification records:
 *
 *   - the consequence being classified;
 *   - the declared policy;
 *   - effect-level classifications;
 *   - policy-rule matches;
 *   - the base level;
 *   - applied escalation;
 *   - the final C0-C6 level;
 *   - evidence, conflicts, and unknowns;
 *   - temporal and observer attribution.
 *
 * It does NOT:
 *
 *   - authorize execution;
 *   - deny execution;
 *   - replace OpenRisk;
 *   - assess reversibility;
 *   - create a review requirement;
 *   - infer probability;
 *   - prove that an effect will occur;
 *   - prove that a consequence is safe;
 *   - mutate the consequence;
 *   - persist the classification.
 *
 * Core invariants:
 *
 *   classification      != permission
 *   consequence level   != probability
 *   maximum effect      != complete context
 *   escalation          != certainty
 *   unknown             != low consequence
 *   beneficial effect   != zero consequence
 *   prevented effect    != absent effect
 *   high classification != execution denial
 */

import type {
  SaiConsequenceLevel,
} from "../vocabulary";

import {
  SAI_CONSEQUENCE_LEVELS,
  isSaiConsequenceLevel,
} from "../vocabulary";

import type {
  Consequence,
  ConsequenceDirection,
  ConsequenceDuration,
  ConsequenceEffect,
  ConsequenceRealizationState,
  ConsequenceSurface,
} from "./consequence";

import {
  assertConsequence,
  isConsequenceDirection,
  isConsequenceDuration,
  isConsequenceRealizationState,
  isConsequenceSurface,
} from "./consequence";


/**
 * Classification discriminator.
 */
export const CONSEQUENCE_CLASSIFICATION_TYPE =
  "consequence-classification" as const;


/**
 * Public consequence-level alias expected by the top-level SAI
 * boundary.
 *
 * The canonical vocabulary remains the single lexical source of truth.
 */
export type ConsequenceLevel =
  SaiConsequenceLevel;


/**
 * Classification lifecycle.
 *
 * `complete`
 *     All required classification structure was available.
 *
 * `conditional`
 *     A level was produced while conflicts, assumptions, conditions, or
 *     unknowns remain explicit.
 *
 * `indeterminate`
 *     Policy requires information that is unavailable, so the declared
 *     unknown fallback determines the level.
 */
export const CONSEQUENCE_CLASSIFICATION_STATUSES =
  Object.freeze([
    "complete",
    "conditional",
    "indeterminate",
  ] as const);


export type ConsequenceClassificationStatus =
  typeof CONSEQUENCE_CLASSIFICATION_STATUSES[number];


/**
 * How one policy rule changes the working consequence level.
 *
 * `floor`
 *     Raises the working level to at least rule.level.
 *
 * `raise`
 *     Raises the working level by rule.steps.
 *
 * `override`
 *     Replaces the working level with rule.level.
 *
 * Override is explicit and should be used sparingly. Later matching
 * rules continue to apply in declared policy order.
 */
export const CONSEQUENCE_RULE_ACTIONS =
  Object.freeze([
    "floor",
    "raise",
    "override",
  ] as const);


export type ConsequenceRuleAction =
  typeof CONSEQUENCE_RULE_ACTIONS[number];


/**
 * Quantifier used when a rule evaluates consequence effects.
 */
export const CONSEQUENCE_RULE_QUANTIFIERS =
  Object.freeze([
    "any",
    "all",
  ] as const);


export type ConsequenceRuleQuantifier =
  typeof CONSEQUENCE_RULE_QUANTIFIERS[number];


/**
 * One explicit effect matcher.
 *
 * Every supplied field is conjunctive.
 *
 * Empty arrays are not permitted. Omit a field when it should not
 * constrain matching.
 */
export interface ConsequenceEffectMatcher {
  readonly surfaces?:
    readonly ConsequenceSurface[];

  readonly directions?:
    readonly ConsequenceDirection[];

  readonly realizations?:
    readonly ConsequenceRealizationState[];

  readonly durations?:
    readonly ConsequenceDuration[];

  readonly minimumEffectLevel?:
    ConsequenceLevel;

  readonly hasUnknowns?:
    boolean;

  readonly hasConflicts?:
    boolean;
}


/**
 * Structural scope matcher.
 */
export interface ConsequenceScopeMatcher {
  readonly crossesBoundary?:
    boolean;

  readonly minimumAffectedCount?:
    number;

  readonly maximumAffectedCount?:
    number;

  readonly hasExplicitTargets?:
    boolean;

  readonly hasGroups?:
    boolean;
}


/**
 * One explicit classification rule.
 *
 * Rule matching is deterministic and policy ordered.
 */
export interface ConsequenceClassificationRule {
  readonly id:
    string;

  readonly description:
    string;

  readonly enabled:
    boolean;

  readonly quantifier:
    ConsequenceRuleQuantifier;

  readonly effect?:
    ConsequenceEffectMatcher;

  readonly scope?:
    ConsequenceScopeMatcher;

  readonly requiresConsequenceUnknowns?:
    boolean;

  readonly requiresConsequenceConflicts?:
    boolean;

  readonly action:
    ConsequenceRuleAction;

  /**
   * Required for floor and override.
   */
  readonly level?:
    ConsequenceLevel;

  /**
   * Required for raise.
   */
  readonly steps?:
    number;
}


/**
 * Partial rule accepted by classifyConsequence().
 */
export interface CreateConsequenceClassificationRuleInput {
  readonly id:
    string;

  readonly description:
    string;

  readonly enabled?:
    boolean;

  readonly quantifier?:
    ConsequenceRuleQuantifier;

  readonly effect?:
    ConsequenceEffectMatcher;

  readonly scope?:
    ConsequenceScopeMatcher;

  readonly requiresConsequenceUnknowns?:
    boolean;

  readonly requiresConsequenceConflicts?:
    boolean;

  readonly action:
    ConsequenceRuleAction;

  readonly level?:
    ConsequenceLevel;

  readonly steps?:
    number;
}


/**
 * Explicit classification policy.
 *
 * The policy determines:
 *
 *   - effect-level defaults;
 *   - unknown fallback;
 *   - boundary-crossing floor;
 *   - aggregate escalation rules;
 *   - whether prevented effects contribute to the base level.
 *
 * It does not grant authority or execution permission.
 */
export interface ConsequenceClassificationPolicy {
  readonly id:
    string;

  readonly defaultLevel:
    ConsequenceLevel;

  readonly unknownLevel:
    ConsequenceLevel;

  readonly boundaryCrossingFloor:
    ConsequenceLevel;

  readonly preventedEffectsContribute:
    boolean;

  readonly surfaceLevels:
    Readonly<
      Partial<
        Record<
          ConsequenceSurface,
          ConsequenceLevel
        >
      >
    >;

  readonly durationFloors:
    Readonly<
      Partial<
        Record<
          ConsequenceDuration,
          ConsequenceLevel
        >
      >
    >;

  readonly realizationFloors:
    Readonly<
      Partial<
        Record<
          ConsequenceRealizationState,
          ConsequenceLevel
        >
      >
    >;

  readonly rules:
    readonly ConsequenceClassificationRule[];
}


/**
 * Partial policy accepted by classifyConsequence().
 */
export interface CreateConsequenceClassificationPolicyInput {
  readonly id:
    string;

  readonly defaultLevel?:
    ConsequenceLevel;

  readonly unknownLevel?:
    ConsequenceLevel;

  readonly boundaryCrossingFloor?:
    ConsequenceLevel;

  readonly preventedEffectsContribute?:
    boolean;

  readonly surfaceLevels?:
    Readonly<
      Partial<
        Record<
          ConsequenceSurface,
          ConsequenceLevel
        >
      >
    >;

  readonly durationFloors?:
    Readonly<
      Partial<
        Record<
          ConsequenceDuration,
          ConsequenceLevel
        >
      >
    >;

  readonly realizationFloors?:
    Readonly<
      Partial<
        Record<
          ConsequenceRealizationState,
          ConsequenceLevel
        >
      >
    >;

  readonly rules?:
    readonly CreateConsequenceClassificationRuleInput[];
}


/**
 * Effect-level classification.
 *
 * `declaredLevel`
 *     Level explicitly attached to the effect.
 *
 * `surfaceLevel`
 *     Policy level associated with the effect surface.
 *
 * `durationFloor`
 *     Policy floor associated with duration.
 *
 * `realizationFloor`
 *     Policy floor associated with realization.
 *
 * `level`
 *     Maximum of the applicable components.
 */
export interface ConsequenceEffectClassification {
  readonly effectId:
    string;

  readonly included:
    boolean;

  readonly declaredLevel?:
    ConsequenceLevel;

  readonly surfaceLevel?:
    ConsequenceLevel;

  readonly durationFloor?:
    ConsequenceLevel;

  readonly realizationFloor?:
    ConsequenceLevel;

  readonly level:
    ConsequenceLevel;

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * One matched policy rule.
 */
export interface ConsequenceClassificationMatch {
  readonly ruleId:
    string;

  readonly action:
    ConsequenceRuleAction;

  readonly before:
    ConsequenceLevel;

  readonly after:
    ConsequenceLevel;

  readonly matchedEffectIds:
    readonly string[];
}


/**
 * Classification attribution.
 *
 * Observer identity remains attribution rather than authority.
 */
export interface ConsequenceClassificationAttribution {
  readonly observerContextId:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;
}


/**
 * Canonical immutable consequence classification.
 */
export interface ConsequenceClassification {
  readonly id:
    string;

  readonly type:
    typeof CONSEQUENCE_CLASSIFICATION_TYPE;

  readonly consequenceId:
    string;

  readonly policyId:
    string;

  readonly status:
    ConsequenceClassificationStatus;

  readonly declaredLevel:
    ConsequenceLevel;

  readonly baseLevel:
    ConsequenceLevel;

  readonly level:
    ConsequenceLevel;

  readonly effectClassifications:
    readonly ConsequenceEffectClassification[];

  readonly matches:
    readonly ConsequenceClassificationMatch[];

  readonly evidenceIds:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly unknowns:
    readonly string[];

  /**
   * Classification indicates structural consequence only.
   *
   * This field is fixed false so callers cannot confuse the output with
   * an authorization decision.
   */
  readonly authorizesExecution:
    false;

  readonly classifiedAt:
    string;

  readonly attribution:
    ConsequenceClassificationAttribution;
}


/**
 * Input accepted by classifyConsequence().
 */
export interface ClassifyConsequenceInput {
  readonly id:
    string;

  readonly consequence:
    Consequence;

  readonly policy:
    CreateConsequenceClassificationPolicyInput;

  readonly evidenceIds?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly classifiedAt:
    string;

  readonly attribution:
    ConsequenceClassificationAttribution;
}


/**
 * Classify one consequence under an explicit deterministic policy.
 *
 * Classification sequence:
 *
 *   1. classify each effect;
 *   2. derive the highest included effect level;
 *   3. apply the consequence's declared level as a floor;
 *   4. apply cross-boundary policy floor;
 *   5. apply matching policy rules in declared order;
 *   6. preserve conflicts and unknowns;
 *   7. derive complete, conditional, or indeterminate status.
 */
export function classifyConsequence(
  input:
    ClassifyConsequenceInput,
): ConsequenceClassification {
  validateClassificationInput(
    input,
  );

  const policy =
    normalizePolicy(
      input.policy,
    );

  const effectClassifications =
    Object.freeze(
      input.consequence.effects.map(
        effect =>
          classifyEffect(
            effect,
            policy,
          ),
      ),
    );

  const includedEffects =
    effectClassifications.filter(
      classification =>
        classification.included,
    );

  const effectBaseLevel =
    includedEffects.length > 0
      ? maximumConsequenceLevel(
          includedEffects.map(
            classification =>
              classification.level,
          ),
        )
      : policy.defaultLevel;

  let workingLevel =
    maximumConsequenceLevel([
      effectBaseLevel,
      input.consequence.level,
    ]);

  if (
    input.consequence
      .affectedScope
      .crossesBoundary
  ) {
    workingLevel =
      maximumConsequenceLevel([
        workingLevel,
        policy.boundaryCrossingFloor,
      ]);
  }

  const baseLevel =
    workingLevel;

  const matches:
    ConsequenceClassificationMatch[] = [];

  for (
    const rule
    of policy.rules
  ) {
    if (
      !rule.enabled
    ) {
      continue;
    }

    const matchedEffectIds =
      matchingEffectIds(
        input.consequence,
        rule,
      );

    if (
      !matchesRule(
        input.consequence,
        rule,
        matchedEffectIds,
      )
    ) {
      continue;
    }

    const before =
      workingLevel;

    workingLevel =
      applyRule(
        workingLevel,
        rule,
      );

    matches.push(
      Object.freeze({
        ruleId:
          rule.id,

        action:
          rule.action,

        before,

        after:
          workingLevel,

        matchedEffectIds:
          frozenStrings(
            matchedEffectIds,
          ),
      }),
    );
  }

  const unknowns =
    uniqueStrings([
      ...(input.unknowns
        ?? []),

      ...input.consequence
        .unknowns,

      ...effectClassifications
        .flatMap(
          classification =>
            classification.unknowns,
        ),
    ]);

  const conflicts =
    uniqueStrings([
      ...(input.conflicts
        ?? []),

      ...input.consequence
        .conflicts,

      ...effectClassifications
        .flatMap(
          classification =>
            classification.conflicts,
        ),
    ]);

  const unresolvedEffect =
    input.consequence.effects.some(
      effect =>
        effect.direction === "unknown"
        || effect.realization
        === "unknown",
    );

  const status:
    ConsequenceClassificationStatus =
    unknowns.length > 0
    && (
      unresolvedEffect
      || input.consequence
        .epistemicStatus
      === "unknown"
    )
      ? "indeterminate"
      : (
          conflicts.length > 0
          || unknowns.length > 0
          || input.consequence
            .assumptions
            .length > 0
          || input.consequence
            .conditions
            .length > 0
        )
        ? "conditional"
        : "complete";

  const level =
    status === "indeterminate"
      ? maximumConsequenceLevel([
          workingLevel,
          policy.unknownLevel,
        ])
      : workingLevel;

  const classification:
    ConsequenceClassification = {
      id:
        input.id,

      type:
        CONSEQUENCE_CLASSIFICATION_TYPE,

      consequenceId:
        input.consequence.id,

      policyId:
        policy.id,

      status,

      declaredLevel:
        input.consequence.level,

      baseLevel,

      level,

      effectClassifications,

      matches:
        Object.freeze(
          matches,
        ),

      evidenceIds:
        uniqueStrings([
          ...(input.evidenceIds
            ?? []),

          ...input.consequence
            .evidenceIds,

          ...input.consequence
            .effects
            .flatMap(
              effect =>
                effect.evidenceIds,
            ),
        ]),

      conflicts,

      unknowns,

      authorizesExecution:
        false as const,

      classifiedAt:
        input.classifiedAt,

      attribution:
        freezeAttribution(
          input.attribution,
        ),
    };

  assertConsequenceClassification(
    classification,
  );

  return deepFreeze(
    classification,
  );
}


/**
 * Return the greater of two canonical consequence levels.
 */
export function maxConsequenceLevel(
  first:
    ConsequenceLevel,

  second:
    ConsequenceLevel,
): ConsequenceLevel {
  validateConsequenceLevel(
    first,
    "first consequence level",
  );

  validateConsequenceLevel(
    second,
    "second consequence level",
  );

  return consequenceLevelIndex(
    first,
  ) >= consequenceLevelIndex(
    second,
  )
    ? first
    : second;
}


/**
 * Return the highest canonical level in a nonempty collection.
 */
export function maximumConsequenceLevel(
  levels:
    readonly ConsequenceLevel[],
): ConsequenceLevel {
  if (
    !Array.isArray(
      levels,
    )
    || levels.length === 0
  ) {
    throw classificationError(
      "EMPTY_CONSEQUENCE_LEVEL_SET",
      "A maximum consequence level requires at least one level.",
    );
  }

  for (
    const level
    of levels
  ) {
    validateConsequenceLevel(
      level,
      "consequence level",
    );
  }

  return levels.reduce(
    (
      current,
      level,
    ) =>
      maxConsequenceLevel(
        current,
        level,
      ),
  );
}


/**
 * Raise a consequence level by a bounded number of steps.
 *
 * Escalation saturates at C6.
 */
export function raiseConsequenceLevel(
  level:
    ConsequenceLevel,

  steps:
    number,
): ConsequenceLevel {
  validateConsequenceLevel(
    level,
    "consequence level",
  );

  validateSteps(
    steps,
    "consequence escalation steps",
  );

  const index =
    Math.min(
      consequenceLevelIndex(
        level,
      ) + steps,
      SAI_CONSEQUENCE_LEVELS.length
      - 1,
    );

  const escalatedLevel =
    SAI_CONSEQUENCE_LEVELS[index];

  if (escalatedLevel === undefined) {
    throw new RangeError(
      "Consequence escalation produced an invalid level index.",
    );
  }

  return escalatedLevel;
}


/**
 * Compare two consequence levels.
 *
 * Returns:
 *
 *   -1 when first is lower;
 *    0 when equal;
 *    1 when first is higher.
 */
export function compareConsequenceLevels(
  first:
    ConsequenceLevel,

  second:
    ConsequenceLevel,
):
  | -1
  | 0
  | 1 {
  validateConsequenceLevel(
    first,
    "first consequence level",
  );

  validateConsequenceLevel(
    second,
    "second consequence level",
  );

  const firstIndex =
    consequenceLevelIndex(
      first,
    );

  const secondIndex =
    consequenceLevelIndex(
      second,
    );

  return firstIndex === secondIndex
    ? 0
    : firstIndex > secondIndex
      ? 1
      : -1;
}


/**
 * Validate a classification crossing a repository, serialization,
 * composition, or test boundary.
 */
export function assertConsequenceClassification(
  value:
    unknown,
): asserts value is ConsequenceClassification {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw classificationError(
      "INVALID_CONSEQUENCE_CLASSIFICATION",
      "Consequence classification must be an ordinary object.",
    );
  }

  if (
    value.type
    !== CONSEQUENCE_CLASSIFICATION_TYPE
  ) {
    throw classificationError(
      "INVALID_CONSEQUENCE_CLASSIFICATION_TYPE",
      "Consequence classification has an invalid type discriminator.",
      "classification.type",
    );
  }

  validateRequiredString(
    value.id,
    "classification.id",
  );

  validateRequiredString(
    value.consequenceId,
    "classification.consequenceId",
  );

  validateRequiredString(
    value.policyId,
    "classification.policyId",
  );

  if (
    !isConsequenceClassificationStatus(
      value.status,
    )
  ) {
    throw classificationError(
      "INVALID_CONSEQUENCE_CLASSIFICATION_STATUS",
      "Consequence classification has an unsupported status.",
      "classification.status",
    );
  }

  validateConsequenceLevel(
    value.declaredLevel,
    "classification.declaredLevel",
  );

  validateConsequenceLevel(
    value.baseLevel,
    "classification.baseLevel",
  );

  validateConsequenceLevel(
    value.level,
    "classification.level",
  );

  if (
    !Array.isArray(
      value.effectClassifications,
    )
  ) {
    throw classificationError(
      "INVALID_EFFECT_CLASSIFICATIONS",
      "Effect classifications must be an array.",
      "classification.effectClassifications",
    );
  }

  const effectIds:
    string[] = [];

  for (
    const classification
    of value.effectClassifications
  ) {
    validateEffectClassification(
      classification,
    );

    effectIds.push(
      classification.effectId,
    );
  }

  assertUniqueStrings(
    effectIds,
    "classification.effectClassifications",
  );

  if (
    !Array.isArray(
      value.matches,
    )
  ) {
    throw classificationError(
      "INVALID_CLASSIFICATION_MATCHES",
      "Classification matches must be an array.",
      "classification.matches",
    );
  }

  const matchIds:
    string[] = [];

  for (
    const match
    of value.matches
  ) {
    validateClassificationMatch(
      match,
    );

    matchIds.push(
      match.ruleId,
    );
  }

  assertUniqueStrings(
    matchIds,
    "classification.matches",
  );

  validateStringCollection(
    value.evidenceIds,
    "classification.evidenceIds",
  );

  validateStringCollection(
    value.conflicts,
    "classification.conflicts",
  );

  validateStringCollection(
    value.unknowns,
    "classification.unknowns",
  );

  if (
    value.authorizesExecution
    !== false
  ) {
    throw classificationError(
      "CLASSIFICATION_CLAIMS_AUTHORITY",
      "Consequence classification cannot authorize execution.",
      "classification.authorizesExecution",
    );
  }

  validateTimestamp(
    value.classifiedAt,
    "classification.classifiedAt",
  );

  validateAttribution(
    value.attribution,
  );

  if (
    compareConsequenceLevels(
      value.level as
        ConsequenceLevel,
      value.baseLevel as
        ConsequenceLevel,
    ) < 0
    && (
      value.matches as
        readonly ConsequenceClassificationMatch[]
    ).every(
      match =>
        match.action
        !== "override",
    )
  ) {
    throw classificationError(
      "CLASSIFICATION_BELOW_BASE_WITHOUT_OVERRIDE",
      "Classification cannot fall below its base level without an explicit override.",
      "classification.level",
    );
  }
}


/**
 * Non-throwing classification guard.
 */
export function isConsequenceClassification(
  value:
    unknown,
): value is ConsequenceClassification {
  try {
    assertConsequenceClassification(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Runtime vocabulary guards.
 */
export function isConsequenceClassificationStatus(
  value:
    unknown,
): value is ConsequenceClassificationStatus {
  return includesString(
    CONSEQUENCE_CLASSIFICATION_STATUSES,
    value,
  );
}


export function isConsequenceRuleAction(
  value:
    unknown,
): value is ConsequenceRuleAction {
  return includesString(
    CONSEQUENCE_RULE_ACTIONS,
    value,
  );
}


export function isConsequenceRuleQuantifier(
  value:
    unknown,
): value is ConsequenceRuleQuantifier {
  return includesString(
    CONSEQUENCE_RULE_QUANTIFIERS,
    value,
  );
}


/**
 * Classify one effect.
 */
function classifyEffect(
  effect:
    ConsequenceEffect,

  policy:
    ConsequenceClassificationPolicy,
): ConsequenceEffectClassification {
  const included =
    effect.realization
    !== "prevented"
    || policy
      .preventedEffectsContribute;

  const declaredLevel =
    effect.level;

  const surfaceLevel =
    policy.surfaceLevels[
      effect.surface
    ];

  const durationFloor =
    policy.durationFloors[
      effect.duration
    ];

  const realizationFloor =
    policy.realizationFloors[
      effect.realization
    ];

  const applicableLevels =
    [
      declaredLevel,
      surfaceLevel,
      durationFloor,
      realizationFloor,
    ].filter(
      (
        level,
      ): level is ConsequenceLevel =>
        level !== undefined,
    );

  const level =
    applicableLevels.length > 0
      ? maximumConsequenceLevel(
          applicableLevels,
        )
      : policy.defaultLevel;

  return Object.freeze({
    effectId:
      effect.id,

    included,

    ...(declaredLevel
      !== undefined
      ? {
          declaredLevel,
        }
      : {}),

    ...(surfaceLevel
      !== undefined
      ? {
          surfaceLevel,
        }
      : {}),

    ...(durationFloor
      !== undefined
      ? {
          durationFloor,
        }
      : {}),

    ...(realizationFloor
      !== undefined
      ? {
          realizationFloor,
        }
      : {}),

    level,

    unknowns:
      frozenStrings(
        effect.unknowns,
      ),

    conflicts:
      frozenStrings(
        effect.conflictIds,
      ),
  });
}


/**
 * Return effect identifiers satisfying a rule's effect matcher.
 */
function matchingEffectIds(
  consequence:
    Consequence,

  rule:
    ConsequenceClassificationRule,
): readonly string[] {
  if (
    rule.effect === undefined
  ) {
    return Object.freeze([]);
  }

  return Object.freeze(
    consequence.effects
      .filter(
        effect =>
          matchesEffect(
            effect,
            rule.effect as
              ConsequenceEffectMatcher,
          ),
      )
      .map(
        effect =>
          effect.id,
      ),
  );
}


/**
 * Determine whether a rule fully matches.
 */
function matchesRule(
  consequence:
    Consequence,

  rule:
    ConsequenceClassificationRule,

  matchedEffectIds:
    readonly string[],
): boolean {
  if (
    rule.requiresConsequenceUnknowns
    !== undefined
    && (
      consequence.unknowns.length
      > 0
    ) !== rule
      .requiresConsequenceUnknowns
  ) {
    return false;
  }

  if (
    rule.requiresConsequenceConflicts
    !== undefined
    && (
      consequence.conflicts.length
      > 0
    ) !== rule
      .requiresConsequenceConflicts
  ) {
    return false;
  }

  if (
    rule.scope !== undefined
    && !matchesScope(
      consequence,
      rule.scope,
    )
  ) {
    return false;
  }

  if (
    rule.effect === undefined
  ) {
    return true;
  }

  if (
    rule.quantifier === "any"
  ) {
    return matchedEffectIds.length > 0;
  }

  return (
    consequence.effects.length > 0
    && matchedEffectIds.length
    === consequence.effects.length
  );
}


/**
 * Match one effect without coercion.
 */
function matchesEffect(
  effect:
    ConsequenceEffect,

  matcher:
    ConsequenceEffectMatcher,
): boolean {
  if (
    matcher.surfaces !== undefined
    && !matcher.surfaces.includes(
      effect.surface,
    )
  ) {
    return false;
  }

  if (
    matcher.directions
    !== undefined
    && !matcher.directions
      .includes(
        effect.direction,
      )
  ) {
    return false;
  }

  if (
    matcher.realizations
    !== undefined
    && !matcher.realizations
      .includes(
        effect.realization,
      )
  ) {
    return false;
  }

  if (
    matcher.durations
    !== undefined
    && !matcher.durations
      .includes(
        effect.duration,
      )
  ) {
    return false;
  }

  if (
    matcher.minimumEffectLevel
    !== undefined
  ) {
    if (
      effect.level === undefined
      || compareConsequenceLevels(
        effect.level,
        matcher.minimumEffectLevel,
      ) < 0
    ) {
      return false;
    }
  }

  if (
    matcher.hasUnknowns
    !== undefined
    && (
      effect.unknowns.length > 0
    ) !== matcher.hasUnknowns
  ) {
    return false;
  }

  if (
    matcher.hasConflicts
    !== undefined
    && (
      effect.conflictIds.length
      > 0
    ) !== matcher.hasConflicts
  ) {
    return false;
  }

  return true;
}


/**
 * Match affected scope.
 */
function matchesScope(
  consequence:
    Consequence,

  matcher:
    ConsequenceScopeMatcher,
): boolean {
  const scope =
    consequence.affectedScope;

  if (
    matcher.crossesBoundary
    !== undefined
    && scope.crossesBoundary
    !== matcher.crossesBoundary
  ) {
    return false;
  }

  if (
    matcher.minimumAffectedCount
    !== undefined
  ) {
    if (
      scope.minimumCount === undefined
      || scope.minimumCount
      < matcher.minimumAffectedCount
    ) {
      return false;
    }
  }

  if (
    matcher.maximumAffectedCount
    !== undefined
  ) {
    if (
      scope.maximumCount === undefined
      || scope.maximumCount
      > matcher.maximumAffectedCount
    ) {
      return false;
    }
  }

  if (
    matcher.hasExplicitTargets
    !== undefined
    && (
      scope.targetIds.length > 0
    ) !== matcher.hasExplicitTargets
  ) {
    return false;
  }

  if (
    matcher.hasGroups
    !== undefined
    && (
      scope.groups.length > 0
    ) !== matcher.hasGroups
  ) {
    return false;
  }

  return true;
}


/**
 * Apply one matching rule.
 */
function applyRule(
  level:
    ConsequenceLevel,

  rule:
    ConsequenceClassificationRule,
): ConsequenceLevel {
  switch (
    rule.action
  ) {
    case "floor":
      return maximumConsequenceLevel([
        level,
        rule.level as
          ConsequenceLevel,
      ]);

    case "raise":
      return raiseConsequenceLevel(
        level,
        rule.steps as number,
      );

    case "override":
      return rule.level as
        ConsequenceLevel;
  }
}


/**
 * Normalize and validate classification policy.
 */
function normalizePolicy(
  input:
    CreateConsequenceClassificationPolicyInput,
): ConsequenceClassificationPolicy {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw classificationError(
      "INVALID_CLASSIFICATION_POLICY",
      "Consequence classification policy must be an ordinary object.",
      "classification.policy",
    );
  }

  const policy:
    ConsequenceClassificationPolicy = {
      id:
        input.id,

      defaultLevel:
        input.defaultLevel
        ?? "C0",

      unknownLevel:
        input.unknownLevel
        ?? "C1",

      boundaryCrossingFloor:
        input.boundaryCrossingFloor
        ?? "C1",

      preventedEffectsContribute:
        input.preventedEffectsContribute
        ?? false,

      surfaceLevels:
        freezeLevelMap(
          input.surfaceLevels
          ?? {},
          isConsequenceSurface,
          "classification.policy.surfaceLevels",
        ),

      durationFloors:
        freezeLevelMap(
          input.durationFloors
          ?? {},
          isConsequenceDuration,
          "classification.policy.durationFloors",
        ),

      realizationFloors:
        freezeLevelMap(
          input.realizationFloors
          ?? {},
          isConsequenceRealizationState,
          "classification.policy.realizationFloors",
        ),

      rules:
        Object.freeze(
          (
            input.rules
            ?? []
          ).map(
            normalizeRule,
          ),
        ),
    };

  validatePolicy(
    policy,
  );

  return deepFreeze(
    policy,
  );
}


/**
 * Normalize one policy rule.
 */
function normalizeRule(
  input:
    CreateConsequenceClassificationRuleInput,
): ConsequenceClassificationRule {
  return Object.freeze({
    id:
      input.id,

    description:
      input.description,

    enabled:
      input.enabled
      ?? true,

    quantifier:
      input.quantifier
      ?? "any",

    ...(input.effect !== undefined
      ? {
          effect:
            deepFreeze({
              ...input.effect,
            }),
        }
      : {}),

    ...(input.scope !== undefined
      ? {
          scope:
            Object.freeze({
              ...input.scope,
            }),
        }
      : {}),

    ...(input
      .requiresConsequenceUnknowns
      !== undefined
      ? {
          requiresConsequenceUnknowns:
            input
              .requiresConsequenceUnknowns,
        }
      : {}),

    ...(input
      .requiresConsequenceConflicts
      !== undefined
      ? {
          requiresConsequenceConflicts:
            input
              .requiresConsequenceConflicts,
        }
      : {}),

    action:
      input.action,

    ...(input.level !== undefined
      ? {
          level:
            input.level,
        }
      : {}),

    ...(input.steps !== undefined
      ? {
          steps:
            input.steps,
        }
      : {}),
  });
}


/**
 * Validate classifyConsequence() input.
 */
function validateClassificationInput(
  input:
    ClassifyConsequenceInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw classificationError(
      "INVALID_CLASSIFICATION_INPUT",
      "Consequence classification input must be an ordinary object.",
    );
  }

  validateRequiredString(
    input.id,
    "classification.id",
  );

  assertConsequence(
    input.consequence,
  );

  if (
    input.consequence.status
    === "expired"
    || input.consequence.status
    === "historical"
    || input.consequence.status
    === "superseded"
  ) {
    throw classificationError(
      "NONCURRENT_CONSEQUENCE_CLASSIFIED",
      "Current consequence classification requires a declared, assessed, or observed consequence.",
      "classification.consequence.status",
      [
        input.consequence.id,
      ],
    );
  }

  validateStringCollection(
    input.evidenceIds
    ?? [],
    "classification.evidenceIds",
  );

  validateStringCollection(
    input.conflicts
    ?? [],
    "classification.conflicts",
  );

  validateStringCollection(
    input.unknowns
    ?? [],
    "classification.unknowns",
  );

  validateTimestamp(
    input.classifiedAt,
    "classification.classifiedAt",
  );

  if (
    Date.parse(
      input.classifiedAt,
    )
    < Date.parse(
      input.consequence.createdAt,
    )
  ) {
    throw classificationError(
      "CLASSIFICATION_BEFORE_CONSEQUENCE",
      "Consequence classification cannot precede consequence creation.",
      "classification.classifiedAt",
    );
  }

  validateAttribution(
    input.attribution,
  );
}


/**
 * Validate normalized policy.
 */
function validatePolicy(
  policy:
    ConsequenceClassificationPolicy,
): void {
  validateRequiredString(
    policy.id,
    "classification.policy.id",
  );

  validateConsequenceLevel(
    policy.defaultLevel,
    "classification.policy.defaultLevel",
  );

  validateConsequenceLevel(
    policy.unknownLevel,
    "classification.policy.unknownLevel",
  );

  validateConsequenceLevel(
    policy.boundaryCrossingFloor,
    "classification.policy.boundaryCrossingFloor",
  );

  if (
    typeof policy.preventedEffectsContribute
    !== "boolean"
  ) {
    throw classificationError(
      "INVALID_CLASSIFICATION_POLICY",
      "preventedEffectsContribute must be boolean.",
      "classification.policy.preventedEffectsContribute",
    );
  }

  const ruleIds:
    string[] = [];

  for (
    const rule
    of policy.rules
  ) {
    validateRule(
      rule,
    );

    ruleIds.push(
      rule.id,
    );
  }

  assertUniqueStrings(
    ruleIds,
    "classification.policy.rules",
  );
}


/**
 * Validate one policy rule.
 */
function validateRule(
  rule:
    ConsequenceClassificationRule,
): void {
  validateRequiredString(
    rule.id,
    "classification.policy.rules.id",
  );

  validateRequiredString(
    rule.description,
    "classification.policy.rules.description",
  );

  if (
    typeof rule.enabled
    !== "boolean"
  ) {
    throw classificationError(
      "INVALID_CLASSIFICATION_RULE",
      "Classification rule enabled flag must be boolean.",
      "classification.policy.rules.enabled",
      [
        rule.id,
      ],
    );
  }

  if (
    !isConsequenceRuleQuantifier(
      rule.quantifier,
    )
  ) {
    throw classificationError(
      "INVALID_RULE_QUANTIFIER",
      "Classification rule has an unsupported quantifier.",
      "classification.policy.rules.quantifier",
      [
        rule.id,
      ],
    );
  }

  if (
    !isConsequenceRuleAction(
      rule.action,
    )
  ) {
    throw classificationError(
      "INVALID_RULE_ACTION",
      "Classification rule has an unsupported action.",
      "classification.policy.rules.action",
      [
        rule.id,
      ],
    );
  }

  if (
    rule.effect !== undefined
  ) {
    validateEffectMatcher(
      rule.effect,
      rule.id,
    );
  }

  if (
    rule.scope !== undefined
  ) {
    validateScopeMatcher(
      rule.scope,
      rule.id,
    );
  }

  if (
    rule.effect === undefined
    && rule.scope === undefined
    && rule.requiresConsequenceUnknowns
    === undefined
    && rule.requiresConsequenceConflicts
    === undefined
  ) {
    throw classificationError(
      "UNCONDITIONAL_CLASSIFICATION_RULE",
      "Classification rule requires at least one explicit match condition.",
      "classification.policy.rules",
      [
        rule.id,
      ],
    );
  }

  if (
    rule.action === "raise"
  ) {
    if (
      rule.steps === undefined
      || rule.level !== undefined
    ) {
      throw classificationError(
        "INVALID_RULE_RESULT",
        "Raise rules require steps and cannot declare a level.",
        "classification.policy.rules",
        [
          rule.id,
        ],
      );
    }

    validateSteps(
      rule.steps,
      "classification.policy.rules.steps",
    );
  } else {
    if (
      rule.level === undefined
      || rule.steps !== undefined
    ) {
      throw classificationError(
        "INVALID_RULE_RESULT",
        "Floor and override rules require level and cannot declare steps.",
        "classification.policy.rules",
        [
          rule.id,
        ],
      );
    }

    validateConsequenceLevel(
      rule.level,
      "classification.policy.rules.level",
    );
  }
}


/**
 * Validate effect matcher.
 */
function validateEffectMatcher(
  matcher:
    ConsequenceEffectMatcher,

  ruleId:
    string,
): void {
  if (
    !isOrdinaryRecord(
      matcher,
    )
  ) {
    throw classificationError(
      "INVALID_EFFECT_MATCHER",
      "Effect matcher must be an ordinary object.",
      "classification.policy.rules.effect",
      [
        ruleId,
      ],
    );
  }

  validateVocabularyCollection(
    matcher.surfaces,
    isConsequenceSurface,
    "classification.policy.rules.effect.surfaces",
  );

  validateVocabularyCollection(
    matcher.directions,
    isConsequenceDirection,
    "classification.policy.rules.effect.directions",
  );

  validateVocabularyCollection(
    matcher.realizations,
    isConsequenceRealizationState,
    "classification.policy.rules.effect.realizations",
  );

  validateVocabularyCollection(
    matcher.durations,
    isConsequenceDuration,
    "classification.policy.rules.effect.durations",
  );

  if (
    matcher.minimumEffectLevel
    !== undefined
  ) {
    validateConsequenceLevel(
      matcher.minimumEffectLevel,
      "classification.policy.rules.effect.minimumEffectLevel",
    );
  }

  if (
    matcher.hasUnknowns
    !== undefined
    && typeof matcher.hasUnknowns
    !== "boolean"
  ) {
    throw classificationError(
      "INVALID_EFFECT_MATCHER",
      "Effect matcher hasUnknowns must be boolean.",
      "classification.policy.rules.effect.hasUnknowns",
      [
        ruleId,
      ],
    );
  }

  if (
    matcher.hasConflicts
    !== undefined
    && typeof matcher.hasConflicts
    !== "boolean"
  ) {
    throw classificationError(
      "INVALID_EFFECT_MATCHER",
      "Effect matcher hasConflicts must be boolean.",
      "classification.policy.rules.effect.hasConflicts",
      [
        ruleId,
      ],
    );
  }
}


/**
 * Validate affected-scope matcher.
 */
function validateScopeMatcher(
  matcher:
    ConsequenceScopeMatcher,

  ruleId:
    string,
): void {
  if (
    !isOrdinaryRecord(
      matcher,
    )
  ) {
    throw classificationError(
      "INVALID_SCOPE_MATCHER",
      "Scope matcher must be an ordinary object.",
      "classification.policy.rules.scope",
      [
        ruleId,
      ],
    );
  }

  for (
    const [
      name,
      value,
    ]
    of [
      [
        "crossesBoundary",
        matcher.crossesBoundary,
      ],
      [
        "hasExplicitTargets",
        matcher.hasExplicitTargets,
      ],
      [
        "hasGroups",
        matcher.hasGroups,
      ],
    ] as const
  ) {
    if (
      value !== undefined
      && typeof value !== "boolean"
    ) {
      throw classificationError(
        "INVALID_SCOPE_MATCHER",
        `${name} must be boolean.`,
        `classification.policy.rules.scope.${name}`,
        [
          ruleId,
        ],
      );
    }
  }

  if (
    matcher.minimumAffectedCount
    !== undefined
  ) {
    validateCount(
      matcher.minimumAffectedCount,
      "classification.policy.rules.scope.minimumAffectedCount",
    );
  }

  if (
    matcher.maximumAffectedCount
    !== undefined
  ) {
    validateCount(
      matcher.maximumAffectedCount,
      "classification.policy.rules.scope.maximumAffectedCount",
    );
  }

  if (
    matcher.minimumAffectedCount
    !== undefined
    && matcher.maximumAffectedCount
    !== undefined
    && matcher.minimumAffectedCount
    > matcher.maximumAffectedCount
  ) {
    throw classificationError(
      "INVALID_SCOPE_COUNT_RANGE",
      "Scope matcher minimum count cannot exceed maximum count.",
      "classification.policy.rules.scope",
      [
        ruleId,
      ],
    );
  }
}


/**
 * Validate one effect classification.
 */
function validateEffectClassification(
  value:
    unknown,
): asserts value is ConsequenceEffectClassification {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw classificationError(
      "INVALID_EFFECT_CLASSIFICATION",
      "Effect classification must be an ordinary object.",
      "classification.effectClassifications",
    );
  }

  validateRequiredString(
    value.effectId,
    "classification.effectClassifications.effectId",
  );

  if (
    typeof value.included
    !== "boolean"
  ) {
    throw classificationError(
      "INVALID_EFFECT_CLASSIFICATION",
      "Effect classification included flag must be boolean.",
      "classification.effectClassifications.included",
    );
  }

  for (
    const [
      name,
      level,
    ]
    of [
      [
        "declaredLevel",
        value.declaredLevel,
      ],
      [
        "surfaceLevel",
        value.surfaceLevel,
      ],
      [
        "durationFloor",
        value.durationFloor,
      ],
      [
        "realizationFloor",
        value.realizationFloor,
      ],
      [
        "level",
        value.level,
      ],
    ] as const
  ) {
    if (
      level !== undefined
    ) {
      validateConsequenceLevel(
        level,
        `classification.effectClassifications.${name}`,
      );
    }
  }

  validateStringCollection(
    value.unknowns,
    "classification.effectClassifications.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "classification.effectClassifications.conflicts",
  );
}


/**
 * Validate one matched rule.
 */
function validateClassificationMatch(
  value:
    unknown,
): asserts value is ConsequenceClassificationMatch {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw classificationError(
      "INVALID_CLASSIFICATION_MATCH",
      "Classification match must be an ordinary object.",
      "classification.matches",
    );
  }

  validateRequiredString(
    value.ruleId,
    "classification.matches.ruleId",
  );

  if (
    !isConsequenceRuleAction(
      value.action,
    )
  ) {
    throw classificationError(
      "INVALID_RULE_ACTION",
      "Classification match has an unsupported action.",
      "classification.matches.action",
    );
  }

  validateConsequenceLevel(
    value.before,
    "classification.matches.before",
  );

  validateConsequenceLevel(
    value.after,
    "classification.matches.after",
  );

  validateStringCollection(
    value.matchedEffectIds,
    "classification.matches.matchedEffectIds",
  );
}


/**
 * Validate classification attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is ConsequenceClassificationAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw classificationError(
      "INVALID_CLASSIFICATION_ATTRIBUTION",
      "Classification attribution must be an ordinary object.",
      "classification.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "classification.attribution.observerContextId",
  );

  if (
    value.operationId !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "classification.attribution.operationId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "classification.attribution.contextId",
    );
  }
}


/**
 * Freeze classification attribution.
 */
function freezeAttribution(
  value:
    ConsequenceClassificationAttribution,
): ConsequenceClassificationAttribution {
  return Object.freeze({
    observerContextId:
      value.observerContextId,

    ...(value.operationId
      !== undefined
      ? {
          operationId:
            value.operationId,
        }
      : {}),

    ...(value.contextId
      !== undefined
      ? {
          contextId:
            value.contextId,
        }
      : {}),
  });
}


/**
 * Freeze and validate one partial level map.
 */
function freezeLevelMap<
  TKey extends string,
>(
  value:
    Readonly<
      Partial<
        Record<
          TKey,
          ConsequenceLevel
        >
      >
    >,

  isKey:
    (
      value:
        unknown,
    ) => value is TKey,

  path:
    string,
): Readonly<
  Partial<
    Record<
      TKey,
      ConsequenceLevel
    >
  >
> {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw classificationError(
      "INVALID_CLASSIFICATION_LEVEL_MAP",
      `${path} must be an ordinary object.`,
      path,
    );
  }

  for (
    const [
      key,
      level,
    ]
    of Object.entries(
      value,
    )
  ) {
    if (
      !isKey(
        key,
      )
    ) {
      throw classificationError(
        "INVALID_CLASSIFICATION_LEVEL_MAP_KEY",
        `${path} contains an unsupported key.`,
        path,
        [
          key,
        ],
      );
    }

    validateConsequenceLevel(
      level,
      `${path}.${key}`,
    );
  }

  return Object.freeze({
    ...value,
  });
}


/**
 * Consequence classification error vocabulary.
 *
 * These failures represent malformed policy, input, or classification
 * structure.
 *
 * They do not mean:
 *
 *   - execution is denied;
 *   - consequence is unacceptable;
 *   - OpenRisk rejected an operation;
 *   - review is required;
 *   - reversibility is impossible.
 */
export type ConsequenceClassificationErrorCode =
  | "INVALID_CLASSIFICATION_INPUT"
  | "NONCURRENT_CONSEQUENCE_CLASSIFIED"
  | "CLASSIFICATION_BEFORE_CONSEQUENCE"
  | "INVALID_CLASSIFICATION_POLICY"
  | "INVALID_CLASSIFICATION_LEVEL_MAP"
  | "INVALID_CLASSIFICATION_LEVEL_MAP_KEY"
  | "INVALID_CLASSIFICATION_RULE"
  | "INVALID_RULE_QUANTIFIER"
  | "INVALID_RULE_ACTION"
  | "INVALID_RULE_RESULT"
  | "UNCONDITIONAL_CLASSIFICATION_RULE"
  | "INVALID_EFFECT_MATCHER"
  | "INVALID_SCOPE_MATCHER"
  | "INVALID_SCOPE_COUNT_RANGE"
  | "INVALID_CONSEQUENCE_CLASSIFICATION"
  | "INVALID_CONSEQUENCE_CLASSIFICATION_TYPE"
  | "INVALID_CONSEQUENCE_CLASSIFICATION_STATUS"
  | "INVALID_EFFECT_CLASSIFICATIONS"
  | "INVALID_EFFECT_CLASSIFICATION"
  | "INVALID_CLASSIFICATION_MATCHES"
  | "INVALID_CLASSIFICATION_MATCH"
  | "CLASSIFICATION_CLAIMS_AUTHORITY"
  | "CLASSIFICATION_BELOW_BASE_WITHOUT_OVERRIDE"
  | "EMPTY_CONSEQUENCE_LEVEL_SET"
  | "INVALID_CONSEQUENCE_LEVEL"
  | "INVALID_CLASSIFICATION_STEPS"
  | "INVALID_CLASSIFICATION_COUNT"
  | "INVALID_CLASSIFICATION_ATTRIBUTION"
  | "INVALID_CLASSIFICATION_TIMESTAMP"
  | "INVALID_CLASSIFICATION_VALUE"
  | "DUPLICATE_CLASSIFICATION_VALUE";


export interface ConsequenceClassificationErrorOptions {
  readonly code:
    ConsequenceClassificationErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  readonly cause?:
    unknown;
}


/**
 * Canonical consequence-classification failure.
 */
export class ConsequenceClassificationError
  extends Error {

  readonly code:
    ConsequenceClassificationErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      ConsequenceClassificationErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "ConsequenceClassificationError";

    this.code =
      options.code;

    if (
      options.path !== undefined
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
      options.cause !== undefined
    ) {
      this.cause =
        options.cause;
    }
  }
}


/**
 * Construct a bounded classification error.
 */
function classificationError(
  code:
    ConsequenceClassificationErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): ConsequenceClassificationError {
  return new ConsequenceClassificationError({
    code,
    message,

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
 * Return canonical ordinal for one consequence level.
 */
function consequenceLevelIndex(
  level:
    ConsequenceLevel,
): number {
  return SAI_CONSEQUENCE_LEVELS
    .indexOf(
      level,
    );
}


/**
 * Validate canonical consequence level.
 */
function validateConsequenceLevel(
  value:
    unknown,

  path:
    string,
): asserts value is ConsequenceLevel {
  if (
    !isSaiConsequenceLevel(
      value,
    )
  ) {
    throw classificationError(
      "INVALID_CONSEQUENCE_LEVEL",
      `${path} is not a canonical consequence level.`,
      path,
    );
  }
}


/**
 * Validate bounded escalation steps.
 */
function validateSteps(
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
    throw classificationError(
      "INVALID_CLASSIFICATION_STEPS",
      `${path} must be a non-negative safe integer.`,
      path,
    );
  }
}


/**
 * Validate affected-count threshold.
 */
function validateCount(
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
    throw classificationError(
      "INVALID_CLASSIFICATION_COUNT",
      `${path} must be a non-negative safe integer.`,
      path,
    );
  }
}


/**
 * Validate an optional vocabulary collection.
 */
function validateVocabularyCollection<
  TValue extends string,
>(
  value:
    unknown,

  guard:
    (
      value:
        unknown,
    ) => value is TValue,

  path:
    string,
): void {
  if (
    value === undefined
  ) {
    return;
  }

  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw classificationError(
      "INVALID_EFFECT_MATCHER",
      `${path} must be a nonempty array when supplied.`,
      path,
    );
  }

  for (
    const item
    of value
  ) {
    if (
      !guard(
        item,
      )
    ) {
      throw classificationError(
        "INVALID_EFFECT_MATCHER",
        `${path} contains an unsupported value.`,
        path,
      );
    }
  }

  assertUniqueStrings(
    value,
    path,
  );
}


/**
 * Validate a string collection.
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
    throw classificationError(
      "INVALID_CLASSIFICATION_VALUE",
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
 * Validate a required string.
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
    throw classificationError(
      "INVALID_CLASSIFICATION_VALUE",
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
    throw classificationError(
      "INVALID_CLASSIFICATION_TIMESTAMP",
      `${path} is not a valid timestamp.`,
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
  const duplicates =
    duplicateValues(
      values,
    );

  if (
    duplicates.length > 0
  ) {
    throw classificationError(
      "DUPLICATE_CLASSIFICATION_VALUE",
      `${path} contains duplicate values.`,
      path,
      duplicates,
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
 * Return immutable de-duplicated strings.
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
 * Copy and freeze validated strings.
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
 * Freeze ordinary classification-owned values.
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
