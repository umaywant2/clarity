/**
 * NIMMS / Telemetry
 * Canonical tracing boundary.
 *
 * A TraceContext identifies one distributed trace position. A TraceSpan
 * records one bounded operation within that trace.
 *
 * It preserves:
 *
 *   - stable trace and span identities;
 *   - explicit parent-child relationships;
 *   - explicit span kind and lifecycle status;
 *   - immutable span attributes;
 *   - explicit links to related spans;
 *   - source telemetry-event references;
 *   - start and completion timestamps;
 *   - reasoning attribution;
 *   - evidence, assumptions, unknowns, and conflicts;
 *   - deterministic immutable span transitions.
 *
 * It does NOT:
 *
 *   - export traces;
 *   - persist traces;
 *   - sample traces automatically;
 *   - authenticate producers;
 *   - authorize operations;
 *   - prove causation;
 *   - prove operation success;
 *   - prove external effects;
 *   - generate provider-specific trace headers;
 *   - parse provider-specific trace headers;
 *   - maintain ambient global trace state;
 *   - silently collect personal information;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   trace created           != operation started
 *   span started            != operation authorized
 *   span completed          != external effect confirmed
 *   span status ok          != output true
 *   span status error       != root cause established
 *   parent span identified  != causation proven
 *   span link recorded      != dependency proven
 *   trace correlation       != causal proof
 *   trace propagated        != recipient trusted
 *   trace recorded          != trace exported
 *   tracing enabled         != tracking consent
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

import type {
  TelemetryEvent,
  TelemetryEventId,
  TelemetryEventRuntime,
  TelemetrySpanId,
  TelemetryTraceContext,
  TelemetryTraceId,
} from "./events";

import {
  assertTelemetryEvent,
} from "./events";


/**
 * Structural discriminators.
 */
export const TRACE_CONTEXT_TYPE =
  "nimms-trace-context" as const;


export const TRACE_SPAN_TYPE =
  "nimms-trace-span" as const;


/**
 * Span kinds.
 *
 * These describe the recorded relationship between an operation and its
 * surrounding system. They do not prove the actual deployment topology.
 */
export const TRACE_SPAN_KINDS =
  Object.freeze([
    "internal",
    "server",
    "client",
    "producer",
    "consumer",
    "custom",
    "unknown",
  ] as const);


export type TraceSpanKind =
  typeof TRACE_SPAN_KINDS[number];


/**
 * Span lifecycle.
 */
export const TRACE_SPAN_STATES =
  Object.freeze([
    "active",
    "completed",
  ] as const);


export type TraceSpanState =
  typeof TRACE_SPAN_STATES[number];


/**
 * Span outcome status.
 *
 * unset means no outcome judgment has been recorded.
 */
export const TRACE_SPAN_STATUSES =
  Object.freeze([
    "unset",
    "ok",
    "error",
    "cancelled",
    "unknown",
  ] as const);


export type TraceSpanStatus =
  typeof TRACE_SPAN_STATUSES[number];


/**
 * Span-link kinds.
 */
export const TRACE_SPAN_LINK_KINDS =
  Object.freeze([
    "related",
    "follows-from",
    "batch-member",
    "retry-of",
    "custom",
    "unknown",
  ] as const);


export type TraceSpanLinkKind =
  typeof TRACE_SPAN_LINK_KINDS[number];


/**
 * Canonical immutable trace context.
 *
 * sampled is an explicit producer decision. This module does not make
 * sampling decisions automatically.
 */
export interface TraceContext {
  readonly type:
    typeof TRACE_CONTEXT_TYPE;

  readonly traceId:
    TelemetryTraceId;

  readonly spanId:
    TelemetrySpanId;

  readonly parentSpanId?:
    TelemetrySpanId;

  readonly sampled:
    boolean;

  /**
   * Portable propagation state supplied by another boundary.
   *
   * This module does not interpret provider-specific trace state.
   */
  readonly traceState:
    Readonly<
      Record<
        string,
        string
      >
    >;

  readonly unknowns:
    readonly string[];
}


/**
 * Trace-context construction input.
 */
export interface CreateTraceContextInput {
  readonly traceId?:
    TelemetryTraceId;

  readonly spanId?:
    TelemetrySpanId;

  readonly parentSpanId?:
    TelemetrySpanId;

  readonly sampled?:
    boolean;

  readonly traceState?:
    Readonly<
      Record<
        string,
        string
      >
    >;

  readonly unknowns?:
    readonly string[];
}


/**
 * Explicit link to another trace position.
 *
 * A link records declared relation only. It is not a parent-child edge
 * and does not prove causal dependency.
 */
export interface TraceSpanLink {
  readonly traceId:
    TelemetryTraceId;

  readonly spanId:
    TelemetrySpanId;

  readonly kind:
    TraceSpanLinkKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly attributes:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

  readonly unknowns:
    readonly string[];
}


/**
 * Span event.
 *
 * Span events describe activity occurring during a span. They remain
 * distinct from canonical TelemetryEvent artifacts.
 */
