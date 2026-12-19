/**
 * NIMMS / SAI
 * Canonical evaluation contract.
 *
 * An EvaluationContract declares how bounded structural candidates or
 * subjects are evaluated.
 *
 * It defines:
 *
 *   - explicit evaluation criteria;
 *   - criterion requirements and weighting;
 *   - explicit disqualifiers;
 *   - missing-evidence behavior;
 *   - aggregation behavior;
 *   - acceptance thresholds;
 *   - evidence, attribution, and temporal validity.
 *
 * It does NOT:
 *
 *   - evaluate a candidate by itself;
 *   - invent criterion results;
 *   - grant execution authority;
 *   - replace operator-specific evaluator semantics;
 *   - replace consequence classification;
 *   - replace review;
 *   - replace OpenRisk;
 *   - retrieve evidence;
 *   - persist an evaluation;
 *   - convert a score into truth.
 *
 * Core invariants:
 *
 *   criterion declared     != criterion satisfied
 *   criterion required     != criterion weighted highest
 *   criterion waived       != criterion satisfied
 *   disqualifier matched   != candidate erased
 *   threshold reached      != universally true
 *   threshold missed       != universally false
 *   score                  != confidence
 *   score                  != probability
 *   accepted               != executable
 *   contract valid         != evaluation complete
 */


/**
 * Structural discriminator.
 */
export const EVALUATION_CONTRACT_TYPE =
  "evaluation-contract" as const;


/**
 * Contract lifecycle.
 *
 * `draft`
 *     Contract is structurally inspectable but not yet active.
 *
 * `active`
 *     Contract may be used for current evaluations.
 *
 * `preserved`
 *     Contract remains attributable but is not currently active.
 *
 * `superseded`
 *     A later contract replaced this contract.
 *
 * `retired`
 *     Contract has been intentionally withdrawn.
 *
 * `historical`
 *     Contract remains available as evaluation history.
 */
export const EVALUATION_CONTRACT_STATUSES =
  Object.freeze([
    "draft",
    "active",
    "preserved",
    "superseded",
    "retired",
    "historical",
  ] as const);


export type EvaluationContractStatus =
  typeof EVALUATION_CONTRACT_STATUSES[number];


/**
 * Criterion value type.
 *
 * The universal contract supports bounded scalar or enumerated
 * evaluation values. Domain-specific evaluators may interpret them but
 * may not silently change their declared kind.
 */
export const EVALUATION_VALUE_KINDS =
  Object.freeze([
    "boolean",
    "number",
    "string",
    "enum",
    "evidence",
  ] as const);


export type EvaluationValueKind =
  typeof EVALUATION_VALUE_KINDS[number];


/**
 * Criterion comparison.
 *
 * `present`
 *     At least one attributable value or evidence reference exists.
 *
 * `absent`
 *     No attributable value or evidence reference exists.
 *
 * Ordered comparisons require finite numeric values.
 *
 * Equality comparisons are strict. Values are never coerced.
 */
export const EVALUATION_COMPARATORS =
  Object.freeze([
    "equals",
    "not-equals",
    "greater-than",
    "greater-than-or-equal",
    "less-than",
    "less-than-or-equal",
    "one-of",
    "none-of",
    "present",
    "absent",
  ] as const);


export type EvaluationComparator =
  typeof EVALUATION_COMPARATORS[number];


/**
 * Behavior when evidence needed by a criterion is unavailable.
 *
 * `fail`
 *     Missing evidence makes the criterion unsatisfied.
 *
 * `unknown`
 *     Missing evidence preserves an unknown criterion result.
 *
 * `defer`
 *     Missing evidence prevents completion of the evaluation.
 *
 * `waive`
 *     Missing evidence allows an explicit waiver result.
 *
 * Waiver remains distinct from satisfaction.
 */
export const EVALUATION_MISSING_EVIDENCE_POLICIES =
  Object.freeze([
    "fail",
    "unknown",
    "defer",
    "waive",
  ] as const);


export type EvaluationMissingEvidencePolicy =
  typeof EVALUATION_MISSING_EVIDENCE_POLICIES[number];


/**
 * Criterion lifecycle inside an evaluation contract.
 */
export const EVALUATION_CRITERION_STATUSES =
  Object.freeze([
    "active",
    "disabled",
    "superseded",
  ] as const);


export type EvaluationCriterionStatus =
  typeof EVALUATION_CRITERION_STATUSES[number];


/**
 * Aggregation mode.
 *
 * `all`
 *     Every active required criterion must be satisfied.
 *
 * `any`
 *     At least one active required criterion must be satisfied.
 *
 * `threshold`
 *     Required criteria must be satisfied and the configured normalized
 *     score threshold must be reached.
 *
 * `quorum`
 *     The configured number of active required criteria must be
 *     satisfied.
 *
 * Disqualifiers are evaluated independently and remain dominant.
 */
export const EVALUATION_AGGREGATION_MODES =
  Object.freeze([
    "all",
    "any",
    "threshold",
    "quorum",
  ] as const);


export type EvaluationAggregationMode =
  typeof EVALUATION_AGGREGATION_MODES[number];


/**
 * Disqualifier severity.
 *
 * `reject`
 *     A match rejects acceptance.
 *
 * `defer`
 *     A match requires evaluation deferral.
 *
 * `review`
 *     A match requires explicit review outside this contract.
 *
 * `warn`
 *     A match is retained but does not independently block acceptance.
 */
export const EVALUATION_DISQUALIFIER_EFFECTS =
  Object.freeze([
    "reject",
    "defer",
    "review",
    "warn",
  ] as const);


export type EvaluationDisqualifierEffect =
  typeof EVALUATION_DISQUALIFIER_EFFECTS[number];


/**
 * Scalar value admitted by universal criteria and disqualifiers.
 */
export type EvaluationScalar =
  | string
  | number
  | boolean;


/**
 * Value target used by criteria and disqualifiers.
 *
 * A single-value comparator uses `expected`.
 * A set comparator uses `expectedValues`.
 * Presence comparators use neither.
 */
