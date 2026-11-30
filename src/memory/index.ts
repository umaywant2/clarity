/**
 * NIMMS / Memory
 * Canonical memory public boundary.
 *
 * The memory subsystem preserves explicit records, lineage, structural
 * relationships, historical views, divergent histories, and persistence
 * boundaries without converting stored information into truth.
 *
 * Modules:
 *
 *   ledger
 *       Append-only memory records, provenance, lifecycle lineage, and
 *       bounded retrieval.
 *
 *   graph
 *       Directed structural projection of ledger entries, subjects,
 *       sources, and explicit lineage relationships.
 *
 *   snapshots
 *       Immutable sequence-bounded historical views of a ledger.
 *
 *   branches
 *       Explicit divergent memory histories rooted at snapshots, with
 *       structural merge assessment but no automatic resolution.
 *
 *   repository
 *       Persistence adapter boundary for loading, saving, deleting, and
 *       listing complete ledger aggregates with optimistic concurrency.
 *
 * Core subsystem invariants:
 *
 *   recorded              != true
 *   remembered            != verified
 *   stored                != verified
 *   newer                 != more accurate
 *   superseded            != erased
 *   retracted             != never recorded
 *   graph edge            != causation
 *   connected             != equivalent
 *   snapshot              != source ledger
 *   historical state      != current state
 *   branch                != source ledger
 *   divergence            != conflict
 *   merge assessed        != merge executed
 *   repository version    != ledger sequence
 *   persisted             != durably replicated
 *   deleted               != securely destroyed
 *
 * This barrel introduces no memory semantics of its own.
 */


/**
 * LEDGER
 *
 * Append-only memory records, provenance, lifecycle interpretation,
 * lineage, and bounded querying.
 */
export * from "./ledger";


/**
 * GRAPH
 *
 * Structural projection of ledger entries, subjects, provenance
 * sources, and lineage into a directed graph.
 */
export * from "./graph";


/**
 * SNAPSHOTS
 *
 * Immutable sequence-bounded historical ledger views.
 */
export * from "./snapshots";


/**
 * BRANCHES
 *
 * Divergent append-only histories rooted at explicit snapshots, plus
 * structural merge assessment without automatic resolution.
 */
export * from "./branches";


/**
 * REPOSITORY
 *
 * Explicit persistence boundary for complete ledger aggregates,
 * including optimistic concurrency and adapter-mediated storage.
 */
export * from "./repository";
