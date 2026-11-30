/**
 * NIMMS / SAI
 * Canonical structural vocabulary.
 *
 * This module defines the stable lexical vocabulary shared by the SAI
 * kernel, operators, records, regimes, consequence structures,
 * contracts, lineage, tests, and adapters.
 *
 * Vocabulary answers:
 *
 *   "What structural names and classifications exist?"
 *
 * It does NOT answer:
 *
 *   - whether an operation is authorized;
 *   - whether a consequence is permitted;
 *   - whether evidence is sufficient;
 *   - whether a claim is true;
 *   - whether an operator is installed;
 *   - whether a record exists;
 *   - whether a state should be stabilized;
 *   - whether a model or provider is available.
 *
 * This module intentionally has no imports.
 *
 * Dependency direction:
 *
 *   vocabulary
 *       ↑
 *   kernel
 *   operators
 *   records
 *   regimes
 *   consequences
 *   lineage
 *   contracts
 *
 * Core invariants:
 *
 *   vocabulary membership != authority
 *   vocabulary membership != capability
 *   vocabulary membership != truth
 *   vocabulary membership != persistence
 *   classification        != policy
 */


/**
 * Canonical SAI kernel operators.
 *
 * These are the seven structural transformations admitted directly by
 * the kernel.
 *
 * PROPOSE and EVALUATE are deliberately absent. They remain
 * application/reasoning services unless the canonical SAI grammar is
 * explicitly amended.
 */
export const SAI_OPERATORS =
  Object.freeze([
    "OBSERVE",
    "RELATE",
    "ALIGN",
    "DIFFERENTIATE",
    "RESOLVE",
    "STABILIZE",
    "RECALL",
  ] as const);


/**
 * Canonical operator name.
 */
export type SaiOperatorName =
  typeof SAI_OPERATORS[number];


/**
 * Epistemic states retained by structural records.
 *
 * `observed`
 *     Material represented as directly observed within a declared
 *     observation boundary.
 *
 * `declared`
 *     Material explicitly asserted or supplied without inference being
 *     claimed.
 *
 * `inferred`
 *     Material derived through an attributable structural operation.
 *
 * `generated`
 *     Candidate or representational material produced by a human,
 *     deterministic generator, template, search process, tool, or
 *     optional model.
 *
 * `unknown`
 *     Epistemic classification cannot currently be determined.
 *
 * These values describe provenance/epistemic posture. They are not a
 * truth scale.
 */
export const SAI_EPISTEMIC_STATES =
  Object.freeze([
    "observed",
    "declared",
    "inferred",
    "generated",
    "unknown",
  ] as const);


export type SaiEpistemicState =
  typeof SAI_EPISTEMIC_STATES[number];


/**
 * Consequence levels recognized by SAI.
 *
 * The vocabulary establishes ordering labels only.
 *
 * SAI may describe structural consequence.
 * OpenRisk determines whether the effective consequence is permitted.
 */
export const SAI_CONSEQUENCE_LEVELS =
  Object.freeze([
    "C0",
    "C1",
    "C2",
    "C3",
    "C4",
    "C5",
    "C6",
  ] as const);


export type SaiConsequenceLevel =
  typeof SAI_CONSEQUENCE_LEVELS[number];


/**
 * Canonical structural record types that may cross SAI boundaries.
 *
 * Some record types correspond directly to core operators. Others
 * preserve supporting structural artifacts required by the kernel and
 * surrounding reasoning system.
 */
export const SAI_RECORD_TYPES =
  Object.freeze([
    "observation",
    "relation",
    "state",
    "decision",
    "operation",
    "branch",
    "alignment",
    "differentiation",
    "resolution",
    "lineage",
    "candidate",
  ] as const);


export type SaiRecordType =
  typeof SAI_RECORD_TYPES[number];


/**
 * Observer kinds recognized by the SAI boundary.
 *
 * Observer kind identifies the structural origin participating in an
 * operation. It does not grant authority.
 */
export const SAI_OBSERVER_KINDS =
  Object.freeze([
    "human",
    "service",
    "tool",
    "model",
    "system",
    "unknown",
  ] as const);


export type SaiObserverKind =
  typeof SAI_OBSERVER_KINDS[number];


/**
 * Core coherence states.
 */
export const SAI_COHERENCE_STATES =
  Object.freeze([
    "declared",
    "derived",
    "unknown",
  ] as const);


export type SaiCoherenceState =
  typeof SAI_COHERENCE_STATES[number];


/**
 * Core drift states.
 */
export const SAI_DRIFT_STATES =
  Object.freeze([
    "bounded",
    "unbounded",
    "unknown",
  ] as const);


export type SaiDriftState =
  typeof SAI_DRIFT_STATES[number];


