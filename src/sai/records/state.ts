/**
 * NIMMS / SAI
 * Canonical structural state record.
 *
 * A StateRecord preserves a bounded working state admitted through
 * STABILIZE.
 *
 * It records:
 *
 *   - the candidate from which the state was stabilized;
 *   - the structural members contained by the state;
 *   - the complete effective regime;
 *   - the acceptance basis and criterion results;
 *   - retained conflicts, unknowns, and alternatives;
 *   - effective and expiration boundaries;
 *   - operation, context, parentage, branch, and supersession lineage;
 *   - when stabilization occurred.
 *
 * It does NOT determine:
 *
 *   - whether the state is universally true;
 *   - whether its acceptance criteria were semantically correct;
 *   - whether a review was legitimate;
 *   - whether retained evidence is sufficient;
 *   - whether an external action may be executed;
 *   - whether a later state should supersede it;
 *   - whether stabilization grants authority.
 *
 * Core invariants:
 *
 *   stabilized         != universally true
 *   accepted           != permanent
 *   stable             != executable
 *   conditionally-stable != failed
 *   parent             != cause
 *   superseded         != deleted
 *   expired            != nonexistent
 *   alternative        != rejected
 *   review recorded    != infallible
 */

import type {
  SaiCoherenceState,
  SaiDriftState,
  SaiEpistemicState,
  SaiParadoxState,
} from "../vocabulary";

import {
  isSaiCoherenceState,
  isSaiDriftState,
  isSaiEpistemicState,
  isSaiParadoxState,
} from "../vocabulary";


/**
 * Record discriminator.
 */
export const STATE_RECORD_TYPE =
  "state" as const;


/**
 * State lifecycle.
 *
 * `stable`
 *     Accepted working state without retained conflicts or unknowns.
 *
 * `conditionally-stable`
 *     Accepted working state preserving bounded conflicts, unknowns,
 *     alternatives, review conditions, or temporal conditions.
 *
 * `historical`
 *     State remains attributable but is no longer active.
 *
 * `superseded`
 *     A later state replaced this state's active role.
 *
 * `expired`
 *     The state's declared effective interval has ended.
 */
export const STATE_STATUSES =
  Object.freeze([
    "stable",
    "conditionally-stable",
    "historical",
    "superseded",
    "expired",
  ] as const);


export type StateStatus =
  typeof STATE_STATUSES[number];


/**
 * Epistemic states admitted by stabilized states.
 *
 * Stabilization does not convert inference into observation.
 */
export const STATE_EPISTEMIC_STATES =
  Object.freeze([
    "declared",
    "inferred",
    "unknown",
  ] as const);


export type StateEpistemicStatus =
  Extract<
    SaiEpistemicState,
    | "declared"
    | "inferred"
    | "unknown"
  >;


/**
 * Basis under which a state was accepted.
 */
export const STATE_ACCEPTANCE_BASES =
  Object.freeze([
    "evidence",
    "resolution",
    "review",
    "policy",
    "bounded-consensus",
  ] as const);


export type StateAcceptanceBasis =
  typeof STATE_ACCEPTANCE_BASES[number];


/**
 * Result of evaluating one acceptance criterion.
 *
 * Waiver remains explicit. It is not silently treated as satisfaction.
 */
export const STATE_ACCEPTANCE_STATUSES =
  Object.freeze([
    "satisfied",
    "waived",
  ] as const);


export type StateAcceptanceStatus =
  typeof STATE_ACCEPTANCE_STATUSES[number];


/**
 * Primitive extension value retained by the effective regime.
 */
export type StateRegimeDimension =
  string
  | number
  | boolean;


/**
 * Complete effective regime under which the state was stabilized.
 *
 * Unlike an API request's partial regime declaration, a canonical
 * state records every core regime dimension.
 */
export interface StateRegime {
  readonly id:
    string;

  readonly rtt:
    boolean;

  readonly coherence:
    SaiCoherenceState;

  readonly drift:
    SaiDriftState;

  readonly paradox:
    SaiParadoxState;

  readonly dimensions:
    Readonly<
      Record<
        string,
        StateRegimeDimension
      >
    >;
}


/**
 * Structural members of the state.
 *
 * Member types remain separated so consumers do not need to infer a
 * record's role from its identifier.
 */
export interface StateMembers {
  readonly observationIds:
    readonly string[];

  readonly relationIds:
    readonly string[];

  readonly decisionIds:
    readonly string[];

  readonly recordIds:
    readonly string[];
}


/**
 * Partial member declaration accepted by the factory.
 */
export interface PartialStateMembers {
  readonly observationIds?:
    readonly string[];

