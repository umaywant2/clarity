/**
 * NIMMS / SAI
 * Regime drift classification.
 *
 * Drift describes attributable structural change relative to an
 * explicit baseline regime.
 *
 * It compares:
 *
 *   baseline regime
 *       +
 *   current structural observation
 *       +
 *   explicit drift tolerances
 *       ↓
 *   DriftAssessment
 *
 * Drift may be classified as:
 *
 *   - bounded;
 *   - unbounded;
 *   - unknown.
 *
 * Drift assessment records:
 *
 *   - the baseline regime;
 *   - the current observed posture;
 *   - field-level and dimension-level changes;
 *   - configured tolerances;
 *   - bounded, unbounded, and unknown change identifiers;
 *   - attributable evidence, conflicts, and unknowns;
 *   - temporal and observer attribution;
 *   - whether the result may be relevant to a later transition.
 *
 * It does NOT:
 *
 *   - mutate the regime;
 *   - create a new regime;
 *   - request a transition;
 *   - approve or apply a transition;
 *   - evaluate a boundary declaration;
 *   - determine whether drift is safe;
 *   - determine whether the regime is correct;
 *   - infer missing values as zero;
 *   - coerce incomparable values;
 *   - grant authority;
 *   - classify OpenRisk;
 *   - persist the assessment.
 *
 * Core invariants:
 *
 *   change observed      != drift unbounded
 *   drift bounded        != no change
 *   drift unbounded      != transition required
 *   drift unknown        != drift absent
 *   missing value        != zero
 *   categorical change   != numeric distance
 *   tolerance exceeded   != unsafe
 *   transition relevant  != transition approved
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
  SaiRegimeDimensions,
} from "./regime";

import {
  assertRegime,
} from "./regime";


/**
 * Drift-assessment discriminator.
 *
 * DriftAssessment is regime context rather than a canonical SaiRecord.
 */
export const DRIFT_ASSESSMENT_TYPE =
  "drift-assessment" as const;


/**
 * Public drift classification.
 *
 * This aliases the canonical vocabulary rather than creating another
 * lexical source of truth.
 */
export type DriftClassification =
  SaiDriftState;


/**
 * Public drift-state alias expected by the top-level SAI boundary.
 */
export type DriftState =
  DriftClassification;


/**
 * Drift-change classification.
 *
 * `unchanged`
 *     Current value equals the baseline value.
 *
 * `bounded`
 *     Value changed within the declared tolerance.
 *
 * `unbounded`
 *     Value changed beyond the declared tolerance or an explicitly
 *     unbounded categorical change was observed.
 *
 * `unknown`
 *     Required comparison structure is unavailable or incomparable.
 *
 * `added`
 *     A dimension absent from the baseline is now present and its policy
 *     permits bounded addition.
 *
 * `removed`
 *     A baseline dimension is absent from the current observation and
 *     its policy permits bounded removal.
 *
 * `ignored`
 *     The dimension is explicitly outside drift aggregation.
 */
export const DRIFT_CHANGE_STATES =
  Object.freeze([
    "unchanged",
    "bounded",
    "unbounded",
    "unknown",
    "added",
    "removed",
    "ignored",
  ] as const);


export type DriftChangeState =
  typeof DRIFT_CHANGE_STATES[number];


/**
 * Sources evaluated for drift.
 */
export const DRIFT_SOURCES =
  Object.freeze([
    "rtt",
    "coherence",
    "drift",
    "paradox",
    "dimension",
  ] as const);


export type DriftSource =
  typeof DRIFT_SOURCES[number];


/**
 * Policy for categorical structural change.
 *
 * `bounded`
 *     A change is permitted inside the declared drift envelope.
 *
 * `unbounded`
 *     Any change is classified as unbounded.
 *
 * `unknown`
 *     A change cannot be classified without additional interpretation.
 *
 * `ignore`
 *     The field is recorded but excluded from aggregate classification.
 */
export const CATEGORICAL_DRIFT_POLICIES =
  Object.freeze([
    "bounded",
    "unbounded",
    "unknown",
    "ignore",
  ] as const);


export type CategoricalDriftPolicy =
  typeof CATEGORICAL_DRIFT_POLICIES[number];


/**
 * Policy for dimension presence changes.
 */
export const DIMENSION_PRESENCE_POLICIES =
  Object.freeze([
    "bounded",
    "unbounded",
    "unknown",
    "ignore",
  ] as const);


export type DimensionPresencePolicy =
  typeof DIMENSION_PRESENCE_POLICIES[number];


/**
 * Numeric drift tolerance.
 *
 * At least one of absolute or relative must be supplied.
 *
 * When both are supplied, a numeric change is bounded when it satisfies
 * either tolerance. This avoids classifying small changes near zero as
 * unbounded merely because relative change is large.
 */
export interface NumericDriftTolerance {
  readonly absolute?:
    number;

  /**
   * Non-negative ratio.
   *
   * Example:
   *
   *   0.1 = ten percent relative change.
   */
  readonly relative?:
    number;
}


/**
 * Per-dimension drift policy.
 *
 * `numeric`
 *     Applied when baseline and current values are finite numbers.
 *
 * `categorical`
 *     Applied when comparable scalar values differ and no numeric
 *     comparison is available.
 *
 * `onAdded`
 *     Applied when the dimension is absent from the baseline.
 *
 * `onRemoved`
 *     Applied when the dimension is absent from the current structure.
 *
 * `required`
 *     Missing current structure becomes unknown regardless of onRemoved.
 *
 * `enabled`
 *     Disabled dimensions remain visible as ignored results.
 */
export interface DimensionDriftPolicy {
  readonly name:
    string;

  readonly numeric?:
    NumericDriftTolerance;

  readonly categorical:
    CategoricalDriftPolicy;

  readonly onAdded:
    DimensionPresencePolicy;

  readonly onRemoved:
    DimensionPresencePolicy;

