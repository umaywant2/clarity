/**
 * NIMMS / Queue
 * Canonical queue-consumer boundary.
 *
 * A QueueConsumer processes one canonical delivered QueueMessage through
 * an injected handler and returns an explicit disposition.
 *
 * It preserves:
 *
 *   - canonical message identity;
 *   - explicit consumer identity;
 *   - immutable delivery metadata;
 *   - processing timestamps;
 *   - explicit acknowledgement intent;
 *   - explicit retry intent and timing;
 *   - explicit dead-letter intent;
 *   - portable handler output;
 *   - structured diagnostics;
 *   - evidence, assumptions, unknowns, and conflicts;
 *   - immutable processing receipts.
 *
 * It does NOT:
 *
 *   - dequeue messages;
 *   - acknowledge provider messages directly;
 *   - retry messages directly;
 *   - send messages to a dead-letter queue;
 *   - authorize message processing;
 *   - authenticate producers;
 *   - interpret payloads without an injected handler;
 *   - guarantee exactly-once processing;
 *   - guarantee idempotency;
 *   - confirm external side effects;
 *   - silently convert failures into success;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   message delivered        != message processed
 *   handler completed        != side effect confirmed
 *   processing succeeded     != output true
 *   acknowledge requested    != provider acknowledged
 *   retry requested          != retry scheduled
 *   dead-letter requested    != message dead-lettered
 *   attempt count            != duplicate proven
 *   idempotency key present  != idempotency enforced
 *   producer identified      != producer authenticated
 */

import type {
  QueueMessage,
  QueueMessageId,
  QueueMessageRuntime,
} from "./messages";

import {
  assertQueueMessage,
  isQueueMessageAvailableAt,
  isQueueMessageExpiredAt,
} from "./messages";

import type {
  ToolValue,
} from "../tools/tool";

import {
  isToolValue,
} from "../tools/tool";


/**
 * Structural discriminator.
 */
export const QUEUE_PROCESSING_RECEIPT_TYPE =
  "nimms-queue-processing-receipt" as const;


/**
 * Stable consumer identity.
 */
export type QueueConsumerId =
  string;


/**
 * Consumer processing outcomes.
 */
export const QUEUE_PROCESSING_STATUSES =
  Object.freeze([
    "processed",
    "rejected",
    "failed",
    "expired",
  ] as const);


export type QueueProcessingStatus =
  typeof QUEUE_PROCESSING_STATUSES[number];


/**
 * Provider-facing disposition decisions.
 *
 * These values express intent only. A provider adapter remains
 * responsible for carrying out the corresponding queue operation.
 */
export const QUEUE_DISPOSITIONS =
  Object.freeze([
    "acknowledge",
    "retry",
    "dead-letter",
  ] as const);


export type QueueDisposition =
  typeof QUEUE_DISPOSITIONS[number];


/**
 * Diagnostic severity.
 */
export const QUEUE_CONSUMER_DIAGNOSTIC_SEVERITIES =
  Object.freeze([
    "information",
    "warning",
    "error",
  ] as const);


export type QueueConsumerDiagnosticSeverity =
  typeof QUEUE_CONSUMER_DIAGNOSTIC_SEVERITIES[number];


/**
 * Processing diagnostic.
 */
export interface QueueConsumerDiagnostic {
  readonly code:
    string;

  readonly severity:
    QueueConsumerDiagnosticSeverity;

  readonly message:
    string;

  readonly path?:
    string;
}


/**
 * Handler execution context.
 */
export interface QueueConsumerContext {
  readonly consumerId:
    QueueConsumerId;

  readonly receivedAt:
    string;

  readonly signal?:
    AbortSignal;
}


/**
 * Successful handler result.
 *
 * The handler selects a disposition explicitly. A successful domain
 * operation will normally acknowledge, but the boundary does not assume
 * that all completed handlers should do so.
 */
