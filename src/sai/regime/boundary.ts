/**
 * NIMMS / SAI
 * Regime-boundary evaluation.
 *
 * A RegimeBoundary declares the structural conditions under which an
 * active regime may be considered:
 *
 *   - inside its expected operating boundary;
 *   - approaching that boundary;
 *   - outside that boundary;
 *   - indeterminate because required observations are unavailable.
 *
 * Boundary evaluation compares explicit observations with explicit
 * criteria. It does not infer a transition policy.
 *
 * It records:
 *
 *   - the regime being evaluated;
 *   - the declared boundary and its criteria;
 *   - the observations supplied to evaluation;
 *   - criterion-level results;
 *   - aggregate boundary status;
 *   - attributable evidence, conflicts, and unknowns;
 *   - observer, operation, context, and temporal attribution.
 *
 * It does NOT:
 *
 *   - calculate drift;
 *   - apply a regime transition;
 *   - approve a transition;
 *   - determine whether the regime is correct;
 *   - determine whether the regime is safe;
 *   - grant authority;
 *   - classify OpenRisk;
 *   - persist the boundary or result;
 *   - manufacture missing observations;
 *   - silently coerce incomparable values.
 *
 * Core invariants:
 *
 *   boundary crossed   != transition required
 *   boundary near      != boundary crossed
 *   boundary clear     != regime correct
 *   indeterminate      != clear
 *   missing value      != zero
 *   criterion disabled != criterion satisfied
 *   evaluator result   != authority decision
 *   transition hint    != transition approval
 */

import type {
  SaiCoherenceState,
  SaiDriftState,
  SaiParadoxState,
} from "../vocabulary";

import {
  isSaiCoherenceState,
  isSaiDriftState,
  isSaiParadoxState,
} from "../vocabulary";

import type {
  SaiRegime,
  SaiRegimeDimensionValue,
} from "./regime";

import {
  assertRegime,
} from "./regime";


/**
 * Boundary discriminator.
 *
 * RegimeBoundary is structural context rather than a canonical
 * SaiRecord.
 */
export const REGIME_BOUNDARY_TYPE =
  "regime-boundary" as const;


/**
 * Boundary-result discriminator.
 */
export const REGIME_BOUNDARY_RESULT_TYPE =
  "regime-boundary-result" as const;


/**
 * Aggregate boundary status.
 *
 * `within`
 *     All enabled required criteria remain inside their boundary.
 *
 * `approaching`
 *     No required criterion is crossed, but at least one enabled
 *     criterion is within its declared warning margin.
 *
 * `crossed`
 *     At least one enabled required criterion is crossed.
 *
 * `indeterminate`
 *     No required criterion is crossed, but at least one required
 *     criterion cannot be evaluated.
 */
export const REGIME_BOUNDARY_STATUSES =
  Object.freeze([
    "within",
    "approaching",
    "crossed",
    "indeterminate",
  ] as const);


export type RegimeBoundaryStatus =
  typeof REGIME_BOUNDARY_STATUSES[number];


/**
 * Criterion-level evaluation status.
 */
export const REGIME_BOUNDARY_CRITERION_STATUSES =
  Object.freeze([
    "within",
    "approaching",
    "crossed",
    "indeterminate",
    "disabled",
  ] as const);


export type RegimeBoundaryCriterionStatus =
  typeof REGIME_BOUNDARY_CRITERION_STATUSES[number];


/**
 * Structural value types accepted by boundary evaluation.
 */
export type RegimeBoundaryValue =
  | SaiRegimeDimensionValue
  | SaiCoherenceState
  | SaiDriftState
  | SaiParadoxState;


/**
 * Source from which a criterion reads its actual value.
 *
 * `dimension`
 *     Reads a named scalar from regime.dimensions.
 *
 * `rtt`
 *     Reads the regime RTT declaration.
 *
 * `coherence`
 *     Reads the regime coherence posture.
 *
 * `drift`
 *     Reads the regime drift posture.
 *
 * `paradox`
 *     Reads the regime paradox posture.
 */
export const REGIME_BOUNDARY_SOURCES =
  Object.freeze([
    "dimension",
    "rtt",
    "coherence",
    "drift",
    "paradox",
  ] as const);


export type RegimeBoundarySource =
  typeof REGIME_BOUNDARY_SOURCES[number];


/**
 * Comparison operators supported by the deterministic evaluator.
 *
 * Ordered comparisons require finite numeric values.
 *
 * Equality and set comparisons support strings, finite numbers, and
 * booleans. Strict equality is used. Values are never coerced.
 */
export const REGIME_BOUNDARY_OPERATORS =
  Object.freeze([
    "equals",
    "not-equals",
    "greater-than",
    "greater-than-or-equal",
    "less-than",
    "less-than-or-equal",
    "one-of",
    "none-of",
  ] as const);


export type RegimeBoundaryOperator =
  typeof REGIME_BOUNDARY_OPERATORS[number];


/**
 * One explicit boundary criterion.
 *
 * Warning margins apply only to ordered numeric comparisons.
 *
 * For an upper bound:
 *
 *   less-than / less-than-or-equal
 *
 * warning begins at:
 *
 *   threshold - warningMargin
 *
 * For a lower bound:
 *
 *   greater-than / greater-than-or-equal
 *
 * warning begins at:
 *
 *   threshold + warningMargin
 */
