/**
 * NIMMS / OpenLoop OpenRisk
 * Canonical risk classification.
 *
 * A RiskClassification records an explicit operational-risk assessment
 * for one bounded subject under one declared policy.
 *
 * It describes:
 *
 *   - the subject being classified;
 *   - one overall risk level;
 *   - explicit risk factors;
 *   - affected operational domains;
 *   - likelihood and impact bands;
 *   - evidence, unknowns, and conflicts;
 *   - policy and observer attribution;
 *   - temporal validity;
 *   - non-destructive supersession.
 *
 * It does NOT:
 *
 *   - perform SAI structural reasoning;
 *   - replace consequence classification;
 *   - propagate risk to related structures;
 *   - escalate a classification;
 *   - decide whether execution may proceed;
 *   - grant authority;
 *   - replace IAM;
 *   - prove an event will occur;
 *   - treat classification as probability;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   risk classification != consequence classification
 *   risk level          != probability
 *   likelihood band     != calibrated probability
 *   impact band         != consequence truth
 *   classified          != gated
 *   low risk            != safe
 *   high risk           != prohibited
 *   risk accepted       != authority granted
 *   risk unknown        != risk absent
 *   superseded          != erased
 */


/**
 * Structural discriminator.
 */
export const RISK_CLASSIFICATION_TYPE =
  "openloop-risk-classification" as const;


/**
 * Stable risk-classification identity.
 */
export type RiskClassificationId =
  string;


/**
 * Classification lifecycle.
 *
 * `draft`
 *     Classification is inspectable but not yet active.
 *
 * `active`
 *     Classification may participate in current OpenRisk evaluation.
 *
 * `expired`
 *     Classification lies outside its declared validity interval.
 *
 * `superseded`
 *     A later classification replaced this representation.
 *
 * `retired`
 *     Classification was intentionally withdrawn from current use.
 *
 * `historical`
 *     Classification remains as attributable history.
 */
export const RISK_CLASSIFICATION_STATUSES =
  Object.freeze([
    "draft",
    "active",
    "expired",
    "superseded",
    "retired",
    "historical",
  ] as const);


export type RiskClassificationStatus =
  typeof RISK_CLASSIFICATION_STATUSES[number];


/**
 * Canonical OpenRisk levels.
 *
 * Levels are ordinal operational classifications. They are NOT:
 *
 *   - probabilities;
 *   - SAI epistemic states;
 *   - consequence classes;
 *   - execution decisions.
 */
export const RISK_LEVELS =
  Object.freeze([
    "minimal",
    "low",
    "moderate",
    "high",
    "critical",
    "unknown",
  ] as const);


export type RiskLevel =
  typeof RISK_LEVELS[number];


/**
 * Ordinal likelihood bands.
 *
 * These remain qualitative unless a policy explicitly associates them
 * with calibrated external probabilities.
 */
export const RISK_LIKELIHOOD_BANDS =
  Object.freeze([
    "rare",
    "unlikely",
    "possible",
    "likely",
    "almost-certain",
    "unknown",
  ] as const);


export type RiskLikelihoodBand =
  typeof RISK_LIKELIHOOD_BANDS[number];


/**
 * Ordinal impact bands.
 *
 * Impact is operational risk impact rather than SAI consequence
 * classification.
 */
export const RISK_IMPACT_BANDS =
  Object.freeze([
    "negligible",
    "minor",
    "moderate",
    "major",
    "severe",
    "unknown",
  ] as const);


export type RiskImpactBand =
  typeof RISK_IMPACT_BANDS[number];


/**
 * Direction of a risk factor.
 *
 * `increases`
 *     Factor contributes additional operational risk.
 *
 * `reduces`
 *     Factor is an explicit mitigating factor.
 *
 * `neutral`
 *     Factor is relevant but does not alter the declared level.
 *
 * `unknown`
 *     Direction cannot currently be determined.
 */
export const RISK_FACTOR_DIRECTIONS =
  Object.freeze([
    "increases",
    "reduces",
    "neutral",
    "unknown",
  ] as const);


export type RiskFactorDirection =
  typeof RISK_FACTOR_DIRECTIONS[number];


/**
 * Operational domains affected by OpenRisk.
 *
 * These domains are intentionally broad. Application-specific detail
 * belongs in factor and subject metadata rather than an ever-growing
 * universal enum.
 */
export const RISK_DOMAINS =
  Object.freeze([
    "availability",
    "confidentiality",
    "integrity",
    "identity",
    "authority",
    "privacy",
    "financial",
    "legal",
    "regulatory",
    "safety",
    "reputation",
    "operations",
    "infrastructure",
    "data",
    "model",
    "external",
    "unknown",
  ] as const);


export type RiskDomain =
  typeof RISK_DOMAINS[number];


/**
 * Subject kinds admitted by OpenRisk classification.
 *
 * A subject is referenced rather than embedded.
 */
export const RISK_SUBJECT_KINDS =
  Object.freeze([
    "operation",
    "request",
    "record",
    "candidate",
    "transition",
    "branch",
    "resource",
    "identity",
    "authority",
    "delegation",
    "model",
    "service",
    "external",
  ] as const);