  readonly relationIds?:
    readonly string[];

  readonly decisionIds?:
    readonly string[];

  readonly recordIds?:
    readonly string[];
}


/**
 * One acceptance-criterion result.
 */
export interface StateAcceptanceCriterion {
  readonly criterionId:
    string;

  readonly status:
    StateAcceptanceStatus;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Acceptance retained by the state.
 */
export interface StateAcceptance {
  readonly basis:
    StateAcceptanceBasis;

  readonly criteria:
    readonly StateAcceptanceCriterion[];

  readonly reviewId?:
    string;
}


/**
 * Unresolved structures intentionally retained by the state.
 */
export interface StateUnresolved {
  readonly conflicts:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly alternativeIds:
    readonly string[];
}


/**
 * Partial unresolved declaration accepted by the factory.
 */
export interface PartialStateUnresolved {
  readonly conflicts?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly alternativeIds?:
    readonly string[];
}


/**
 * Parent relationship retained by state lineage.
 *
 * Parentage, stabilization source, branch point, and reference remain
 * structurally distinct.
 */
export const STATE_PARENT_RELATIONS =
  Object.freeze([
    "stabilized-from",
    "derived-from",
    "branches-from",
    "references",
  ] as const);


export type StateParentRelation =
  typeof STATE_PARENT_RELATIONS[number];


export interface StateParent {
  readonly id:
    string;

  readonly relation:
    StateParentRelation;
}


/**
 * State lineage.
 *
 * `recordId`
 *     Canonical lineage record describing this state.
 *
 * `operationId`
 *     STABILIZE operation that produced the state.
 *
 * `contextId`
 *     Kernel context governing stabilization.
 *
 * `parents`
 *     Explicitly typed upstream records.
 *
 * `parentStateId`
 *     Immediate parent state when one exists.
 *
 * `branchId`
 *     Branch occupied by this state.
 *
 * `supersedes`
 *     Earlier states replaced by this state.
 *
 * `supersededBy`
 *     Later states replacing this state.
 *
 * `preservedBranchIds`
 *     Branches intentionally retained when this state was stabilized.
 */
export interface StateLineage {
  readonly recordId:
    string;

  readonly operationId:
    string;

  readonly contextId:
    string;

  readonly parents:
    readonly StateParent[];

  readonly parentStateId?:
    string;

  readonly branchId?:
    string;

  readonly supersedes:
    readonly string[];

  readonly supersededBy:
    readonly string[];

  readonly preservedBranchIds:
    readonly string[];
}


/**
 * Canonical immutable structural state.
 */
export interface StateRecord {
  readonly id:
    string;

  readonly type:
    typeof STATE_RECORD_TYPE;

  readonly status:
    StateStatus;

  readonly candidateId:
    string;

  readonly objectiveId:
    string;

  readonly epistemicStatus:
    StateEpistemicStatus;

  readonly regime:
    StateRegime;

  readonly members:
    StateMembers;

  readonly acceptance:
    StateAcceptance;

  readonly unresolved:
    StateUnresolved;

  readonly labels:
    readonly string[];

  /**
   * Time at which the state becomes effective.
   */
  readonly effectiveAt:
    string;

  /**
   * Optional end of the state's declared effective interval.
   */
  readonly expiresAt?:
    string;

  /**
   * Time at which STABILIZE created the record.
   */
  readonly stabilizedAt:
    string;

  readonly lineage:
    StateLineage;
}


/**
 * Input used to construct a StateRecord.
 *
 * The factory supplies the canonical record discriminator and immutable
 * empty defaults for optional collections.
 */
export interface CreateStateRecordInput {
  readonly id:
    string;

  readonly status:
    StateStatus;

  readonly candidateId:
    string;

  readonly objectiveId:
    string;

  readonly epistemicStatus:
    StateEpistemicStatus;

  readonly regime:
    StateRegime;

  readonly members:
    PartialStateMembers;

  readonly acceptance:
    CreateStateAcceptanceInput;

  readonly unresolved?:
    PartialStateUnresolved;

  readonly labels?:
    readonly string[];

  readonly effectiveAt:
    string;

  readonly expiresAt?:
    string;

  readonly stabilizedAt:
    string;

  readonly lineage:
    CreateStateLineageInput;
}


/**
 * Acceptance declaration accepted by the factory.
 */
export interface CreateStateAcceptanceInput {
  readonly basis:
    StateAcceptanceBasis;

  readonly criteria:
    readonly StateAcceptanceCriterion[];

  readonly reviewId?:
    string;
}


/**
 * Lineage declaration accepted by the factory.
 */
export interface CreateStateLineageInput {
  readonly recordId:
    string;