export interface RegimeBoundaryCriterion {
  readonly id:
    string;

  readonly source:
    RegimeBoundarySource;

  /**
   * Required when source is "dimension".
   */
  readonly dimension?:
    string;

  readonly operator:
    RegimeBoundaryOperator;

  /**
   * Single comparison target.
   *
   * Required for every operator except one-of and none-of.
   */
  readonly expected?:
    RegimeBoundaryValue;

  /**
   * Comparison set.
   *
   * Required for one-of and none-of.
   */
  readonly expectedValues:
    readonly RegimeBoundaryValue[];

  /**
   * Non-negative numeric warning distance.
   *
   * Valid only for ordered numeric comparisons.
   */
  readonly warningMargin?:
    number;

  readonly required:
    boolean;

  readonly enabled:
    boolean;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Boundary attribution.
 *
 * Observer identity remains attribution rather than authority.
 */
export interface RegimeBoundaryAttribution {
  readonly observerContextId:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;
}


/**
 * Canonical immutable regime boundary.
 */
export interface RegimeBoundary {
  readonly id:
    string;

  readonly type:
    typeof REGIME_BOUNDARY_TYPE;

  readonly regimeId:
    string;

  readonly criteria:
    readonly RegimeBoundaryCriterion[];

  readonly labels:
    readonly string[];

  readonly attribution:
    RegimeBoundaryAttribution;

  readonly createdAt:
    string;

  readonly effectiveAt?:
    string;

  readonly expiresAt?:
    string;
}


/**
 * Partial criterion input accepted by the factory.
 */
export interface CreateRegimeBoundaryCriterionInput {
  readonly id:
    string;

  readonly source:
    RegimeBoundarySource;

  readonly dimension?:
    string;

  readonly operator:
    RegimeBoundaryOperator;

  readonly expected?:
    RegimeBoundaryValue;

  readonly expectedValues?:
    readonly RegimeBoundaryValue[];

  readonly warningMargin?:
    number;

  readonly required?:
    boolean;

  readonly enabled?:
    boolean;

  readonly evidenceIds?:
    readonly string[];
}


/**
 * Input accepted by createRegimeBoundary().
 */
export interface CreateRegimeBoundaryInput {
  readonly id:
    string;

  readonly regimeId:
    string;

  readonly criteria:
    readonly CreateRegimeBoundaryCriterionInput[];

  readonly labels?:
    readonly string[];

  readonly attribution:
    RegimeBoundaryAttribution;

  readonly createdAt:
    string;

  readonly effectiveAt?:
    string;

  readonly expiresAt?:
    string;
}


/**
 * Optional observations supplied independently of the regime.
 *
 * Their values override the corresponding regime values only for this
 * evaluation. The regime itself remains unchanged.
 */
export interface RegimeBoundaryObservations {
  readonly rtt?:
    boolean;

  readonly coherence?:
    SaiCoherenceState;

  readonly drift?:
    SaiDriftState;

  readonly paradox?:
    SaiParadoxState;

  readonly dimensions?:
    Readonly<
      Record<
        string,
        SaiRegimeDimensionValue
      >
    >;
}


/**
 * Result for one boundary criterion.
 */
export interface RegimeBoundaryCriterionResult {
  readonly criterionId:
    string;

  readonly status:
    RegimeBoundaryCriterionStatus;

  readonly actual?:
    RegimeBoundaryValue;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Aggregate immutable boundary result.
 */
export interface RegimeBoundaryResult {
  readonly id:
    string;

  readonly type:
    typeof REGIME_BOUNDARY_RESULT_TYPE;

  readonly boundaryId:
    string;

  readonly regimeId:
    string;

  readonly status:
    RegimeBoundaryStatus;

  readonly criterionResults:
    readonly RegimeBoundaryCriterionResult[];

  readonly crossedCriterionIds:
    readonly string[];

  readonly approachingCriterionIds:
    readonly string[];

  readonly indeterminateCriterionIds:
    readonly string[];

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  /**
   * Indicates only whether the result is structurally relevant to a
   * possible transition.
   *
   * It does not request, approve, or apply a transition.
   */
  readonly transitionRelevant:
    boolean;

  readonly evaluatedAt:
    string;

  readonly attribution:
    RegimeBoundaryAttribution;
}


/**
 * Input accepted by evaluateBoundary().
 */
export interface EvaluateBoundaryInput {
  readonly id:
    string;

  readonly boundary:
    RegimeBoundary;

  readonly regime:
    SaiRegime;

  readonly observations?:
    RegimeBoundaryObservations;

  readonly evidenceIds?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly evaluatedAt:
    string;

