/**
 * NIMMS / SAI
 * Canonical structural regime.
 *
 * A regime describes the explicit structural operating conditions under
 * which SAI evaluates, differentiates, resolves, stabilizes, or recalls
 * structure.
 *
 * A regime records:
 *
 *   - stable regime identity;
 *   - lifecycle state;
 *   - whether RTT reasoning is enabled;
 *   - coherence posture;
 *   - drift posture;
 *   - paradox posture;
 *   - additional named scalar dimensions;
 *   - optional parent-regime attribution;
 *   - labels;
 *   - creation and optional retirement time.
 *
 * It does NOT:
 *
 *   - prove that the regime is correct;
 *   - prove that the regime is safe;
 *   - grant authority;
 *   - classify operational consequence;
 *   - evaluate regime boundaries;
 *   - calculate drift;
 *   - perform a regime transition;
 *   - stabilize a state;
 *   - mutate kernel context;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   regime declared  != regime correct
 *   regime active    != regime safe
 *   RTT enabled      != RTT validated
 *   coherence state  != truth
 *   drift state      != transition decision
 *   paradox state    != failure
 *   dimension        != policy
 *   parent regime    != causal proof
 *   retired          != erased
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


/**
 * Structural discriminator.
 *
 * SaiRegime is kernel context rather than a canonical SaiRecord.
 */
export const SAI_REGIME_TYPE =
  "regime" as const;


/**
 * Regime identity.
 *
 * Kept as a named alias so branded identifiers may be introduced later
 * without changing every consumer.
 */
export type SaiRegimeId =
  string;


/**
 * Regime lifecycle.
 *
 * `active`
 *     Regime may be supplied as an effective operating regime.
 *
 * `preserved`
 *     Regime remains attributable and inspectable but is not currently
 *     active.
 *
 * `superseded`
 *     A declared successor replaced this regime.
 *
 * `retired`
 *     Regime is intentionally no longer active.
 *
 * `historical`
 *     Regime remains available as structural history.
 */
export const SAI_REGIME_STATES =
  Object.freeze([
    "active",
    "preserved",
    "superseded",
    "retired",
    "historical",
  ] as const);


export type SaiRegimeState =
  typeof SAI_REGIME_STATES[number];


/**
 * Scalar dimension values admitted by the kernel regime.
 *
 * Null, arrays, nested objects, functions, dates, and provider objects
 * are deliberately excluded.
 */
export type SaiRegimeDimensionValue =
  | string
  | number
  | boolean;


/**
 * Immutable named regime dimensions.
 */
export type SaiRegimeDimensions =
  Readonly<
    Record<
      string,
      SaiRegimeDimensionValue
    >
  >;


/**
 * Canonical complete regime.
 *
 * This is deliberately complete rather than patch-like.
 *
 * A transition module may accept partial requested changes, but a
 * SaiRegime always represents the effective structural regime after
 * those changes have been resolved.
 */
export interface SaiRegime {
  readonly id:
    SaiRegimeId;

  readonly type:
    typeof SAI_REGIME_TYPE;

  readonly state:
    SaiRegimeState;

  readonly rtt:
    boolean;

  readonly coherence:
    SaiCoherenceState;

  readonly drift:
    SaiDriftState;

  readonly paradox:
    SaiParadoxState;

  readonly dimensions:
    SaiRegimeDimensions;

  /**
   * Immediate regime from which this regime was explicitly derived.
   *
   * This records attribution only. Transition semantics belong to
   * transition.ts.
   */
  readonly parentRegimeId?:
    SaiRegimeId;

  /**
   * Regime that explicitly superseded this regime.
   *
   * This is lifecycle attribution, not mutation.
   */
  readonly supersededById?:
    SaiRegimeId;

  readonly labels:
    readonly string[];

  readonly createdAt:
    string;

  /**
   * Required for retired and historical regimes.
   */
  readonly retiredAt?:
    string;
}


/**
 * Input accepted by createRegime().
 *
 * The factory defaults only values whose absence has an unambiguous
 * structural meaning:
 *
 *   state      -> active
 *   dimensions -> {}
 *   labels     -> []
 *
 * RTT, coherence, drift, and paradox are always explicit.
 */
export interface CreateSaiRegimeInput {
  readonly id:
    SaiRegimeId;

  readonly state?:
    SaiRegimeState;

  readonly rtt:
    boolean;

  readonly coherence:
    SaiCoherenceState;

  readonly drift:
    SaiDriftState;

  readonly paradox:
    SaiParadoxState;

  readonly dimensions?:
    SaiRegimeDimensions;

  readonly parentRegimeId?:
    SaiRegimeId;

  readonly supersededById?:
    SaiRegimeId;

  readonly labels?:
    readonly string[];