export interface TraceSpanEvent {
  readonly name:
    string;

  readonly attributes:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

  readonly occurredAt:
    string;

  readonly sourceEventId?:
    TelemetryEventId;

  readonly unknowns:
    readonly string[];
}


/**
 * Canonical immutable span.
 */
export interface TraceSpan {
  readonly type:
    typeof TRACE_SPAN_TYPE;

  readonly traceId:
    TelemetryTraceId;

  readonly spanId:
    TelemetrySpanId;

  readonly parentSpanId?:
    TelemetrySpanId;

  readonly name:
    string;

  readonly kind:
    TraceSpanKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly state:
    TraceSpanState;

  readonly status:
    TraceSpanStatus;

  readonly statusDescription?:
    string;

  readonly sampled:
    boolean;

  readonly traceState:
    Readonly<
      Record<
        string,
        string
      >
    >;

  readonly attributes:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

  readonly links:
    readonly TraceSpanLink[];

  readonly events:
    readonly TraceSpanEvent[];

  readonly attribution:
    ReasoningAttribution;

  readonly startedAt:
    string;

  readonly endedAt?:
    string;

  readonly durationMilliseconds?:
    number;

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
 * Span construction input.
 */
export interface StartTraceSpanInput {
  readonly name:
    string;

  readonly kind:
    TraceSpanKind;

  readonly customKind?:
    string;

  /**
   * Existing context under which the new span begins.
   *
   * When supplied, its spanId becomes the new span's parentSpanId.
   */
  readonly parent?:
    TraceContext;

  /**
   * Explicit trace ID for a new root span.
   *
   * This cannot be combined with parent.
   */
  readonly traceId?:
    TelemetryTraceId;

  readonly sampled?:
    boolean;

  readonly traceState?:
    Readonly<
      Record<
        string,
        string
      >
    >;

  readonly attributes?:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

  readonly links?:
    readonly TraceSpanLink[];

  readonly startedAt?:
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
 * Span-event input.
 */
export interface AddTraceSpanEventInput {
  readonly name:
    string;

  readonly attributes?:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

  readonly occurredAt?:
    string;

  readonly sourceEvent?:
    TelemetryEvent;

  readonly unknowns?:
    readonly string[];
}


/**
 * Span completion input.
 */
export interface CompleteTraceSpanInput {
  readonly status:
    Exclude<
      TraceSpanStatus,
      "unset"
    >;

  readonly statusDescription?:
    string;

  readonly endedAt?:
    string;