  readonly required:
    boolean;

  readonly enabled:
    boolean;
}


/**
 * Partial dimension policy accepted by classifyDrift().
 */
export interface CreateDimensionDriftPolicyInput {
  readonly name:
    string;

  readonly numeric?:
    NumericDriftTolerance;

  readonly categorical?:
    CategoricalDriftPolicy;

  readonly onAdded?:
    DimensionPresencePolicy;

  readonly onRemoved?:
    DimensionPresencePolicy;

  readonly required?:
    boolean;

  readonly enabled?:
    boolean;
}


/**
 * Drift classification policy.
 *
 * Core regime fields are categorical because their values are symbolic.
 *
 * Dimension policy is explicit. Dimensions without a declared policy
 * use defaultDimensionPolicy.
 */
export interface DriftPolicy {
  readonly rtt:
    CategoricalDriftPolicy;

  readonly coherence:
    CategoricalDriftPolicy;

  readonly drift:
    CategoricalDriftPolicy;

  readonly paradox:
    CategoricalDriftPolicy;

  readonly dimensions:
    readonly DimensionDriftPolicy[];

  readonly defaultDimensionPolicy:
    Omit<
      DimensionDriftPolicy,
      "name"
    >;

  /**
   * Whether dimensions absent from both explicit policy and current
   * observation remain outside assessment.
   */
  readonly assessUndeclaredDimensions:
    boolean;
}


/**
 * Partial policy accepted by classifyDrift().
 */
export interface CreateDriftPolicyInput {
  readonly rtt?:
    CategoricalDriftPolicy;

  readonly coherence?:
    CategoricalDriftPolicy;

  readonly drift?:
    CategoricalDriftPolicy;

  readonly paradox?:
    CategoricalDriftPolicy;

  readonly dimensions?:
    readonly CreateDimensionDriftPolicyInput[];

  readonly defaultDimensionPolicy?:
    Partial<
      Omit<
        DimensionDriftPolicy,
        "name"
      >
    >;

  readonly assessUndeclaredDimensions?:
    boolean;
}


/**
 * Current structure supplied independently of the baseline regime.
 *
 * Missing core fields fall back to the baseline because partial current
 * observation means "no replacement observation supplied."
 *
 * Dimension handling is stricter:
 *
 *   - when dimensions is omitted, baseline dimensions remain current;
 *   - when dimensions is supplied, it represents the complete observed
 *     current dimension map;
 *   - a missing required dimension becomes unknown;
 *   - a missing optional dimension follows its onRemoved policy.
 */
export interface DriftObservation {
  readonly rtt?:
    boolean;

  readonly coherence?:
    SaiCoherenceState;

  readonly drift?:
    SaiDriftState;

  readonly paradox?:
    SaiParadoxState;

  readonly dimensions?:
    SaiRegimeDimensions;
}


/**
 * Attribution retained by drift assessment.
 *
 * Observer identity remains attribution rather than authority.
 */
export interface DriftAttribution {
  readonly observerContextId:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;
}


/**
 * One field or dimension drift result.
 */
export interface DriftChange {
  readonly id:
    string;

  readonly source:
    DriftSource;

  readonly dimension?:
    string;

  readonly state:
    DriftChangeState;

  readonly baseline?:
    SaiRegimeDimensionValue;

  readonly current?:
    SaiRegimeDimensionValue;

  /**
   * Signed numeric change:
   *
   *   current - baseline
   */
  readonly absoluteDelta?:
    number;

  /**
   * Absolute relative change:
   *
   *   abs(current - baseline) / abs(baseline)
   *
   * Omitted when baseline is zero.
   */
  readonly relativeDelta?:
    number;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Canonical immutable drift assessment.
 */
export interface DriftAssessment {
  readonly id:
    string;

  readonly type:
    typeof DRIFT_ASSESSMENT_TYPE;

  readonly regimeId:
    string;

  readonly classification:
    DriftClassification;

  /**
   * Alias retained for direct projection into regime posture.
   */
  readonly state:
    DriftState;

  readonly changes:
    readonly DriftChange[];

  readonly changedIds:
    readonly string[];

  readonly boundedIds:
    readonly string[];

  readonly unboundedIds:
    readonly string[];

  readonly unknownIds:
    readonly string[];

  readonly ignoredIds:
    readonly string[];

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  /**
   * True only when aggregate drift is unbounded.
   *
   * This does not request, approve, or apply a transition.
   */
  readonly transitionRelevant:
    boolean;

  readonly assessedAt:
    string;

  readonly attribution:
    DriftAttribution;
}


/**
 * Input accepted by classifyDrift().
 */
export interface ClassifyDriftInput {
  readonly id:
    string;

  readonly baseline:
    SaiRegime;

  readonly current:
    DriftObservation;

  readonly policy?:
    CreateDriftPolicyInput;

  readonly evidenceIds?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly assessedAt:
    string;

