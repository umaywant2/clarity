/**
 * NIMMS / SAI
 * Observer context.
 *
 * ObserverContext defines the attributable structural position from
 * which material is observed, declared, generated, or otherwise
 * presented to SAI.
 *
 * It records:
 *
 *   - who or what the observer is;
 *   - the observer kind;
 *   - the structural source through which it is participating;
 *   - the observer's epistemic posture;
 *   - the observation frame and optional subject;
 *   - temporal attribution;
 *   - explicit labels and metadata;
 *   - optional parent observer context.
 *
 * It does NOT:
 *
 *   - authenticate the observer;
 *   - grant authority;
 *   - establish trust;
 *   - establish truth;
 *   - classify consequence;
 *   - approve tool use;
 *   - approve model output;
 *   - expand the evidence boundary;
 *   - convert generated material into observation;
 *   - convert identity into lineage.
 *
 * Core invariants:
 *
 *   observer identity != authority
 *   observer identity != source identity
 *   observer kind     != trust level
 *   observation       != truth
 *   generated         != observed
 *   model             != authority
 *   tool              != authority
 *   source reference  != lineage
 *   parent context    != causal proof
 */

import type {
  SaiEpistemicState,
  SaiObserverKind,
  SaiRecordType,
} from "../vocabulary";

import {
  isSaiEpistemicState,
  isSaiObserverKind,
  isSaiRecordType,
} from "../vocabulary";


/**
 * Observer-context discriminator.
 *
 * This helps repository and adapter boundaries distinguish observer
 * context from other ordinary structural records without pretending it
 * is itself a canonical SaiRecord.
 */
export const OBSERVER_CONTEXT_TYPE =
  "observer-context" as const;


/**
 * Observer identity.
 *
 * Identity is structural attribution only.
 *
 * Authority remains an independent OpenIAM decision.
 */
export interface ObserverIdentity {
  readonly id:
    string;

  readonly kind:
    SaiObserverKind;

  /**
   * Structural source through which this observer is participating.
   *
   * Examples might include an application adapter, import channel,
   * deterministic subsystem, tool adapter, or model adapter.
   *
   * It is deliberately opaque to the SAI core.
   */
  readonly source:
    string;

  readonly label?:
    string;
}


/**
 * Public observer-kind alias expected by the SAI barrel.
 */
export type ObserverKind =
  SaiObserverKind;


/**
 * Structural subject being observed or presented.
 *
 * Subject identity does not establish that the subject exists, is
 * current, is trusted, or has authority.
 */
export interface ObserverSubject {
  readonly id:
    string;

  readonly type?:
    SaiRecordType;

  readonly reference?:
    string;
}


/**
 * Frame describing the observer's structural position.
 *
 * This does not describe authority or consequence.
 *
 * `direct`
 *     Observer represents direct source-facing intake.
 *
 * `mediated`
 *     Material passes through another technical or human layer.
 *
 * `derived`
 *     Observer context was constructed from attributable prior
 *     structural material.
 *
 * `generated`
 *     Context surrounds generated material.
 *
 * `recalled`
 *     Context surrounds previously recorded material being recalled.
 *
 * `unknown`
 *     Observation position cannot currently be classified.
 */
export const OBSERVER_FRAMES =
  Object.freeze([
    "direct",
    "mediated",
    "derived",
    "generated",
    "recalled",
    "unknown",
  ] as const);


export type ObserverFrame =
  typeof OBSERVER_FRAMES[number];


/**
 * Temporal attribution retained by observer context.
 *
 * `observedAt`
 *     Source-attributed time, when one exists.
 *
 * `receivedAt`
 *     Time the material entered this SAI observation boundary.
 *
 * `contextCreatedAt`
 *     Time this observer context was created.
 *
 * Source time may be absent. Receipt and context creation may not.
 */
export interface ObserverTemporalContext {
  readonly observedAt?:
    string;

  readonly receivedAt:
    string;

  readonly contextCreatedAt:
    string;
}


/**
 * Recursive JSON-compatible observer metadata.
 *
 * Metadata remains descriptive. It does not become evidence, authority,
 * trust, or lineage merely because it is attached to the observer.
 */
export type ObserverMetadataValue =
  | string
  | number
  | boolean
  | null
  | readonly ObserverMetadataValue[]
  | {
      readonly [
        key: string
      ]: ObserverMetadataValue;
    };