export type RiskSubjectKind =
  typeof RISK_SUBJECT_KINDS[number];


/**
 * Subject receiving the classification.
 */
export interface RiskSubject {
  readonly id:
    string;

  readonly kind:
    RiskSubjectKind;

  /**
   * Optional human- or system-readable source reference.
   *
   * This module does not dereference it.
   */
  readonly reference?:
    string;
}


/**
 * One affected operational domain.
 */
export interface RiskDomainAssessment {
  readonly domain:
    RiskDomain;

  readonly level:
    RiskLevel;

  readonly likelihood:
    RiskLikelihoodBand;

  readonly impact:
    RiskImpactBand;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Input accepted for one domain assessment.
 */
export interface CreateRiskDomainAssessmentInput {
  readonly domain:
    RiskDomain;

  readonly level:
    RiskLevel;

  readonly likelihood:
    RiskLikelihoodBand;

  readonly impact:
    RiskImpactBand;

  readonly evidenceIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];
}


/**
 * One explicit risk factor.
 *
 * Factors explain why a level was declared. They do not independently
 * determine gating.
 */
export interface RiskFactor {
  readonly id:
    string;

  readonly name:
    string;

  readonly description:
    string;

  readonly direction:
    RiskFactorDirection;

  readonly level:
    RiskLevel;

  readonly likelihood:
    RiskLikelihoodBand;

  readonly impact:
    RiskImpactBand;

  readonly domains:
    readonly RiskDomain[];

  readonly evidenceIds:
    readonly string[];

  readonly assumptions:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Input accepted for one risk factor.
 */
export interface CreateRiskFactorInput {
  readonly id:
    string;

  readonly name:
    string;

  readonly description:
    string;

  readonly direction:
    RiskFactorDirection;

  readonly level:
    RiskLevel;

  readonly likelihood:
    RiskLikelihoodBand;

  readonly impact:
    RiskImpactBand;

  readonly domains:
    readonly RiskDomain[];

  readonly evidenceIds?:
    readonly string[];

  readonly assumptions?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];
}


/**
 * Classification policy attribution.
 *
 * Policy identity is recorded explicitly so a classification cannot be
 * mistaken for a timeless universal judgment.
 */
export interface RiskClassificationPolicy {
  readonly id:
    string;

  readonly version:
    string;

  readonly reference?:
    string;
}


/**
 * Classification attribution.
 */
export interface RiskClassificationAttribution {
  readonly observerContextId:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;

  readonly providerId?:
    string;
}


/**
 * Canonical immutable risk classification.
 */
export interface RiskClassification {
  readonly id:
    RiskClassificationId;

  readonly type:
    typeof RISK_CLASSIFICATION_TYPE;

  readonly status:
    RiskClassificationStatus;

  readonly subject:
    RiskSubject;

  readonly level:
    RiskLevel;

  readonly likelihood:
    RiskLikelihoodBand;

  readonly impact:
    RiskImpactBand;

  readonly domains:
    readonly RiskDomainAssessment[];

  readonly factors:
    readonly RiskFactor[];

  readonly policy:
    RiskClassificationPolicy;

  readonly rationale:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly assumptions:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly labels:
    readonly string[];

  readonly attribution:
    RiskClassificationAttribution;

  readonly classifiedAt:
    string;

  readonly validUntil?:
    string;

  readonly supersedes:
    readonly RiskClassificationId[];

  readonly supersededBy:
    readonly RiskClassificationId[];
}


/**
 * Input accepted by createRiskClassification().
 */
export interface CreateRiskClassificationInput {
  readonly id:
    RiskClassificationId;

  readonly status?:
    RiskClassificationStatus;

  readonly subject:
    RiskSubject;

  readonly level:
    RiskLevel;

  readonly likelihood:
    RiskLikelihoodBand;

  readonly impact:
    RiskImpactBand;

  readonly domains:
    readonly CreateRiskDomainAssessmentInput[];

  readonly factors?:
    readonly CreateRiskFactorInput[];

  readonly policy:
    RiskClassificationPolicy;

  readonly rationale:
    string;

  readonly evidenceIds?:
    readonly string[];

  readonly assumptions?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];

  readonly labels?:
    readonly string[];

  readonly attribution:
    RiskClassificationAttribution;

  readonly classifiedAt:
    string;

  readonly validUntil?:
    string;

  readonly supersedes?:
    readonly RiskClassificationId[];

  readonly supersededBy?:
    readonly RiskClassificationId[];
}


/**
 * Create one canonical immutable OpenRisk classification.
 *
 * The factory preserves a classification supplied by an explicit
 * classifier or policy implementation. It does not infer the risk level
 * from factors.
 *
 * That separation is deliberate:
 *
 *   factors
 *       explain / support classification
 *
 *   classification
 *       remains explicitly attributable to policy
 */
