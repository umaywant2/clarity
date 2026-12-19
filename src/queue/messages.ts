/**
 * NIMMS / Queue
 * Canonical queue-message boundary.
 *
 * A QueueMessage is an immutable transport envelope around one portable
 * domain payload.
 *
 * It preserves:
 *
 *   - stable message identity;
 *   - explicit message kind;
 *   - portable payload;
 *   - correlation and causation identifiers;
 *   - explicit producer identity;
 *   - reasoning attribution;
 *   - enqueue and availability times;
 *   - expiration;
 *   - delivery-attempt metadata;
 *   - evidence, assumptions, unknowns, and conflicts;
 *   - immutable message artifacts.
 *
 * It does NOT:
 *
 *   - enqueue itself;
 *   - acknowledge delivery;
 *   - retry itself;
 *   - authorize processing;
 *   - verify producer identity;
 *   - guarantee exactly-once delivery;
 *   - guarantee ordering;
 *   - guarantee persistence;
 *   - interpret its payload;
 *   - treat delivery as successful processing;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   message created         != message enqueued
 *   message enqueued        != message delivered
 *   message delivered       != message processed
 *   message processed       != side effect confirmed
 *   message ID              != idempotency guarantee
 *   correlation ID          != causation ID
 *   retry attempt           != duplicate proven
 *   producer identified     != producer authenticated
 *   payload portable        != payload semantically valid
 *   expired                 != malicious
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
export const QUEUE_MESSAGE_TYPE =
  "nimms-queue-message" as const;


/**
 * Stable identifiers.
 */
export type QueueMessageId =
  string;


export type QueueCorrelationId =
  string;


export type QueueCausationId =
  string;


/**
 * Message-kind vocabulary.
 *
 * "custom" keeps the queue transport generic without forcing every
 * domain message into this foundational module.
 */
export const QUEUE_MESSAGE_KINDS =
  Object.freeze([
    "command",
    "event",
    "request",
    "result",
    "notification",
    "observation",
    "custom",
    "unknown",
  ] as const);


export type QueueMessageKind =
  typeof QUEUE_MESSAGE_KINDS[number];


/**
 * Producer kinds.
 */
export const QUEUE_MESSAGE_PRODUCER_KINDS =
  Object.freeze([
    "user",
    "agent",
    "system",
    "service",
    "worker",
    "process",
    "external",
    "custom",
    "unknown",
  ] as const);


export type QueueMessageProducerKind =
  typeof QUEUE_MESSAGE_PRODUCER_KINDS[number];


/**
 * Explicit producer descriptor.
 *
 * This is attribution metadata only. It does not authenticate the
 * producer.
 */
export interface QueueMessageProducer {
  readonly id:
    string;

  readonly kind:
    QueueMessageProducerKind;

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
 * Delivery metadata.
 *
 * attempt is zero when the message has not yet been delivered by a
 * queue consumer. Queue implementations may increment the value when
 * creating a delivery envelope.
 */
export interface QueueDeliveryMetadata {
  readonly attempt:
    number;

  readonly maxAttempts?:
    number;

  readonly firstDeliveredAt?:
    string;

  readonly lastDeliveredAt?:
    string;
}


/**
 * Canonical immutable queue message.
 */
export interface QueueMessage {
  readonly id:
    QueueMessageId;

  readonly type:
    typeof QUEUE_MESSAGE_TYPE;

  readonly kind:
    QueueMessageKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly payload:
    ToolValue;

  readonly producer:
    QueueMessageProducer;

  readonly correlationId?:
    QueueCorrelationId;

  readonly causationId?:
    QueueCausationId;

  /**
   * Optional idempotency key supplied by the producer.
   *
   * Presence of this value does not itself guarantee idempotent handling.
   */
  readonly idempotencyKey?:
    string;

  readonly attribution:
    ReasoningAttribution;

  readonly enqueuedAt:
    string;

  /**
   * Earliest time at which a consumer should consider the message
   * available.
   */
  readonly availableAt:
    string;

  /**
   * Optional message expiration.
   */
  readonly expiresAt?:
    string;

