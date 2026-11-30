/**
 * NIMMS / SAI
 * Consequence reversibility assessment.
 *
 * Reversibility describes whether explicitly declared consequence
 * effects can be restored, compensated, contained, or otherwise
 * structurally reversed under an explicit assessment policy.
 *
 * It evaluates:
 *
 *   consequence effects
 *       +
 *   explicit effect-level reversibility declarations
 *       +
 *   recovery / compensation structure
 *       +
 *   evidence, conflicts, and unknowns
 *       +
 *   explicit assessment policy
 *       ↓
 *   ReversibilityAssessment
 *
 * Reversibility may be:
 *
 *   - reversible;
 *   - conditionally-reversible;
 *   - partially-reversible;
 *   - irreversible;
 *   - unknown.
 *
 * It does NOT:
 *
 *   - authorize execution;
 *   - deny execution;
 *   - replace OpenRisk;
 *   - change consequence classification;
 *   - infer reversibility solely from consequence level;
 *   - infer reversibility solely from duration;
 *   - treat compensation as restoration;
 *   - execute recovery;
 *   - prove recovery will succeed;
 *   - create a review requirement;
 *   - mutate the consequence;
 *   - persist the assessment.
 *
 * Core invariants:
 *
 *   reversible            != harmless
 *   reversible            != authorized
 *   irreversible          != prohibited
 *   permanent             != automatically irreversible
 *   temporary             != automatically reversible
 *   compensated           != restored
 *   recoverable           != recovered
 *   recovery plan exists  != recovery succeeded
 *   unknown               != irreversible
 *   partial reversibility != complete reversibility
 */

import type {
  Consequence,
  ConsequenceDuration,
  ConsequenceEffect,
  ConsequenceSurface,
} from "./consequence";

import {
  assertConsequence,
  isConsequenceSurface,
} from "./consequence";


/**
 * Reversibility-assessment discriminator.
 */
export const REVERSIBILITY_ASSESSMENT_TYPE =
  "reversibility-assessment" as const;


/**
 * Aggregate reversibility state.
 *
 * `reversible`
 *     Every included effect is structurally reversible.
 *
 * `conditionally-reversible`
 *     Every included effect is reversible or conditionally reversible,
 *     and at least one depends on explicit conditions.
 *
 * `partially-reversible`
 *     At least one included effect can be reversed or compensated, while
 *     at least one other included effect cannot be fully restored.
 *
 * `irreversible`
 *     Every included non-ignored effect is irreversible.
 *
 * `unknown`
 *     Available attributable structure cannot determine a safe aggregate
 *     reversibility state.
 */
export const REVERSIBILITY_STATES =
  Object.freeze([
    "reversible",
    "conditionally-reversible",
    "partially-reversible",
    "irreversible",
    "unknown",
  ] as const);


export type ReversibilityState =
  typeof REVERSIBILITY_STATES[number];


/**
 * Effect-level reversibility state.
 *
 * `reversible`
 *     Full structural restoration is represented as available.
 *
 * `conditionally-reversible`
 *     Full restoration depends on explicit conditions.
 *
 * `compensable`
 *     Original structure cannot necessarily be restored, but an explicit
 *     compensating structure is available.
 *
 * `irreversible`
 *     Full restoration is explicitly unavailable.
 *
 * `unknown`
 *     Reversibility cannot currently be determined.
 *
 * `not-applicable`
 *     The effect is intentionally excluded from aggregate reversibility.
 */
export const EFFECT_REVERSIBILITY_STATES =
  Object.freeze([
    "reversible",
    "conditionally-reversible",
    "compensable",
    "irreversible",
    "unknown",
    "not-applicable",
  ] as const);


export type EffectReversibilityState =
  typeof EFFECT_REVERSIBILITY_STATES[number];


/**
 * Structural recovery mechanism.
 *
 * Mechanism describes how reversal or compensation is represented.
 * It does not prove that the mechanism exists operationally or will
 * succeed.
 */
export const REVERSIBILITY_MECHANISMS =
  Object.freeze([
    "rollback",
    "restore",
    "recreate",
    "reconcile",
    "compensate",
    "contain",
    "manual",
    "external",
    "none",
    "unknown",
  ] as const);


export type ReversibilityMechanism =
  typeof REVERSIBILITY_MECHANISMS[number];


/**
 * Recovery verification posture.
 *
 * `declared`
 *     Mechanism or recovery result is declared only.
 *
 * `tested`
 *     Recovery structure has attributable test evidence.
 *
 * `observed`
 *     Recovery has attributable observation evidence.
 *
 * `unknown`
 *     Verification posture cannot be established.
 */
export const REVERSIBILITY_VERIFICATION_STATES =
  Object.freeze([
    "declared",
    "tested",
    "observed",
    "unknown",
  ] as const);


export type ReversibilityVerificationState =
  typeof REVERSIBILITY_VERIFICATION_STATES[number];


/**
 * One effect-level reversibility declaration.
 *
 * Every consequence effect receives exactly one result.
 */
export interface EffectReversibilityInput {
  readonly effectId:
    string;

  readonly state:
    EffectReversibilityState;

  readonly mechanism:
    ReversibilityMechanism;

  /**
   * Complete restoration target when one exists.
   *
   * This is an identifier or structural reference, not executable
   * recovery logic.
   */
  readonly restorationTargetId?:
    string;

  /**
   * Compensation target when compensation rather than literal
   * restoration is represented.
   */
  readonly compensationTargetId?:
    string;

  /**
   * Expected recovery duration in milliseconds.
   *
   * This is a declared planning value, not a guarantee.
   */
  readonly estimatedRecoveryMilliseconds?:
    number;

