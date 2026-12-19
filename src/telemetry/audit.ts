/**
 * NIMMS / Telemetry
 * Canonical audit-record boundary.
 *
 * An AuditRecord is an immutable accountability artifact describing an
 * explicitly recorded system action or decision.
 *
 * It preserves:
 *
 *   - stable audit identity;
 *   - explicit actor identity;
 *   - explicit action identity;
 *   - explicit target references;
 *   - explicit outcome;
 *   - source telemetry-event references;
 *   - correlation and causation identifiers;
 *   - reasoning attribution;
 *   - evidence, assumptions, unknowns, and conflicts;
 *   - occurrence and recording timestamps;
 *   - explicit retention classification;
 *   - portable audit attributes.
 *
 * It does NOT:
 *
 *   - authenticate actors;
 *   - authorize actions;
 *   - prove that an action occurred;
 *   - prove that an outcome is correct;
 *   - automatically persist records;
 *   - automatically export records;
 *   - make telemetry immutable after external storage;
 *   - establish legal compliance;
 *   - infer user consent;
 *   - infer malicious intent;
 *   - treat telemetry as evidence automatically;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   audit recorded          != action verified
 *   actor identified        != actor authenticated
 *   action recorded         != action authorized
 *   outcome recorded        != outcome independently confirmed
 *   source event referenced != source event verified
 *   retention classified    != retention implemented
 *   audit record immutable  != external storage tamper-proof
 *   error outcome           != malicious action
 *   denied action           != malicious actor
 *   audit present           != tracking consent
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
} from "./events";

import {
  assertTelemetryEvent,
} from "./events";


/**
 * Structural discriminator.
 */
export const AUDIT_RECORD_TYPE =
  "nimms-audit-record" as const;


/**
 * Stable identifiers.
 */
export type AuditRecordId =
  string;


/**
 * Audit actor kinds.
 */
export const AUDIT_ACTOR_KINDS =
  Object.freeze([
    "user",
    "principal",
    "agent",
    "system",
    "service",
    "worker",
    "process",
    "tool",
    "model",
    "external",
    "custom",
    "unknown",
  ] as const);


export type AuditActorKind =
  typeof AUDIT_ACTOR_KINDS[number];


/**
 * Audit target kinds.
 */
export const AUDIT_TARGET_KINDS =
  Object.freeze([
    "request",
    "result",
    "tool",
    "model",
    "message",
    "observation",
    "resource",
    "repository",
    "session",
    "principal",
    "policy",
    "configuration",
    "custom",
    "unknown",
  ] as const);


export type AuditTargetKind =
  typeof AUDIT_TARGET_KINDS[number];


/**
 * Audit outcomes.
 *
 * These represent the recorded outcome of the audited action, not a
 * judgment about correctness.
 */
export const AUDIT_OUTCOMES =
  Object.freeze([
    "succeeded",
    "failed",
    "denied",
    "rejected",
    "cancelled",
    "unknown",
  ] as const);


export type AuditOutcome =
  typeof AUDIT_OUTCOMES[number];


/**
 * Retention classifications.
 *
 * These labels express retention intent only. Storage systems remain
 * responsible for implementing actual retention behavior.
 */
export const AUDIT_RETENTION_CLASSES =
  Object.freeze([
    "transient",
    "operational",
    "security",
    "compliance",
    "custom",
    "unknown",
  ] as const);


export type AuditRetentionClass =
  typeof AUDIT_RETENTION_CLASSES[number];


/**
 * Explicit actor reference.
 *
 * This identifies the actor recorded by the audit source. It does not
 * authenticate that actor.
 */
export interface AuditActor {
  readonly id:
    string;

  readonly kind:
    AuditActorKind;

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
 * Explicit target reference.
 */
export interface AuditTarget {
  readonly id:
    string;

  readonly kind:
    AuditTargetKind;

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
 * Retention metadata.
 */
export interface AuditRetention {
  readonly class:
    AuditRetentionClass;

  /**
   * Required when class is custom.
   */
  readonly customClass?:
    string;

  /**
   * Optional requested retention duration.
   *
   * This records policy intent only.
   */
  readonly retainForSeconds?:
    number;

  readonly unknowns:
    readonly string[];
}


/**
 * Canonical immutable audit record.
 */
export interface AuditRecord {
  readonly id:
    AuditRecordId;