  readonly attributes?:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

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
 * Create a canonical trace context.
 */
export function createTraceContext(
  input:
    CreateTraceContextInput = {},

  runtimeInput?:
    Partial<
      TelemetryEventRuntime
    >,
): TraceContext {
  validateCreateContextInput(
    input,
  );

  const runtime =
    createRuntime(
      runtimeInput,
    );

  const context:
    TraceContext = {
    type:
      TRACE_CONTEXT_TYPE,

    traceId:
      input.traceId
      ?? createRuntimeId(
        runtime,
        "trace",
      ),

    spanId:
      input.spanId
      ?? createRuntimeId(
        runtime,
        "span",
      ),

    ...(input.parentSpanId
      !== undefined
      ? {
          parentSpanId:
            input.parentSpanId,
        }
      : {}),

    sampled:
      input.sampled
      ?? true,

    traceState:
      freezeTraceState(
        input.traceState
        ?? {},
      ),

    unknowns:
      uniqueStrings(
        input.unknowns
        ?? [],
      ),
  };

  assertTraceContext(
    context,
  );

  return deepFreeze(
    context,
  );
}


/**
 * Create a child context.
 *
 * The supplied context's spanId becomes the child parentSpanId. The
 * trace ID and trace state are preserved unless explicitly replaced.
 */
export function createChildTraceContext(
  parent:
    TraceContext,

  input:
    Omit<
      CreateTraceContextInput,
      | "traceId"
      | "parentSpanId"
    > = {},

  runtimeInput?:
    Partial<
      TelemetryEventRuntime
    >,
): TraceContext {
  assertTraceContext(
    parent,
  );

  return createTraceContext(
    {
      ...input,

      traceId:
        parent.traceId,

      parentSpanId:
        parent.spanId,

      sampled:
        input.sampled
        ?? parent.sampled,

      traceState:
        input.traceState
        ?? parent.traceState,
    },

    runtimeInput,
  );
}


/**
 * Start one immutable trace span.
 *
 * Starting a span records a lifecycle boundary only. It does not execute,
 * authorize, or confirm the represented operation.
 */
export function startTraceSpan(
  input:
    StartTraceSpanInput,

  attribution:
    ReasoningAttribution,

  runtimeInput?:
    Partial<
      TelemetryEventRuntime
    >,
): TraceSpan {
  validateStartInput(
    input,
  );

  validateAttribution(
    attribution,
  );

  const runtime =
    createRuntime(
      runtimeInput,
    );

  const startedAt =
    input.startedAt
    ?? runtime.now();

  validateTimestamp(
    startedAt,
    "traceSpan.startedAt",
  );

  const traceId =
    input.parent?.traceId
    ?? input.traceId
    ?? createRuntimeId(
      runtime,
      "trace",
    );

  const spanId =
    createRuntimeId(
      runtime,
      "span",
    );

  if (
    input.parent?.spanId === spanId
  ) {
    throw tracingError(
      "TRACE_SPAN_SELF_PARENT",
      "Trace span cannot identify itself as its parent.",
    );
  }

  const span:
    TraceSpan = {
    type:
      TRACE_SPAN_TYPE,

    traceId,

    spanId,

    ...(input.parent !== undefined
      ? {
          parentSpanId:
            input.parent.spanId,
        }
      : {}),

    name:
      input.name,

    kind:
      input.kind,

    ...(input.customKind
      !== undefined
      ? {
          customKind:
            input.customKind,
        }
      : {}),

    state:
      "active",

    status:
      "unset",

    sampled:
      input.sampled
      ?? input.parent?.sampled
      ?? true,

    traceState:
      freezeTraceState(
        input.traceState
        ?? input.parent?.traceState
        ?? {},
      ),

    attributes:
      clonePortableObject(
        input.attributes
        ?? {},
      ),

    links:
      freezeLinks(
        input.links
        ?? [],
      ),

    events:
      Object.freeze([]),

    attribution:
      freezeAttribution(
        attribution,
      ),

    startedAt,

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

  assertTraceSpan(
    span,
  );

  return deepFreeze(
    span,
  );
}


/**
 * Create a context representing one span's trace position.
 */
export function traceContextFromSpan(
  span:
    TraceSpan,
): TraceContext {
  assertTraceSpan(
    span,
  );

  return createTraceContext({
    traceId:
      span.traceId,

    spanId:
      span.spanId,

    ...(span.parentSpanId !== undefined
      ? {
          parentSpanId:
            span.parentSpanId,
        }
      : {}),

    sampled:
      span.sampled,

    traceState:
      span.traceState,

    unknowns:
      span.unknowns,
  });
}


/**
 * Add one immutable event to an active span.
 *
 * A new span artifact is returned. The original span is unchanged.
 */
export function addTraceSpanEvent(
  span:
    TraceSpan,

  input:
    AddTraceSpanEventInput,

  runtimeInput?:
    Partial<
      TelemetryEventRuntime
    >,
): TraceSpan {
  assertTraceSpan(
    span,
  );

  validateSpanEventInput(
    input,
  );

  requireActiveSpan(
    span,
  );

  const runtime =
    createRuntime(
      runtimeInput,
    );

  const occurredAt =
    input.occurredAt
    ?? input.sourceEvent?.occurredAt
    ?? runtime.now();

  validateTimestamp(
    occurredAt,
    "traceSpanEvent.occurredAt",
  );

  if (
    Date.parse(
      occurredAt,
    ) < Date.parse(
      span.startedAt,
    )
  ) {
    throw tracingError(
      "TRACE_SPAN_EVENT_BEFORE_START",
      "Trace span event cannot precede span start.",
    );
  }

  if (
    input.sourceEvent !== undefined
  ) {
    assertTelemetryEvent(
      input.sourceEvent,
    );
  }

  const event:
    TraceSpanEvent = {
    name:
      input.name,

    attributes:
      clonePortableObject(
        input.attributes
        ?? {},
      ),

    occurredAt,

    ...(input.sourceEvent !== undefined
      ? {
          sourceEventId:
            input.sourceEvent.id,
        }
      : {}),

    unknowns:
      uniqueStrings([
        ...(input.sourceEvent?.unknowns
          ?? []),

        ...(input.unknowns
          ?? []),
      ]),
  };

  const updated:
    TraceSpan = {
    ...span,

    events:
      deepFreeze([
        ...span.events,
        event,
      ]),

    evidenceIds:
      uniqueStrings([
        ...span.evidenceIds,
        ...(input.sourceEvent?.evidenceIds
          ?? []),
      ]),

    assumptionIds:
      uniqueStrings([
        ...span.assumptionIds,
        ...(input.sourceEvent?.assumptionIds
          ?? []),
      ]),

    unknowns:
      uniqueStrings([
        ...span.unknowns,
        ...(input.sourceEvent?.unknowns
          ?? []),
        ...(input.unknowns
          ?? []),
      ]),

    conflicts:
      uniqueStrings([
        ...span.conflicts,
        ...(input.sourceEvent?.conflicts
          ?? []),
      ]),
  };

  assertTraceSpan(
    updated,
  );

  return deepFreeze(
    updated,
  );
}


/**
 * Complete one active span.
 *
 * Completion records the supplied outcome and duration. It does not prove
 * that external effects occurred or that reported output was correct.
 */
export function completeTraceSpan(
  span:
    TraceSpan,

  input:
    CompleteTraceSpanInput,

  runtimeInput?:
    Partial<
      TelemetryEventRuntime
    >,
): TraceSpan {
  assertTraceSpan(
    span,
  );

  validateCompleteInput(
    input,
  );

  requireActiveSpan(
    span,
  );

  const runtime =
    createRuntime(
      runtimeInput,
    );

  const endedAt =
    input.endedAt
    ?? runtime.now();

  validateTimestamp(
    endedAt,
    "traceSpan.endedAt",
  );

  if (
    Date.parse(
      endedAt,
    ) < Date.parse(
      span.startedAt,
    )
  ) {
    throw tracingError(
      "TRACE_SPAN_END_BEFORE_START",
      "Trace span endedAt cannot precede startedAt.",
    );
  }

  const durationMilliseconds =
    Date.parse(
      endedAt,
    )
    - Date.parse(
        span.startedAt,
      );

  const completed:
    TraceSpan = {
    ...span,

    state:
      "completed",

    status:
      input.status,

    ...(input.statusDescription !== undefined
      ? {
          statusDescription:
            input.statusDescription,
        }
      : {}),

    attributes:
      mergePortableObjects(
        span.attributes,
        input.attributes
        ?? {},
      ),

    endedAt,

    durationMilliseconds,

    evidenceIds:
      uniqueStrings([
        ...span.evidenceIds,
        ...(input.evidenceIds
          ?? []),
      ]),

    assumptionIds:
      uniqueStrings([
        ...span.assumptionIds,
        ...(input.assumptionIds
          ?? []),
      ]),

    unknowns:
      uniqueStrings([
        ...span.unknowns,
        ...(input.unknowns
          ?? []),
      ]),

    conflicts:
      uniqueStrings([
        ...span.conflicts,
        ...(input.conflicts
          ?? []),
      ]),
  };

  assertTraceSpan(
    completed,
  );

  return deepFreeze(
    completed,
  );
}


/**
 * Return whether one span is active.
 */
export function isTraceSpanActive(
  span:
    TraceSpan,
): boolean {
  assertTraceSpan(
    span,
  );

  return span.state
    === "active";
}


/**
 * Return whether one span reports successful completion.
 *
 * This reports recorded span state only.
 */
export function traceSpanReportsSuccess(
  span:
    TraceSpan,
): boolean {
  assertTraceSpan(
    span,
  );

  return (
    span.state === "completed"
    && span.status === "ok"
  );
}


/**
 * Return whether one span is an explicit child of another.
 *
 * This reports the recorded parent reference only and does not prove
 * causality.
 */
export function traceSpanDeclaresParent(
  child:
    TraceSpan,

  possibleParent:
    TraceSpan,
): boolean {
  assertTraceSpan(
    child,
  );

  assertTraceSpan(
    possibleParent,
  );

  return (
    child.traceId
      === possibleParent.traceId
    && child.parentSpanId
      === possibleParent.spanId
  );
}


/**
 * Return whether two spans belong to the same trace.
 */
export function traceSpansShareTrace(
  left:
    TraceSpan,

  right:
    TraceSpan,
): boolean {
  assertTraceSpan(
    left,
  );

  assertTraceSpan(
    right,
  );

  return left.traceId
    === right.traceId;
}


/**
 * Validate one trace context.
 */
export function assertTraceContext(
  value:
    unknown,
): asserts value is TraceContext {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw tracingError(
      "INVALID_TRACE_CONTEXT",
      "Trace context must be an ordinary object.",
    );
  }

  if (
    value.type !== TRACE_CONTEXT_TYPE
  ) {
    throw tracingError(
      "INVALID_TRACE_CONTEXT_TYPE",
      "Trace context has an invalid type discriminator.",
    );
  }

  validateOpaqueIdentifier(
    value.traceId,
    "traceContext.traceId",
  );

  validateOpaqueIdentifier(
    value.spanId,
    "traceContext.spanId",
  );

  if (
    value.parentSpanId !== undefined
  ) {
    validateOpaqueIdentifier(
      value.parentSpanId,
      "traceContext.parentSpanId",
    );

    if (
      value.parentSpanId
        === value.spanId
    ) {
      throw tracingError(
        "TRACE_SPAN_SELF_PARENT",
        "Trace context span cannot identify itself as its parent.",
      );
    }
  }

  validateBoolean(
    value.sampled,
    "traceContext.sampled",
  );

  validateTraceState(
    value.traceState,
  );

  validateStringCollection(
    value.unknowns,
    "traceContext.unknowns",
  );
}


/**
 * Non-throwing context guard.
 */
export function isTraceContext(
  value:
    unknown,
): value is TraceContext {
  try {
    assertTraceContext(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate one canonical span.
 */
export function assertTraceSpan(
  value:
    unknown,
): asserts value is TraceSpan {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw tracingError(
      "INVALID_TRACE_SPAN",
      "Trace span must be an ordinary object.",
    );
  }

  if (
    value.type !== TRACE_SPAN_TYPE
  ) {
    throw tracingError(
      "INVALID_TRACE_SPAN_TYPE",
      "Trace span has an invalid type discriminator.",
    );
  }

  validateOpaqueIdentifier(
    value.traceId,
    "traceSpan.traceId",
  );

  validateOpaqueIdentifier(
    value.spanId,
    "traceSpan.spanId",
  );

  if (
    value.parentSpanId !== undefined
  ) {
    validateOpaqueIdentifier(
      value.parentSpanId,
      "traceSpan.parentSpanId",
    );

    if (
      value.parentSpanId
        === value.spanId
    ) {
      throw tracingError(
        "TRACE_SPAN_SELF_PARENT",
        "Trace span cannot identify itself as its parent.",
      );
    }
  }

  validateSpanName(
    value.name,
  );

  if (
    !isTraceSpanKind(
      value.kind,
    )
  ) {
    throw tracingError(
      "INVALID_TRACE_SPAN_KIND",
      "Trace span has an unsupported kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    "traceSpan.customKind",
  );

  if (
    !isTraceSpanState(
      value.state,
    )
  ) {
    throw tracingError(
      "INVALID_TRACE_SPAN_STATE",
      "Trace span has an unsupported lifecycle state.",
    );
  }

  if (
    !isTraceSpanStatus(
      value.status,
    )
  ) {
    throw tracingError(
      "INVALID_TRACE_SPAN_STATUS",
      "Trace span has an unsupported status.",
    );
  }

  if (
    value.statusDescription !== undefined
  ) {
    validateRequiredString(
      value.statusDescription,
      "traceSpan.statusDescription",
    );
  }

  validateBoolean(
    value.sampled,
    "traceSpan.sampled",
  );

  validateTraceState(
    value.traceState,
  );

  validatePortableObject(
    value.attributes,
    "traceSpan.attributes",
  );

  validateLinks(
    value.links,
  );

  validateSpanEvents(
    value.events,
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.startedAt,
    "traceSpan.startedAt",
  );

  if (
    value.endedAt !== undefined
  ) {
    validateTimestamp(
      value.endedAt,
      "traceSpan.endedAt",
    );
  }

  if (
    value.durationMilliseconds
      !== undefined
  ) {
    validateNonNegativeFiniteNumber(
      value.durationMilliseconds,
      "traceSpan.durationMilliseconds",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "traceSpan.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "traceSpan.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "traceSpan.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "traceSpan.conflicts",
  );

  if (
    value.kind === "unknown"
    && value.unknowns.length === 0
  ) {
    throw tracingError(
      "UNKNOWN_TRACE_SPAN_WITHOUT_UNKNOWN",
      "Unknown span kind requires an explicit unknown.",
    );
  }

  if (
    value.status === "unknown"
    && value.unknowns.length === 0
  ) {
    throw tracingError(
      "UNKNOWN_TRACE_SPAN_WITHOUT_UNKNOWN",
      "Unknown span status requires an explicit unknown.",
    );
  }

  if (
    value.state === "active"
  ) {
    if (
      value.status !== "unset"
      || value.endedAt !== undefined
      || value.durationMilliseconds
        !== undefined
    ) {
      throw tracingError(
        "INVALID_ACTIVE_TRACE_SPAN",
        "Active span must have unset status and no completion metadata.",
      );
    }
  }

  if (
    value.state === "completed"
  ) {
    if (
      value.status === "unset"
      || value.endedAt === undefined
      || value.durationMilliseconds
        === undefined
    ) {
      throw tracingError(
        "INVALID_COMPLETED_TRACE_SPAN",
        "Completed span requires an outcome, endedAt, and duration.",
      );
    }

    if (
      Date.parse(
        value.endedAt,
      ) < Date.parse(
        value.startedAt,
      )
    ) {
      throw tracingError(
        "TRACE_SPAN_END_BEFORE_START",
        "Trace span endedAt cannot precede startedAt.",
      );
    }

    const expectedDuration =
      Date.parse(
        value.endedAt,
      )
      - Date.parse(
          value.startedAt,
        );

    if (
      value.durationMilliseconds
        !== expectedDuration
    ) {
      throw tracingError(
        "INVALID_TRACE_SPAN_DURATION",
        "Trace span duration does not match its timestamps.",
      );
    }

    for (
      const event
      of value.events
    ) {
      if (
        Date.parse(
          event.occurredAt,
        ) > Date.parse(
          value.endedAt,
        )
      ) {
        throw tracingError(
          "TRACE_SPAN_EVENT_AFTER_END",
          "Trace span event cannot follow span completion.",
        );
      }
    }
  }
}


/**
 * Non-throwing span guard.
 */
export function isTraceSpan(
  value:
    unknown,
): value is TraceSpan {
  try {
    assertTraceSpan(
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
export function isTraceSpanKind(
  value:
    unknown,
): value is TraceSpanKind {
  return includesString(
    TRACE_SPAN_KINDS,
    value,
  );
}


export function isTraceSpanState(
  value:
    unknown,
): value is TraceSpanState {
  return includesString(
    TRACE_SPAN_STATES,
    value,
  );
}


export function isTraceSpanStatus(
  value:
    unknown,
): value is TraceSpanStatus {
  return includesString(
    TRACE_SPAN_STATUSES,
    value,
  );
}


export function isTraceSpanLinkKind(
  value:
    unknown,
): value is TraceSpanLinkKind {
  return includesString(
    TRACE_SPAN_LINK_KINDS,
    value,
  );
}


/**
 * Construction validation.
 */
function validateCreateContextInput(
  value:
    unknown,
): asserts value is CreateTraceContextInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw tracingError(
      "INVALID_TRACE_CONTEXT_INPUT",
      "Trace context input must be an ordinary object.",
    );
  }

  for (
    const [
      path,
      item,
    ]
    of [
      [
        "traceContextInput.traceId",
        value.traceId,
      ],
      [
        "traceContextInput.spanId",
        value.spanId,
      ],
      [
        "traceContextInput.parentSpanId",
        value.parentSpanId,
      ],
    ] as const
  ) {
    if (
      item !== undefined
    ) {
      validateOpaqueIdentifier(
        item,
        path,
      );
    }
  }

  if (
    value.spanId !== undefined
    && value.parentSpanId
      === value.spanId
  ) {
    throw tracingError(
      "TRACE_SPAN_SELF_PARENT",
      "Trace context span cannot identify itself as its parent.",
    );
  }

  if (
    value.sampled !== undefined
  ) {
    validateBoolean(
      value.sampled,
      "traceContextInput.sampled",
    );
  }

  validateTraceState(
    value.traceState
    ?? {},
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "traceContextInput.unknowns",
  );
}


function validateStartInput(
  value:
    unknown,
): asserts value is StartTraceSpanInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw tracingError(
      "INVALID_TRACE_SPAN_INPUT",
      "Trace span input must be an ordinary object.",
    );
  }

  validateSpanName(
    value.name,
  );

  if (
    !isTraceSpanKind(
      value.kind,
    )
  ) {
    throw tracingError(
      "INVALID_TRACE_SPAN_KIND",
      "Trace span input has an unsupported kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    "traceSpanInput.customKind",
  );

  if (
    value.parent !== undefined
  ) {
    assertTraceContext(
      value.parent,
    );
  }

  if (
    value.traceId !== undefined
  ) {
    validateOpaqueIdentifier(
      value.traceId,
      "traceSpanInput.traceId",
    );
  }

  if (
    value.parent !== undefined
    && value.traceId !== undefined
  ) {
    throw tracingError(
      "TRACE_SPAN_PARENT_WITH_TRACE_ID",
      "Trace span input cannot combine parent context with an explicit root traceId.",
    );
  }

  if (
    value.sampled !== undefined
  ) {
    validateBoolean(
      value.sampled,
      "traceSpanInput.sampled",
    );
  }

  validateTraceState(
    value.traceState
    ?? value.parent?.traceState
    ?? {},
  );

  validatePortableObject(
    value.attributes
    ?? {},
    "traceSpanInput.attributes",
  );

  validateLinks(
    value.links
    ?? [],
  );

  if (
    value.startedAt !== undefined
  ) {
    validateTimestamp(
      value.startedAt,
      "traceSpanInput.startedAt",
    );
  }

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "traceSpanInput.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds
    ?? [],
    "traceSpanInput.assumptionIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "traceSpanInput.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "traceSpanInput.conflicts",
  );
}


function validateSpanEventInput(
  value:
    unknown,
): asserts value is AddTraceSpanEventInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw tracingError(
      "INVALID_TRACE_SPAN_EVENT_INPUT",
      "Trace span event input must be an ordinary object.",
    );
  }

  validateSpanEventName(
    value.name,
  );

  validatePortableObject(
    value.attributes
    ?? {},
    "traceSpanEventInput.attributes",
  );

  if (
    value.occurredAt !== undefined
  ) {
    validateTimestamp(
      value.occurredAt,
      "traceSpanEventInput.occurredAt",
    );
  }

  if (
    value.sourceEvent !== undefined
  ) {
    assertTelemetryEvent(
      value.sourceEvent,
    );
  }

  validateStringCollection(
    value.unknowns
    ?? [],
    "traceSpanEventInput.unknowns",
  );
}


function validateCompleteInput(
  value:
    unknown,
): asserts value is CompleteTraceSpanInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw tracingError(
      "INVALID_TRACE_SPAN_COMPLETION_INPUT",
      "Trace span completion input must be an ordinary object.",
    );
  }

