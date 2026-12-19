/**
 * NIMMS / OpenLoop OpenRisk
 * Canonical risk propagation.
 *
 * A RiskPropagation evaluates how one source RiskClassification extends
 * across an explicitly supplied graph of related subjects.
 *
 * It records:
 *
 *   - the source classification;
 *   - the propagation policy;
 *   - the subject relationships traversed;
 *   - the paths through which risk propagated;
 *   - the effective risk and consequence at each reached subject;
 *   - truncation, cycle, uncertainty, and conflict structure;
 *   - evidence, assumptions, and attribution;
 *   - evaluation time.
 *
 * It does NOT:
 *
 *   - discover relationships;
 *   - infer hidden dependencies;
 *   - mutate the source classification;
 *   - create new classifications;
 *   - lower source risk or consequence;
 *   - escalate policy handling;
 *   - make an execution-gate decision;
 *   - verify IAM authority;
 *   - execute an operation;
 *   - invoke SAI;
 *   - persist itself.
 *
 * Core invariants:
 *
 *   classification          != propagation
 *   related                 != affected
 *   reachable               != propagated
 *   propagated risk         != new classification
 *   propagated consequence  != consequence truth
 *   effective risk          >= source risk
 *   effective consequence   >= declared consequence
 *   cycle detected          != infinite traversal
 *   truncated traversal     != complete propagation
 *   propagation complete    != operation safe
 *   propagation result      != gate decision
 */

import type {
  RiskClassification,
  RiskDomain,
  RiskLevel,
  RiskSubject,
  RiskSubjectKind,
} from "./classification";

import {
  assertRiskClassification,
  compareRiskLevels,
  hasUnresolvedRiskClassification,
  isRiskClassificationCurrent,
  isRiskDomain,
  isRiskLevel,
  isRiskSubjectKind,
  maximumRiskLevel,
} from "./classification";

import type {
  RiskConsequenceLevel,
} from "./gate";

import {
  compareConsequenceLevels,
  isRiskConsequenceLevel,
  maximumConsequenceLevel,
} from "./gate";


/**
 * Structural discriminator.
 */
export const RISK_PROPAGATION_TYPE =
  "openloop-risk-propagation" as const;


/**
 * Stable propagation-result identity.
 */
export type RiskPropagationId =
  string;


/**
 * Propagation outcomes.
 *
 * `contained`
 *     No policy-authorized relationship carried risk beyond the source.
 *
 * `propagated`
 *     At least one related subject received propagated risk.
 *
 * `partial`
 *     Propagation produced results but traversal was truncated.
 *
 * `deferred`
 *     Propagation could not be safely evaluated.
 */
export const RISK_PROPAGATION_OUTCOMES =
  Object.freeze([
    "contained",
    "propagated",
    "partial",
    "deferred",
  ] as const);


export type RiskPropagationOutcome =
  typeof RISK_PROPAGATION_OUTCOMES[number];


/**
 * Propagation-policy lifecycle.
 */
export const RISK_PROPAGATION_POLICY_STATUSES =
  Object.freeze([
    "draft",
    "active",
    "expired",
    "superseded",
    "retired",
    "historical",
  ] as const);


export type RiskPropagationPolicyStatus =
  typeof RISK_PROPAGATION_POLICY_STATUSES[number];


/**
 * Unknown-risk handling.
 *
 * `defer`
 *     Stop propagation until uncertainty is resolved.
 *
 * `propagate-unknown`
 *     Preserve unknown as unknown across eligible paths.
 *
 * Unknown risk is never silently converted into a known level.
 */
export const RISK_PROPAGATION_UNKNOWN_POLICIES =
  Object.freeze([
    "defer",
    "propagate-unknown",
  ] as const);


export type RiskPropagationUnknownPolicy =
  typeof RISK_PROPAGATION_UNKNOWN_POLICIES[number];


/**
 * Relationship direction.
 *
 * The relationship record is directional:
 *
 *   fromSubjectId -> toSubjectId
 *
 * `forward`
 *     Propagation follows that direction.
 *
 * `reverse`
 *     Propagation follows the opposite direction.
 *
 * `both`
 *     Propagation may cross the relationship in either direction.
 */
export const RISK_PROPAGATION_DIRECTIONS =
  Object.freeze([
    "forward",
    "reverse",
    "both",
  ] as const);


export type RiskPropagationDirection =
  typeof RISK_PROPAGATION_DIRECTIONS[number];


/**
 * Relationship classes understood by the canonical propagation layer.
 *
 * Applications may use `custom` with a namespaced relationship name.
 */
export const RISK_RELATIONSHIP_KINDS =
  Object.freeze([
    "depends-on",
    "contains",
    "controls",
    "invokes",
    "reads-from",
    "writes-to",
    "shares-resource",
    "shares-identity",
    "shares-authority",
    "derived-from",
    "transitions-to",
    "external",
    "custom",
  ] as const);


export type RiskRelationshipKind =
  typeof RISK_RELATIONSHIP_KINDS[number];


/**
 * Explicit subject relationship.
 *
 * Relationships are supplied as observations. This module never
 * discovers them.
 */
export interface RiskPropagationRelationship {
  readonly id:
    string;

  readonly kind:
    RiskRelationshipKind;

  /**
   * Required when kind is custom.
   */
  readonly name?:
    string;

  readonly from:
    RiskSubject;

  readonly to:
    RiskSubject;

  readonly domains:
    readonly RiskDomain[];

  readonly active:
    boolean;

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
 * Input accepted for one relationship.
 */
export interface CreateRiskPropagationRelationshipInput {
  readonly id:
    string;

  readonly kind:
    RiskRelationshipKind;

  readonly name?:
    string;

  readonly from:
    RiskSubject;

  readonly to:
    RiskSubject;

  readonly domains?:
    readonly RiskDomain[];

  readonly active?:
    boolean;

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
 * One propagation rule.
 *
 * Every declared criterion must match.
 *
 * A rule may retain or raise risk and consequence. It may never lower
 * either boundary.
 */
export interface RiskPropagationRule {
  readonly id:
    string;

  readonly relationshipKinds:
    readonly RiskRelationshipKind[];

  readonly sourceKinds:
    readonly RiskSubjectKind[];

  readonly targetKinds:
    readonly RiskSubjectKind[];

  readonly domains:
    readonly RiskDomain[];

  readonly minimumRiskLevel?:
    Exclude<
      RiskLevel,
      "unknown"
    >;

  readonly direction:
    RiskPropagationDirection;

  readonly targetRiskLevel?:
    Exclude<
      RiskLevel,
      "unknown"
    >;

  readonly targetConsequenceLevel?:
    RiskConsequenceLevel;

  /**
   * Whether propagation may continue beyond the directly reached target.
   */
  readonly transitive:
    boolean;

  readonly reason:
    string;

  readonly evidenceIds:
    readonly string[];
}


/**
 * Input accepted for one propagation rule.
 */
export interface CreateRiskPropagationRuleInput {
  readonly id:
    string;

  readonly relationshipKinds:
    readonly RiskRelationshipKind[];

  readonly sourceKinds?:
    readonly RiskSubjectKind[];

  readonly targetKinds?:
    readonly RiskSubjectKind[];

  readonly domains?:
    readonly RiskDomain[];

  readonly minimumRiskLevel?:
    Exclude<
      RiskLevel,
      "unknown"
    >;

  readonly direction?:
    RiskPropagationDirection;

  readonly targetRiskLevel?:
    Exclude<
      RiskLevel,
      "unknown"
    >;

  readonly targetConsequenceLevel?:
    RiskConsequenceLevel;

  readonly transitive?:
    boolean;

  readonly reason:
    string;

