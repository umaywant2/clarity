/**
 * NIMMS / SAI
 * Counterstate.
 *
 * Counterstate preserves an explicit structural alternative to a
 * referenced state, candidate, decision, relation, or other structural
 * record.
 *
 * A counterstate exists so SAI can retain:
 *
 *   - contradictory observations;
 *   - plausible alternative states;
 *   - unresolved interpretations;
 *   - boundary-condition alternatives;
 *   - challenge states;
 *   - falsifying or disconfirming structures;
 *   - deliberately preserved competing futures;
 *
 * without prematurely forcing one interpretation to win.
 *
 * A counterstate records:
 *
 *   - the structure it counters;
 *   - what kind of counter-position is being asserted;
 *   - its epistemic posture;
 *   - attributable supporting and opposing references;
 *   - unresolved conflicts and unknowns;
 *   - optional branch attribution;
 *   - observer/context attribution;
 *   - lifecycle and resolution state;
 *   - when it was created and, when applicable, resolved.
 *
 * It does NOT determine:
 *
 *   - whether the target is false;
 *   - whether the counterstate is true;
 *   - whether contradiction has been proven;
 *   - whether one alternative should win;
 *   - whether a counterstate should be stabilized;
 *   - whether a counterstate has authority;
 *   - whether opposing evidence invalidates the target;
 *   - whether unresolved alternatives should be collapsed.
 *
 * Core invariants:
 *
 *   counterstate        != negation
 *   alternative         != contradiction
 *   contradiction       != falsification
 *   challenge           != rejection
 *   competing evidence  != deciding evidence
 *   preserved           != selected
 *   resolved            != deleted
 *   rejected            != erased
 *   observer            != authority
 */

import type {
  SaiEpistemicState,
  SaiRecordType,
} from "../vocabulary";

import {
  isSaiEpistemicState,
  isSaiRecordType,
} from "../vocabulary";


/**
 * Counterstate discriminator.
 *
 * Counterstate is observer/reasoning context rather than a canonical
 * SaiRecord.
 */
export const COUNTERSTATE_TYPE =
  "counterstate" as const;


/**
 * Counterstate lifecycle.
 *
 * `active`
 *     Counterstate remains an active alternative.
 *
 * `preserved`
 *     Counterstate remains attributable but is not currently active.
 *
 * `resolved`
 *     An explicit later operation resolved the structural tension.
 *
 * `superseded`
 *     Another counterstate replaced this counterstate's active role.
 *
 * `rejected`
 *     The counterstate was explicitly rejected while remaining in
 *     structural history.
 *
 * `historical`
 *     Counterstate remains attributable but is no longer part of the
 *     current working view.
 */
export const COUNTERSTATE_STATUSES =
  Object.freeze([
    "active",
    "preserved",
    "resolved",
    "superseded",
    "rejected",
    "historical",
  ] as const);


export type CounterstateStatus =
  typeof COUNTERSTATE_STATUSES[number];


/**
 * Structural relationship between the counterstate and its target.
 *
 * `alternative`
 *     A different lawful structural possibility.
 *
 * `contradiction`
 *     The counterstate contains an explicit structural incompatibility.
 *
 * `challenge`
 *     The target's assumptions, evidence, interpretation, or boundary
 *     is explicitly challenged.
 *
 * `boundary`
 *     The counterstate arises from a different boundary condition.
 *
 * `counterexample`
 *     An attributable structure challenges a generalization.
 *
 * `falsifier`
 *     The counterstate is explicitly intended as a falsification test.
 *     This role does not itself establish falsification.
 *
 * `null`
 *     A structurally neutral or no-effect alternative is preserved.
 */
export const COUNTERSTATE_KINDS =
  Object.freeze([
    "alternative",
    "contradiction",
    "challenge",
    "boundary",
    "counterexample",
    "falsifier",
    "null",
  ] as const);


export type CounterstateKind =
  typeof COUNTERSTATE_KINDS[number];