  if (
    value.status === "unset"
    || !isTraceSpanStatus(
      value.status,
    )
  ) {
    throw tracingError(
      "INVALID_TRACE_SPAN_STATUS",
      "Completed span requires a non-unset status.",
    );
  }

  if (
    value.statusDescription !== undefined
  ) {
    validateRequiredString(
      value.statusDescription,
      "traceSpanCompletion.statusDescription",
    );
  }

  if (
    value.endedAt !== undefined
  ) {
    validateTimestamp(
      value.endedAt,
      "traceSpanCompletion.endedAt",
    );
  }

  validatePortableObject(
    value.attributes
    ?? {},
    "traceSpanCompletion.attributes",
  );

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "traceSpanCompletion.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds
    ?? [],
    "traceSpanCompletion.assumptionIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "traceSpanCompletion.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "traceSpanCompletion.conflicts",
  );

  if (
    value.status === "unknown"
    && (
      value.unknowns
      ?? []
    ).length === 0
  ) {
    throw tracingError(
      "UNKNOWN_TRACE_SPAN_WITHOUT_UNKNOWN",
      "Unknown span status requires an explicit unknown.",
    );
  }
}


/**
 * Link validation.
 */
function validateLinks(
  value:
    unknown,
): asserts value is readonly TraceSpanLink[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw tracingError(
      "INVALID_TRACE_SPAN_LINKS",
      "Trace span links must be an array.",
    );
  }