export function createRiskClassification(
  input:
    CreateRiskClassificationInput,
): RiskClassification {
  validateCreateInput(
    input,
  );

  const domains =
    Object.freeze(
      input.domains.map(
        domain =>
          Object.freeze({
            domain:
              domain.domain,

            level:
              domain.level,

            likelihood:
              domain.likelihood,

            impact:
              domain.impact,

            evidenceIds:
              frozenStrings(
                domain.evidenceIds
                ?? [],
              ),

            unknowns:
              frozenStrings(
                domain.unknowns
                ?? [],
              ),

            conflicts:
              frozenStrings(
                domain.conflicts
                ?? [],
              ),
          }),
      ),
    );

  const factors =
    Object.freeze(
      (
        input.factors
        ?? []
      ).map(
        factor =>
          Object.freeze({
            id:
              factor.id,

            name:
              factor.name,

            description:
              factor.description,

            direction:
              factor.direction,

            level:
              factor.level,

            likelihood:
              factor.likelihood,

            impact:
              factor.impact,

            domains:
              Object.freeze([
                ...factor.domains,
              ]),

            evidenceIds:
              frozenStrings(
                factor.evidenceIds
                ?? [],
              ),

            assumptions:
              frozenStrings(
                factor.assumptions
                ?? [],
              ),

            unknowns:
              frozenStrings(
                factor.unknowns
                ?? [],
              ),

            conflicts:
              frozenStrings(
                factor.conflicts
                ?? [],
              ),
          }),
      ),
    );

  const classification:
    RiskClassification = {
      id:
        input.id,

      type:
        RISK_CLASSIFICATION_TYPE,

      status:
        input.status
        ?? "draft",

      subject:
        Object.freeze({
          id:
            input.subject.id,

          kind:
            input.subject.kind,

          ...(input.subject.reference
            !== undefined
            ? {
                reference:
                  input.subject
                    .reference,
              }
            : {}),
        }),

      level:
        input.level,

      likelihood:
        input.likelihood,

      impact:
        input.impact,

      domains,

      factors,

      policy:
        Object.freeze({
          id:
            input.policy.id,

          version:
            input.policy.version,

          ...(input.policy.reference
            !== undefined
            ? {
                reference:
                  input.policy.reference,
              }
            : {}),
        }),

      rationale:
        input.rationale,

      evidenceIds:
        uniqueStrings([
          ...(input.evidenceIds
            ?? []),

          ...domains.flatMap(
            domain =>
              domain.evidenceIds,
          ),

          ...factors.flatMap(
            factor =>
              factor.evidenceIds,
          ),
        ]),

      assumptions:
        uniqueStrings([
          ...(input.assumptions
            ?? []),

          ...factors.flatMap(
            factor =>
              factor.assumptions,
          ),
        ]),

      unknowns:
        uniqueStrings([
          ...(input.unknowns
            ?? []),

          ...domains.flatMap(
            domain =>
              domain.unknowns,
          ),

          ...factors.flatMap(
            factor =>
              factor.unknowns,
          ),
        ]),

      conflicts:
        uniqueStrings([
          ...(input.conflicts
            ?? []),

          ...domains.flatMap(
            domain =>
              domain.conflicts,
          ),

          ...factors.flatMap(
            factor =>
              factor.conflicts,
          ),
        ]),

      labels:
        frozenStrings(
          input.labels
          ?? [],
        ),

      attribution:
        freezeAttribution(
          input.attribution,
        ),

      classifiedAt:
        input.classifiedAt,

      ...(input.validUntil
        !== undefined
        ? {
            validUntil:
              input.validUntil,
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

  assertRiskClassification(
    classification,
  );

  return deepFreeze(
    classification,
  );
}


/**
 * Validate a classification crossing provider, repository, transport,
 * composition, or test boundaries.
 */
export function assertRiskClassification(
  value:
    unknown,
): asserts value is RiskClassification {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw riskClassificationError(
      "INVALID_RISK_CLASSIFICATION",
      "Risk classification must be an ordinary object.",
    );
  }

  if (
    value.type
    !== RISK_CLASSIFICATION_TYPE
  ) {
    throw riskClassificationError(
      "INVALID_RISK_CLASSIFICATION_TYPE",
      "Risk classification has an invalid type discriminator.",
      "riskClassification.type",
    );
  }

  validateRequiredString(
    value.id,
    "riskClassification.id",
  );

  if (
    !isRiskClassificationStatus(
      value.status,
    )
  ) {
    throw riskClassificationError(
      "INVALID_RISK_CLASSIFICATION_STATUS",
      "Risk classification has an unsupported lifecycle status.",
      "riskClassification.status",
    );
  }

  validateSubject(
    value.subject,
  );

  if (
    !isRiskLevel(
      value.level,
    )
  ) {
    throw riskClassificationError(
      "INVALID_RISK_LEVEL",
      "Risk classification has an unsupported level.",
      "riskClassification.level",
    );
  }

  if (
    !isRiskLikelihoodBand(
      value.likelihood,
    )
  ) {
    throw riskClassificationError(
      "INVALID_RISK_LIKELIHOOD",
      "Risk classification has an unsupported likelihood band.",
      "riskClassification.likelihood",
    );
  }

  if (
    !isRiskImpactBand(
      value.impact,
    )
  ) {
    throw riskClassificationError(
      "INVALID_RISK_IMPACT",
      "Risk classification has an unsupported impact band.",
      "riskClassification.impact",
    );
  }

  validateDomainAssessments(
    value.domains,
  );

  validateFactors(
    value.factors,
  );

  validatePolicy(
    value.policy,
  );

  validateRequiredString(
    value.rationale,
    "riskClassification.rationale",
  );

  validateStringCollection(
    value.evidenceIds,
    "riskClassification.evidenceIds",
  );

  validateStringCollection(
    value.assumptions,
    "riskClassification.assumptions",
  );

  validateStringCollection(
    value.unknowns,
    "riskClassification.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "riskClassification.conflicts",
  );

  validateStringCollection(
    value.labels,
    "riskClassification.labels",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.classifiedAt,
    "riskClassification.classifiedAt",
  );

  if (
    value.validUntil !== undefined
  ) {
    validateTimestamp(
      value.validUntil,
      "riskClassification.validUntil",
    );
  }

  validateStringCollection(
    value.supersedes,
    "riskClassification.supersedes",
  );

  validateStringCollection(
    value.supersededBy,
    "riskClassification.supersededBy",
  );

  validateClassificationSemantics(
    value as unknown as
      RiskClassification,
  );
}


/**
 * Non-throwing classification guard.
 */
export function isRiskClassification(
  value:
    unknown,
): value is RiskClassification {
  try {
    assertRiskClassification(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Runtime vocabulary guards.
 */
export function isRiskClassificationStatus(
  value:
    unknown,
): value is RiskClassificationStatus {
  return includesString(
    RISK_CLASSIFICATION_STATUSES,
    value,
  );
}


export function isRiskLevel(
  value:
    unknown,
): value is RiskLevel {
  return includesString(
    RISK_LEVELS,
    value,
  );
}


export function isRiskLikelihoodBand(
  value:
    unknown,
): value is RiskLikelihoodBand {
  return includesString(
    RISK_LIKELIHOOD_BANDS,
    value,
  );
}


export function isRiskImpactBand(
  value:
    unknown,
): value is RiskImpactBand {
  return includesString(
    RISK_IMPACT_BANDS,
    value,
  );
}


export function isRiskFactorDirection(
  value:
    unknown,
): value is RiskFactorDirection {
  return includesString(
    RISK_FACTOR_DIRECTIONS,
    value,
  );
}


export function isRiskDomain(
  value:
    unknown,
): value is RiskDomain {
  return includesString(
    RISK_DOMAINS,
    value,
  );
}


export function isRiskSubjectKind(
  value:
    unknown,
): value is RiskSubjectKind {
  return includesString(
    RISK_SUBJECT_KINDS,
    value,
  );
}


/**
 * Return whether a classification is current at one timestamp.
 *
 * Current means lifecycle + validity interval only.
 *
 * It does not mean the classification is correct, sufficient, accepted,
 * or suitable for execution.
 */
export function isRiskClassificationCurrent(
  classification:
    RiskClassification,

  at:
    string,
): boolean {
  assertRiskClassification(
    classification,
  );

  validateTimestamp(
    at,
    "risk evaluation time",
  );

  if (
    classification.status !== "active"
  ) {
    return false;
  }

  const time =
    Date.parse(
      at,
    );

  return (
    time >= Date.parse(
      classification.classifiedAt,
    )
    && (
      classification.validUntil
      === undefined
      || time < Date.parse(
        classification.validUntil,
      )
    )
  );
}


/**
 * Return one domain assessment.
 */
export function getRiskDomainAssessment(
  classification:
    RiskClassification,

  domain:
    RiskDomain,
): RiskDomainAssessment
  | undefined {
  assertRiskClassification(
    classification,
  );

  if (
    !isRiskDomain(
      domain,
    )
  ) {
    return undefined;
  }

  return classification.domains
    .find(
      assessment =>
        assessment.domain === domain,
    );
}


/**
 * Return all factors affecting one domain.
 */
export function getRiskFactorsForDomain(
  classification:
    RiskClassification,

  domain:
    RiskDomain,
): readonly RiskFactor[] {
  assertRiskClassification(
    classification,
  );

  if (
    !isRiskDomain(
      domain,
    )
  ) {
    return Object.freeze([]);
  }

  return Object.freeze(
    classification.factors
      .filter(
        factor =>
          factor.domains.includes(
            domain,
          ),
      ),
  );
}


/**
 * Return whether unresolved structure remains.
 */
export function hasUnresolvedRiskClassification(
  classification:
    RiskClassification,
): boolean {
  assertRiskClassification(
    classification,
  );

  return (
    classification.level === "unknown"
    || classification.likelihood
      === "unknown"
    || classification.impact
      === "unknown"
    || classification.unknowns.length
      > 0
    || classification.conflicts.length
      > 0
  );
}


/**
 * Compare two known ordinal risk levels.
 *
 * Unknown is intentionally incomparable and returns undefined.
 */
export function compareRiskLevels(
  first:
    RiskLevel,

  second:
    RiskLevel,
):
  | -1
  | 0
  | 1
  | undefined {
  if (
    !isRiskLevel(
      first,
    )
    || !isRiskLevel(
      second,
    )
  ) {
    return undefined;
  }

  if (
    first === "unknown"
    || second === "unknown"
  ) {
    return undefined;
  }

  const order:
    readonly RiskLevel[] =
    [
      "minimal",
      "low",
      "moderate",
      "high",
      "critical",
    ];

  const left =
    order.indexOf(
      first,
    );

  const right =
    order.indexOf(
      second,
    );

  if (
    left === right
  ) {
    return 0;
  }

  return left > right
    ? 1
    : -1;
}


/**
 * Return the maximum known level.
 *
 * If either input is unknown, the result remains unknown rather than
 * silently selecting the known value.
 */
export function maximumRiskLevel(
  first:
    RiskLevel,

  second:
    RiskLevel,
): RiskLevel {
  if (
    first === "unknown"
    || second === "unknown"
  ) {
    return "unknown";
  }

  const comparison =
    compareRiskLevels(
      first,
      second,
    );

  if (
    comparison === undefined
  ) {
    return "unknown";
  }

  return comparison >= 0
    ? first
    : second;
}


/**
 * Validate factory input.
 */
function validateCreateInput(
  input:
    CreateRiskClassificationInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw riskClassificationError(
      "INVALID_RISK_CLASSIFICATION_INPUT",
      "Risk classification input must be an ordinary object.",
    );
  }

  const normalized:
    RiskClassification = {
      id:
        input.id,

      type:
        RISK_CLASSIFICATION_TYPE,

      status:
        input.status
        ?? "draft",

      subject:
        input.subject,

      level:
        input.level,

      likelihood:
        input.likelihood,

      impact:
        input.impact,

      domains:
        input.domains.map(
          domain => ({
            domain:
              domain.domain,

            level:
              domain.level,

            likelihood:
              domain.likelihood,

            impact:
              domain.impact,

            evidenceIds:
              domain.evidenceIds
              ?? [],

            unknowns:
              domain.unknowns
              ?? [],

            conflicts:
              domain.conflicts
              ?? [],
          }),
        ),

      factors:
        (
          input.factors
          ?? []
        ).map(
          factor => ({
            id:
              factor.id,

            name:
              factor.name,

            description:
              factor.description,

            direction:
              factor.direction,

            level:
              factor.level,

            likelihood:
              factor.likelihood,

            impact:
              factor.impact,

            domains:
              factor.domains,

            evidenceIds:
              factor.evidenceIds
              ?? [],

            assumptions:
              factor.assumptions
              ?? [],

            unknowns:
              factor.unknowns
              ?? [],

            conflicts:
              factor.conflicts
              ?? [],
          }),
        ),

      policy:
        input.policy,

      rationale:
        input.rationale,

      evidenceIds:
        input.evidenceIds
        ?? [],

      assumptions:
        input.assumptions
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

      classifiedAt:
        input.classifiedAt,

      ...(input.validUntil
        !== undefined
        ? {
            validUntil:
              input.validUntil,
          }
        : {}),

      supersedes:
        input.supersedes
        ?? [],

      supersededBy:
        input.supersededBy
        ?? [],
    };

  assertRiskClassification(
    normalized,
  );
}


/**
 * Validate subject.
 */
function validateSubject(
  value:
    unknown,
): asserts value is RiskSubject {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw riskClassificationError(
      "INVALID_RISK_SUBJECT",
      "Risk subject must be an ordinary object.",
      "riskClassification.subject",
    );
  }

  validateRequiredString(
    value.id,
    "riskClassification.subject.id",
  );

  if (
    !isRiskSubjectKind(
      value.kind,
    )
  ) {
    throw riskClassificationError(
      "INVALID_RISK_SUBJECT_KIND",
      "Risk subject has an unsupported kind.",
      "riskClassification.subject.kind",
    );
  }

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "riskClassification.subject.reference",
    );
  }
}


/**
 * Validate domain assessments.
 */
function validateDomainAssessments(
  value:
    unknown,
): asserts value is readonly RiskDomainAssessment[] {
  if (
    !Array.isArray(
      value,
    )
    || value.length === 0
  ) {
    throw riskClassificationError(
      "EMPTY_RISK_DOMAINS",
      "Risk classification requires at least one domain assessment.",
      "riskClassification.domains",
    );
  }

  const domains:
    string[] = [];

  for (
    const assessment
    of value
  ) {
    if (
      !isOrdinaryRecord(
        assessment,
      )
    ) {
      throw riskClassificationError(
        "INVALID_RISK_DOMAIN_ASSESSMENT",
        "Risk domain assessment must be an ordinary object.",
        "riskClassification.domains",
      );
    }

    if (
      !isRiskDomain(
        assessment.domain,
      )
    ) {
      throw riskClassificationError(
        "INVALID_RISK_DOMAIN",
        "Risk domain assessment contains an unsupported domain.",
        "riskClassification.domains.domain",
      );
    }

    if (
      !isRiskLevel(
        assessment.level,
      )
    ) {
      throw riskClassificationError(
        "INVALID_RISK_LEVEL",
        "Risk domain assessment contains an unsupported level.",
        "riskClassification.domains.level",
      );
    }

    if (
      !isRiskLikelihoodBand(
        assessment.likelihood,
      )
    ) {
      throw riskClassificationError(
        "INVALID_RISK_LIKELIHOOD",
        "Risk domain assessment contains an unsupported likelihood band.",
        "riskClassification.domains.likelihood",
      );
    }

    if (
      !isRiskImpactBand(
        assessment.impact,
      )
    ) {
      throw riskClassificationError(
        "INVALID_RISK_IMPACT",
        "Risk domain assessment contains an unsupported impact band.",
        "riskClassification.domains.impact",
      );
    }

    validateStringCollection(
      assessment.evidenceIds,
      "riskClassification.domains.evidenceIds",
    );

    validateStringCollection(
      assessment.unknowns,
      "riskClassification.domains.unknowns",
    );

    validateStringCollection(
      assessment.conflicts,
      "riskClassification.domains.conflicts",
    );

    validateRiskTuple(
      assessment.level as RiskLevel,
      assessment.likelihood as
        RiskLikelihoodBand,
      assessment.impact as
        RiskImpactBand,
      assessment.unknowns as
        readonly string[],
      assessment.conflicts as
        readonly string[],
      "riskClassification.domains",
    );

    domains.push(
      assessment.domain as string,
    );
  }

  assertUniqueStrings(
    domains,
    "riskClassification.domains",
  );
}


/**
 * Validate risk factors.
 */
function validateFactors(
  value:
    unknown,
): asserts value is readonly RiskFactor[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw riskClassificationError(
      "INVALID_RISK_FACTORS",
      "Risk factors must be an array.",
      "riskClassification.factors",
    );
  }

  const identifiers:
    string[] = [];

  for (
    const factor
    of value
  ) {
    if (
      !isOrdinaryRecord(
        factor,
      )
    ) {
      throw riskClassificationError(
        "INVALID_RISK_FACTOR",
        "Risk factor must be an ordinary object.",
        "riskClassification.factors",
      );
    }

    validateRequiredString(
      factor.id,
      "riskClassification.factors.id",
    );

    validateRequiredString(
      factor.name,
      "riskClassification.factors.name",
    );

    validateRequiredString(
      factor.description,
      "riskClassification.factors.description",
    );

    if (
      !isRiskFactorDirection(
        factor.direction,
      )
    ) {
      throw riskClassificationError(
        "INVALID_RISK_FACTOR_DIRECTION",
        "Risk factor has an unsupported direction.",
        "riskClassification.factors.direction",
      );
    }

    if (
      !isRiskLevel(
        factor.level,
      )
    ) {
      throw riskClassificationError(
        "INVALID_RISK_LEVEL",
        "Risk factor has an unsupported level.",
        "riskClassification.factors.level",
      );
    }

    if (
      !isRiskLikelihoodBand(
        factor.likelihood,
      )
    ) {
      throw riskClassificationError(
        "INVALID_RISK_LIKELIHOOD",
        "Risk factor has an unsupported likelihood band.",
        "riskClassification.factors.likelihood",
      );
    }

    if (
      !isRiskImpactBand(
        factor.impact,
      )
    ) {
      throw riskClassificationError(
        "INVALID_RISK_IMPACT",
        "Risk factor has an unsupported impact band.",
        "riskClassification.factors.impact",
      );
    }

    if (
      !Array.isArray(
        factor.domains,
      )
      || factor.domains.length
      === 0
    ) {
      throw riskClassificationError(
        "EMPTY_RISK_FACTOR_DOMAINS",
        "Risk factor requires at least one affected domain.",
        "riskClassification.factors.domains",
      );
    }

    for (
      const domain
      of factor.domains
    ) {
      if (
        !isRiskDomain(
          domain,
        )
      ) {
        throw riskClassificationError(
          "INVALID_RISK_DOMAIN",
          "Risk factor contains an unsupported domain.",
          "riskClassification.factors.domains",
        );
      }
    }

    assertUniqueStrings(
      factor.domains as
        readonly string[],
      "riskClassification.factors.domains",
    );

    validateStringCollection(
      factor.evidenceIds,
      "riskClassification.factors.evidenceIds",
    );

    validateStringCollection(
      factor.assumptions,
      "riskClassification.factors.assumptions",
    );

    validateStringCollection(
      factor.unknowns,
      "riskClassification.factors.unknowns",
    );

    validateStringCollection(
      factor.conflicts,
      "riskClassification.factors.conflicts",
    );

    validateRiskTuple(
      factor.level as
        RiskLevel,
      factor.likelihood as
        RiskLikelihoodBand,
      factor.impact as
        RiskImpactBand,
      factor.unknowns as
        readonly string[],
      factor.conflicts as
        readonly string[],
      "riskClassification.factors",
    );

    if (
      factor.direction === "unknown"
      && (
        factor.unknowns as
          readonly string[]
      ).length === 0
    ) {
      throw riskClassificationError(
        "UNKNOWN_RISK_DIRECTION_WITHOUT_UNKNOWN",
        "Unknown risk-factor direction requires an explicit unknown.",
        "riskClassification.factors.unknowns",
        [
          factor.id as string,
        ],
      );
    }

    identifiers.push(
      factor.id as string,
    );
  }

  assertUniqueStrings(
    identifiers,
    "riskClassification.factors",
  );
}