export type ObserverMetadata =
  Readonly<
    Record<
      string,
      ObserverMetadataValue
    >
  >;


/**
 * Canonical immutable observer context.
 */
export interface ObserverContext {
  readonly id:
    string;

  readonly type:
    typeof OBSERVER_CONTEXT_TYPE;

  readonly observer:
    ObserverIdentity;

  /**
   * Epistemic posture of the material presented through this context.
   *
   * This describes the material's posture at the observer boundary. It
   * is not a truth score.
   */
  readonly epistemicStatus:
    SaiEpistemicState;

  readonly frame:
    ObserverFrame;

  readonly subject?:
    ObserverSubject;

  /**
   * Parent observer context when this context was explicitly derived
   * from another observation position.
   *
   * Parentage is attribution, not causation.
   */
  readonly parentContextId?:
    string;

  readonly temporal:
    ObserverTemporalContext;

  readonly labels:
    readonly string[];

  readonly metadata:
    ObserverMetadata;
}


/**
 * Input accepted by createObserverContext().
 *
 * Optional collections and metadata receive immutable empty defaults.
 */
export interface CreateObserverContextInput {
  readonly id:
    string;

  readonly observer:
    ObserverIdentity;

  readonly epistemicStatus:
    SaiEpistemicState;

  readonly frame?:
    ObserverFrame;

  readonly subject?:
    ObserverSubject;

  readonly parentContextId?:
    string;

  readonly temporal:
    {
      readonly observedAt?:
        string;

      readonly receivedAt:
        string;

      readonly contextCreatedAt?:
        string;
    };

  readonly labels?:
    readonly string[];

  readonly metadata?:
    ObserverMetadata;
}


/**
 * Create one canonical immutable observer context.
 *
 * The factory validates before cloning and freezing. It does not repair
 * contradictory observer declarations.
 */
export function createObserverContext(
  input:
    CreateObserverContextInput,
): ObserverContext {
  validateObserverInput(
    input,
  );

  const contextCreatedAt =
    input.temporal.contextCreatedAt
    ?? input.temporal.receivedAt;

  const context:
    ObserverContext = {
      id:
        input.id,

      type:
        OBSERVER_CONTEXT_TYPE,

      observer:
        Object.freeze({
          id:
            input.observer.id,

          kind:
            input.observer.kind,

          source:
            input.observer.source,

          ...(input.observer.label
            !== undefined
            ? {
                label:
                  input.observer.label,
              }
            : {}),
        }),

      epistemicStatus:
        input.epistemicStatus,

      frame:
        input.frame
        ?? inferDefaultFrame(
          input.observer.kind,
          input.epistemicStatus,
        ),

      ...(input.subject
        !== undefined
        ? {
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
              }),
          }
        : {}),

      ...(input.parentContextId
        !== undefined
        ? {
            parentContextId:
              input.parentContextId,
          }
        : {}),

      temporal:
        Object.freeze({
          ...(input.temporal.observedAt
            !== undefined
            ? {
                observedAt:
                  input.temporal
                    .observedAt,
              }
            : {}),

          receivedAt:
            input.temporal.receivedAt,

          contextCreatedAt,
        }),

      labels:
        frozenStrings(
          input.labels
          ?? [],
        ),

      metadata:
        freezeOrdinaryValue(
          cloneMetadata(
            input.metadata
            ?? {},
          ),
        ),
    };

  return freezeOrdinaryValue(
    context,
  );
}


/**
 * Validate an observer context crossing a repository, serialization,
 * adapter, or test boundary.
 */
