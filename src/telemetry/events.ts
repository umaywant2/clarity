/**
 * NIMMS / Telemetry
 * Canonical telemetry-event boundary.
 *
 * A TelemetryEvent is an immutable, portable observation about system
 * activity.
 *
 * It preserves:
 *
 *   - stable event identity;
 *   - explicit event name and category;
 *   - producer identity;
 *   - event severity;
 *   - portable attributes;
 *   - correlation and causation identifiers;
 *   - optional trace and span identifiers;
 *   - explicit subject references;
 *   - reasoning attribution;
 *   - occurrence and recording timestamps;
 *   - evidence, assumptions, unknowns, and conflicts.
 *
 * It does NOT:
 *
 *   - send telemetry;
 *   - persist telemetry;
 *   - authenticate producers;
 *   - authorize operations;
 *   - prove that an observed operation succeeded;
 *   - prove that attributes are true;
 *   - interpret metrics;
 *   - infer failures;
 *   - infer user intent;
 *   - create distributed tracing infrastructure;
 *   - silently collect personal information;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   event recorded          != event transmitted
 *   event observed          != event verified
 *   severity                != certainty
 *   error event             != root cause established
 *   success event           != effect independently confirmed
 *   producer identified     != producer authenticated
 *   subject referenced      != subject authorized
 *   correlation ID          != causation ID
 *   trace ID                != causal proof
 *   telemetry present       != tracking consent
 */

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";

import type {
  ToolValue,
} from "../tools/tool";

import {
  isToolValue,
} from "../tools/tool";


/**
 * Structural discriminator.
 */
export const TELEMETRY_EVENT_TYPE =
  "nimms-telemetry-event" as const;


/**
 * Stable event identity.
 */
export type TelemetryEventId =
  string;


/**
 * Correlation identifiers.
 */
export type TelemetryCorrelationId =
  string;


export type TelemetryCausationId =
  string;


/**
 * Trace identifiers.
 *
 * These are opaque identifiers at this boundary. This module does not
 * impose OpenTelemetry or another tracing implementation.
 */
export type TelemetryTraceId =
  string;


export type TelemetrySpanId =
  string;


/**
 * Event categories.
 */
export const TELEMETRY_EVENT_CATEGORIES =
  Object.freeze([
    "system",
    "operation",
    "request",
    "result",
    "tool",
    "model",
    "queue",
    "auth",
    "mcp",
    "persistence",
    "reasoning",
    "security",
    "custom",
    "unknown",
  ] as const);


export type TelemetryEventCategory =
  typeof TELEMETRY_EVENT_CATEGORIES[number];


/**
 * Event severity.
 *
 * Severity describes the producer's classification of the event. It is
 * not a confidence or truth score.
 */
export const TELEMETRY_EVENT_SEVERITIES =
  Object.freeze([
    "debug",
    "information",
    "warning",
    "error",
    "critical",
    "unknown",
  ] as const);


export type TelemetryEventSeverity =
  typeof TELEMETRY_EVENT_SEVERITIES[number];


/**
 * Producer kinds.
 */
export const TELEMETRY_PRODUCER_KINDS =
  Object.freeze([
    "system",
    "service",
    "worker",
    "process",
    "agent",
    "tool",
    "model",
    "queue",
    "external",
    "custom",
    "unknown",
  ] as const);


export type TelemetryProducerKind =
  typeof TELEMETRY_PRODUCER_KINDS[number];


/**
 * Subject kinds.
 *
 * Subjects are references only. They do not embed executable or mutable
 * domain objects.
 */
export const TELEMETRY_SUBJECT_KINDS =
  Object.freeze([
    "user",
    "principal",
    "request",
    "result",
    "tool",
    "model",
    "message",
    "observation",
    "resource",
    "session",
    "operation",
    "custom",
    "unknown",
  ] as const);


export type TelemetrySubjectKind =
  typeof TELEMETRY_SUBJECT_KINDS[number];


/**
 * Event producer.
 */
export interface TelemetryProducer {
  readonly id:
    string;

  readonly kind:
    TelemetryProducerKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly label?:
    string;

  readonly unknowns:
    readonly string[];
}


/**
 * Event subject.
 */
export interface TelemetrySubject {
  readonly id:
    string;

  readonly kind:
    TelemetrySubjectKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly label?:
    string;