/**
 * Counterstates are not direct observations.
 *
 * Their supporting records may be observations, but the counterstate
 * itself is a declared, inferred, generated, or unknown structural
 * alternative.
 */
export const COUNTERSTATE_EPISTEMIC_STATES =
  Object.freeze([
    "declared",
    "inferred",
    "generated",
    "unknown",
  ] as const);


export type CounterstateEpistemicStatus =
  Extract<
    SaiEpistemicState,
    | "declared"
    | "inferred"
    | "generated"
    | "unknown"
  >;


/**
 * Structural target being countered.
 *
 * The target's existence and availability remain repository/service
 * concerns.
 */
export interface CounterstateTarget {
  readonly id:
    string;

  readonly type?:
    SaiRecordType;

  /**
   * Optional branch occupied by the target.
   */
  readonly branchId?:
    string;

  /**
   * Optional structural reference when the target is outside canonical
   * record storage.
   */
  readonly reference?:
    string;
}


/**
 * Attributable evidence associated with the counterstate.
 *
 * `supporting`
 *     Evidence supporting preservation of the counterstate.
 *
 * `opposing`
 *     Evidence weighing against the counterstate.
 *
 * `excluded`
 *     Evidence explicitly outside this counterstate boundary.
 *
 * These classifications do not themselves decide between target and
 * counterstate.
 */
export interface CounterstateEvidence {
  readonly supporting:
    readonly string[];

  readonly opposing:
    readonly string[];

  readonly excluded:
    readonly string[];
}


/**
 * Partial evidence accepted by the factory.
 */
export interface CreateCounterstateEvidenceInput {
  readonly supporting?:
    readonly string[];

  readonly opposing?:
    readonly string[];

  readonly excluded?:
    readonly string[];
}


/**
 * Resolution retained after a counterstate is explicitly resolved.
 *
 * Resolution outcome does not erase the counterstate.
 */
export const COUNTERSTATE_RESOLUTION_OUTCOMES =
  Object.freeze([
    "target-retained",
    "counterstate-retained",
    "reconciled",
    "branched",
    "inconclusive",
  ] as const);


export type CounterstateResolutionOutcome =
  typeof COUNTERSTATE_RESOLUTION_OUTCOMES[number];


export interface CounterstateResolution {
  readonly resolutionId:
    string;

  readonly outcome:
    CounterstateResolutionOutcome;

  readonly resultingRecordIds:
    readonly string[];

  readonly resolvedAt:
    string;
}


/**
 * Observer/context attribution.
 *
 * This identifies the observer context that introduced the
 * counterstate. It does not carry authority.
 */
export interface CounterstateAttribution {
  readonly observerContextId:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;
}


/**
 * Canonical immutable counterstate.
 */
export interface Counterstate {
  readonly id:
    string;

  readonly type:
    typeof COUNTERSTATE_TYPE;

  readonly status:
    CounterstateStatus;

  readonly kind:
    CounterstateKind;

  readonly epistemicStatus:
    CounterstateEpistemicStatus;

  readonly target:
    CounterstateTarget;

  /**
   * Optional concise structural proposition represented by the
   * counterstate.
   *
   * This remains descriptive text, not proof.
   */
  readonly statement?:
    string;

  readonly evidence:
    CounterstateEvidence;

  readonly conflictIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  /**
   * Branch occupied by the counterstate when branching has already
   * occurred.
   */
  readonly branchId?:
    string;

  readonly attribution:
    CounterstateAttribution;

  readonly resolution?:
    CounterstateResolution;

  /**
   * Later counterstate replacing this one.
   */
  readonly supersededById?:
    string;

  readonly labels:
    readonly string[];

  readonly createdAt:
    string;
}


/**
 * Input accepted by createCounterstate().
 */
export interface CreateCounterstateInput {
  readonly id:
    string;

  readonly status?:
    CounterstateStatus;

  readonly kind:
    CounterstateKind;

  readonly epistemicStatus:
    CounterstateEpistemicStatus;

  readonly target:
    CounterstateTarget;

  readonly statement?:
    string;

