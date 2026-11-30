/**
 * NIMMS / SAI
 * Canonical structural consequence.
 *
 * A Consequence describes the attributable structural effects associated
 * with an action, operation, decision, transition, candidate, or other
 * explicitly referenced subject.
 *
 * Consequence answers:
 *
 *   "What structural effects may occur, where may they occur, and under
 *    what declared conditions?"
 *
 * It records:
 *
 *   - the subject whose consequences are being described;
 *   - the affected structural surfaces;
 *   - explicit effects on those surfaces;
 *   - the canonical consequence level;
 *   - temporal and population scope;
 *   - evidence, conflicts, and unknowns;
 *   - assumptions and conditions;
 *   - attribution and lineage;
 *   - creation and optional expiration time.
 *
 * It does NOT:
 *
 *   - authorize execution;
 *   - deny execution;
 *   - replace OpenRisk;
 *   - calculate consequence classification policy;
 *   - prove that an effect will occur;
 *   - prove that an effect is safe;
 *   - determine reversibility;
 *   - create a review requirement;
 *   - infer probability from consequence level;
 *   - infer severity from the number of effects;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   consequence described != consequence permitted
 *   consequence level     != execution authority
 *   possible effect       != certain effect
 *   expected effect       != observed effect
 *   affected surface      != damaged surface
 *   high consequence      != high probability
 *   low consequence       != no consequence
 *   reversible            != harmless
 *   review required       != review approved
 *   OpenRisk decision     != SAI description
 */

import type {
  SaiConsequenceLevel,
  SaiEpistemicState,
  SaiRecordType,
} from "../vocabulary";

import {
  isSaiConsequenceLevel,
  isSaiEpistemicState,
  isSaiRecordType,
} from "../vocabulary";


/**
 * Consequence discriminator.
 *
 * Consequence is structural context rather than a canonical SaiRecord.
 */
export const CONSEQUENCE_TYPE =
  "consequence" as const;


/**
 * Consequence lifecycle.
 *
 * `declared`
 *     The consequence has been explicitly described.
 *
 * `assessed`
 *     The consequence has passed an attributable structural assessment.
 *
 * `observed`
 *     One or more described effects have been observed.
 *
 * `superseded`
 *     A later consequence description replaced this one.
 *
 * `expired`
 *     The consequence description is outside its declared validity
 *     interval.
 *
 * `historical`
 *     The consequence remains attributable but is no longer current.
 */
export const CONSEQUENCE_STATUSES =
  Object.freeze([
    "declared",
    "assessed",
    "observed",
    "superseded",
    "expired",
    "historical",
  ] as const);


export type ConsequenceStatus =
  typeof CONSEQUENCE_STATUSES[number];


/**
 * Structural surfaces on which effects may occur.
 *
 * Surfaces describe where an effect applies. They do not determine the
 * effect's level, probability, reversibility, or acceptability.
 */
export const CONSEQUENCE_SURFACES =
  Object.freeze([
    "data",
    "identity",
    "authority",
    "privacy",
    "security",
    "financial",
    "legal",
    "physical",
    "health",
    "social",
    "operational",
    "infrastructure",
    "environmental",
    "epistemic",
    "reputational",
    "temporal",
    "external",
    "unknown",
  ] as const);


export type ConsequenceSurface =
  typeof CONSEQUENCE_SURFACES[number];


/**
 * Effect direction.
 *
 * Direction is relative to the affected surface and declared objective.
 *
 * `beneficial`
 *     Effect advances a declared objective or improves the surface.
 *
 * `adverse`
 *     Effect works against a declared objective or degrades the surface.
 *
 * `mixed`
 *     Effect contains both beneficial and adverse structure.
 *
 * `neutral`
 *     Effect changes structure without a declared beneficial or adverse
 *     direction.
 *
 * `unknown`
 *     Direction cannot currently be determined.
 */
export const CONSEQUENCE_DIRECTIONS =
  Object.freeze([
    "beneficial",
    "adverse",
    "mixed",
    "neutral",
    "unknown",
  ] as const);


export type ConsequenceDirection =
  typeof CONSEQUENCE_DIRECTIONS[number];


/**
 * Effect realization state.
 *
 * `possible`
 *     Effect is structurally possible.
 *
 * `expected`
 *     Effect is expected under the declared assumptions and conditions.
 *
 * `occurring`
 *     Effect is currently represented as occurring.
 *
 * `observed`
 *     Effect has attributable observation support.
 *
 * `prevented`
 *     Effect was explicitly prevented.
 *
 * `unknown`
 *     Realization state cannot currently be determined.
 *
 * These states are not probabilities.
 */
export const CONSEQUENCE_REALIZATION_STATES =
  Object.freeze([
    "possible",
    "expected",
    "occurring",
    "observed",
    "prevented",
    "unknown",
  ] as const);


export type ConsequenceRealizationState =
  typeof CONSEQUENCE_REALIZATION_STATES[number];


/**
 * Effect duration.
 *
 * Duration describes the expected structural persistence of an effect.
 * It does not determine reversibility.
 */