  const identities:
    string[] =
    [];

  for (
    const link
    of value
  ) {
    if (
      !isOrdinaryRecord(
        link,
      )
    ) {
      throw tracingError(
        "INVALID_TRACE_SPAN_LINK",
        "Trace span link must be an ordinary object.",
      );
    }

    validateOpaqueIdentifier(
      link.traceId,
      "traceSpanLink.traceId",
    );

    validateOpaqueIdentifier(
      link.spanId,
      "traceSpanLink.spanId",
    );

    if (
      !isTraceSpanLinkKind(
        link.kind,
      )
    ) {
      throw tracingError(
        "INVALID_TRACE_SPAN_LINK_KIND",
        "Trace span link has an unsupported kind.",
      );
    }

    validateCustomVocabulary(
      link.kind,
      link.customKind,
      "traceSpanLink.customKind",
    );

    validatePortableObject(
      link.attributes,
      "traceSpanLink.attributes",
    );

    validateStringCollection(
      link.unknowns,
      "traceSpanLink.unknowns",
    );

    if (
      link.kind === "unknown"
      && link.unknowns.length === 0
    ) {
      throw tracingError(
        "UNKNOWN_TRACE_SPAN_LINK_WITHOUT_UNKNOWN",
        "Unknown span-link kind requires an explicit unknown.",
      );
    }

    identities.push(
      `${link.traceId}:${link.spanId}:${link.kind}:${link.customKind ?? ""}`,
    );
  }