  readonly evidenceIds?:
    readonly string[];
}


/**
 * Canonical propagation policy.
 */
export interface RiskPropagationPolicy {
  readonly id:
    string;

  readonly version:
    string;

  readonly status:
    RiskPropagationPolicyStatus;

  readonly unknownRisk:
    RiskPropagationUnknownPolicy;

  /**
   * Maximum number of relationship edges traversed from the source.
   *
   * Zero permits source-only evaluation.
   */
  readonly maximumDepth:
    number;

  /**
   * Maximum number of distinct non-source subjects recorded.
   */
  readonly maximumSubjects:
    number;

  readonly rules:
    readonly RiskPropagationRule[];

  readonly validFrom:
    string;

  readonly validUntil?:
    string;
}


/**
 * Propagation attribution.
 */
export interface RiskPropagationAttribution {
  readonly observerContextId:
    string;

  readonly operationId?:
    string;

  readonly contextId?:
    string;
}


/**
 * Propagation request.
 */
export interface RiskPropagationRequest {
  readonly id:
    string;

  readonly classification:
    RiskClassification;

  readonly declaredConsequence:
    RiskConsequenceLevel;

  readonly relationships:
    readonly CreateRiskPropagationRelationshipInput[];

  readonly requestedAt:
    string;
}


/**
 * One traversed path.
 */
export interface RiskPropagationPath {
  readonly id:
    string;

  readonly subjectIds:
    readonly string[];

  readonly relationshipIds:
    readonly string[];

  readonly ruleIds:
    readonly string[];

  readonly depth:
    number;

  readonly cycleDetected:
    boolean;
}


/**
 * One reached subject.
 *
 * This is propagated handling state. It is not a new
 * RiskClassification.
 */
export interface PropagatedRiskSubject {
  readonly subject:
    RiskSubject;

  readonly sourceSubjectId:
    string;

  readonly effectiveRiskLevel:
    RiskLevel;

  readonly effectiveConsequence:
    RiskConsequenceLevel;

  readonly domains:
    readonly RiskDomain[];

  readonly pathIds:
    readonly string[];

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
 * Canonical immutable propagation result.
 */
export interface RiskPropagation {
  readonly id:
    RiskPropagationId;

  readonly type:
    typeof RISK_PROPAGATION_TYPE;

  readonly requestId:
    string;

  readonly classificationId:
    string;

  readonly sourceSubject:
    RiskSubject;

  readonly policyId:
    string;

  readonly policyVersion:
    string;

  readonly outcome:
    RiskPropagationOutcome;

  readonly sourceRiskLevel:
    RiskLevel;

  readonly effectiveRiskLevel:
    RiskLevel;

  readonly declaredConsequence:
    RiskConsequenceLevel;

  readonly effectiveConsequence:
    RiskConsequenceLevel;

  readonly subjects:
    readonly PropagatedRiskSubject[];

  readonly paths:
    readonly RiskPropagationPath[];

  readonly truncated:
    boolean;

  readonly truncationReasons:
    readonly string[];

  readonly evidenceIds:
    readonly string[];

  readonly assumptions:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly attribution:
    RiskPropagationAttribution;

  readonly propagatedAt:
    string;
}


/**
 * Runtime boundary.
 */
export interface RiskPropagationRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Propagator construction options.
 */
export interface CreateRiskPropagatorOptions {
  readonly policy:
    RiskPropagationPolicy;

  readonly attribution:
    RiskPropagationAttribution;

  readonly runtime?:
    Partial<
      RiskPropagationRuntime
    >;
}


/**
 * Public propagation boundary.
 */
export interface RiskPropagator {
  evaluate(
    request:
      RiskPropagationRequest,
  ): RiskPropagation;
}


/**
 * Internal traversal state.
 */
interface TraversalState {
  readonly subject:
    RiskSubject;

  readonly riskLevel:
    RiskLevel;

  readonly consequence:
    RiskConsequenceLevel;

  readonly domains:
    readonly RiskDomain[];

  readonly subjectIds:
    readonly string[];

  readonly relationshipIds:
    readonly string[];

  readonly ruleIds:
    readonly string[];