export function assertObserverContext(
  value:
    unknown,
): asserts value is ObserverContext {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observerContextError(
      "INVALID_OBSERVER_CONTEXT",
      "Observer context must be an ordinary object.",
    );
  }

  if (
    value.type
    !== OBSERVER_CONTEXT_TYPE
  ) {
    throw observerContextError(
      "INVALID_OBSERVER_CONTEXT_TYPE",
      "Observer context has an invalid type discriminator.",
      "observerContext.type",
    );
  }

  validateRequiredString(
    value.id,
    "observerContext.id",
  );

  validateObserverIdentity(
    value.observer,
  );

  if (
    !isSaiEpistemicState(
      value.epistemicStatus,
    )
  ) {
    throw observerContextError(
      "INVALID_OBSERVER_EPISTEMIC_STATUS",
      "Observer context has an unsupported epistemic status.",
      "observerContext.epistemicStatus",
    );
  }

  if (
    !isObserverFrame(
      value.frame,
    )
  ) {
    throw observerContextError(
      "INVALID_OBSERVER_FRAME",
      "Observer context has an unsupported observation frame.",
      "observerContext.frame",
    );
  }

  if (
    value.subject
    !== undefined
  ) {
    validateSubject(
      value.subject,
    );
  }

  if (
    value.parentContextId
    !== undefined
  ) {
    validateRequiredString(
      value.parentContextId,
      "observerContext.parentContextId",
    );
  }

  validateTemporalContext(
    value.temporal,
  );

  validateStringCollection(
    value.labels,
    "observerContext.labels",
  );

  validateMetadata(
    value.metadata,
  );

  validateObserverSemantics(
    value as unknown as
      ObserverContext,
  );
}


/**
 * Non-throwing observer-context guard.
 */