export interface EvaluationTarget {
  readonly comparator:
    EvaluationComparator;

  readonly expected?:
    EvaluationScalar;

  readonly expectedValues:
    readonly EvaluationScalar[];
}


/**
 * One explicit evaluation criterion.
 */
export interface EvaluationCriterion {
  readonly id:
    string;

  readonly status:
    EvaluationCriterionStatus;

  readonly name:
    string;

  readonly description:
    string;

  /**
   * Application-level path or field interpreted by the evaluator.
   *
   * The contract records the path but does not dereference it.
   */
  readonly path:
    string;

  readonly valueKind:
    EvaluationValueKind;

  readonly target:
    EvaluationTarget;

  readonly required:
    boolean;

  /**
   * Non-negative finite contribution used by threshold aggregation.
   *
   * Weight is not confidence or probability.
   */
  readonly weight:
    number;

  readonly missingEvidence:
    EvaluationMissingEvidencePolicy;

  readonly evidenceIds:
    readonly string[];

  readonly assumptions:
    readonly string[];

  readonly labels:
    readonly string[];
}


/**
 * Partial criterion accepted by createEvaluationContract().
 */
export interface CreateEvaluationCriterionInput {
  readonly id:
    string;

  readonly status?:
    EvaluationCriterionStatus;

  readonly name:
    string;

  readonly description:
    string;

  readonly path:
    string;

  readonly valueKind:
    EvaluationValueKind;

  readonly comparator:
    EvaluationComparator;

  readonly expected?:
    EvaluationScalar;

  readonly expectedValues?:
    readonly EvaluationScalar[];

  readonly required?:
    boolean;

  readonly weight?:
    number;

  readonly missingEvidence?:
    EvaluationMissingEvidencePolicy;

  readonly evidenceIds?:
    readonly string[];

  readonly assumptions?:
    readonly string[];

  readonly labels?:
    readonly string[];
}


/**
 * One explicit disqualifier.
 *
 * A disqualifier remains structurally independent from criterion
 * weighting. A strong positive score cannot erase a rejecting
 * disqualifier.
 */
export interface EvaluationDisqualifier {
  readonly id:
    string;

  readonly enabled:
    boolean;

  readonly name:
    string;

  readonly description:
    string;

  readonly path:
    string;

  readonly valueKind:
    EvaluationValueKind;

  readonly target:
    EvaluationTarget;

  readonly effect:
    EvaluationDisqualifierEffect;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly labels:
    readonly string[];
}


/**
 * Partial disqualifier accepted by the factory.
 */
export interface CreateEvaluationDisqualifierInput {
  readonly id:
    string;

  readonly enabled?:
    boolean;

  readonly name:
    string;

  readonly description:
    string;

  readonly path:
    string;

  readonly valueKind:
    EvaluationValueKind;

  readonly comparator:
    EvaluationComparator;

  readonly expected?:
    EvaluationScalar;

  readonly expectedValues?:
    readonly EvaluationScalar[];

  readonly effect:
    EvaluationDisqualifierEffect;

  readonly evidenceIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly labels?:
    readonly string[];
}


/**
 * Contract aggregation.
 */
export interface EvaluationAggregation {
  readonly mode:
    EvaluationAggregationMode;

  /**
   * Normalized threshold in the inclusive range [0, 1].
   *
   * Required only for threshold aggregation.
   */
  readonly threshold?:
    number;

  /**
   * Required satisfied-criterion count.
   *
   * Required only for quorum aggregation.
   */
  readonly quorum?:
    number;

  /**
   * Whether optional criteria contribute to threshold score.
   */
  readonly includeOptional:
    boolean;
}


/**
 * Contract attribution.
 *
 * Attribution does not establish authority.
 */
export interface EvaluationContractAttribution {
  readonly observerContextId:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;
}


/**
 * Canonical immutable evaluation contract.
 */
export interface EvaluationContract {
  readonly id:
    string;

  readonly type:
    typeof EVALUATION_CONTRACT_TYPE;

  readonly status:
    EvaluationContractStatus;

  readonly name:
    string;

  readonly description:
    string;

  readonly version:
    string;

  readonly criteria:
    readonly EvaluationCriterion[];

  readonly disqualifiers:
    readonly EvaluationDisqualifier[];

  readonly aggregation:
    EvaluationAggregation;

  readonly evidenceIds:
    readonly string[];

  readonly assumptions:
    readonly string[];

  readonly conditions:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly labels:
    readonly string[];

  readonly attribution:
    EvaluationContractAttribution;

  readonly createdAt:
    string;

  readonly effectiveAt?:
    string;

  readonly expiresAt?:
    string;

  readonly supersedes:
    readonly string[];

  readonly supersededBy:
    readonly string[];
}


/**
 * Input accepted by createEvaluationContract().
 */
export interface CreateEvaluationContractInput {
  readonly id:
    string;

  readonly status?:
    EvaluationContractStatus;

  readonly name:
    string;

  readonly description:
    string;

  readonly version:
    string;

  readonly criteria:
    readonly CreateEvaluationCriterionInput[];

  readonly disqualifiers?:
    readonly CreateEvaluationDisqualifierInput[];

  readonly aggregation:
    {
      readonly mode:
        EvaluationAggregationMode;

      readonly threshold?:
        number;

      readonly quorum?:
        number;

      readonly includeOptional?:
        boolean;
    };

  readonly evidenceIds?:
    readonly string[];

  readonly assumptions?:
    readonly string[];

  readonly conditions?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly labels?:
    readonly string[];

  readonly attribution:
    EvaluationContractAttribution;

  readonly createdAt:
    string;

  readonly effectiveAt?:
    string;

  readonly expiresAt?:
    string;

  readonly supersedes?:
    readonly string[];

  readonly supersededBy?:
    readonly string[];
}


/**
 * Create one canonical immutable evaluation contract.
 *
 * The factory validates declaration structure only. It does not evaluate
 * a candidate or produce criterion results.
 */