  readonly depth:
    number;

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
 * Create one deterministic risk propagator.
 *
 * Propagation is:
 *
 *   - graph-bounded;
 *   - policy-driven;
 *   - monotonic;
 *   - cycle-safe;
 *   - explicit about incomplete traversal.
 */
export function createRiskPropagator(
  options:
    CreateRiskPropagatorOptions,
): RiskPropagator {
  validateOptions(
    options,
  );

  const policy =
    freezePolicy(
      options.policy,
    );

  const attribution =
    freezeAttribution(
      options.attribution,
    );

  const runtime =
    createRuntime(
      options.runtime,
    );

  return Object.freeze({
    evaluate(
      request:
        RiskPropagationRequest,
    ): RiskPropagation {
      validateRequest(
        request,
      );

      const propagatedAt =
        runtime.now();

      validateTimestamp(
        propagatedAt,
        "riskPropagation.propagatedAt",
      );

      const relationships =
        freezeRelationships(
          request.relationships,
        );

      const base = {
        id:
          runtime.createId(
            "risk_propagation",
          ),

        type:
          RISK_PROPAGATION_TYPE,

        requestId:
          request.id,

        classificationId:
          request.classification.id,

        sourceSubject:
          request.classification
            .subject,

        policyId:
          policy.id,

        policyVersion:
          policy.version,

        sourceRiskLevel:
          request.classification.level,

        declaredConsequence:
          request.declaredConsequence,

        attribution,

        propagatedAt,
      } as const;

      if (
        !isPolicyCurrent(
          policy,
          propagatedAt,
        )
      ) {
        return freezePropagation({
          ...base,

          outcome:
            "deferred",

          effectiveRiskLevel:
            request.classification.level,

          effectiveConsequence:
            request.declaredConsequence,

          subjects:
            Object.freeze([]),

          paths:
            Object.freeze([]),

          truncated:
            false,

          truncationReasons:
            Object.freeze([]),

          evidenceIds:
            request.classification
              .evidenceIds,

          assumptions:
            request.classification
              .assumptions,

          unknowns:
            uniqueStrings([
              ...request.classification
                .unknowns,
              "Risk propagation policy is not current.",
            ]),

          conflicts:
            request.classification
              .conflicts,
        });
      }

      if (
        !isRiskClassificationCurrent(
          request.classification,
          propagatedAt,
        )
      ) {
        return freezePropagation({
          ...base,

          outcome:
            "deferred",

          effectiveRiskLevel:
            request.classification.level,

          effectiveConsequence:
            request.declaredConsequence,

          subjects:
            Object.freeze([]),

          paths:
            Object.freeze([]),

          truncated:
            false,

          truncationReasons:
            Object.freeze([]),

          evidenceIds:
            request.classification
              .evidenceIds,

          assumptions:
            request.classification
              .assumptions,

          unknowns:
            uniqueStrings([
              ...request.classification
                .unknowns,
              "Risk classification is not current.",
            ]),

          conflicts:
            request.classification
              .conflicts,
        });
      }

      if (
        hasUnresolvedRiskClassification(
          request.classification,
        )
        && policy.unknownRisk === "defer"
      ) {
        return freezePropagation({
          ...base,

          outcome:
            "deferred",

          effectiveRiskLevel:
            "unknown",

          effectiveConsequence:
            request.declaredConsequence,

          subjects:
            Object.freeze([]),

          paths:
            Object.freeze([]),

          truncated:
            false,

          truncationReasons:
            Object.freeze([]),

          evidenceIds:
            request.classification
              .evidenceIds,

          assumptions:
            request.classification
              .assumptions,

          unknowns:
            uniqueStrings([
              ...request.classification
                .unknowns,
              "Source classification contains unresolved risk.",
            ]),

          conflicts:
            request.classification
              .conflicts,
        });
      }

      const sourceDomains =
        request.classification.domains
          .map(
            assessment =>
              assessment.domain,
          );

      const queue:
        TraversalState[] = [{
          subject:
            request.classification
              .subject,

          riskLevel:
            request.classification
              .level,

          consequence:
            request.declaredConsequence,

          domains:
            sourceDomains,

          subjectIds:
            Object.freeze([
              request.classification
                .subject.id,
            ]),

          relationshipIds:
            Object.freeze([]),

          ruleIds:
            Object.freeze([]),

          depth:
            0,

          evidenceIds:
            request.classification
              .evidenceIds,

          assumptions:
            request.classification
              .assumptions,

          unknowns:
            request.classification
              .unknowns,

          conflicts:
            request.classification
              .conflicts,
        }];

      const paths:
        RiskPropagationPath[] = [];

      const subjects =
        new Map<
          string,
          PropagatedRiskSubject
        >();

      const traversedEdges =
        new Set<string>();

      const truncationReasons:
        string[] = [];

      while (
        queue.length > 0
      ) {
        const current =
          queue.shift() as
            TraversalState;

        if (
          current.depth
          >= policy.maximumDepth
        ) {
          if (
            hasEligibleOutgoingEdge(
              current,
              relationships,
              policy.rules,
            )
          ) {
            truncationReasons.push(
              "maximum-depth-reached",
            );
          }

          continue;
        }

        for (
          const relationship
          of relationships
        ) {
          if (
            !relationship.active
          ) {
            continue;
          }

          const traversals =
            relationshipTraversals(
              current.subject,
              relationship,
            );

          for (
            const traversal
            of traversals
          ) {
            const matchingRules =
              policy.rules.filter(
                rule =>
                  matchesRule(
                    rule,
                    relationship,
                    traversal.from,
                    traversal.to,
                    current,
                  ),
              );

            if (
              matchingRules.length === 0
            ) {
              continue;
            }

            const edgeKey =
              [
                current.subject.id,
                relationship.id,
                traversal.to.id,
              ].join(
                "::",
              );

            if (
              traversedEdges.has(
                edgeKey,
              )
            ) {
              continue;
            }

            traversedEdges.add(
              edgeKey,
            );

            let targetRisk =
              current.riskLevel;

            let targetConsequence =
              current.consequence;

            for (
              const rule
              of matchingRules
            ) {
              if (
                rule.targetRiskLevel
                !== undefined
              ) {
                targetRisk =
                  maximumRiskLevel(
                    targetRisk,
                    rule.targetRiskLevel,
                  );
              }

              if (
                rule.targetConsequenceLevel
                !== undefined
              ) {
                targetConsequence =
                  maximumConsequenceLevel(
                    targetConsequence,
                    rule.targetConsequenceLevel,
                  );
              }
            }

            const targetDomains =
              uniqueRiskDomains([
                ...current.domains,

                ...relationship.domains,

                ...matchingRules.flatMap(
                  rule =>
                    rule.domains,
                ),
              ]);

            const cycleDetected =
              current.subjectIds
                .includes(
                  traversal.to.id,
                );

            const path:
              RiskPropagationPath = {
                id:
                  runtime.createId(
                    "risk_path",
                  ),

                subjectIds:
                  frozenStrings([
                    ...current.subjectIds,
                    traversal.to.id,
                  ]),

                relationshipIds:
                  frozenStrings([
                    ...current.relationshipIds,
                    relationship.id,
                  ]),

                ruleIds:
                  frozenStrings(
                    matchingRules.map(
                      rule =>
                        rule.id,
                    ),
                  ),

                depth:
                  current.depth + 1,

                cycleDetected,
              };

            paths.push(
              Object.freeze(
                path,
              ),
            );

            const evidenceIds =
              uniqueStrings([
                ...current.evidenceIds,
                ...relationship.evidenceIds,
                ...matchingRules.flatMap(
                  rule =>
                    rule.evidenceIds,
                ),
              ]);

            const assumptions =
              uniqueStrings([
                ...current.assumptions,
                ...relationship.assumptions,
              ]);

            const unknowns =
              uniqueStrings([
                ...current.unknowns,
                ...relationship.unknowns,
              ]);

            const conflicts =
              uniqueStrings([
                ...current.conflicts,
                ...relationship.conflicts,
              ]);

            const existing =
              subjects.get(
                traversal.to.id,
              );

            if (
              existing === undefined
            ) {
              if (
                subjects.size
                >= policy.maximumSubjects
              ) {
                truncationReasons.push(
                  "maximum-subjects-reached",
                );

                continue;
              }

              subjects.set(
                traversal.to.id,
                Object.freeze({
                  subject:
                    traversal.to,

                  sourceSubjectId:
                    request.classification
                      .subject.id,

                  effectiveRiskLevel:
                    targetRisk,

                  effectiveConsequence:
                    targetConsequence,

                  domains:
                    targetDomains,

                  pathIds:
                    Object.freeze([
                      path.id,
                    ]),

                  evidenceIds,

                  assumptions,

                  unknowns,

                  conflicts,
                }),
              );
            } else {
              subjects.set(
                traversal.to.id,
                Object.freeze({
                  ...existing,

                  effectiveRiskLevel:
                    maximumRiskLevel(
                      existing
                        .effectiveRiskLevel,
                      targetRisk,
                    ),

                  effectiveConsequence:
                    maximumConsequenceLevel(
                      existing
                        .effectiveConsequence,
                      targetConsequence,
                    ),

                  domains:
                    uniqueRiskDomains([
                      ...existing.domains,
                      ...targetDomains,
                    ]),

                  pathIds:
                    uniqueStrings([
                      ...existing.pathIds,
                      path.id,
                    ]),

                  evidenceIds:
                    uniqueStrings([
                      ...existing.evidenceIds,
                      ...evidenceIds,
                    ]),

                  assumptions:
                    uniqueStrings([
                      ...existing.assumptions,
                      ...assumptions,
                    ]),

                  unknowns:
                    uniqueStrings([
                      ...existing.unknowns,
                      ...unknowns,
                    ]),

                  conflicts:
                    uniqueStrings([
                      ...existing.conflicts,
                      ...conflicts,
                    ]),
                }),
              );
            }

            if (
              cycleDetected
            ) {
              continue;
            }

            if (
              matchingRules.some(
                rule =>
                  rule.transitive,
              )
            ) {
              queue.push({
                subject:
                  traversal.to,

                riskLevel:
                  targetRisk,

                consequence:
                  targetConsequence,

                domains:
                  targetDomains,

                subjectIds:
                  path.subjectIds,

                relationshipIds:
                  path.relationshipIds,

                ruleIds:
                  path.ruleIds,

                depth:
                  path.depth,

                evidenceIds,

                assumptions,

                unknowns,

                conflicts,
              });
            }
          }
        }
      }

      const propagatedSubjects =
        Object.freeze([
          ...subjects.values(),
        ]);

      let effectiveRisk =
        request.classification.level;

      let effectiveConsequence =
        request.declaredConsequence;

      for (
        const subject
        of propagatedSubjects
      ) {
        effectiveRisk =
          maximumRiskLevel(
            effectiveRisk,
            subject.effectiveRiskLevel,
          );

        effectiveConsequence =
          maximumConsequenceLevel(
            effectiveConsequence,
            subject.effectiveConsequence,
          );
      }

      const truncated =
        truncationReasons.length > 0;

      return freezePropagation({
        ...base,

        outcome:
          truncated
            ? "partial"
            : propagatedSubjects.length
              > 0
              ? "propagated"
              : "contained",

        effectiveRiskLevel:
          effectiveRisk,

        effectiveConsequence,

        subjects:
          propagatedSubjects,

        paths:
          Object.freeze(
            paths,
          ),

        truncated,

        truncationReasons:
          uniqueStrings(
            truncationReasons,
          ),

        evidenceIds:
          uniqueStrings([
            ...request.classification
              .evidenceIds,

            ...propagatedSubjects
              .flatMap(
                subject =>
                  subject.evidenceIds,
              ),
          ]),

        assumptions:
          uniqueStrings([
            ...request.classification
              .assumptions,

            ...propagatedSubjects
              .flatMap(
                subject =>
                  subject.assumptions,
              ),
          ]),

        unknowns:
          uniqueStrings([
            ...request.classification
              .unknowns,

            ...propagatedSubjects
              .flatMap(
                subject =>
                  subject.unknowns,
              ),

            ...(truncated
              ? [
                  "Risk propagation traversal was truncated.",
                ]
              : []),
          ]),

        conflicts:
          uniqueStrings([
            ...request.classification
              .conflicts,

            ...propagatedSubjects
              .flatMap(
                subject =>
                  subject.conflicts,
              ),
          ]),
      });
    },
  });
}


/**
 * Validate a propagation result crossing service, repository, transport,
 * OpenLoop, or test boundaries.
 */
export function assertRiskPropagation(
  value:
    unknown,
): asserts value is RiskPropagation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION",
      "Risk propagation must be an ordinary object.",
    );
  }

