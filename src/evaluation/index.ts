/**
 * NIMMS / Evaluation
 * Public evaluation subsystem boundary.
 *
 * This barrel exposes the canonical evaluation primitives and specialist
 * evaluation-policy boundaries:
 *
 *   evaluator.ts
 *       Evaluates an explicit subject against explicit criteria.
 *
 *   acceptance.ts
 *       Applies explicit acceptance policy to an EvaluationResult.
 *
 *   baseline.ts
 *       Compares an EvaluationResult against an explicit baseline
 *       EvaluationResult.
 *
 *   disqualifier.ts
 *       Applies explicit disqualification rules to an EvaluationResult.
 *
 *   sandbox.ts
 *       Runs evaluation through an explicit bounded adapter boundary.
 *
 * These modules remain structurally distinct.
 *
 * Importing from this barrel does NOT imply an execution order and does
 * not combine their outcomes into a higher-level decision.
 *
 * Core invariants:
 *
 *   evaluated              != accepted
 *   satisfied              != truth
 *   violated               != falsehood
 *   rejected               != disqualified
 *   disqualified           != unauthorized
 *   baseline               != truth
 *   difference             != regression
 *   sandboxed              != isolation proven
 *   sandbox completed      != evaluation satisfied
 *   bounded                != failed
 *   unresolved             != rejected
 *   score                  != probability
 *   score                  != preference without policy
 *   exported               != orchestrated
 */


/**
 * Canonical structural evaluator.
 */
export * from "./evaluator";


/**
 * Explicit acceptance-policy evaluation.
 */
export * from "./acceptance";


/**
 * Explicit baseline comparison.
 */
export * from "./baseline";


/**
 * Explicit disqualification-policy evaluation.
 */
export * from "./disqualifier";


/**
 * Bounded evaluation adapter boundary.
 */
export * from "./sandbox";