/**
 * Validate classification policy.
 */
function validatePolicy(
  value:
    unknown,
): asserts value is RiskClassificationPolicy {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw riskClassificationError(
      "INVALID_RISK_POLICY",
      "Risk classification policy must be an ordinary object.",
      "riskClassification.policy",
    );
  }

  validateRequiredString(
    value.id,
    "riskClassification.policy.id",
  );

  validateVersion(
    value.version,
    "riskClassification.policy.version",
  );

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      "riskClassification.policy.reference",
    );
  }
}


/**
 * Validate attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is RiskClassificationAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw riskClassificationError(
      "INVALID_RISK_CLASSIFICATION_ATTRIBUTION",
      "Risk classification attribution must be an ordinary object.",
      "riskClassification.attribution",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "riskClassification.attribution.observerContextId",
  );

  if (
    value.operationId !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "riskClassification.attribution.operationId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "riskClassification.attribution.contextId",
    );
  }

  if (
    value.providerId !== undefined
  ) {
    validateRequiredString(
      value.providerId,
      "riskClassification.attribution.providerId",
    );
  }
}


/**
 * Validate cross-field classification semantics.
 */
function validateClassificationSemantics(
  classification:
    RiskClassification,
): void {
  validateRiskTuple(
    classification.level,
    classification.likelihood,
    classification.impact,
    classification.unknowns,
    classification.conflicts,
    "riskClassification",
  );

  if (
    classification.subject.id
    === classification.id
  ) {
    throw riskClassificationError(
      "RISK_SUBJECT_ID_COLLISION",
      "Risk classification and subject require distinct identifiers.",
      "riskClassification.subject.id",
      [
        classification.id,
      ],
    );
  }

  if (
    classification.domains.some(
      assessment =>
        assessment.domain
        === "unknown",
    )
    && classification.unknowns
      .length === 0
  ) {
    throw riskClassificationError(
      "UNKNOWN_RISK_DOMAIN_WITHOUT_UNKNOWN",
      "Unknown risk domain requires an explicit unknown.",
      "riskClassification.unknowns",
    );
  }

  const declaredDomains =
    new Set(
      classification.domains
        .map(
          assessment =>
            assessment.domain,
        ),
    );

  const undeclaredFactorDomains =
    uniqueStrings(
      classification.factors
        .flatMap(
          factor =>
            factor.domains,
        )
        .filter(
          domain =>
            !declaredDomains.has(
              domain,
            ),
        ),
    );

  if (
    undeclaredFactorDomains.length > 0
  ) {
    throw riskClassificationError(
      "FACTOR_REFERENCES_UNDECLARED_DOMAIN",
      "Risk factor references a domain absent from the classification.",
      "riskClassification.factors.domains",
      undeclaredFactorDomains,
    );
  }

  if (
    classification.status === "expired"
    && classification.validUntil
      === undefined
  ) {
    throw riskClassificationError(
      "EXPIRED_RISK_WITHOUT_VALIDITY_BOUNDARY",
      "Expired risk classification requires a validity boundary.",
      "riskClassification.validUntil",
    );
  }

  if (
    classification.validUntil
    !== undefined
    && Date.parse(
      classification.validUntil,
    ) <= Date.parse(
      classification.classifiedAt,
    )
  ) {
    throw riskClassificationError(
      "INVALID_RISK_VALIDITY_BOUNDARY",
      "Risk classification validity must extend beyond classification time.",
      "riskClassification.validUntil",
    );
  }

  if (
    classification.supersedes.includes(
      classification.id,
    )
    || classification.supersededBy
      .includes(
        classification.id,
      )
  ) {
    throw riskClassificationError(
      "SELF_SUPERSESSION",
      "Risk classification cannot supersede itself.",
      "riskClassification",
      [
        classification.id,
      ],
    );
  }

  assertNoOverlap(
    classification.supersedes,
    classification.supersededBy,
    "Risk classification cannot both supersede and be superseded by the same record.",
    "riskClassification",
  );

  if (
    classification.status === "superseded"
    && classification.supersededBy
      .length === 0
  ) {
    throw riskClassificationError(
      "SUPERSEDED_RISK_WITHOUT_SUCCESSOR",
      "Superseded risk classification must identify a successor.",
      "riskClassification.supersededBy",
    );
  }

  if (
    classification.status !== "superseded"
    && classification.supersededBy
      .length > 0
  ) {
    throw riskClassificationError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "Only a superseded risk classification may identify a successor.",
      "riskClassification.status",
    );
  }
}