export function isObserverContext(
  value:
    unknown,
): value is ObserverContext {
  try {
    assertObserverContext(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Observer-frame guard.
 */
export function isObserverFrame(
  value:
    unknown,
): value is ObserverFrame {
  return (
    typeof value
    === "string"
    && (
      OBSERVER_FRAMES as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Adapter helper for the observer shape currently required by
 * SaiKernelContext.
 *
 * This deliberately returns observer identity only. Evidence,
 * objective, regime, authority, and risk remain separate boundaries.
 */
export function toKernelObserver(
  context:
    ObserverContext,
): {
  readonly id:
    string;

  readonly type:
    SaiObserverKind;

  readonly source:
    string;

  readonly label?:
    string;
} {
  assertObserverContext(
    context,
  );

  return Object.freeze({
    id:
      context.observer.id,

    type:
      context.observer.kind,

    source:
      context.observer.source,

    ...(context.observer.label
      !== undefined
      ? {
          label:
            context.observer.label,
        }
      : {}),
  });
}


/**
 * Create a child observer context without mutating its parent.
 *
 * The child must provide its own identity, temporal boundary, and
 * epistemic posture. Only parent attribution is inherited
 * automatically.
 */
export function createChildObserverContext(
  parent:
    ObserverContext,

  input:
    Omit<
      CreateObserverContextInput,
      "parentContextId"
    >,
): ObserverContext {
  assertObserverContext(
    parent,
  );

  if (
    input.id === parent.id
  ) {
    throw observerContextError(
      "SELF_PARENT_OBSERVER_CONTEXT",
      "A child observer context must have a distinct context identity.",
      "observerContext.id",
      [
        input.id,
      ],
    );
  }

  return createObserverContext({
    ...input,

    parentContextId:
      parent.id,
  });
}


/**
 * Validate factory input.
 */
function validateObserverInput(
  input:
    CreateObserverContextInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw observerContextError(
      "INVALID_OBSERVER_CONTEXT_INPUT",
      "Observer context input must be an ordinary object.",
    );
  }

  validateRequiredString(
    input.id,
    "observerContext.id",
  );

  validateObserverIdentity(
    input.observer,
  );

  if (
    !isSaiEpistemicState(
      input.epistemicStatus,
    )
  ) {
    throw observerContextError(
      "INVALID_OBSERVER_EPISTEMIC_STATUS",
      "Observer context has an unsupported epistemic status.",
      "observerContext.epistemicStatus",
    );
  }

  if (
    input.frame !== undefined
    && !isObserverFrame(
      input.frame,
    )
  ) {
    throw observerContextError(
      "INVALID_OBSERVER_FRAME",
      "Observer context has an unsupported observation frame.",
      "observerContext.frame",
    );
  }

  if (
    input.subject !== undefined
  ) {
    validateSubject(
      input.subject,
    );
  }

  if (
    input.parentContextId
    !== undefined
  ) {
    validateRequiredString(
      input.parentContextId,
      "observerContext.parentContextId",
    );
  }

  validateTemporalContext({
    ...(input.temporal.observedAt
      !== undefined
      ? {
          observedAt:
            input.temporal.observedAt,
        }
      : {}),

    receivedAt:
      input.temporal.receivedAt,

    contextCreatedAt:
      input.temporal.contextCreatedAt
      ?? input.temporal.receivedAt,
  });

  validateStringCollection(
    input.labels
    ?? [],
    "observerContext.labels",
  );

  validateMetadata(
    input.metadata
    ?? {},
  );

  const normalized:
    ObserverContext = {
      id:
        input.id,

      type:
        OBSERVER_CONTEXT_TYPE,

      observer:
        input.observer,

      epistemicStatus:
        input.epistemicStatus,

      frame:
        input.frame
        ?? inferDefaultFrame(
          input.observer.kind,
          input.epistemicStatus,
        ),

      ...(input.subject
        !== undefined
        ? {
            subject:
              input.subject,
          }
        : {}),

      ...(input.parentContextId
        !== undefined
        ? {
            parentContextId:
              input.parentContextId,
          }
        : {}),

      temporal: {
        ...(input.temporal.observedAt
          !== undefined
          ? {
              observedAt:
                input.temporal
                  .observedAt,
            }
          : {}),

        receivedAt:
          input.temporal.receivedAt,

        contextCreatedAt:
          input.temporal
            .contextCreatedAt
          ?? input.temporal
            .receivedAt,
      },

      labels:
        input.labels
        ?? [],

      metadata:
        input.metadata
        ?? {},
    };

  validateObserverSemantics(
    normalized,
  );
}


/**
 * Validate observer identity.
 */
function validateObserverIdentity(
  value:
    unknown,
): asserts value is ObserverIdentity {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observerContextError(
      "INVALID_OBSERVER_IDENTITY",
      "Observer identity must be an ordinary object.",
      "observerContext.observer",
    );
  }

  validateRequiredString(
    value.id,
    "observerContext.observer.id",
  );

  if (
    !isSaiObserverKind(
      value.kind,
    )
  ) {
    throw observerContextError(
      "INVALID_OBSERVER_KIND",
      "Observer identity has an unsupported kind.",
      "observerContext.observer.kind",
    );
  }

  validateRequiredString(
    value.source,
    "observerContext.observer.source",
  );

  if (
    value.label !== undefined
  ) {
    validateRequiredString(
      value.label,
      "observerContext.observer.label",
    );
  }
}


/**
 * Validate optional structural subject.
 */
function validateSubject(
  value:
    unknown,
): asserts value is ObserverSubject {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observerContextError(
      "INVALID_OBSERVER_SUBJECT",
      "Observer subject must be an ordinary object.",
      "observerContext.subject",
    );
  }

  validateRequiredString(
    value.id,
    "observerContext.subject.id",
  );

  if (
    value.type !== undefined
    && !isSaiRecordType(
      value.type,
    )
  ) {
    throw observerContextError(
      "INVALID_OBSERVER_SUBJECT_TYPE",
      "Observer subject has an unsupported record type.",
      "observerContext.subject.type",
    );
  }

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "observerContext.subject.reference",
    );
  }
}


/**
 * Validate temporal attribution.
 */
function validateTemporalContext(
  value:
    unknown,
): asserts value is ObserverTemporalContext {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observerContextError(
      "INVALID_OBSERVER_TEMPORAL_CONTEXT",
      "Observer temporal context must be an ordinary object.",
      "observerContext.temporal",
    );
  }

  if (
    value.observedAt
    !== undefined
  ) {
    validateTimestamp(
      value.observedAt,
      "observerContext.temporal.observedAt",
    );
  }

  validateTimestamp(
    value.receivedAt,
    "observerContext.temporal.receivedAt",
  );

  validateTimestamp(
    value.contextCreatedAt,
    "observerContext.temporal.contextCreatedAt",
  );

  if (
    value.observedAt !== undefined
    && Date.parse(
      value.observedAt,
    )
    > Date.parse(
      value.receivedAt,
    )
  ) {
    throw observerContextError(
      "OBSERVATION_AFTER_RECEIPT",
      "Source observation time cannot follow receipt time.",
      "observerContext.temporal.observedAt",
    );
  }

  if (
    Date.parse(
      value.contextCreatedAt,
    )
    < Date.parse(
      value.receivedAt,
    )
  ) {
    throw observerContextError(
      "CONTEXT_CREATED_BEFORE_RECEIPT",
      "Observer context cannot be created before its material was received.",
      "observerContext.temporal.contextCreatedAt",
    );
  }
}


