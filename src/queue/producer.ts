/**
 * NIMMS / Queue
 * Canonical queue-producer boundary.
 *
 * A QueueProducer submits canonical QueueMessage envelopes to an
 * explicitly injected queue adapter.
 *
 * It preserves:
 *
 *   - canonical message identity;
 *   - explicit queue destination;
 *   - explicit producer identity;
 *   - adapter isolation;
 *   - submission timestamps;
 *   - provider message references when available;
 *   - structured submission diagnostics;
 *   - evidence, assumptions, unknowns, and conflicts;
 *   - immutable submission receipts.
 *
 * It does NOT:
 *
 *   - interpret message payloads;
 *   - authorize message production;
 *   - authenticate producers;
 *   - deliver messages to consumers;
 *   - acknowledge messages;
 *   - create consumer delivery attempts;
 *   - guarantee exactly-once delivery;
 *   - guarantee ordering;
 *   - guarantee persistence;
 *   - guarantee downstream processing;
 *   - retry submissions automatically;
 *   - treat successful submission as successful processing;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   message created          != message submitted
 *   message submitted        != message delivered
 *   message delivered        != message processed
 *   submission accepted      != persistence proven
 *   provider reference       != processing receipt
 *   queue destination known  != queue available
 *   adapter available        != provider available
 *   successful submission    != side effect completed
 *   failed submission        != message invalid
 */

import type {
  QueueMessage,
  QueueMessageId,
  QueueMessageRuntime,
} from "./messages";