  readonly verification:
    ReversibilityVerificationState;

  readonly evidenceIds:
    readonly string[];

  readonly conditions:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly rationale?:
    string;
}


/**
 * Partial input accepted by assessReversibility().
 */
export interface CreateEffectReversibilityInput {
  readonly effectId:
    string;

  readonly state:
    EffectReversibilityState;

  readonly mechanism?:
    ReversibilityMechanism;

  readonly restorationTargetId?:
    string;

  readonly compensationTargetId?:
    string;

  readonly estimatedRecoveryMilliseconds?:
    number;

  readonly verification?:
    ReversibilityVerificationState;

  readonly evidenceIds?:
    readonly string[];

  readonly conditions?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly rationale?:
    string;
}


/**
 * Explicit assessment policy.
 *
 * This policy controls aggregation and evidence sufficiency only. It does
 * not create recovery mechanisms or infer them from consequence level.
 */
export interface ReversibilityPolicy {
  readonly id:
    string;

  /**
   * Whether compensable effects count as structurally reversible for
   * aggregate state.
   *
   * When false, compensation contributes only partial reversibility.
   */
  readonly compensationCountsAsReversible:
    boolean;

  /**
   * Whether a reversible declaration requires explicit supporting
   * evidence.
   */
  readonly requireEvidenceForReversible:
    boolean;

  /**
   * Whether an irreversible declaration requires explicit supporting
   * evidence.
   */
  readonly requireEvidenceForIrreversible:
    boolean;

  /**
   * Whether unknown effects take precedence over an otherwise mixed
   * aggregate.
   *
   * Conservative mode returns unknown whenever any included effect is
   * unknown.
   */
  readonly unknownIsDominant:
    boolean;

  /**
   * Effects on these surfaces must have an explicit assessment.
   *
   * Every effect still receives a result; this field prevents such
   * surfaces from being marked not-applicable.
   */
  readonly requiredSurfaces:
    readonly ConsequenceSurface[];
}


/**
 * Partial policy accepted by assessReversibility().
 */
export interface CreateReversibilityPolicyInput {
  readonly id:
    string;

  readonly compensationCountsAsReversible?:
    boolean;

  readonly requireEvidenceForReversible?:
    boolean;

  readonly requireEvidenceForIrreversible?:
    boolean;

  readonly unknownIsDominant?:
    boolean;

  readonly requiredSurfaces?:
    readonly ConsequenceSurface[];
}


/**
 * Immutable effect-level assessment.
 */
export interface EffectReversibilityAssessment {
  readonly effectId:
    string;

  readonly surface:
    ConsequenceSurface;

  readonly duration:
    ConsequenceDuration;

  readonly state:
    EffectReversibilityState;

  readonly mechanism:
    ReversibilityMechanism;

  readonly restorationTargetId?:
    string;

  readonly compensationTargetId?:
    string;

  readonly estimatedRecoveryMilliseconds?:
    number;

  readonly verification:
    ReversibilityVerificationState;

  readonly evidenceIds:
    readonly string[];

  readonly conditions:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly rationale?:
    string;
}


/**
 * Assessment attribution.
 *
 * Observer identity remains attribution rather than authority.
 */
export interface ReversibilityAttribution {
  readonly observerContextId:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;
}


/**
 * Canonical immutable reversibility assessment.
 */
export interface ReversibilityAssessment {
  readonly id:
    string;

  readonly type:
    typeof REVERSIBILITY_ASSESSMENT_TYPE;

  readonly consequenceId:
    string;

  readonly policyId:
    string;

  readonly state:
    ReversibilityState;

  readonly effects:
    readonly EffectReversibilityAssessment[];

  readonly reversibleEffectIds:
    readonly string[];

  readonly conditionalEffectIds:
    readonly string[];

  readonly compensableEffectIds:
    readonly string[];

  readonly irreversibleEffectIds:
    readonly string[];

  readonly unknownEffectIds:
    readonly string[];

  readonly notApplicableEffectIds:
    readonly string[];

  readonly evidenceIds:
    readonly string[];

  readonly conditions:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  /**
   * Reversibility assessment is structural description only.
   */
  readonly authorizesExecution:
    false;

  /**
   * No recovery action is performed by this module.
   */
  readonly recoveryExecuted:
    false;

  readonly assessedAt:
    string;

  readonly attribution:
    ReversibilityAttribution;
}


/**
 * Input accepted by assessReversibility().
 */
export interface AssessReversibilityInput {
  readonly id:
    string;

  readonly consequence:
    Consequence;

  readonly effects:
    readonly CreateEffectReversibilityInput[];

  readonly policy:
    CreateReversibilityPolicyInput;

  readonly evidenceIds?:
    readonly string[];

  readonly conditions?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly assessedAt:
    string;

  readonly attribution:
    ReversibilityAttribution;
}


/**
 * Assess reversibility for one current consequence.
 *
 * The caller supplies explicit effect-level reversibility declarations.
 * The assessment validates those declarations and derives one aggregate
 * state.
 *
 * No recovery mechanism is invented from effect duration, consequence
 * level, surface, or realization state.
 */
