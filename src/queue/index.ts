/**
 * NIMMS / Queue
 * Public queue-system boundary.
 *
 * The queue subsystem exposes:
 *
 *   - canonical immutable queue-message envelopes;
 *   - explicit delivery-attempt metadata;
 *   - provider-neutral message production and submission receipts;
 *   - provider-neutral message consumption and processing receipts;
 *   - explicit acknowledgement, retry, and dead-letter intent.
 *
 * Queue transport remains separate from domain execution. Creating,
 * submitting, delivering, processing, acknowledging, retrying, and
 * dead-lettering a message are related but distinct events.
 *
 * Core invariants:
 *
 *   message created         != message submitted
 *   message submitted       != message delivered
 *   message delivered       != message processed
 *   message processed       != side effect confirmed
 *   submission accepted     != persistence proven
 *   acknowledge requested   != provider acknowledged
 *   retry requested         != retry scheduled
 *   dead-letter requested   != message dead-lettered
 *   message ID              != idempotency guarantee
 *   idempotency key         != idempotency enforced
 *   correlation ID          != causation ID
 *   producer identified     != producer authenticated
 *   payload portable        != payload semantically valid
 *
 * This barrel introduces no queue-provider, delivery, acknowledgement,
 * retry, authorization, persistence, processing, or orchestration
 * semantics of its own.
 */


/**
 * MESSAGES
 *
 * Canonical immutable queue envelopes, producer attribution, correlation
 * and causation metadata, availability and expiration timing, and
 * immutable delivery-attempt materialization.
 */
export * from "./messages";


/**
 * PRODUCER
 *
 * Provider-neutral queue submission boundary, explicit destinations,
 * injected producer adapters, and immutable submission receipts.
 */
export * from "./producer";


/**
 * CONSUMER
 *
 * Provider-neutral message-processing boundary, injected handlers,
 * explicit processing outcomes, and acknowledgement, retry, or
 * dead-letter disposition intent.
 */
export * from "./consumer";