import {
  assertQueueMessage,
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
export const QUEUE_SUBMISSION_RECEIPT_TYPE =
  "nimms-queue-submission-receipt" as const;


/**
 * Stable identifiers.
 */
export type QueueProducerId =
  string;


export type QueueAdapterId =
  string;


/**
 * Submission outcomes.
 */
export const QUEUE_SUBMISSION_STATUSES =
  Object.freeze([
    "accepted",
    "rejected",
    "failed",
  ] as const);


export type QueueSubmissionStatus =
  typeof QUEUE_SUBMISSION_STATUSES[number];


/**
 * Diagnostic severity.
 */
export const QUEUE_PRODUCER_DIAGNOSTIC_SEVERITIES =
  Object.freeze([
    "information",
    "warning",
    "error",
  ] as const);


export type QueueProducerDiagnosticSeverity =
  typeof QUEUE_PRODUCER_DIAGNOSTIC_SEVERITIES[number];


/**
 * Submission diagnostic.
 */
export interface QueueProducerDiagnostic {
  readonly code:
    string;

  readonly severity:
    QueueProducerDiagnosticSeverity;

  readonly message:
    string;

  readonly path?:
    string;
}


/**
 * Canonical queue destination.
 *
 * The logical name belongs to the NIMMS configuration boundary. The
 * optional provider reference may identify a concrete queue or binding,
 * but does not become canonical queue semantics.
 */
export interface QueueDestination {
  readonly name:
    string;

  readonly provider?:
    string;

  readonly providerReference?:
    string;

  readonly attributes:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;
}


/**
 * Provider adapter submission request.
 */
export interface QueueAdapterSubmission {
  readonly message:
    QueueMessage;

  readonly destination:
    QueueDestination;
}


/**
 * Adapter result before canonical normalization.
 */
export type QueueAdapterSubmissionResult =
  | {
      readonly status:
        "accepted";

      readonly providerMessageId?:
        string;

      readonly providerMetadata?:
        Readonly<
          Record<
            string,
            ToolValue
          >
        >;

      readonly diagnostics?:
        readonly QueueProducerDiagnostic[];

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

      readonly diagnostics:
        readonly QueueProducerDiagnostic[];

      readonly providerMetadata?:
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
    };


/**
 * Provider-neutral producer adapter.
 *
 * Concrete Cloudflare Queue, test, local-memory, or other adapters
 * implement this narrow boundary.
 */
export interface QueueProducerAdapter {
  readonly id:
    QueueAdapterId;

  submit(
    submission:
      QueueAdapterSubmission,
  ):
    | QueueAdapterSubmissionResult
    | Promise<
        QueueAdapterSubmissionResult
      >;
}


/**
 * Canonical immutable submission receipt.
 */
export interface QueueSubmissionReceipt {
  readonly type:
    typeof QUEUE_SUBMISSION_RECEIPT_TYPE;

  readonly producerId:
    QueueProducerId;

  readonly adapterId:
    QueueAdapterId;

  readonly messageId:
    QueueMessageId;

  readonly destination:
    QueueDestination;

  readonly status:
    QueueSubmissionStatus;

  /**
   * Provider-assigned identifier, if the adapter returned one.
   *
   * This does not replace the canonical QueueMessage ID.
   */
  readonly providerMessageId?:
    string;

  readonly providerMetadata?:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

  readonly diagnostics:
    readonly QueueProducerDiagnostic[];

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly submittedAt:
    string;

  readonly completedAt:
    string;
}


/**
 * Producer construction.
 */
export interface CreateQueueProducerOptions {
  readonly id?:
    QueueProducerId;

  readonly adapter:
    QueueProducerAdapter;

  readonly destination:
    QueueDestination;

  readonly runtime?:
    Partial<
      QueueMessageRuntime
    >;
}


/**
 * Public producer boundary.
 */
export interface QueueProducer {
  readonly id:
    QueueProducerId;

  readonly adapterId:
    QueueAdapterId;

  readonly destination:
    QueueDestination;

  submit(
    message:
      QueueMessage,
  ): Promise<
    QueueSubmissionReceipt
  >;
}


/**
 * Create the canonical queue producer.
 */
export function createQueueProducer(
  options:
    CreateQueueProducerOptions,
): QueueProducer {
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
      "queue_producer",
    );

  const adapter =
    options.adapter;

  const destination =
    freezeDestination(
      options.destination,
    );

  const producer:
    QueueProducer = {
    id,

    adapterId:
      adapter.id,

    destination,

    async submit(
      message:
        QueueMessage,
    ): Promise<
      QueueSubmissionReceipt
    > {
      assertQueueMessage(
        message,
      );

      const submittedAt =
        runtime.now();

      validateTimestamp(
        submittedAt,
        "queueSubmission.submittedAt",
      );

      /*
       * Expiration is enforced before submission when it is already
       * determinable at the producer boundary.
       *
       * This check does not guarantee that the message remains unexpired
       * when later delivered.
       */
      if (
        message.expiresAt !== undefined
        && Date.parse(
          submittedAt,
        ) >= Date.parse(
          message.expiresAt,
        )
      ) {
        return finalizeReceipt({
          producerId:
            id,

          adapterId:
            adapter.id,

          message,

          destination,

          status:
            "rejected",

          diagnostics: [
            {
              code:
                "queue-message-expired-before-submission",

              severity:
                "warning",

              message:
                "The queue message expired before submission.",
            },
          ],

          evidenceIds:
            Object.freeze([]),

          assumptionIds:
            Object.freeze([]),

          unknowns:
            Object.freeze([]),

          conflicts:
            Object.freeze([]),

          submittedAt,

          runtime,
        });
      }

      let adapterResult:
        QueueAdapterSubmissionResult;

      try {
        adapterResult =
          await adapter.submit(
            Object.freeze({
              message,

              destination,
            }),
          );
      } catch (
        error:
          unknown
      ) {
        return finalizeReceipt({
          producerId:
            id,

          adapterId:
            adapter.id,

          message,

          destination,

          status:
            "failed",

          diagnostics: [
            diagnosticFromError(
              error,
            ),
          ],

          evidenceIds:
            Object.freeze([]),

          assumptionIds:
            Object.freeze([]),

          unknowns: [
            "Queue adapter failed before returning a canonical submission result.",
          ],

          conflicts:
            Object.freeze([]),

          submittedAt,

          runtime,
        });
      }

      validateAdapterResult(
        adapterResult,
      );

      return finalizeReceipt({
        producerId:
          id,

        adapterId:
          adapter.id,

        message,

        destination,

        status:
          adapterResult.status,

        ...(adapterResult.status
          === "accepted"
          && adapterResult.providerMessageId
            !== undefined
          ? {
              providerMessageId:
                adapterResult.providerMessageId,
            }
          : {}),

        ...(adapterResult.providerMetadata
          !== undefined
          ? {
              providerMetadata:
                adapterResult.providerMetadata,
            }
          : {}),

        diagnostics:
          adapterResult.diagnostics
          ?? Object.freeze([]),

        evidenceIds:
          adapterResult.evidenceIds
          ?? Object.freeze([]),

        assumptionIds:
          adapterResult.assumptionIds
          ?? Object.freeze([]),

        unknowns:
          adapterResult.unknowns
          ?? Object.freeze([]),

        conflicts:
          adapterResult.conflicts
          ?? Object.freeze([]),

        submittedAt,

        runtime,
      });
    },
  };

  assertQueueProducer(
    producer,
  );

  return Object.freeze(
    producer,
  );
}


