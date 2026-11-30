/**
 * NIMMS / Persistence / D1
 * Public D1 persistence boundary.
 *
 * The D1 persistence subsystem exposes:
 *
 *   - a generic namespaced D1-backed record store;
 *   - explicit, ordered schema migrations.
 *
 * Domain semantics remain outside this layer. Observation, relation,
 * state, decision, lineage, and memory contracts may use D1-backed
 * adapters without becoming coupled to D1 storage mechanics.
 *
 * Core invariants:
 *
 *   D1 row               != domain record
 *   JSON decoded         != domain validated
 *   namespace            != security boundary
 *   database version     != domain sequence
 *   schema version       != domain version
 *   migration history    != domain lineage
 *   migration applied    != domain data verified
 *   version conflict     != data corruption
 *   stored               != verified
 *   deleted              != securely destroyed
 *
 * This barrel introduces no persistence or migration semantics of its
 * own.
 */


/**
 * D1 STORE
 *
 * Generic namespaced JSON persistence over a D1 database binding,
 * including optimistic concurrency and bounded deterministic listing.
 */
export * from "./d1-store";


/**
 * D1 MIGRATIONS
 *
 * Explicit ordered schema evolution, migration-history inspection, and
 * pending-migration discovery for D1 persistence.
 */
export * from "./migrations";