  if (
    value.type !== RISK_PROPAGATION_TYPE
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_TYPE",
      "Risk propagation has an invalid type discriminator.",
      "riskPropagation.type",
    );
  }

  validateRequiredString(
    value.id,
    "riskPropagation.id",
  );

  validateRequiredString(
    value.requestId,
    "riskPropagation.requestId",
  );

  validateRequiredString(
    value.classificationId,
    "riskPropagation.classificationId",
  );

  validateSubject(
    value.sourceSubject,
    "riskPropagation.sourceSubject",
  );

  validateRequiredString(
    value.policyId,
    "riskPropagation.policyId",
  );

  validateVersion(
    value.policyVersion,
    "riskPropagation.policyVersion",
  );

  if (
    !isRiskPropagationOutcome(
      value.outcome,
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_OUTCOME",
      "Risk propagation has an unsupported outcome.",
      "riskPropagation.outcome",
    );
  }

  if (
    !isRiskLevel(
      value.sourceRiskLevel,
    )
    || !isRiskLevel(
      value.effectiveRiskLevel,
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_LEVEL",
      "Risk propagation contains an unsupported risk level.",
      "riskPropagation",
    );
  }

  if (
    !isRiskConsequenceLevel(
      value.declaredConsequence,
    )
    || !isRiskConsequenceLevel(
      value.effectiveConsequence,
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_CONSEQUENCE",
      "Risk propagation contains an unsupported consequence level.",
      "riskPropagation",
    );
  }

  validatePropagatedSubjects(
    value.subjects,
  );

  validatePaths(
    value.paths,
  );

  if (
    typeof value.truncated
    !== "boolean"
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_VALUE",
      "Risk propagation truncated flag must be boolean.",
      "riskPropagation.truncated",
    );
  }

  validateStringCollection(
    value.truncationReasons,
    "riskPropagation.truncationReasons",
  );

  validateStringCollection(
    value.evidenceIds,
    "riskPropagation.evidenceIds",
  );

  validateStringCollection(
    value.assumptions,
    "riskPropagation.assumptions",
  );

  validateStringCollection(
    value.unknowns,
    "riskPropagation.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "riskPropagation.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.propagatedAt,
    "riskPropagation.propagatedAt",
  );

  validatePropagationSemantics(
    value as unknown as
      RiskPropagation,
  );
}


/**
 * Non-throwing propagation guard.
 */