  readonly unknowns:
    readonly string[];
}


/**
 * Optional distributed-trace references.
 *
 * These values preserve identifiers supplied by another trace boundary.
 * Their presence does not establish causal correctness.
 */
export interface TelemetryTraceContext {
  readonly traceId:
    TelemetryTraceId;

  readonly spanId?:
    TelemetrySpanId;

  readonly parentSpanId?:
    TelemetrySpanId;
}


/**
 * Canonical immutable telemetry event.
 */
export interface TelemetryEvent {
  readonly id:
    TelemetryEventId;

  readonly type:
    typeof TELEMETRY_EVENT_TYPE;

  /**
   * Stable structural event name.
   *
   * Examples:
   *
   *   tool.request.created
   *   tool.execution.completed
   *   model.route.selected
   *   queue.message.submitted
   *   auth.authorization.denied
   */
  readonly name:
    string;

  readonly category:
    TelemetryEventCategory;

  /**
   * Required when category is custom.
   */
  readonly customCategory?:
    string;

  readonly severity:
    TelemetryEventSeverity;

  readonly producer:
    TelemetryProducer;

  readonly subject?:
    TelemetrySubject;

  /**
   * Portable event attributes.
   *
   * Sensitive information should not be added merely because this field
   * exists. Privacy policy belongs at the telemetry collection boundary.
   */
  readonly attributes:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

  readonly correlationId?:
    TelemetryCorrelationId;

  readonly causationId?:
    TelemetryCausationId;

  readonly trace?:
    TelemetryTraceContext;

  readonly attribution:
    ReasoningAttribution;

  /**
   * Time at which the represented activity occurred.
   */
  readonly occurredAt:
    string;

  /**
   * Time at which this telemetry artifact was materialized.
   */
  readonly recordedAt:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Telemetry-event creation input.
 */
export interface CreateTelemetryEventInput {
  readonly name:
    string;

  readonly category:
    TelemetryEventCategory;

  readonly customCategory?:
    string;

  readonly severity?:
    TelemetryEventSeverity;

  readonly producer:
    TelemetryProducer;

  readonly subject?:
    TelemetrySubject;

  readonly attributes?:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

  readonly correlationId?:
    TelemetryCorrelationId;

  readonly causationId?:
    TelemetryCausationId;

  readonly trace?:
    TelemetryTraceContext;

  readonly occurredAt?:
    string;

  readonly evidenceIds?:
    readonly string[];

  readonly assumptionIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];
}


/**
 * Runtime.
 */
export interface TelemetryEventRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Create one canonical telemetry event.
 *
 * This creates an event artifact only. No collector, exporter, storage
 * system, or network operation is invoked.
 */
export function createTelemetryEvent(
  input:
    CreateTelemetryEventInput,

  attribution:
    ReasoningAttribution,

  runtimeInput?:
    Partial<
      TelemetryEventRuntime
    >,
): TelemetryEvent {
  validateCreateInput(
    input,
  );

  validateAttribution(
    attribution,
  );

  const runtime =
    createRuntime(
      runtimeInput,
    );

  const recordedAt =
    runtime.now();

  validateTimestamp(
    recordedAt,
    "telemetryEvent.recordedAt",
  );

  const occurredAt =
    input.occurredAt
    ?? recordedAt;

  validateTimestamp(
    occurredAt,
    "telemetryEvent.occurredAt",
  );

  /*
   * A telemetry record may legitimately be materialized after the
   * represented event occurred, but not before it according to the
   * supplied clock.
   */
  if (
    Date.parse(
      occurredAt,
    ) > Date.parse(
      recordedAt,
    )
  ) {
    throw telemetryEventError(
      "INVALID_TELEMETRY_EVENT_TIME",
      "Telemetry occurredAt cannot follow recordedAt.",
    );
  }

  const event:
    TelemetryEvent = {
    id:
      createRuntimeId(
        runtime,
        "telemetry_event",
      ),

    type:
      TELEMETRY_EVENT_TYPE,

    name:
      input.name,

    category:
      input.category,

    ...(input.customCategory
      !== undefined
      ? {
          customCategory:
            input.customCategory,
        }
      : {}),

    severity:
      input.severity
      ?? "information",

    producer:
      freezeProducer(
        input.producer,
      ),

    ...(input.subject
      !== undefined
      ? {
          subject:
            freezeSubject(
              input.subject,
            ),
        }
      : {}),

    attributes:
      clonePortableObject(
        input.attributes
        ?? {},
      ),

    ...(input.correlationId
      !== undefined
      ? {
          correlationId:
            input.correlationId,
        }
      : {}),

    ...(input.causationId
      !== undefined
      ? {
          causationId:
            input.causationId,
        }
      : {}),

    ...(input.trace
      !== undefined
      ? {
          trace:
            freezeTraceContext(
              input.trace,
            ),
        }
      : {}),

    attribution:
      freezeAttribution(
        attribution,
      ),

    occurredAt,

    recordedAt,

    evidenceIds:
      uniqueStrings(
        input.evidenceIds
        ?? [],
      ),

    assumptionIds:
      uniqueStrings(
        input.assumptionIds
        ?? [],
      ),

    unknowns:
      uniqueStrings(
        input.unknowns
        ?? [],
      ),

    conflicts:
      uniqueStrings(
        input.conflicts
        ?? [],
      ),
  };

  assertTelemetryEvent(
    event,
  );

  return deepFreeze(
    event,
  );
}