  readonly evidence?:
    CreateCounterstateEvidenceInput;

  readonly conflictIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly branchId?:
    string;

  readonly attribution:
    CounterstateAttribution;

  readonly resolution?:
    CounterstateResolution;

  readonly supersededById?:
    string;

  readonly labels?:
    readonly string[];

  readonly createdAt:
    string;
}


/**
 * Create one canonical immutable counterstate.
 *
 * The factory validates before copying and freezing. It does not
 * silently decide whether target or counterstate is preferable.
 */
export function createCounterstate(
  input:
    CreateCounterstateInput,
): Counterstate {
  validateCounterstateInput(
    input,
  );

  const counterstate:
    Counterstate = {
      id:
        input.id,

      type:
        COUNTERSTATE_TYPE,

      status:
        input.status
        ?? "active",

      kind:
        input.kind,

      epistemicStatus:
        input.epistemicStatus,

      target:
        Object.freeze({
          id:
            input.target.id,

          ...(input.target.type
            !== undefined
            ? {
                type:
                  input.target.type,
              }
            : {}),

          ...(input.target.branchId
            !== undefined
            ? {
                branchId:
                  input.target.branchId,
              }
            : {}),

          ...(input.target.reference
            !== undefined
            ? {
                reference:
                  input.target.reference,
              }
            : {}),
        }),

      ...(input.statement
        !== undefined
        ? {
            statement:
              input.statement,
          }
        : {}),

      evidence:
        Object.freeze({
          supporting:
            frozenStrings(
              input.evidence
                ?.supporting
              ?? [],
            ),

          opposing:
            frozenStrings(
              input.evidence
                ?.opposing
              ?? [],
            ),

          excluded:
            frozenStrings(
              input.evidence
                ?.excluded
              ?? [],
            ),
        }),

      conflictIds:
        frozenStrings(
          input.conflictIds
          ?? [],
        ),

      unknowns:
        frozenStrings(
          input.unknowns
          ?? [],
        ),

      ...(input.branchId
        !== undefined
        ? {
            branchId:
              input.branchId,
          }
        : {}),

      attribution:
        Object.freeze({
          observerContextId:
            input.attribution
              .observerContextId,

          ...(input.attribution
            .operationId
            !== undefined
            ? {
                operationId:
                  input.attribution
                    .operationId,
              }
            : {}),

          ...(input.attribution
            .contextId
            !== undefined
            ? {
                contextId:
                  input.attribution
                    .contextId,
              }
            : {}),
        }),

      ...(input.resolution
        !== undefined
        ? {
            resolution:
              Object.freeze({
                resolutionId:
                  input.resolution
                    .resolutionId,

                outcome:
                  input.resolution
                    .outcome,

                resultingRecordIds:
                  frozenStrings(
                    input.resolution
                      .resultingRecordIds,
                  ),

                resolvedAt:
                  input.resolution
                    .resolvedAt,
              }),
          }
        : {}),

      ...(input.supersededById
        !== undefined
        ? {
            supersededById:
              input.supersededById,
          }
        : {}),

      labels:
        frozenStrings(
          input.labels
          ?? [],
        ),

      createdAt:
        input.createdAt,
    };

  return deepFreeze(
    counterstate,
  );
}


/**
 * Validate a Counterstate crossing a repository, serialization,
 * adapter, or test boundary.
 */