  readonly attribution:
    DriftAttribution;
}


/**
 * Classify drift relative to one complete active baseline regime.
 *
 * Aggregate precedence:
 *
 *   unbounded
 *       >
 *   unknown
 *       >
 *   bounded
 *
 * A result with only unchanged or ignored fields is bounded. Bounded
 * therefore means "inside the declared drift envelope," not
 * necessarily "changed."
 */
export function classifyDrift(
  input:
    ClassifyDriftInput,
): DriftAssessment {
  validateClassificationInput(
    input,
  );

  const policy =
    normalizePolicy(
      input.policy
      ?? {},
  );

  const changes:
    DriftChange[] = [
      classifyCategoricalChange(
        "rtt",
        input.baseline.rtt,
        input.current.rtt
        ?? input.baseline.rtt,
        policy.rtt,
      ),

      classifyCategoricalChange(
        "coherence",
        input.baseline.coherence,
        input.current.coherence
        ?? input.baseline.coherence,
        policy.coherence,
      ),

      classifyCategoricalChange(
        "drift",
        input.baseline.drift,
        input.current.drift
        ?? input.baseline.drift,
        policy.drift,
      ),

      classifyCategoricalChange(
        "paradox",
        input.baseline.paradox,
        input.current.paradox
        ?? input.baseline.paradox,
        policy.paradox,
      ),

      ...classifyDimensionChanges(
        input.baseline,
        input.current,
        policy,
      ),
    ];

  const classification =
    deriveDriftClassification(
      changes,
    );

  const changedIds =
    changeIdsWhere(
      changes,
      change =>
        change.state
        !== "unchanged"
        && change.state
        !== "ignored",
    );

  const boundedIds =
    changeIdsWhere(
      changes,
      change =>
        change.state === "bounded"
        || change.state === "added"
        || change.state === "removed",
    );

  const unboundedIds =
    changeIdsWhere(
      changes,
      change =>
        change.state
        === "unbounded",
    );

  const unknownIds =
    changeIdsWhere(
      changes,
      change =>
        change.state === "unknown",
    );

  const ignoredIds =
    changeIdsWhere(
      changes,
      change =>
        change.state === "ignored",
    );

  const evidenceIds =
    uniqueStrings([
      ...(input.evidenceIds
        ?? []),

      ...changes.flatMap(
        change =>
          change.evidenceIds,
      ),
    ]);

  const unknowns =
    uniqueStrings(
      changes.flatMap(
        change =>
          change.unknowns,
      ),
    );

  const conflicts =
    uniqueStrings([
      ...(input.conflicts
        ?? []),

      ...changes.flatMap(
        change =>
          change.conflicts,
      ),
    ]);

  const assessment:
    DriftAssessment = {
      id:
        input.id,

      type:
        DRIFT_ASSESSMENT_TYPE,

      regimeId:
        input.baseline.id,

      classification,

      state:
        classification,

      changes:
        Object.freeze(
          changes,
        ),

      changedIds,

      boundedIds,

      unboundedIds,

      unknownIds,

      ignoredIds,

      evidenceIds,

      unknowns,

      conflicts,

      transitionRelevant:
        classification
        === "unbounded",

      assessedAt:
        input.assessedAt,

      attribution:
        freezeAttribution(
          input.attribution,
        ),
    };

  assertDriftAssessment(
    assessment,
  );

  return deepFreeze(
    assessment,
  );
}


/**
 * Derive aggregate classification from individual changes.
 */
export function deriveDriftClassification(
  changes:
    readonly DriftChange[],
): DriftClassification {
  if (
    changes.some(
      change =>
        change.state
        === "unbounded",
    )
  ) {
    return "unbounded";
  }

  if (
    changes.some(
      change =>
        change.state === "unknown",
    )
  ) {
    return "unknown";
  }

  return "bounded";
}


/**
 * Validate an assessment crossing repository, serialization,
 * composition, or test boundaries.
 */
export function assertDriftAssessment(
  value:
    unknown,
): asserts value is DriftAssessment {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw driftError(
      "INVALID_DRIFT_ASSESSMENT",
      "Drift assessment must be an ordinary object.",
    );
  }

  if (
    value.type
    !== DRIFT_ASSESSMENT_TYPE
  ) {
    throw driftError(
      "INVALID_DRIFT_ASSESSMENT_TYPE",
      "Drift assessment has an invalid type discriminator.",
      "driftAssessment.type",
    );
  }

  validateRequiredString(
    value.id,
    "driftAssessment.id",
  );

  validateRequiredString(
    value.regimeId,
    "driftAssessment.regimeId",
  );

  if (
    !isSaiDriftState(
      value.classification,
    )
  ) {
    throw driftError(
      "INVALID_DRIFT_CLASSIFICATION",
      "Drift assessment has an unsupported classification.",
      "driftAssessment.classification",
    );
  }

  if (
    !isSaiDriftState(
      value.state,
    )
    || value.state
    !== value.classification
  ) {
    throw driftError(
      "DRIFT_STATE_MISMATCH",
      "Drift state must equal its classification.",
      "driftAssessment.state",
    );
  }

  if (
    !Array.isArray(
      value.changes,
    )
  ) {
    throw driftError(
      "INVALID_DRIFT_CHANGES",
      "Drift changes must be an array.",
      "driftAssessment.changes",
    );
  }

  const changeIds:
    string[] = [];

  for (
    const change
    of value.changes
  ) {
    validateDriftChange(
      change,
    );

    changeIds.push(
      change.id,
    );
  }

  assertUniqueStrings(
    changeIds,
    "driftAssessment.changes",
  );

  validateStringCollection(
    value.changedIds,
    "driftAssessment.changedIds",
  );

  validateStringCollection(
    value.boundedIds,
    "driftAssessment.boundedIds",
  );

  validateStringCollection(
    value.unboundedIds,
    "driftAssessment.unboundedIds",
  );

  validateStringCollection(
    value.unknownIds,
    "driftAssessment.unknownIds",
  );

  validateStringCollection(
    value.ignoredIds,
    "driftAssessment.ignoredIds",
  );

  validateStringCollection(
    value.evidenceIds,
    "driftAssessment.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "driftAssessment.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "driftAssessment.conflicts",
  );

  if (
    typeof value.transitionRelevant
    !== "boolean"
  ) {
    throw driftError(
      "INVALID_DRIFT_TRANSITION_RELEVANCE",
      "Drift transition relevance must be boolean.",
      "driftAssessment.transitionRelevant",
    );
  }

  validateTimestamp(
    value.assessedAt,
    "driftAssessment.assessedAt",
  );

  validateAttribution(
    value.attribution,
  );

  const assessment =
    value as unknown as
      DriftAssessment;