/**
 * Unknown classification structure must remain explicitly unknown.
 *
 * This intentionally does NOT derive level from likelihood and impact.
 * The mapping belongs to the declared risk policy.
 */
function validateRiskTuple(
  level:
    RiskLevel,

  likelihood:
    RiskLikelihoodBand,

  impact:
    RiskImpactBand,

  unknowns:
    readonly string[],

  conflicts:
    readonly string[],

  path:
    string,
): void {
  const unresolved =
    level === "unknown"
    || likelihood === "unknown"
    || impact === "unknown";

  if (
    unresolved
    && unknowns.length === 0
    && conflicts.length === 0
  ) {
    throw riskClassificationError(
      "UNKNOWN_RISK_WITHOUT_UNRESOLVED_STRUCTURE",
      "Unknown risk structure requires an explicit unknown or conflict.",
      path,
    );
  }
}


/**
 * Freeze attribution.
 */
function freezeAttribution(
  value:
    RiskClassificationAttribution,
): RiskClassificationAttribution {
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

    ...(value.providerId
      !== undefined
      ? {
          providerId:
            value.providerId,
        }
      : {}),
  });
}


/**
 * Risk-classification structural failure vocabulary.
 *
 * These failures describe malformed classification structure.
 *
 * They do NOT mean:
 *
 *   - execution is denied;
 *   - an operation is unsafe;
 *   - SAI reasoning is false;
 *   - IAM authority is absent;
 *   - a consequence class was assigned.
 */