export function assertCounterstate(
  value:
    unknown,
): asserts value is Counterstate {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw counterstateError(
      "INVALID_COUNTERSTATE",
      "Counterstate must be an ordinary object.",
    );
  }

  if (
    value.type
    !== COUNTERSTATE_TYPE
  ) {
    throw counterstateError(
      "INVALID_COUNTERSTATE_TYPE",
      "Counterstate has an invalid type discriminator.",
      "counterstate.type",
    );
  }

  validateRequiredString(
    value.id,
    "counterstate.id",
  );

  if (
    !isCounterstateStatus(
      value.status,
    )
  ) {
    throw counterstateError(
      "INVALID_COUNTERSTATE_STATUS",
      "Counterstate has an unsupported lifecycle status.",
      "counterstate.status",
    );
  }

  if (
    !isCounterstateKind(
      value.kind,
    )
  ) {
    throw counterstateError(
      "INVALID_COUNTERSTATE_KIND",
      "Counterstate has an unsupported structural kind.",
      "counterstate.kind",
    );
  }

  if (
    !isCounterstateEpistemicStatus(
      value.epistemicStatus,
    )
  ) {
    throw counterstateError(
      "INVALID_COUNTERSTATE_EPISTEMIC_STATUS",
      "Counterstate has an unsupported epistemic status.",
      "counterstate.epistemicStatus",
    );
  }

  validateTarget(
    value.target,
  );

  if (
    value.statement
    !== undefined
  ) {
    validateRequiredString(
      value.statement,
      "counterstate.statement",
    );
  }

  validateEvidence(
    value.evidence,
  );

  validateStringCollection(
    value.conflictIds,
    "counterstate.conflictIds",
  );

  validateStringCollection(
    value.unknowns,
    "counterstate.unknowns",
  );

  if (
    value.branchId
    !== undefined
  ) {
    validateRequiredString(
      value.branchId,
      "counterstate.branchId",
    );
  }

  validateAttribution(
    value.attribution,
  );

  if (
    value.resolution
    !== undefined
  ) {
    validateResolution(
      value.resolution,
  );

  }

  if (
    value.supersededById
    !== undefined
  ) {
    validateRequiredString(
      value.supersededById,
      "counterstate.supersededById",
    );
  }

  validateStringCollection(
    value.labels,
    "counterstate.labels",
  );

  validateTimestamp(
    value.createdAt,
    "counterstate.createdAt",
  );

  validateCounterstateSemantics(
    value as unknown as
      Counterstate,
  );
}


/**
 * Non-throwing counterstate guard.
 */