export function assessReversibility(
  input:
    AssessReversibilityInput,
): ReversibilityAssessment {
  validateAssessmentInput(
    input,
  );

  const policy =
    normalizePolicy(
      input.policy,
    );

  const consequenceEffects =
    new Map(
      input.consequence.effects.map(
        effect => [
          effect.id,
          effect,
        ] as const,
      ),
    );

  const effects =
    Object.freeze(
      input.effects.map(
        effectInput => {
          const effect =
            consequenceEffects.get(
              effectInput.effectId,
            );

          if (
            effect === undefined
          ) {
            throw reversibilityError(
              "UNKNOWN_REVERSIBILITY_EFFECT",
              `Reversibility assessment references unknown effect "${effectInput.effectId}".`,
              "reversibility.effects.effectId",
              [
                effectInput.effectId,
              ],
            );
          }

          return createEffectAssessment(
            effect,
            effectInput,
            policy,
          );
        },
      ),
    );

  assertSameIdentifierSet(
    input.consequence.effects.map(
      effect =>
        effect.id,
    ),
    effects.map(
      effect =>
        effect.effectId,
    ),
    "Reversibility assessment must contain exactly one result for every consequence effect.",
    "reversibility.effects",
  );

  const state =
    deriveReversibilityState(
      effects,
      policy,
    );

  const assessment:
    ReversibilityAssessment = {
      id:
        input.id,

      type:
        REVERSIBILITY_ASSESSMENT_TYPE,

      consequenceId:
        input.consequence.id,

      policyId:
        policy.id,

      state,

      effects,

      reversibleEffectIds:
        effectIdsWithState(
          effects,
          "reversible",
        ),

      conditionalEffectIds:
        effectIdsWithState(
          effects,
          "conditionally-reversible",
        ),

      compensableEffectIds:
        effectIdsWithState(
          effects,
          "compensable",
        ),

      irreversibleEffectIds:
        effectIdsWithState(
          effects,
          "irreversible",
        ),

      unknownEffectIds:
        effectIdsWithState(
          effects,
          "unknown",
        ),

      notApplicableEffectIds:
        effectIdsWithState(
          effects,
          "not-applicable",
        ),

      evidenceIds:
        uniqueStrings([
          ...(input.evidenceIds
            ?? []),

          ...input.consequence
            .evidenceIds,

          ...effects.flatMap(
            effect =>
              effect.evidenceIds,
          ),
        ]),

      conditions:
        uniqueStrings([
          ...(input.conditions
            ?? []),

          ...input.consequence
            .conditions,

          ...effects.flatMap(
            effect =>
              effect.conditions,
          ),
        ]),

      unknowns:
        uniqueStrings([
          ...(input.unknowns
            ?? []),

          ...input.consequence
            .unknowns,

          ...effects.flatMap(
            effect =>
              effect.unknowns,
          ),
        ]),

      conflicts:
        uniqueStrings([
          ...(input.conflicts
            ?? []),

          ...input.consequence
            .conflicts,

          ...effects.flatMap(
            effect =>
              effect.conflicts,
          ),
        ]),

      authorizesExecution:
        false as const,

      recoveryExecuted:
        false as const,

      assessedAt:
        input.assessedAt,

      attribution:
        freezeAttribution(
          input.attribution,
        ),
    };

  assertReversibilityAssessment(
    assessment,
  );

  return deepFreeze(
    assessment,
  );
}


/**
 * Derive aggregate reversibility.
 *
 * Aggregation deliberately does not inspect consequence level.
 */
export function deriveReversibilityState(
  effects:
    readonly EffectReversibilityAssessment[],

  policy:
    ReversibilityPolicy,
): ReversibilityState {
  const included =
    effects.filter(
      effect =>
        effect.state
        !== "not-applicable",
    );

  if (
    included.length === 0
  ) {
    return "unknown";
  }

  const hasUnknown =
    included.some(
      effect =>
        effect.state === "unknown",
    );

  if (
    hasUnknown
    && policy.unknownIsDominant
  ) {
    return "unknown";
  }

  const hasIrreversible =
    included.some(
      effect =>
        effect.state
        === "irreversible",
    );

  const hasReversible =
    included.some(
      effect =>
        effect.state
        === "reversible",
    );

  const hasConditional =
    included.some(
      effect =>
        effect.state
        === "conditionally-reversible",
    );

  const hasCompensable =
    included.some(
      effect =>
        effect.state
        === "compensable",
    );

  const hasRestorative =
    hasReversible
    || hasConditional
    || (
      hasCompensable
      && policy
        .compensationCountsAsReversible
    );

  if (
    hasUnknown
  ) {
    /*
     * Unknown cannot safely collapse into either full or partial
     * reversibility unless policy explicitly made it dominant above.
     */
    return "unknown";
  }

  if (
    hasIrreversible
    && !hasRestorative
    && !hasCompensable
  ) {
    return "irreversible";
  }

  if (
    hasIrreversible
    && (
      hasRestorative
      || hasCompensable
    )
  ) {
    return "partially-reversible";
  }

  if (
    hasCompensable
    && !policy
      .compensationCountsAsReversible
  ) {
    return "partially-reversible";
  }

  if (
    hasConditional
    || included.some(
      effect =>
        effect.conditions.length
        > 0,
    )
  ) {
    return "conditionally-reversible";
  }

  if (
    included.every(
      effect =>
        effect.state
        === "reversible"
        || (
          effect.state
          === "compensable"
          && policy
            .compensationCountsAsReversible
        ),
    )
  ) {
    return "reversible";
  }

  return "unknown";
}


/**
 * Validate an assessment crossing repository, serialization,
 * composition, or test boundaries.
 */