export type RiskClassificationErrorCode =
  | "INVALID_RISK_CLASSIFICATION_INPUT"
  | "INVALID_RISK_CLASSIFICATION"
  | "INVALID_RISK_CLASSIFICATION_TYPE"
  | "INVALID_RISK_CLASSIFICATION_STATUS"
  | "INVALID_RISK_SUBJECT"
  | "INVALID_RISK_SUBJECT_KIND"
  | "INVALID_RISK_LEVEL"
  | "INVALID_RISK_LIKELIHOOD"
  | "INVALID_RISK_IMPACT"
  | "EMPTY_RISK_DOMAINS"
  | "INVALID_RISK_DOMAIN_ASSESSMENT"
  | "INVALID_RISK_DOMAIN"
  | "INVALID_RISK_FACTORS"
  | "INVALID_RISK_FACTOR"
  | "INVALID_RISK_FACTOR_DIRECTION"
  | "EMPTY_RISK_FACTOR_DOMAINS"
  | "UNKNOWN_RISK_DIRECTION_WITHOUT_UNKNOWN"
  | "INVALID_RISK_POLICY"
  | "INVALID_RISK_CLASSIFICATION_ATTRIBUTION"
  | "UNKNOWN_RISK_WITHOUT_UNRESOLVED_STRUCTURE"
  | "RISK_SUBJECT_ID_COLLISION"
  | "UNKNOWN_RISK_DOMAIN_WITHOUT_UNKNOWN"
  | "FACTOR_REFERENCES_UNDECLARED_DOMAIN"
  | "EXPIRED_RISK_WITHOUT_VALIDITY_BOUNDARY"
  | "INVALID_RISK_VALIDITY_BOUNDARY"
  | "SELF_SUPERSESSION"
  | "SUPERSEDED_RISK_WITHOUT_SUCCESSOR"
  | "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS"
  | "INVALID_RISK_VERSION"
  | "INVALID_RISK_TIMESTAMP"
  | "INVALID_RISK_VALUE"
  | "DUPLICATE_RISK_VALUE"
  | "OVERLAPPING_RISK_VALUES";