export function isRiskPropagation(
  value:
    unknown,
): value is RiskPropagation {
  try {
    assertRiskPropagation(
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
export function isRiskPropagationOutcome(
  value:
    unknown,
): value is RiskPropagationOutcome {
  return includesString(
    RISK_PROPAGATION_OUTCOMES,
    value,
  );
}


export function isRiskPropagationPolicyStatus(
  value:
    unknown,
): value is RiskPropagationPolicyStatus {
  return includesString(
    RISK_PROPAGATION_POLICY_STATUSES,
    value,
  );
}


export function isRiskPropagationUnknownPolicy(
  value:
    unknown,
): value is RiskPropagationUnknownPolicy {
  return includesString(
    RISK_PROPAGATION_UNKNOWN_POLICIES,
    value,
  );
}


export function isRiskPropagationDirection(
  value:
    unknown,
): value is RiskPropagationDirection {
  return includesString(
    RISK_PROPAGATION_DIRECTIONS,
    value,
  );
}


export function isRiskRelationshipKind(
  value:
    unknown,
): value is RiskRelationshipKind {
  return includesString(
    RISK_RELATIONSHIP_KINDS,
    value,
  );
}


/**
 * Return whether risk reached at least one related subject.
 */
export function didRiskPropagate(
  propagation:
    RiskPropagation,
): boolean {
  assertRiskPropagation(
    propagation,
  );

  return propagation.subjects.length
    > 0;
}


/**
 * Return one propagated subject by stable subject ID.
 */
export function getPropagatedRiskSubject(
  propagation:
    RiskPropagation,

  subjectId:
    string,
): PropagatedRiskSubject
  | undefined {
  assertRiskPropagation(
    propagation,
  );

  validateRequiredString(
    subjectId,
    "subjectId",
  );

  return propagation.subjects
    .find(
      subject =>
        subject.subject.id
        === subjectId,
    );
}


/**
 * Return paths reaching one subject.
 */
export function getRiskPropagationPaths(
  propagation:
    RiskPropagation,

  subjectId:
    string,
): readonly RiskPropagationPath[] {
  assertRiskPropagation(
    propagation,
  );

  validateRequiredString(
    subjectId,
    "subjectId",
  );

  const subject =
    getPropagatedRiskSubject(
      propagation,
      subjectId,
    );

  if (
    subject === undefined
  ) {
    return Object.freeze([]);
  }

  const pathIds =
    new Set(
      subject.pathIds,
    );

  return Object.freeze(
    propagation.paths.filter(
      path =>
        pathIds.has(
          path.id,
        ),
    ),
  );
}


/**
 * Return whether propagation retained unresolved structure.
 */
export function hasUnresolvedRiskPropagation(
  propagation:
    RiskPropagation,
): boolean {
  assertRiskPropagation(
    propagation,
  );

  return (
    propagation.outcome
      === "deferred"
    || propagation.outcome
      === "partial"
    || propagation.effectiveRiskLevel
      === "unknown"
    || propagation.unknowns.length
      > 0
    || propagation.conflicts.length
      > 0
  );
}


/**
 * Validate construction.
 */
function validateOptions(
  options:
    CreateRiskPropagatorOptions,
): void {
  if (
    !isOrdinaryRecord(
      options,
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATOR_OPTIONS",
      "Risk-propagator options must be an ordinary object.",
    );
  }

  validatePolicy(
    options.policy,
  );

  validateAttribution(
    options.attribution,
  );
}


/**
 * Validate request.
 */
function validateRequest(
  request:
    RiskPropagationRequest,
): void {
  if (
    !isOrdinaryRecord(
      request,
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_REQUEST",
      "Risk-propagation request must be an ordinary object.",
    );
  }

  validateRequiredString(
    request.id,
    "riskPropagationRequest.id",
  );

  assertRiskClassification(
    request.classification,
  );

  if (
    !isRiskConsequenceLevel(
      request.declaredConsequence,
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_CONSEQUENCE",
      "Risk-propagation request has an unsupported consequence.",
      "riskPropagationRequest.declaredConsequence",
    );
  }

  validateRelationships(
    request.relationships,
  );

  validateTimestamp(
    request.requestedAt,
    "riskPropagationRequest.requestedAt",
  );

  if (
    Date.parse(
      request.classification
        .classifiedAt,
    ) > Date.parse(
      request.requestedAt,
    )
  ) {
    throw propagationError(
      "CLASSIFICATION_AFTER_PROPAGATION_REQUEST",
      "Risk classification cannot occur after its propagation request.",
      "riskPropagationRequest.classification",
    );
  }

  const knownSubjects =
    new Set(
      request.relationships
        .flatMap(
          relationship => [
            relationship.from.id,
            relationship.to.id,
          ],
        ),
    );

  if (
    request.relationships.length > 0
    && !knownSubjects.has(
      request.classification
        .subject.id,
    )
  ) {
    throw propagationError(
      "SOURCE_SUBJECT_ABSENT_FROM_GRAPH",
      "Source risk subject is absent from the supplied relationship graph.",
      "riskPropagationRequest.relationships",
    );
  }
}


/**
 * Validate policy.
 */
function validatePolicy(
  policy:
    RiskPropagationPolicy,
): void {
  if (
    !isOrdinaryRecord(
      policy,
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_POLICY",
      "Risk-propagation policy must be an ordinary object.",
    );
  }

  validateRequiredString(
    policy.id,
    "riskPropagationPolicy.id",
  );

  validateVersion(
    policy.version,
    "riskPropagationPolicy.version",
  );

  if (
    !isRiskPropagationPolicyStatus(
      policy.status,
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_POLICY_STATUS",
      "Risk-propagation policy has an unsupported status.",
      "riskPropagationPolicy.status",
    );
  }

  if (
    !isRiskPropagationUnknownPolicy(
      policy.unknownRisk,
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_UNKNOWN_POLICY",
      "Risk-propagation policy has unsupported unknown-risk handling.",
      "riskPropagationPolicy.unknownRisk",
    );
  }

  validateNonNegativeInteger(
    policy.maximumDepth,
    "riskPropagationPolicy.maximumDepth",
  );

  validateNonNegativeInteger(
    policy.maximumSubjects,
    "riskPropagationPolicy.maximumSubjects",
  );

  if (
    !Array.isArray(
      policy.rules,
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_RULES",
      "Risk-propagation rules must be an array.",
      "riskPropagationPolicy.rules",
    );
  }

  const ruleIds:
    string[] = [];

  for (
    const rule
    of policy.rules
  ) {
    validateRule(
      rule,
    );

    ruleIds.push(
      rule.id,
    );
  }

  assertUniqueStrings(
    ruleIds,
    "riskPropagationPolicy.rules",
  );

  validateTimestamp(
    policy.validFrom,
    "riskPropagationPolicy.validFrom",
  );

  if (
    policy.validUntil !== undefined
  ) {
    validateTimestamp(
      policy.validUntil,
      "riskPropagationPolicy.validUntil",
    );

    if (
      Date.parse(
        policy.validUntil,
      ) <= Date.parse(
        policy.validFrom,
      )
    ) {
      throw propagationError(
        "INVALID_RISK_PROPAGATION_POLICY_VALIDITY",
        "Risk-propagation policy validity must extend beyond validFrom.",
        "riskPropagationPolicy.validUntil",
      );
    }
  }
}


/**
 * Validate one rule.
 */
function validateRule(
  rule:
    RiskPropagationRule,
): void {
  if (
    !isOrdinaryRecord(
      rule,
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_RULE",
      "Risk-propagation rule must be an ordinary object.",
    );
  }

  validateRequiredString(
    rule.id,
    "riskPropagationRule.id",
  );

  validateRelationshipKinds(
    rule.relationshipKinds,
    "riskPropagationRule.relationshipKinds",
  );

  if (
    rule.relationshipKinds.length === 0
  ) {
    throw propagationError(
      "EMPTY_RISK_PROPAGATION_RELATIONSHIPS",
      "Propagation rule requires at least one relationship kind.",
      "riskPropagationRule.relationshipKinds",
    );
  }

  validateSubjectKinds(
    rule.sourceKinds,
    "riskPropagationRule.sourceKinds",
  );

  validateSubjectKinds(
    rule.targetKinds,
    "riskPropagationRule.targetKinds",
  );

  validateRiskDomains(
    rule.domains,
    "riskPropagationRule.domains",
  );

  if (
    rule.minimumRiskLevel
    !== undefined
    && (
      !isRiskLevel(
        rule.minimumRiskLevel,
      )
      || (rule.minimumRiskLevel as string)
      === "unknown"
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_LEVEL",
      "Minimum propagation level must be known.",
      "riskPropagationRule.minimumRiskLevel",
    );
  }

  if (
    !isRiskPropagationDirection(
      rule.direction,
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_DIRECTION",
      "Propagation rule has an unsupported direction.",
      "riskPropagationRule.direction",
    );
  }

  if (
    rule.targetRiskLevel
    !== undefined
    && (
      !isRiskLevel(
        rule.targetRiskLevel,
      )
      || (rule.targetRiskLevel as string)
      === "unknown"
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_LEVEL",
      "Target propagation level must be known.",
      "riskPropagationRule.targetRiskLevel",
    );
  }

  if (
    rule.targetConsequenceLevel
    !== undefined
    && !isRiskConsequenceLevel(
      rule.targetConsequenceLevel,
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_CONSEQUENCE",
      "Target propagation consequence is unsupported.",
      "riskPropagationRule.targetConsequenceLevel",
    );
  }

  if (
    typeof rule.transitive
    !== "boolean"
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_VALUE",
      "Propagation transitive flag must be boolean.",
      "riskPropagationRule.transitive",
    );
  }

  validateRequiredString(
    rule.reason,
    "riskPropagationRule.reason",
  );

  validateStringCollection(
    rule.evidenceIds,
    "riskPropagationRule.evidenceIds",
  );
}


/**
 * Validate relationships.
 */
function validateRelationships(
  value:
    unknown,
): asserts value is readonly CreateRiskPropagationRelationshipInput[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw propagationError(
      "INVALID_RISK_RELATIONSHIPS",
      "Risk relationships must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const relationship
    of value
  ) {
    if (
      !isOrdinaryRecord(
        relationship,
      )
    ) {
      throw propagationError(
        "INVALID_RISK_RELATIONSHIP",
        "Risk relationship must be an ordinary object.",
      );
    }

    validateRequiredString(
      relationship.id,
      "riskRelationship.id",
    );

    if (
      !isRiskRelationshipKind(
        relationship.kind,
      )
    ) {
      throw propagationError(
        "INVALID_RISK_RELATIONSHIP_KIND",
        "Risk relationship has an unsupported kind.",
        "riskRelationship.kind",
      );
    }

    if (
      relationship.kind === "custom"
    ) {
      validateRequiredString(
        relationship.name,
        "riskRelationship.name",
      );
    } else if (
      relationship.name !== undefined
    ) {
      throw propagationError(
        "NAMED_NONCUSTOM_RELATIONSHIP",
        "Only custom relationships may declare a custom name.",
        "riskRelationship.name",
      );
    }

    validateSubject(
      relationship.from,
      "riskRelationship.from",
    );

    validateSubject(
      relationship.to,
      "riskRelationship.to",
    );

    if (
      relationship.from.id
      === relationship.to.id
    ) {
      throw propagationError(
        "SELF_RISK_RELATIONSHIP",
        "Risk relationship cannot connect a subject to itself.",
        "riskRelationship",
      );
    }

    validateRiskDomains(
      relationship.domains
      ?? [],
      "riskRelationship.domains",
    );

    if (
      relationship.active !== undefined
      && typeof relationship.active
      !== "boolean"
    ) {
      throw propagationError(
        "INVALID_RISK_PROPAGATION_VALUE",
        "Risk relationship active flag must be boolean.",
        "riskRelationship.active",
      );
    }

    validateStringCollection(
      relationship.evidenceIds
      ?? [],
      "riskRelationship.evidenceIds",
    );

    validateStringCollection(
      relationship.assumptions
      ?? [],
      "riskRelationship.assumptions",
    );

    validateStringCollection(
      relationship.unknowns
      ?? [],
      "riskRelationship.unknowns",
    );

    validateStringCollection(
      relationship.conflicts
      ?? [],
      "riskRelationship.conflicts",
    );

    ids.push(
      relationship.id,
    );
  }

  assertUniqueStrings(
    ids,
    "riskRelationships",
  );
}


/**
 * Validate propagated subjects.
 */
function validatePropagatedSubjects(
  value:
    unknown,
): asserts value is readonly PropagatedRiskSubject[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw propagationError(
      "INVALID_PROPAGATED_RISK_SUBJECTS",
      "Propagated risk subjects must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const item
    of value
  ) {
    if (
      !isOrdinaryRecord(
        item,
      )
    ) {
      throw propagationError(
        "INVALID_PROPAGATED_RISK_SUBJECT",
        "Propagated risk subject must be an ordinary object.",
      );
    }

    validateSubject(
      item.subject,
      "propagatedRiskSubject.subject",
    );

    validateRequiredString(
      item.sourceSubjectId,
      "propagatedRiskSubject.sourceSubjectId",
    );

    if (
      !isRiskLevel(
        item.effectiveRiskLevel,
      )
    ) {
      throw propagationError(
        "INVALID_RISK_PROPAGATION_LEVEL",
        "Propagated subject has an unsupported risk level.",
      );
    }

    if (
      !isRiskConsequenceLevel(
        item.effectiveConsequence,
      )
    ) {
      throw propagationError(
        "INVALID_RISK_PROPAGATION_CONSEQUENCE",
        "Propagated subject has an unsupported consequence.",
      );
    }

    validateRiskDomains(
      item.domains,
      "propagatedRiskSubject.domains",
    );

    validateStringCollection(
      item.pathIds,
      "propagatedRiskSubject.pathIds",
    );

    if (
      item.pathIds.length === 0
    ) {
      throw propagationError(
        "PROPAGATED_SUBJECT_WITHOUT_PATH",
        "Propagated subject requires at least one path.",
      );
    }

    validateStringCollection(
      item.evidenceIds,
      "propagatedRiskSubject.evidenceIds",
    );

    validateStringCollection(
      item.assumptions,
      "propagatedRiskSubject.assumptions",
    );

    validateStringCollection(
      item.unknowns,
      "propagatedRiskSubject.unknowns",
    );

    validateStringCollection(
      item.conflicts,
      "propagatedRiskSubject.conflicts",
    );

    ids.push(
      item.subject.id,
    );
  }

  assertUniqueStrings(
    ids,
    "riskPropagation.subjects",
  );
}


/**
 * Validate paths.
 */
function validatePaths(
  value:
    unknown,
): asserts value is readonly RiskPropagationPath[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_PATHS",
      "Risk-propagation paths must be an array.",
    );
  }

  const ids:
    string[] = [];

  for (
    const path
    of value
  ) {
    if (
      !isOrdinaryRecord(
        path,
      )
    ) {
      throw propagationError(
        "INVALID_RISK_PROPAGATION_PATH",
        "Risk-propagation path must be an ordinary object.",
      );
    }

    validateRequiredString(
      path.id,
      "riskPropagationPath.id",
    );

    validateStringCollection(
      path.subjectIds,
      "riskPropagationPath.subjectIds",
    );

    validateStringCollection(
      path.relationshipIds,
      "riskPropagationPath.relationshipIds",
    );

    validateStringCollection(
      path.ruleIds,
      "riskPropagationPath.ruleIds",
    );

    validatePositiveInteger(
      path.depth,
      "riskPropagationPath.depth",
    );

    if (
      path.subjectIds.length
      !== path.depth + 1
      || path.relationshipIds.length
      !== path.depth
    ) {
      throw propagationError(
        "INVALID_RISK_PROPAGATION_PATH_LENGTH",
        "Propagation path depth does not match its subjects and relationships.",
      );
    }

    if (
      typeof path.cycleDetected
      !== "boolean"
    ) {
      throw propagationError(
        "INVALID_RISK_PROPAGATION_VALUE",
        "Propagation path cycle flag must be boolean.",
      );
    }

    ids.push(
      path.id,
    );
  }

  assertUniqueStrings(
    ids,
    "riskPropagation.paths",
  );
}