  readonly delivery:
    QueueDeliveryMetadata;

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
 * Message creation input.
 */
export interface CreateQueueMessageInput {
  readonly kind:
    QueueMessageKind;

  readonly customKind?:
    string;

  readonly payload:
    ToolValue;

  readonly producer:
    QueueMessageProducer;

  readonly correlationId?:
    QueueCorrelationId;

  readonly causationId?:
    QueueCausationId;

  readonly idempotencyKey?:
    string;

  readonly availableAt?:
    string;

  readonly expiresAt?:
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
 * Delivery-materialization input.
 *
 * Queue implementations can use this helper when materializing a new
 * delivery attempt without mutating the original message.
 */
export interface CreateQueueDeliveryInput {
  readonly deliveredAt?:
    string;

  readonly maxAttempts?:
    number;
}


/**
 * Runtime.
 */
export interface QueueMessageRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Create one canonical queue message.
 *
 * This creates an envelope only. It does not submit the message to a
 * queue.
 */
export function createQueueMessage(
  input:
    CreateQueueMessageInput,

  attribution:
    ReasoningAttribution,

  runtimeInput?:
    Partial<
      QueueMessageRuntime
    >,
): QueueMessage {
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

  const enqueuedAt =
    runtime.now();

  validateTimestamp(
    enqueuedAt,
    "queueMessage.enqueuedAt",
  );

  const availableAt =
    input.availableAt
    ?? enqueuedAt;

  validateTimestamp(
    availableAt,
    "queueMessage.availableAt",
  );

  if (
    Date.parse(
      availableAt,
    ) < Date.parse(
      enqueuedAt,
    )
  ) {
    throw queueMessageError(
      "INVALID_QUEUE_MESSAGE_TIME",
      "Queue message availableAt cannot precede enqueuedAt.",
    );
  }

  if (
    input.expiresAt !== undefined
  ) {
    validateTimestamp(
      input.expiresAt,
      "queueMessage.expiresAt",
    );

    if (
      Date.parse(
        input.expiresAt,
      ) <= Date.parse(
        availableAt,
      )
    ) {
      throw queueMessageError(
        "INVALID_QUEUE_MESSAGE_EXPIRATION",
        "Queue message expiresAt must follow availableAt.",
      );
    }
  }

  const message:
    QueueMessage = {
    id:
      createRuntimeId(
        runtime,
        "queue_message",
      ),

    type:
      QUEUE_MESSAGE_TYPE,

    kind:
      input.kind,

    ...(input.customKind
      !== undefined
      ? {
          customKind:
            input.customKind,
        }
      : {}),

    payload:
      clonePortableValue(
        input.payload,
      ),

    producer:
      freezeProducer(
        input.producer,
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

    ...(input.idempotencyKey
      !== undefined
      ? {
          idempotencyKey:
            input.idempotencyKey,
        }
      : {}),

    attribution:
      freezeAttribution(
        attribution,
      ),

    enqueuedAt,

    availableAt,

    ...(input.expiresAt
      !== undefined
      ? {
          expiresAt:
            input.expiresAt,
        }
      : {}),

    delivery:
      Object.freeze({
        attempt:
          0,
      }),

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

  assertQueueMessage(
    message,
  );

  return deepFreeze(
    message,
  );
}


/**
 * Materialize the next delivery attempt.
 *
 * This does not acknowledge, retry, or enqueue the message. It returns a
 * new immutable envelope with updated delivery metadata.
 */
export function createQueueDelivery(
  message:
    QueueMessage,

  input:
    CreateQueueDeliveryInput = {},

  runtimeInput?:
    Partial<
      QueueMessageRuntime
    >,
): QueueMessage {
  assertQueueMessage(
    message,
  );

  validateDeliveryInput(
    input,
  );

  const runtime =
    createRuntime(
      runtimeInput,
    );

  const deliveredAt =
    input.deliveredAt
    ?? runtime.now();

  validateTimestamp(
    deliveredAt,
    "queueDelivery.deliveredAt",
  );

  if (
    Date.parse(
      deliveredAt,
    ) < Date.parse(
      message.availableAt,
    )
  ) {
    throw queueMessageError(
      "QUEUE_MESSAGE_NOT_AVAILABLE",
      "Queue message cannot be delivered before availableAt.",
    );
  }

  if (
    message.expiresAt !== undefined
    && Date.parse(
      deliveredAt,
    ) >= Date.parse(
      message.expiresAt,
    )
  ) {
    throw queueMessageError(
      "QUEUE_MESSAGE_EXPIRED",
      "Queue message cannot be delivered at or after expiresAt.",
    );
  }

  const nextAttempt =
    message.delivery.attempt
    + 1;

  const maxAttempts =
    input.maxAttempts
    ?? message.delivery.maxAttempts;

  if (
    maxAttempts !== undefined
    && nextAttempt > maxAttempts
  ) {
    throw queueMessageError(
      "QUEUE_MESSAGE_MAX_ATTEMPTS_EXCEEDED",
      "Queue message delivery would exceed maxAttempts.",
    );
  }

  const firstDeliveredAt =
    message.delivery.firstDeliveredAt
    ?? deliveredAt;

  const delivered:
    QueueMessage = {
    ...message,

    delivery:
      deepFreeze({
        attempt:
          nextAttempt,

        ...(maxAttempts !== undefined
          ? {
              maxAttempts,
            }
          : {}),

        firstDeliveredAt,

        lastDeliveredAt:
          deliveredAt,
      }),
  };

  assertQueueMessage(
    delivered,
  );

  return deepFreeze(
    delivered,
  );
}


/**
 * Return whether a message is available at one instant.
 *
 * Availability does not establish authorization, queue ownership, or
 * processing eligibility.
 */
export function isQueueMessageAvailableAt(
  message:
    QueueMessage,

  timestamp:
    string,
): boolean {
  assertQueueMessage(
    message,
  );

  validateTimestamp(
    timestamp,
    "timestamp",
  );

  const at =
    Date.parse(
      timestamp,
    );

  return (
    at >= Date.parse(
      message.availableAt,
    )
    && (
      message.expiresAt === undefined
      || at < Date.parse(
        message.expiresAt,
      )
    )
  );
}


/**
 * Return whether a message has expired at one instant.
 */
export function isQueueMessageExpiredAt(
  message:
    QueueMessage,

  timestamp:
    string,
): boolean {
  assertQueueMessage(
    message,
  );

  validateTimestamp(
    timestamp,
    "timestamp",
  );

  return (
    message.expiresAt !== undefined
    && Date.parse(
      timestamp,
    ) >= Date.parse(
      message.expiresAt,
    )
  );
}


/**
 * Return whether the message has crossed at least one delivery boundary.
 */
export function hasQueueMessageBeenDelivered(
  message:
    QueueMessage,
): boolean {
  assertQueueMessage(
    message,
  );

  return message.delivery.attempt
    > 0;
}


/**
 * Validate one canonical queue message.
 */
export function assertQueueMessage(
  value:
    unknown,
): asserts value is QueueMessage {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw queueMessageError(
      "INVALID_QUEUE_MESSAGE",
      "Queue message must be an ordinary object.",
    );
  }

  if (
    value.type !== QUEUE_MESSAGE_TYPE
  ) {
    throw queueMessageError(
      "INVALID_QUEUE_MESSAGE_TYPE",
      "Queue message has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "queueMessage.id",
  );

  if (
    !isQueueMessageKind(
      value.kind,
    )
  ) {
    throw queueMessageError(
      "INVALID_QUEUE_MESSAGE_KIND",
      "Queue message has an unsupported kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    "queueMessage.customKind",
  );

  if (
    !isToolValue(
      value.payload,
    )
  ) {
    throw queueMessageError(
      "INVALID_QUEUE_MESSAGE_PAYLOAD",
      "Queue message payload must be portable.",
    );
  }

  validateProducer(
    value.producer,
  );

  if (
    value.correlationId !== undefined
  ) {
    validateRequiredString(
      value.correlationId,
      "queueMessage.correlationId",
    );
  }

  if (
    value.causationId !== undefined
  ) {
    validateRequiredString(
      value.causationId,
      "queueMessage.causationId",
    );
  }

  if (
    value.idempotencyKey !== undefined
  ) {
    validateRequiredString(
      value.idempotencyKey,
      "queueMessage.idempotencyKey",
    );
  }

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.enqueuedAt,
    "queueMessage.enqueuedAt",
  );

  validateTimestamp(
    value.availableAt,
    "queueMessage.availableAt",
  );

  if (
    Date.parse(
      value.availableAt,
    ) < Date.parse(
      value.enqueuedAt,
    )
  ) {
    throw queueMessageError(
      "INVALID_QUEUE_MESSAGE_TIME",
      "Queue message availableAt cannot precede enqueuedAt.",
    );
  }

  if (
    value.expiresAt !== undefined
  ) {
    validateTimestamp(
      value.expiresAt,
      "queueMessage.expiresAt",
    );

    if (
      Date.parse(
        value.expiresAt,
      ) <= Date.parse(
        value.availableAt,
      )
    ) {
      throw queueMessageError(
        "INVALID_QUEUE_MESSAGE_EXPIRATION",
        "Queue message expiresAt must follow availableAt.",
      );
    }
  }

  validateDeliveryMetadata(
    value.delivery,
  );

  if (
    value.delivery.firstDeliveredAt
    !== undefined
    && Date.parse(
      value.delivery.firstDeliveredAt,
    ) < Date.parse(
      value.availableAt,
    )
  ) {
    throw queueMessageError(
      "INVALID_QUEUE_DELIVERY_TIME",
      "Queue firstDeliveredAt cannot precede availableAt.",
    );
  }

  if (
    value.delivery.lastDeliveredAt
    !== undefined
    && value.delivery.firstDeliveredAt
      !== undefined
    && Date.parse(
      value.delivery.lastDeliveredAt,
    ) < Date.parse(
      value.delivery.firstDeliveredAt,
    )
  ) {
    throw queueMessageError(
      "INVALID_QUEUE_DELIVERY_TIME",
      "Queue lastDeliveredAt cannot precede firstDeliveredAt.",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "queueMessage.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "queueMessage.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "queueMessage.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "queueMessage.conflicts",
  );
}


/**
 * Non-throwing message guard.
 */
export function isQueueMessage(
  value:
    unknown,
): value is QueueMessage {
  try {
    assertQueueMessage(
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
export function isQueueMessageKind(
  value:
    unknown,
): value is QueueMessageKind {
  return includesString(
    QUEUE_MESSAGE_KINDS,
    value,
  );
}


export function isQueueMessageProducerKind(
  value:
    unknown,
): value is QueueMessageProducerKind {
  return includesString(
    QUEUE_MESSAGE_PRODUCER_KINDS,
    value,
  );
}


/**
 * Creation validation.
 */
function validateCreateInput(
  value:
    unknown,
): asserts value is CreateQueueMessageInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw queueMessageError(
      "INVALID_QUEUE_MESSAGE_INPUT",
      "Queue message input must be an ordinary object.",
    );
  }

  if (
    !isQueueMessageKind(
      value.kind,
    )
  ) {
    throw queueMessageError(
      "INVALID_QUEUE_MESSAGE_KIND",
      "Queue message has an unsupported kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    "queueMessageInput.customKind",
  );

  if (
    !isToolValue(
      value.payload,
    )
  ) {
    throw queueMessageError(
      "INVALID_QUEUE_MESSAGE_PAYLOAD",
      "Queue message payload must be portable.",
    );
  }

  validateProducer(
    value.producer,
  );

  for (
    const [
      path,
      item,
    ]
    of [
      [
        "queueMessageInput.correlationId",
        value.correlationId,
      ],
      [
        "queueMessageInput.causationId",
        value.causationId,
      ],
      [
        "queueMessageInput.idempotencyKey",
        value.idempotencyKey,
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
    value.availableAt !== undefined
  ) {
    validateTimestamp(
      value.availableAt,
      "queueMessageInput.availableAt",
    );
  }

  if (
    value.expiresAt !== undefined
  ) {
    validateTimestamp(
      value.expiresAt,
      "queueMessageInput.expiresAt",
    );
  }

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "queueMessageInput.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds
    ?? [],
    "queueMessageInput.assumptionIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "queueMessageInput.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "queueMessageInput.conflicts",
  );
}


/**
 * Producer validation.
 */
function validateProducer(
  value:
    unknown,
): asserts value is QueueMessageProducer {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw queueMessageError(
      "INVALID_QUEUE_MESSAGE_PRODUCER",
      "Queue message producer must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "queueMessageProducer.id",
  );

  if (
    !isQueueMessageProducerKind(
      value.kind,
    )
  ) {
    throw queueMessageError(
      "INVALID_QUEUE_MESSAGE_PRODUCER_KIND",
      "Queue message producer has an unsupported kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    "queueMessageProducer.customKind",
  );

  if (
    value.label !== undefined
  ) {
    validateRequiredString(
      value.label,
      "queueMessageProducer.label",
    );
  }

  validateStringCollection(
    value.unknowns,
    "queueMessageProducer.unknowns",
  );

  if (
    value.kind === "unknown"
    && value.unknowns.length === 0
  ) {
    throw queueMessageError(
      "UNKNOWN_QUEUE_MESSAGE_PRODUCER_WITHOUT_UNKNOWN",
      "Unknown queue producer requires an explicit unknown.",
    );
  }
}


function freezeProducer(
  value:
    QueueMessageProducer,
): QueueMessageProducer {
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
 * Delivery validation.
 */
function validateDeliveryInput(
  value:
    unknown,
): asserts value is CreateQueueDeliveryInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw queueMessageError(
      "INVALID_QUEUE_DELIVERY_INPUT",
      "Queue delivery input must be an ordinary object.",
    );
  }

  if (
    value.deliveredAt !== undefined
  ) {
    validateTimestamp(
      value.deliveredAt,
      "queueDelivery.deliveredAt",
    );
  }

  if (
    value.maxAttempts !== undefined
  ) {
    validatePositiveInteger(
      value.maxAttempts,
      "queueDelivery.maxAttempts",
    );
  }
}


function validateDeliveryMetadata(
  value:
    unknown,
): asserts value is QueueDeliveryMetadata {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw queueMessageError(
      "INVALID_QUEUE_DELIVERY_METADATA",
      "Queue delivery metadata must be an ordinary object.",
    );
  }

  validateNonNegativeInteger(
    value.attempt,
    "queueDelivery.attempt",
  );

  if (
    value.maxAttempts !== undefined
  ) {
    validatePositiveInteger(
      value.maxAttempts,
      "queueDelivery.maxAttempts",
    );

    if (
      value.attempt > value.maxAttempts
    ) {
      throw queueMessageError(
        "INVALID_QUEUE_DELIVERY_METADATA",
        "Queue delivery attempt cannot exceed maxAttempts.",
      );
    }
  }

  if (
    value.firstDeliveredAt !== undefined
  ) {
    validateTimestamp(
      value.firstDeliveredAt,
      "queueDelivery.firstDeliveredAt",
    );
  }

  if (
    value.lastDeliveredAt !== undefined
  ) {
    validateTimestamp(
      value.lastDeliveredAt,
      "queueDelivery.lastDeliveredAt",
    );
  }

  if (
    value.attempt === 0
    && (
      value.firstDeliveredAt !== undefined
      || value.lastDeliveredAt !== undefined
    )
  ) {
    throw queueMessageError(
      "INVALID_QUEUE_DELIVERY_METADATA",
      "Undelivered message cannot declare delivery timestamps.",
    );
  }

  if (
    value.attempt > 0
    && (
      value.firstDeliveredAt === undefined
      || value.lastDeliveredAt === undefined
    )
  ) {
    throw queueMessageError(
      "INVALID_QUEUE_DELIVERY_METADATA",
      "Delivered message requires firstDeliveredAt and lastDeliveredAt.",
    );
  }
}


/**
 * Error vocabulary.
 */
export type QueueMessageErrorCode =
  | "INVALID_QUEUE_MESSAGE_INPUT"
  | "INVALID_QUEUE_MESSAGE"
  | "INVALID_QUEUE_MESSAGE_TYPE"
  | "INVALID_QUEUE_MESSAGE_KIND"
  | "INVALID_QUEUE_MESSAGE_PAYLOAD"
  | "INVALID_QUEUE_MESSAGE_PRODUCER"
  | "INVALID_QUEUE_MESSAGE_PRODUCER_KIND"
  | "UNKNOWN_QUEUE_MESSAGE_PRODUCER_WITHOUT_UNKNOWN"
  | "INVALID_QUEUE_DELIVERY_INPUT"
  | "INVALID_QUEUE_DELIVERY_METADATA"
  | "INVALID_QUEUE_DELIVERY_TIME"
  | "INVALID_QUEUE_MESSAGE_TIME"
  | "INVALID_QUEUE_MESSAGE_EXPIRATION"
  | "QUEUE_MESSAGE_NOT_AVAILABLE"
  | "QUEUE_MESSAGE_EXPIRED"
  | "QUEUE_MESSAGE_MAX_ATTEMPTS_EXCEEDED"
  | "INVALID_QUEUE_MESSAGE_ATTRIBUTION"
  | "INVALID_QUEUE_MESSAGE_RUNTIME"
  | "INVALID_QUEUE_MESSAGE_TIMESTAMP"
  | "INVALID_QUEUE_MESSAGE_NUMBER"
  | "INVALID_QUEUE_MESSAGE_FIELD"
  | "DUPLICATE_QUEUE_MESSAGE_VALUE";


export interface QueueMessageErrorOptions {
  readonly code:
    QueueMessageErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical queue-message structural/runtime failure.
 */
export class QueueMessageError
  extends Error {

  readonly code:
    QueueMessageErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      QueueMessageErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "QueueMessageError";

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


function queueMessageError(
  code:
    QueueMessageErrorCode,

  message:
    string,

  path?:
    string,
): QueueMessageError {
  return new QueueMessageError({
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
  QueueMessageRuntime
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
    throw queueMessageError(
      "INVALID_QUEUE_MESSAGE_RUNTIME",
      "Queue message runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      QueueMessageRuntime
    >
    | undefined,
): QueueMessageRuntime {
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
        (prefix: string) =>
          `${prefix}_${crypto.randomUUID()}`
      ),
  });
}


function createRuntimeId(
  runtime:
    QueueMessageRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "queueMessage.runtime.createId",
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
    throw queueMessageError(
      "INVALID_QUEUE_MESSAGE_ATTRIBUTION",
      "Queue message attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "queueMessageAttribution.observerContextId",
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
        "queueMessageAttribution",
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
    throw queueMessageError(
      "INVALID_QUEUE_MESSAGE_FIELD",
      `${path} is required for custom vocabulary.`,
      path,
    );
  }

  if (
    value !== "custom"
    && customValue !== undefined
  ) {
    throw queueMessageError(
      "INVALID_QUEUE_MESSAGE_FIELD",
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
    throw queueMessageError(
      "INVALID_QUEUE_MESSAGE_FIELD",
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
    throw queueMessageError(
      "INVALID_QUEUE_MESSAGE_FIELD",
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
    throw queueMessageError(
      "INVALID_QUEUE_MESSAGE_FIELD",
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
    throw queueMessageError(
      "INVALID_QUEUE_MESSAGE_TIMESTAMP",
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
    throw queueMessageError(
      "INVALID_QUEUE_MESSAGE_NUMBER",
      `${path} must be a positive safe integer.`,
      path,
    );
  }
}


function validateNonNegativeInteger(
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
    || value < 0
  ) {
    throw queueMessageError(
      "INVALID_QUEUE_MESSAGE_NUMBER",
      `${path} must be a non-negative safe integer.`,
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
      throw queueMessageError(
        "DUPLICATE_QUEUE_MESSAGE_VALUE",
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