/**
 * Create a child event carrying explicit correlation and causation.
 *
 * The child does not inherit attributes, evidence, assumptions,
 * unknowns, or conflicts automatically. Callers must choose what
 * semantic material is appropriate for the new event.
 */
export function createChildTelemetryEvent(
  parent:
    TelemetryEvent,

  input:
    CreateTelemetryEventInput,

  attribution:
    ReasoningAttribution,

  runtimeInput?:
    Partial<
      TelemetryEventRuntime
    >,
): TelemetryEvent {
  assertTelemetryEvent(
    parent,
  );

  return createTelemetryEvent(
    {
      ...input,

      correlationId:
        input.correlationId
        ?? parent.correlationId
        ?? parent.id,

      causationId:
        input.causationId
        ?? parent.id,

      ...(input.trace !== undefined
        ? {
            trace:
              input.trace,
          }
        : parent.trace !== undefined
          ? {
              trace:
                parent.trace,
            }
          : {}),
    },

    attribution,

    runtimeInput,
  );
}


/**
 * Return whether two events explicitly share a correlation identifier.
 *
 * This does not establish causation.
 */
export function telemetryEventsAreCorrelated(
  left:
    TelemetryEvent,

  right:
    TelemetryEvent,
): boolean {
  assertTelemetryEvent(
    left,
  );

  assertTelemetryEvent(
    right,
  );

  return (
    left.correlationId !== undefined
    && right.correlationId !== undefined
    && left.correlationId
      === right.correlationId
  );
}


/**
 * Return whether one event explicitly names another as its cause.
 *
 * This reports the recorded linkage only. It does not prove actual
 * causality.
 */
export function telemetryEventDeclaresCause(
  event:
    TelemetryEvent,

  possibleCause:
    TelemetryEvent,
): boolean {
  assertTelemetryEvent(
    event,
  );

  assertTelemetryEvent(
    possibleCause,
  );

  return event.causationId
    === possibleCause.id;
}


/**
 * Validate one canonical telemetry event.
 */