export const CONSEQUENCE_DURATIONS =
  Object.freeze([
    "instantaneous",
    "temporary",
    "persistent",
    "permanent",
    "unknown",
  ] as const);


export type ConsequenceDuration =
  typeof CONSEQUENCE_DURATIONS[number];


/**
 * Consequence subject.
 *
 * The subject identifies what action, decision, candidate, transition,
 * or record the consequence describes.
 *
 * Subject identity does not establish that the subject was authorized,
 * executed, persisted, or true.
 */
export interface ConsequenceSubject {
  readonly id:
    string;

  readonly type?:
    SaiRecordType;

  readonly reference?:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;
}


/**
 * Population or target scope affected by a consequence.
 *
 * Counts remain optional because structural scope may be attributable
 * without exact quantification.
 */
export interface ConsequenceAffectedScope {
  /**
   * Explicit affected target identifiers.
   */
  readonly targetIds:
    readonly string[];

  /**
   * Named affected groups or classes.
   */
  readonly groups:
    readonly string[];

  /**
   * Declared minimum affected count.
   */
  readonly minimumCount?:
    number;

  /**
   * Declared maximum affected count.
   */
  readonly maximumCount?:
    number;

  /**
   * Whether effects may cross the immediate system or objective
   * boundary.
   */
  readonly crossesBoundary:
    boolean;
}


/**
 * Partial affected scope accepted by the factory.
 */
export interface CreateConsequenceAffectedScopeInput {
  readonly targetIds?:
    readonly string[];

  readonly groups?:
    readonly string[];

  readonly minimumCount?:
    number;

  readonly maximumCount?:
    number;

  readonly crossesBoundary?:
    boolean;
}


/**
 * One explicit structural effect.
 *
 * An effect may reference supporting evidence and retain uncertainty or
 * conflict without being discarded.
 */
export interface ConsequenceEffect {
  readonly id:
    string;

  readonly surface:
    ConsequenceSurface;

  readonly direction:
    ConsequenceDirection;

  readonly realization:
    ConsequenceRealizationState;

  readonly duration:
    ConsequenceDuration;

  readonly description:
    string;

  /**
   * Optional surface-specific affected target.
   */
  readonly targetId?:
    string;

  /**
   * Optional canonical consequence level for this individual effect.
   *
   * The overall consequence level may be equal to or greater than the
   * highest effect level. Aggregate classification policy belongs to
   * classification.ts.
   */
  readonly level?:
    SaiConsequenceLevel;

  readonly evidenceIds:
    readonly string[];

  readonly conflictIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly assumptions:
    readonly string[];

  readonly conditions:
    readonly string[];
}


/**
 * Partial effect input accepted by the factory.
 */
export interface CreateConsequenceEffectInput {
  readonly id:
    string;

  readonly surface:
    ConsequenceSurface;

  readonly direction:
    ConsequenceDirection;

  readonly realization:
    ConsequenceRealizationState;

  readonly duration:
    ConsequenceDuration;

  readonly description:
    string;

  readonly targetId?:
    string;

  readonly level?:
    SaiConsequenceLevel;

  readonly evidenceIds?:
    readonly string[];

  readonly conflictIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly assumptions?:
    readonly string[];

  readonly conditions?:
    readonly string[];
}


/**
 * Consequence attribution.
 *
 * Observer identity remains attribution rather than authority.
 */
export interface ConsequenceAttribution {
  readonly observerContextId:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;

  readonly classificationId?:
    string;

  readonly reversibilityAssessmentId?:
    string;

  readonly reviewRequirementId?:
    string;
}


/**
 * Consequence lineage.
 *
 * Parent and supersession relationships remain explicit and
 * non-destructive.
 */
export interface ConsequenceLineage {
  readonly recordId:
    string;

  readonly parentConsequenceIds:
    readonly string[];

  readonly sourceRecordIds:
    readonly string[];

  readonly supersedes:
    readonly string[];

  readonly supersededBy:
    readonly string[];
}


/**
 * Canonical immutable consequence.
 */
export interface Consequence {
  readonly id:
    string;

  readonly type:
    typeof CONSEQUENCE_TYPE;

  readonly status:
    ConsequenceStatus;

  readonly subject:
    ConsequenceSubject;

  /**
   * Canonical aggregate consequence level.
   *
   * This is a structural description, not permission.
   */
  readonly level:
    SaiConsequenceLevel;

  /**
   * Epistemic posture of the consequence description.
   *
   * The effects themselves may concern observed outcomes, but the
   * consequence structure retains its own attributable posture.
   */
  readonly epistemicStatus:
    SaiEpistemicState;

  /**
   * De-duplicated surfaces represented by effects.
   */
  readonly surfaces:
    readonly ConsequenceSurface[];

  readonly effects:
    readonly ConsequenceEffect[];

  readonly affectedScope:
    ConsequenceAffectedScope;

  readonly evidenceIds:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly assumptions:
    readonly string[];

  readonly conditions:
    readonly string[];

  readonly labels:
    readonly string[];

  readonly attribution:
    ConsequenceAttribution;

  readonly lineage:
    ConsequenceLineage;

  readonly createdAt:
    string;

  readonly effectiveAt?:
    string;