  readonly operationId:
    string;

  readonly contextId:
    string;

  readonly parents?:
    readonly StateParent[];

  readonly parentStateId?:
    string;

  readonly branchId?:
    string;

  readonly supersedes?:
    readonly string[];

  readonly supersededBy?:
    readonly string[];

  readonly preservedBranchIds?:
    readonly string[];
}


/**
 * Create and validate one canonical immutable state record.
 *
 * The factory validates before copying and freezing. It does not repair
 * duplicate members, conflicting lineage, or invalid lifecycle state.
 */
export function createStateRecord(
  input:
    CreateStateRecordInput,
): StateRecord {
  validateStateInput(
    input,
  );

  const members:
    StateMembers =
    Object.freeze({
      observationIds:
        frozenStrings(
          input.members
            .observationIds
          ?? [],
        ),

      relationIds:
        frozenStrings(
          input.members
            .relationIds
          ?? [],
        ),

      decisionIds:
        frozenStrings(
          input.members
            .decisionIds
          ?? [],
        ),

      recordIds:
        frozenStrings(
          input.members
            .recordIds
          ?? [],
        ),
    });

  const acceptance:
    StateAcceptance =
    Object.freeze({
      basis:
        input.acceptance.basis,

      criteria:
        Object.freeze(
          input.acceptance
            .criteria
            .map(
              criterion =>
                Object.freeze({
                  criterionId:
                    criterion.criterionId,

                  status:
                    criterion.status,

                  evidenceIds:
                    frozenStrings(
                      criterion.evidenceIds,
                    ),
                }),
            ),
        ),

      ...(input.acceptance
        .reviewId
        !== undefined
        ? {
            reviewId:
              input.acceptance
                .reviewId,
          }
        : {}),
    });

  const unresolved:
    StateUnresolved =
    Object.freeze({
      conflicts:
        frozenStrings(
          input.unresolved
            ?.conflicts
          ?? [],
        ),

      unknowns:
        frozenStrings(
          input.unresolved
            ?.unknowns
          ?? [],
        ),

      alternativeIds:
        frozenStrings(
          input.unresolved
            ?.alternativeIds
          ?? [],
        ),
    });

  const lineage:
    StateLineage =
    Object.freeze({
      recordId:
        input.lineage.recordId,

      operationId:
        input.lineage.operationId,

      contextId:
        input.lineage.contextId,

      parents:
        Object.freeze(
          (
            input.lineage.parents
            ?? []
          ).map(
            parent =>
              Object.freeze({
                id:
                  parent.id,

                relation:
                  parent.relation,
              }),
          ),
        ),

      ...(input.lineage
        .parentStateId
        !== undefined
        ? {
            parentStateId:
              input.lineage
                .parentStateId,
          }
        : {}),

      ...(input.lineage.branchId
        !== undefined
        ? {
            branchId:
              input.lineage.branchId,
          }
        : {}),

      supersedes:
        frozenStrings(
          input.lineage.supersedes
          ?? [],
        ),

      supersededBy:
        frozenStrings(
          input.lineage.supersededBy
          ?? [],
        ),

      preservedBranchIds:
        frozenStrings(
          input.lineage
            .preservedBranchIds
          ?? [],
        ),
    });

  const record:
    StateRecord = {
      id:
        input.id,

      type:
        STATE_RECORD_TYPE,

      status:
        input.status,

      candidateId:
        input.candidateId,

      objectiveId:
        input.objectiveId,

      epistemicStatus:
        input.epistemicStatus,

      regime:
        Object.freeze({
          id:
            input.regime.id,

          rtt:
            input.regime.rtt,

          coherence:
            input.regime.coherence,

          drift:
            input.regime.drift,

          paradox:
            input.regime.paradox,

          dimensions:
            Object.freeze({
              ...input.regime
                .dimensions,
            }),
        }),

      members,

      acceptance,

      unresolved,

      labels:
        frozenStrings(
          input.labels
          ?? [],
        ),

      effectiveAt:
        input.effectiveAt,

      ...(input.expiresAt
        !== undefined
        ? {
            expiresAt:
              input.expiresAt,
          }
        : {}),

      stabilizedAt:
        input.stabilizedAt,

      lineage,
    };

  return deepFreeze(
    record,
  );
}


/**
 * Validate an existing state record.
 *
 * This protects repository, serialization, recall, and test boundaries
 * where records may not have been created by the factory.
 */
export function assertStateRecord(
  value:
    unknown,
): asserts value is StateRecord {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw stateError(
      "INVALID_STATE_RECORD",
      "State record must be an ordinary object.",
    );
  }