/**
 * Submit a canonical queue message through one adapter without creating a
 * long-lived QueueProducer object.
 */
export async function submitQueueMessage(
  message:
    QueueMessage,

  options:
    CreateQueueProducerOptions,
): Promise<
  QueueSubmissionReceipt
> {
  return createQueueProducer(
    options,
  ).submit(
    message,
  );
}


/**
 * Return whether a receipt records provider acceptance.
 *
 * Acceptance does not establish delivery or processing.
 */
export function wasQueueSubmissionAccepted(
  receipt:
    QueueSubmissionReceipt,
): boolean {
  assertQueueSubmissionReceipt(
    receipt,
  );

  return receipt.status
    === "accepted";
}


/**
 * Validate one producer.
 */
export function assertQueueProducer(
  value:
    unknown,
): asserts value is QueueProducer {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw producerError(
      "INVALID_QUEUE_PRODUCER",
      "Queue producer must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "queueProducer.id",
  );

  validateRequiredString(
    value.adapterId,
    "queueProducer.adapterId",
  );

  validateDestination(
    value.destination,
  );

  if (
    typeof value.submit
    !== "function"
  ) {
    throw producerError(
      "INVALID_QUEUE_PRODUCER",
      "Queue producer submit operation must be a function.",
    );
  }
}


/**
 * Non-throwing producer guard.
 */