export function createEvaluationContract(
  input:
    CreateEvaluationContractInput,
): EvaluationContract {
  validateCreateInput(
    input,
  );

  const criteria =
    Object.freeze(
      input.criteria.map(
        criterion =>
          Object.freeze({
            id:
              criterion.id,

            status:
              criterion.status
              ?? "active",

            name:
              criterion.name,

            description:
              criterion.description,

            path:
              criterion.path,

            valueKind:
              criterion.valueKind,

            target:
              freezeTarget(
                criterion,
              ),

            required:
              criterion.required
              ?? true,

            weight:
              criterion.weight
              ?? 1,

            missingEvidence:
              criterion.missingEvidence
              ?? "unknown",

            evidenceIds:
              frozenStrings(
                criterion.evidenceIds
                ?? [],
              ),

            assumptions:
              frozenStrings(
                criterion.assumptions
                ?? [],
              ),

            labels:
              frozenStrings(
                criterion.labels
                ?? [],
              ),
          }),
      ),
    );

  const disqualifiers =
    Object.freeze(
      (
        input.disqualifiers
        ?? []
      ).map(
        disqualifier =>
          Object.freeze({
            id:
              disqualifier.id,

            enabled:
              disqualifier.enabled
              ?? true,

            name:
              disqualifier.name,

            description:
              disqualifier.description,

            path:
              disqualifier.path,

            valueKind:
              disqualifier.valueKind,

            target:
              freezeTarget(
                disqualifier,
              ),

            effect:
              disqualifier.effect,

            evidenceIds:
              frozenStrings(
                disqualifier.evidenceIds
                ?? [],
              ),

            unknowns:
              frozenStrings(
                disqualifier.unknowns
                ?? [],
              ),

            labels:
              frozenStrings(
                disqualifier.labels
                ?? [],
              ),
          }),
      ),
    );

  const contract:
    EvaluationContract = {
      id:
        input.id,

      type:
        EVALUATION_CONTRACT_TYPE,

      status:
        input.status
        ?? "draft",

      name:
        input.name,

      description:
        input.description,

      version:
        input.version,

      criteria,

      disqualifiers,

      aggregation:
        Object.freeze({
          mode:
            input.aggregation.mode,

          ...(input.aggregation
            .threshold
            !== undefined
            ? {
                threshold:
                  input.aggregation
                    .threshold,
              }
            : {}),

          ...(input.aggregation
            .quorum
            !== undefined
            ? {
                quorum:
                  input.aggregation
                    .quorum,
              }
            : {}),

          includeOptional:
            input.aggregation
              .includeOptional
            ?? false,
        }),

      evidenceIds:
        uniqueStrings([
          ...(input.evidenceIds
            ?? []),

          ...criteria.flatMap(
            criterion =>
              criterion.evidenceIds,
          ),

          ...disqualifiers.flatMap(
            disqualifier =>
              disqualifier
                .evidenceIds,
          ),
        ]),

      assumptions:
        frozenStrings(
          input.assumptions
          ?? [],
        ),

      conditions:
        frozenStrings(
          input.conditions
          ?? [],
        ),

      unknowns:
        frozenStrings(
          input.unknowns
          ?? [],
        ),

      conflicts:
        frozenStrings(
          input.conflicts
          ?? [],
        ),

      labels:
        frozenStrings(
          input.labels
          ?? [],
        ),

      attribution:
        freezeAttribution(
          input.attribution,
        ),

      createdAt:
        input.createdAt,

      ...(input.effectiveAt
        !== undefined
        ? {
            effectiveAt:
              input.effectiveAt,
          }
        : {}),

      ...(input.expiresAt
        !== undefined
        ? {
            expiresAt:
              input.expiresAt,
          }
        : {}),

      supersedes:
        frozenStrings(
          input.supersedes
          ?? [],
        ),

      supersededBy:
        frozenStrings(
          input.supersededBy
          ?? [],
        ),
    };

  assertEvaluationContract(
    contract,
  );

  return deepFreeze(
    contract,
  );
}


/**
 * Validate a contract crossing transport, serialization, repository,
 * composition, or test boundaries.
 */
export function assertEvaluationContract(
  value:
    unknown,
): asserts value is EvaluationContract {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_CONTRACT",
      "Evaluation contract must be an ordinary object.",
    );
  }

  if (
    value.type
    !== EVALUATION_CONTRACT_TYPE
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_CONTRACT_TYPE",
      "Evaluation contract has an invalid type discriminator.",
      "evaluationContract.type",
    );
  }

  validateRequiredString(
    value.id,
    "evaluationContract.id",
  );

  if (
    !isEvaluationContractStatus(
      value.status,
    )
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_CONTRACT_STATUS",
      "Evaluation contract has an unsupported lifecycle status.",
      "evaluationContract.status",
    );
  }

  validateRequiredString(
    value.name,
    "evaluationContract.name",
  );

  validateRequiredString(
    value.description,
    "evaluationContract.description",
  );

  validateVersion(
    value.version,
  );

  validateCriteria(
    value.criteria,
  );

  validateDisqualifiers(
    value.disqualifiers,
  );

  validateAggregation(
    value.aggregation,
    value.criteria as
      readonly EvaluationCriterion[],
  );

  validateStringCollection(
    value.evidenceIds,
    "evaluationContract.evidenceIds",
  );

  validateStringCollection(
    value.assumptions,
    "evaluationContract.assumptions",
  );

  validateStringCollection(
    value.conditions,
    "evaluationContract.conditions",
  );

  validateStringCollection(
    value.unknowns,
    "evaluationContract.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "evaluationContract.conflicts",
  );

  validateStringCollection(
    value.labels,
    "evaluationContract.labels",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.createdAt,
    "evaluationContract.createdAt",
  );

  if (
    value.effectiveAt
    !== undefined
  ) {
    validateTimestamp(
      value.effectiveAt,
      "evaluationContract.effectiveAt",
    );
  }

  if (
    value.expiresAt
    !== undefined
  ) {
    validateTimestamp(
      value.expiresAt,
      "evaluationContract.expiresAt",
    );
  }

  validateStringCollection(
    value.supersedes,
    "evaluationContract.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "evaluationContract.supersededBy",
  );

  validateContractSemantics(
    value as unknown as
      EvaluationContract,
  );
}