  readonly attribution?:
    RegimeBoundaryAttribution;
}


/**
 * Create one canonical immutable boundary declaration.
 */
export function createRegimeBoundary(
  input:
    CreateRegimeBoundaryInput,
): RegimeBoundary {
  const criteria =
    input.criteria.map(
      criterion =>
        Object.freeze({
          id:
            criterion.id,

          source:
            criterion.source,

          ...(criterion.dimension
            !== undefined
            ? {
                dimension:
                  criterion.dimension,
              }
            : {}),

          operator:
            criterion.operator,

          ...(criterion.expected
            !== undefined
            ? {
                expected:
                  criterion.expected,
              }
            : {}),

          expectedValues:
            Object.freeze([
              ...(
                criterion.expectedValues
                ?? []
              ),
            ]),

          ...(criterion.warningMargin
            !== undefined
            ? {
                warningMargin:
                  criterion.warningMargin,
              }
            : {}),

          required:
            criterion.required
            ?? true,

          enabled:
            criterion.enabled
            ?? true,

          evidenceIds:
            frozenStrings(
              criterion.evidenceIds
              ?? [],
            ),
        }),
    );

  const boundary:
    RegimeBoundary = {
      id:
        input.id,

      type:
        REGIME_BOUNDARY_TYPE,

      regimeId:
        input.regimeId,

      criteria:
        Object.freeze(
          criteria,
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

  assertRegimeBoundary(
    boundary,
  );

  return deepFreeze(
    boundary,
  );
}


/**
 * Evaluate one boundary deterministically.
 *
 * Aggregate precedence:
 *
 *   crossed
 *       >
 *   indeterminate
 *       >
 *   approaching
 *       >
 *   within
 *
 * Only required criteria influence aggregate status. Optional criteria
 * remain visible in criterionResults.
 */
export function evaluateBoundary(
  input:
    EvaluateBoundaryInput,
): RegimeBoundaryResult {
  validateEvaluationInput(
    input,
  );

  const criterionResults =
    input.boundary.criteria.map(
      criterion =>
        evaluateCriterion(
          criterion,
          input.regime,
          input.observations,
        ),
    );

  const requiredResults =
    criterionResults.filter(
      result =>
        input.boundary.criteria
          .find(
            criterion =>
              criterion.id
              === result.criterionId,
          )
          ?.required
        === true,
    );

  const status =
    deriveBoundaryStatus(
      requiredResults,
    );

  const crossedCriterionIds =
    resultIdsWithStatus(
      criterionResults,
      "crossed",
    );

  const approachingCriterionIds =
    resultIdsWithStatus(
      criterionResults,
      "approaching",
    );

  const indeterminateCriterionIds =
    resultIdsWithStatus(
      criterionResults,
      "indeterminate",
    );

  const evidenceIds =
    uniqueStrings([
      ...(input.evidenceIds
        ?? []),

      ...criterionResults.flatMap(
        result =>
          result.evidenceIds,
      ),
    ]);

  const unknowns =
    uniqueStrings(
      criterionResults.flatMap(
        result =>
          result.unknowns,
      ),
    );

  const conflicts =
    uniqueStrings([
      ...(input.conflicts
        ?? []),

      ...criterionResults.flatMap(
        result =>
          result.conflicts,
      ),
    ]);

  const result:
    RegimeBoundaryResult = {
      id:
        input.id,

      type:
        REGIME_BOUNDARY_RESULT_TYPE,

      boundaryId:
        input.boundary.id,

      regimeId:
        input.regime.id,

      status,

      criterionResults:
        Object.freeze(
          criterionResults,
        ),

      crossedCriterionIds,

      approachingCriterionIds,

      indeterminateCriterionIds,

      evidenceIds,

      unknowns,

      conflicts,

      transitionRelevant:
        status === "crossed",

      evaluatedAt:
        input.evaluatedAt,

      attribution:
        freezeAttribution(
          input.attribution
          ?? input.boundary
            .attribution,
        ),
    };

  assertRegimeBoundaryResult(
    result,
  );

  return deepFreeze(
    result,
  );
}


/**
 * Validate a boundary crossing a serialization, repository,
 * composition, or test boundary.
 */
export function assertRegimeBoundary(
  value:
    unknown,
): asserts value is RegimeBoundary {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw boundaryError(
      "INVALID_REGIME_BOUNDARY",
      "Regime boundary must be an ordinary object.",
    );
  }

  if (
    value.type
    !== REGIME_BOUNDARY_TYPE
  ) {
    throw boundaryError(
      "INVALID_REGIME_BOUNDARY_TYPE",
      "Regime boundary has an invalid type discriminator.",
      "boundary.type",
    );
  }

  validateRequiredString(
    value.id,
    "boundary.id",
  );

  validateRequiredString(
    value.regimeId,
    "boundary.regimeId",
  );

  if (
    !Array.isArray(
      value.criteria,
    )
    || value.criteria.length === 0
  ) {
    throw boundaryError(
      "EMPTY_REGIME_BOUNDARY",
      "Regime boundary requires at least one criterion.",
      "boundary.criteria",
    );
  }

  const criterionIds:
    string[] = [];

  for (
    const criterion
    of value.criteria
  ) {
    validateCriterion(
      criterion,
    );

    criterionIds.push(
      criterion.id,
    );
  }

  assertUniqueStrings(
    criterionIds,
    "boundary.criteria",
  );

  validateStringCollection(
    value.labels,
    "boundary.labels",
  );

  validateAttribution(
    value.attribution,
    "boundary.attribution",
  );

  validateTimestamp(
    value.createdAt,
    "boundary.createdAt",
  );

  if (
    value.effectiveAt
    !== undefined
  ) {
    validateTimestamp(
      value.effectiveAt,
      "boundary.effectiveAt",
    );
  }

  if (
    value.expiresAt !== undefined
  ) {
    validateTimestamp(
      value.expiresAt,
      "boundary.expiresAt",
    );
  }

  if (
    value.effectiveAt !== undefined
    && Date.parse(
      value.effectiveAt,
    )
    < Date.parse(
      value.createdAt,
    )
  ) {
    throw boundaryError(
      "BOUNDARY_EFFECTIVE_BEFORE_CREATION",
      "Boundary effective time cannot precede creation.",
      "boundary.effectiveAt",
    );
  }

  if (
    value.expiresAt !== undefined
    && Date.parse(
      value.expiresAt,
    )
    <= Date.parse(
      value.effectiveAt
      ?? value.createdAt,
    )
  ) {
    throw boundaryError(
      "INVALID_BOUNDARY_EXPIRATION",
      "Boundary expiration must follow its effective boundary.",
      "boundary.expiresAt",
    );
  }
}


/**
 * Validate an aggregate result.
 */
export function assertRegimeBoundaryResult(
  value:
    unknown,
): asserts value is RegimeBoundaryResult {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw boundaryError(
      "INVALID_BOUNDARY_RESULT",
      "Boundary result must be an ordinary object.",
    );
  }

  if (
    value.type
    !== REGIME_BOUNDARY_RESULT_TYPE
  ) {
    throw boundaryError(
      "INVALID_BOUNDARY_RESULT_TYPE",
      "Boundary result has an invalid type discriminator.",
      "boundaryResult.type",
    );
  }

  validateRequiredString(
    value.id,
    "boundaryResult.id",
  );

  validateRequiredString(
    value.boundaryId,
    "boundaryResult.boundaryId",
  );

  validateRequiredString(
    value.regimeId,
    "boundaryResult.regimeId",
  );

  if (
    !isRegimeBoundaryStatus(
      value.status,
    )
  ) {
    throw boundaryError(
      "INVALID_BOUNDARY_STATUS",
      "Boundary result has an unsupported status.",
      "boundaryResult.status",
    );
  }

  if (
    !Array.isArray(
      value.criterionResults,
    )
  ) {
    throw boundaryError(
      "INVALID_BOUNDARY_CRITERION_RESULTS",
      "Boundary criterion results must be an array.",
      "boundaryResult.criterionResults",
    );
  }

  for (
    const result
    of value.criterionResults
  ) {
    validateCriterionResult(
      result,
    );
  }

  validateStringCollection(
    value.crossedCriterionIds,
    "boundaryResult.crossedCriterionIds",
  );

  validateStringCollection(
    value.approachingCriterionIds,
    "boundaryResult.approachingCriterionIds",
  );

  validateStringCollection(
    value.indeterminateCriterionIds,
    "boundaryResult.indeterminateCriterionIds",
  );

  validateStringCollection(
    value.evidenceIds,
    "boundaryResult.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "boundaryResult.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "boundaryResult.conflicts",
  );

  if (
    typeof value.transitionRelevant
    !== "boolean"
  ) {
    throw boundaryError(
      "INVALID_BOUNDARY_TRANSITION_RELEVANCE",
      "Boundary transition relevance must be boolean.",
      "boundaryResult.transitionRelevant",
    );
  }

  validateTimestamp(
    value.evaluatedAt,
    "boundaryResult.evaluatedAt",
  );

  validateAttribution(
    value.attribution,
    "boundaryResult.attribution",
  );

  if (
    value.transitionRelevant
    !== (
      value.status
      === "crossed"
    )
  ) {
    throw boundaryError(
      "BOUNDARY_TRANSITION_RELEVANCE_MISMATCH",
      "Transition relevance must correspond to crossed boundary status.",
      "boundaryResult.transitionRelevant",
    );
  }
}


/**
 * Non-throwing guards.
 */
export function isRegimeBoundary(
  value:
    unknown,
): value is RegimeBoundary {
  try {
    assertRegimeBoundary(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


export function isRegimeBoundaryResult(
  value:
    unknown,
): value is RegimeBoundaryResult {
  try {
    assertRegimeBoundaryResult(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


export function isRegimeBoundaryStatus(
  value:
    unknown,
): value is RegimeBoundaryStatus {
  return includesString(
    REGIME_BOUNDARY_STATUSES,
    value,
  );
}


export function isRegimeBoundaryCriterionStatus(
  value:
    unknown,
): value is RegimeBoundaryCriterionStatus {
  return includesString(
    REGIME_BOUNDARY_CRITERION_STATUSES,
    value,
  );
}


export function isRegimeBoundarySource(
  value:
    unknown,
): value is RegimeBoundarySource {
  return includesString(
    REGIME_BOUNDARY_SOURCES,
    value,
  );
}


export function isRegimeBoundaryOperator(
  value:
    unknown,
): value is RegimeBoundaryOperator {
  return includesString(
    REGIME_BOUNDARY_OPERATORS,
    value,
  );
}


/**
 * Derive aggregate status from required criterion results.
 */
export function deriveBoundaryStatus(
  results:
    readonly RegimeBoundaryCriterionResult[],
): RegimeBoundaryStatus {
  if (
    results.some(
      result =>
        result.status === "crossed",
    )
  ) {
    return "crossed";
  }

  if (
    results.some(
      result =>
        result.status
        === "indeterminate",
    )
  ) {
    return "indeterminate";
  }

  if (
    results.some(
      result =>
        result.status
        === "approaching",
    )
  ) {
    return "approaching";
  }

  return "within";
}


/**
 * Validate evaluation input.
 */
function validateEvaluationInput(
  input:
    EvaluateBoundaryInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw boundaryError(
      "INVALID_BOUNDARY_EVALUATION_INPUT",
      "Boundary evaluation input must be an ordinary object.",
    );
  }

  validateRequiredString(
    input.id,
    "boundaryEvaluation.id",
  );

  assertRegimeBoundary(
    input.boundary,
  );

  assertRegime(
    input.regime,
  );

  if (
    input.regime.state !== "active"
  ) {
    throw boundaryError(
      "BOUNDARY_EVALUATES_INACTIVE_REGIME",
      "Boundary evaluation requires an active regime.",
      "boundaryEvaluation.regime.state",
      [
        input.regime.id,
      ],
    );
  }

  if (
    input.boundary.regimeId
    !== input.regime.id
  ) {
    throw boundaryError(
      "BOUNDARY_REGIME_MISMATCH",
      "Boundary does not belong to the supplied regime.",
      "boundaryEvaluation.boundary.regimeId",
    );
  }

  validateTimestamp(
    input.evaluatedAt,
    "boundaryEvaluation.evaluatedAt",
  );

  const effectiveAt =
    input.boundary.effectiveAt
    ?? input.boundary.createdAt;

  if (
    Date.parse(
      input.evaluatedAt,
    )
    < Date.parse(
      effectiveAt,
    )
  ) {
    throw boundaryError(
      "BOUNDARY_EVALUATED_BEFORE_EFFECTIVE_TIME",
      "Boundary cannot be evaluated before it becomes effective.",
      "boundaryEvaluation.evaluatedAt",
    );
  }

  if (
    input.boundary.expiresAt
    !== undefined
    && Date.parse(
      input.evaluatedAt,
    )
    >= Date.parse(
      input.boundary.expiresAt,
    )
  ) {
    throw boundaryError(
      "EXPIRED_BOUNDARY_EVALUATED",
      "An expired boundary cannot be evaluated as current.",
      "boundaryEvaluation.evaluatedAt",
    );
  }

  if (
    input.observations
    !== undefined
  ) {
    validateObservations(
      input.observations,
    );
  }

  validateStringCollection(
    input.evidenceIds
    ?? [],
    "boundaryEvaluation.evidenceIds",
  );

  validateStringCollection(
    input.conflicts
    ?? [],
    "boundaryEvaluation.conflicts",
  );

  if (
    input.attribution
    !== undefined
  ) {
    validateAttribution(
      input.attribution,
      "boundaryEvaluation.attribution",
    );
  }
}


/**
 * Evaluate one criterion.
 */
function evaluateCriterion(
  criterion:
    RegimeBoundaryCriterion,

  regime:
    SaiRegime,

  observations:
    RegimeBoundaryObservations
    | undefined,
): RegimeBoundaryCriterionResult {
  if (
    !criterion.enabled
  ) {
    return Object.freeze({
      criterionId:
        criterion.id,

      status:
        "disabled" as const,

      evidenceIds:
        criterion.evidenceIds,

      unknowns:
        Object.freeze([]),

      conflicts:
        Object.freeze([]),
    });
  }

  const actual =
    readBoundaryValue(
      criterion,
      regime,
      observations,
    );

  if (
    actual === undefined
  ) {
    return Object.freeze({
      criterionId:
        criterion.id,

      status:
        "indeterminate"
        as const,

      evidenceIds:
        criterion.evidenceIds,

      unknowns:
        Object.freeze([
          criterion.source
          === "dimension"
            ? `missing:${criterion.dimension}`
            : `missing:${criterion.source}`,
        ]),

      conflicts:
        Object.freeze([]),
    });
  }

  const crossed =
    compareBoundaryValue(
      actual,
      criterion,
    );

  const approaching =
    !crossed
    && isApproachingBoundary(
      actual,
      criterion,
    );

  return Object.freeze({
    criterionId:
      criterion.id,

    status:
      crossed
        ? "crossed"
        : approaching
          ? "approaching"
          : "within",

    actual,

    evidenceIds:
      criterion.evidenceIds,

    unknowns:
      Object.freeze([]),

    conflicts:
      crossed
        ? Object.freeze([
            criterion.id,
          ])
        : Object.freeze([]),
  });
}


/**
 * Read the actual criterion value.
 *
 * Explicit observations take precedence over the regime snapshot for
 * this evaluation only.
 */
function readBoundaryValue(
  criterion:
    RegimeBoundaryCriterion,

  regime:
    SaiRegime,

  observations:
    RegimeBoundaryObservations
    | undefined,
): RegimeBoundaryValue
  | undefined {
  switch (
    criterion.source
  ) {
    case "rtt":
      return observations?.rtt
        ?? regime.rtt;

    case "coherence":
      return observations
        ?.coherence
        ?? regime.coherence;

    case "drift":
      return observations?.drift
        ?? regime.drift;

    case "paradox":
      return observations
        ?.paradox
        ?? regime.paradox;

    case "dimension": {
      const name =
        criterion.dimension;

      if (
        name === undefined
      ) {
        return undefined;
      }

      if (
        observations?.dimensions
        !== undefined
        && Object.prototype
          .hasOwnProperty
          .call(
            observations.dimensions,
            name,
          )
      ) {
        return observations
          .dimensions[name];
      }

      return regime.dimensions[
        name
      ];
    }
  }
}


/**
 * Return whether the declared crossing condition is true.
 */
function compareBoundaryValue(
  actual:
    RegimeBoundaryValue,

  criterion:
    RegimeBoundaryCriterion,
): boolean {
  switch (
    criterion.operator
  ) {
    case "equals":
      return actual
        === criterion.expected;

    case "not-equals":
      return actual
        !== criterion.expected;

    case "one-of":
      return criterion.expectedValues
        .includes(
          actual,
        );

    case "none-of":
      return !criterion.expectedValues
        .includes(
          actual,
        );

    case "greater-than":
      return numericCompare(
        actual,
        criterion.expected,
        (
          left,
          right,
        ) => left > right,
      );

    case "greater-than-or-equal":
      return numericCompare(
        actual,
        criterion.expected,
        (
          left,
          right,
        ) => left >= right,
      );

    case "less-than":
      return numericCompare(
        actual,
        criterion.expected,
        (
          left,
          right,
        ) => left < right,
      );

    case "less-than-or-equal":
      return numericCompare(
        actual,
        criterion.expected,
        (
          left,
          right,
        ) => left <= right,
      );
  }
}


/**
 * Determine whether a numeric value is approaching an ordered boundary.
 */
function isApproachingBoundary(
  actual:
    RegimeBoundaryValue,

  criterion:
    RegimeBoundaryCriterion,
): boolean {
  if (
    criterion.warningMargin
    === undefined
    || typeof actual !== "number"
    || typeof criterion.expected
      !== "number"
  ) {
    return false;
  }

  switch (
    criterion.operator
  ) {
    case "greater-than":
    case "greater-than-or-equal":
      return actual
        >= criterion.expected
          - criterion.warningMargin;

    case "less-than":
    case "less-than-or-equal":
      return actual
        <= criterion.expected
          + criterion.warningMargin;

    default:
      return false;
  }
}


/**
 * Apply one finite-number comparison without coercion.
 */
function numericCompare(
  actual:
    RegimeBoundaryValue,

  expected:
    RegimeBoundaryValue
    | undefined,

  compare:
    (
      left:
        number,

      right:
        number,
    ) => boolean,
): boolean {
  return (
    typeof actual === "number"
    && Number.isFinite(
      actual,
    )
    && typeof expected
      === "number"
    && Number.isFinite(
      expected,
    )
    && compare(
      actual,
      expected,
    )
  );
}


/**
 * Validate one boundary criterion.
 */
function validateCriterion(
  value:
    unknown,
): asserts value is RegimeBoundaryCriterion {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw boundaryError(
      "INVALID_BOUNDARY_CRITERION",
      "Boundary criterion must be an ordinary object.",
      "boundary.criteria",
    );
  }

  validateRequiredString(
    value.id,
    "boundary.criteria.id",
  );

  if (
    !isRegimeBoundarySource(
      value.source,
    )
  ) {
    throw boundaryError(
      "INVALID_BOUNDARY_SOURCE",
      "Boundary criterion has an unsupported source.",
      "boundary.criteria.source",
    );
  }

  if (
    value.source === "dimension"
  ) {
    validateStructuralName(
      value.dimension,
      "boundary.criteria.dimension",
    );
  } else if (
    value.dimension !== undefined
  ) {
    throw boundaryError(
      "UNEXPECTED_BOUNDARY_DIMENSION",
      "Only a dimension criterion may declare a dimension name.",
      "boundary.criteria.dimension",
    );
  }

  if (
    !isRegimeBoundaryOperator(
      value.operator,
    )
  ) {
    throw boundaryError(
      "INVALID_BOUNDARY_OPERATOR",
      "Boundary criterion has an unsupported operator.",
      "boundary.criteria.operator",
    );
  }

  validateBoundaryTarget(
    value as unknown as
      RegimeBoundaryCriterion,
  );

  if (
    typeof value.required
    !== "boolean"
    || typeof value.enabled
      !== "boolean"
  ) {
    throw boundaryError(
      "INVALID_BOUNDARY_CRITERION",
      "Boundary criterion flags must be boolean.",
      "boundary.criteria",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "boundary.criteria.evidenceIds",
  );
}


/**
 * Validate operator-specific target structure.
 */
function validateBoundaryTarget(
  criterion:
    RegimeBoundaryCriterion,
): void {
  const setOperator =
    criterion.operator === "one-of"
    || criterion.operator
    === "none-of";

  if (
    setOperator
  ) {
    if (
      criterion.expected
      !== undefined
      || criterion.expectedValues
        .length === 0
    ) {
      throw boundaryError(
        "INVALID_BOUNDARY_TARGET",
        "Set comparison requires nonempty expectedValues and no single expected value.",
        "boundary.criteria",
        [
          criterion.id,
        ],
      );
    }
  } else {
    if (
      criterion.expected
      === undefined
      || criterion.expectedValues
        .length > 0
    ) {
      throw boundaryError(
        "INVALID_BOUNDARY_TARGET",
        "Single-value comparison requires expected and no expectedValues.",
        "boundary.criteria",
        [
          criterion.id,
        ],
      );
    }

    validateBoundaryValue(
      criterion.expected,
      "boundary.criteria.expected",
    );
  }

  for (
    const value
    of criterion.expectedValues
  ) {
    validateBoundaryValue(
      value,
      "boundary.criteria.expectedValues",
    );
  }

  const ordered =
    criterion.operator
      .startsWith(
        "greater-than",
      )
    || criterion.operator
      .startsWith(
        "less-than",
      );

  if (
    ordered
    && typeof criterion.expected
      !== "number"
  ) {
    throw boundaryError(
      "NONNUMERIC_ORDERED_BOUNDARY",
      "Ordered boundary comparison requires a numeric target.",
      "boundary.criteria.expected",
      [
        criterion.id,
      ],
    );
  }

  if (
    criterion.warningMargin
    !== undefined
  ) {
    if (
      !ordered
      || !Number.isFinite(
        criterion.warningMargin,
      )
      || criterion.warningMargin < 0
    ) {
      throw boundaryError(
        "INVALID_BOUNDARY_WARNING_MARGIN",
        "Warning margin requires a non-negative ordered numeric comparison.",
        "boundary.criteria.warningMargin",
        [
          criterion.id,
        ],
      );
    }
  }
}


/**
 * Validate optional observation overrides.
 */
function validateObservations(
  value:
    unknown,
): asserts value is RegimeBoundaryObservations {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw boundaryError(
      "INVALID_BOUNDARY_OBSERVATIONS",
      "Boundary observations must be an ordinary object.",
      "boundaryEvaluation.observations",
    );
  }

  if (
    value.rtt !== undefined
    && typeof value.rtt
    !== "boolean"
  ) {
    throw boundaryError(
      "INVALID_BOUNDARY_OBSERVATION",
      "Observed RTT value must be boolean.",
      "boundaryEvaluation.observations.rtt",
    );
  }

  if (
    value.coherence !== undefined
    && !isSaiCoherenceState(
      value.coherence,
    )
  ) {
    throw boundaryError(
      "INVALID_BOUNDARY_OBSERVATION",
      "Observed coherence value is unsupported.",
      "boundaryEvaluation.observations.coherence",
    );
  }

  if (
    value.drift !== undefined
    && !isSaiDriftState(
      value.drift,
    )
  ) {
    throw boundaryError(
      "INVALID_BOUNDARY_OBSERVATION",
      "Observed drift value is unsupported.",
      "boundaryEvaluation.observations.drift",
    );
  }

  if (
    value.paradox !== undefined
    && !isSaiParadoxState(
      value.paradox,
    )
  ) {
    throw boundaryError(
      "INVALID_BOUNDARY_OBSERVATION",
      "Observed paradox value is unsupported.",
      "boundaryEvaluation.observations.paradox",
    );
  }

  if (
    value.dimensions !== undefined
  ) {
    if (
      !isOrdinaryRecord(
        value.dimensions,
      )
    ) {
      throw boundaryError(
        "INVALID_BOUNDARY_OBSERVATIONS",
        "Observed dimensions must be an ordinary object.",
        "boundaryEvaluation.observations.dimensions",
      );
    }

    for (
      const [
        name,
        observation,
      ]
      of Object.entries(
        value.dimensions,
      )
    ) {
      validateStructuralName(
        name,
        "boundary observation dimension",
      );

      validateBoundaryValue(
        observation,
        `boundaryEvaluation.observations.dimensions.${name}`,
      );
    }
  }
}


/**
 * Validate attribution.
 */
function validateAttribution(
  value:
    unknown,

  path:
    string,
): asserts value is RegimeBoundaryAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw boundaryError(
      "INVALID_BOUNDARY_ATTRIBUTION",
      "Boundary attribution must be an ordinary object.",
      path,
    );
  }

  validateRequiredString(
    value.observerContextId,
    `${path}.observerContextId`,
  );

  if (
    value.operationId !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      `${path}.operationId`,
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      `${path}.contextId`,
    );
  }
}


/**
 * Validate a criterion result.
 */
function validateCriterionResult(
  value:
    unknown,
): asserts value is RegimeBoundaryCriterionResult {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw boundaryError(
      "INVALID_BOUNDARY_CRITERION_RESULT",
      "Boundary criterion result must be an ordinary object.",
      "boundaryResult.criterionResults",
    );
  }

  validateRequiredString(
    value.criterionId,
    "boundaryResult.criterionResults.criterionId",
  );

  if (
    !isRegimeBoundaryCriterionStatus(
      value.status,
    )
  ) {
    throw boundaryError(
      "INVALID_BOUNDARY_CRITERION_STATUS",
      "Boundary criterion result has an unsupported status.",
      "boundaryResult.criterionResults.status",
    );
  }

  if (
    value.actual !== undefined
  ) {
    validateBoundaryValue(
      value.actual,
      "boundaryResult.criterionResults.actual",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "boundaryResult.criterionResults.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "boundaryResult.criterionResults.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "boundaryResult.criterionResults.conflicts",
  );
}


/**
 * Validate one scalar boundary value.
 */
function validateBoundaryValue(
  value:
    unknown,

  path:
    string,
): asserts value is RegimeBoundaryValue {
  if (
    typeof value !== "string"
    && typeof value !== "number"
    && typeof value !== "boolean"
  ) {
    throw boundaryError(
      "INVALID_BOUNDARY_VALUE",
      `${path} must be a string, finite number, or boolean.`,
      path,
    );
  }

  if (
    typeof value === "number"
    && !Number.isFinite(
      value,
    )
  ) {
    throw boundaryError(
      "INVALID_BOUNDARY_VALUE",
      `${path} must be finite.`,
      path,
    );
  }

  if (
    typeof value === "string"
    && value.trim().length === 0
  ) {
    throw boundaryError(
      "INVALID_BOUNDARY_VALUE",
      `${path} cannot be empty.`,
      path,
    );
  }
}


/**
 * Freeze attribution.
 */
function freezeAttribution(
  value:
    RegimeBoundaryAttribution,
): RegimeBoundaryAttribution {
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
 * Return criterion IDs carrying one status.
 */
function resultIdsWithStatus(
  results:
    readonly RegimeBoundaryCriterionResult[],

  status:
    RegimeBoundaryCriterionStatus,
): readonly string[] {
  return Object.freeze(
    results
      .filter(
        result =>
          result.status === status,
      )
      .map(
        result =>
          result.criterionId,
      ),
  );
}


/**
 * Boundary error vocabulary.
 *
 * These failures represent malformed boundary structure or impossible
 * evaluation structure.
 *
 * They do not mean:
 *
 *   - the regime is wrong;
 *   - a transition is required;
 *   - a crossed boundary is unsafe;
 *   - authority was denied;
 *   - OpenRisk gated execution.
 */
export type RegimeBoundaryErrorCode =
  | "INVALID_REGIME_BOUNDARY"
  | "INVALID_REGIME_BOUNDARY_TYPE"
  | "EMPTY_REGIME_BOUNDARY"
  | "INVALID_BOUNDARY_CRITERION"
  | "INVALID_BOUNDARY_SOURCE"
  | "UNEXPECTED_BOUNDARY_DIMENSION"
  | "INVALID_BOUNDARY_OPERATOR"
  | "INVALID_BOUNDARY_TARGET"
  | "NONNUMERIC_ORDERED_BOUNDARY"
  | "INVALID_BOUNDARY_WARNING_MARGIN"
  | "BOUNDARY_EFFECTIVE_BEFORE_CREATION"
  | "INVALID_BOUNDARY_EXPIRATION"
  | "INVALID_BOUNDARY_EVALUATION_INPUT"
  | "BOUNDARY_EVALUATES_INACTIVE_REGIME"
  | "BOUNDARY_REGIME_MISMATCH"
  | "BOUNDARY_EVALUATED_BEFORE_EFFECTIVE_TIME"
  | "EXPIRED_BOUNDARY_EVALUATED"
  | "INVALID_BOUNDARY_OBSERVATIONS"
  | "INVALID_BOUNDARY_OBSERVATION"
  | "INVALID_BOUNDARY_ATTRIBUTION"
  | "INVALID_BOUNDARY_RESULT"
  | "INVALID_BOUNDARY_RESULT_TYPE"
  | "INVALID_BOUNDARY_STATUS"
  | "INVALID_BOUNDARY_CRITERION_RESULTS"
  | "INVALID_BOUNDARY_CRITERION_RESULT"
  | "INVALID_BOUNDARY_CRITERION_STATUS"
  | "INVALID_BOUNDARY_TRANSITION_RELEVANCE"
  | "BOUNDARY_TRANSITION_RELEVANCE_MISMATCH"
  | "INVALID_BOUNDARY_VALUE"
  | "INVALID_BOUNDARY_TIMESTAMP"
  | "DUPLICATE_BOUNDARY_VALUE";


export interface RegimeBoundaryErrorOptions {
  readonly code:
    RegimeBoundaryErrorCode;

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
 * Canonical boundary structural failure.
 */
export class RegimeBoundaryError
  extends Error {

  readonly code:
    RegimeBoundaryErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      RegimeBoundaryErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "RegimeBoundaryError";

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
 * Construct a bounded boundary error.
 */
function boundaryError(
  code:
    RegimeBoundaryErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): RegimeBoundaryError {
  return new RegimeBoundaryError({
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
 * Validate structural-name syntax.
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
    throw boundaryError(
      "INVALID_BOUNDARY_VALUE",
      `${path} contains unsupported characters.`,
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
    throw boundaryError(
      "INVALID_BOUNDARY_VALUE",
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
    throw boundaryError(
      "INVALID_BOUNDARY_VALUE",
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
    throw boundaryError(
      "INVALID_BOUNDARY_TIMESTAMP",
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
    throw boundaryError(
      "DUPLICATE_BOUNDARY_VALUE",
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
 * Return one immutable, de-duplicated collection.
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
 * Copy and freeze a validated collection.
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
 * Freeze ordinary boundary-owned values.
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