export function assertReversibilityAssessment(
  value:
    unknown,
): asserts value is ReversibilityAssessment {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw reversibilityError(
      "INVALID_REVERSIBILITY_ASSESSMENT",
      "Reversibility assessment must be an ordinary object.",
    );
  }

  if (
    value.type
    !== REVERSIBILITY_ASSESSMENT_TYPE
  ) {
    throw reversibilityError(
      "INVALID_REVERSIBILITY_ASSESSMENT_TYPE",
      "Reversibility assessment has an invalid type discriminator.",
      "reversibility.type",
    );
  }

  validateRequiredString(
    value.id,
    "reversibility.id",
  );

  validateRequiredString(
    value.consequenceId,
    "reversibility.consequenceId",
  );

  validateRequiredString(
    value.policyId,
    "reversibility.policyId",
  );

  if (
    !isReversibilityState(
      value.state,
    )
  ) {
    throw reversibilityError(
      "INVALID_REVERSIBILITY_STATE",
      "Reversibility assessment has an unsupported aggregate state.",
      "reversibility.state",
    );
  }

  if (
    !Array.isArray(
      value.effects,
    )
    || value.effects.length === 0
  ) {
    throw reversibilityError(
      "EMPTY_REVERSIBILITY_EFFECTS",
      "Reversibility assessment requires effect-level results.",
      "reversibility.effects",
    );
  }

  const effectIds:
    string[] = [];

  for (
    const effect
    of value.effects
  ) {
    validateEffectAssessment(
      effect,
    );

    effectIds.push(
      effect.effectId,
    );
  }

  assertUniqueStrings(
    effectIds,
    "reversibility.effects",
  );

  validateStringCollection(
    value.reversibleEffectIds,
    "reversibility.reversibleEffectIds",
  );

  validateStringCollection(
    value.conditionalEffectIds,
    "reversibility.conditionalEffectIds",
  );

  validateStringCollection(
    value.compensableEffectIds,
    "reversibility.compensableEffectIds",
  );

  validateStringCollection(
    value.irreversibleEffectIds,
    "reversibility.irreversibleEffectIds",
  );

  validateStringCollection(
    value.unknownEffectIds,
    "reversibility.unknownEffectIds",
  );

  validateStringCollection(
    value.notApplicableEffectIds,
    "reversibility.notApplicableEffectIds",
  );

  validateStringCollection(
    value.evidenceIds,
    "reversibility.evidenceIds",
  );

  validateStringCollection(
    value.conditions,
    "reversibility.conditions",
  );

  validateStringCollection(
    value.unknowns,
    "reversibility.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "reversibility.conflicts",
  );

  if (
    value.authorizesExecution
    !== false
  ) {
    throw reversibilityError(
      "REVERSIBILITY_CLAIMS_AUTHORITY",
      "Reversibility assessment cannot authorize execution.",
      "reversibility.authorizesExecution",
    );
  }

  if (
    value.recoveryExecuted
    !== false
  ) {
    throw reversibilityError(
      "REVERSIBILITY_CLAIMS_RECOVERY_EXECUTION",
      "Reversibility assessment cannot claim that recovery was executed.",
      "reversibility.recoveryExecuted",
    );
  }

  validateTimestamp(
    value.assessedAt,
    "reversibility.assessedAt",
  );

  validateAttribution(
    value.attribution,
  );

  validateAssessmentPartitions(
    value as unknown as
      ReversibilityAssessment,
  );
}


/**
 * Non-throwing assessment guard.
 */
