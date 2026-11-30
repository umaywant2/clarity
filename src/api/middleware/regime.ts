/**
 * NIMMS / SAI
 * Regime middleware.
 *
 * Regime middleware answers:
 *
 *   "Under which declared structural regime is this operation
 *    being evaluated?"
 *
 * and:
 *
 *   "Does this operation request a transition from the current
 *    regime to another regime?"
 *
 * It does NOT answer:
 *
 *   - whether a regime is objectively correct;
 *   - whether a transition is safe;
 *   - whether drift is acceptable;
 *   - whether authority permits the transition;
 *   - whether the operation may execute;
 *   - whether evidence is sufficient;
 *   - whether a contradiction has been resolved.
 *
 * Intended boundary:
 *
 *   ApplicationContext
 *        ↓
 *   regime middleware
 *        ↓
 *   normalized regime
 *        ↓
 *   explicit transition, if any
 *        ↓
 *   OpenRisk
 *        ↓
 *   SAI operator
 *
 * Core invariant:
 *
 *   regime declaration != regime approval
 *   regime transition  != authority
 *   drift declaration  != drift resolution
 */

import {
  createChildContext,
  type ApplicationContext,
  type RegimeContext,
  type PartialRegimeContext,
} from "../../app/context";

import {
  createApplicationError,
} from "../../app/errors";


/**
 * Individual canonical regime dimensions.
 *
 * These mirror ApplicationContext while giving middleware callers a
 * narrow vocabulary for transition requests.
 */
export type CoherenceRegime =
  RegimeContext["coherence"];

export type DriftRegime =
  RegimeContext["drift"];

export type ParadoxRegime =
  RegimeContext["paradox"];


/**
 * Why the effective regime changed.
 *
 * The reason is descriptive lineage metadata. It does not prove the
 * transition was justified.
 */
export type RegimeTransitionReason =
  | "request"
  | "operator"
  | "evidence"
  | "boundary"
  | "review"
  | "system";


/**
 * Requested regime transition.
 *
 * Only explicitly supplied fields may change.
 */
export interface RegimeTransitionRequest {
  readonly target:
    PartialRegimeContext;

  readonly reason:
    RegimeTransitionReason;

  /**
   * Human-readable explanation supplied by the transition initiator.
   */
  readonly rationale?:
    string;
}


/**
 * Individual difference between two regimes.
 */
export interface RegimeChange {
  readonly dimension:
    string;

  readonly before:
    RegimeValue;

  readonly after:
    RegimeValue;
}


export type RegimeValue =
  | string
  | number
  | boolean
  | null;


/**
 * Explicit transition record.
 *
 * `changed=false` is a legitimate result. A caller may request a
 * transition that resolves to the already-active regime.
 */
export interface RegimeTransition {
  readonly id:
    string;

  readonly changed:
    boolean;

  readonly reason:
    RegimeTransitionReason;

  readonly rationale?:
    string;

  readonly from:
    RegimeContext;

  readonly to:
    RegimeContext;

  readonly changes:
    readonly RegimeChange[];
}


/**
 * Result of regime processing.
 *
 * A new child ApplicationContext is created only when the regime
 * actually changes.
 */
export interface RegimeResult {
  readonly context:
    ApplicationContext;

  readonly regime:
    RegimeContext;

  readonly transition?:
    RegimeTransition;
}


/**
 * Middleware contract.
 */
export interface RegimeMiddleware {
  /**
   * Normalize the currently declared regime without changing it.
   */
  inspect(
    context:
      ApplicationContext,
  ): RegimeResult;

  /**
   * Create an explicit regime transition.
   *
   * This records the requested structural change but does not approve
   * it for execution. OpenRisk remains downstream.
   */
  transition(
    context:
      ApplicationContext,

    request:
      RegimeTransitionRequest,
  ): RegimeResult;
}


/**
 * Construction options.
 */
export interface RegimeOptions {
  /**
   * Optional dimensions known to this deployment.
   *
   * When supplied, unknown extension dimensions are rejected rather
   * than silently admitted.
   *
   * Canonical dimensions such as rtt/coherence/drift/paradox are
   * always available and do not belong in this collection.
   */
  readonly permittedDimensions?:
    readonly string[];