  assertUniqueStrings(
    identities,
    "traceSpan.links",
  );
}


function freezeLinks(
  links:
    readonly TraceSpanLink[],
): readonly TraceSpanLink[] {
  validateLinks(
    links,
  );

  return deepFreeze(
    links.map(
      link => ({
        ...link,

        attributes:
          clonePortableObject(
            link.attributes,
          ),

        unknowns:
          uniqueStrings(
            link.unknowns,
          ),
      }),
    ),
  );
}


/**
 * Span-event validation.
 */
function validateSpanEvents(
  value:
    unknown,
): asserts value is readonly TraceSpanEvent[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw tracingError(
      "INVALID_TRACE_SPAN_EVENTS",
      "Trace span events must be an array.",
    );
  }

  for (
    const event
    of value
  ) {
    if (
      !isOrdinaryRecord(
        event,
      )
    ) {
      throw tracingError(
        "INVALID_TRACE_SPAN_EVENT",
        "Trace span event must be an ordinary object.",
      );
    }

    validateSpanEventName(
      event.name,
    );

    validatePortableObject(
      event.attributes,
      "traceSpanEvent.attributes",
    );

    validateTimestamp(
      event.occurredAt,
      "traceSpanEvent.occurredAt",
    );

    if (
      event.sourceEventId
      !== undefined
    ) {
      validateRequiredString(
        event.sourceEventId,
        "traceSpanEvent.sourceEventId",
      );
    }

    validateStringCollection(
      event.unknowns,
      "traceSpanEvent.unknowns",
    );
  }
}