  readonly createdAt:
    string;

  readonly retiredAt?:
    string;
}


/**
 * Create one canonical immutable complete SAI regime.
 *
 * Validation occurs before application-owned collections are copied and
 * frozen. The factory does not silently normalize unsupported regime
 * states or dimension values.
 */
export function createRegime(
  input:
    CreateSaiRegimeInput,
): SaiRegime {
  validateRegimeInput(
    input,
  );

  const regime:
    SaiRegime = {
      id:
        input.id,

      type:
        SAI_REGIME_TYPE,

      state:
        input.state
        ?? "active",

      rtt:
        input.rtt,

      coherence:
        input.coherence,

      drift:
        input.drift,

      paradox:
        input.paradox,

      dimensions:
        freezeDimensions(
          input.dimensions
          ?? {},
        ),

      ...(input.parentRegimeId
        !== undefined
        ? {
            parentRegimeId:
              input.parentRegimeId,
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

      ...(input.retiredAt
        !== undefined
        ? {
            retiredAt:
              input.retiredAt,
          }
        : {}),
    };

  return Object.freeze(
    regime,
  );
}


/**
 * Validate a regime crossing serialization, composition, repository, or
 * test boundaries.
 */
export function assertRegime(
  value:
    unknown,
): asserts value is SaiRegime {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw regimeError(
      "INVALID_REGIME",
      "SAI regime must be an ordinary object.",
    );
  }

  if (
    value.type
    !== SAI_REGIME_TYPE
  ) {
    throw regimeError(
      "INVALID_REGIME_TYPE",
      "SAI regime has an invalid type discriminator.",
      "regime.type",
    );
  }

  validateRequiredString(
    value.id,
    "regime.id",
  );

  if (
    !isSaiRegimeState(
      value.state,
    )
  ) {
    throw regimeError(
      "INVALID_REGIME_STATE",
      "SAI regime has an unsupported lifecycle state.",
      "regime.state",
    );
  }

  if (
    typeof value.rtt
    !== "boolean"
  ) {
    throw regimeError(
      "INVALID_REGIME_RTT",
      "SAI regime RTT declaration must be boolean.",
      "regime.rtt",
    );
  }

  if (
    !isSaiCoherenceState(
      value.coherence,
    )
  ) {
    throw regimeError(
      "INVALID_REGIME_COHERENCE",
      "SAI regime has an unsupported coherence state.",
      "regime.coherence",
    );
  }

  if (
    !isSaiDriftState(
      value.drift,
    )
  ) {
    throw regimeError(
      "INVALID_REGIME_DRIFT",
      "SAI regime has an unsupported drift state.",
      "regime.drift",
    );
  }

  if (
    !isSaiParadoxState(
      value.paradox,
    )
  ) {
    throw regimeError(
      "INVALID_REGIME_PARADOX",
      "SAI regime has an unsupported paradox state.",
      "regime.paradox",
    );
  }

  validateDimensions(
    value.dimensions,
  );

  if (
    value.parentRegimeId
    !== undefined
  ) {
    validateRequiredString(
      value.parentRegimeId,
      "regime.parentRegimeId",
    );
  }

  if (
    value.supersededById
    !== undefined
  ) {
    validateRequiredString(
      value.supersededById,
      "regime.supersededById",
    );
  }

  validateStringCollection(
    value.labels,
    "regime.labels",
  );

  validateTimestamp(
    value.createdAt,
    "regime.createdAt",
  );

  if (
    value.retiredAt
    !== undefined
  ) {
    validateTimestamp(
      value.retiredAt,
      "regime.retiredAt",
    );
  }

  validateRegimeSemantics(
    value as unknown as
      SaiRegime,
  );
}


/**
 * Non-throwing regime guard.
 */
export function isSaiRegime(
  value:
    unknown,
): value is SaiRegime {
  try {
    assertRegime(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Regime lifecycle guard.
 */
export function isSaiRegimeState(
  value:
    unknown,
): value is SaiRegimeState {
  return (
    typeof value === "string"
    && (
      SAI_REGIME_STATES as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * True when the regime may serve as the effective operating regime.
 *
 * This answers lifecycle only.
 *
 * It does not answer whether the regime is correct, safe, authorized,
 * or appropriate for a particular operation.
 */
export function isActiveRegime(
  regime:
    SaiRegime,
): boolean {
  assertRegime(
    regime,
  );

  return regime.state
    === "active";
}


/**
 * Create the exact complete regime shape required by SaiKernelContext.
 *
 * This helper intentionally does not import kernel.ts. Keeping the
 * projection structurally typed preserves dependency direction and
 * avoids making regime construction depend on kernel implementation.
 */
export function toKernelRegime(
  regime:
    SaiRegime,
): {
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
    SaiRegimeDimensions;
} {
  assertRegime(
    regime,
  );

  if (
    regime.state
    !== "active"
  ) {
    throw regimeError(
      "INACTIVE_EFFECTIVE_REGIME",
      "Only an active regime may be projected as the effective kernel regime.",
      "regime.state",
      [
        regime.id,
      ],
    );
  }

  return Object.freeze({
    id:
      regime.id,

    rtt:
      regime.rtt,

    coherence:
      regime.coherence,

    drift:
      regime.drift,

    paradox:
      regime.paradox,

    dimensions:
      freezeDimensions(
        regime.dimensions,
      ),
  });
}


/**
 * Return one named regime dimension.
 *
 * Absence remains absence. This helper does not invent a default value.
 */
export function getRegimeDimension(
  regime:
    SaiRegime,

  name:
    string,
): SaiRegimeDimensionValue
  | undefined {
  assertRegime(
    regime,
  );

  validateDimensionName(
    name,
    "dimension name",
  );

  return regime.dimensions[
    name
  ];
}


/**
 * Determine whether a regime explicitly defines a dimension.
 */
export function hasRegimeDimension(
  regime:
    SaiRegime,

  name:
    string,
): boolean {
  assertRegime(
    regime,
  );

  validateDimensionName(
    name,
    "dimension name",
  );

  return Object.prototype
    .hasOwnProperty
    .call(
      regime.dimensions,
      name,
    );
}


/**
 * Return an immutable copy with one explicit dimension changed.
 *
 * This is a structural construction helper, not a regime transition.
 * It intentionally preserves identity and lifecycle and therefore must
 * not be used to represent history.
 *
 * transition.ts should create a new regime identity when a historical
 * regime change occurs.
 */
export function withRegimeDimension(
  regime:
    SaiRegime,

  name:
    string,

  value:
    SaiRegimeDimensionValue,
): SaiRegimeDimensions {
  assertRegime(
    regime,
  );

  validateDimensionName(
    name,
    "dimension name",
  );

  validateDimensionValue(
    value,
    `regime.dimensions.${name}`,
  );

  return freezeDimensions({
    ...regime.dimensions,

    [name]:
      value,
  });
}


/**
 * Validate factory input by projecting it into the complete canonical
 * shape and passing it through the assertion boundary.
 */
function validateRegimeInput(
  input:
    CreateSaiRegimeInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw regimeError(
      "INVALID_REGIME_INPUT",
      "SAI regime input must be an ordinary object.",
    );
  }

  const normalized:
    SaiRegime = {
      id:
        input.id,

      type:
        SAI_REGIME_TYPE,

      state:
        input.state
        ?? "active",

      rtt:
        input.rtt,

      coherence:
        input.coherence,

      drift:
        input.drift,

      paradox:
        input.paradox,

      dimensions:
        input.dimensions
        ?? {},

      ...(input.parentRegimeId
        !== undefined
        ? {
            parentRegimeId:
              input.parentRegimeId,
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

      ...(input.retiredAt
        !== undefined
        ? {
            retiredAt:
              input.retiredAt,
          }
        : {}),
    };

  assertRegime(
    normalized,
  );
}


/**
 * Validate cross-field regime semantics.
 */
function validateRegimeSemantics(
  regime:
    SaiRegime,
): void {
  if (
    regime.parentRegimeId
    === regime.id
  ) {
    throw regimeError(
      "SELF_PARENT_REGIME",
      "A regime cannot identify itself as its parent.",
      "regime.parentRegimeId",
      [
        regime.id,
      ],
    );
  }

  if (
    regime.supersededById
    === regime.id
  ) {
    throw regimeError(
      "SELF_SUPERSESSION",
      "A regime cannot supersede itself.",
      "regime.supersededById",
      [
        regime.id,
      ],
    );
  }

  if (
    regime.state
    === "superseded"
    && regime.supersededById
    === undefined
  ) {
    throw regimeError(
      "SUPERSEDED_REGIME_WITHOUT_SUCCESSOR",
      "A superseded regime must identify its successor.",
      "regime.supersededById",
    );
  }

  if (
    regime.state
    !== "superseded"
    && regime.supersededById
    !== undefined
  ) {
    throw regimeError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATE",
      "Only a superseded regime may identify a superseding regime.",
      "regime.state",
    );
  }

  const requiresRetirementTime =
    regime.state === "retired"
    || regime.state === "historical";

  if (
    requiresRetirementTime
    && regime.retiredAt
    === undefined
  ) {
    throw regimeError(
      "CLOSED_REGIME_WITHOUT_TIMESTAMP",
      "A retired or historical regime requires a retirement timestamp.",
      "regime.retiredAt",
    );
  }

  if (
    (
      regime.state === "active"
      || regime.state === "preserved"
      || regime.state
        === "superseded"
    )
    && regime.retiredAt
    !== undefined
  ) {
    throw regimeError(
      "OPEN_REGIME_WITH_RETIREMENT",
      "An active, preserved, or superseded regime cannot carry a retirement timestamp.",
      "regime.retiredAt",
    );
  }

  if (
    regime.retiredAt
    !== undefined
    && Date.parse(
      regime.retiredAt,
    )
    < Date.parse(
      regime.createdAt,
    )
  ) {
    throw regimeError(
      "REGIME_RETIRED_BEFORE_CREATION",
      "Regime retirement cannot precede regime creation.",
      "regime.retiredAt",
    );
  }
}


/**
 * Validate regime dimensions.
 */
function validateDimensions(
  value:
    unknown,
): asserts value is SaiRegimeDimensions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw regimeError(
      "INVALID_REGIME_DIMENSIONS",
      "Regime dimensions must be an ordinary object.",
      "regime.dimensions",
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
    validateDimensionName(
      name,
      "regime dimension name",
    );

    validateDimensionValue(
      dimension,
      `regime.dimensions.${name}`,
    );
  }
}


/**
 * Validate one dimension name.
 */
function validateDimensionName(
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
    throw regimeError(
      "INVALID_REGIME_DIMENSION_NAME",
      `${path} contains unsupported characters.`,
      path,
    );
  }
}


/**
 * Validate one scalar dimension value.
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
    throw regimeError(
      "INVALID_REGIME_DIMENSION_VALUE",
      `${path} must be a string, finite number, or boolean.`,
      path,
    );
  }

  if (
    typeof value === "string"
    && value.trim().length === 0
  ) {
    throw regimeError(
      "INVALID_REGIME_DIMENSION_VALUE",
      `${path} cannot be an empty string.`,
      path,
    );
  }

  if (
    typeof value === "number"
    && !Number.isFinite(
      value,
    )
  ) {
    throw regimeError(
      "INVALID_REGIME_DIMENSION_VALUE",
      `${path} must be finite.`,
      path,
    );
  }
}


/**
 * Create an immutable copy of regime dimensions.
 */
function freezeDimensions(
  dimensions:
    SaiRegimeDimensions,
): SaiRegimeDimensions {
  return Object.freeze({
    ...dimensions,
  });
}


/**
 * Regime error vocabulary.
 *
 * These errors represent malformed regime structure.
 *
 * They do not mean:
 *
 *   - the regime is epistemically wrong;
 *   - drift is too high;
 *   - paradox is unacceptable;
 *   - a boundary was crossed;
 *   - a transition should occur;
 *   - authority was denied;
 *   - OpenRisk gated execution.
 */
export type SaiRegimeErrorCode =
  | "INVALID_REGIME_INPUT"
  | "INVALID_REGIME"
  | "INVALID_REGIME_TYPE"
  | "INVALID_REGIME_STATE"
  | "INVALID_REGIME_RTT"
  | "INVALID_REGIME_COHERENCE"
  | "INVALID_REGIME_DRIFT"
  | "INVALID_REGIME_PARADOX"
  | "INVALID_REGIME_DIMENSIONS"
  | "INVALID_REGIME_DIMENSION_NAME"
  | "INVALID_REGIME_DIMENSION_VALUE"
  | "SELF_PARENT_REGIME"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_REGIME_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATE"
  | "CLOSED_REGIME_WITHOUT_TIMESTAMP"
  | "OPEN_REGIME_WITH_RETIREMENT"
  | "REGIME_RETIRED_BEFORE_CREATION"
  | "INACTIVE_EFFECTIVE_REGIME"
  | "INVALID_REGIME_TIMESTAMP"
  | "INVALID_REGIME_VALUE"
  | "DUPLICATE_REGIME_VALUE";


export interface SaiRegimeErrorOptions {
  readonly code:
    SaiRegimeErrorCode;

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
 * Canonical regime structural failure.
 */
export class SaiRegimeError
  extends Error {

  readonly code:
    SaiRegimeErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      SaiRegimeErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "SaiRegimeError";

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
 * Construct a bounded regime error.
 */
function regimeError(
  code:
    SaiRegimeErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): SaiRegimeError {
  return new SaiRegimeError({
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
    throw regimeError(
      "INVALID_REGIME_VALUE",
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
    throw regimeError(
      "DUPLICATE_REGIME_VALUE",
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
    || value.trim().length === 0
  ) {
    throw regimeError(
      "INVALID_REGIME_VALUE",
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
    throw regimeError(
      "INVALID_REGIME_TIMESTAMP",
      `${path} is not a valid timestamp.`,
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