/**
 * Validate propagation semantics.
 */
function validatePropagationSemantics(
  propagation:
    RiskPropagation,
): void {
  if (
    propagation.sourceRiskLevel
    !== "unknown"
    && propagation.effectiveRiskLevel
    !== "unknown"
    && compareRiskLevels(
      propagation.effectiveRiskLevel,
      propagation.sourceRiskLevel,
    ) === -1
  ) {
    throw propagationError(
      "RISK_PROPAGATION_LOWERED_RISK",
      "Risk propagation cannot lower source risk.",
      "riskPropagation.effectiveRiskLevel",
    );
  }

  if (
    compareConsequenceLevels(
      propagation.effectiveConsequence,
      propagation.declaredConsequence,
    ) < 0
  ) {
    throw propagationError(
      "RISK_PROPAGATION_LOWERED_CONSEQUENCE",
      "Risk propagation cannot lower declared consequence.",
      "riskPropagation.effectiveConsequence",
    );
  }

  if (
    propagation.outcome === "contained"
    && propagation.subjects.length > 0
  ) {
    throw propagationError(
      "CONTAINED_PROPAGATION_WITH_SUBJECTS",
      "Contained propagation cannot include reached subjects.",
    );
  }

  if (
    propagation.outcome === "propagated"
    && propagation.subjects.length === 0
  ) {
    throw propagationError(
      "PROPAGATED_WITHOUT_SUBJECTS",
      "Propagated outcome requires at least one reached subject.",
    );
  }

  if (
    propagation.outcome === "partial"
    && !propagation.truncated
  ) {
    throw propagationError(
      "PARTIAL_PROPAGATION_NOT_TRUNCATED",
      "Partial propagation requires a truncated traversal.",
    );
  }

  if (
    propagation.truncated
    !== (
      propagation.truncationReasons
        .length > 0
    )
  ) {
    throw propagationError(
      "INVALID_PROPAGATION_TRUNCATION",
      "Propagation truncation flag and reasons disagree.",
    );
  }

  if (
    propagation.outcome === "deferred"
    && propagation.unknowns.length === 0
  ) {
    throw propagationError(
      "DEFERRED_PROPAGATION_WITHOUT_UNKNOWN",
      "Deferred propagation requires explicit unknown structure.",
    );
  }

  const pathIds =
    new Set(
      propagation.paths.map(
        path =>
          path.id,
      ),
    );

  const missingPathIds =
    propagation.subjects
      .flatMap(
        subject =>
          subject.pathIds,
      )
      .filter(
        pathId =>
          !pathIds.has(
            pathId,
          ),
      );

  if (
    missingPathIds.length > 0
  ) {
    throw propagationError(
      "SUBJECT_REFERENCES_UNKNOWN_PATH",
      "Propagated subject references an undeclared path.",
      "riskPropagation.subjects.pathIds",
    );
  }
}