  readonly expiresAt?:
    string;
}


/**
 * Input accepted by createConsequence().
 */
export interface CreateConsequenceInput {
  readonly id:
    string;

  readonly status?:
    ConsequenceStatus;

  readonly subject:
    ConsequenceSubject;

  readonly level:
    SaiConsequenceLevel;

  readonly epistemicStatus:
    SaiEpistemicState;

  readonly effects:
    readonly CreateConsequenceEffectInput[];

  readonly affectedScope?:
    CreateConsequenceAffectedScopeInput;

  readonly evidenceIds?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly assumptions?:
    readonly string[];

  readonly conditions?:
    readonly string[];

  readonly labels?:
    readonly string[];

  readonly attribution:
    ConsequenceAttribution;

  readonly lineage:
    ConsequenceLineage;

  readonly createdAt:
    string;

  readonly effectiveAt?:
    string;

  readonly expiresAt?:
    string;
}


/**
 * Create one canonical immutable consequence.
 *
 * The factory validates structural consistency before copying and
 * freezing application-owned values.
 *
 * It does not classify the level, assess reversibility, create review
 * requirements, or make an OpenRisk decision.
 */
export function createConsequence(
  input:
    CreateConsequenceInput,
): Consequence {
  validateConsequenceInput(
    input,
  );

  const effects =
    Object.freeze(
      input.effects.map(
        effect =>
          Object.freeze({
            id:
              effect.id,

            surface:
              effect.surface,

            direction:
              effect.direction,

            realization:
              effect.realization,

            duration:
              effect.duration,

            description:
              effect.description,

            ...(effect.targetId
              !== undefined
              ? {
                  targetId:
                    effect.targetId,
                }
              : {}),

            ...(effect.level
              !== undefined
              ? {
                  level:
                    effect.level,
                }
              : {}),

            evidenceIds:
              frozenStrings(
                effect.evidenceIds
                ?? [],
              ),

            conflictIds:
              frozenStrings(
                effect.conflictIds
                ?? [],
              ),

            unknowns:
              frozenStrings(
                effect.unknowns
                ?? [],
              ),

            assumptions:
              frozenStrings(
                effect.assumptions
                ?? [],
              ),

            conditions:
              frozenStrings(
                effect.conditions
                ?? [],
              ),
          }),
      ),
    );

  const consequence:
    Consequence = {
      id:
        input.id,

      type:
        CONSEQUENCE_TYPE,

      status:
        input.status
        ?? "declared",

      subject:
        Object.freeze({
          id:
            input.subject.id,

          ...(input.subject.type
            !== undefined
            ? {
                type:
                  input.subject.type,
              }
            : {}),

          ...(input.subject.reference
            !== undefined
            ? {
                reference:
                  input.subject.reference,
              }
            : {}),

          ...(input.subject.operationId
            !== undefined
            ? {
                operationId:
                  input.subject.operationId,
              }
            : {}),

          ...(input.subject.contextId
            !== undefined
            ? {
                contextId:
                  input.subject.contextId,
              }
            : {}),
        }),

      level:
        input.level,

      epistemicStatus:
        input.epistemicStatus,

      surfaces:
        Object.freeze([
          ...new Set(
            effects.map(
              effect =>
                effect.surface,
            ),
          ),
        ]),

      effects,

      affectedScope:
        Object.freeze({
          targetIds:
            frozenStrings(
              input.affectedScope
                ?.targetIds
              ?? [],
            ),

          groups:
            frozenStrings(
              input.affectedScope
                ?.groups
              ?? [],
            ),

          ...(input.affectedScope
            ?.minimumCount
            !== undefined
            ? {
                minimumCount:
                  input.affectedScope
                    .minimumCount,
              }
            : {}),

          ...(input.affectedScope
            ?.maximumCount
            !== undefined
            ? {
                maximumCount:
                  input.affectedScope
                    .maximumCount,
              }
            : {}),

          crossesBoundary:
            input.affectedScope
              ?.crossesBoundary
            ?? false,
        }),

      evidenceIds:
        frozenStrings(
          input.evidenceIds
          ?? [],
        ),

      conflicts:
        frozenStrings(
          input.conflicts
          ?? [],
        ),

      unknowns:
        frozenStrings(
          input.unknowns
          ?? [],
        ),

      assumptions:
        frozenStrings(
          input.assumptions
          ?? [],
        ),

      conditions:
        frozenStrings(
          input.conditions
          ?? [],
        ),

      labels:
        frozenStrings(
          input.labels
          ?? [],
        ),

      attribution:
        freezeAttribution(
          input.attribution,
        ),

      lineage:
        Object.freeze({
          recordId:
            input.lineage.recordId,

          parentConsequenceIds:
            frozenStrings(
              input.lineage
                .parentConsequenceIds,
            ),

          sourceRecordIds:
            frozenStrings(
              input.lineage
                .sourceRecordIds,
            ),

          supersedes:
            frozenStrings(
              input.lineage.supersedes,
            ),

          supersededBy:
            frozenStrings(
              input.lineage
                .supersededBy,
            ),
        }),

      createdAt:
        input.createdAt,

      ...(input.effectiveAt
        !== undefined
        ? {
            effectiveAt:
              input.effectiveAt,
          }
        : {}),

      ...(input.expiresAt
        !== undefined
        ? {
            expiresAt:
              input.expiresAt,
          }
        : {}),
    };

  return deepFreeze(
    consequence,
  );
}