/**
 * Core paradox states.
 */
export const SAI_PARADOX_STATES =
  Object.freeze([
    "structural",
    "operational",
    "none",
    "unknown",
  ] as const);


export type SaiParadoxState =
  typeof SAI_PARADOX_STATES[number];


/**
 * Kernel result statuses.
 *
 * Structural uncertainty is represented by an outcome, not by
 * pretending kernel execution failed.
 */
export const SAI_RESULT_STATUSES =
  Object.freeze([
    "completed",
    "rejected",
  ] as const);


export type SaiResultStatus =
  typeof SAI_RESULT_STATUSES[number];


/**
 * Outcomes that may be returned through the generic kernel boundary.
 *
 * Operator-specific contracts should narrow this vocabulary.
 */
export const SAI_RESULT_OUTCOMES =
  Object.freeze([
    "recorded",
    "aligned",
    "misaligned",
    "differentiated",
    "resolved",
    "partially-resolved",
    "branched",
    "deferred",
    "stabilized",
    "conditionally-stabilized",
    "recalled",
    "inconclusive",
    "rejected",
    "no-result",
  ] as const);


export type SaiResultOutcome =
  typeof SAI_RESULT_OUTCOMES[number];


/**
 * Relationship between record lifecycle and history.
 *
 * This is a broad shared vocabulary. Individual record types should
 * narrow it when their lifecycle is more specific.
 */
export const SAI_RECORD_LIFECYCLE_STATES =
  Object.freeze([
    "active",
    "recorded",
    "stable",
    "conditionally-stable",
    "historical",
    "preserved",
    "superseded",
    "rejected",
    "revoked",
    "expired",
    "unresolved",
  ] as const);


export type SaiRecordLifecycleState =
  typeof SAI_RECORD_LIFECYCLE_STATES[number];


/**
 * Explicit lineage relationship vocabulary.
 *
 * Lineage edges carry meaning. They must not be collapsed into an
 * ambiguous generic relationship.
 */
export const SAI_LINEAGE_RELATIONS =
  Object.freeze([
    "derived-from",
    "generated-by",
    "observed-from",
    "relates",
    "evaluates",
    "resolves",
    "stabilizes",
    "supersedes",
    "superseded-by",
    "branches-from",
    "preserves",
    "rejects",
    "annotates",
    "references",
  ] as const);


export type SaiLineageRelation =
  typeof SAI_LINEAGE_RELATIONS[number];


/**
 * Utility type for the values of a readonly vocabulary tuple.
 */
export type SaiVocabularyValue<
  T extends readonly string[],
> =
  T[number];


/**
 * Generic immutable vocabulary descriptor.
 *
 * This is metadata only. It does not create runtime policy.
 */
export interface SaiVocabularyDescriptor<
  T extends readonly string[],
> {
  readonly name:
    string;

  readonly values:
    T;
}


/**
 * Inspectable canonical vocabulary registry.
 *
 * Consumers that need runtime discovery can use this registry without
 * maintaining a second copy of the values.
 */
export const SAI_VOCABULARY =
  Object.freeze({
    operators:
      Object.freeze({
        name:
          "operators",

        values:
          SAI_OPERATORS,
      } satisfies SaiVocabularyDescriptor<
        typeof SAI_OPERATORS
      >),

    epistemicStates:
      Object.freeze({
        name:
          "epistemic-states",

        values:
          SAI_EPISTEMIC_STATES,
      } satisfies SaiVocabularyDescriptor<
        typeof SAI_EPISTEMIC_STATES
      >),

    consequenceLevels:
      Object.freeze({
        name:
          "consequence-levels",

        values:
          SAI_CONSEQUENCE_LEVELS,
      } satisfies SaiVocabularyDescriptor<
        typeof SAI_CONSEQUENCE_LEVELS
      >),

    recordTypes:
      Object.freeze({
        name:
          "record-types",

        values:
          SAI_RECORD_TYPES,
      } satisfies SaiVocabularyDescriptor<
        typeof SAI_RECORD_TYPES
      >),

    observerKinds:
      Object.freeze({
        name:
          "observer-kinds",

        values:
          SAI_OBSERVER_KINDS,
      } satisfies SaiVocabularyDescriptor<
        typeof SAI_OBSERVER_KINDS
      >),

    coherenceStates:
      Object.freeze({
        name:
          "coherence-states",

        values:
          SAI_COHERENCE_STATES,
      } satisfies SaiVocabularyDescriptor<
        typeof SAI_COHERENCE_STATES
      >),

    driftStates:
      Object.freeze({
        name:
          "drift-states",

        values:
          SAI_DRIFT_STATES,
      } satisfies SaiVocabularyDescriptor<
        typeof SAI_DRIFT_STATES
      >),

    paradoxStates:
      Object.freeze({
        name:
          "paradox-states",

        values:
          SAI_PARADOX_STATES,
      } satisfies SaiVocabularyDescriptor<
        typeof SAI_PARADOX_STATES
      >),

    resultStatuses:
      Object.freeze({
        name:
          "result-statuses",

        values:
          SAI_RESULT_STATUSES,
      } satisfies SaiVocabularyDescriptor<
        typeof SAI_RESULT_STATUSES
      >),

    resultOutcomes:
      Object.freeze({
        name:
          "result-outcomes",

        values:
          SAI_RESULT_OUTCOMES,
      } satisfies SaiVocabularyDescriptor<
        typeof SAI_RESULT_OUTCOMES
      >),

    recordLifecycleStates:
      Object.freeze({
        name:
          "record-lifecycle-states",

        values:
          SAI_RECORD_LIFECYCLE_STATES,
      } satisfies SaiVocabularyDescriptor<
        typeof SAI_RECORD_LIFECYCLE_STATES
      >),

    lineageRelations:
      Object.freeze({
        name:
          "lineage-relations",

        values:
          SAI_LINEAGE_RELATIONS,
      } satisfies SaiVocabularyDescriptor<
        typeof SAI_LINEAGE_RELATIONS
      >),
  });