  readonly type:
    typeof AUDIT_RECORD_TYPE;

  /**
   * Stable structural action name.
   *
   * Examples:
   *
   *   auth.authorization.denied
   *   tool.execution.completed
   *   queue.message.dead-letter-requested
   *   model.quarantine.released
   */
  readonly action:
    string;

  readonly actor:
    AuditActor;

  readonly target?:
    AuditTarget;

  readonly outcome:
    AuditOutcome;

  readonly description:
    string;

  readonly attributes:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

  /**
   * Source telemetry events that contributed to this record.
   *
   * Referencing an event does not promote that event to verified fact.
   */
  readonly sourceEventIds:
    readonly TelemetryEventId[];

  readonly correlationId?:
    string;

  readonly causationId?:
    string;

  readonly retention:
    AuditRetention;

  readonly attribution:
    ReasoningAttribution;

  readonly occurredAt:
    string;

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
 * Audit-record creation input.
 */
export interface CreateAuditRecordInput {
  readonly action:
    string;

  readonly actor:
    AuditActor;

  readonly target?:
    AuditTarget;

  readonly outcome:
    AuditOutcome;

  readonly description:
    string;

  readonly attributes?:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

  readonly sourceEvents?:
    readonly TelemetryEvent[];

  readonly correlationId?:
    string;

  readonly causationId?:
    string;

  readonly retention:
    AuditRetention;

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
export interface AuditRuntime
  extends TelemetryEventRuntime {}


/**
 * Create one canonical audit record.
 *
 * This creates an immutable audit artifact only. No external persistence,
 * logging, export, or retention system is invoked.
 */
export function createAuditRecord(
  input:
    CreateAuditRecordInput,

  attribution:
    ReasoningAttribution,

  runtimeInput?:
    Partial<
      AuditRuntime
    >,
): AuditRecord {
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
    "auditRecord.recordedAt",
  );

  const occurredAt =
    input.occurredAt
    ?? deriveOccurredAt(
      input.sourceEvents
      ?? [],
      recordedAt,
    );

  validateTimestamp(
    occurredAt,
    "auditRecord.occurredAt",
  );

  if (
    Date.parse(
      occurredAt,
    ) > Date.parse(
      recordedAt,
    )
  ) {
    throw auditError(
      "INVALID_AUDIT_RECORD_TIME",
      "Audit occurredAt cannot follow recordedAt.",
    );
  }

  const sourceEvents =
    input.sourceEvents
    ?? [];

  const sourceEventIds =
    sourceEvents.map(
      event => {
        assertTelemetryEvent(
          event,
        );

        return event.id;
      },
    );

  const inheritedEvidenceIds =
    sourceEvents.flatMap(
      event =>
        event.evidenceIds,
    );

  const inheritedAssumptionIds =
    sourceEvents.flatMap(
      event =>
        event.assumptionIds,
    );

  const inheritedUnknowns =
    sourceEvents.flatMap(
      event =>
        event.unknowns,
    );

  const inheritedConflicts =
    sourceEvents.flatMap(
      event =>
        event.conflicts,
    );

  const record:
    AuditRecord = {
    id:
      createRuntimeId(
        runtime,
        "audit_record",
      ),

    type:
      AUDIT_RECORD_TYPE,

    action:
      input.action,

    actor:
      freezeActor(
        input.actor,
      ),

    ...(input.target !== undefined
      ? {
          target:
            freezeTarget(
              input.target,
            ),
        }
      : {}),

    outcome:
      input.outcome,

    description:
      input.description,

    attributes:
      clonePortableObject(
        input.attributes
        ?? {},
      ),

    sourceEventIds:
      uniqueStrings(
        sourceEventIds,
      ),

    ...(input.correlationId
      !== undefined
      ? {
          correlationId:
            input.correlationId,
        }
      : deriveCorrelationId(
          sourceEvents,
        )),

    ...(input.causationId
      !== undefined
      ? {
          causationId:
            input.causationId,
        }
      : {}),

    retention:
      freezeRetention(
        input.retention,
      ),

    attribution:
      freezeAttribution(
        attribution,
      ),

    occurredAt,

    recordedAt,

    evidenceIds:
      uniqueStrings([
        ...inheritedEvidenceIds,
        ...(input.evidenceIds
          ?? []),
      ]),

    assumptionIds:
      uniqueStrings([
        ...inheritedAssumptionIds,
        ...(input.assumptionIds
          ?? []),
      ]),

    unknowns:
      uniqueStrings([
        ...inheritedUnknowns,
        ...(input.unknowns
          ?? []),
      ]),

    conflicts:
      uniqueStrings([
        ...inheritedConflicts,
        ...(input.conflicts
          ?? []),
      ]),
  };