  /**
   * Maximum number of extension regime dimensions admitted at once.
   */
  readonly maximumDimensions?:
    number;
}


/**
 * Create regime middleware.
 */
export function createRegimeMiddleware(
  options: RegimeOptions = {},
): RegimeMiddleware {
  const permittedDimensions =
    normalizePermittedDimensions(
      options.permittedDimensions,
    );

  const maximumDimensions =
    options.maximumDimensions
    ?? 32;

  validateMaximumDimensions(
    maximumDimensions,
  );

  return Object.freeze({
    inspect(
      context:
        ApplicationContext,
    ): RegimeResult {
      validateRegime(
        context.regime,
        {
          permittedDimensions,
          maximumDimensions,
        },
      );

      return deepFreeze({
        context,
        regime:
          context.regime,
      });
    },


    transition(
      context:
        ApplicationContext,

      request:
        RegimeTransitionRequest,
    ): RegimeResult {
      validateTransitionRequest(
        request,
      );

      validateRegime(
        context.regime,
        {
          permittedDimensions,
          maximumDimensions,
        },
      );

      const target =
        createTargetRegime(
          context.regime,
          request.target,
        );

      validateRegime(
        target,
        {
          permittedDimensions,
          maximumDimensions,
        },
      );

      const changes =
        compareRegimes(
          context.regime,
          target,
        );

      const transition:
        RegimeTransition =
        deepFreeze({
          id:
            createTransitionId(),

          changed:
            changes.length > 0,

          reason:
            request.reason,

          ...(request.rationale
            !== undefined
            ? {
                rationale:
                  request.rationale.trim(),
              }
            : {}),

          from:
            context.regime,

          to:
            target,

          changes,
        });


      // -----------------------------------------------------
      // No actual transition
      // -----------------------------------------------------

      if (
        !transition.changed
      ) {
        return deepFreeze({
          context,

          regime:
            context.regime,

          transition,
        });
      }


      // -----------------------------------------------------
      // Create attributable child context
      // -----------------------------------------------------

      const child =
        createChildContext(
          context,
          {
            /*
             * The objective does not change merely because the regime
             * changes.
             */
            objective:
              context.objective,

            regime: {
              id:
                target.id,

              rtt:
                target.rtt,

              coherence:
                target.coherence,

              drift:
                target.drift,

              paradox:
                target.paradox,

              dimensions:
                target.dimensions,
            },

            /*
             * Evidence, authority, consequence, observer, and labels
             * inherit through createChildContext().
             */
          },
        );

      return deepFreeze({
        context:
          child,

        regime:
          child.regime,

        transition,
      });
    },
  });
}


/**
 * Produce the requested target regime by overlaying only fields
 * explicitly supplied by the transition request.
 */
function createTargetRegime(
  current:
    RegimeContext,

  requested:
    PartialRegimeContext,
): RegimeContext {
  const dimensions =
    requested.dimensions
      === undefined
      ? current.dimensions
      : Object.freeze({
          ...current.dimensions,
          ...requested.dimensions,
        });

  return deepFreeze({
    id:
      requested.id
      ?? current.id,

    rtt:
      requested.rtt
      ?? current.rtt,

    coherence:
      requested.coherence
      ?? current.coherence,

    drift:
      requested.drift
      ?? current.drift,

    paradox:
      requested.paradox
      ?? current.paradox,

    dimensions,
  });
}


/**
 * Compare canonical and extension regime dimensions.
 *
 * Every changed value receives its own record so OpenRisk and lineage
 * do not need to reverse-engineer the transition later.
 */