export function assertTelemetryEvent(
  value:
    unknown,
): asserts value is TelemetryEvent {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw telemetryEventError(
      "INVALID_TELEMETRY_EVENT",
      "Telemetry event must be an ordinary object.",
    );
  }

  if (
    value.type
    !== TELEMETRY_EVENT_TYPE
  ) {
    throw telemetryEventError(
      "INVALID_TELEMETRY_EVENT_TYPE",
      "Telemetry event has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "telemetryEvent.id",
  );

  validateEventName(
    value.name,
  );

  if (
    !isTelemetryEventCategory(
      value.category,
    )
  ) {
    throw telemetryEventError(
      "INVALID_TELEMETRY_EVENT_CATEGORY",
      "Telemetry event has an unsupported category.",
    );
  }

  validateCustomVocabulary(
    value.category,
    value.customCategory,
    "telemetryEvent.customCategory",
  );

  if (
    !isTelemetryEventSeverity(
      value.severity,
    )
  ) {
    throw telemetryEventError(
      "INVALID_TELEMETRY_EVENT_SEVERITY",
      "Telemetry event has an unsupported severity.",
    );
  }

  validateProducer(
    value.producer,
  );

  if (
    value.subject !== undefined
  ) {
    validateSubject(
      value.subject,
    );
  }

  validatePortableObject(
    value.attributes,
    "telemetryEvent.attributes",
  );

  if (
    value.correlationId !== undefined
  ) {
    validateRequiredString(
      value.correlationId,
      "telemetryEvent.correlationId",
    );
  }

  if (
    value.causationId !== undefined
  ) {
    validateRequiredString(
      value.causationId,
      "telemetryEvent.causationId",
    );

    if (
      value.causationId === value.id
    ) {
      throw telemetryEventError(
        "TELEMETRY_EVENT_SELF_CAUSATION",
        "Telemetry event cannot identify itself as its cause.",
      );
    }
  }

  if (
    value.trace !== undefined
  ) {
    validateTraceContext(
      value.trace,
    );
  }

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.occurredAt,
    "telemetryEvent.occurredAt",
  );

  validateTimestamp(
    value.recordedAt,
    "telemetryEvent.recordedAt",
  );

  if (
    Date.parse(
      value.occurredAt,
    ) > Date.parse(
      value.recordedAt,
    )
  ) {
    throw telemetryEventError(
      "INVALID_TELEMETRY_EVENT_TIME",
      "Telemetry occurredAt cannot follow recordedAt.",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "telemetryEvent.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "telemetryEvent.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "telemetryEvent.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "telemetryEvent.conflicts",
  );

  if (
    value.category === "unknown"
    && value.unknowns.length === 0
  ) {
    throw telemetryEventError(
      "UNKNOWN_TELEMETRY_EVENT_WITHOUT_UNKNOWN",
      "Unknown telemetry category requires an explicit unknown.",
    );
  }

  if (
    value.severity === "unknown"
    && value.unknowns.length === 0
  ) {
    throw telemetryEventError(
      "UNKNOWN_TELEMETRY_EVENT_WITHOUT_UNKNOWN",
      "Unknown telemetry severity requires an explicit unknown.",
    );
  }
}


/**
 * Non-throwing event guard.
 */
export function isTelemetryEvent(
  value:
    unknown,
): value is TelemetryEvent {
  try {
    assertTelemetryEvent(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Vocabulary guards.
 */
export function isTelemetryEventCategory(
  value:
    unknown,
): value is TelemetryEventCategory {
  return includesString(
    TELEMETRY_EVENT_CATEGORIES,
    value,
  );
}


export function isTelemetryEventSeverity(
  value:
    unknown,
): value is TelemetryEventSeverity {
  return includesString(
    TELEMETRY_EVENT_SEVERITIES,
    value,
  );
}


export function isTelemetryProducerKind(
  value:
    unknown,
): value is TelemetryProducerKind {
  return includesString(
    TELEMETRY_PRODUCER_KINDS,
    value,
  );
}


export function isTelemetrySubjectKind(
  value:
    unknown,
): value is TelemetrySubjectKind {
  return includesString(
    TELEMETRY_SUBJECT_KINDS,
    value,
  );
}


/**
 * Creation validation.
 */
function validateCreateInput(
  value:
    unknown,
): asserts value is CreateTelemetryEventInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw telemetryEventError(
      "INVALID_TELEMETRY_EVENT_INPUT",
      "Telemetry event input must be an ordinary object.",
    );
  }

  validateEventName(
    value.name,
  );

  if (
    !isTelemetryEventCategory(
      value.category,
    )
  ) {
    throw telemetryEventError(
      "INVALID_TELEMETRY_EVENT_CATEGORY",
      "Telemetry event has an unsupported category.",
    );
  }

  validateCustomVocabulary(
    value.category,
    value.customCategory,
    "telemetryEventInput.customCategory",
  );

  if (
    value.severity !== undefined
    && !isTelemetryEventSeverity(
      value.severity,
    )
  ) {
    throw telemetryEventError(
      "INVALID_TELEMETRY_EVENT_SEVERITY",
      "Telemetry event has an unsupported severity.",
    );
  }

  validateProducer(
    value.producer,
  );

  if (
    value.subject !== undefined
  ) {
    validateSubject(
      value.subject,
    );
  }

  validatePortableObject(
    value.attributes
    ?? {},
    "telemetryEventInput.attributes",
  );

  for (
    const [
      path,
      item,
    ]
    of [
      [
        "telemetryEventInput.correlationId",
        value.correlationId,
      ],
      [
        "telemetryEventInput.causationId",
        value.causationId,
      ],
    ] as const
  ) {
    if (
      item !== undefined
    ) {
      validateRequiredString(
        item,
        path,
      );
    }
  }

  if (
    value.trace !== undefined
  ) {
    validateTraceContext(
      value.trace,
    );
  }

  if (
    value.occurredAt !== undefined
  ) {
    validateTimestamp(
      value.occurredAt,
      "telemetryEventInput.occurredAt",
    );
  }

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "telemetryEventInput.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds
    ?? [],
    "telemetryEventInput.assumptionIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "telemetryEventInput.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "telemetryEventInput.conflicts",
  );

  if (
    (
      value.category === "unknown"
      || value.severity === "unknown"
    )
    && (
      value.unknowns
      ?? []
    ).length === 0
  ) {
    throw telemetryEventError(
      "UNKNOWN_TELEMETRY_EVENT_WITHOUT_UNKNOWN",
      "Unknown telemetry classification requires an explicit unknown.",
    );
  }
}