/**
 * Runtime vocabulary guards.
 *
 * These functions provide one implementation for membership checks
 * across the kernel and record layer.
 *
 * They validate vocabulary membership only.
 */
export function isSaiOperatorName(
  value:
    unknown,
): value is SaiOperatorName {
  return includesVocabularyValue(
    SAI_OPERATORS,
    value,
  );
}


export function isSaiEpistemicState(
  value:
    unknown,
): value is SaiEpistemicState {
  return includesVocabularyValue(
    SAI_EPISTEMIC_STATES,
    value,
  );
}


export function isSaiConsequenceLevel(
  value:
    unknown,
): value is SaiConsequenceLevel {
  return includesVocabularyValue(
    SAI_CONSEQUENCE_LEVELS,
    value,
  );
}


export function isSaiRecordType(
  value:
    unknown,
): value is SaiRecordType {
  return includesVocabularyValue(
    SAI_RECORD_TYPES,
    value,
  );
}


export function isSaiObserverKind(
  value:
    unknown,
): value is SaiObserverKind {
  return includesVocabularyValue(
    SAI_OBSERVER_KINDS,
    value,
  );
}


export function isSaiCoherenceState(
  value:
    unknown,
): value is SaiCoherenceState {
  return includesVocabularyValue(
    SAI_COHERENCE_STATES,
    value,
  );
}


export function isSaiDriftState(
  value:
    unknown,
): value is SaiDriftState {
  return includesVocabularyValue(
    SAI_DRIFT_STATES,
    value,
  );
}


export function isSaiParadoxState(
  value:
    unknown,
): value is SaiParadoxState {
  return includesVocabularyValue(
    SAI_PARADOX_STATES,
    value,
  );
}


export function isSaiResultStatus(
  value:
    unknown,
): value is SaiResultStatus {
  return includesVocabularyValue(
    SAI_RESULT_STATUSES,
    value,
  );
}


export function isSaiResultOutcome(
  value:
    unknown,
): value is SaiResultOutcome {
  return includesVocabularyValue(
    SAI_RESULT_OUTCOMES,
    value,
  );
}


export function isSaiRecordLifecycleState(
  value:
    unknown,
): value is SaiRecordLifecycleState {
  return includesVocabularyValue(
    SAI_RECORD_LIFECYCLE_STATES,
    value,
  );
}


export function isSaiLineageRelation(
  value:
    unknown,
): value is SaiLineageRelation {
  return includesVocabularyValue(
    SAI_LINEAGE_RELATIONS,
    value,
  );
}


/**
 * True when all values are members of the supplied canonical
 * vocabulary.
 */
export function areSaiVocabularyValues<
  T extends readonly string[],
>(
  vocabulary:
    T,

  values:
    readonly unknown[],
): values is readonly SaiVocabularyValue<T>[] {
  return values.every(
    value =>
      includesVocabularyValue(
        vocabulary,
        value,
      ),
  );
}


/**
 * General vocabulary membership helper.
 *
 * Keeping this private prevents arbitrary application arrays from being
 * mistaken for canonical SAI vocabulary simply because they have the
 * same runtime shape.
 */
function includesVocabularyValue<
  T extends readonly string[],
>(
  vocabulary:
    T,

  value:
    unknown,
): value is SaiVocabularyValue<T> {
  return (
    typeof value
    === "string"
    && (
      vocabulary as
        readonly string[]
    ).includes(
      value,
    )
  );
}