export function isQueueProducer(
  value:
    unknown,
): value is QueueProducer {
  try {
    assertQueueProducer(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate one canonical submission receipt.
 */
export function assertQueueSubmissionReceipt(
  value:
    unknown,
): asserts value is QueueSubmissionReceipt {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw producerError(
      "INVALID_QUEUE_SUBMISSION_RECEIPT",
      "Queue submission receipt must be an ordinary object.",
    );
  }

  if (
    value.type
    !== QUEUE_SUBMISSION_RECEIPT_TYPE
  ) {
    throw producerError(
      "INVALID_QUEUE_SUBMISSION_RECEIPT_TYPE",
      "Queue submission receipt has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.producerId,
    "queueReceipt.producerId",
  );

  validateRequiredString(
    value.adapterId,
    "queueReceipt.adapterId",
  );

  validateRequiredString(
    value.messageId,
    "queueReceipt.messageId",
  );

  validateDestination(
    value.destination,
  );

  if (
    !isQueueSubmissionStatus(
      value.status,
    )
  ) {
    throw producerError(
      "INVALID_QUEUE_SUBMISSION_STATUS",
      "Queue submission receipt has an unsupported status.",
    );
  }

  if (
    value.providerMessageId
    !== undefined
  ) {
    validateRequiredString(
      value.providerMessageId,
      "queueReceipt.providerMessageId",
    );

    if (
      value.status !== "accepted"
    ) {
      throw producerError(
        "QUEUE_PROVIDER_ID_WITHOUT_ACCEPTANCE",
        "Only accepted submissions may declare a provider message ID.",
      );
    }
  }

  if (
    value.providerMetadata
    !== undefined
  ) {
    validatePortableObject(
      value.providerMetadata,
      "queueReceipt.providerMetadata",
    );
  }

  validateDiagnostics(
    value.diagnostics,
  );

  validateStringCollection(
    value.evidenceIds,
    "queueReceipt.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "queueReceipt.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "queueReceipt.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "queueReceipt.conflicts",
  );

  validateTimestamp(
    value.submittedAt,
    "queueReceipt.submittedAt",
  );

  validateTimestamp(
    value.completedAt,
    "queueReceipt.completedAt",
  );

  if (
    Date.parse(
      value.completedAt,
    ) < Date.parse(
      value.submittedAt,
    )
  ) {
    throw producerError(
      "INVALID_QUEUE_SUBMISSION_TIME",
      "Queue submission completedAt cannot precede submittedAt.",
    );
  }

  if (
    (
      value.status === "failed"
      || value.status === "rejected"
    )
    && value.diagnostics.length === 0
  ) {
    throw producerError(
      "UNSUCCESSFUL_QUEUE_SUBMISSION_WITHOUT_DIAGNOSTIC",
      "Failed or rejected queue submission requires diagnostics.",
    );
  }
}


/**
 * Non-throwing receipt guard.
 */
export function isQueueSubmissionReceipt(
  value:
    unknown,
): value is QueueSubmissionReceipt {
  try {
    assertQueueSubmissionReceipt(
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
export function isQueueSubmissionStatus(
  value:
    unknown,
): value is QueueSubmissionStatus {
  return includesString(
    QUEUE_SUBMISSION_STATUSES,
    value,
  );
}


export function isQueueProducerDiagnosticSeverity(
  value:
    unknown,
): value is QueueProducerDiagnosticSeverity {
  return includesString(
    QUEUE_PRODUCER_DIAGNOSTIC_SEVERITIES,
    value,
  );
}


/**
 * Materialize one immutable submission receipt.
 */
function finalizeReceipt(
  input:
    {
      readonly producerId:
        QueueProducerId;

      readonly adapterId:
        QueueAdapterId;

      readonly message:
        QueueMessage;

      readonly destination:
        QueueDestination;

      readonly status:
        QueueSubmissionStatus;

      readonly providerMessageId?:
        string;

      readonly providerMetadata?:
        Readonly<
          Record<
            string,
            ToolValue
          >
        >;

      readonly diagnostics:
        readonly QueueProducerDiagnostic[];

      readonly evidenceIds:
        readonly string[];

      readonly assumptionIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];

      readonly submittedAt:
        string;

      readonly runtime:
        QueueMessageRuntime;
    },
): QueueSubmissionReceipt {
  const completedAt =
    input.runtime.now();

  validateTimestamp(
    completedAt,
    "queueReceipt.completedAt",
  );

  const receipt:
    QueueSubmissionReceipt = {
    type:
      QUEUE_SUBMISSION_RECEIPT_TYPE,

    producerId:
      input.producerId,

    adapterId:
      input.adapterId,

    messageId:
      input.message.id,

    destination:
      input.destination,

    status:
      input.status,

    ...(input.providerMessageId
      !== undefined
      ? {
          providerMessageId:
            input.providerMessageId,
        }
      : {}),

    ...(input.providerMetadata
      !== undefined
      ? {
          providerMetadata:
            clonePortableObject(
              input.providerMetadata,
            ),
        }
      : {}),

    diagnostics:
      deepFreeze([
        ...input.diagnostics,
      ]),

    evidenceIds:
      uniqueStrings([
        ...input.message.evidenceIds,
        ...input.evidenceIds,
      ]),

    assumptionIds:
      uniqueStrings([
        ...input.message.assumptionIds,
        ...input.assumptionIds,
      ]),

    unknowns:
      uniqueStrings([
        ...input.message.unknowns,
        ...input.unknowns,
      ]),

    conflicts:
      uniqueStrings([
        ...input.message.conflicts,
        ...input.conflicts,
      ]),

    submittedAt:
      input.submittedAt,

    completedAt,
  };

  assertQueueSubmissionReceipt(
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
): asserts value is CreateQueueProducerOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw producerError(
      "INVALID_QUEUE_PRODUCER_OPTIONS",
      "Queue producer options must be an ordinary object.",
    );
  }

  if (
    value.id !== undefined
  ) {
    validateRequiredString(
      value.id,
      "queueProducer.id",
    );
  }

  validateAdapter(
    value.adapter,
  );

  validateDestination(
    value.destination,
  );

  if (
    value.runtime !== undefined
  ) {
    validateRuntimeInput(
      value.runtime,
    );
  }
}


/**
 * Adapter validation.
 */
function validateAdapter(
  value:
    unknown,
): asserts value is QueueProducerAdapter {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw producerError(
      "INVALID_QUEUE_PRODUCER_ADAPTER",
      "Queue producer adapter must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "queueProducerAdapter.id",
  );

  if (
    typeof value.submit
    !== "function"
  ) {
    throw producerError(
      "INVALID_QUEUE_PRODUCER_ADAPTER",
      "Queue producer adapter must expose submit.",
    );
  }
}


/**
 * Adapter-result validation.
 */
function validateAdapterResult(
  value:
    unknown,
): asserts value is QueueAdapterSubmissionResult {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.status !== "accepted"
      && value.status !== "rejected"
      && value.status !== "failed"
    )
  ) {
    throw producerError(
      "INVALID_QUEUE_ADAPTER_RESULT",
      "Queue adapter returned an invalid submission result.",
    );
  }

  if (
    value.providerMessageId
    !== undefined
  ) {
    validateRequiredString(
      value.providerMessageId,
      "queueAdapterResult.providerMessageId",
    );

    if (
      value.status !== "accepted"
    ) {
      throw producerError(
        "QUEUE_PROVIDER_ID_WITHOUT_ACCEPTANCE",
        "Only accepted adapter results may contain providerMessageId.",
      );
    }
  }

  if (
    value.providerMetadata
    !== undefined
  ) {
    validatePortableObject(
      value.providerMetadata,
      "queueAdapterResult.providerMetadata",
    );
  }

  validateDiagnostics(
    value.diagnostics
    ?? [],
  );

  if (
    (
      value.status === "rejected"
      || value.status === "failed"
    )
    && (
      value.diagnostics
      ?? []
    ).length === 0
  ) {
    throw producerError(
      "UNSUCCESSFUL_QUEUE_SUBMISSION_WITHOUT_DIAGNOSTIC",
      "Failed or rejected adapter result requires diagnostics.",
    );
  }

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "queueAdapterResult.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds
    ?? [],
    "queueAdapterResult.assumptionIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "queueAdapterResult.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "queueAdapterResult.conflicts",
  );
}


/**
 * Destination validation.
 */
function validateDestination(
  value:
    unknown,
): asserts value is QueueDestination {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw producerError(
      "INVALID_QUEUE_DESTINATION",
      "Queue destination must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.name,
    "queueDestination.name",
  );

  if (
    value.provider !== undefined
  ) {
    validateRequiredString(
      value.provider,
      "queueDestination.provider",
    );
  }

  if (
    value.providerReference
    !== undefined
  ) {
    validateRequiredString(
      value.providerReference,
      "queueDestination.providerReference",
    );
  }

  validatePortableObject(
    value.attributes,
    "queueDestination.attributes",
  );
}


function freezeDestination(
  value:
    QueueDestination,
): QueueDestination {
  validateDestination(
    value,
  );

  return deepFreeze({
    ...value,

    attributes:
      clonePortableObject(
        value.attributes,
      ),
  });
}


/**
 * Diagnostic validation.
 */
function validateDiagnostics(
  value:
    unknown,
): asserts value is readonly QueueProducerDiagnostic[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw producerError(
      "INVALID_QUEUE_PRODUCER_DIAGNOSTICS",
      "Queue producer diagnostics must be an array.",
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
      throw producerError(
        "INVALID_QUEUE_PRODUCER_DIAGNOSTIC",
        "Queue producer diagnostic must be an ordinary object.",
      );
    }

    validateRequiredString(
      diagnostic.code,
      "queueProducerDiagnostic.code",
    );

    if (
      !isQueueProducerDiagnosticSeverity(
        diagnostic.severity,
      )
    ) {
      throw producerError(
        "INVALID_QUEUE_PRODUCER_DIAGNOSTIC",
        "Queue producer diagnostic has unsupported severity.",
      );
    }

    validateRequiredString(
      diagnostic.message,
      "queueProducerDiagnostic.message",
    );

    if (
      diagnostic.path !== undefined
    ) {
      validateRequiredString(
        diagnostic.path,
        "queueProducerDiagnostic.path",
      );
    }
  }
}