export function isCounterstate(
  value:
    unknown,
): value is Counterstate {
  try {
    assertCounterstate(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Lifecycle guard.
 */
export function isCounterstateStatus(
  value:
    unknown,
): value is CounterstateStatus {
  return includesString(
    COUNTERSTATE_STATUSES,
    value,
  );
}


/**
 * Structural-kind guard.
 */
export function isCounterstateKind(
  value:
    unknown,
): value is CounterstateKind {
  return includesString(
    COUNTERSTATE_KINDS,
    value,
  );
}


/**
 * Epistemic-status guard.
 */
export function isCounterstateEpistemicStatus(
  value:
    unknown,
): value is CounterstateEpistemicStatus {
  return (
    isSaiEpistemicState(
      value,
    )
    && (
      COUNTERSTATE_EPISTEMIC_STATES as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Resolution-outcome guard.
 */
export function isCounterstateResolutionOutcome(
  value:
    unknown,
): value is CounterstateResolutionOutcome {
  return includesString(
    COUNTERSTATE_RESOLUTION_OUTCOMES,
    value,
  );
}


/**
 * Return whether the counterstate remains structurally open.
 *
 * Open means unresolved in lifecycle terms. It does not mean probable,
 * preferred, or true.
 */
export function isOpenCounterstate(
  counterstate:
    Counterstate,
): boolean {
  assertCounterstate(
    counterstate,
  );

  return (
    counterstate.status
    === "active"
    || counterstate.status
    === "preserved"
  );
}


/**
 * Return whether the counterstate explicitly represents contradiction.
 *
 * This tests declared structural kind only. It does not prove logical
 * contradiction.
 */
export function isContradictoryCounterstate(
  counterstate:
    Counterstate,
): boolean {
  assertCounterstate(
    counterstate,
  );

  return counterstate.kind
    === "contradiction";
}


/**
 * Create an immutable resolved form without mutating the original
 * counterstate.
 *
 * Resolution remains attributable and the original object stays
 * untouched.
 */
export function resolveCounterstate(
  counterstate:
    Counterstate,

  resolution:
    CounterstateResolution,
): Counterstate {
  assertCounterstate(
    counterstate,
  );

  if (
    counterstate.status
    !== "active"
    && counterstate.status
    !== "preserved"
  ) {
    throw counterstateError(
      "COUNTERSTATE_NOT_OPEN",
      "Only an active or preserved counterstate may be resolved.",
      "counterstate.status",
      [
        counterstate.id,
      ],
    );
  }

  return createCounterstate({
    id:
      counterstate.id,

    status:
      "resolved",

    kind:
      counterstate.kind,

    epistemicStatus:
      counterstate.epistemicStatus,

    target:
      counterstate.target,

    ...(counterstate.statement
      !== undefined
      ? {
          statement:
            counterstate.statement,
        }
      : {}),

    evidence:
      counterstate.evidence,

    conflictIds:
      counterstate.conflictIds,

    unknowns:
      counterstate.unknowns,

    ...(counterstate.branchId
      !== undefined
      ? {
          branchId:
            counterstate.branchId,
        }
      : {}),

    attribution:
      counterstate.attribution,

    resolution,

    labels:
      counterstate.labels,

    createdAt:
      counterstate.createdAt,
  });
}


/**
 * Create an immutable superseded form without mutating the original
 * counterstate.
 */
export function supersedeCounterstate(
  counterstate:
    Counterstate,

  supersedingCounterstateId:
    string,
): Counterstate {
  assertCounterstate(
    counterstate,
  );

  validateRequiredString(
    supersedingCounterstateId,
    "supersedingCounterstateId",
  );

  if (
    supersedingCounterstateId
    === counterstate.id
  ) {
    throw counterstateError(
      "SELF_SUPERSESSION",
      "A counterstate cannot supersede itself.",
      "counterstate.supersededById",
      [
        counterstate.id,
      ],
    );
  }

  if (
    counterstate.status
    === "resolved"
    || counterstate.status
    === "rejected"
    || counterstate.status
    === "historical"
  ) {
    throw counterstateError(
      "COUNTERSTATE_NOT_SUPERSEDABLE",
      "A resolved, rejected, or historical counterstate cannot be superseded.",
      "counterstate.status",
      [
        counterstate.id,
      ],
    );
  }

  return createCounterstate({
    id:
      counterstate.id,

    status:
      "superseded",

    kind:
      counterstate.kind,

    epistemicStatus:
      counterstate.epistemicStatus,

    target:
      counterstate.target,

    ...(counterstate.statement
      !== undefined
      ? {
          statement:
            counterstate.statement,
        }
      : {}),

    evidence:
      counterstate.evidence,

    conflictIds:
      counterstate.conflictIds,

    unknowns:
      counterstate.unknowns,

    ...(counterstate.branchId
      !== undefined
      ? {
          branchId:
            counterstate.branchId,
        }
      : {}),

    attribution:
      counterstate.attribution,

    supersededById:
      supersedingCounterstateId,

    labels:
      counterstate.labels,

    createdAt:
      counterstate.createdAt,
  });
}


/**
 * Validate factory input.
 */
function validateCounterstateInput(
  input:
    CreateCounterstateInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw counterstateError(
      "INVALID_COUNTERSTATE_INPUT",
      "Counterstate input must be an ordinary object.",
    );
  }

  const normalized:
    Counterstate = {
      id:
        input.id,

      type:
        COUNTERSTATE_TYPE,

      status:
        input.status
        ?? "active",

      kind:
        input.kind,

      epistemicStatus:
        input.epistemicStatus,

      target:
        input.target,

      ...(input.statement
        !== undefined
        ? {
            statement:
              input.statement,
          }
        : {}),

      evidence: {
        supporting:
          input.evidence
            ?.supporting
          ?? [],

        opposing:
          input.evidence
            ?.opposing
          ?? [],

        excluded:
          input.evidence
            ?.excluded
          ?? [],
      },

      conflictIds:
        input.conflictIds
        ?? [],

      unknowns:
        input.unknowns
        ?? [],

      ...(input.branchId
        !== undefined
        ? {
            branchId:
              input.branchId,
          }
        : {}),

      attribution:
        input.attribution,

      ...(input.resolution
        !== undefined
        ? {
            resolution:
              input.resolution,
          }
        : {}),

      ...(input.supersededById
        !== undefined
        ? {
            supersededById:
              input.supersededById,
          }
        : {}),

      labels:
        input.labels
        ?? [],

      createdAt:
        input.createdAt,
    };

  assertCounterstate(
    normalized,
  );
}


/**
 * Validate target structure.
 */
function validateTarget(
  value:
    unknown,
): asserts value is CounterstateTarget {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw counterstateError(
      "INVALID_COUNTERSTATE_TARGET",
      "Counterstate target must be an ordinary object.",
      "counterstate.target",
    );
  }

  validateRequiredString(
    value.id,
    "counterstate.target.id",
  );

  if (
    value.type !== undefined
    && !isSaiRecordType(
      value.type,
    )
  ) {
    throw counterstateError(
      "INVALID_COUNTERSTATE_TARGET_TYPE",
      "Counterstate target has an unsupported record type.",
      "counterstate.target.type",
    );
  }

  if (
    value.branchId
    !== undefined
  ) {
    validateRequiredString(
      value.branchId,
      "counterstate.target.branchId",
    );
  }

  if (
    value.reference
    !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "counterstate.target.reference",
    );
  }
}


/**
 * Validate evidence classifications.
 */
function validateEvidence(
  value:
    unknown,
): asserts value is CounterstateEvidence {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw counterstateError(
      "INVALID_COUNTERSTATE_EVIDENCE",
      "Counterstate evidence must be an ordinary object.",
      "counterstate.evidence",
    );
  }

  validateStringCollection(
    value.supporting,
    "counterstate.evidence.supporting",
  );

  validateStringCollection(
    value.opposing,
    "counterstate.evidence.opposing",
  );

  validateStringCollection(
    value.excluded,
    "counterstate.evidence.excluded",
  );

  assertNoOverlap(
    value.supporting as
      readonly string[],

    value.opposing as
      readonly string[],

    "Counterstate evidence cannot be both supporting and opposing.",

    "counterstate.evidence",
  );

  assertNoOverlap(
    value.supporting as
      readonly string[],

    value.excluded as
      readonly string[],

    "Counterstate evidence cannot be both supporting and excluded.",

    "counterstate.evidence",
  );

  assertNoOverlap(
    value.opposing as
      readonly string[],

    value.excluded as
      readonly string[],

    "Counterstate evidence cannot be both opposing and excluded.",

    "counterstate.evidence",
  );
}


/**
 * Validate observer/context attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is CounterstateAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw counterstateError(
      "INVALID_COUNTERSTATE_ATTRIBUTION",
      "Counterstate attribution must be an ordinary object.",
      "counterstate.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "counterstate.attribution.observerContextId",
  );

  if (
    value.operationId
    !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "counterstate.attribution.operationId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "counterstate.attribution.contextId",
    );
  }
}


/**
 * Validate explicit counterstate resolution.
 */
function validateResolution(
  value:
    unknown,
): asserts value is CounterstateResolution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw counterstateError(
      "INVALID_COUNTERSTATE_RESOLUTION",
      "Counterstate resolution must be an ordinary object.",
      "counterstate.resolution",
    );
  }

  validateRequiredString(
    value.resolutionId,
    "counterstate.resolution.resolutionId",
  );

  if (
    !isCounterstateResolutionOutcome(
      value.outcome,
    )
  ) {
    throw counterstateError(
      "INVALID_COUNTERSTATE_RESOLUTION_OUTCOME",
      "Counterstate resolution has an unsupported outcome.",
      "counterstate.resolution.outcome",
    );
  }

  validateStringCollection(
    value.resultingRecordIds,
    "counterstate.resolution.resultingRecordIds",
  );

  validateTimestamp(
    value.resolvedAt,
    "counterstate.resolution.resolvedAt",
  );
}