  assertAuditRecord(
    record,
  );

  return deepFreeze(
    record,
  );
}


/**
 * Create an audit record from one telemetry event.
 *
 * Mapping is explicit. The caller supplies the audit actor, action,
 * outcome, description, and retention classification rather than having
 * this module infer accountability semantics from telemetry.
 */
export function createAuditRecordFromTelemetry(
  event:
    TelemetryEvent,

  input:
    Omit<
      CreateAuditRecordInput,
      | "sourceEvents"
      | "occurredAt"
      | "correlationId"
      | "causationId"
    >,

  attribution:
    ReasoningAttribution,

  runtimeInput?:
    Partial<
      AuditRuntime
    >,
): AuditRecord {
  assertTelemetryEvent(
    event,
  );

  return createAuditRecord(
    {
      ...input,

      sourceEvents: [
        event,
      ],

      occurredAt:
        event.occurredAt,

      ...(event.correlationId
        !== undefined
        ? {
            correlationId:
              event.correlationId,
          }
        : {}),

      ...(event.causationId
        !== undefined
        ? {
            causationId:
              event.causationId,
          }
        : {}),
    },

    attribution,

    runtimeInput,
  );
}


/**
 * Return whether a record reports a successful outcome.
 *
 * This checks only the recorded outcome.
 */
export function auditRecordReportsSuccess(
  record:
    AuditRecord,
): boolean {
  assertAuditRecord(
    record,
  );

  return record.outcome
    === "succeeded";
}


/**
 * Return whether a record references one telemetry event.
 */
export function auditRecordReferencesEvent(
  record:
    AuditRecord,

  event:
    TelemetryEvent,
): boolean {
  assertAuditRecord(
    record,
  );

  assertTelemetryEvent(
    event,
  );

  return record.sourceEventIds
    .includes(
      event.id,
    );
}


/**
 * Return whether two records explicitly share a correlation identifier.
 *
 * Shared correlation does not prove causation.
 */
export function auditRecordsAreCorrelated(
  left:
    AuditRecord,

  right:
    AuditRecord,
): boolean {
  assertAuditRecord(
    left,
  );

  assertAuditRecord(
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
 * Validate one canonical audit record.
 */
export function assertAuditRecord(
  value:
    unknown,
): asserts value is AuditRecord {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw auditError(
      "INVALID_AUDIT_RECORD",
      "Audit record must be an ordinary object.",
    );
  }

  if (
    value.type !== AUDIT_RECORD_TYPE
  ) {
    throw auditError(
      "INVALID_AUDIT_RECORD_TYPE",
      "Audit record has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "auditRecord.id",
  );

  validateActionName(
    value.action,
  );

  validateActor(
    value.actor,
  );

  if (
    value.target !== undefined
  ) {
    validateTarget(
      value.target,
    );
  }

  if (
    !isAuditOutcome(
      value.outcome,
    )
  ) {
    throw auditError(
      "INVALID_AUDIT_OUTCOME",
      "Audit record has an unsupported outcome.",
    );
  }

  validateRequiredString(
    value.description,
    "auditRecord.description",
  );

  validatePortableObject(
    value.attributes,
    "auditRecord.attributes",
  );

  validateStringCollection(
    value.sourceEventIds,
    "auditRecord.sourceEventIds",
  );

  if (
    value.correlationId !== undefined
  ) {
    validateRequiredString(
      value.correlationId,
      "auditRecord.correlationId",
    );
  }

  if (
    value.causationId !== undefined
  ) {
    validateRequiredString(
      value.causationId,
      "auditRecord.causationId",
    );

    if (
      value.causationId === value.id
    ) {
      throw auditError(
        "AUDIT_RECORD_SELF_CAUSATION",
        "Audit record cannot identify itself as its cause.",
      );
    }
  }

  validateRetention(
    value.retention,
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.occurredAt,
    "auditRecord.occurredAt",
  );

  validateTimestamp(
    value.recordedAt,
    "auditRecord.recordedAt",
  );

  if (
    Date.parse(
      value.occurredAt,
    ) > Date.parse(
      value.recordedAt,
    )
  ) {
    throw auditError(
      "INVALID_AUDIT_RECORD_TIME",
      "Audit occurredAt cannot follow recordedAt.",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "auditRecord.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "auditRecord.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "auditRecord.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "auditRecord.conflicts",
  );

  if (
    value.outcome === "unknown"
    && value.unknowns.length === 0
  ) {
    throw auditError(
      "UNKNOWN_AUDIT_OUTCOME_WITHOUT_UNKNOWN",
      "Unknown audit outcome requires an explicit unknown.",
    );
  }
}


/**
 * Non-throwing audit-record guard.
 */
export function isAuditRecord(
  value:
    unknown,
): value is AuditRecord {
  try {
    assertAuditRecord(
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
export function isAuditActorKind(
  value:
    unknown,
): value is AuditActorKind {
  return includesString(
    AUDIT_ACTOR_KINDS,
    value,
  );
}


export function isAuditTargetKind(
  value:
    unknown,
): value is AuditTargetKind {
  return includesString(
    AUDIT_TARGET_KINDS,
    value,
  );
}


export function isAuditOutcome(
  value:
    unknown,
): value is AuditOutcome {
  return includesString(
    AUDIT_OUTCOMES,
    value,
  );
}


export function isAuditRetentionClass(
  value:
    unknown,
): value is AuditRetentionClass {
  return includesString(
    AUDIT_RETENTION_CLASSES,
    value,
  );
}


/**
 * Creation validation.
 */
function validateCreateInput(
  value:
    unknown,
): asserts value is CreateAuditRecordInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw auditError(
      "INVALID_AUDIT_RECORD_INPUT",
      "Audit record input must be an ordinary object.",
    );
  }

  validateActionName(
    value.action,
  );

  validateActor(
    value.actor,
  );

  if (
    value.target !== undefined
  ) {
    validateTarget(
      value.target,
    );
  }

  if (
    !isAuditOutcome(
      value.outcome,
    )
  ) {
    throw auditError(
      "INVALID_AUDIT_OUTCOME",
      "Audit record has an unsupported outcome.",
    );
  }

  validateRequiredString(
    value.description,
    "auditRecordInput.description",
  );

  validatePortableObject(
    value.attributes
    ?? {},
    "auditRecordInput.attributes",
  );

  if (
    value.sourceEvents !== undefined
  ) {
    if (
      !Array.isArray(
        value.sourceEvents,
      )
    ) {
      throw auditError(
        "INVALID_AUDIT_SOURCE_EVENTS",
        "Audit sourceEvents must be an array.",
      );
    }

    const ids:
      string[] =
      [];

    for (
      const event
      of value.sourceEvents
    ) {
      assertTelemetryEvent(
        event,
      );

      ids.push(
        event.id,
      );
    }

    assertUniqueStrings(
      ids,
      "auditRecordInput.sourceEvents",
    );
  }

  for (
    const [
      path,
      item,
    ]
    of [
      [
        "auditRecordInput.correlationId",
        value.correlationId,
      ],
      [
        "auditRecordInput.causationId",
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

  validateRetention(
    value.retention,
  );

  if (
    value.occurredAt !== undefined
  ) {
    validateTimestamp(
      value.occurredAt,
      "auditRecordInput.occurredAt",
    );
  }

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "auditRecordInput.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds
    ?? [],
    "auditRecordInput.assumptionIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "auditRecordInput.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "auditRecordInput.conflicts",
  );

  if (
    value.outcome === "unknown"
    && (
      value.unknowns
      ?? []
    ).length === 0
  ) {
    throw auditError(
      "UNKNOWN_AUDIT_OUTCOME_WITHOUT_UNKNOWN",
      "Unknown audit outcome requires an explicit unknown.",
    );
  }
}


/**
 * Actor validation.
 */
function validateActor(
  value:
    unknown,
): asserts value is AuditActor {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw auditError(
      "INVALID_AUDIT_ACTOR",
      "Audit actor must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "auditActor.id",
  );

  if (
    !isAuditActorKind(
      value.kind,
    )
  ) {
    throw auditError(
      "INVALID_AUDIT_ACTOR_KIND",
      "Audit actor has an unsupported kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    "auditActor.customKind",
  );

  if (
    value.label !== undefined
  ) {
    validateRequiredString(
      value.label,
      "auditActor.label",
    );
  }

  validateStringCollection(
    value.unknowns,
    "auditActor.unknowns",
  );

  if (
    value.kind === "unknown"
    && value.unknowns.length === 0
  ) {
    throw auditError(
      "UNKNOWN_AUDIT_ACTOR_WITHOUT_UNKNOWN",
      "Unknown audit actor requires an explicit unknown.",
    );
  }
}


function freezeActor(
  value:
    AuditActor,
): AuditActor {
  validateActor(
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
 * Target validation.
 */
function validateTarget(
  value:
    unknown,
): asserts value is AuditTarget {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw auditError(
      "INVALID_AUDIT_TARGET",
      "Audit target must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "auditTarget.id",
  );

  if (
    !isAuditTargetKind(
      value.kind,
    )
  ) {
    throw auditError(
      "INVALID_AUDIT_TARGET_KIND",
      "Audit target has an unsupported kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    "auditTarget.customKind",
  );

  if (
    value.label !== undefined
  ) {
    validateRequiredString(
      value.label,
      "auditTarget.label",
    );
  }

  validateStringCollection(
    value.unknowns,
    "auditTarget.unknowns",
  );

  if (
    value.kind === "unknown"
    && value.unknowns.length === 0
  ) {
    throw auditError(
      "UNKNOWN_AUDIT_TARGET_WITHOUT_UNKNOWN",
      "Unknown audit target requires an explicit unknown.",
    );
  }
}


function freezeTarget(
  value:
    AuditTarget,
): AuditTarget {
  validateTarget(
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
 * Retention validation.
 */
function validateRetention(
  value:
    unknown,
): asserts value is AuditRetention {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw auditError(
      "INVALID_AUDIT_RETENTION",
      "Audit retention must be an ordinary object.",
    );
  }

  if (
    !isAuditRetentionClass(
      value.class,
    )
  ) {
    throw auditError(
      "INVALID_AUDIT_RETENTION_CLASS",
      "Audit retention has an unsupported class.",
    );
  }

  validateCustomVocabulary(
    value.class,
    value.customClass,
    "auditRetention.customClass",
  );

  if (
    value.retainForSeconds
    !== undefined
  ) {
    validatePositiveInteger(
      value.retainForSeconds,
      "auditRetention.retainForSeconds",
    );
  }

  validateStringCollection(
    value.unknowns,
    "auditRetention.unknowns",
  );

  if (
    value.class === "unknown"
    && value.unknowns.length === 0
  ) {
    throw auditError(
      "UNKNOWN_AUDIT_RETENTION_WITHOUT_UNKNOWN",
      "Unknown audit retention requires an explicit unknown.",
    );
  }
}


function freezeRetention(
  value:
    AuditRetention,
): AuditRetention {
  validateRetention(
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
 * Derive one occurrence time from referenced events.
 *
 * When multiple events are supplied, the earliest occurrence is used.
 * This is a deterministic projection of supplied timestamps, not an
 * inferred causal beginning.
 */
function deriveOccurredAt(
  sourceEvents:
    readonly TelemetryEvent[],

  fallback:
    string,
): string {
  if (
    sourceEvents.length === 0
  ) {
    return fallback;
  }

  for (
    const event
    of sourceEvents
  ) {
    assertTelemetryEvent(
      event,
    );
  }

  const earliestOccurredAt =
    sourceEvents
      .map(
        event =>
          event.occurredAt,
      )
      .sort(
        (left, right) =>
          Date.parse(left) - Date.parse(right),
      )[0];

return earliestOccurredAt ?? fallback;

}


/**
 * Derive correlation only when supplied source events agree.
 *
 * Conflicting or absent correlation IDs are not invented.
 */
function deriveCorrelationId(
  sourceEvents:
    readonly TelemetryEvent[],
):
  | {
      readonly correlationId:
        string;
    }
  | {} {
  const correlationIds =
    uniqueStrings(
      sourceEvents
        .map(
          event =>
            event.correlationId,
        )
        .filter(
          (
            value,
          ): value is string =>
            value !== undefined,
        ),
    );

  return correlationIds.length === 1
    ? {
        correlationId:
          correlationIds[0],
      }
    : {};
}


/**
 * Action-name validation.
 */
function validateActionName(
  value:
    unknown,
): asserts value is string {
  validateRequiredString(
    value,
    "auditRecord.action",
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw auditError(
      "INVALID_AUDIT_ACTION",
      "Audit action contains unsupported characters.",
    );
  }
}


/**
 * Error vocabulary.
 */
export type AuditErrorCode =
  | "INVALID_AUDIT_RECORD_INPUT"
  | "INVALID_AUDIT_RECORD"
  | "INVALID_AUDIT_RECORD_TYPE"
  | "INVALID_AUDIT_ACTION"
  | "INVALID_AUDIT_ACTOR"
  | "INVALID_AUDIT_ACTOR_KIND"
  | "UNKNOWN_AUDIT_ACTOR_WITHOUT_UNKNOWN"
  | "INVALID_AUDIT_TARGET"
  | "INVALID_AUDIT_TARGET_KIND"
  | "UNKNOWN_AUDIT_TARGET_WITHOUT_UNKNOWN"
  | "INVALID_AUDIT_OUTCOME"
  | "UNKNOWN_AUDIT_OUTCOME_WITHOUT_UNKNOWN"
  | "INVALID_AUDIT_RETENTION"
  | "INVALID_AUDIT_RETENTION_CLASS"
  | "UNKNOWN_AUDIT_RETENTION_WITHOUT_UNKNOWN"
  | "INVALID_AUDIT_SOURCE_EVENTS"
  | "AUDIT_RECORD_SELF_CAUSATION"
  | "INVALID_AUDIT_ATTRIBUTION"
  | "INVALID_AUDIT_RUNTIME"
  | "INVALID_AUDIT_TIMESTAMP"
  | "INVALID_AUDIT_RECORD_TIME"
  | "INVALID_AUDIT_NUMBER"
  | "INVALID_AUDIT_FIELD"
  | "DUPLICATE_AUDIT_VALUE";


export interface AuditErrorOptions {
  readonly code:
    AuditErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical audit structural/runtime failure.
 */
export class AuditError
  extends Error {

  readonly code:
    AuditErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      AuditErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "AuditError";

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


function auditError(
  code:
    AuditErrorCode,

  message:
    string,

  path?:
    string,
): AuditError {
  return new AuditError({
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
  AuditRuntime
> {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.now !== undefined
      && typeof value.now !== "function"
    )
    || (
      value.createId !== undefined
      && typeof value.createId
        !== "function"
    )
  ) {
    throw auditError(
      "INVALID_AUDIT_RUNTIME",
      "Audit runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      AuditRuntime
    >
    | undefined,
): AuditRuntime {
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
    AuditRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "audit.runtime.createId",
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
    throw auditError(
      "INVALID_AUDIT_ATTRIBUTION",
      "Audit attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "auditAttribution.observerContextId",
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
        "auditAttribution",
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
 * Portable values.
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
    throw auditError(
      "INVALID_AUDIT_FIELD",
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
    throw auditError(
      "INVALID_AUDIT_FIELD",
      `${path} is required for custom vocabulary.`,
      path,
    );
  }

  if (
    value !== "custom"
    && customValue !== undefined
  ) {
    throw auditError(
      "INVALID_AUDIT_FIELD",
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
    throw auditError(
      "INVALID_AUDIT_FIELD",
      `${path} contains unsupported characters.`,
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
    throw auditError(
      "INVALID_AUDIT_FIELD",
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
    throw auditError(
      "INVALID_AUDIT_FIELD",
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
    throw auditError(
      "INVALID_AUDIT_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


function validatePositiveInteger(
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
    || value < 1
  ) {
    throw auditError(
      "INVALID_AUDIT_NUMBER",
      `${path} must be a positive safe integer.`,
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
      throw auditError(
        "DUPLICATE_AUDIT_VALUE",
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