/**
 * Non-throwing contract guard.
 */
export function isEvaluationContract(
  value:
    unknown,
): value is EvaluationContract {
  try {
    assertEvaluationContract(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate one criterion independently.
 */
export function assertEvaluationCriterion(
  value:
    unknown,
): asserts value is EvaluationCriterion {
  validateCriterion(
    value,
  );
}


/**
 * Validate one disqualifier independently.
 */
export function assertEvaluationDisqualifier(
  value:
    unknown,
): asserts value is EvaluationDisqualifier {
  validateDisqualifier(
    value,
  );
}


/**
 * Runtime vocabulary guards.
 */
export function isEvaluationContractStatus(
  value:
    unknown,
): value is EvaluationContractStatus {
  return includesString(
    EVALUATION_CONTRACT_STATUSES,
    value,
  );
}


export function isEvaluationValueKind(
  value:
    unknown,
): value is EvaluationValueKind {
  return includesString(
    EVALUATION_VALUE_KINDS,
    value,
  );
}


export function isEvaluationComparator(
  value:
    unknown,
): value is EvaluationComparator {
  return includesString(
    EVALUATION_COMPARATORS,
    value,
  );
}


export function isEvaluationMissingEvidencePolicy(
  value:
    unknown,
): value is EvaluationMissingEvidencePolicy {
  return includesString(
    EVALUATION_MISSING_EVIDENCE_POLICIES,
    value,
  );
}


export function isEvaluationCriterionStatus(
  value:
    unknown,
): value is EvaluationCriterionStatus {
  return includesString(
    EVALUATION_CRITERION_STATUSES,
    value,
  );
}


export function isEvaluationAggregationMode(
  value:
    unknown,
): value is EvaluationAggregationMode {
  return includesString(
    EVALUATION_AGGREGATION_MODES,
    value,
  );
}


export function isEvaluationDisqualifierEffect(
  value:
    unknown,
): value is EvaluationDisqualifierEffect {
  return includesString(
    EVALUATION_DISQUALIFIER_EFFECTS,
    value,
  );
}


/**
 * Return whether the contract may be used for current evaluation at a
 * supplied time.
 *
 * This answers lifecycle and validity interval only. It does not prove
 * that the contract is appropriate, authorized, or correct.
 */
export function isEvaluationContractEffective(
  contract:
    EvaluationContract,

  at:
    string,
): boolean {
  assertEvaluationContract(
    contract,
  );

  validateTimestamp(
    at,
    "evaluation time",
  );

  const time =
    Date.parse(
      at,
    );

  const effective =
    contract.effectiveAt
    ?? contract.createdAt;

  return (
    contract.status === "active"
    && time >= Date.parse(
      effective,
    )
    && (
      contract.expiresAt
      === undefined
      || time < Date.parse(
        contract.expiresAt,
      )
    )
  );
}


/**
 * Return one active criterion.
 */
export function getEvaluationCriterion(
  contract:
    EvaluationContract,

  criterionId:
    string,
): EvaluationCriterion
  | undefined {
  assertEvaluationContract(
    contract,
  );

  validateRequiredString(
    criterionId,
    "criterionId",
  );

  return contract.criteria.find(
    criterion =>
      criterion.id === criterionId,
  );
}


/**
 * Return enabled rejecting disqualifiers.
 */
export function getRejectingDisqualifiers(
  contract:
    EvaluationContract,
): readonly EvaluationDisqualifier[] {
  assertEvaluationContract(
    contract,
  );

  return Object.freeze(
    contract.disqualifiers.filter(
      disqualifier =>
        disqualifier.enabled
        && disqualifier.effect
        === "reject",
    ),
  );
}


/**
 * Validate factory input.
 */
function validateCreateInput(
  input:
    CreateEvaluationContractInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_CONTRACT_INPUT",
      "Evaluation contract input must be an ordinary object.",
    );
  }

  const normalized:
    EvaluationContract = {
      id:
        input.id,

      type:
        EVALUATION_CONTRACT_TYPE,

      status:
        input.status
        ?? "draft",

      name:
        input.name,

      description:
        input.description,

      version:
        input.version,

      criteria:
        input.criteria.map(
          criterion => ({
            id:
              criterion.id,

            status:
              criterion.status
              ?? "active",

            name:
              criterion.name,

            description:
              criterion.description,

            path:
              criterion.path,

            valueKind:
              criterion.valueKind,

            target: {
              comparator:
                criterion.comparator,

              ...(criterion.expected
                !== undefined
                ? {
                    expected:
                      criterion.expected,
                  }
                : {}),

              expectedValues:
                criterion.expectedValues
                ?? [],
            },

            required:
              criterion.required
              ?? true,

            weight:
              criterion.weight
              ?? 1,

            missingEvidence:
              criterion.missingEvidence
              ?? "unknown",

            evidenceIds:
              criterion.evidenceIds
              ?? [],

            assumptions:
              criterion.assumptions
              ?? [],

            labels:
              criterion.labels
              ?? [],
          }),
        ),

      disqualifiers:
        (
          input.disqualifiers
          ?? []
        ).map(
          disqualifier => ({
            id:
              disqualifier.id,

            enabled:
              disqualifier.enabled
              ?? true,

            name:
              disqualifier.name,

            description:
              disqualifier.description,

            path:
              disqualifier.path,

            valueKind:
              disqualifier.valueKind,

            target: {
              comparator:
                disqualifier
                  .comparator,

              ...(disqualifier.expected
                !== undefined
                ? {
                    expected:
                      disqualifier
                        .expected,
                  }
                : {}),

              expectedValues:
                disqualifier
                  .expectedValues
                ?? [],
            },

            effect:
              disqualifier.effect,

            evidenceIds:
              disqualifier.evidenceIds
              ?? [],

            unknowns:
              disqualifier.unknowns
              ?? [],

            labels:
              disqualifier.labels
              ?? [],
          }),
        ),

      aggregation: {
        mode:
          input.aggregation.mode,

        ...(input.aggregation
          .threshold !== undefined
          ? {
              threshold:
                input.aggregation
                  .threshold,
            }
          : {}),

        ...(input.aggregation
          .quorum !== undefined
          ? {
              quorum:
                input.aggregation
                  .quorum,
            }
          : {}),

        includeOptional:
          input.aggregation
            .includeOptional
          ?? false,
      },

      evidenceIds:
        input.evidenceIds
        ?? [],

      assumptions:
        input.assumptions
        ?? [],

      conditions:
        input.conditions
        ?? [],

      unknowns:
        input.unknowns
        ?? [],

      conflicts:
        input.conflicts
        ?? [],

      labels:
        input.labels
        ?? [],

      attribution:
        input.attribution,

      createdAt:
        input.createdAt,

      ...(input.effectiveAt
        !== undefined
        ? {
            effectiveAt:
              input.effectiveAt,
          }
        : {}),

      ...(input.expiresAt
        !== undefined
        ? {
            expiresAt:
              input.expiresAt,
          }
        : {}),

      supersedes:
        input.supersedes
        ?? [],

      supersededBy:
        input.supersededBy
        ?? [],
    };

  assertEvaluationContract(
    normalized,
  );
}


/**
 * Validate criterion collection.
 */
function validateCriteria(
  value:
    unknown,
): asserts value is readonly EvaluationCriterion[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw evaluationContractError(
      "EMPTY_EVALUATION_CRITERIA",
      "Evaluation contract requires at least one criterion.",
      "evaluationContract.criteria",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const criterion
    of value
  ) {
    validateCriterion(
      criterion,
    );

    identifiers.push(
      criterion.id,
    );
  }

  assertUniqueStrings(
    identifiers,
    "evaluationContract.criteria",
  );

  if (
    !value.some(
      criterion =>
        criterion.status === "active"
        && criterion.required,
    )
  ) {
    throw evaluationContractError(
      "NO_ACTIVE_REQUIRED_CRITERION",
      "Evaluation contract requires at least one active required criterion.",
      "evaluationContract.criteria",
    );
  }
}


/**
 * Validate one criterion.
 */
function validateCriterion(
  value:
    unknown,
): asserts value is EvaluationCriterion {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_CRITERION",
      "Evaluation criterion must be an ordinary object.",
      "evaluationContract.criteria",
    );
  }

  validateStructuralName(
    value.id,
    "evaluationContract.criteria.id",
  );

  if (
    !isEvaluationCriterionStatus(
      value.status,
    )
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_CRITERION_STATUS",
      "Evaluation criterion has an unsupported status.",
      "evaluationContract.criteria.status",
    );
  }

  validateRequiredString(
    value.name,
    "evaluationContract.criteria.name",
  );

  validateRequiredString(
    value.description,
    "evaluationContract.criteria.description",
  );

  validateRequiredString(
    value.path,
    "evaluationContract.criteria.path",
  );

  if (
    !isEvaluationValueKind(
      value.valueKind,
    )
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_VALUE_KIND",
      "Evaluation criterion has an unsupported value kind.",
      "evaluationContract.criteria.valueKind",
    );
  }

  validateTarget(
    value.target,
    value.valueKind as
      EvaluationValueKind,
    "evaluationContract.criteria.target",
  );

  if (
    typeof value.required
    !== "boolean"
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_CRITERION",
      "Evaluation criterion required flag must be boolean.",
      "evaluationContract.criteria.required",
    );
  }

  validateWeight(
    value.weight,
    "evaluationContract.criteria.weight",
  );

  if (
    !isEvaluationMissingEvidencePolicy(
      value.missingEvidence,
    )
  ) {
    throw evaluationContractError(
      "INVALID_MISSING_EVIDENCE_POLICY",
      "Evaluation criterion has an unsupported missing-evidence policy.",
      "evaluationContract.criteria.missingEvidence",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "evaluationContract.criteria.evidenceIds",
  );

  validateStringCollection(
    value.assumptions,
    "evaluationContract.criteria.assumptions",
  );

  validateStringCollection(
    value.labels,
    "evaluationContract.criteria.labels",
  );
}