/**
 * Validate a consequence crossing serialization, repository,
 * composition, or test boundaries.
 */
export function assertConsequence(
  value:
    unknown,
): asserts value is Consequence {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw consequenceError(
      "INVALID_CONSEQUENCE",
      "Consequence must be an ordinary object.",
    );
  }

  if (
    value.type !== CONSEQUENCE_TYPE
  ) {
    throw consequenceError(
      "INVALID_CONSEQUENCE_TYPE",
      "Consequence has an invalid type discriminator.",
      "consequence.type",
    );
  }

  validateRequiredString(
    value.id,
    "consequence.id",
  );

  if (
    !isConsequenceStatus(
      value.status,
    )
  ) {
    throw consequenceError(
      "INVALID_CONSEQUENCE_STATUS",
      "Consequence has an unsupported lifecycle status.",
      "consequence.status",
    );
  }

  validateSubject(
    value.subject,
  );

  if (
    !isSaiConsequenceLevel(
      value.level,
    )
  ) {
    throw consequenceError(
      "INVALID_CONSEQUENCE_LEVEL",
      "Consequence has an unsupported canonical level.",
      "consequence.level",
    );
  }

  if (
    !isSaiEpistemicState(
      value.epistemicStatus,
    )
  ) {
    throw consequenceError(
      "INVALID_CONSEQUENCE_EPISTEMIC_STATUS",
      "Consequence has an unsupported epistemic status.",
      "consequence.epistemicStatus",
    );
  }

  validateSurfaceCollection(
    value.surfaces,
  );

  validateEffects(
    value.effects,
  );

  validateAffectedScope(
    value.affectedScope,
  );

  validateStringCollection(
    value.evidenceIds,
    "consequence.evidenceIds",
  );

  validateStringCollection(
    value.conflicts,
    "consequence.conflicts",
  );

  validateStringCollection(
    value.unknowns,
    "consequence.unknowns",
  );

  validateStringCollection(
    value.assumptions,
    "consequence.assumptions",
  );

  validateStringCollection(
    value.conditions,
    "consequence.conditions",
  );

  validateStringCollection(
    value.labels,
    "consequence.labels",
  );

  validateAttribution(
    value.attribution,
  );

  validateLineage(
    value.lineage,
  );

  validateTimestamp(
    value.createdAt,
    "consequence.createdAt",
  );

  if (
    value.effectiveAt !== undefined
  ) {
    validateTimestamp(
      value.effectiveAt,
      "consequence.effectiveAt",
    );
  }

  if (
    value.expiresAt !== undefined
  ) {
    validateTimestamp(
      value.expiresAt,
      "consequence.expiresAt",
    );
  }

  validateConsequenceSemantics(
    value as unknown as
      Consequence,
  );
}


/**
 * Non-throwing consequence guard.
 */
