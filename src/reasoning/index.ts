/**
 * NIMMS / Reasoning
 * Canonical reasoning public boundary.
 *
 * The reasoning subsystem exposes complementary structural layers:
 *
 *   reasoner
 *       Explicit propositions, rules, derivations, and goals.
 *
 *   constraints
 *       Explicit conditions evaluated over reasoning propositions.
 *
 *   contradictions
 *       Explicit conflict detection without conflict resolution.
 *
 *   comparison
 *       Explicit proposition relationships without preference ranking.
 *
 *   dependencies
 *       Directed prerequisite structure without causal inference.
 *
 *   temporal
 *       Explicit instant and interval relationships without scheduling.
 *
 *   uncertainty
 *       Explicit uncertainty representations without converting
 *       confidence into probability.
 *
 *   planner
 *       Explicit, bounded planning over reasoning and specialist
 *       analyses without execution.
 *
 * Core subsystem invariants:
 *
 *   proposition          != truth
 *   assumption           != observation
 *   derivation           != verification
 *   constraint           != authority
 *   violation            != falsehood
 *   disagreement         != contradiction
 *   contradiction        != resolution
 *   comparison           != preference
 *   greater              != better
 *   dependency           != causation
 *   earlier              != cause
 *   confidence           != probability
 *   probability          != truth
 *   plan                 != execution
 *   ready                != authorized
 *
 * This barrel introduces no reasoning semantics of its own.
 */


/**
 * REASONER
 *
 * Foundational proposition, inference, derivation, and goal boundary.
 */
export * from "./reasoner";


/**
 * CONSTRAINTS
 *
 * Explicit condition evaluation over reasoning propositions.
 */
export * from "./constraints";


/**
 * CONTRADICTIONS
 *
 * Explicit contradiction detection and conflict lineage.
 */
export * from "./contradictions";


/**
 * COMPARISON
 *
 * Explicit proposition comparison without preference or truth ranking.
 */
export * from "./comparison";


/**
 * DEPENDENCIES
 *
 * Directed prerequisite analysis, graph traversal, and cycle detection.
 */
export * from "./dependencies";


/**
 * TEMPORAL
 *
 * Explicit instant and interval relationship analysis.
 */
export * from "./temporal";


/**
 * UNCERTAINTY
 *
 * Explicit qualitative and quantitative uncertainty representation.
 */
export * from "./uncertainty";


/**
 * PLANNER
 *
 * Bounded structural planning over reasoning results and optional
 * specialist analyses.
 *
 * planner.ts may additionally expose execution-boundary, authorization,
 * audit, or retention contracts while those contracts remain physically
 * defined by that module. If those boundaries are later split into
 * dedicated files, export those dedicated modules here instead.
 */
export * from "./planner";