export type QueueHandlerResult =
  | {
      readonly status:
        "processed";

      readonly disposition:
        "acknowledge";

      readonly output?:
        ToolValue;

      readonly diagnostics?:
        readonly QueueConsumerDiagnostic[];

      readonly evidenceIds?:
        readonly string[];

      readonly assumptionIds?:
        readonly string[];

      readonly unknowns?:
        readonly string[];

      readonly conflicts?:
        readonly string[];
    }
  | {
      readonly status:
        "rejected"
        | "failed";

      readonly disposition:
        "retry";

      /**
       * Delay requested before another delivery attempt.
       *
       * This module does not schedule the retry.
       */
      readonly retryAfterSeconds?:
        number;

      readonly diagnostics:
        readonly QueueConsumerDiagnostic[];

      readonly evidenceIds?:
        readonly string[];

      readonly assumptionIds?:
        readonly string[];

      readonly unknowns?:
        readonly string[];

      readonly conflicts?:
        readonly string[];
    }
  | {
      readonly status:
        "rejected"
        | "failed";

      readonly disposition:
        "dead-letter"
        | "acknowledge";

      readonly diagnostics:
        readonly QueueConsumerDiagnostic[];

      readonly evidenceIds?:
        readonly string[];

      readonly assumptionIds?:
        readonly string[];

      readonly unknowns?:
        readonly string[];

      readonly conflicts?:
        readonly string[];
    };


/**
 * Domain-specific processing boundary.
 */
export interface QueueMessageHandler {
  handle(
    message:
      QueueMessage,

    context:
      QueueConsumerContext,
  ):
    | QueueHandlerResult
    | Promise<
        QueueHandlerResult
      >;
}


/**
 * Canonical immutable processing receipt.
 */
export interface QueueProcessingReceipt {
  readonly type:
    typeof QUEUE_PROCESSING_RECEIPT_TYPE;

  readonly consumerId:
    QueueConsumerId;

  readonly messageId:
    QueueMessageId;

  readonly deliveryAttempt:
    number;

  readonly status:
    QueueProcessingStatus;

  readonly disposition:
    QueueDisposition;

  readonly retryAfterSeconds?:
    number;

  readonly output?:
    ToolValue;

  readonly diagnostics:
    readonly QueueConsumerDiagnostic[];

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly receivedAt:
    string;

  readonly completedAt:
    string;
}


/**
 * Consumer construction.
 */
export interface CreateQueueConsumerOptions {
  readonly id?:
    QueueConsumerId;

  readonly handler:
    QueueMessageHandler;

  /**
   * Disposition used when the injected handler throws.
   */
  readonly failureDisposition?:
    "retry"
    | "dead-letter";

  /**
   * Optional retry delay used when a thrown handler failure is mapped to
   * retry.
   */
  readonly failureRetryAfterSeconds?:
    number;

  readonly runtime?:
    Partial<
      QueueMessageRuntime
    >;
}


/**
 * Processing options.
 */
export interface ConsumeQueueMessageOptions {
  readonly signal?:
    AbortSignal;
}


/**
 * Public consumer boundary.
 */
export interface QueueConsumer {
  readonly id:
    QueueConsumerId;

  process(
    message:
      QueueMessage,

    options?:
      ConsumeQueueMessageOptions,
  ): Promise<
    QueueProcessingReceipt
  >;
}


/**
 * Create the canonical queue consumer.
 */