function compareRegimes(
  before:
    RegimeContext,

  after:
    RegimeContext,
): readonly RegimeChange[] {
  const changes:
    RegimeChange[] = [];

  addChange(
    changes,
    "id",
    before.id,
    after.id,
  );

  addChange(
    changes,
    "rtt",
    before.rtt,
    after.rtt,
  );

  addChange(
    changes,
    "coherence",
    before.coherence,
    after.coherence,
  );

  addChange(
    changes,
    "drift",
    before.drift,
    after.drift,
  );

  addChange(
    changes,
    "paradox",
    before.paradox,
    after.paradox,
  );

  const dimensionNames =
    new Set([
      ...Object.keys(
        before.dimensions,
      ),
      ...Object.keys(
        after.dimensions,
      ),
    ]);

  for (
    const name
    of [...dimensionNames].sort()
  ) {
    addChange(
      changes,
      `dimensions.${name}`,
      before.dimensions[name]
      ?? null,
      after.dimensions[name]
      ?? null,
    );
  }

  return Object.freeze(
    changes.map(
      change =>
        Object.freeze(
          change,
        ),
    ),
  );
}


/**
 * Add a difference only when values are actually distinct.
 */
function addChange(
  changes:
    RegimeChange[],

  dimension:
    string,

  before:
    RegimeValue,

  after:
    RegimeValue,
): void {
  if (
    Object.is(
      before,
      after,
    )
  ) {
    return;
  }

  changes.push({
    dimension,
    before,
    after,
  });
}


/**
 * Validate an effective regime.
 *
 * Validation confirms structural shape only. It does not determine
 * whether the regime itself is semantically appropriate.
 */
function validateRegime(
  regime:
    RegimeContext,

  options: {
    readonly permittedDimensions:
      ReadonlySet<string>
      | null;

    readonly maximumDimensions:
      number;
  },
): void {
  validateRequiredString(
    regime.id,
    "regime.id",
  );

  validateCoherence(
    regime.coherence,
  );

  validateDrift(
    regime.drift,
  );

  validateParadox(
    regime.paradox,
  );

  const dimensions =
    Object.entries(
      regime.dimensions,
    );

  if (
    dimensions.length
    > options.maximumDimensions
  ) {
    throw createApplicationError(
      "INVALID_CONTEXT",
      "The declared regime contains too many dimensions.",
      {
        category:
          "request",

        status:
          400,

        retryable:
          false,

        expose:
          true,

        details: {
          maximum_dimensions:
            options.maximumDimensions,
        },
      },
    );
  }

  for (
    const [name, value]
    of dimensions
  ) {
    validateDimensionName(
      name,
    );

    validateDimensionValue(
      value,
      name,
    );

    if (
      options.permittedDimensions
      !== null
      && !options
        .permittedDimensions
        .has(name)
    ) {
      throw createApplicationError(
        "INVALID_CONTEXT",
        `Regime dimension "${name}" is not recognized by this runtime.`,
        {
          category:
            "request",

          status:
            400,

          retryable:
            false,

          expose:
            true,

          details: {
            dimension:
              name,
          },
        },
      );
    }
  }
}


/**
 * Validate the transition declaration.
 */
function validateTransitionRequest(
  request:
    RegimeTransitionRequest,
): void {
  switch (
    request.reason
  ) {
    case "request":
    case "operator":
    case "evidence":
    case "boundary":
    case "review":
    case "system":
      break;

    default:
      throw createApplicationError(
        "INVALID_CONTEXT",
        "The regime transition reason is invalid.",
        {
          category:
            "request",

          status:
            400,

          expose:
            true,
        },
      );
  }

  if (
    request.rationale
    !== undefined
    && request.rationale
      .trim()
      .length
      === 0
  ) {
    throw createApplicationError(
      "INVALID_CONTEXT",
      "Regime transition rationale cannot be empty when supplied.",
      {
        category:
          "request",

        status:
          400,

        expose:
          true,
      },
    );
  }
}


function validateCoherence(
  value:
    unknown,
): asserts value is CoherenceRegime {
  if (
    value !== "declared"
    && value !== "derived"
    && value !== "unknown"
  ) {
    throw invalidCanonicalDimension(
      "coherence",
    );
  }
}


function validateDrift(
  value:
    unknown,
): asserts value is DriftRegime {
  if (
    value !== "bounded"
    && value !== "unbounded"
    && value !== "unknown"
  ) {
    throw invalidCanonicalDimension(
      "drift",
    );
  }
}