/**
 * Error vocabulary.
 */
export type QueueProducerErrorCode =
  | "INVALID_QUEUE_PRODUCER_OPTIONS"
  | "INVALID_QUEUE_PRODUCER"
  | "INVALID_QUEUE_PRODUCER_ADAPTER"
  | "INVALID_QUEUE_DESTINATION"
  | "INVALID_QUEUE_ADAPTER_RESULT"
  | "INVALID_QUEUE_SUBMISSION_RECEIPT"
  | "INVALID_QUEUE_SUBMISSION_RECEIPT_TYPE"
  | "INVALID_QUEUE_SUBMISSION_STATUS"
  | "INVALID_QUEUE_SUBMISSION_TIME"
  | "QUEUE_PROVIDER_ID_WITHOUT_ACCEPTANCE"
  | "UNSUCCESSFUL_QUEUE_SUBMISSION_WITHOUT_DIAGNOSTIC"
  | "INVALID_QUEUE_PRODUCER_DIAGNOSTICS"
  | "INVALID_QUEUE_PRODUCER_DIAGNOSTIC"
  | "INVALID_QUEUE_PRODUCER_RUNTIME"
  | "INVALID_QUEUE_PRODUCER_TIMESTAMP"
  | "INVALID_QUEUE_PRODUCER_FIELD"
  | "DUPLICATE_QUEUE_PRODUCER_VALUE";