export function createQueueConsumer(
  options:
    CreateQueueConsumerOptions,
): QueueConsumer {
  validateOptions(
    options,
  );

  const runtime =
    createRuntime(
      options.runtime,
    );

  const id =
    options.id
    ?? createRuntimeId(
      runtime,
      "queue_consumer",
    );

  const handler =
    options.handler;

  const failureDisposition =
    options.failureDisposition
    ?? "retry";

  const consumer:
    QueueConsumer = {
    id,

    async process(
      message:
        QueueMessage,

      processOptions:
        ConsumeQueueMessageOptions = {},
    ): Promise<
      QueueProcessingReceipt
    > {
      assertQueueMessage(
        message,
      );

      validateProcessOptions(
        processOptions,
      );

      const receivedAt =
        runtime.now();

      validateTimestamp(
        receivedAt,
        "queueProcessing.receivedAt",
      );

      if (
        message.delivery.attempt < 1
      ) {
        return finalizeReceipt({
          consumerId:
            id,

          message,

          status:
            "rejected",

          disposition:
            "dead-letter",

          diagnostics: [
            {
              code:
                "queue-message-not-delivered",

              severity:
                "error",

              message:
                "The consumer received a message without a materialized delivery attempt.",
            },
          ],

          unknowns: [
            "The provider delivery boundary was not established.",
          ],

          receivedAt,

          runtime,
        });
      }

      if (
        isQueueMessageExpiredAt(
          message,
          receivedAt,
        )
      ) {
        return finalizeReceipt({
          consumerId:
            id,

          message,

          status:
            "expired",

          disposition:
            "acknowledge",

          diagnostics: [
            {
              code:
                "queue-message-expired",

              severity:
                "information",

              message:
                "The queue message expired before processing began.",
            },
          ],

          receivedAt,

          runtime,
        });
      }

      if (
        !isQueueMessageAvailableAt(
          message,
          receivedAt,
        )
      ) {
        return finalizeReceipt({
          consumerId:
            id,

          message,

          status:
            "rejected",

          disposition:
            "retry",

          diagnostics: [
            {
              code:
                "queue-message-not-available",

              severity:
                "warning",

              message:
                "The queue message is not yet available for processing.",
            },
          ],

          unknowns: [
            "The queue provider delivered the message before its canonical availableAt time.",
          ],

          receivedAt,

          runtime,
        });
      }

      if (
        processOptions.signal?.aborted
      ) {
        return finalizeReceipt({
          consumerId:
            id,

          message,

          status:
            "failed",

          disposition:
            "retry",

          diagnostics: [
            {
              code:
                "queue-processing-cancelled",

              severity:
                "information",

              message:
                "Queue processing was cancelled before the handler ran.",
            },
          ],

          receivedAt,

          runtime,
        });
      }

      let handlerResult:
        QueueHandlerResult;

      try {
        handlerResult =
          await handler.handle(
            message,

            Object.freeze({
              consumerId:
                id,

              receivedAt,

              ...(processOptions.signal
                !== undefined
                ? {
                    signal:
                      processOptions.signal,
                  }
                : {}),
            }),
          );
      } catch (
        error:
          unknown
      ) {
        if (
          processOptions.signal?.aborted
          || isAbortError(
            error,
          )
        ) {
          return finalizeReceipt({
            consumerId:
              id,

            message,

            status:
              "failed",

            disposition:
              "retry",

            diagnostics: [
              {
                code:
                  "queue-processing-cancelled",

                severity:
                  "information",

                message:
                  "Queue processing was cancelled while the handler was running.",
              },
            ],

            receivedAt,

            runtime,
          });
        }

        return finalizeReceipt({
          consumerId:
            id,

          message,

          status:
            "failed",

          disposition:
            failureDisposition,

          ...(failureDisposition === "retry"
          && options.failureRetryAfterSeconds
            !== undefined
            ? {
                retryAfterSeconds:
                  options.failureRetryAfterSeconds,
              }
            : {}),

          diagnostics: [
            diagnosticFromError(
              error,
            ),
          ],

          unknowns: [
            "The handler failed before returning a canonical processing result.",
          ],

          receivedAt,

          runtime,
        });
      }

      validateHandlerResult(
        handlerResult,
      );

      return finalizeReceipt({
        consumerId:
          id,

        message,

        status:
          handlerResult.status,

        disposition:
          handlerResult.disposition,

        ...(
          handlerResult.disposition === "retry"
          && handlerResult.retryAfterSeconds
            !== undefined
            ? {
                retryAfterSeconds:
                  handlerResult.retryAfterSeconds,
              }
            : {}
        ),

        ...(
          handlerResult.status === "processed"
          && handlerResult.output
            !== undefined
            ? {
                output:
                  handlerResult.output,
              }
            : {}
        ),

        diagnostics:
          handlerResult.diagnostics
          ?? Object.freeze([]),

        evidenceIds:
          handlerResult.evidenceIds
          ?? Object.freeze([]),

        assumptionIds:
          handlerResult.assumptionIds
          ?? Object.freeze([]),

        unknowns:
          handlerResult.unknowns
          ?? Object.freeze([]),

        conflicts:
          handlerResult.conflicts
          ?? Object.freeze([]),

        receivedAt,

        runtime,
      });
    },
  };

  assertQueueConsumer(
    consumer,
  );

  return Object.freeze(
    consumer,
  );
}