/**
 * Trace-state validation.
 */
function validateTraceState(
  value:
    unknown,
): asserts value is Readonly<
  Record<
    string,
    string
  >
> {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw tracingError(
      "INVALID_TRACE_STATE",
      "Trace state must be an ordinary object.",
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
    validateStructuralName(
      key,
      "traceState.key",
    );

    validateRequiredString(
      item,
      "traceState.value",
    );
  }
}


function freezeTraceState(
  value:
    Readonly<
      Record<
        string,
        string
      >
    >,
): Readonly<
  Record<
    string,
    string
  >
> {
  validateTraceState(
    value,
  );

  return Object.freeze({
    ...value,
  });
}


/**
 * Active-span guard.
 */
function requireActiveSpan(
  span:
    TraceSpan,
): void {
  if (
    span.state !== "active"
  ) {
    throw tracingError(
      "TRACE_SPAN_ALREADY_COMPLETED",
      "Completed trace span cannot be modified.",
    );
  }
}


/**
 * Error vocabulary.
 */
export type TracingErrorCode =
  | "INVALID_TRACE_CONTEXT_INPUT"
  | "INVALID_TRACE_CONTEXT"
  | "INVALID_TRACE_CONTEXT_TYPE"
  | "INVALID_TRACE_SPAN_INPUT"
  | "INVALID_TRACE_SPAN"
  | "INVALID_TRACE_SPAN_TYPE"
  | "INVALID_TRACE_SPAN_NAME"
  | "INVALID_TRACE_SPAN_KIND"
  | "INVALID_TRACE_SPAN_STATE"
  | "INVALID_TRACE_SPAN_STATUS"
  | "UNKNOWN_TRACE_SPAN_WITHOUT_UNKNOWN"
  | "INVALID_ACTIVE_TRACE_SPAN"
  | "INVALID_COMPLETED_TRACE_SPAN"
  | "TRACE_SPAN_SELF_PARENT"
  | "TRACE_SPAN_PARENT_WITH_TRACE_ID"
  | "TRACE_SPAN_ALREADY_COMPLETED"
  | "TRACE_SPAN_END_BEFORE_START"
  | "INVALID_TRACE_SPAN_DURATION"
  | "INVALID_TRACE_SPAN_EVENT_INPUT"
  | "INVALID_TRACE_SPAN_EVENTS"
  | "INVALID_TRACE_SPAN_EVENT"
  | "TRACE_SPAN_EVENT_BEFORE_START"
  | "TRACE_SPAN_EVENT_AFTER_END"
  | "INVALID_TRACE_SPAN_COMPLETION_INPUT"
  | "INVALID_TRACE_SPAN_LINKS"
  | "INVALID_TRACE_SPAN_LINK"
  | "INVALID_TRACE_SPAN_LINK_KIND"
  | "UNKNOWN_TRACE_SPAN_LINK_WITHOUT_UNKNOWN"
  | "INVALID_TRACE_STATE"
  | "INVALID_TRACING_ATTRIBUTION"
  | "INVALID_TRACING_RUNTIME"
  | "INVALID_TRACING_TIMESTAMP"
  | "INVALID_TRACING_NUMBER"
  | "INVALID_TRACING_FIELD"
  | "DUPLICATE_TRACING_VALUE";