/**
 * Validate disqualifier collection.
 */
function validateDisqualifiers(
  value:
    unknown,
): asserts value is readonly EvaluationDisqualifier[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_DISQUALIFIERS",
      "Evaluation disqualifiers must be an array.",
      "evaluationContract.disqualifiers",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const disqualifier
    of value
  ) {
    validateDisqualifier(
      disqualifier,
    );

    identifiers.push(
      disqualifier.id,
    );
  }

  assertUniqueStrings(
    identifiers,
    "evaluationContract.disqualifiers",
  );
}


/**
 * Validate one disqualifier.
 */
function validateDisqualifier(
  value:
    unknown,
): asserts value is EvaluationDisqualifier {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_DISQUALIFIER",
      "Evaluation disqualifier must be an ordinary object.",
      "evaluationContract.disqualifiers",
    );
  }

  validateStructuralName(
    value.id,
    "evaluationContract.disqualifiers.id",
  );

  if (
    typeof value.enabled
    !== "boolean"
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_DISQUALIFIER",
      "Evaluation disqualifier enabled flag must be boolean.",
      "evaluationContract.disqualifiers.enabled",
    );
  }

  validateRequiredString(
    value.name,
    "evaluationContract.disqualifiers.name",
  );

  validateRequiredString(
    value.description,
    "evaluationContract.disqualifiers.description",
  );

  validateRequiredString(
    value.path,
    "evaluationContract.disqualifiers.path",
  );

  if (
    !isEvaluationValueKind(
      value.valueKind,
    )
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_VALUE_KIND",
      "Evaluation disqualifier has an unsupported value kind.",
      "evaluationContract.disqualifiers.valueKind",
    );
  }

  validateTarget(
    value.target,
    value.valueKind as
      EvaluationValueKind,
    "evaluationContract.disqualifiers.target",
  );

  if (
    !isEvaluationDisqualifierEffect(
      value.effect,
    )
  ) {
    throw evaluationContractError(
      "INVALID_DISQUALIFIER_EFFECT",
      "Evaluation disqualifier has an unsupported effect.",
      "evaluationContract.disqualifiers.effect",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "evaluationContract.disqualifiers.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "evaluationContract.disqualifiers.unknowns",
  );

  validateStringCollection(
    value.labels,
    "evaluationContract.disqualifiers.labels",
  );
}