/**
 * Process one delivered message without retaining a long-lived consumer.
 */
export async function consumeQueueMessage(
  message:
    QueueMessage,

  consumerOptions:
    CreateQueueConsumerOptions,

  processOptions:
    ConsumeQueueMessageOptions = {},
): Promise<
  QueueProcessingReceipt
> {
  return createQueueConsumer(
    consumerOptions,
  ).process(
    message,
    processOptions,
  );
}


/**
 * Return whether processing completed successfully.
 *
 * This does not establish that the provider acknowledged the message or
 * that any external side effect occurred.
 */
export function wasQueueMessageProcessed(
  receipt:
    QueueProcessingReceipt,
): boolean {
  assertQueueProcessingReceipt(
    receipt,
  );

  return receipt.status
    === "processed";
}


/**
 * Return whether provider acknowledgement is requested.
 */
export function shouldAcknowledgeQueueMessage(
  receipt:
    QueueProcessingReceipt,
): boolean {
  assertQueueProcessingReceipt(
    receipt,
  );

  return receipt.disposition
    === "acknowledge";
}


/**
 * Return whether another delivery attempt is requested.
 */
export function shouldRetryQueueMessage(
  receipt:
    QueueProcessingReceipt,
): boolean {
  assertQueueProcessingReceipt(
    receipt,
  );

  return receipt.disposition
    === "retry";
}


/**
 * Return whether dead-letter handling is requested.
 */
export function shouldDeadLetterQueueMessage(
  receipt:
    QueueProcessingReceipt,
): boolean {
  assertQueueProcessingReceipt(
    receipt,
  );

  return receipt.disposition
    === "dead-letter";
}


/**
 * Validate one consumer.
 */
export function assertQueueConsumer(
  value:
    unknown,
): asserts value is QueueConsumer {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw consumerError(
      "INVALID_QUEUE_CONSUMER",
      "Queue consumer must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "queueConsumer.id",
  );

  if (
    typeof value.process !== "function"
  ) {
    throw consumerError(
      "INVALID_QUEUE_CONSUMER",
      "Queue consumer process operation must be a function.",
    );
  }
}


/**
 * Non-throwing consumer guard.
 */