/**
 * Validate cross-field observer semantics.
 */
function validateObserverSemantics(
  value:
    ObserverContext,
): void {
  if (
    value.parentContextId
    === value.id
  ) {
    throw observerContextError(
      "SELF_PARENT_OBSERVER_CONTEXT",
      "Observer context cannot be its own parent.",
      "observerContext.parentContextId",
      [
        value.id,
      ],
    );
  }

  /*
   * A model observer originates generated material.
   *
   * This is an epistemic boundary, not a quality judgment.
   */
  if (
    value.observer.kind === "model"
    && value.epistemicStatus
    !== "generated"
  ) {
    throw observerContextError(
      "MODEL_OBSERVER_NOT_GENERATED",
      "Model-observer material must retain generated epistemic status.",
      "observerContext.epistemicStatus",
    );
  }

  /*
   * Generated observation frames must remain generated.
   */
  if (
    value.frame === "generated"
    && value.epistemicStatus
    !== "generated"
  ) {
    throw observerContextError(
      "GENERATED_FRAME_STATUS_MISMATCH",
      "A generated observer frame must retain generated epistemic status.",
      "observerContext.epistemicStatus",
    );
  }

  /*
   * Generated epistemic material cannot claim a direct frame.
   *
   * A human may directly submit a declaration, but generated material
   * remains generated regardless of who submitted it.
   */
  if (
    value.epistemicStatus
    === "generated"
    && value.frame === "direct"
  ) {
    throw observerContextError(
      "GENERATED_DIRECT_FRAME",
      "Generated material cannot claim a direct observation frame.",
      "observerContext.frame",
    );
  }

  /*
   * Derived frame must have an attributable parent observer context.
   */
  if (
    value.frame === "derived"
    && value.parentContextId
    === undefined
  ) {
    throw observerContextError(
      "DERIVED_CONTEXT_WITHOUT_PARENT",
      "A derived observer context must identify its parent context.",
      "observerContext.parentContextId",
    );
  }

  /*
   * Direct source observations are the only frame allowed to use
   * `observed` epistemic status.
   *
   * This prevents mediated, recalled, generated, or derived material
   * from silently becoming direct observation.
   */
  if (
    value.epistemicStatus
    === "observed"
    && value.frame !== "direct"
  ) {
    throw observerContextError(
      "OBSERVED_STATUS_FRAME_MISMATCH",
      "Observed epistemic status requires a direct observer frame.",
      "observerContext.frame",
    );
  }
}


/**
 * Infer a conservative default frame.
 *
 * Defaults must never promote epistemic status.
 */
function inferDefaultFrame(
  kind:
    SaiObserverKind,

  epistemicStatus:
    SaiEpistemicState,
): ObserverFrame {
  if (
    kind === "model"
    || epistemicStatus
    === "generated"
  ) {
    return "generated";
  }

  if (
    epistemicStatus === "observed"
  ) {
    return "direct";
  }

  return "mediated";
}


/**
 * Validate recursive JSON-compatible metadata.
 */
function validateMetadata(
  value:
    unknown,

  path:
    string =
      "observerContext.metadata",

  seen:
    WeakSet<object> =
      new WeakSet<object>(),
): asserts value is ObserverMetadata {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observerContextError(
      "INVALID_OBSERVER_METADATA",
      "Observer metadata must be an ordinary object.",
      path,
    );
  }

  validateMetadataValue(
    value,
    path,
    seen,
  );
}