/**
 * Producer validation.
 */
function validateProducer(
  value:
    unknown,
): asserts value is TelemetryProducer {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw telemetryEventError(
      "INVALID_TELEMETRY_PRODUCER",
      "Telemetry producer must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "telemetryProducer.id",
  );

  if (
    !isTelemetryProducerKind(
      value.kind,
    )
  ) {
    throw telemetryEventError(
      "INVALID_TELEMETRY_PRODUCER_KIND",
      "Telemetry producer has an unsupported kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    "telemetryProducer.customKind",
  );

  if (
    value.label !== undefined
  ) {
    validateRequiredString(
      value.label,
      "telemetryProducer.label",
    );
  }

  validateStringCollection(
    value.unknowns,
    "telemetryProducer.unknowns",
  );

  if (
    value.kind === "unknown"
    && value.unknowns.length === 0
  ) {
    throw telemetryEventError(
      "UNKNOWN_TELEMETRY_PRODUCER_WITHOUT_UNKNOWN",
      "Unknown telemetry producer requires an explicit unknown.",
    );
  }
}


function freezeProducer(
  value:
    TelemetryProducer,
): TelemetryProducer {
  validateProducer(
    value,
  );

  return deepFreeze({
    ...value,

    unknowns:
      uniqueStrings(
        value.unknowns,
      ),
  });
}


/**
 * Subject validation.
 */
function validateSubject(
  value:
    unknown,
): asserts value is TelemetrySubject {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw telemetryEventError(
      "INVALID_TELEMETRY_SUBJECT",
      "Telemetry subject must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "telemetrySubject.id",
  );

  if (
    !isTelemetrySubjectKind(
      value.kind,
    )
  ) {
    throw telemetryEventError(
      "INVALID_TELEMETRY_SUBJECT_KIND",
      "Telemetry subject has an unsupported kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    "telemetrySubject.customKind",
  );

  if (
    value.label !== undefined
  ) {
    validateRequiredString(
      value.label,
      "telemetrySubject.label",
    );
  }

  validateStringCollection(
    value.unknowns,
    "telemetrySubject.unknowns",
  );

  if (
    value.kind === "unknown"
    && value.unknowns.length === 0
  ) {
    throw telemetryEventError(
      "UNKNOWN_TELEMETRY_SUBJECT_WITHOUT_UNKNOWN",
      "Unknown telemetry subject requires an explicit unknown.",
    );
  }
}


function freezeSubject(
  value:
    TelemetrySubject,
): TelemetrySubject {
  validateSubject(
    value,
  );

  return deepFreeze({
    ...value,

    unknowns:
      uniqueStrings(
        value.unknowns,
      ),
  });
}


/**
 * Trace validation.
 */
function validateTraceContext(
  value:
    unknown,
): asserts value is TelemetryTraceContext {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw telemetryEventError(
      "INVALID_TELEMETRY_TRACE_CONTEXT",
      "Telemetry trace context must be an ordinary object.",
    );
  }

  validateOpaqueIdentifier(
    value.traceId,
    "telemetryTrace.traceId",
  );

  if (
    value.spanId !== undefined
  ) {
    validateOpaqueIdentifier(
      value.spanId,
      "telemetryTrace.spanId",
    );
  }

  if (
    value.parentSpanId !== undefined
  ) {
    validateOpaqueIdentifier(
      value.parentSpanId,
      "telemetryTrace.parentSpanId",
    );
  }

  if (
    value.spanId !== undefined
    && value.parentSpanId
      === value.spanId
  ) {
    throw telemetryEventError(
      "TELEMETRY_SPAN_SELF_PARENT",
      "Telemetry span cannot identify itself as its parent.",
    );
  }
}


function freezeTraceContext(
  value:
    TelemetryTraceContext,
): TelemetryTraceContext {
  validateTraceContext(
    value,
  );

  return Object.freeze({
    ...value,
  });
}


/**
 * Event-name validation.
 */
function validateEventName(
  value:
    unknown,
): asserts value is string {
  validateRequiredString(
    value,
    "telemetryEvent.name",
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw telemetryEventError(
      "INVALID_TELEMETRY_EVENT_NAME",
      "Telemetry event name contains unsupported characters.",
    );
  }
}


/**
 * Error vocabulary.
 */
export type TelemetryEventErrorCode =
  | "INVALID_TELEMETRY_EVENT_INPUT"
  | "INVALID_TELEMETRY_EVENT"
  | "INVALID_TELEMETRY_EVENT_TYPE"
  | "INVALID_TELEMETRY_EVENT_NAME"
  | "INVALID_TELEMETRY_EVENT_CATEGORY"
  | "INVALID_TELEMETRY_EVENT_SEVERITY"
  | "UNKNOWN_TELEMETRY_EVENT_WITHOUT_UNKNOWN"
  | "INVALID_TELEMETRY_PRODUCER"
  | "INVALID_TELEMETRY_PRODUCER_KIND"
  | "UNKNOWN_TELEMETRY_PRODUCER_WITHOUT_UNKNOWN"
  | "INVALID_TELEMETRY_SUBJECT"
  | "INVALID_TELEMETRY_SUBJECT_KIND"
  | "UNKNOWN_TELEMETRY_SUBJECT_WITHOUT_UNKNOWN"
  | "INVALID_TELEMETRY_TRACE_CONTEXT"
  | "TELEMETRY_SPAN_SELF_PARENT"
  | "TELEMETRY_EVENT_SELF_CAUSATION"
  | "INVALID_TELEMETRY_EVENT_ATTRIBUTION"
  | "INVALID_TELEMETRY_EVENT_RUNTIME"
  | "INVALID_TELEMETRY_EVENT_TIMESTAMP"
  | "INVALID_TELEMETRY_EVENT_TIME"
  | "INVALID_TELEMETRY_EVENT_FIELD"
  | "DUPLICATE_TELEMETRY_EVENT_VALUE";


export interface TelemetryEventErrorOptions {
  readonly code:
    TelemetryEventErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical telemetry-event structural/runtime failure.
 */
export class TelemetryEventError
  extends Error {

  readonly code:
    TelemetryEventErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      TelemetryEventErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "TelemetryEventError";

    this.code =
      options.code;

    if (
      options.path !== undefined
    ) {
      this.path =
        options.path;
    }

    if (
      options.cause !== undefined
    ) {
      this.cause =
        options.cause;
    }
  }
}


function telemetryEventError(
  code:
    TelemetryEventErrorCode,

  message:
    string,

  path?:
    string,
): TelemetryEventError {
  return new TelemetryEventError({
    code,
    message,

    ...(path !== undefined
      ? {
          path,
        }
      : {}),
  });
}


/**
 * Runtime.
 */
function validateRuntimeInput(
  value:
    unknown,
): asserts value is Partial<
  TelemetryEventRuntime
> {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.now !== undefined
      && typeof value.now
        !== "function"
    )
    || (
      value.createId !== undefined
      && typeof value.createId
        !== "function"
    )
  ) {
    throw telemetryEventError(
      "INVALID_TELEMETRY_EVENT_RUNTIME",
      "Telemetry event runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      TelemetryEventRuntime
    >
    | undefined,
): TelemetryEventRuntime {
  if (
    input !== undefined
  ) {
    validateRuntimeInput(
      input,
    );
  }

  return Object.freeze({
    now:
      input?.now
      ?? (() =>
        new Date()
          .toISOString()),

    createId:
      input?.createId
      ?? (
        (prefix: string): string =>
          `${prefix}_${crypto.randomUUID()}`
      ),
  });
}


function createRuntimeId(
  runtime:
    TelemetryEventRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "telemetryEvent.runtime.createId",
  );

  return id;
}