export function isQueueConsumer(
  value:
    unknown,
): value is QueueConsumer {
  try {
    assertQueueConsumer(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate one processing receipt.
 */
export function assertQueueProcessingReceipt(
  value:
    unknown,
): asserts value is QueueProcessingReceipt {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw consumerError(
      "INVALID_QUEUE_PROCESSING_RECEIPT",
      "Queue processing receipt must be an ordinary object.",
    );
  }

  if (
    value.type
    !== QUEUE_PROCESSING_RECEIPT_TYPE
  ) {
    throw consumerError(
      "INVALID_QUEUE_PROCESSING_RECEIPT_TYPE",
      "Queue processing receipt has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.consumerId,
    "queueProcessing.consumerId",
  );

  validateRequiredString(
    value.messageId,
    "queueProcessing.messageId",
  );

  validatePositiveInteger(
    value.deliveryAttempt,
    "queueProcessing.deliveryAttempt",
  );

  if (
    !isQueueProcessingStatus(
      value.status,
    )
  ) {
    throw consumerError(
      "INVALID_QUEUE_PROCESSING_STATUS",
      "Queue processing receipt has an unsupported status.",
    );
  }

  if (
    !isQueueDisposition(
      value.disposition,
    )
  ) {
    throw consumerError(
      "INVALID_QUEUE_DISPOSITION",
      "Queue processing receipt has an unsupported disposition.",
    );
  }

  if (
    value.retryAfterSeconds
    !== undefined
  ) {
    validateNonNegativeInteger(
      value.retryAfterSeconds,
      "queueProcessing.retryAfterSeconds",
    );

    if (
      value.disposition !== "retry"
    ) {
      throw consumerError(
        "QUEUE_RETRY_DELAY_WITHOUT_RETRY",
        "retryAfterSeconds is permitted only for retry disposition.",
      );
    }
  }

  if (
    value.output !== undefined
  ) {
    if (
      value.status !== "processed"
      || !isToolValue(
        value.output,
      )
    ) {
      throw consumerError(
        "INVALID_QUEUE_PROCESSING_OUTPUT",
        "Only processed receipts may contain portable output.",
      );
    }
  }

  validateDiagnostics(
    value.diagnostics,
  );

  validateStringCollection(
    value.evidenceIds,
    "queueProcessing.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "queueProcessing.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "queueProcessing.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "queueProcessing.conflicts",
  );

  validateTimestamp(
    value.receivedAt,
    "queueProcessing.receivedAt",
  );

  validateTimestamp(
    value.completedAt,
    "queueProcessing.completedAt",
  );

  if (
    Date.parse(
      value.completedAt,
    ) < Date.parse(
      value.receivedAt,
    )
  ) {
    throw consumerError(
      "INVALID_QUEUE_PROCESSING_TIME",
      "Queue processing completedAt cannot precede receivedAt.",
    );
  }

  if (
    value.status !== "processed"
    && value.diagnostics.length === 0
  ) {
    throw consumerError(
      "UNSUCCESSFUL_QUEUE_PROCESSING_WITHOUT_DIAGNOSTIC",
      "Unsuccessful queue processing requires diagnostics.",
    );
  }

  if (
    value.status === "processed"
    && value.disposition !== "acknowledge"
  ) {
    throw consumerError(
      "PROCESSED_QUEUE_MESSAGE_WITHOUT_ACKNOWLEDGEMENT",
      "Processed queue message must request acknowledgement.",
    );
  }

  if (
    value.status === "expired"
    && value.disposition !== "acknowledge"
  ) {
    throw consumerError(
      "EXPIRED_QUEUE_MESSAGE_WITH_INVALID_DISPOSITION",
      "Expired queue message must request acknowledgement.",
    );
  }
}


/**
 * Non-throwing receipt guard.
 */
export function isQueueProcessingReceipt(
  value:
    unknown,
): value is QueueProcessingReceipt {
  try {
    assertQueueProcessingReceipt(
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
export function isQueueProcessingStatus(
  value:
    unknown,
): value is QueueProcessingStatus {
  return includesString(
    QUEUE_PROCESSING_STATUSES,
    value,
  );
}


export function isQueueDisposition(
  value:
    unknown,
): value is QueueDisposition {
  return includesString(
    QUEUE_DISPOSITIONS,
    value,
  );
}


export function isQueueConsumerDiagnosticSeverity(
  value:
    unknown,
): value is QueueConsumerDiagnosticSeverity {
  return includesString(
    QUEUE_CONSUMER_DIAGNOSTIC_SEVERITIES,
    value,
  );
}


/**
 * Materialize an immutable processing receipt.
 */
function finalizeReceipt(
  input:
    {
      readonly consumerId:
        QueueConsumerId;

      readonly message:
        QueueMessage;

      readonly status:
        QueueProcessingStatus;

      readonly disposition:
        QueueDisposition;

      readonly retryAfterSeconds?:
        number;

      readonly output?:
        ToolValue;

      readonly diagnostics?:
        readonly QueueConsumerDiagnostic[];

      readonly evidenceIds?:
        readonly string[];

      readonly assumptionIds?:
        readonly string[];

      readonly unknowns?:
        readonly string[];

      readonly conflicts?:
        readonly string[];

      readonly receivedAt:
        string;

      readonly runtime:
        QueueMessageRuntime;
    },
): QueueProcessingReceipt {
  const completedAt =
    input.runtime.now();

  validateTimestamp(
    completedAt,
    "queueProcessing.completedAt",
  );

  const receipt:
    QueueProcessingReceipt = {
    type:
      QUEUE_PROCESSING_RECEIPT_TYPE,

    consumerId:
      input.consumerId,

    messageId:
      input.message.id,

    deliveryAttempt:
      input.message.delivery.attempt,

    status:
      input.status,

    disposition:
      input.disposition,

    ...(input.retryAfterSeconds
      !== undefined
      ? {
          retryAfterSeconds:
            input.retryAfterSeconds,
        }
      : {}),

    ...(input.output !== undefined
      ? {
          output:
            clonePortableValue(
              input.output,
            ),
        }
      : {}),

    diagnostics:
      deepFreeze([
        ...(input.diagnostics
          ?? []),
      ]),

    evidenceIds:
      uniqueStrings([
        ...input.message.evidenceIds,
        ...(input.evidenceIds
          ?? []),
      ]),

    assumptionIds:
      uniqueStrings([
        ...input.message.assumptionIds,
        ...(input.assumptionIds
          ?? []),
      ]),

    unknowns:
      uniqueStrings([
        ...input.message.unknowns,
        ...(input.unknowns
          ?? []),
      ]),

    conflicts:
      uniqueStrings([
        ...input.message.conflicts,
        ...(input.conflicts
          ?? []),
      ]),

    receivedAt:
      input.receivedAt,

    completedAt,
  };

  assertQueueProcessingReceipt(
    receipt,
  );

  return deepFreeze(
    receipt,
  );
}


/**
 * Construction validation.
 */
function validateOptions(
  value:
    unknown,
): asserts value is CreateQueueConsumerOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw consumerError(
      "INVALID_QUEUE_CONSUMER_OPTIONS",
      "Queue consumer options must be an ordinary object.",
    );
  }

  if (
    value.id !== undefined
  ) {
    validateRequiredString(
      value.id,
      "queueConsumer.id",
    );
  }

  validateHandler(
    value.handler,
  );

  if (
    value.failureDisposition
    !== undefined
    && value.failureDisposition
      !== "retry"
    && value.failureDisposition
      !== "dead-letter"
  ) {
    throw consumerError(
      "INVALID_QUEUE_FAILURE_DISPOSITION",
      "Failure disposition must be retry or dead-letter.",
    );
  }

  if (
    value.failureRetryAfterSeconds
    !== undefined
  ) {
    validateNonNegativeInteger(
      value.failureRetryAfterSeconds,
      "queueConsumer.failureRetryAfterSeconds",
    );

    if (
      value.failureDisposition
      === "dead-letter"
    ) {
      throw consumerError(
        "QUEUE_RETRY_DELAY_WITHOUT_RETRY",
        "failureRetryAfterSeconds cannot accompany dead-letter failure disposition.",
      );
    }
  }

  if (
    value.runtime !== undefined
  ) {
    validateRuntimeInput(
      value.runtime,
    );
  }
}


/**
 * Processing-option validation.
 */
function validateProcessOptions(
  value:
    unknown,
): asserts value is ConsumeQueueMessageOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw consumerError(
      "INVALID_QUEUE_PROCESSING_OPTIONS",
      "Queue processing options must be an ordinary object.",
    );
  }
}


/**
 * Handler validation.
 */
function validateHandler(
  value:
    unknown,
): asserts value is QueueMessageHandler {
  if (
    !isOrdinaryRecord(
      value,
    )
    || typeof value.handle
      !== "function"
  ) {
    throw consumerError(
      "INVALID_QUEUE_MESSAGE_HANDLER",
      "Queue message handler must expose handle.",
    );
  }
}


/**
 * Handler-result validation.
 */
function validateHandlerResult(
  value:
    unknown,
): asserts value is QueueHandlerResult {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.status !== "processed"
      && value.status !== "rejected"
      && value.status !== "failed"
    )
  ) {
    throw consumerError(
      "INVALID_QUEUE_HANDLER_RESULT",
      "Queue handler returned an invalid result.",
    );
  }

  if (
    !isQueueDisposition(
      value.disposition,
    )
  ) {
    throw consumerError(
      "INVALID_QUEUE_DISPOSITION",
      "Queue handler returned an unsupported disposition.",
    );
  }

  if (
    value.status === "processed"
    && value.disposition !== "acknowledge"
  ) {
    throw consumerError(
      "PROCESSED_QUEUE_MESSAGE_WITHOUT_ACKNOWLEDGEMENT",
      "Processed handler result must request acknowledgement.",
    );
  }

  if (
    value.output !== undefined
    && (
      value.status !== "processed"
      || !isToolValue(
        value.output,
      )
    )
  ) {
    throw consumerError(
      "INVALID_QUEUE_PROCESSING_OUTPUT",
      "Only processed handler results may contain portable output.",
    );
  }

  if (
    value.retryAfterSeconds
    !== undefined
  ) {
    validateNonNegativeInteger(
      value.retryAfterSeconds,
      "queueHandler.retryAfterSeconds",
    );

    if (
      value.disposition !== "retry"
    ) {
      throw consumerError(
        "QUEUE_RETRY_DELAY_WITHOUT_RETRY",
        "retryAfterSeconds requires retry disposition.",
      );
    }
  }

  validateDiagnostics(
    value.diagnostics
    ?? [],
  );

  if (
    value.status !== "processed"
    && (
      value.diagnostics
      ?? []
    ).length === 0
  ) {
    throw consumerError(
      "UNSUCCESSFUL_QUEUE_PROCESSING_WITHOUT_DIAGNOSTIC",
      "Rejected or failed handler result requires diagnostics.",
    );
  }

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "queueHandler.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds
    ?? [],
    "queueHandler.assumptionIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "queueHandler.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "queueHandler.conflicts",
  );
}


