/**
 * NIMMS / Persistence / Durable
 * Public durable persistence boundary.
 *
 * The durable persistence subsystem exposes serialized coordination
 * boundaries for:
 *
 *   - session-local state;
 *   - canonical memory ledgers.
 *
 * Platform-specific Durable Object or storage implementations belong
 * behind the adapters defined by those modules.
 *
 * Core invariants:
 *
 *   durable boundary      != durability proven
 *   serialized update     != distributed transaction
 *   session state         != world state
 *   durable revision      != ledger sequence
 *   newer revision        != more accurate state
 *   stored                != verified
 *   archived              != deleted
 *   deleted               != securely destroyed
 *
 * This barrel introduces no persistence semantics of its own.
 */


/**
 * SESSION OBJECT
 *
 * Durable coordination boundary for session-local state, participants,
 * repository references, revision control, and lifecycle.
 */
export * from "./session-object";


/**
 * LEDGER OBJECT
 *
 * Durable coordination boundary around the canonical append-only memory
 * ledger, preserving ledger semantics while adding serialized storage
 * revision control.
 */
export * from "./ledger-object";