export function isReversibilityAssessment(
  value:
    unknown,
): value is ReversibilityAssessment {
  try {
    assertReversibilityAssessment(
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
export function isReversibilityState(
  value:
    unknown,
): value is ReversibilityState {
  return includesString(
    REVERSIBILITY_STATES,
    value,
  );
}


export function isEffectReversibilityState(
  value:
    unknown,
): value is EffectReversibilityState {
  return includesString(
    EFFECT_REVERSIBILITY_STATES,
    value,
  );
}


export function isReversibilityMechanism(
  value:
    unknown,
): value is ReversibilityMechanism {
  return includesString(
    REVERSIBILITY_MECHANISMS,
    value,
  );
}


export function isReversibilityVerificationState(
  value:
    unknown,
): value is ReversibilityVerificationState {
  return includesString(
    REVERSIBILITY_VERIFICATION_STATES,
    value,
  );
}


/**
 * Build one normalized effect assessment.
 */
function createEffectAssessment(
  effect:
    ConsequenceEffect,

  input:
    CreateEffectReversibilityInput,

  policy:
    ReversibilityPolicy,
): EffectReversibilityAssessment {
  const mechanism =
    input.mechanism
    ?? defaultMechanismForState(
      input.state,
    );

  const verification =
    input.verification
    ?? "declared";

  const assessment:
    EffectReversibilityAssessment = {
      effectId:
        input.effectId,

      surface:
        effect.surface,

      duration:
        effect.duration,

      state:
        input.state,

      mechanism,

      ...(input.restorationTargetId
        !== undefined
        ? {
            restorationTargetId:
              input.restorationTargetId,
          }
        : {}),

      ...(input.compensationTargetId
        !== undefined
        ? {
            compensationTargetId:
              input.compensationTargetId,
          }
        : {}),

      ...(input
        .estimatedRecoveryMilliseconds
        !== undefined
        ? {
            estimatedRecoveryMilliseconds:
              input
                .estimatedRecoveryMilliseconds,
          }
        : {}),

      verification,

      evidenceIds:
        frozenStrings(
          input.evidenceIds
          ?? [],
        ),

      conditions:
        frozenStrings(
          input.conditions
          ?? [],
        ),

      unknowns:
        frozenStrings(
          input.unknowns
          ?? [],
        ),

      conflicts:
        frozenStrings(
          input.conflicts
          ?? [],
        ),

      ...(input.rationale
        !== undefined
        ? {
            rationale:
              input.rationale,
          }
        : {}),
    };

  validateEffectAssessment(
    assessment,
  );

  validateEffectAssessmentPolicy(
    assessment,
    effect,
    policy,
  );

  return Object.freeze(
    assessment,
  );
}


/**
 * Determine the least-assumptive default mechanism.
 *
 * Defaults intentionally do not invent restorative capability.
 */
function defaultMechanismForState(
  state:
    EffectReversibilityState,
): ReversibilityMechanism {
  switch (
    state
  ) {
    case "irreversible":
      return "none";

    case "unknown":
      return "unknown";

    case "not-applicable":
      return "none";

    case "compensable":
      return "compensate";

    case "reversible":
    case "conditionally-reversible":
      return "unknown";
  }
}


/**
 * Normalize assessment policy.
 */
function normalizePolicy(
  input:
    CreateReversibilityPolicyInput,
): ReversibilityPolicy {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw reversibilityError(
      "INVALID_REVERSIBILITY_POLICY",
      "Reversibility policy must be an ordinary object.",
      "reversibility.policy",
    );
  }

  const policy:
    ReversibilityPolicy = {
      id:
        input.id,

      compensationCountsAsReversible:
        input
          .compensationCountsAsReversible
        ?? false,

      requireEvidenceForReversible:
        input.requireEvidenceForReversible
        ?? true,

      requireEvidenceForIrreversible:
        input
          .requireEvidenceForIrreversible
        ?? true,

      unknownIsDominant:
        input.unknownIsDominant
        ?? true,

      requiredSurfaces:
        Object.freeze([
          ...(input.requiredSurfaces
            ?? []),
        ]),
    };

  validatePolicy(
    policy,
  );

  return deepFreeze(
    policy,
  );
}


/**
 * Validate assessReversibility() input.
 */
function validateAssessmentInput(
  input:
    AssessReversibilityInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw reversibilityError(
      "INVALID_REVERSIBILITY_INPUT",
      "Reversibility input must be an ordinary object.",
    );
  }

  validateRequiredString(
    input.id,
    "reversibility.id",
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
    throw reversibilityError(
      "NONCURRENT_CONSEQUENCE_ASSESSED",
      "Current reversibility assessment requires a declared, assessed, or observed consequence.",
      "reversibility.consequence.status",
      [
        input.consequence.id,
      ],
    );
  }

  if (
    !Array.isArray(
      input.effects,
    )
    || input.effects.length === 0
  ) {
    throw reversibilityError(
      "EMPTY_REVERSIBILITY_INPUT",
      "Reversibility assessment requires one explicit result per consequence effect.",
      "reversibility.effects",
    );
  }

  const effectIds:
    string[] = [];

  for (
    const effect
    of input.effects
  ) {
    validateEffectInput(
      effect,
    );

    effectIds.push(
      effect.effectId,
    );
  }

  assertUniqueStrings(
    effectIds,
    "reversibility.effects",
  );

  validateStringCollection(
    input.evidenceIds
    ?? [],
    "reversibility.evidenceIds",
  );

  validateStringCollection(
    input.conditions
    ?? [],
    "reversibility.conditions",
  );

  validateStringCollection(
    input.unknowns
    ?? [],
    "reversibility.unknowns",
  );

  validateStringCollection(
    input.conflicts
    ?? [],
    "reversibility.conflicts",
  );

  validateTimestamp(
    input.assessedAt,
    "reversibility.assessedAt",
  );

  if (
    Date.parse(
      input.assessedAt,
    )
    < Date.parse(
      input.consequence.createdAt,
    )
  ) {
    throw reversibilityError(
      "REVERSIBILITY_BEFORE_CONSEQUENCE",
      "Reversibility assessment cannot precede consequence creation.",
      "reversibility.assessedAt",
    );
  }

  validateAttribution(
    input.attribution,
  );
}


/**
 * Validate one raw effect declaration.
 */
function validateEffectInput(
  value:
    unknown,
): asserts value is CreateEffectReversibilityInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw reversibilityError(
      "INVALID_REVERSIBILITY_EFFECT_INPUT",
      "Effect reversibility input must be an ordinary object.",
      "reversibility.effects",
    );
  }

  validateRequiredString(
    value.effectId,
    "reversibility.effects.effectId",
  );

  if (
    !isEffectReversibilityState(
      value.state,
    )
  ) {
    throw reversibilityError(
      "INVALID_EFFECT_REVERSIBILITY_STATE",
      "Effect has an unsupported reversibility state.",
      "reversibility.effects.state",
    );
  }

  if (
    value.mechanism !== undefined
    && !isReversibilityMechanism(
      value.mechanism,
    )
  ) {
    throw reversibilityError(
      "INVALID_REVERSIBILITY_MECHANISM",
      "Effect has an unsupported reversibility mechanism.",
      "reversibility.effects.mechanism",
    );
  }

  if (
    value.verification !== undefined
    && !isReversibilityVerificationState(
      value.verification,
    )
  ) {
    throw reversibilityError(
      "INVALID_REVERSIBILITY_VERIFICATION",
      "Effect has an unsupported verification state.",
      "reversibility.effects.verification",
    );
  }

  if (
    value.restorationTargetId
    !== undefined
  ) {
    validateRequiredString(
      value.restorationTargetId,
      "reversibility.effects.restorationTargetId",
    );
  }

  if (
    value.compensationTargetId
    !== undefined
  ) {
    validateRequiredString(
      value.compensationTargetId,
      "reversibility.effects.compensationTargetId",
    );
  }

  if (
    value
      .estimatedRecoveryMilliseconds
    !== undefined
  ) {
    validateDurationMilliseconds(
      value
        .estimatedRecoveryMilliseconds,
      "reversibility.effects.estimatedRecoveryMilliseconds",
    );
  }

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "reversibility.effects.evidenceIds",
  );

  validateStringCollection(
    value.conditions
    ?? [],
    "reversibility.effects.conditions",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "reversibility.effects.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "reversibility.effects.conflicts",
  );

  if (
    value.rationale !== undefined
  ) {
    validateRequiredString(
      value.rationale,
      "reversibility.effects.rationale",
    );
  }
}