/**
 * Diagnostic validation.
 */
function validateDiagnostics(
  value:
    unknown,
): asserts value is readonly QueueConsumerDiagnostic[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw consumerError(
      "INVALID_QUEUE_CONSUMER_DIAGNOSTICS",
      "Queue consumer diagnostics must be an array.",
    );
  }

  for (
    const diagnostic
    of value
  ) {
    if (
      !isOrdinaryRecord(
        diagnostic,
      )
    ) {
      throw consumerError(
        "INVALID_QUEUE_CONSUMER_DIAGNOSTIC",
        "Queue consumer diagnostic must be an ordinary object.",
      );
    }

    validateRequiredString(
      diagnostic.code,
      "queueConsumerDiagnostic.code",
    );

    if (
      !isQueueConsumerDiagnosticSeverity(
        diagnostic.severity,
      )
    ) {
      throw consumerError(
        "INVALID_QUEUE_CONSUMER_DIAGNOSTIC",
        "Queue consumer diagnostic has unsupported severity.",
      );
    }

    validateRequiredString(
      diagnostic.message,
      "queueConsumerDiagnostic.message",
    );

    if (
      diagnostic.path !== undefined
    ) {
      validateRequiredString(
        diagnostic.path,
        "queueConsumerDiagnostic.path",
      );
    }
  }
}