/**
 * Validate comparison target.
 */
function validateTarget(
  value:
    unknown,

  valueKind:
    EvaluationValueKind,

  path:
    string,
): asserts value is EvaluationTarget {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_TARGET",
      "Evaluation target must be an ordinary object.",
      path,
    );
  }

  if (
    !isEvaluationComparator(
      value.comparator,
    )
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_COMPARATOR",
      "Evaluation target has an unsupported comparator.",
      `${path}.comparator`,
    );
  }

  if (
    !Array.isArray(
      value.expectedValues,
    )
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_TARGET",
      "Evaluation target expectedValues must be an array.",
      `${path}.expectedValues`,
    );
  }

  const comparator =
    value.comparator as
      EvaluationComparator;

  const presenceComparator =
    comparator === "present"
    || comparator === "absent";

  const setComparator =
    comparator === "one-of"
    || comparator === "none-of";

  const orderedComparator =
    comparator === "greater-than"
    || comparator
    === "greater-than-or-equal"
    || comparator === "less-than"
    || comparator
    === "less-than-or-equal";

  if (
    presenceComparator
  ) {
    if (
      value.expected !== undefined
      || value.expectedValues.length
      > 0
    ) {
      throw evaluationContractError(
        "PRESENCE_COMPARATOR_WITH_TARGET",
        "Presence comparison cannot declare expected values.",
        path,
      );
    }

    return;
  }

  if (
    setComparator
  ) {
    if (
      value.expected !== undefined
      || value.expectedValues.length
      === 0
    ) {
      throw evaluationContractError(
        "INVALID_SET_EVALUATION_TARGET",
        "Set comparison requires nonempty expectedValues and no expected value.",
        path,
      );
    }

    for (
      const item
      of value.expectedValues
    ) {
      validateScalar(
        item,
        valueKind,
        `${path}.expectedValues`,
      );
    }

    assertUniqueScalars(
      value.expectedValues as
        readonly EvaluationScalar[],
      `${path}.expectedValues`,
    );

    return;
  }

  if (
    value.expected === undefined
    || value.expectedValues.length > 0
  ) {
    throw evaluationContractError(
      "INVALID_SINGLE_EVALUATION_TARGET",
      "Single-value comparison requires expected and no expectedValues.",
      path,
    );
  }

  validateScalar(
    value.expected,
    valueKind,
    `${path}.expected`,
  );

  if (
    orderedComparator
    && (
      valueKind !== "number"
      || typeof value.expected
      !== "number"
    )
  ) {
    throw evaluationContractError(
      "NONNUMERIC_ORDERED_EVALUATION",
      "Ordered evaluation comparison requires numeric value kind and target.",
      path,
    );
  }
}


/**
 * Validate aggregation.
 */
function validateAggregation(
  value:
    unknown,

  criteria:
    readonly EvaluationCriterion[],
): asserts value is EvaluationAggregation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_AGGREGATION",
      "Evaluation aggregation must be an ordinary object.",
      "evaluationContract.aggregation",
    );
  }

  if (
    !isEvaluationAggregationMode(
      value.mode,
    )
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_AGGREGATION_MODE",
      "Evaluation contract has an unsupported aggregation mode.",
      "evaluationContract.aggregation.mode",
    );
  }

  if (
    typeof value.includeOptional
    !== "boolean"
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_AGGREGATION",
      "Evaluation aggregation includeOptional flag must be boolean.",
      "evaluationContract.aggregation.includeOptional",
    );
  }

  if (
    value.mode === "threshold"
  ) {
    if (
      typeof value.threshold
      !== "number"
      || !Number.isFinite(
        value.threshold,
      )
      || value.threshold < 0
      || value.threshold > 1
      || value.quorum !== undefined
    ) {
      throw evaluationContractError(
        "INVALID_EVALUATION_THRESHOLD",
        "Threshold aggregation requires a finite threshold in [0, 1] and no quorum.",
        "evaluationContract.aggregation",
      );
    }
  } else if (
    value.mode === "quorum"
  ) {
    const requiredCount =
      criteria.filter(
        criterion =>
          criterion.status === "active"
          && criterion.required,
      ).length;

    if (
      typeof value.quorum
      !== "number"
      || !Number.isSafeInteger(
        value.quorum,
      )
      || value.quorum < 1
      || value.quorum > requiredCount
      || value.threshold !== undefined
    ) {
      throw evaluationContractError(
        "INVALID_EVALUATION_QUORUM",
        "Quorum aggregation requires a positive quorum no greater than active required criteria and no threshold.",
        "evaluationContract.aggregation",
      );
    }
  } else if (
    value.threshold !== undefined
    || value.quorum !== undefined
  ) {
    throw evaluationContractError(
      "UNEXPECTED_EVALUATION_AGGREGATION_VALUE",
      "All and any aggregation cannot declare threshold or quorum.",
      "evaluationContract.aggregation",
    );
  }
}


/**
 * Validate cross-field contract semantics.
 */