/**
 * Attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is ReasoningAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw telemetryEventError(
      "INVALID_TELEMETRY_EVENT_ATTRIBUTION",
      "Telemetry attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "telemetryAttribution.observerContextId",
  );

  for (
    const item
    of [
      value.operationId,
      value.contextId,
      value.reasonerId,
      value.reasonerVersion,
    ]
  ) {
    if (
      item !== undefined
    ) {
      validateRequiredString(
        item,
        "telemetryAttribution",
      );
    }
  }
}


function freezeAttribution(
  value:
    ReasoningAttribution,
): ReasoningAttribution {
  validateAttribution(
    value,
  );

  return Object.freeze({
    ...value,
  });
}


/**
 * Portable-value handling.
 */
function validatePortableObject(
  value:
    unknown,

  path:
    string,
): asserts value is Readonly<
  Record<
    string,
    ToolValue
  >
> {
  if (
    !isOrdinaryRecord(
      value,
    )
    || !isToolValue(
      value,
    )
  ) {
    throw telemetryEventError(
      "INVALID_TELEMETRY_EVENT_FIELD",
      `${path} must be a portable object.`,
      path,
    );
  }
}


function clonePortableObject(
  value:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >,
): Readonly<
  Record<
    string,
    ToolValue
  >
> {
  return clonePortableValue(
    value,
  ) as Readonly<
    Record<
      string,
      ToolValue
    >
  >;
}