  if (
    assessment.classification
    !== deriveDriftClassification(
      assessment.changes,
    )
  ) {
    throw driftError(
      "DRIFT_CLASSIFICATION_MISMATCH",
      "Aggregate drift classification does not match its change results.",
      "driftAssessment.classification",
    );
  }

  if (
    assessment.transitionRelevant
    !== (
      assessment.classification
      === "unbounded"
    )
  ) {
    throw driftError(
      "DRIFT_TRANSITION_RELEVANCE_MISMATCH",
      "Transition relevance must correspond to unbounded drift.",
      "driftAssessment.transitionRelevant",
    );
  }
}


/**
 * Non-throwing assessment guard.
 */
export function isDriftAssessment(
  value:
    unknown,
): value is DriftAssessment {
  try {
    assertDriftAssessment(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Change-state guard.
 */
export function isDriftChangeState(
  value:
    unknown,
): value is DriftChangeState {
  return includesString(
    DRIFT_CHANGE_STATES,
    value,
  );
}


/**
 * Drift-source guard.
 */
export function isDriftSource(
  value:
    unknown,
): value is DriftSource {
  return includesString(
    DRIFT_SOURCES,
    value,
  );
}


/**
 * Categorical-policy guard.
 */
export function isCategoricalDriftPolicy(
  value:
    unknown,
): value is CategoricalDriftPolicy {
  return includesString(
    CATEGORICAL_DRIFT_POLICIES,
    value,
  );
}


/**
 * Dimension-presence-policy guard.
 */
export function isDimensionPresencePolicy(
  value:
    unknown,
): value is DimensionPresencePolicy {
  return includesString(
    DIMENSION_PRESENCE_POLICIES,
    value,
  );
}


/**
 * Classify one core categorical field.
 */
function classifyCategoricalChange(
  source:
    Exclude<
      DriftSource,
      "dimension"
    >,

  baseline:
    SaiRegimeDimensionValue,

  current:
    SaiRegimeDimensionValue,

  policy:
    CategoricalDriftPolicy,
): DriftChange {
  if (
    baseline === current
  ) {
    return createDriftChange({
      id:
        source,

      source,

      state:
        "unchanged",

      baseline,

      current,
    });
  }

  switch (
    policy
  ) {
    case "bounded":
      return createDriftChange({
        id:
          source,

        source,

        state:
          "bounded",

        baseline,

        current,
      });

    case "unbounded":
      return createDriftChange({
        id:
          source,

        source,

        state:
          "unbounded",

        baseline,

        current,

        conflicts: [
          `changed:${source}`,
        ],
      });

    case "unknown":
      return createDriftChange({
        id:
          source,

        source,

        state:
          "unknown",

        baseline,

        current,

        unknowns: [
          `classification:${source}`,
        ],
      });

    case "ignore":
      return createDriftChange({
        id:
          source,

        source,

        state:
          "ignored",

        baseline,

        current,
      });
  }
}


/**
 * Classify all dimension changes.
 */
function classifyDimensionChanges(
  baseline:
    SaiRegime,

  current:
    DriftObservation,

  policy:
    DriftPolicy,
): readonly DriftChange[] {
  const currentDimensions =
    current.dimensions
    ?? baseline.dimensions;

  const explicitPolicies =
    new Map(
      policy.dimensions.map(
        dimension => [
          dimension.name,
          dimension,
        ] as const,
      ),
    );

  const dimensionNames =
    policy.assessUndeclaredDimensions
      ? uniqueStrings([
          ...Object.keys(
            baseline.dimensions,
          ),

          ...Object.keys(
            currentDimensions,
          ),

          ...explicitPolicies.keys(),
        ])
      : uniqueStrings([
          ...explicitPolicies.keys(),
        ]);

  return dimensionNames.map(
    name => {
      const dimensionPolicy =
        explicitPolicies.get(
          name,
        )
        ?? {
          name,
          ...policy
            .defaultDimensionPolicy,
        };

      return classifyDimension(
        name,
        baseline.dimensions,
        currentDimensions,
        dimensionPolicy,
      );
    },
  );
}


/**
 * Classify one dimension.
 */
function classifyDimension(
  name:
    string,

  baselineDimensions:
    SaiRegimeDimensions,

  currentDimensions:
    SaiRegimeDimensions,

  policy:
    DimensionDriftPolicy,
): DriftChange {
  const id =
    `dimension:${name}`;

  if (
    !policy.enabled
  ) {
    return createDriftChange({
      id,
      source:
        "dimension",
      dimension:
        name,
      state:
        "ignored",
    });
  }

  const hasBaseline =
    Object.prototype
      .hasOwnProperty
      .call(
        baselineDimensions,
        name,
      );

  const hasCurrent =
    Object.prototype
      .hasOwnProperty
      .call(
        currentDimensions,
        name,
      );

  const baseline =
    baselineDimensions[name];

  const current =
    currentDimensions[name];

  if (
    !hasBaseline
    && !hasCurrent
  ) {
    return createDriftChange({
      id,
      source:
        "dimension",
      dimension:
        name,
      state:
        policy.required
          ? "unknown"
          : "unchanged",
      unknowns:
        policy.required
          ? [
              `missing:${name}`,
            ]
          : [],
    });
  }

  if (
    !hasBaseline
    && hasCurrent
  ) {
    return classifyPresenceChange(
      id,
      name,
      "added",
      policy.onAdded,
      undefined,
      current,
    );
  }

  if (
    hasBaseline
    && !hasCurrent
  ) {
    if (
      policy.required
    ) {
      return createDriftChange({
        id,
        source:
          "dimension",
        dimension:
          name,
        state:
          "unknown",
        ...(baseline !== undefined
          ? { baseline }
          : {}),
        unknowns: [
          `missing-current:${name}`,
        ],
      });
    }

    return classifyPresenceChange(
      id,
      name,
      "removed",
      policy.onRemoved,
      baseline,
      undefined,
    );
  }

  if (
    baseline === undefined
    || current === undefined
  ) {
    return createDriftChange({
      id,
      source: "dimension",
      dimension: name,
      state: "unknown",
      unknowns: [
        `undefined-dimension:${name}`,
      ],
    });
  }

  if (
    baseline === current
  ) {
    return createDriftChange({
      id,
      source:
        "dimension",
      dimension:
        name,
      state:
        "unchanged",
      baseline,
      current,
    });
  }

  if (
    typeof baseline === "number"
    && Number.isFinite(
      baseline,
    )
    && typeof current === "number"
    && Number.isFinite(
      current,
    )
    && policy.numeric
    !== undefined
  ) {
    return classifyNumericDimension(
      id,
      name,
      baseline,
      current,
      policy.numeric,
    );
  }

  return classifyCategoricalDimension(
    id,
    name,
    baseline,
    current,
    policy.categorical,
  );
}


/**
 * Classify a numeric dimension.
 */
function classifyNumericDimension(
  id:
    string,

  name:
    string,

  baseline:
    number,

  current:
    number,

  tolerance:
    NumericDriftTolerance,
): DriftChange {
  const signedDelta =
    current - baseline;

  const absoluteDistance =
    Math.abs(
      signedDelta,
    );

  const relativeDelta =
    baseline === 0
      ? undefined
      : absoluteDistance
        / Math.abs(
          baseline,
        );

  const absoluteBounded =
    tolerance.absolute
    !== undefined
    && absoluteDistance
    <= tolerance.absolute;

  const relativeBounded =
    tolerance.relative
    !== undefined
    && relativeDelta
    !== undefined
    && relativeDelta
    <= tolerance.relative;

  const bounded =
    absoluteBounded
    || relativeBounded;

  return createDriftChange({
    id,
    source:
      "dimension",
    dimension:
      name,
    state:
      bounded
        ? "bounded"
        : "unbounded",
    baseline,
    current,
    absoluteDelta:
      signedDelta,
    ...(relativeDelta
      !== undefined
      ? {
          relativeDelta,
        }
      : {}),
    conflicts:
      bounded
        ? []
        : [
            `tolerance:${name}`,
          ],
  });
}


/**
 * Classify a nonnumeric or tolerance-free dimension.
 */
function classifyCategoricalDimension(
  id:
    string,

  name:
    string,

  baseline:
    SaiRegimeDimensionValue,

  current:
    SaiRegimeDimensionValue,

  policy:
    CategoricalDriftPolicy,
): DriftChange {
  switch (
    policy
  ) {
    case "bounded":
      return createDriftChange({
        id,
        source:
          "dimension",
        dimension:
          name,
        state:
          "bounded",
        baseline,
        current,
      });

    case "unbounded":
      return createDriftChange({
        id,
        source:
          "dimension",
        dimension:
          name,
        state:
          "unbounded",
        baseline,
        current,
        conflicts: [
          `changed:${name}`,
        ],
      });

    case "unknown":
      return createDriftChange({
        id,
        source:
          "dimension",
        dimension:
          name,
        state:
          "unknown",
        baseline,
        current,
        unknowns: [
          `classification:${name}`,
        ],
      });

    case "ignore":
      return createDriftChange({
        id,
        source:
          "dimension",
        dimension:
          name,
        state:
          "ignored",
        baseline,
        current,
      });
  }
}


/**
 * Classify dimension addition or removal.
 */
function classifyPresenceChange(
  id:
    string,

  name:
    string,

  change:
    "added"
    | "removed",

  policy:
    DimensionPresencePolicy,

  baseline:
    SaiRegimeDimensionValue
    | undefined,

  current:
    SaiRegimeDimensionValue
    | undefined,
): DriftChange {
  switch (
    policy
  ) {
    case "bounded":
      return createDriftChange({
        id,
        source:
          "dimension",
        dimension:
          name,
        state:
          change,
        ...(baseline
          !== undefined
          ? {
              baseline,
            }
          : {}),
        ...(current
          !== undefined
          ? {
              current,
            }
          : {}),
      });

    case "unbounded":
      return createDriftChange({
        id,
        source:
          "dimension",
        dimension:
          name,
        state:
          "unbounded",
        ...(baseline
          !== undefined
          ? {
              baseline,
            }
          : {}),
        ...(current
          !== undefined
          ? {
              current,
            }
          : {}),
        conflicts: [
          `${change}:${name}`,
        ],
      });

    case "unknown":
      return createDriftChange({
        id,
        source:
          "dimension",
        dimension:
          name,
        state:
          "unknown",
        ...(baseline
          !== undefined
          ? {
              baseline,
            }
          : {}),
        ...(current
          !== undefined
          ? {
              current,
            }
          : {}),
        unknowns: [
          `${change}:${name}`,
        ],
      });

    case "ignore":
      return createDriftChange({
        id,
        source:
          "dimension",
        dimension:
          name,
        state:
          "ignored",
        ...(baseline
          !== undefined
          ? {
              baseline,
            }
          : {}),
        ...(current
          !== undefined
          ? {
              current,
            }
          : {}),
      });
  }
}


/**
 * Construct one immutable drift change.
 */
function createDriftChange(
  input:
    Omit<
      DriftChange,
      | "evidenceIds"
      | "unknowns"
      | "conflicts"
    >
    & {
      readonly evidenceIds?:
        readonly string[];

      readonly unknowns?:
        readonly string[];

      readonly conflicts?:
        readonly string[];
    },
): DriftChange {
  return Object.freeze({
    id:
      input.id,

    source:
      input.source,

    ...(input.dimension
      !== undefined
      ? {
          dimension:
            input.dimension,
        }
      : {}),

    state:
      input.state,

    ...(input.baseline
      !== undefined
      ? {
          baseline:
            input.baseline,
        }
      : {}),

    ...(input.current
      !== undefined
      ? {
          current:
            input.current,
        }
      : {}),

    ...(input.absoluteDelta
      !== undefined
      ? {
          absoluteDelta:
            input.absoluteDelta,
        }
      : {}),

    ...(input.relativeDelta
      !== undefined
      ? {
          relativeDelta:
            input.relativeDelta,
        }
      : {}),

    evidenceIds:
      frozenStrings(
        input.evidenceIds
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
  });
}


/**
 * Normalize drift policy.
 */
function normalizePolicy(
  input:
    CreateDriftPolicyInput,
): DriftPolicy {
  const defaultInput =
    input.defaultDimensionPolicy
    ?? {};

  const defaultDimensionPolicy:
    Omit<
      DimensionDriftPolicy,
      "name"
    > = Object.freeze({
      ...(defaultInput.numeric
        !== undefined
        ? {
            numeric:
              freezeNumericTolerance(
                defaultInput.numeric,
              ),
          }
        : {}),

      categorical:
        defaultInput.categorical
        ?? "unknown",

      onAdded:
        defaultInput.onAdded
        ?? "unknown",

      onRemoved:
        defaultInput.onRemoved
        ?? "unknown",

      required:
        defaultInput.required
        ?? false,

      enabled:
        defaultInput.enabled
        ?? true,
    });

  const dimensions =
    Object.freeze(
      (
        input.dimensions
        ?? []
      ).map(
        dimension =>
          Object.freeze({
            name:
              dimension.name,

            ...(dimension.numeric
              !== undefined
              ? {
                  numeric:
                    freezeNumericTolerance(
                      dimension.numeric,
                    ),
                }
              : {}),

            categorical:
              dimension.categorical
              ?? defaultDimensionPolicy
                .categorical,

            onAdded:
              dimension.onAdded
              ?? defaultDimensionPolicy
                .onAdded,

            onRemoved:
              dimension.onRemoved
              ?? defaultDimensionPolicy
                .onRemoved,

            required:
              dimension.required
              ?? defaultDimensionPolicy
                .required,

            enabled:
              dimension.enabled
              ?? defaultDimensionPolicy
                .enabled,
          }),
      ),
    );

  const policy:
    DriftPolicy = {
      rtt:
        input.rtt
        ?? "unbounded",

      coherence:
        input.coherence
        ?? "unknown",

      drift:
        input.drift
        ?? "unknown",

      paradox:
        input.paradox
        ?? "unknown",

      dimensions,

      defaultDimensionPolicy,

      assessUndeclaredDimensions:
        input.assessUndeclaredDimensions
        ?? true,
    };

  validatePolicy(
    policy,
  );

  return deepFreeze(
    policy,
  );
}


/**
 * Validate classification input.
 */
function validateClassificationInput(
  input:
    ClassifyDriftInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw driftError(
      "INVALID_DRIFT_INPUT",
      "Drift classification input must be an ordinary object.",
    );
  }

  validateRequiredString(
    input.id,
    "driftInput.id",
  );

  assertRegime(
    input.baseline,
  );

  if (
    input.baseline.state
    !== "active"
  ) {
    throw driftError(
      "DRIFT_BASELINE_NOT_ACTIVE",
      "Drift classification requires an active baseline regime.",
      "driftInput.baseline.state",
      [
        input.baseline.id,
      ],
    );
  }

  validateObservation(
    input.current,
  );

  if (
    input.policy !== undefined
    && !isOrdinaryRecord(
      input.policy,
    )
  ) {
    throw driftError(
      "INVALID_DRIFT_POLICY",
      "Drift policy must be an ordinary object.",
      "driftInput.policy",
    );
  }

  validateStringCollection(
    input.evidenceIds
    ?? [],
    "driftInput.evidenceIds",
  );

  validateStringCollection(
    input.conflicts
    ?? [],
    "driftInput.conflicts",
  );

  validateTimestamp(
    input.assessedAt,
    "driftInput.assessedAt",
  );

  if (
    Date.parse(
      input.assessedAt,
    )
    < Date.parse(
      input.baseline.createdAt,
    )
  ) {
    throw driftError(
      "DRIFT_ASSESSED_BEFORE_BASELINE",
      "Drift cannot be assessed before baseline regime creation.",
      "driftInput.assessedAt",
    );
  }

  validateAttribution(
    input.attribution,
  );
}


/**
 * Validate current observation.
 */
function validateObservation(
  value:
    unknown,
): asserts value is DriftObservation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw driftError(
      "INVALID_DRIFT_OBSERVATION",
      "Drift observation must be an ordinary object.",
      "driftInput.current",
    );
  }

  if (
    value.rtt !== undefined
    && typeof value.rtt
    !== "boolean"
  ) {
    throw driftError(
      "INVALID_DRIFT_OBSERVATION",
      "Observed RTT value must be boolean.",
      "driftInput.current.rtt",
    );
  }

  if (
    value.coherence !== undefined
    && !isSaiCoherenceState(
      value.coherence,
    )
  ) {
    throw driftError(
      "INVALID_DRIFT_OBSERVATION",
      "Observed coherence state is unsupported.",
      "driftInput.current.coherence",
    );
  }

  if (
    value.drift !== undefined
    && !isSaiDriftState(
      value.drift,
    )
  ) {
    throw driftError(
      "INVALID_DRIFT_OBSERVATION",
      "Observed drift state is unsupported.",
      "driftInput.current.drift",
    );
  }

  if (
    value.paradox !== undefined
    && !isSaiParadoxState(
      value.paradox,
    )
  ) {
    throw driftError(
      "INVALID_DRIFT_OBSERVATION",
      "Observed paradox state is unsupported.",
      "driftInput.current.paradox",
    );
  }

  if (
    value.dimensions !== undefined
  ) {
    validateDimensions(
      value.dimensions,
      "driftInput.current.dimensions",
    );
  }
}


/**
 * Validate normalized policy.
 */
function validatePolicy(
  policy:
    DriftPolicy,
): void {
  for (
    const [
      name,
      value,
    ]
    of [
      [
        "rtt",
        policy.rtt,
      ],
      [
        "coherence",
        policy.coherence,
      ],
      [
        "drift",
        policy.drift,
      ],
      [
        "paradox",
        policy.paradox,
      ],
    ] as const
  ) {
    if (
      !isCategoricalDriftPolicy(
        value,
      )
    ) {
      throw driftError(
        "INVALID_CATEGORICAL_DRIFT_POLICY",
        `Drift policy for ${name} is unsupported.`,
        `driftPolicy.${name}`,
      );
    }
  }

  if (
    typeof policy
      .assessUndeclaredDimensions
    !== "boolean"
  ) {
    throw driftError(
      "INVALID_DRIFT_POLICY",
      "assessUndeclaredDimensions must be boolean.",
      "driftPolicy.assessUndeclaredDimensions",
    );
  }

  const names:
    string[] = [];

  for (
    const dimension
    of policy.dimensions
  ) {
    validateDimensionPolicy(
      dimension,
    );

    names.push(
      dimension.name,
    );
  }

  assertUniqueStrings(
    names,
    "driftPolicy.dimensions",
  );

  validateDimensionPolicy({
    name:
      "default",
    ...policy
      .defaultDimensionPolicy,
  });
}


/**
 * Validate one dimension policy.
 */
function validateDimensionPolicy(
  value:
    DimensionDriftPolicy,
): void {
  validateStructuralName(
    value.name,
    "driftPolicy.dimensions.name",
  );

  if (
    value.numeric !== undefined
  ) {
    validateNumericTolerance(
      value.numeric,
    );
  }

  if (
    !isCategoricalDriftPolicy(
      value.categorical,
    )
  ) {
    throw driftError(
      "INVALID_CATEGORICAL_DRIFT_POLICY",
      "Dimension categorical drift policy is unsupported.",
      "driftPolicy.dimensions.categorical",
    );
  }

  if (
    !isDimensionPresencePolicy(
      value.onAdded,
    )
    || !isDimensionPresencePolicy(
      value.onRemoved,
    )
  ) {
    throw driftError(
      "INVALID_DIMENSION_PRESENCE_POLICY",
      "Dimension presence policy is unsupported.",
      "driftPolicy.dimensions",
    );
  }

  if (
    typeof value.required
    !== "boolean"
    || typeof value.enabled
    !== "boolean"
  ) {
    throw driftError(
      "INVALID_DRIFT_POLICY",
      "Dimension drift flags must be boolean.",
      "driftPolicy.dimensions",
    );
  }
}


/**
 * Validate numeric tolerance.
 */
function validateNumericTolerance(
  value:
    NumericDriftTolerance,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw driftError(
      "INVALID_NUMERIC_DRIFT_TOLERANCE",
      "Numeric drift tolerance must be an ordinary object.",
    );
  }

  if (
    value.absolute === undefined
    && value.relative === undefined
  ) {
    throw driftError(
      "EMPTY_NUMERIC_DRIFT_TOLERANCE",
      "Numeric drift tolerance requires an absolute or relative bound.",
    );
  }

  for (
    const [
      name,
      tolerance,
    ]
    of [
      [
        "absolute",
        value.absolute,
      ],
      [
        "relative",
        value.relative,
      ],
    ] as const
  ) {
    if (
      tolerance !== undefined
      && (
        typeof tolerance !== "number"
        || !Number.isFinite(tolerance)
        || tolerance < 0
      )
    ) {
      throw driftError(
        "INVALID_NUMERIC_DRIFT_TOLERANCE",
        `${name} drift tolerance must be finite and non-negative.`,
      );
    }
  }
}