export interface TracingErrorOptions {
  readonly code:
    TracingErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical tracing structural/runtime failure.
 */
export class TracingError
  extends Error {

  readonly code:
    TracingErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      TracingErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "TracingError";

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


function tracingError(
  code:
    TracingErrorCode,

  message:
    string,

  path?:
    string,
): TracingError {
  return new TracingError({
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
    throw tracingError(
      "INVALID_TRACING_RUNTIME",
      "Tracing runtime is invalid.",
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
        prefix =>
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

  validateOpaqueIdentifier(
    id,
    "tracing.runtime.createId",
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
    throw tracingError(
      "INVALID_TRACING_ATTRIBUTION",
      "Tracing attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "tracingAttribution.observerContextId",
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
        "tracingAttribution",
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
 * Portable value handling.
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
    throw tracingError(
      "INVALID_TRACING_FIELD",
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


function mergePortableObjects(
  base:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >,

  additional:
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
  validatePortableObject(
    base,
    "baseAttributes",
  );

  validatePortableObject(
    additional,
    "additionalAttributes",
  );

  return clonePortableObject({
    ...base,
    ...additional,
  });
}


/**
 * Shared structural helpers.
 */
function validateSpanName(
  value:
    unknown,
): asserts value is string {
  validateRequiredString(
    value,
    "traceSpan.name",
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:/ -]*$/.test(
      value,
    )
  ) {
    throw tracingError(
      "INVALID_TRACE_SPAN_NAME",
      "Trace span name contains unsupported characters.",
    );
  }
}


function validateSpanEventName(
  value:
    unknown,
): asserts value is string {
  validateRequiredString(
    value,
    "traceSpanEvent.name",
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw tracingError(
      "INVALID_TRACING_FIELD",
      "Trace span event name contains unsupported characters.",
    );
  }
}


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
    throw tracingError(
      "INVALID_TRACING_FIELD",
      `${path} is required for custom vocabulary.`,
      path,
    );
  }

  if (
    value !== "custom"
    && customValue !== undefined
  ) {
    throw tracingError(
      "INVALID_TRACING_FIELD",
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
    throw tracingError(
      "INVALID_TRACING_FIELD",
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
    throw tracingError(
      "INVALID_TRACING_FIELD",
      `${path} cannot exceed 256 characters.`,
      path,
    );
  }
}


function validateBoolean(
  value:
    unknown,

  path:
    string,
): asserts value is boolean {
  if (
    typeof value !== "boolean"
  ) {
    throw tracingError(
      "INVALID_TRACING_FIELD",
      `${path} must be boolean.`,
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
    throw tracingError(
      "INVALID_TRACING_FIELD",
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
    throw tracingError(
      "INVALID_TRACING_FIELD",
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
    throw tracingError(
      "INVALID_TRACING_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


function validateNonNegativeFiniteNumber(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isFinite(
      value,
    )
    || value < 0
  ) {
    throw tracingError(
      "INVALID_TRACING_NUMBER",
      `${path} must be a non-negative finite number.`,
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
      throw tracingError(
        "DUPLICATE_TRACING_VALUE",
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