/**
 * Error vocabulary.
 */
export type QueueConsumerErrorCode =
  | "INVALID_QUEUE_CONSUMER_OPTIONS"
  | "INVALID_QUEUE_CONSUMER"
  | "INVALID_QUEUE_PROCESSING_OPTIONS"
  | "INVALID_QUEUE_MESSAGE_HANDLER"
  | "INVALID_QUEUE_HANDLER_RESULT"
  | "INVALID_QUEUE_PROCESSING_RECEIPT"
  | "INVALID_QUEUE_PROCESSING_RECEIPT_TYPE"
  | "INVALID_QUEUE_PROCESSING_STATUS"
  | "INVALID_QUEUE_DISPOSITION"
  | "INVALID_QUEUE_FAILURE_DISPOSITION"
  | "INVALID_QUEUE_PROCESSING_OUTPUT"
  | "INVALID_QUEUE_PROCESSING_TIME"
  | "QUEUE_RETRY_DELAY_WITHOUT_RETRY"
  | "PROCESSED_QUEUE_MESSAGE_WITHOUT_ACKNOWLEDGEMENT"
  | "EXPIRED_QUEUE_MESSAGE_WITH_INVALID_DISPOSITION"
  | "UNSUCCESSFUL_QUEUE_PROCESSING_WITHOUT_DIAGNOSTIC"
  | "INVALID_QUEUE_CONSUMER_DIAGNOSTICS"
  | "INVALID_QUEUE_CONSUMER_DIAGNOSTIC"
  | "INVALID_QUEUE_CONSUMER_RUNTIME"
  | "INVALID_QUEUE_CONSUMER_TIMESTAMP"
  | "INVALID_QUEUE_CONSUMER_NUMBER"
  | "INVALID_QUEUE_CONSUMER_FIELD"
  | "DUPLICATE_QUEUE_CONSUMER_VALUE";