/**
 * Validate one drift change.
 */
function validateDriftChange(
  value:
    unknown,
): asserts value is DriftChange {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw driftError(
      "INVALID_DRIFT_CHANGE",
      "Drift change must be an ordinary object.",
      "driftAssessment.changes",
    );
  }

  validateRequiredString(
    value.id,
    "driftAssessment.changes.id",
  );

  if (
    !isDriftSource(
      value.source,
    )
  ) {
    throw driftError(
      "INVALID_DRIFT_SOURCE",
      "Drift change has an unsupported source.",
      "driftAssessment.changes.source",
    );
  }

  if (
    value.source === "dimension"
  ) {
    validateStructuralName(
      value.dimension,
      "driftAssessment.changes.dimension",
    );
  } else if (
    value.dimension !== undefined
  ) {
    throw driftError(
      "UNEXPECTED_DRIFT_DIMENSION",
      "Only dimension changes may declare a dimension name.",
      "driftAssessment.changes.dimension",
    );
  }

  if (
    !isDriftChangeState(
      value.state,
    )
  ) {
    throw driftError(
      "INVALID_DRIFT_CHANGE_STATE",
      "Drift change has an unsupported state.",
      "driftAssessment.changes.state",
    );
  }

  if (
    value.baseline !== undefined
  ) {
    validateDimensionValue(
      value.baseline,
      "driftAssessment.changes.baseline",
    );
  }

  if (
    value.current !== undefined
  ) {
    validateDimensionValue(
      value.current,
      "driftAssessment.changes.current",
    );
  }

  if (
    value.absoluteDelta
    !== undefined
    && !Number.isFinite(
      value.absoluteDelta,
    )
  ) {
    throw driftError(
      "INVALID_DRIFT_DELTA",
      "Absolute drift delta must be finite.",
      "driftAssessment.changes.absoluteDelta",
    );
  }

  if (
    value.relativeDelta !== undefined
    && (
      typeof value.relativeDelta !== "number"
      || !Number.isFinite(value.relativeDelta)
      || value.relativeDelta < 0
    )
  ) {
    throw driftError(
      "INVALID_DRIFT_DELTA",
      "Relative drift delta must be finite and non-negative.",
      "driftAssessment.changes.relativeDelta",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "driftAssessment.changes.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "driftAssessment.changes.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "driftAssessment.changes.conflicts",
  );
}