export interface RiskClassificationErrorOptions {
  readonly code:
    RiskClassificationErrorCode;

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
 * Canonical risk-classification structural failure.
 */
export class RiskClassificationError
  extends Error {

  readonly code:
    RiskClassificationErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      RiskClassificationErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "RiskClassificationError";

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
 * Construct bounded classification error.
 */
function riskClassificationError(
  code:
    RiskClassificationErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): RiskClassificationError {
  return new RiskClassificationError({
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
 * Validate semantic-version policy label.
 */
function validateVersion(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  if (
    typeof value !== "string"
    || !/^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(
      value,
    )
  ) {
    throw riskClassificationError(
      "INVALID_RISK_VERSION",
      `${path} must use semantic version structure.`,
      path,
    );
  }
}


/**
 * Validate string collection.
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
    throw riskClassificationError(
      "INVALID_RISK_VALUE",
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
 * Validate required string.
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
    throw riskClassificationError(
      "INVALID_RISK_VALUE",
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
    throw riskClassificationError(
      "INVALID_RISK_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


/**
 * Ensure values are unique.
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
    throw riskClassificationError(
      "DUPLICATE_RISK_VALUE",
      `${path} contains duplicate values.`,
      path,
      duplicates,
    );
  }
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
    throw riskClassificationError(
      "OVERLAPPING_RISK_VALUES",
      message,
      path,
      overlap,
    );
  }
}


/**
 * Return duplicate values while preserving first duplicate order.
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
 * Ordinary-object guard.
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
 * Freeze ordinary classification-owned values.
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