export interface QueueConsumerErrorOptions {
  readonly code:
    QueueConsumerErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical consumer structural/runtime failure.
 */
export class QueueConsumerError
  extends Error {

  readonly code:
    QueueConsumerErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      QueueConsumerErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "QueueConsumerError";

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


function consumerError(
  code:
    QueueConsumerErrorCode,

  message:
    string,

  path?:
    string,
): QueueConsumerError {
  return new QueueConsumerError({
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
    throw consumerError(
      "INVALID_QUEUE_CONSUMER_RUNTIME",
      "Queue consumer runtime is invalid.",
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
    "queueConsumer.runtime.createId",
  );

  return id;
}


/**
 * Shared helpers.
 */
function diagnosticFromError(
  error:
    unknown,
): QueueConsumerDiagnostic {
  return Object.freeze({
    code:
      "queue-handler-failed",

    severity:
      "error",

    message:
      error instanceof Error
      && error.message.trim().length > 0
        ? error.message
        : typeof error === "string"
          && error.trim().length > 0
          ? error
          : "Queue message handler failed.",
  });
}


function isAbortError(
  value:
    unknown,
): boolean {
  return (
    value instanceof Error
    && (
      value.name === "AbortError"
      || value.message
        .toLowerCase()
        .includes(
          "abort",
        )
    )
  );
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
    throw consumerError(
      "INVALID_QUEUE_CONSUMER_FIELD",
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
    throw consumerError(
      "INVALID_QUEUE_CONSUMER_FIELD",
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
    throw consumerError(
      "INVALID_QUEUE_CONSUMER_TIMESTAMP",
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
    throw consumerError(
      "INVALID_QUEUE_CONSUMER_NUMBER",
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
    throw consumerError(
      "INVALID_QUEUE_CONSUMER_NUMBER",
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
      throw consumerError(
        "DUPLICATE_QUEUE_CONSUMER_VALUE",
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