function validateContractSemantics(
  contract:
    EvaluationContract,
): void {
  const criterionIds =
    contract.criteria.map(
      criterion =>
        criterion.id,
    );

  const disqualifierIds =
    contract.disqualifiers.map(
      disqualifier =>
        disqualifier.id,
    );

  assertNoOverlap(
    criterionIds,
    disqualifierIds,
    "Criteria and disqualifiers require distinct identifiers.",
    "evaluationContract",
  );

  if (
    contract.supersedes.includes(
      contract.id,
    )
    || contract.supersededBy
      .includes(
        contract.id,
      )
  ) {
    throw evaluationContractError(
      "SELF_SUPERSESSION",
      "An evaluation contract cannot supersede itself.",
      "evaluationContract",
      [
        contract.id,
      ],
    );
  }

  assertNoOverlap(
    contract.supersedes,
    contract.supersededBy,
    "An evaluation contract cannot both supersede and be superseded by the same contract.",
    "evaluationContract",
  );

  if (
    contract.status === "superseded"
    && contract.supersededBy
      .length === 0
  ) {
    throw evaluationContractError(
      "SUPERSEDED_CONTRACT_WITHOUT_SUCCESSOR",
      "A superseded evaluation contract must identify a successor.",
      "evaluationContract.supersededBy",
    );
  }

  if (
    contract.status !== "superseded"
    && contract.supersededBy
      .length > 0
  ) {
    throw evaluationContractError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only a superseded evaluation contract may identify a successor.",
      "evaluationContract.status",
    );
  }

  if (
    contract.effectiveAt
    !== undefined
    && Date.parse(
      contract.effectiveAt,
    ) < Date.parse(
      contract.createdAt,
    )
  ) {
    throw evaluationContractError(
      "CONTRACT_EFFECTIVE_BEFORE_CREATION",
      "Evaluation contract cannot become effective before creation.",
      "evaluationContract.effectiveAt",
    );
  }

  if (
    contract.expiresAt
    !== undefined
    && Date.parse(
      contract.expiresAt,
    ) <= Date.parse(
      contract.effectiveAt
      ?? contract.createdAt,
    )
  ) {
    throw evaluationContractError(
      "INVALID_CONTRACT_EXPIRATION",
      "Evaluation contract expiration must follow its effective boundary.",
      "evaluationContract.expiresAt",
    );
  }
}


/**
 * Validate attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is EvaluationContractAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_ATTRIBUTION",
      "Evaluation contract attribution must be an ordinary object.",
      "evaluationContract.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "evaluationContract.attribution.observerContextId",
  );

  if (
    value.operationId
    !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "evaluationContract.attribution.operationId",
    );
  }

  if (
    value.contextId
    !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "evaluationContract.attribution.contextId",
    );
  }
}


/**
 * Freeze a normalized target.
 */
function freezeTarget(
  input:
    {
      readonly comparator:
        EvaluationComparator;

      readonly expected?:
        EvaluationScalar;

      readonly expectedValues?:
        readonly EvaluationScalar[];
    },
): EvaluationTarget {
  return Object.freeze({
    comparator:
      input.comparator,

    ...(input.expected
      !== undefined
      ? {
          expected:
            input.expected,
        }
      : {}),

    expectedValues:
      Object.freeze([
        ...(input.expectedValues
          ?? []),
      ]),
  });
}


/**
 * Freeze attribution.
 */
function freezeAttribution(
  value:
    EvaluationContractAttribution,
): EvaluationContractAttribution {
  return Object.freeze({
    observerContextId:
      value.observerContextId,

    ...(value.operationId
      !== undefined
      ? {
          operationId:
            value.operationId,
        }
      : {}),

    ...(value.contextId
      !== undefined
      ? {
          contextId:
            value.contextId,
        }
      : {}),
  });
}


/**
 * Evaluation-contract structural failure vocabulary.
 *
 * These errors represent malformed declaration structure.
 *
 * They do NOT mean:
 *
 *   - a candidate failed evaluation;
 *   - a disqualifier matched;
 *   - authority was denied;
 *   - execution was denied;
 *   - evidence is false;
 *   - an evaluation was inconclusive.
 */
export type EvaluationContractErrorCode =
  | "INVALID_EVALUATION_CONTRACT_INPUT"
  | "INVALID_EVALUATION_CONTRACT"
  | "INVALID_EVALUATION_CONTRACT_TYPE"
  | "INVALID_EVALUATION_CONTRACT_STATUS"
  | "EMPTY_EVALUATION_CRITERIA"
  | "NO_ACTIVE_REQUIRED_CRITERION"
  | "INVALID_EVALUATION_CRITERION"
  | "INVALID_EVALUATION_CRITERION_STATUS"
  | "INVALID_EVALUATION_DISQUALIFIERS"
  | "INVALID_EVALUATION_DISQUALIFIER"
  | "INVALID_DISQUALIFIER_EFFECT"
  | "INVALID_EVALUATION_VALUE_KIND"
  | "INVALID_EVALUATION_TARGET"
  | "INVALID_EVALUATION_COMPARATOR"
  | "PRESENCE_COMPARATOR_WITH_TARGET"
  | "INVALID_SET_EVALUATION_TARGET"
  | "INVALID_SINGLE_EVALUATION_TARGET"
  | "NONNUMERIC_ORDERED_EVALUATION"
  | "INVALID_MISSING_EVIDENCE_POLICY"
  | "INVALID_EVALUATION_WEIGHT"
  | "INVALID_EVALUATION_AGGREGATION"
  | "INVALID_EVALUATION_AGGREGATION_MODE"
  | "INVALID_EVALUATION_THRESHOLD"
  | "INVALID_EVALUATION_QUORUM"
  | "UNEXPECTED_EVALUATION_AGGREGATION_VALUE"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_CONTRACT_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "CONTRACT_EFFECTIVE_BEFORE_CREATION"
  | "INVALID_CONTRACT_EXPIRATION"
  | "INVALID_EVALUATION_ATTRIBUTION"
  | "INVALID_EVALUATION_VERSION"
  | "INVALID_EVALUATION_SCALAR"
  | "INVALID_EVALUATION_TIMESTAMP"
  | "INVALID_EVALUATION_VALUE"
  | "DUPLICATE_EVALUATION_VALUE"
  | "OVERLAPPING_EVALUATION_VALUES";


export interface EvaluationContractErrorOptions {
  readonly code:
    EvaluationContractErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  readonly cause?:
    unknown;
}


/**
 * Canonical evaluation-contract structural failure.
 */