  if (
    value.type !== STATE_RECORD_TYPE
  ) {
    throw stateError(
      "INVALID_STATE_TYPE",
      "State record has an invalid type discriminator.",
      "state.type",
    );
  }

  validateRequiredString(
    value.id,
    "state.id",
  );

  if (
    !isStateStatus(
      value.status,
    )
  ) {
    throw stateError(
      "INVALID_STATE_STATUS",
      "State record has an unsupported lifecycle status.",
      "state.status",
    );
  }

  validateRequiredString(
    value.candidateId,
    "state.candidateId",
  );

  validateRequiredString(
    value.objectiveId,
    "state.objectiveId",
  );

  if (
    !isStateEpistemicStatus(
      value.epistemicStatus,
    )
  ) {
    throw stateError(
      "INVALID_STATE_EPISTEMIC_STATUS",
      "State record has an unsupported epistemic status.",
      "state.epistemicStatus",
    );
  }

  validateRegime(
    value.regime,
  );

  validateMembers(
    value.members,
  );

  validateAcceptance(
    value.acceptance,
  );

  validateUnresolved(
    value.unresolved,
  );

  validateStringCollection(
    value.labels,
    "state.labels",
  );

  validateTimestamp(
    value.effectiveAt,
    "state.effectiveAt",
  );

  if (
    value.expiresAt !== undefined
  ) {
    validateTimestamp(
      value.expiresAt,
      "state.expiresAt",
    );
  }

  validateTimestamp(
    value.stabilizedAt,
    "state.stabilizedAt",
  );

  validateLineage(
    value.lineage,
    value.id as string,
  );

  validateStateSemantics({
    id:
      value.id as string,

    status:
      value.status as StateStatus,

    candidateId:
      value.candidateId as string,

    acceptance:
      value.acceptance as
        unknown as StateAcceptance,

    unresolved:
      value.unresolved as
        unknown as StateUnresolved,

    effectiveAt:
      value.effectiveAt as string,

    ...(typeof value.expiresAt === "string"
      ? { expiresAt: value.expiresAt }
      : {}),

    stabilizedAt:
      value.stabilizedAt as string,

    lineage:
      value.lineage as
        unknown as StateLineage,
  });
}


/**
 * Non-throwing state-record guard.
 */