/**
 * Return possible traversals for a relationship from one subject.
 */
function relationshipTraversals(
  subject:
    RiskSubject,

  relationship:
    RiskPropagationRelationship,
): readonly {
  readonly from:
    RiskSubject;

  readonly to:
    RiskSubject;
}[] {
  const traversals:
    {
      readonly from:
        RiskSubject;

      readonly to:
        RiskSubject;
    }[] = [];

  if (
    relationship.from.id
    === subject.id
  ) {
    traversals.push({
      from:
        relationship.from,

      to:
        relationship.to,
    });
  }

  if (
    relationship.to.id
    === subject.id
  ) {
    traversals.push({
      from:
        relationship.to,

      to:
        relationship.from,
    });
  }

  return traversals;
}


/**
 * Return whether a rule admits one traversal.
 */
function matchesRule(
  rule:
    RiskPropagationRule,

  relationship:
    RiskPropagationRelationship,

  from:
    RiskSubject,

  to:
    RiskSubject,

  state:
    TraversalState,
): boolean {
  if (
    !rule.relationshipKinds
      .includes(
        relationship.kind,
      )
  ) {
    return false;
  }

  const naturalDirection =
    relationship.from.id
    === from.id;

  if (
    rule.direction === "forward"
    && !naturalDirection
  ) {
    return false;
  }

  if (
    rule.direction === "reverse"
    && naturalDirection
  ) {
    return false;
  }

  if (
    rule.sourceKinds.length > 0
    && !rule.sourceKinds
      .includes(
        from.kind,
      )
  ) {
    return false;
  }

  if (
    rule.targetKinds.length > 0
    && !rule.targetKinds
      .includes(
        to.kind,
      )
  ) {
    return false;
  }

  if (
    rule.domains.length > 0
    && !rule.domains.some(
      domain =>
        state.domains.includes(
          domain,
        )
        || relationship.domains
          .includes(
            domain,
          )
    )
  ) {
    return false;
  }

  if (
    rule.minimumRiskLevel
    !== undefined
  ) {
    const comparison =
      compareRiskLevels(
        state.riskLevel,
        rule.minimumRiskLevel,
      );

    if (
      comparison === undefined
      || comparison < 0
    ) {
      return false;
    }
  }

  return true;
}


/**
 * Return whether additional eligible traversal exists beyond a depth
 * boundary.
 */
function hasEligibleOutgoingEdge(
  state:
    TraversalState,

  relationships:
    readonly RiskPropagationRelationship[],

  rules:
    readonly RiskPropagationRule[],
): boolean {
  return relationships.some(
    relationship =>
      relationship.active
      && relationshipTraversals(
        state.subject,
        relationship,
      ).some(
        traversal =>
          rules.some(
            rule =>
              matchesRule(
                rule,
                relationship,
                traversal.from,
                traversal.to,
                state,
              ),
          ),
      ),
  );
}


/**
 * Freeze normalized relationships.
 */
function freezeRelationships(
  input:
    readonly CreateRiskPropagationRelationshipInput[],
): readonly RiskPropagationRelationship[] {
  return Object.freeze(
    input.map(
      relationship =>
        deepFreeze({
          id:
            relationship.id,

          kind:
            relationship.kind,

          ...(relationship.name
            !== undefined
            ? {
                name:
                  relationship.name,
              }
            : {}),

          from:
            freezeSubject(
              relationship.from,
            ),

          to:
            freezeSubject(
              relationship.to,
            ),

          domains:
            Object.freeze([
              ...(relationship.domains
                ?? []),
            ]),

          active:
            relationship.active
            ?? true,

          evidenceIds:
            frozenStrings(
              relationship.evidenceIds
              ?? [],
            ),

          assumptions:
            frozenStrings(
              relationship.assumptions
              ?? [],
            ),

          unknowns:
            frozenStrings(
              relationship.unknowns
              ?? [],
            ),

          conflicts:
            frozenStrings(
              relationship.conflicts
              ?? [],
            ),
        }),
    ),
  );
}


/**
 * Freeze policy.
 */
function freezePolicy(
  policy:
    RiskPropagationPolicy,
): RiskPropagationPolicy {
  return deepFreeze({
    ...policy,

    rules:
      Object.freeze(
        policy.rules.map(
          rule =>
            Object.freeze({
              ...rule,

              relationshipKinds:
                Object.freeze([
                  ...rule.relationshipKinds,
                ]),

              sourceKinds:
                Object.freeze([
                  ...rule.sourceKinds,
                ]),

              targetKinds:
                Object.freeze([
                  ...rule.targetKinds,
                ]),

              domains:
                Object.freeze([
                  ...rule.domains,
                ]),

              evidenceIds:
                frozenStrings(
                  rule.evidenceIds,
                ),
            }),
        ),
      ),
  });
}


/**
 * Freeze propagation result.
 */
function freezePropagation(
  propagation:
    RiskPropagation,
): RiskPropagation {
  assertRiskPropagation(
    propagation,
  );

  return deepFreeze({
    ...propagation,

    sourceSubject:
      freezeSubject(
        propagation.sourceSubject,
      ),

    subjects:
      Object.freeze([
        ...propagation.subjects,
      ]),

    paths:
      Object.freeze([
        ...propagation.paths,
      ]),

    truncationReasons:
      frozenStrings(
        propagation.truncationReasons,
      ),

    evidenceIds:
      frozenStrings(
        propagation.evidenceIds,
      ),

    assumptions:
      frozenStrings(
        propagation.assumptions,
      ),

    unknowns:
      frozenStrings(
        propagation.unknowns,
      ),

    conflicts:
      frozenStrings(
        propagation.conflicts,
      ),
  });
}


/**
 * Validate subject.
 */
function validateSubject(
  value:
    unknown,

  path:
    string,
): asserts value is RiskSubject {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_SUBJECT",
      `${path} must be an ordinary object.`,
      path,
    );
  }

  validateRequiredString(
    value.id,
    `${path}.id`,
  );

  if (
    !isRiskSubjectKind(
      value.kind,
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_SUBJECT_KIND",
      `${path} has an unsupported subject kind.`,
      `${path}.kind`,
    );
  }

  if (
    value.reference !== undefined
  ) {
    validateRequiredString(
      value.reference,
      `${path}.reference`,
    );
  }
}


/**
 * Freeze subject.
 */
function freezeSubject(
  subject:
    RiskSubject,
): RiskSubject {
  return Object.freeze({
    id:
      subject.id,

    kind:
      subject.kind,

    ...(subject.reference
      !== undefined
      ? {
          reference:
            subject.reference,
        }
      : {}),
  });
}


/**
 * Validate attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is RiskPropagationAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_ATTRIBUTION",
      "Risk-propagation attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "riskPropagationAttribution.observerContextId",
  );

  if (
    value.operationId !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "riskPropagationAttribution.operationId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "riskPropagationAttribution.contextId",
    );
  }
}


/**
 * Freeze attribution.
 */