/**
 * Validate one normalized effect assessment.
 */
function validateEffectAssessment(
  value:
    unknown,
): asserts value is EffectReversibilityAssessment {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw reversibilityError(
      "INVALID_REVERSIBILITY_EFFECT",
      "Effect reversibility assessment must be an ordinary object.",
      "reversibility.effects",
    );
  }

  validateRequiredString(
    value.effectId,
    "reversibility.effects.effectId",
  );

  if (
    !isConsequenceSurface(
      value.surface,
    )
  ) {
    throw reversibilityError(
      "INVALID_REVERSIBILITY_SURFACE",
      "Effect reversibility has an unsupported consequence surface.",
      "reversibility.effects.surface",
    );
  }

  validateConsequenceDuration(
    value.duration,
  );

  if (
    !isEffectReversibilityState(
      value.state,
    )
  ) {
    throw reversibilityError(
      "INVALID_EFFECT_REVERSIBILITY_STATE",
      "Effect has an unsupported reversibility state.",
      "reversibility.effects.state",
    );
  }

  if (
    !isReversibilityMechanism(
      value.mechanism,
    )
  ) {
    throw reversibilityError(
      "INVALID_REVERSIBILITY_MECHANISM",
      "Effect has an unsupported reversibility mechanism.",
      "reversibility.effects.mechanism",
    );
  }

  if (
    !isReversibilityVerificationState(
      value.verification,
    )
  ) {
    throw reversibilityError(
      "INVALID_REVERSIBILITY_VERIFICATION",
      "Effect has an unsupported verification state.",
      "reversibility.effects.verification",
    );
  }

  if (
    value.restorationTargetId
    !== undefined
  ) {
    validateRequiredString(
      value.restorationTargetId,
      "reversibility.effects.restorationTargetId",
    );
  }

  if (
    value.compensationTargetId
    !== undefined
  ) {
    validateRequiredString(
      value.compensationTargetId,
      "reversibility.effects.compensationTargetId",
    );
  }

  if (
    value
      .estimatedRecoveryMilliseconds
    !== undefined
  ) {
    validateDurationMilliseconds(
      value
        .estimatedRecoveryMilliseconds,
      "reversibility.effects.estimatedRecoveryMilliseconds",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "reversibility.effects.evidenceIds",
  );

  validateStringCollection(
    value.conditions,
    "reversibility.effects.conditions",
  );

  validateStringCollection(
    value.unknowns,
    "reversibility.effects.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "reversibility.effects.conflicts",
  );

  if (
    value.rationale !== undefined
  ) {
    validateRequiredString(
      value.rationale,
      "reversibility.effects.rationale",
    );
  }

  validateEffectSemantics(
    value as unknown as
      EffectReversibilityAssessment,
  );
}


/**
 * Enforce effect-level structural semantics.
 */
function validateEffectSemantics(
  effect:
    EffectReversibilityAssessment,
): void {
  if (
    effect.state === "unknown"
    && effect.unknowns.length === 0
  ) {
    throw reversibilityError(
      "UNKNOWN_REVERSIBILITY_WITHOUT_UNKNOWN",
      "Unknown reversibility must retain an explicit unknown.",
      "reversibility.effects.unknowns",
      [
        effect.effectId,
      ],
    );
  }

  if (
    effect.state
    === "conditionally-reversible"
    && effect.conditions.length === 0
  ) {
    throw reversibilityError(
      "CONDITIONAL_REVERSIBILITY_WITHOUT_CONDITION",
      "Conditional reversibility requires at least one explicit condition.",
      "reversibility.effects.conditions",
      [
        effect.effectId,
      ],
    );
  }

  if (
    effect.state === "compensable"
    && effect.mechanism
    !== "compensate"
    && effect.compensationTargetId
    === undefined
  ) {
    throw reversibilityError(
      "COMPENSABLE_EFFECT_WITHOUT_COMPENSATION",
      "Compensable reversibility requires a compensation mechanism or target.",
      "reversibility.effects",
      [
        effect.effectId,
      ],
    );
  }

  if (
    effect.state === "irreversible"
    && effect.mechanism !== "none"
    && effect.mechanism !== "unknown"
  ) {
    throw reversibilityError(
      "IRREVERSIBLE_EFFECT_WITH_RESTORATIVE_MECHANISM",
      "An irreversible effect cannot declare an operative restorative mechanism.",
      "reversibility.effects.mechanism",
      [
        effect.effectId,
      ],
    );
  }

  if (
    effect.state === "not-applicable"
    && (
      effect.mechanism !== "none"
      || effect.restorationTargetId
        !== undefined
      || effect.compensationTargetId
        !== undefined
      || effect
        .estimatedRecoveryMilliseconds
        !== undefined
    )
  ) {
    throw reversibilityError(
      "NOT_APPLICABLE_EFFECT_WITH_RECOVERY_STRUCTURE",
      "A not-applicable effect cannot carry recovery structure.",
      "reversibility.effects",
      [
        effect.effectId,
      ],
    );
  }

  if (
    (
      effect.verification === "tested"
      || effect.verification
      === "observed"
    )
    && effect.evidenceIds.length === 0
  ) {
    throw reversibilityError(
      "VERIFIED_REVERSIBILITY_WITHOUT_EVIDENCE",
      "Tested or observed reversibility requires attributable evidence.",
      "reversibility.effects.evidenceIds",
      [
        effect.effectId,
      ],
    );
  }
}