/**
 * Validate cross-field counterstate semantics.
 */
function validateCounterstateSemantics(
  value:
    Counterstate,
): void {
  if (
    value.target.id
    === value.id
  ) {
    throw counterstateError(
      "COUNTERSTATE_TARGETS_SELF",
      "Counterstate cannot identify itself as its own target.",
      "counterstate.target.id",
      [
        value.id,
      ],
    );
  }

  /*
   * Structural contradiction must retain an attributable conflict or
   * a statement describing the incompatibility.
   */
  if (
    value.kind === "contradiction"
    && value.conflictIds.length === 0
    && value.statement === undefined
  ) {
    throw counterstateError(
      "CONTRADICTION_WITHOUT_STRUCTURE",
      "A contradiction counterstate must retain an explicit conflict or structural statement.",
      "counterstate",
    );
  }

  /*
   * A counterexample or falsifier needs some attributable structural
   * basis. Its existence still does not prove falsification.
   */
  if (
    (
      value.kind === "counterexample"
      || value.kind === "falsifier"
    )
    && value.evidence
      .supporting
      .length === 0
    && value.statement === undefined
  ) {
    throw counterstateError(
      "COUNTEREXAMPLE_WITHOUT_BASIS",
      "A counterexample or falsifier requires supporting evidence or an explicit structural statement.",
      "counterstate",
    );
  }

  /*
   * Boundary alternatives must identify a structural statement,
   * branch, or unknown explaining the alternate boundary.
   */
  if (
    value.kind === "boundary"
    && value.statement === undefined
    && value.branchId === undefined
    && value.unknowns.length === 0
  ) {
    throw counterstateError(
      "BOUNDARY_COUNTERSTATE_WITHOUT_BOUNDARY",
      "A boundary counterstate must retain a statement, branch, or unknown describing the alternate boundary.",
      "counterstate",
    );
  }

  /*
   * Resolution semantics are explicit.
   */
  if (
    value.status === "resolved"
    && value.resolution
    === undefined
  ) {
    throw counterstateError(
      "RESOLVED_COUNTERSTATE_WITHOUT_RESOLUTION",
      "A resolved counterstate must retain its attributable resolution.",
      "counterstate.resolution",
    );
  }

  if (
    value.status !== "resolved"
    && value.resolution
    !== undefined
  ) {
    throw counterstateError(
      "RESOLUTION_WITHOUT_RESOLVED_STATUS",
      "Only a resolved counterstate may carry a resolution.",
      "counterstate.status",
    );
  }

  if (
    value.resolution !== undefined
    && Date.parse(
      value.resolution.resolvedAt,
    )
    < Date.parse(
      value.createdAt,
    )
  ) {
    throw counterstateError(
      "COUNTERSTATE_RESOLVED_BEFORE_CREATION",
      "Counterstate resolution cannot precede counterstate creation.",
      "counterstate.resolution.resolvedAt",
    );
  }

  /*
   * Supersession remains explicit.
   */
  if (
    value.status === "superseded"
    && value.supersededById
    === undefined
  ) {
    throw counterstateError(
      "SUPERSEDED_COUNTERSTATE_WITHOUT_SUCCESSOR",
      "A superseded counterstate must identify its successor.",
      "counterstate.supersededById",
    );
  }

  if (
    value.status !== "superseded"
    && value.supersededById
    !== undefined
  ) {
    throw counterstateError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only a superseded counterstate may identify a superseding counterstate.",
      "counterstate.status",
    );
  }

  if (
    value.supersededById
    === value.id
  ) {
    throw counterstateError(
      "SELF_SUPERSESSION",
      "A counterstate cannot supersede itself.",
      "counterstate.supersededById",
      [
        value.id,
      ],
    );
  }

  /*
   * Branch attribution may not simply repeat the target's branch when
   * the counterstate claims an alternative future.
   *
   * A challenge within the same branch remains legal.
   */
  if (
    value.kind === "alternative"
    && value.branchId !== undefined
    && value.target.branchId
    !== undefined
    && value.branchId
    === value.target.branchId
  ) {
    throw counterstateError(
      "ALTERNATIVE_COUNTERSTATE_SAME_BRANCH",
      "An alternative counterstate cannot occupy the same explicit branch as its target.",
      "counterstate.branchId",
      [
        value.branchId,
      ],
    );
  }
}