export function isStateRecord(
  value:
    unknown,
): value is StateRecord {
  try {
    assertStateRecord(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * State lifecycle guard.
 */
export function isStateStatus(
  value:
    unknown,
): value is StateStatus {
  return (
    typeof value === "string"
    && (
      STATE_STATUSES as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * State epistemic-status guard.
 */
export function isStateEpistemicStatus(
  value:
    unknown,
): value is StateEpistemicStatus {
  return (
    isSaiEpistemicState(
      value,
    )
    && (
      STATE_EPISTEMIC_STATES as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Acceptance-basis guard.
 */
export function isStateAcceptanceBasis(
  value:
    unknown,
): value is StateAcceptanceBasis {
  return (
    typeof value === "string"
    && (
      STATE_ACCEPTANCE_BASES as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Acceptance-status guard.
 */
export function isStateAcceptanceStatus(
  value:
    unknown,
): value is StateAcceptanceStatus {
  return (
    typeof value === "string"
    && (
      STATE_ACCEPTANCE_STATUSES as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Parent-relation guard.
 */
export function isStateParentRelation(
  value:
    unknown,
): value is StateParentRelation {
  return (
    typeof value === "string"
    && (
      STATE_PARENT_RELATIONS as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Validate factory input.
 */
function validateStateInput(
  input:
    CreateStateRecordInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw stateError(
      "INVALID_STATE_INPUT",
      "State input must be an ordinary object.",
    );
  }

  validateRequiredString(
    input.id,
    "state.id",
  );

  if (
    !isStateStatus(
      input.status,
    )
  ) {
    throw stateError(
      "INVALID_STATE_STATUS",
      "State input has an unsupported lifecycle status.",
      "state.status",
    );
  }

  validateRequiredString(
    input.candidateId,
    "state.candidateId",
  );

  validateRequiredString(
    input.objectiveId,
    "state.objectiveId",
  );

  if (
    !isStateEpistemicStatus(
      input.epistemicStatus,
    )
  ) {
    throw stateError(
      "INVALID_STATE_EPISTEMIC_STATUS",
      "State input has an unsupported epistemic status.",
      "state.epistemicStatus",
    );
  }

  validateRegime(
    input.regime,
  );

  const members:
    StateMembers = {
      observationIds:
        input.members
          .observationIds
        ?? [],

      relationIds:
        input.members
          .relationIds
        ?? [],

      decisionIds:
        input.members
          .decisionIds
        ?? [],

      recordIds:
        input.members
          .recordIds
        ?? [],
    };

  validateMembers(
    members,
  );

  validateAcceptance(
    input.acceptance,
  );

  const unresolved:
    StateUnresolved = {
      conflicts:
        input.unresolved
          ?.conflicts
        ?? [],

      unknowns:
        input.unresolved
          ?.unknowns
        ?? [],

      alternativeIds:
        input.unresolved
          ?.alternativeIds
        ?? [],
    };

  validateUnresolved(
    unresolved,
  );

  validateStringCollection(
    input.labels
    ?? [],
    "state.labels",
  );

  validateTimestamp(
    input.effectiveAt,
    "state.effectiveAt",
  );

  if (
    input.expiresAt !== undefined
  ) {
    validateTimestamp(
      input.expiresAt,
      "state.expiresAt",
    );
  }

  validateTimestamp(
    input.stabilizedAt,
    "state.stabilizedAt",
  );

  const lineage:
    StateLineage = {
      recordId:
        input.lineage.recordId,

      operationId:
        input.lineage.operationId,

      contextId:
        input.lineage.contextId,

      parents:
        input.lineage.parents
        ?? [],

      ...(input.lineage
        .parentStateId
        !== undefined
        ? {
            parentStateId:
              input.lineage
                .parentStateId,
          }
        : {}),

      ...(input.lineage.branchId
        !== undefined
        ? {
            branchId:
              input.lineage.branchId,
          }
        : {}),

      supersedes:
        input.lineage.supersedes
        ?? [],

      supersededBy:
        input.lineage.supersededBy
        ?? [],

      preservedBranchIds:
        input.lineage
          .preservedBranchIds
        ?? [],
    };

  validateLineage(
    lineage,
    input.id,
  );

  validateStateSemantics({
    id:
      input.id,

    status:
      input.status,

    candidateId:
      input.candidateId,

    acceptance:
      input.acceptance,

    unresolved,

    effectiveAt:
      input.effectiveAt,

    ...(input.expiresAt !== undefined
      ? { expiresAt: input.expiresAt }
      : {}),

    stabilizedAt:
      input.stabilizedAt,

    lineage,
  });
}


/**
 * Validate complete effective regime.
 */
function validateRegime(
  value:
    unknown,
): asserts value is StateRegime {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw stateError(
      "INVALID_STATE_REGIME",
      "State regime must be an ordinary object.",
      "state.regime",
    );
  }

  validateRequiredString(
    value.id,
    "state.regime.id",
  );

  if (
    typeof value.rtt !== "boolean"
  ) {
    throw stateError(
      "INVALID_STATE_REGIME",
      "State regime RTT declaration must be boolean.",
      "state.regime.rtt",
    );
  }

  if (
    !isSaiCoherenceState(
      value.coherence,
    )
  ) {
    throw stateError(
      "INVALID_STATE_REGIME",
      "State regime has an unsupported coherence state.",
      "state.regime.coherence",
    );
  }

  if (
    !isSaiDriftState(
      value.drift,
    )
  ) {
    throw stateError(
      "INVALID_STATE_REGIME",
      "State regime has an unsupported drift state.",
      "state.regime.drift",
    );
  }

  if (
    !isSaiParadoxState(
      value.paradox,
    )
  ) {
    throw stateError(
      "INVALID_STATE_REGIME",
      "State regime has an unsupported paradox state.",
      "state.regime.paradox",
    );
  }

  if (
    !isOrdinaryRecord(
      value.dimensions,
    )
  ) {
    throw stateError(
      "INVALID_STATE_REGIME",
      "State regime dimensions must be an ordinary object.",
      "state.regime.dimensions",
    );
  }

  for (
    const [
      name,
      dimension,
    ]
    of Object.entries(
      value.dimensions,
    )
  ) {
    validateStructuralName(
      name,
      "state.regime dimension",
    );

    if (
      typeof dimension !== "string"
      && typeof dimension !== "number"
      && typeof dimension !== "boolean"
    ) {
      throw stateError(
        "INVALID_STATE_REGIME_DIMENSION",
        `State regime dimension "${name}" has an unsupported value.`,
        "state.regime.dimensions",
      );
    }

    if (
      typeof dimension === "string"
    ) {
      validateRequiredString(
        dimension,
        `state.regime.dimensions.${name}`,
      );
    }

    if (
      typeof dimension === "number"
      && !Number.isFinite(
        dimension,
      )
    ) {
      throw stateError(
        "INVALID_STATE_REGIME_DIMENSION",
        `State regime dimension "${name}" must be finite.`,
        `state.regime.dimensions.${name}`,
      );
    }
  }
}


/**
 * Validate member collections and category separation.
 */
function validateMembers(
  value:
    unknown,
): asserts value is StateMembers {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw stateError(
      "INVALID_STATE_MEMBERS",
      "State members must be an ordinary object.",
      "state.members",
    );
  }

  validateStringCollection(
    value.observationIds,
    "state.members.observationIds",
  );

  validateStringCollection(
    value.relationIds,
    "state.members.relationIds",
  );

  validateStringCollection(
    value.decisionIds,
    "state.members.decisionIds",
  );

  validateStringCollection(
    value.recordIds,
    "state.members.recordIds",
  );

  const collections = [
    {
      name:
        "observationIds",

      values:
        value.observationIds as
          readonly string[],
    },
    {
      name:
        "relationIds",

      values:
        value.relationIds as
          readonly string[],
    },
    {
      name:
        "decisionIds",

      values:
        value.decisionIds as
          readonly string[],
    },
    {
      name:
        "recordIds",

      values:
        value.recordIds as
          readonly string[],
    },
  ];

  const ownership =
    new Map<
      string,
      string
    >();

  for (
    const collection
    of collections
  ) {
    for (
      const identifier
      of collection.values
    ) {
      const existing =
        ownership.get(
          identifier,
        );

      if (
        existing !== undefined
      ) {
        throw stateError(
          "OVERLAPPING_STATE_MEMBERS",
          `State member "${identifier}" appears in both ${existing} and ${collection.name}.`,
          `state.members.${collection.name}`,
          [
            identifier,
          ],
        );
      }

      ownership.set(
        identifier,
        collection.name,
      );
    }
  }

  if (
    ownership.size === 0
  ) {
    throw stateError(
      "EMPTY_STATE",
      "A structural state requires at least one member.",
      "state.members",
    );
  }
}


/**
 * Validate state acceptance.
 */
function validateAcceptance(
  value:
    unknown,
): asserts value is StateAcceptance {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw stateError(
      "INVALID_STATE_ACCEPTANCE",
      "State acceptance must be an ordinary object.",
      "state.acceptance",
    );
  }

  if (
    !isStateAcceptanceBasis(
      value.basis,
    )
  ) {
    throw stateError(
      "INVALID_STATE_ACCEPTANCE_BASIS",
      "State acceptance has an unsupported basis.",
      "state.acceptance.basis",
    );
  }

  if (
    !Array.isArray(
      value.criteria,
    )
    || value.criteria.length === 0
  ) {
    throw stateError(
      "EMPTY_STATE_ACCEPTANCE",
      "State acceptance requires at least one criterion.",
      "state.acceptance.criteria",
    );
  }

  const criterionIds:
    string[] = [];

  for (
    const criterion
    of value.criteria
  ) {
    if (
      !isOrdinaryRecord(
        criterion,
      )
    ) {
      throw stateError(
        "INVALID_STATE_ACCEPTANCE_CRITERION",
        "State acceptance criterion must be an ordinary object.",
        "state.acceptance.criteria",
      );
    }

    validateRequiredString(
      criterion.criterionId,
      "state.acceptance.criterionId",
    );

    if (
      !isStateAcceptanceStatus(
        criterion.status,
      )
    ) {
      throw stateError(
        "INVALID_STATE_ACCEPTANCE_STATUS",
        "State acceptance criterion has an unsupported status.",
        "state.acceptance.criteria.status",
      );
    }

    validateStringCollection(
      criterion.evidenceIds,
      "state.acceptance.criteria.evidenceIds",
    );

    criterionIds.push(
      criterion.criterionId,
    );
  }

  assertUniqueStrings(
    criterionIds,
    "state.acceptance.criteria",
  );

  if (
    value.reviewId !== undefined
  ) {
    validateRequiredString(
      value.reviewId,
      "state.acceptance.reviewId",
    );
  }

  if (
    value.basis === "review"
    && value.reviewId === undefined
  ) {
    throw stateError(
      "REVIEW_ACCEPTANCE_WITHOUT_REVIEW",
      "Review-based state acceptance requires a review identifier.",
      "state.acceptance.reviewId",
    );
  }
}


/**
 * Validate retained unresolved structures.
 */
function validateUnresolved(
  value:
    unknown,
): asserts value is StateUnresolved {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw stateError(
      "INVALID_STATE_UNRESOLVED",
      "State unresolved structure must be an ordinary object.",
      "state.unresolved",
    );
  }

  validateStringCollection(
    value.conflicts,
    "state.unresolved.conflicts",
  );

  validateStringCollection(
    value.unknowns,
    "state.unresolved.unknowns",
  );

  validateStringCollection(
    value.alternativeIds,
    "state.unresolved.alternativeIds",
  );
}


/**
 * Validate state lineage.
 */
function validateLineage(
  value:
    unknown,

  stateId:
    string,
): asserts value is StateLineage {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw stateError(
      "INVALID_STATE_LINEAGE",
      "State lineage must be an ordinary object.",
      "state.lineage",
    );
  }

  validateRequiredString(
    value.recordId,
    "state.lineage.recordId",
  );

  validateRequiredString(
    value.operationId,
    "state.lineage.operationId",
  );

  validateRequiredString(
    value.contextId,
    "state.lineage.contextId",
  );

  if (
    !Array.isArray(
      value.parents,
    )
  ) {
    throw stateError(
      "INVALID_STATE_PARENTS",
      "State lineage parents must be an array.",
      "state.lineage.parents",
    );
  }

  const parentIds:
    string[] = [];

  for (
    const parent
    of value.parents
  ) {
    if (
      !isOrdinaryRecord(
        parent,
      )
    ) {
      throw stateError(
        "INVALID_STATE_PARENT",
        "State parent must be an ordinary object.",
        "state.lineage.parents",
      );
    }

    validateRequiredString(
      parent.id,
      "state.lineage.parent.id",
    );

    if (
      !isStateParentRelation(
        parent.relation,
      )
    ) {
      throw stateError(
        "INVALID_STATE_PARENT_RELATION",
        "State parent has an unsupported relationship.",
        "state.lineage.parent.relation",
      );
    }

    if (
      parent.id === stateId
    ) {
      throw stateError(
        "SELF_PARENT_STATE",
        "A state cannot be its own parent.",
        "state.lineage.parents",
      );
    }

    parentIds.push(
      parent.id,
    );
  }

  assertUniqueStrings(
    parentIds,
    "state.lineage.parents",
  );

  if (
    value.parentStateId !== undefined
  ) {
    validateRequiredString(
      value.parentStateId,
      "state.lineage.parentStateId",
    );

    if (
      value.parentStateId === stateId
    ) {
      throw stateError(
        "SELF_PARENT_STATE",
        "A state cannot identify itself as its parent state.",
        "state.lineage.parentStateId",
      );
    }

    if (
      !parentIds.includes(
        value.parentStateId,
      )
    ) {
      throw stateError(
        "PARENT_STATE_LINEAGE_MISMATCH",
        "The parent state must appear in the typed lineage parents.",
        "state.lineage.parentStateId",
        [
          value.parentStateId,
        ],
      );
    }
  }

  if (
    value.branchId !== undefined
  ) {
    validateRequiredString(
      value.branchId,
      "state.lineage.branchId",
    );
  }

  validateStringCollection(
    value.supersedes,
    "state.lineage.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "state.lineage.supersededBy",
  );

  validateStringCollection(
    value.preservedBranchIds,
    "state.lineage.preservedBranchIds",
  );
}


/**
 * Validate cross-field state semantics.
 */
function validateStateSemantics(
  value: {
    readonly id:
      string;

    readonly status:
      StateStatus;

    readonly candidateId:
      string;

    readonly acceptance:
      StateAcceptance;

    readonly unresolved:
      StateUnresolved;

    readonly effectiveAt:
      string;

    readonly expiresAt?:
      string;

    readonly stabilizedAt:
      string;

    readonly lineage:
      StateLineage;
  },
): void {
  if (
    value.status === "stable"
    && (
      value.unresolved
        .conflicts.length > 0
      || value.unresolved
        .unknowns.length > 0
    )
  ) {
    throw stateError(
      "UNBOUNDED_STABLE_STATE",
      "A fully stable state cannot retain conflicts or unknowns.",
      "state.status",
    );
  }

  if (
    value.expiresAt !== undefined
    && Date.parse(
      value.expiresAt,
    )
    <= Date.parse(
      value.effectiveAt,
    )
  ) {
    throw stateError(
      "INVALID_STATE_EXPIRATION",
      "State expiration must occur after its effective time.",
      "state.expiresAt",
    );
  }

  if (
    value.lineage.supersedes
      .includes(
        value.id,
      )
    || value.lineage.supersededBy
      .includes(
        value.id,
      )
  ) {
    throw stateError(
      "SELF_SUPERSESSION",
      "A state cannot supersede itself.",
      "state.lineage",
    );
  }

  assertNoOverlap(
    value.lineage.supersedes,
    value.lineage.supersededBy,
    "A state cannot both supersede and be superseded by the same state.",
    "state.lineage",
  );

  if (
    value.status === "superseded"
    && value.lineage
      .supersededBy.length === 0
  ) {
    throw stateError(
      "SUPERSEDED_WITHOUT_SUCCESSOR",
      "A superseded state must identify at least one superseding state.",
      "state.lineage.supersededBy",
    );
  }

  if (
    value.status !== "superseded"
    && value.lineage
      .supersededBy.length > 0
  ) {
    throw stateError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "A state with superseding records must retain superseded status.",
      "state.status",
    );
  }

  if (
    value.lineage.parentStateId
    !== undefined
    && !value.lineage
      .supersedes
      .includes(
        value.lineage
          .parentStateId,
      )
  ) {
    throw stateError(
      "PARENT_STATE_NOT_SUPERSEDED",
      "A stabilized child state must represent its parent in supersession lineage.",
      "state.lineage.supersedes",
      [
        value.lineage
          .parentStateId,
      ],
    );
  }

  if (
    value.lineage.branchId
    !== undefined
    && value.unresolved
      .alternativeIds
      .includes(
        value.lineage
          .branchId,
      )
  ) {
    throw stateError(
      "ACTIVE_BRANCH_LISTED_AS_ALTERNATIVE",
      "The state's active branch cannot also be listed as an alternative.",
      "state.unresolved.alternativeIds",
      [
        value.lineage.branchId,
      ],
    );
  }
}


/**
 * State-record error vocabulary.
 *
 * These errors represent malformed records or broken construction.
 *
 * They do not represent:
 *
 *   - a false state;
 *   - an unacceptable state;
 *   - retained uncertainty;
 *   - an expired but valid historical state;
 *   - an OpenRisk gate;
 *   - an authority denial;
 *   - a rejected stabilization request.
 */
export type StateRecordErrorCode =
  | "INVALID_STATE_INPUT"
  | "INVALID_STATE_RECORD"
  | "INVALID_STATE_TYPE"
  | "INVALID_STATE_STATUS"
  | "INVALID_STATE_EPISTEMIC_STATUS"
  | "INVALID_STATE_REGIME"
  | "INVALID_STATE_REGIME_DIMENSION"
  | "INVALID_STATE_MEMBERS"
  | "EMPTY_STATE"
  | "OVERLAPPING_STATE_MEMBERS"
  | "INVALID_STATE_ACCEPTANCE"
  | "INVALID_STATE_ACCEPTANCE_BASIS"
  | "EMPTY_STATE_ACCEPTANCE"
  | "INVALID_STATE_ACCEPTANCE_CRITERION"
  | "INVALID_STATE_ACCEPTANCE_STATUS"
  | "REVIEW_ACCEPTANCE_WITHOUT_REVIEW"
  | "INVALID_STATE_UNRESOLVED"
  | "INVALID_STATE_LINEAGE"
  | "INVALID_STATE_PARENTS"
  | "INVALID_STATE_PARENT"
  | "INVALID_STATE_PARENT_RELATION"
  | "SELF_PARENT_STATE"
  | "PARENT_STATE_LINEAGE_MISMATCH"
  | "UNBOUNDED_STABLE_STATE"
  | "INVALID_STATE_EXPIRATION"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "PARENT_STATE_NOT_SUPERSEDED"
  | "ACTIVE_BRANCH_LISTED_AS_ALTERNATIVE"
  | "DUPLICATE_STATE_VALUE"
  | "OVERLAPPING_STATE_VALUES"
  | "INVALID_STATE_TIMESTAMP"
  | "INVALID_STATE_VALUE";


export interface StateRecordErrorOptions {
  readonly code:
    StateRecordErrorCode;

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
 * Canonical state-record failure.
 */
export class StateRecordError
  extends Error {

  readonly code:
    StateRecordErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      StateRecordErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "StateRecordError";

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
 * Construct a bounded state-record error.
 */
function stateError(
  code:
    StateRecordErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): StateRecordError {
  return new StateRecordError({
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
 * Validate a structural-name value.
 */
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
    throw stateError(
      "INVALID_STATE_VALUE",
      `${path} contains unsupported characters.`,
      path,
    );
  }
}


/**
 * Validate one string collection.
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
    throw stateError(
      "INVALID_STATE_VALUE",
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
    throw stateError(
      "INVALID_STATE_VALUE",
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
    throw stateError(
      "INVALID_STATE_TIMESTAMP",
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
    throw stateError(
      "DUPLICATE_STATE_VALUE",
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
    throw stateError(
      "OVERLAPPING_STATE_VALUES",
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
 *
 * The factory does not silently repair malformed duplicate input.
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
 * Test for an ordinary record.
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
 * Freeze ordinary state-owned values.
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