function freezeAttribution(
  value:
    RiskPropagationAttribution,
): RiskPropagationAttribution {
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
 * Return whether policy is current.
 */
function isPolicyCurrent(
  policy:
    RiskPropagationPolicy,

  at:
    string,
): boolean {
  if (
    policy.status !== "active"
  ) {
    return false;
  }

  const time =
    Date.parse(
      at,
    );

  return (
    time >= Date.parse(
      policy.validFrom,
    )
    && (
      policy.validUntil
      === undefined
      || time < Date.parse(
        policy.validUntil,
      )
    )
  );
}


/**
 * Runtime construction.
 */
function createRuntime(
  input:
    Partial<
      RiskPropagationRuntime
    >
    | undefined,
): RiskPropagationRuntime {
  const runtime:
    RiskPropagationRuntime = {
      now:
        input?.now
        ?? (() =>
          new Date()
            .toISOString()),

      createId:
        input?.createId
        ?? (
          prefix =>
            `${prefix}_${crypto.randomUUID()}`
        ),
    };

  validateTimestamp(
    runtime.now(),
    "riskPropagation.runtime.now",
  );

  validateRequiredString(
    runtime.createId(
      "risk_propagation",
    ),
    "riskPropagation.runtime.createId",
  );

  return Object.freeze(
    runtime,
  );
}


/**
 * Propagation structural failure vocabulary.
 *
 * Contained, propagated, partial, and deferred are ordinary outcomes.
 */
export type RiskPropagationErrorCode =
  | "INVALID_RISK_PROPAGATOR_OPTIONS"
  | "INVALID_RISK_PROPAGATION_REQUEST"
  | "INVALID_RISK_PROPAGATION"
  | "INVALID_RISK_PROPAGATION_TYPE"
  | "INVALID_RISK_PROPAGATION_OUTCOME"
  | "INVALID_RISK_PROPAGATION_LEVEL"
  | "INVALID_RISK_PROPAGATION_CONSEQUENCE"
  | "INVALID_RISK_PROPAGATION_POLICY"
  | "INVALID_RISK_PROPAGATION_POLICY_STATUS"
  | "INVALID_RISK_PROPAGATION_UNKNOWN_POLICY"
  | "INVALID_RISK_PROPAGATION_POLICY_VALIDITY"
  | "INVALID_RISK_PROPAGATION_RULES"
  | "INVALID_RISK_PROPAGATION_RULE"
  | "INVALID_RISK_PROPAGATION_DIRECTION"
  | "EMPTY_RISK_PROPAGATION_RELATIONSHIPS"
  | "INVALID_RISK_RELATIONSHIPS"
  | "INVALID_RISK_RELATIONSHIP"
  | "INVALID_RISK_RELATIONSHIP_KIND"
  | "NAMED_NONCUSTOM_RELATIONSHIP"
  | "SELF_RISK_RELATIONSHIP"
  | "SOURCE_SUBJECT_ABSENT_FROM_GRAPH"
  | "INVALID_PROPAGATED_RISK_SUBJECTS"
  | "INVALID_PROPAGATED_RISK_SUBJECT"
  | "PROPAGATED_SUBJECT_WITHOUT_PATH"
  | "INVALID_RISK_PROPAGATION_PATHS"
  | "INVALID_RISK_PROPAGATION_PATH"
  | "INVALID_RISK_PROPAGATION_PATH_LENGTH"
  | "RISK_PROPAGATION_LOWERED_RISK"
  | "RISK_PROPAGATION_LOWERED_CONSEQUENCE"
  | "CONTAINED_PROPAGATION_WITH_SUBJECTS"
  | "PROPAGATED_WITHOUT_SUBJECTS"
  | "PARTIAL_PROPAGATION_NOT_TRUNCATED"
  | "INVALID_PROPAGATION_TRUNCATION"
  | "DEFERRED_PROPAGATION_WITHOUT_UNKNOWN"
  | "SUBJECT_REFERENCES_UNKNOWN_PATH"
  | "CLASSIFICATION_AFTER_PROPAGATION_REQUEST"
  | "INVALID_RISK_PROPAGATION_SUBJECT"
  | "INVALID_RISK_PROPAGATION_SUBJECT_KIND"
  | "INVALID_RISK_PROPAGATION_ATTRIBUTION"
  | "INVALID_RISK_PROPAGATION_VERSION"
  | "INVALID_RISK_PROPAGATION_TIMESTAMP"
  | "INVALID_RISK_PROPAGATION_VALUE"
  | "INVALID_RISK_PROPAGATION_COUNT"
  | "DUPLICATE_RISK_PROPAGATION_VALUE";


export interface RiskPropagationErrorOptions {
  readonly code:
    RiskPropagationErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical propagation structural failure.
 */
export class RiskPropagationError
  extends Error {

  readonly code:
    RiskPropagationErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      RiskPropagationErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "RiskPropagationError";

    this.code =
      options.code;

    if (
      options.path !== undefined
    ) {
      this.path =
        options.path;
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
 * Construct bounded propagation error.
 */
function propagationError(
  code:
    RiskPropagationErrorCode,

  message:
    string,

  path?:
    string,
): RiskPropagationError {
  return new RiskPropagationError({
    code,
    message,

    ...(path !== undefined
      ? {
          path,
        }
      : {}),
  });
}


/**
 * Validate relationship-kind collection.
 */
function validateRelationshipKinds(
  value:
    unknown,

  path:
    string,
): asserts value is readonly RiskRelationshipKind[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_VALUE",
      `${path} must be an array.`,
      path,
    );
  }

  for (
    const kind
    of value
  ) {
    if (
      !isRiskRelationshipKind(
        kind,
      )
    ) {
      throw propagationError(
        "INVALID_RISK_RELATIONSHIP_KIND",
        `${path} contains an unsupported relationship kind.`,
        path,
      );
    }
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
  );
}


/**
 * Validate subject-kind collection.
 */
function validateSubjectKinds(
  value:
    unknown,

  path:
    string,
): asserts value is readonly RiskSubjectKind[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_VALUE",
      `${path} must be an array.`,
      path,
    );
  }

  for (
    const kind
    of value
  ) {
    if (
      !isRiskSubjectKind(
        kind,
      )
    ) {
      throw propagationError(
        "INVALID_RISK_PROPAGATION_SUBJECT_KIND",
        `${path} contains an unsupported subject kind.`,
        path,
      );
    }
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
  );
}


/**
 * Validate risk-domain collection.
 */
function validateRiskDomains(
  value:
    unknown,

  path:
    string,
): asserts value is readonly RiskDomain[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_VALUE",
      `${path} must be an array.`,
      path,
    );
  }

  for (
    const domain
    of value
  ) {
    if (
      !isRiskDomain(
        domain,
      )
    ) {
      throw propagationError(
        "INVALID_RISK_PROPAGATION_VALUE",
        `${path} contains an unsupported risk domain.`,
        path,
      );
    }
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
  );
}


/**
 * Validate non-negative integer.
 */
function validateNonNegativeInteger(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isSafeInteger(
      value,
    )
    || value < 0
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_COUNT",
      `${path} must be a non-negative safe integer.`,
      path,
    );
  }
}


/**
 * Validate positive integer.
 */
function validatePositiveInteger(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isSafeInteger(
      value,
    )
    || value < 1
  ) {
    throw propagationError(
      "INVALID_RISK_PROPAGATION_COUNT",
      `${path} must be a positive safe integer.`,
      path,
    );
  }
}


/**
 * Validate semantic version.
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
    throw propagationError(
      "INVALID_RISK_PROPAGATION_VERSION",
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
    throw propagationError(
      "INVALID_RISK_PROPAGATION_VALUE",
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
    throw propagationError(
      "INVALID_RISK_PROPAGATION_VALUE",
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
    throw propagationError(
      "INVALID_RISK_PROPAGATION_TIMESTAMP",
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
  const seen =
    new Set<string>();

  for (
    const value
    of values
  ) {
    if (
      seen.has(
        value,
      )
    ) {
      throw propagationError(
        "DUPLICATE_RISK_PROPAGATION_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
    );
  }
}


/**
 * Return immutable unique risk domains.
 */
function uniqueRiskDomains(
  values:
    readonly RiskDomain[],
): readonly RiskDomain[] {
  return Object.freeze([
    ...new Set(
      values,
    ),
  ]);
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
 * Copy and freeze strings.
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
 * Freeze ordinary propagation-owned values.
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