function clonePortableValue(
  value:
    ToolValue,
): ToolValue {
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
    return Object.freeze(
      value.map(
        clonePortableValue,
      ),
    );
  }

  return Object.freeze(
    Object.fromEntries(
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
          clonePortableValue(
            item,
          ),
        ],
      ),
    ),
  );
}


/**
 * Shared structural helpers.
 */
function validateCustomVocabulary(
  value:
    string,

  customValue:
    unknown,

  path:
    string,
): void {
  if (
    customValue !== undefined
  ) {
    validateStructuralName(
      customValue,
      path,
    );
  }

  if (
    value === "custom"
    && customValue === undefined
  ) {
    throw telemetryEventError(
      "INVALID_TELEMETRY_EVENT_FIELD",
      `${path} is required for custom vocabulary.`,
      path,
    );
  }

  if (
    value !== "custom"
    && customValue !== undefined
  ) {
    throw telemetryEventError(
      "INVALID_TELEMETRY_EVENT_FIELD",
      `${path} is permitted only for custom vocabulary.`,
      path,
    );
  }
}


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
    throw telemetryEventError(
      "INVALID_TELEMETRY_EVENT_FIELD",
      `${path} contains unsupported characters.`,
      path,
    );
  }
}


function validateOpaqueIdentifier(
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
    value.length > 256
  ) {
    throw telemetryEventError(
      "INVALID_TELEMETRY_EVENT_FIELD",
      `${path} cannot exceed 256 characters.`,
      path,
    );
  }
}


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
    throw telemetryEventError(
      "INVALID_TELEMETRY_EVENT_FIELD",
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
    throw telemetryEventError(
      "INVALID_TELEMETRY_EVENT_FIELD",
      `${path} cannot be empty.`,
      path,
    );
  }
}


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
    throw telemetryEventError(
      "INVALID_TELEMETRY_EVENT_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


function assertUniqueStrings(
  values:
    readonly string[],

  path:
    string,
): void {
  const seen =
    new Set<string>();

  for (
    const value
    of values
  ) {
    if (
      seen.has(
        value,
      )
    ) {
      throw telemetryEventError(
        "DUPLICATE_TELEMETRY_EVENT_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
    );
  }
}


function uniqueStrings<
  T extends string,
>(
  values:
    readonly T[],
): readonly T[] {
  return Object.freeze([
    ...new Set(
      values,
    ),
  ]);
}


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
      vocabulary as readonly string[]
    ).includes(
      value,
    )
  );
}


function isOrdinaryRecord(
  value:
    unknown,
): value is Record<
  string,
  any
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