export class EvaluationContractError
  extends Error {

  readonly code:
    EvaluationContractErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      EvaluationContractErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "EvaluationContractError";

    this.code =
      options.code;

    if (
      options.path !== undefined
    ) {
      this.path =
        options.path;
    }

    if (
      options.identifiers
      !== undefined
    ) {
      this.identifiers =
        Object.freeze([
          ...options.identifiers,
        ]);
    }

    if (
      options.cause !== undefined
    ) {
      this.cause =
        options.cause;
    }
  }
}


/**
 * Construct a bounded evaluation-contract error.
 */
function evaluationContractError(
  code:
    EvaluationContractErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): EvaluationContractError {
  return new EvaluationContractError({
    code,
    message,

    ...(path !== undefined
      ? {
          path,
        }
      : {}),

    ...(identifiers !== undefined
      ? {
          identifiers:
            Object.freeze([
              ...identifiers,
            ]),
        }
      : {}),
  });
}


/**
 * Validate a semantic-version-like identifier.
 *
 * Version remains a contract label rather than a package-manager
 * dependency. Pre-release and build suffixes are admitted.
 */
function validateVersion(
  value:
    unknown,
): asserts value is string {
  validateRequiredString(
    value,
    "evaluationContract.version",
  );

  if (
    !/^[0-9]+\.[0-9]+\.[0-9]+(?:-[A-Za-z0-9.-]+)?(?:\+[A-Za-z0-9.-]+)?$/.test(
      value,
    )
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_VERSION",
      "Evaluation contract version must use semantic version structure.",
      "evaluationContract.version",
    );
  }
}


/**
 * Validate a criterion or disqualifier weight.
 */
function validateWeight(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isFinite(
      value,
    )
    || value < 0
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_WEIGHT",
      `${path} must be finite and non-negative.`,
      path,
    );
  }
}


/**
 * Validate scalar against declared value kind.
 */
function validateScalar(
  value:
    unknown,

  kind:
    EvaluationValueKind,

  path:
    string,
): asserts value is EvaluationScalar {
  if (
    typeof value !== "string"
    && typeof value !== "number"
    && typeof value !== "boolean"
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_SCALAR",
      `${path} must be a string, finite number, or boolean.`,
      path,
    );
  }

  if (
    typeof value === "number"
    && !Number.isFinite(
      value,
    )
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_SCALAR",
      `${path} must be finite.`,
      path,
    );
  }

  if (
    typeof value === "string"
    && value.trim().length === 0
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_SCALAR",
      `${path} cannot be empty.`,
      path,
    );
  }

  const valid =
    kind === "boolean"
      ? typeof value === "boolean"
      : kind === "number"
        ? typeof value === "number"
        : typeof value === "string";

  if (
    !valid
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_SCALAR",
      `${path} does not match declared value kind "${kind}".`,
      path,
    );
  }
}


/**
 * Validate structural-name syntax.
 */
function validateStructuralName(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  validateRequiredString(
    value,
    path,
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw evaluationContractError(
      "INVALID_EVALUATION_VALUE",
      `${path} contains unsupported characters.`,
      path,
    );
  }
}


/**
 * Validate a string collection.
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
    throw evaluationContractError(
      "INVALID_EVALUATION_VALUE",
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


/**
 * Validate a required string.
 */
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
    throw evaluationContractError(
      "INVALID_EVALUATION_VALUE",
      `${path} cannot be empty.`,
      path,
    );
  }
}


/**
 * Validate timestamp.
 */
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
    throw evaluationContractError(
      "INVALID_EVALUATION_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


/**
 * Ensure string identifiers are unique.
 */
function assertUniqueStrings(
  values:
    readonly string[],

  path:
    string,
): void {
  const duplicates =
    duplicateValues(
      values,
    );

  if (
    duplicates.length > 0
  ) {
    throw evaluationContractError(
      "DUPLICATE_EVALUATION_VALUE",
      `${path} contains duplicate values.`,
      path,
      duplicates,
    );
  }
}


/**
 * Ensure scalar values are unique without coercion.
 */
function assertUniqueScalars(
  values:
    readonly EvaluationScalar[],

  path:
    string,
): void {
  const keys =
    values.map(
      value =>
        `${typeof value}:${String(
          value,
        )}`,
    );

  assertUniqueStrings(
    keys,
    path,
  );
}


/**
 * Ensure collections do not overlap.
 */
function assertNoOverlap(
  first:
    readonly string[],

  second:
    readonly string[],

  message:
    string,

  path:
    string,
): void {
  const secondSet =
    new Set(
      second,
    );

  const overlap =
    [
      ...new Set(
        first.filter(
          identifier =>
            secondSet.has(
              identifier,
            ),
        ),
      ),
    ];

  if (
    overlap.length > 0
  ) {
    throw evaluationContractError(
      "OVERLAPPING_EVALUATION_VALUES",
      message,
      path,
      overlap,
    );
  }
}


/**
 * Return duplicates while preserving first duplicate order.
 */
function duplicateValues(
  values:
    readonly string[],
): readonly string[] {
  const seen =
    new Set<string>();

  const duplicates:
    string[] = [];

  for (
    const value
    of values
  ) {
    if (
      seen.has(
        value,
      )
      && !duplicates.includes(
        value,
      )
    ) {
      duplicates.push(
        value,
      );
    }

    seen.add(
      value,
    );
  }

  return duplicates;
}


/**
 * Return immutable de-duplicated strings.
 */
function uniqueStrings(
  values:
    readonly string[],
): readonly string[] {
  return Object.freeze([
    ...new Set(
      values,
    ),
  ]);
}


/**
 * Copy and freeze validated strings.
 */
function frozenStrings(
  values:
    readonly string[],
): readonly string[] {
  return Object.freeze([
    ...values,
  ]);
}


/**
 * Generic tuple-membership guard.
 */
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
      vocabulary as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Test for an ordinary structural object.
 */
function isOrdinaryRecord(
  value:
    unknown,
): value is Record<
  string,
  unknown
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


/**
 * Freeze ordinary contract-owned values.
 */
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