/**
 * Counterstate error vocabulary.
 *
 * These failures describe malformed counterstate structure.
 *
 * They do not mean:
 *
 *   - the target is true;
 *   - the counterstate is false;
 *   - contradiction was disproven;
 *   - one branch should win;
 *   - evidence is insufficient in a semantic sense;
 *   - authority was denied;
 *   - OpenRisk gated an operation.
 */
export type CounterstateErrorCode =
  | "INVALID_COUNTERSTATE_INPUT"
  | "INVALID_COUNTERSTATE"
  | "INVALID_COUNTERSTATE_TYPE"
  | "INVALID_COUNTERSTATE_STATUS"
  | "INVALID_COUNTERSTATE_KIND"
  | "INVALID_COUNTERSTATE_EPISTEMIC_STATUS"
  | "INVALID_COUNTERSTATE_TARGET"
  | "INVALID_COUNTERSTATE_TARGET_TYPE"
  | "INVALID_COUNTERSTATE_EVIDENCE"
  | "INVALID_COUNTERSTATE_ATTRIBUTION"
  | "INVALID_COUNTERSTATE_RESOLUTION"
  | "INVALID_COUNTERSTATE_RESOLUTION_OUTCOME"
  | "COUNTERSTATE_TARGETS_SELF"
  | "CONTRADICTION_WITHOUT_STRUCTURE"
  | "COUNTEREXAMPLE_WITHOUT_BASIS"
  | "BOUNDARY_COUNTERSTATE_WITHOUT_BOUNDARY"
  | "RESOLVED_COUNTERSTATE_WITHOUT_RESOLUTION"
  | "RESOLUTION_WITHOUT_RESOLVED_STATUS"
  | "COUNTERSTATE_RESOLVED_BEFORE_CREATION"
  | "SUPERSEDED_COUNTERSTATE_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "SELF_SUPERSESSION"
  | "ALTERNATIVE_COUNTERSTATE_SAME_BRANCH"
  | "COUNTERSTATE_NOT_OPEN"
  | "COUNTERSTATE_NOT_SUPERSEDABLE"
  | "DUPLICATE_COUNTERSTATE_VALUE"
  | "OVERLAPPING_COUNTERSTATE_VALUES"
  | "INVALID_COUNTERSTATE_TIMESTAMP"
  | "INVALID_COUNTERSTATE_VALUE";