export function isConsequence(
  value:
    unknown,
): value is Consequence {
  try {
    assertConsequence(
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
export function isConsequenceStatus(
  value:
    unknown,
): value is ConsequenceStatus {
  return includesString(
    CONSEQUENCE_STATUSES,
    value,
  );
}


export function isConsequenceSurface(
  value:
    unknown,
): value is ConsequenceSurface {
  return includesString(
    CONSEQUENCE_SURFACES,
    value,
  );
}


export function isConsequenceDirection(
  value:
    unknown,
): value is ConsequenceDirection {
  return includesString(
    CONSEQUENCE_DIRECTIONS,
    value,
  );
}


export function isConsequenceRealizationState(
  value:
    unknown,
): value is ConsequenceRealizationState {
  return includesString(
    CONSEQUENCE_REALIZATION_STATES,
    value,
  );
}


export function isConsequenceDuration(
  value:
    unknown,
): value is ConsequenceDuration {
  return includesString(
    CONSEQUENCE_DURATIONS,
    value,
  );
}


/**
 * Return whether the consequence explicitly affects a surface.
 */
export function affectsConsequenceSurface(
  consequence:
    Consequence,

  surface:
    ConsequenceSurface,
): boolean {
  assertConsequence(
    consequence,
  );

  if (
    !isConsequenceSurface(
      surface,
    )
  ) {
    return false;
  }

  return consequence.surfaces
    .includes(
      surface,
    );
}


/**
 * Return effects associated with one surface.
 */
export function getConsequenceEffects(
  consequence:
    Consequence,

  surface:
    ConsequenceSurface,
): readonly ConsequenceEffect[] {
  assertConsequence(
    consequence,
  );

  if (
    !isConsequenceSurface(
      surface,
    )
  ) {
    return Object.freeze([]);
  }

  return Object.freeze(
    consequence.effects.filter(
      effect =>
        effect.surface === surface,
    ),
  );
}


/**
 * Return whether unresolved consequence structure remains.
 *
 * Unresolved consequence does not imply execution failure.
 */
export function hasUnresolvedConsequence(
  consequence:
    Consequence,
): boolean {
  assertConsequence(
    consequence,
  );

  return (
    consequence.unknowns.length > 0
    || consequence.conflicts.length > 0
    || consequence.effects.some(
      effect =>
        effect.realization === "unknown"
        || effect.unknowns.length > 0
        || effect.conflictIds.length > 0,
    )
  );
}


/**
 * Validate factory input through the canonical assertion boundary.
 */
function validateConsequenceInput(
  input:
    CreateConsequenceInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw consequenceError(
      "INVALID_CONSEQUENCE_INPUT",
      "Consequence input must be an ordinary object.",
    );
  }

  const effects:
    ConsequenceEffect[] =
    input.effects.map(
      effect => ({
        id:
          effect.id,

        surface:
          effect.surface,

        direction:
          effect.direction,

        realization:
          effect.realization,

        duration:
          effect.duration,

        description:
          effect.description,

        ...(effect.targetId
          !== undefined
          ? {
              targetId:
                effect.targetId,
            }
          : {}),

        ...(effect.level
          !== undefined
          ? {
              level:
                effect.level,
            }
          : {}),

        evidenceIds:
          effect.evidenceIds
          ?? [],

        conflictIds:
          effect.conflictIds
          ?? [],

        unknowns:
          effect.unknowns
          ?? [],

        assumptions:
          effect.assumptions
          ?? [],

        conditions:
          effect.conditions
          ?? [],
      }),
    );

  const normalized:
    Consequence = {
      id:
        input.id,

      type:
        CONSEQUENCE_TYPE,

      status:
        input.status
        ?? "declared",

      subject:
        input.subject,

      level:
        input.level,

      epistemicStatus:
        input.epistemicStatus,

      surfaces:
        [
          ...new Set(
            effects.map(
              effect =>
                effect.surface,
            ),
          ),
        ],

      effects,

      affectedScope: {
        targetIds:
          input.affectedScope
            ?.targetIds
          ?? [],

        groups:
          input.affectedScope
            ?.groups
          ?? [],

        ...(input.affectedScope
          ?.minimumCount
          !== undefined
          ? {
              minimumCount:
                input.affectedScope
                  .minimumCount,
            }
          : {}),

        ...(input.affectedScope
          ?.maximumCount
          !== undefined
          ? {
              maximumCount:
                input.affectedScope
                  .maximumCount,
            }
          : {}),

        crossesBoundary:
          input.affectedScope
            ?.crossesBoundary
          ?? false,
      },

      evidenceIds:
        input.evidenceIds
        ?? [],

      conflicts:
        input.conflicts
        ?? [],

      unknowns:
        input.unknowns
        ?? [],

      assumptions:
        input.assumptions
        ?? [],

      conditions:
        input.conditions
        ?? [],

      labels:
        input.labels
        ?? [],

      attribution:
        input.attribution,

      lineage:
        input.lineage,

      createdAt:
        input.createdAt,

      ...(input.effectiveAt
        !== undefined
        ? {
            effectiveAt:
              input.effectiveAt,
          }
        : {}),

      ...(input.expiresAt
        !== undefined
        ? {
            expiresAt:
              input.expiresAt,
          }
        : {}),
    };

  assertConsequence(
    normalized,
  );
}


/**
 * Validate consequence subject.
 */
function validateSubject(
  value:
    unknown,
): asserts value is ConsequenceSubject {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw consequenceError(
      "INVALID_CONSEQUENCE_SUBJECT",
      "Consequence subject must be an ordinary object.",
      "consequence.subject",
    );
  }

  validateRequiredString(
    value.id,
    "consequence.subject.id",
  );

  if (
    value.type !== undefined
    && !isSaiRecordType(
      value.type,
    )
  ) {
    throw consequenceError(
      "INVALID_CONSEQUENCE_SUBJECT_TYPE",
      "Consequence subject has an unsupported record type.",
      "consequence.subject.type",
    );
  }

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "consequence.subject.reference",
    );
  }

  if (
    value.operationId !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "consequence.subject.operationId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "consequence.subject.contextId",
    );
  }
}


/**
 * Validate surface collection.
 */
function validateSurfaceCollection(
  value:
    unknown,
): asserts value is readonly ConsequenceSurface[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw consequenceError(
      "EMPTY_CONSEQUENCE_SURFACES",
      "Consequence requires at least one affected surface.",
      "consequence.surfaces",
    );
  }

  for (
    const surface
    of value
  ) {
    if (
      !isConsequenceSurface(
        surface,
      )
    ) {
      throw consequenceError(
        "INVALID_CONSEQUENCE_SURFACE",
        "Consequence contains an unsupported surface.",
        "consequence.surfaces",
      );
    }
  }

  assertUniqueStrings(
    value as readonly string[],
    "consequence.surfaces",
  );
}


/**
 * Validate effects.
 */