/**
 * Validate dimensions.
 */
function validateDimensions(
  value:
    unknown,

  path:
    string,
): asserts value is SaiRegimeDimensions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw driftError(
      "INVALID_DRIFT_DIMENSIONS",
      "Drift dimensions must be an ordinary object.",
      path,
    );
  }

  for (
    const [
      name,
      dimension,
    ]
    of Object.entries(
      value,
    )
  ) {
    validateStructuralName(
      name,
      `${path} key`,
    );

    validateDimensionValue(
      dimension,
      `${path}.${name}`,
    );
  }
}


/**
 * Validate one scalar dimension.
 */
function validateDimensionValue(
  value:
    unknown,

  path:
    string,
): asserts value is SaiRegimeDimensionValue {
  if (
    typeof value !== "string"
    && typeof value !== "number"
    && typeof value !== "boolean"
  ) {
    throw driftError(
      "INVALID_DRIFT_DIMENSION_VALUE",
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
    throw driftError(
      "INVALID_DRIFT_DIMENSION_VALUE",
      `${path} must be finite.`,
      path,
    );
  }

  if (
    typeof value === "string"
    && value.trim().length === 0
  ) {
    throw driftError(
      "INVALID_DRIFT_DIMENSION_VALUE",
      `${path} cannot be empty.`,
      path,
    );
  }
}


/**
 * Validate attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is DriftAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw driftError(
      "INVALID_DRIFT_ATTRIBUTION",
      "Drift attribution must be an ordinary object.",
      "driftAssessment.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "driftAssessment.attribution.observerContextId",
  );

  if (
    value.operationId !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "driftAssessment.attribution.operationId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "driftAssessment.attribution.contextId",
    );
  }
}


/**
 * Freeze attribution.
 */
function freezeAttribution(
  value:
    DriftAttribution,
): DriftAttribution {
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
 * Freeze numeric tolerance.
 */
function freezeNumericTolerance(
  value:
    NumericDriftTolerance,
): NumericDriftTolerance {
  return Object.freeze({
    ...(value.absolute !== undefined
      ? {
          absolute:
            value.absolute,
        }
      : {}),

    ...(value.relative !== undefined
      ? {
          relative:
            value.relative,
        }
      : {}),
  });
}


/**
 * Return change IDs matching a predicate.
 */
function changeIdsWhere(
  changes:
    readonly DriftChange[],

  predicate:
    (
      change:
        DriftChange,
    ) => boolean,
): readonly string[] {
  return Object.freeze(
    changes
      .filter(
        predicate,
      )
      .map(
        change =>
          change.id,
      ),
  );
}


/**
 * Drift error vocabulary.
 *
 * These failures represent malformed drift input, policy, or assessment
 * structure.
 *
 * They do not mean:
 *
 *   - the regime is wrong;
 *   - drift is unsafe;
 *   - a transition is required;
 *   - a boundary was crossed;
 *   - authority was denied;
 *   - OpenRisk gated execution.
 */
export type DriftAssessmentErrorCode =
  | "INVALID_DRIFT_INPUT"
  | "INVALID_DRIFT_OBSERVATION"
  | "DRIFT_BASELINE_NOT_ACTIVE"
  | "DRIFT_ASSESSED_BEFORE_BASELINE"
  | "INVALID_DRIFT_POLICY"
  | "INVALID_CATEGORICAL_DRIFT_POLICY"
  | "INVALID_DIMENSION_PRESENCE_POLICY"
  | "INVALID_NUMERIC_DRIFT_TOLERANCE"
  | "EMPTY_NUMERIC_DRIFT_TOLERANCE"
  | "INVALID_DRIFT_DIMENSIONS"
  | "INVALID_DRIFT_DIMENSION_VALUE"
  | "INVALID_DRIFT_ASSESSMENT"
  | "INVALID_DRIFT_ASSESSMENT_TYPE"
  | "INVALID_DRIFT_CLASSIFICATION"
  | "DRIFT_STATE_MISMATCH"
  | "INVALID_DRIFT_CHANGES"
  | "INVALID_DRIFT_CHANGE"
  | "INVALID_DRIFT_SOURCE"
  | "UNEXPECTED_DRIFT_DIMENSION"
  | "INVALID_DRIFT_CHANGE_STATE"
  | "INVALID_DRIFT_DELTA"
  | "INVALID_DRIFT_ATTRIBUTION"
  | "INVALID_DRIFT_TRANSITION_RELEVANCE"
  | "DRIFT_CLASSIFICATION_MISMATCH"
  | "DRIFT_TRANSITION_RELEVANCE_MISMATCH"
  | "INVALID_DRIFT_TIMESTAMP"
  | "INVALID_DRIFT_VALUE"
  | "DUPLICATE_DRIFT_VALUE";


export interface DriftAssessmentErrorOptions {
  readonly code:
    DriftAssessmentErrorCode;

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
 * Canonical drift structural failure.
 */
export class DriftAssessmentError
  extends Error {

  readonly code:
    DriftAssessmentErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      DriftAssessmentErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "DriftAssessmentError";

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
 * Construct a bounded drift error.
 */
function driftError(
  code:
    DriftAssessmentErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): DriftAssessmentError {
  return new DriftAssessmentError({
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
    throw driftError(
      "INVALID_DRIFT_VALUE",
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
    throw driftError(
      "INVALID_DRIFT_VALUE",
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
    throw driftError(
      "INVALID_DRIFT_VALUE",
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
    throw driftError(
      "INVALID_DRIFT_TIMESTAMP",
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
    throw driftError(
      "DUPLICATE_DRIFT_VALUE",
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
 * Freeze ordinary drift-owned values.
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