function validateParadox(
  value:
    unknown,
): asserts value is ParadoxRegime {
  if (
    value !== "structural"
    && value !== "operational"
    && value !== "none"
    && value !== "unknown"
  ) {
    throw invalidCanonicalDimension(
      "paradox",
    );
  }
}


function invalidCanonicalDimension(
  dimension:
    string,
) {
  return createApplicationError(
    "INVALID_CONTEXT",
    `The declared ${dimension} regime is invalid.`,
    {
      category:
        "request",

      status:
        400,

      retryable:
        false,

      expose:
        true,

      details: {
        dimension,
      },
    },
  );
}


/**
 * Extension dimension names are intentionally conservative so they
 * remain safe as registry keys, lineage paths, and diagnostics.
 */
function validateDimensionName(
  value:
    string,
): void {
  if (
    value.length === 0
    || value.length > 64
    || !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw createApplicationError(
      "INVALID_CONTEXT",
      "A regime dimension has an invalid name.",
      {
        category:
          "request",

        status:
          400,

        expose:
          true,
      },
    );
  }
}


/**
 * ApplicationContext already restricts extension values at the type
 * level. Runtime validation protects JSON/request-created objects.
 */
function validateDimensionValue(
  value:
    unknown,

  name:
    string,
): asserts value is string | number | boolean {
  if (
    typeof value !== "string"
    && typeof value !== "number"
    && typeof value !== "boolean"
  ) {
    throw createApplicationError(
      "INVALID_CONTEXT",
      `Regime dimension "${name}" has an unsupported value.`,
      {
        category:
          "request",

        status:
          400,

        expose:
          true,

        details: {
          dimension:
            name,
        },
      },
    );
  }

  if (
    typeof value === "string"
    && value.trim().length
      === 0
  ) {
    throw createApplicationError(
      "INVALID_CONTEXT",
      `Regime dimension "${name}" cannot be an empty string.`,
      {
        category:
          "request",

        status:
          400,

        expose:
          true,

        details: {
          dimension:
            name,
        },
      },
    );
  }

  if (
    typeof value === "number"
    && !Number.isFinite(
      value,
    )
  ) {
    throw createApplicationError(
      "INVALID_CONTEXT",
      `Regime dimension "${name}" must be a finite number.`,
      {
        category:
          "request",

        status:
          400,

        expose:
          true,

        details: {
          dimension:
            name,
        },
      },
    );
  }
}


/**
 * Normalize a configured allow-list of extension dimensions.
 */
function normalizePermittedDimensions(
  values:
    readonly string[]
    | undefined,
): ReadonlySet<string> | null {
  if (
    values === undefined
  ) {
    return null;
  }

  const normalized =
    new Set<string>();

  for (
    const value
    of values
  ) {
    validateDimensionName(
      value,
    );

    normalized.add(
      value,
    );
  }

  return normalized;
}


function validateMaximumDimensions(
  value:
    number,
): void {
  if (
    !Number.isInteger(
      value,
    )
    || value < 0
    || value > 256
  ) {
    throw new RegimeConfigurationError(
      "INVALID_MAXIMUM_DIMENSIONS",
      "maximumDimensions must be an integer from 0 through 256.",
    );
  }
}


function validateRequiredString(
  value:
    string,

  field:
    string,
): void {
  if (
    value.trim().length
    === 0
  ) {
    throw createApplicationError(
      "INVALID_CONTEXT",
      `${field} cannot be empty.`,
      {
        category:
          "request",

        status:
          400,

        expose:
          true,
      },
    );
  }
}


function createTransitionId():
  string {
  return `regime_${crypto.randomUUID()}`;
}


/**
 * RegimeConfigurationError represents invalid middleware
 * configuration rather than an invalid caller-supplied regime.
 */
export class RegimeConfigurationError
  extends Error {

  readonly code:
    string;

  constructor(
    code:
      string,

    message:
      string,
  ) {
    super(message);

    this.name =
      "RegimeConfigurationError";

    this.code =
      code;
  }
}


/**
 * Freeze ordinary regime records owned by this boundary.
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
    prototype
      !== Object.prototype
    && prototype
      !== Array.prototype
    && prototype
      !== null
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