function validateEffects(
  value:
    unknown,
): asserts value is readonly ConsequenceEffect[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw consequenceError(
      "EMPTY_CONSEQUENCE_EFFECTS",
      "Consequence requires at least one explicit effect.",
      "consequence.effects",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const effect
    of value
  ) {
    if (
      !isOrdinaryRecord(
        effect,
      )
    ) {
      throw consequenceError(
        "INVALID_CONSEQUENCE_EFFECT",
        "Consequence effect must be an ordinary object.",
        "consequence.effects",
      );
    }

    validateRequiredString(
      effect.id,
      "consequence.effects.id",
    );

    if (
      !isConsequenceSurface(
        effect.surface,
      )
    ) {
      throw consequenceError(
        "INVALID_CONSEQUENCE_SURFACE",
        "Consequence effect has an unsupported surface.",
        "consequence.effects.surface",
      );
    }

    if (
      !isConsequenceDirection(
        effect.direction,
      )
    ) {
      throw consequenceError(
        "INVALID_CONSEQUENCE_DIRECTION",
        "Consequence effect has an unsupported direction.",
        "consequence.effects.direction",
      );
    }

    if (
      !isConsequenceRealizationState(
        effect.realization,
      )
    ) {
      throw consequenceError(
        "INVALID_CONSEQUENCE_REALIZATION",
        "Consequence effect has an unsupported realization state.",
        "consequence.effects.realization",
      );
    }

    if (
      !isConsequenceDuration(
        effect.duration,
      )
    ) {
      throw consequenceError(
        "INVALID_CONSEQUENCE_DURATION",
        "Consequence effect has an unsupported duration.",
        "consequence.effects.duration",
      );
    }

    validateRequiredString(
      effect.description,
      "consequence.effects.description",
    );

    if (
      effect.targetId !== undefined
    ) {
      validateRequiredString(
        effect.targetId,
        "consequence.effects.targetId",
      );
    }

    if (
      effect.level !== undefined
      && !isSaiConsequenceLevel(
        effect.level,
      )
    ) {
      throw consequenceError(
        "INVALID_CONSEQUENCE_LEVEL",
        "Consequence effect has an unsupported level.",
        "consequence.effects.level",
      );
    }

    validateStringCollection(
      effect.evidenceIds,
      "consequence.effects.evidenceIds",
    );

    validateStringCollection(
      effect.conflictIds,
      "consequence.effects.conflictIds",
    );

    validateStringCollection(
      effect.unknowns,
      "consequence.effects.unknowns",
    );

    validateStringCollection(
      effect.assumptions,
      "consequence.effects.assumptions",
    );

    validateStringCollection(
      effect.conditions,
      "consequence.effects.conditions",
    );

    validateEffectSemantics(
      effect as unknown as
        ConsequenceEffect,
    );

    identifiers.push(
      effect.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "consequence.effects",
  );
}


/**
 * Validate effect-specific semantics.
 */
function validateEffectSemantics(
  effect:
    ConsequenceEffect,
): void {
  if (
    effect.realization === "unknown"
    && effect.unknowns.length === 0
  ) {
    throw consequenceError(
      "UNKNOWN_EFFECT_WITHOUT_UNKNOWN",
      "An effect with unknown realization must retain an explicit unknown.",
      "consequence.effects.unknowns",
      [
        effect.id,
      ],
    );
  }

  if (
    effect.direction === "unknown"
    && effect.unknowns.length === 0
  ) {
    throw consequenceError(
      "UNKNOWN_DIRECTION_WITHOUT_UNKNOWN",
      "An effect with unknown direction must retain an explicit unknown.",
      "consequence.effects.unknowns",
      [
        effect.id,
      ],
    );
  }

  if (
    effect.realization === "prevented"
    && effect.evidenceIds.length === 0
  ) {
    throw consequenceError(
      "PREVENTED_EFFECT_WITHOUT_EVIDENCE",
      "A prevented effect must retain attributable evidence.",
      "consequence.effects.evidenceIds",
      [
        effect.id,
      ],
    );
  }

  assertNoOverlap(
    effect.evidenceIds,
    effect.conflictIds,
    "An effect reference cannot be both supporting evidence and conflict.",
    "consequence.effects",
  );
}


/**
 * Validate affected scope.
 */
function validateAffectedScope(
  value:
    unknown,
): asserts value is ConsequenceAffectedScope {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw consequenceError(
      "INVALID_CONSEQUENCE_SCOPE",
      "Consequence affected scope must be an ordinary object.",
      "consequence.affectedScope",
    );
  }

  validateStringCollection(
    value.targetIds,
    "consequence.affectedScope.targetIds",
  );

  validateStringCollection(
    value.groups,
    "consequence.affectedScope.groups",
  );

  if (
    value.minimumCount !== undefined
  ) {
    validateCount(
      value.minimumCount,
      "consequence.affectedScope.minimumCount",
    );
  }

  if (
    value.maximumCount !== undefined
  ) {
    validateCount(
      value.maximumCount,
      "consequence.affectedScope.maximumCount",
    );
  }

  if (
    value.minimumCount !== undefined
    && value.maximumCount !== undefined
    && value.minimumCount
    > value.maximumCount
  ) {
    throw consequenceError(
      "INVALID_CONSEQUENCE_COUNT_RANGE",
      "Minimum affected count cannot exceed maximum affected count.",
      "consequence.affectedScope",
    );
  }

  if (
    typeof value.crossesBoundary
    !== "boolean"
  ) {
    throw consequenceError(
      "INVALID_CONSEQUENCE_SCOPE",
      "Consequence boundary-crossing declaration must be boolean.",
      "consequence.affectedScope.crossesBoundary",
    );
  }
}