/**
 * Enforce policy requirements without inventing recovery semantics.
 */
function validateEffectAssessmentPolicy(
  assessment:
    EffectReversibilityAssessment,

  effect:
    ConsequenceEffect,

  policy:
    ReversibilityPolicy,
): void {
  if (
    policy.requiredSurfaces.includes(
      effect.surface,
    )
    && assessment.state
    === "not-applicable"
  ) {
    throw reversibilityError(
      "REQUIRED_SURFACE_NOT_ASSESSED",
      `Surface "${effect.surface}" requires explicit reversibility assessment.`,
      "reversibility.effects.state",
      [
        effect.id,
      ],
    );
  }

  if (
    policy.requireEvidenceForReversible
    && (
      assessment.state
      === "reversible"
      || assessment.state
      === "conditionally-reversible"
    )
    && assessment.evidenceIds.length
    === 0
  ) {
    throw reversibilityError(
      "REVERSIBLE_EFFECT_WITHOUT_EVIDENCE",
      "Policy requires supporting evidence for reversible effects.",
      "reversibility.effects.evidenceIds",
      [
        effect.id,
      ],
    );
  }

  if (
    policy.requireEvidenceForIrreversible
    && assessment.state
    === "irreversible"
    && assessment.evidenceIds.length
    === 0
  ) {
    throw reversibilityError(
      "IRREVERSIBLE_EFFECT_WITHOUT_EVIDENCE",
      "Policy requires supporting evidence for irreversible effects.",
      "reversibility.effects.evidenceIds",
      [
        effect.id,
      ],
    );
  }
}


/**
 * Validate normalized policy.
 */
function validatePolicy(
  value:
    ReversibilityPolicy,
): void {
  validateRequiredString(
    value.id,
    "reversibility.policy.id",
  );

  for (
    const [
      name,
      flag,
    ]
    of [
      [
        "compensationCountsAsReversible",
        value
          .compensationCountsAsReversible,
      ],
      [
        "requireEvidenceForReversible",
        value
          .requireEvidenceForReversible,
      ],
      [
        "requireEvidenceForIrreversible",
        value
          .requireEvidenceForIrreversible,
      ],
      [
        "unknownIsDominant",
        value.unknownIsDominant,
      ],
    ] as const
  ) {
    if (
      typeof flag !== "boolean"
    ) {
      throw reversibilityError(
        "INVALID_REVERSIBILITY_POLICY",
        `${name} must be boolean.`,
        `reversibility.policy.${name}`,
      );
    }
  }

  if (
    !Array.isArray(
      value.requiredSurfaces,
    )
  ) {
    throw reversibilityError(
      "INVALID_REVERSIBILITY_POLICY",
      "requiredSurfaces must be an array.",
      "reversibility.policy.requiredSurfaces",
    );
  }

  for (
    const surface
    of value.requiredSurfaces
  ) {
    if (
      !isConsequenceSurface(
        surface,
      )
    ) {
      throw reversibilityError(
        "INVALID_REVERSIBILITY_SURFACE",
        "Policy contains an unsupported consequence surface.",
        "reversibility.policy.requiredSurfaces",
      );
    }
  }

  assertUniqueStrings(
    value.requiredSurfaces,
    "reversibility.policy.requiredSurfaces",
  );
}


/**
 * Validate aggregate state partitions.
 */
function validateAssessmentPartitions(
  assessment:
    ReversibilityAssessment,
): void {
  const knownIds =
    new Set(
      assessment.effects.map(
        effect =>
          effect.effectId,
      ),
    );

  const partitions =
    [
      assessment.reversibleEffectIds,
      assessment.conditionalEffectIds,
      assessment.compensableEffectIds,
      assessment.irreversibleEffectIds,
      assessment.unknownEffectIds,
      assessment.notApplicableEffectIds,
    ];

  const flattened =
    partitions.flatMap(
      partition =>
        partition,
    );

  if (
    flattened.some(
      identifier =>
        !knownIds.has(
          identifier,
        ),
    )
  ) {
    throw reversibilityError(
      "REVERSIBILITY_PARTITION_UNKNOWN_EFFECT",
      "Reversibility partitions reference an unknown effect.",
      "reversibility",
    );
  }

  if (
    new Set(
      flattened,
    ).size !== flattened.length
  ) {
    throw reversibilityError(
      "OVERLAPPING_REVERSIBILITY_PARTITIONS",
      "An effect may appear in only one reversibility partition.",
      "reversibility",
    );
  }

  if (
    flattened.length
    !== assessment.effects.length
  ) {
    throw reversibilityError(
      "INCOMPLETE_REVERSIBILITY_PARTITIONS",
      "Every assessed effect must appear in exactly one reversibility partition.",
      "reversibility",
    );
  }
}


/**
 * Validate assessment attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is ReversibilityAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw reversibilityError(
      "INVALID_REVERSIBILITY_ATTRIBUTION",
      "Reversibility attribution must be an ordinary object.",
      "reversibility.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "reversibility.attribution.observerContextId",
  );

  if (
    value.operationId !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "reversibility.attribution.operationId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "reversibility.attribution.contextId",
    );
  }
}


/**
 * Freeze attribution.
 */