function validateMetadataValue(
  value:
    unknown,

  path:
    string,

  seen:
    WeakSet<object>,
): void {
  if (
    value === null
    || typeof value === "string"
    || typeof value === "boolean"
  ) {
    return;
  }

  if (
    typeof value === "number"
  ) {
    if (
      !Number.isFinite(
        value,
      )
    ) {
      throw observerContextError(
        "INVALID_OBSERVER_METADATA",
        "Observer metadata numbers must be finite.",
        path,
      );
    }

    return;
  }

  if (
    typeof value !== "object"
  ) {
    throw observerContextError(
      "INVALID_OBSERVER_METADATA",
      "Observer metadata must be JSON-compatible.",
      path,
    );
  }

  if (
    seen.has(
      value,
    )
  ) {
    throw observerContextError(
      "CYCLIC_OBSERVER_METADATA",
      "Observer metadata cannot contain cycles.",
      path,
    );
  }

  seen.add(
    value,
  );

  if (
    Array.isArray(
      value,
    )
  ) {
    for (
      const [
        index,
        item,
      ]
      of value.entries()
    ) {
      validateMetadataValue(
        item,
        `${path}[${index}]`,
        seen,
      );
    }

    seen.delete(
      value,
    );

    return;
  }

  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw observerContextError(
      "INVALID_OBSERVER_METADATA",
      "Observer metadata cannot contain host or provider objects.",
      path,
    );
  }

  for (
    const [
      key,
      item,
    ]
    of Object.entries(
      value,
    )
  ) {
    validateRequiredString(
      key,
      `${path} key`,
    );

    validateMetadataValue(
      item,
      `${path}.${key}`,
      seen,
    );
  }

  seen.delete(
    value,
  );
}


/**
 * Clone metadata before freezing.
 */
function cloneMetadata(
  value:
    ObserverMetadata,
): ObserverMetadata {
  return cloneMetadataValue(
    value,
  ) as ObserverMetadata;
}


function cloneMetadataValue(
  value:
    ObserverMetadataValue,
): ObserverMetadataValue {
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
    return value.map(
      item =>
        cloneMetadataValue(
          item,
        ),
    );
  }

  return Object.fromEntries(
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
        cloneMetadataValue(
          item,
        ),
      ],
    ),
  );
}


/**
 * Observer-context error vocabulary.
 *
 * These failures represent malformed observer attribution or impossible
 * context structure.
 *
 * They do not mean:
 *
 *   - the observer is untrusted;
 *   - the observer lacks authority;
 *   - the material is false;
 *   - evidence is insufficient;
 *   - OpenRisk denied execution;
 *   - a model generated low-quality material.
 */
export type ObserverContextErrorCode =
  | "INVALID_OBSERVER_CONTEXT_INPUT"
  | "INVALID_OBSERVER_CONTEXT"
  | "INVALID_OBSERVER_CONTEXT_TYPE"
  | "INVALID_OBSERVER_IDENTITY"
  | "INVALID_OBSERVER_KIND"
  | "INVALID_OBSERVER_EPISTEMIC_STATUS"
  | "INVALID_OBSERVER_FRAME"
  | "INVALID_OBSERVER_SUBJECT"
  | "INVALID_OBSERVER_SUBJECT_TYPE"
  | "INVALID_OBSERVER_TEMPORAL_CONTEXT"
  | "OBSERVATION_AFTER_RECEIPT"
  | "CONTEXT_CREATED_BEFORE_RECEIPT"
  | "SELF_PARENT_OBSERVER_CONTEXT"
  | "MODEL_OBSERVER_NOT_GENERATED"
  | "GENERATED_FRAME_STATUS_MISMATCH"
  | "GENERATED_DIRECT_FRAME"
  | "DERIVED_CONTEXT_WITHOUT_PARENT"
  | "OBSERVED_STATUS_FRAME_MISMATCH"
  | "INVALID_OBSERVER_METADATA"
  | "CYCLIC_OBSERVER_METADATA"
  | "INVALID_OBSERVER_TIMESTAMP"
  | "INVALID_OBSERVER_VALUE"
  | "DUPLICATE_OBSERVER_VALUE";


export interface ObserverContextErrorOptions {
  readonly code:
    ObserverContextErrorCode;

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
 * Canonical observer-context failure.
 */
export class ObserverContextError
  extends Error {

  readonly code:
    ObserverContextErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      ObserverContextErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "ObserverContextError";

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
 * Construct a bounded observer-context error.
 */
function observerContextError(
  code:
    ObserverContextErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): ObserverContextError {
  return new ObserverContextError({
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
    throw observerContextError(
      "INVALID_OBSERVER_VALUE",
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
    throw observerContextError(
      "DUPLICATE_OBSERVER_VALUE",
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
    throw observerContextError(
      "INVALID_OBSERVER_VALUE",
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
    throw observerContextError(
      "INVALID_OBSERVER_TIMESTAMP",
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
 * Freeze ordinary observer-owned values.
 */
function freezeOrdinaryValue<T>(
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
    freezeOrdinaryValue(
      child,
    );
  }

  return Object.freeze(
    value,
  );
}