/**
 * Validate attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is ConsequenceAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw consequenceError(
      "INVALID_CONSEQUENCE_ATTRIBUTION",
      "Consequence attribution must be an ordinary object.",
      "consequence.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "consequence.attribution.observerContextId",
  );

  for (
    const [
      name,
      identifier,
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
        "classificationId",
        value.classificationId,
      ],
      [
        "reversibilityAssessmentId",
        value.reversibilityAssessmentId,
      ],
      [
        "reviewRequirementId",
        value.reviewRequirementId,
      ],
    ] as const
  ) {
    if (
      identifier !== undefined
    ) {
      validateRequiredString(
        identifier,
        `consequence.attribution.${name}`,
      );
    }
  }
}


/**
 * Validate lineage.
 */
function validateLineage(
  value:
    unknown,
): asserts value is ConsequenceLineage {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw consequenceError(
      "INVALID_CONSEQUENCE_LINEAGE",
      "Consequence lineage must be an ordinary object.",
      "consequence.lineage",
    );
  }

  validateRequiredString(
    value.recordId,
    "consequence.lineage.recordId",
  );

  validateStringCollection(
    value.parentConsequenceIds,
    "consequence.lineage.parentConsequenceIds",
  );

  validateStringCollection(
    value.sourceRecordIds,
    "consequence.lineage.sourceRecordIds",
  );

  validateStringCollection(
    value.supersedes,
    "consequence.lineage.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "consequence.lineage.supersededBy",
  );

  assertNoOverlap(
    value.supersedes as
      readonly string[],
    value.supersededBy as
      readonly string[],
    "A consequence cannot both supersede and be superseded by the same consequence.",
    "consequence.lineage",
  );
}


/**
 * Validate cross-field consequence semantics.
 */
function validateConsequenceSemantics(
  consequence:
    Consequence,
): void {
  const effectSurfaces =
    new Set(
      consequence.effects.map(
        effect =>
          effect.surface,
      ),
    );

  if (
    consequence.surfaces.length
    !== effectSurfaces.size
    || consequence.surfaces.some(
      surface =>
        !effectSurfaces.has(
          surface,
        ),
    )
  ) {
    throw consequenceError(
      "CONSEQUENCE_SURFACE_MISMATCH",
      "Consequence surfaces must exactly match its effect surfaces.",
      "consequence.surfaces",
    );
  }

  if (
    consequence.lineage
      .parentConsequenceIds
      .includes(
        consequence.id,
      )
    || consequence.lineage
      .supersedes
      .includes(
        consequence.id,
      )
    || consequence.lineage
      .supersededBy
      .includes(
        consequence.id,
      )
  ) {
    throw consequenceError(
      "SELF_REFERENTIAL_CONSEQUENCE",
      "A consequence cannot be its own parent or supersession target.",
      "consequence.lineage",
      [
        consequence.id,
      ],
    );
  }

  if (
    consequence.status
    === "superseded"
    && consequence.lineage
      .supersededBy.length === 0
  ) {
    throw consequenceError(
      "SUPERSEDED_CONSEQUENCE_WITHOUT_SUCCESSOR",
      "A superseded consequence must identify its successor.",
      "consequence.lineage.supersededBy",
    );
  }

  if (
    consequence.status
    !== "superseded"
    && consequence.lineage
      .supersededBy.length > 0
  ) {
    throw consequenceError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only a superseded consequence may identify a successor.",
      "consequence.status",
    );
  }

  if (
    consequence.status === "expired"
    && consequence.expiresAt
    === undefined
  ) {
    throw consequenceError(
      "EXPIRED_CONSEQUENCE_WITHOUT_EXPIRATION",
      "An expired consequence requires an expiration timestamp.",
      "consequence.expiresAt",
    );
  }

  if (
    consequence.effectiveAt
    !== undefined
    && Date.parse(
      consequence.effectiveAt,
    )
    < Date.parse(
      consequence.createdAt,
    )
  ) {
    throw consequenceError(
      "CONSEQUENCE_EFFECTIVE_BEFORE_CREATION",
      "Consequence effective time cannot precede creation.",
      "consequence.effectiveAt",
    );
  }

  if (
    consequence.expiresAt
    !== undefined
    && Date.parse(
      consequence.expiresAt,
    )
    <= Date.parse(
      consequence.effectiveAt
      ?? consequence.createdAt,
    )
  ) {
    throw consequenceError(
      "INVALID_CONSEQUENCE_EXPIRATION",
      "Consequence expiration must follow its effective boundary.",
      "consequence.expiresAt",
    );
  }

  if (
    consequence.status === "observed"
    && !consequence.effects.some(
      effect =>
        effect.realization
        === "observed",
    )
  ) {
    throw consequenceError(
      "OBSERVED_CONSEQUENCE_WITHOUT_OBSERVED_EFFECT",
      "An observed consequence must contain at least one observed effect.",
      "consequence.effects",
    );
  }
}