function freezeAttribution(
  value:
    ReversibilityAttribution,
): ReversibilityAttribution {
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
 * Effect IDs carrying one state.
 */
function effectIdsWithState(
  effects:
    readonly EffectReversibilityAssessment[],

  state:
    EffectReversibilityState,
): readonly string[] {
  return Object.freeze(
    effects
      .filter(
        effect =>
          effect.state === state,
      )
      .map(
        effect =>
          effect.effectId,
      ),
  );
}


/**
 * Validate consequence duration without importing additional runtime
 * behavior from the consequence module.
 */
function validateConsequenceDuration(
  value:
    unknown,
): asserts value is ConsequenceDuration {
  if (
    typeof value !== "string"
    || ![
      "instantaneous",
      "temporary",
      "persistent",
      "permanent",
      "unknown",
    ].includes(
      value,
    )
  ) {
    throw reversibilityError(
      "INVALID_REVERSIBILITY_DURATION",
      "Effect reversibility contains an unsupported consequence duration.",
      "reversibility.effects.duration",
    );
  }
}


/**
 * Reversibility error vocabulary.
 *
 * These failures represent malformed assessment input, policy, or
 * result structure.
 *
 * They do not mean:
 *
 *   - execution is denied;
 *   - consequence is unacceptable;
 *   - OpenRisk rejected an operation;
 *   - review is required;
 *   - recovery failed;
 *   - irreversible consequence is prohibited.
 */
export type ReversibilityAssessmentErrorCode =
  | "INVALID_REVERSIBILITY_INPUT"
  | "NONCURRENT_CONSEQUENCE_ASSESSED"
  | "EMPTY_REVERSIBILITY_INPUT"
  | "INVALID_REVERSIBILITY_EFFECT_INPUT"
  | "UNKNOWN_REVERSIBILITY_EFFECT"
  | "INVALID_EFFECT_REVERSIBILITY_STATE"
  | "INVALID_REVERSIBILITY_MECHANISM"
  | "INVALID_REVERSIBILITY_VERIFICATION"
  | "INVALID_REVERSIBILITY_DURATION"
  | "REVERSIBILITY_BEFORE_CONSEQUENCE"
  | "INVALID_REVERSIBILITY_POLICY"
  | "INVALID_REVERSIBILITY_SURFACE"
  | "REQUIRED_SURFACE_NOT_ASSESSED"
  | "REVERSIBLE_EFFECT_WITHOUT_EVIDENCE"
  | "IRREVERSIBLE_EFFECT_WITHOUT_EVIDENCE"
  | "UNKNOWN_REVERSIBILITY_WITHOUT_UNKNOWN"
  | "CONDITIONAL_REVERSIBILITY_WITHOUT_CONDITION"
  | "COMPENSABLE_EFFECT_WITHOUT_COMPENSATION"
  | "IRREVERSIBLE_EFFECT_WITH_RESTORATIVE_MECHANISM"
  | "NOT_APPLICABLE_EFFECT_WITH_RECOVERY_STRUCTURE"
  | "VERIFIED_REVERSIBILITY_WITHOUT_EVIDENCE"
  | "INVALID_REVERSIBILITY_ASSESSMENT"
  | "INVALID_REVERSIBILITY_ASSESSMENT_TYPE"
  | "INVALID_REVERSIBILITY_STATE"
  | "EMPTY_REVERSIBILITY_EFFECTS"
  | "INVALID_REVERSIBILITY_EFFECT"
  | "REVERSIBILITY_PARTITION_UNKNOWN_EFFECT"
  | "OVERLAPPING_REVERSIBILITY_PARTITIONS"
  | "INCOMPLETE_REVERSIBILITY_PARTITIONS"
  | "REVERSIBILITY_CLAIMS_AUTHORITY"
  | "REVERSIBILITY_CLAIMS_RECOVERY_EXECUTION"
  | "INVALID_RECOVERY_DURATION"
  | "INVALID_REVERSIBILITY_ATTRIBUTION"
  | "INVALID_REVERSIBILITY_TIMESTAMP"
  | "INVALID_REVERSIBILITY_VALUE"
  | "DUPLICATE_REVERSIBILITY_VALUE"
  | "REVERSIBILITY_RESULT_SET_MISMATCH";


export interface ReversibilityAssessmentErrorOptions {
  readonly code:
    ReversibilityAssessmentErrorCode;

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
 * Canonical reversibility structural failure.
 */
export class ReversibilityAssessmentError
  extends Error {

  readonly code:
    ReversibilityAssessmentErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      ReversibilityAssessmentErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "ReversibilityAssessmentError";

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
 * Construct a bounded reversibility error.
 */
function reversibilityError(
  code:
    ReversibilityAssessmentErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): ReversibilityAssessmentError {
  return new ReversibilityAssessmentError({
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
 * Validate recovery duration.
 */
function validateDurationMilliseconds(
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
    throw reversibilityError(
      "INVALID_RECOVERY_DURATION",
      `${path} must be a non-negative safe integer.`,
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
): asserts value is readonly string[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw reversibilityError(
      "INVALID_REVERSIBILITY_VALUE",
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
    throw reversibilityError(
      "INVALID_REVERSIBILITY_VALUE",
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
    throw reversibilityError(
      "INVALID_REVERSIBILITY_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


/**
 * Ensure identifier collections are unique.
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
    throw reversibilityError(
      "DUPLICATE_REVERSIBILITY_VALUE",
      `${path} contains duplicate values.`,
      path,
      duplicates,
    );
  }
}


/**
 * Ensure two collections contain exactly the same identifiers.
 */
function assertSameIdentifierSet(
  first:
    readonly string[],

  second:
    readonly string[],

  message:
    string,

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
    throw reversibilityError(
      "REVERSIBILITY_RESULT_SET_MISMATCH",
      message,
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
 * Return one immutable de-duplicated collection.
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
 * Freeze ordinary reversibility-owned values.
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