export interface QueueProducerErrorOptions {
  readonly code:
    QueueProducerErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical producer structural/runtime failure.
 */
export class QueueProducerError
  extends Error {

  readonly code:
    QueueProducerErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      QueueProducerErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "QueueProducerError";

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


function producerError(
  code:
    QueueProducerErrorCode,

  message:
    string,

  path?:
    string,
): QueueProducerError {
  return new QueueProducerError({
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
    throw producerError(
      "INVALID_QUEUE_PRODUCER_RUNTIME",
      "Queue producer runtime is invalid.",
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
    "queueProducer.runtime.createId",
  );

  return id;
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
    throw producerError(
      "INVALID_QUEUE_PRODUCER_FIELD",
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
    throw producerError(
      "INVALID_QUEUE_PRODUCER_FIELD",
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
    throw producerError(
      "INVALID_QUEUE_PRODUCER_FIELD",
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
    throw producerError(
      "INVALID_QUEUE_PRODUCER_TIMESTAMP",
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
      throw producerError(
        "DUPLICATE_QUEUE_PRODUCER_VALUE",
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


function diagnosticFromError(
  error:
    unknown,
): QueueProducerDiagnostic {
  return Object.freeze({
    code:
      "queue-adapter-submission-failed",

    severity:
      "error",

    message:
      error instanceof Error
      && error.message.trim().length > 0
        ? error.message
        : typeof error === "string"
          && error.trim().length > 0
          ? error
          : "Queue adapter submission failed.",
  });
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
