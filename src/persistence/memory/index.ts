/**
 * NIMMS / Persistence / Memory
 * Public in-memory persistence boundary.
 *
 * This module exposes the volatile in-memory persistence composition for
 * the canonical persistence repositories.
 *
 * The underlying MemoryPersistenceStore composes:
 *
 *   - observation persistence;
 *   - relation persistence;
 *   - state persistence;
 *   - decision persistence;
 *   - lineage persistence.
 *
 * Core invariants:
 *
 *   in memory             != durable
 *   stored                != verified
 *   shared store          != shared transaction
 *   referenced ID         != referenced record verified
 *   isolated instance     != security boundary
 *   disposed              != securely destroyed
 *
 * This barrel introduces no persistence semantics of its own.
 */


/**
 * MEMORY STORE
 *
 * Volatile composition of the canonical persistence repositories using
 * isolated in-memory adapters and a shared runtime/attribution boundary.
 */
export * from "./memory-store";