/**
 * Freeze attribution.
 */
function freezeAttribution(
  value:
    ConsequenceAttribution,
): ConsequenceAttribution {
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

    ...(value.classificationId
      !== undefined
      ? {
          classificationId:
            value.classificationId,
        }
      : {}),

    ...(value.reversibilityAssessmentId
      !== undefined
      ? {
          reversibilityAssessmentId:
            value.reversibilityAssessmentId,
        }
      : {}),

    ...(value.reviewRequirementId
      !== undefined
      ? {
          reviewRequirementId:
            value.reviewRequirementId,
        }
      : {}),
  });
}


/**
 * Consequence error vocabulary.
 *
 * These failures represent malformed consequence structure.
 *
 * They do not mean:
 *
 *   - execution is denied;
 *   - the consequence is unacceptable;
 *   - OpenRisk classified the operation;
 *   - review was rejected;
 *   - an adverse effect is certain;
 *   - reversibility is impossible.
 */
export type ConsequenceErrorCode =
  | "INVALID_CONSEQUENCE_INPUT"
  | "INVALID_CONSEQUENCE"
  | "INVALID_CONSEQUENCE_TYPE"
  | "INVALID_CONSEQUENCE_STATUS"
  | "INVALID_CONSEQUENCE_SUBJECT"
  | "INVALID_CONSEQUENCE_SUBJECT_TYPE"
  | "INVALID_CONSEQUENCE_LEVEL"
  | "INVALID_CONSEQUENCE_EPISTEMIC_STATUS"
  | "EMPTY_CONSEQUENCE_SURFACES"
  | "INVALID_CONSEQUENCE_SURFACE"
  | "EMPTY_CONSEQUENCE_EFFECTS"
  | "INVALID_CONSEQUENCE_EFFECT"
  | "INVALID_CONSEQUENCE_DIRECTION"
  | "INVALID_CONSEQUENCE_REALIZATION"
  | "INVALID_CONSEQUENCE_DURATION"
  | "UNKNOWN_EFFECT_WITHOUT_UNKNOWN"
  | "UNKNOWN_DIRECTION_WITHOUT_UNKNOWN"
  | "PREVENTED_EFFECT_WITHOUT_EVIDENCE"
  | "INVALID_CONSEQUENCE_SCOPE"
  | "INVALID_CONSEQUENCE_COUNT"
  | "INVALID_CONSEQUENCE_COUNT_RANGE"
  | "INVALID_CONSEQUENCE_ATTRIBUTION"
  | "INVALID_CONSEQUENCE_LINEAGE"
  | "CONSEQUENCE_SURFACE_MISMATCH"
  | "SELF_REFERENTIAL_CONSEQUENCE"
  | "SUPERSEDED_CONSEQUENCE_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "EXPIRED_CONSEQUENCE_WITHOUT_EXPIRATION"
  | "CONSEQUENCE_EFFECTIVE_BEFORE_CREATION"
  | "INVALID_CONSEQUENCE_EXPIRATION"
  | "OBSERVED_CONSEQUENCE_WITHOUT_OBSERVED_EFFECT"
  | "INVALID_CONSEQUENCE_TIMESTAMP"
  | "INVALID_CONSEQUENCE_VALUE"
  | "DUPLICATE_CONSEQUENCE_VALUE"
  | "OVERLAPPING_CONSEQUENCE_VALUES";


export interface ConsequenceErrorOptions {
  readonly code:
    ConsequenceErrorCode;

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
 * Canonical consequence structural failure.
 */
export class ConsequenceError
  extends Error {

  readonly code:
    ConsequenceErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      ConsequenceErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "ConsequenceError";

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
 * Construct a bounded consequence error.
 */
function consequenceError(
  code:
    ConsequenceErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): ConsequenceError {
  return new ConsequenceError({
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
 * Validate an affected count.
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
    throw consequenceError(
      "INVALID_CONSEQUENCE_COUNT",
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
    throw consequenceError(
      "INVALID_CONSEQUENCE_VALUE",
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
    throw consequenceError(
      "INVALID_CONSEQUENCE_VALUE",
      `${path} cannot be empty.`,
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
): asserts value is string {
  if (
    typeof value !== "string"
    || Number.isNaN(
      Date.parse(
        value,
      ),
    )
  ) {
    throw consequenceError(
      "INVALID_CONSEQUENCE_TIMESTAMP",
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
    throw consequenceError(
      "DUPLICATE_CONSEQUENCE_VALUE",
      `${path} contains duplicate values.`,
      path,
      duplicates,
    );
  }
}


/**
 * Ensure two structural collections do not overlap.
 */
function assertNoOverlap(
  first:
    readonly string[],

  second:
    readonly string[],

  message:
    string,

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
    throw consequenceError(
      "OVERLAPPING_CONSEQUENCE_VALUES",
      message,
      path,
      overlap,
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
 * Copy and freeze a validated string collection.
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
 * Freeze ordinary consequence-owned values.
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