export interface CounterstateErrorOptions {
  readonly code:
    CounterstateErrorCode;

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
 * Canonical counterstate structural failure.
 */
export class CounterstateError
  extends Error {

  readonly code:
    CounterstateErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      CounterstateErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "CounterstateError";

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
 * Construct a bounded counterstate error.
 */
function counterstateError(
  code:
    CounterstateErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): CounterstateError {
  return new CounterstateError({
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
    throw counterstateError(
      "INVALID_COUNTERSTATE_VALUE",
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

  const duplicates =
    duplicateValues(
      value as readonly string[],
    );

  if (
    duplicates.length > 0
  ) {
    throw counterstateError(
      "DUPLICATE_COUNTERSTATE_VALUE",
      `${path} contains duplicate values.`,
      path,
      duplicates,
    );
  }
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
    || value.trim().length
    === 0
  ) {
    throw counterstateError(
      "INVALID_COUNTERSTATE_VALUE",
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
    throw counterstateError(
      "INVALID_COUNTERSTATE_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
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
          value =>
            secondSet.has(
              value,
            ),
        ),
      ),
    ];

  if (
    overlap.length > 0
  ) {
    throw counterstateError(
      "OVERLAPPING_COUNTERSTATE_VALUES",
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
 * Copy and freeze a previously validated string collection.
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
 * Freeze ordinary counterstate-owned values.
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
