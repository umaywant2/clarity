/**
 * NIMMS / Invariant Tests
 * Unresolved is stable.
 *
 * These tests protect the invariant that unresolved reasoning and
 * uncertainty remain explicit, inspectable outcomes.
 *
 * They verify:
 *
 *   - an unknown proposition remains unknown;
 *   - an unreached goal remains unreached;
 *   - unsupported does not become false;
 *   - unresolved uncertainty is not assigned a synthetic probability;
 *   - a missing proposition remains explicitly unresolved;
 *   - an unknown uncertainty value retains its unknown structure;
 *   - an unknown estimate source remains unresolved;
 *   - a missing custom evaluator remains unresolved;
 *   - a contradicted proposition remains unresolved in uncertainty;
 *   - mixed assessed/unresolved results remain mixed;
 *   - repeating an analysis preserves semantic unresolved structure;
 *   - unresolved results and analyses are immutable.
 *
 * Protected grammar:
 *
 *   unresolved             != false
 *   unknown                != false
 *   unsupported            != improbable
 *   missing estimate       != zero
 *   missing proposition    != negative proposition
 *   contradiction          != resolution
 *   unresolved repeatedly  != progressively resolved
 *   stable                 != verified
 */

import {
  describe,
  expect,
  it,
} from "vitest";

import type {
  ReasoningRequest,
  ReasoningResult,
  ReasonerRuntime,
  ReasoningUncertaintyAssessment,
  UncertaintyAnalyzerRuntime,
} from "../../src/reasoning";

import {
  createReasoner,
  createUncertaintyAnalyzer,
  evaluateReasoningUncertainty,
  getExplicitProbability,
  getReasoningProposition,
  getUncertaintyResult,
  hasUnresolvedReasoning,
  hasUnresolvedUncertainty,
} from "../../src/reasoning";


/**
 * Deterministic reasoner runtime.
 */
function createReasonerRuntime():
  ReasonerRuntime {

  let idSequence =
    0;

  return Object.freeze({
    now:
      () =>
        "2026-01-01T00:00:00.000Z",

    createId:
      (prefix: string) => {
        idSequence +=
          1;

        return `${prefix}_${idSequence}`;
      },
  });
}


/**
 * Deterministic uncertainty runtime.
 *
 * Different analysis IDs are allowed. The invariant concerns semantic
 * unresolved structure rather than artifact identity.
 */
function createUncertaintyRuntime():
  UncertaintyAnalyzerRuntime {

  let idSequence =
    0;

  return Object.freeze({
    now:
      () =>
        "2026-01-01T00:01:00.000Z",

    createId:
      (prefix: string) => {
        idSequence +=
          1;

        return `${prefix}_${idSequence}`;
      },
  });
}


/**
 * Create the canonical structural reasoner used by these tests.
 */
function createTestReasoner() {
  return createReasoner({
    policy: {
      maximumSteps:
        10,

      maximumPropositions:
        20,

      requireSupportedInputs:
        true,

      stopWhenGoalsReached:
        true,
    },

    attribution: {
      observerContextId:
        "observer:unresolved-is-stable",

      reasonerId:
        "reasoner:test",

      reasonerVersion:
        "1.0.0",
    },

    runtime:
      createReasonerRuntime(),
  });
}


/**
 * Create one request containing explicit unresolved structure.
 */
function createUnknownReasoningRequest():
  ReasoningRequest {

  return {
    id:
      "reasoning-request:unknown",

    propositions: [
      {
        id:
          "proposition:system-ready",

        role:
          "observation",

        statement:
          "The system is ready.",

        state:
          "unknown",

        confidence:
          "unknown",

        evidenceIds: [],

        assumptionIds: [],

        unknowns: [
          "No readiness observation is currently available.",
        ],

        conflicts: [],
      },
    ],

    rules: [],

    goals: [
      {
        id:
          "goal:system-ready",

        propositionId:
          "proposition:system-ready",

        description:
          "Determine whether the system is ready.",
      },
    ],

    requestedAt:
      "2026-01-01T00:00:00.000Z",
  };
}


/**
 * Create reasoning with one supported proposition.
 */
function createSupportedReasoning():
  ReasoningResult {

  return createTestReasoner()
    .reason({
      id:
        "reasoning-request:supported",

      propositions: [
        {
          id:
            "proposition:temperature-known",

          role:
            "observation",

          statement:
            "A temperature measurement is available.",

          state:
            "supported",

          confidence:
            "moderate",

          evidenceIds: [
            "evidence:temperature-reading",
          ],

          assumptionIds: [],

          unknowns: [],

          conflicts: [],
        },
      ],

      rules: [],

      goals: [
        {
          id:
            "goal:temperature-known",

          propositionId:
            "proposition:temperature-known",

          description:
            "Determine whether a temperature measurement is available.",
        },
      ],

      requestedAt:
        "2026-01-01T00:00:00.000Z",
    });
}


/**
 * Create reasoning with one explicitly contradicted proposition.
 */
function createContradictedReasoning():
  ReasoningResult {

  return createTestReasoner()
    .reason({
      id:
        "reasoning-request:contradicted",

      propositions: [
        {
          id:
            "proposition:service-healthy",

          role:
            "observation",

          statement:
            "The service is healthy.",

          state:
            "contradicted",

          evidenceIds: [
            "evidence:health-report",
          ],

          assumptionIds: [],

          unknowns: [],

          conflicts: [
            "Available health reports disagree.",
          ],
        },
      ],

      rules: [],

      goals: [
        {
          id:
            "goal:service-healthy",

          propositionId:
            "proposition:service-healthy",

          description:
            "Determine whether the service is healthy.",
        },
      ],

      requestedAt:
        "2026-01-01T00:00:00.000Z",
    });
}


/**
 * Common assessment material.
 */
function assessmentBase(
  id:
    string,

  propositionId:
    string,
) {
  return {
    id,

    status:
      "active" as const,

    propositionId,

    name:
      "Test uncertainty",

    description:
      "Records explicit uncertainty without resolving it implicitly.",

    rationale:
      "The invariant requires unresolved structure to remain visible.",

    evidenceIds:
      [],

    assumptionIds:
      [],

    unknowns:
      [],

    conflicts:
      [],
  };
}


describe(
  "unresolved is stable invariant",
  () => {
    it(
      "keeps an unknown proposition and its goal unresolved",
      () => {
        const reasoning =
          createTestReasoner()
            .reason(
              createUnknownReasoningRequest(),
            );

        const proposition =
          getReasoningProposition(
            reasoning,
            "proposition:system-ready",
          );

        expect(
          reasoning.outcome,
        ).toBe(
          "deferred",
        );

        expect(
          hasUnresolvedReasoning(
            reasoning,
          ),
        ).toBe(
          true,
        );

        expect(
          proposition?.state,
        ).toBe(
          "unknown",
        );

        expect(
          proposition?.unknowns,
        ).toEqual([
          "No readiness observation is currently available.",
        ]);

        expect(
          reasoning.goals,
        ).toEqual([
          expect.objectContaining({
            goalId:
              "goal:system-ready",

            propositionId:
              "proposition:system-ready",

            state:
              "unknown",

            reached:
              false,
          }),
        ]);

        const firstGoal = reasoning.goals[0];

        if (firstGoal === undefined) {
          throw new Error(
            "Expected the first reasoning goal to exist.",
          );
        }

        expect(
          firstGoal.state,
        ).not.toBe(
          "unsupported",
        );

        expect(
          Object.prototype.hasOwnProperty.call(
            firstGoal,
            "truth",
          ),
        ).toBe(
          false,
        );
      },
    );


    it(
      "does not convert an unsupported goal into a false proposition",
      () => {
        const reasoning =
          createTestReasoner()
            .reason({
              id:
                "reasoning-request:unsupported-goal",

              propositions: [
                {
                  id:
                    "proposition:premise",

                  role:
                    "premise",

                  statement:
                    "A premise exists.",

                  state:
                    "supported",

                  evidenceIds: [],

                  assumptionIds: [],

                  unknowns: [],

                  conflicts: [],
                },
              ],

              rules: [
                {
                  id:
                    "rule:unreachable-conclusion",

                  kind:
                    "conditional",

                  mode:
                    "all",

                  requires: [
                    "proposition:unreachable-input",
                  ],

                  conclusion: {
                    id:
                      "proposition:goal",

                    statement:
                      "The requested conclusion is established.",
                  },

                  rationale:
                    "The rule requires an unavailable supported input.",

                  evidenceIds: [],

                  assumptionIds: [],

                  unknowns: [],

                  conflicts: [],
                },
                {
                  id:
                    "rule:declare-input",

                  kind:
                    "conditional",

                  mode:
                    "all",

                  requires: [
                    "proposition:goal",
                  ],

                  conclusion: {
                    id:
                      "proposition:unreachable-input",

                    statement:
                      "The unavailable input is established.",
                  },

                  rationale:
                    "This cyclic structure has no supported starting point.",

                  evidenceIds: [],

                  assumptionIds: [],

                  unknowns: [],

                  conflicts: [],
                },
              ],

              goals: [
                {
                  id:
                    "goal:unreached",

                  propositionId:
                    "proposition:goal",

                  description:
                    "Test an unreached declared goal.",
                },
              ],

              requestedAt:
                "2026-01-01T00:00:00.000Z",
            });

        expect(
          reasoning.outcome,
        ).toBe(
          "inconclusive",
        );

        expect(
          reasoning.goals[0],
        ).toEqual(
          expect.objectContaining({
            state:
              "unsupported",

            reached:
              false,
          }),
        );

        expect(
          hasUnresolvedReasoning(
            reasoning,
          ),
        ).toBe(
          true,
        );

        expect(
          getReasoningProposition(
            reasoning,
            "proposition:goal",
          ),
        ).toBeUndefined();
      },
    );


    it(
      "keeps explicit unknown uncertainty unresolved without inventing probability",
      () => {
        const reasoning =
          createSupportedReasoning();

        const result =
          evaluateReasoningUncertainty(
            reasoning,

            {
              ...assessmentBase(
                "assessment:unknown-value",
                "proposition:temperature-known",
              ),

              value: {
                kind:
                  "unknown",

                unknowns: [
                  "The measurement uncertainty was not supplied.",
                ],
              },

              sourceKind:
                "declared",
            },
          );

        expect(
          result.outcome,
        ).toBe(
          "unresolved",
        );

        expect(
          result.reason,
        ).toBe(
          "uncertainty-value-unknown",
        );

        expect(
          result.value,
        ).toEqual({
          kind:
            "unknown",

          unknowns: [
            "The measurement uncertainty was not supplied.",
          ],
        });

        expect(
          result.unknowns,
        ).toContain(
          "The measurement uncertainty was not supplied.",
        );

        expect(
          getExplicitProbability(
            result,
          ),
        ).toBeUndefined();

        expect(
          Object.isFrozen(
            result,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            result.unknowns,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            result.value,
          ),
        ).toBe(
          true,
        );
      },
    );


    it(
      "keeps a missing proposition explicitly unresolved",
      () => {
        const reasoning =
          createSupportedReasoning();

        const result =
          evaluateReasoningUncertainty(
            reasoning,

            {
              ...assessmentBase(
                "assessment:missing-proposition",
                "proposition:not-present",
              ),

              value: {
                kind:
                  "probability",

                probability:
                  0.75,
              },

              sourceKind:
                "measured",
            },
          );

        expect(
          result.outcome,
        ).toBe(
          "unresolved",
        );

        expect(
          result.reason,
        ).toBe(
          "uncertainty-proposition-missing",
        );

        expect(
          result.propositionState,
        ).toBeUndefined();

        expect(
          result.value,
        ).toBeUndefined();

        expect(
          result.unknowns,
        ).toContain(
          "Proposition proposition:not-present is missing.",
        );

        /*
         * The declared probability is not returned as an evaluated
         * probability when its proposition is absent.
         */
        expect(
          getExplicitProbability(
            result,
          ),
        ).toBeUndefined();
      },
    );


    it(
      "keeps an unknown estimate source unresolved",
      () => {
        const reasoning =
          createSupportedReasoning();

        const result =
          evaluateReasoningUncertainty(
            reasoning,

            {
              ...assessmentBase(
                "assessment:unknown-source",
                "proposition:temperature-known",
              ),

              value: {
                kind:
                  "probability",

                probability:
                  0.8,
              },

              sourceKind:
                "unknown",

              unknowns: [
                "The estimate source was not identified.",
              ],
            },
          );

        expect(
          result.outcome,
        ).toBe(
          "unresolved",
        );

        expect(
          result.reason,
        ).toBe(
          "uncertainty-source-unknown",
        );

        expect(
          result.unknowns,
        ).toEqual(
          expect.arrayContaining([
            "The estimate source was not identified.",
            "The uncertainty estimate source is unresolved.",
          ]),
        );

        /*
         * The explicit numeric value remains inspectable, but its source
         * remains unresolved. The number does not resolve its provenance.
         */
        expect(
          getExplicitProbability(
            result,
          ),
        ).toBe(
          0.8,
        );

        expect(
          result.sourceKind,
        ).toBe(
          "unknown",
        );
      },
    );


    it(
      "keeps custom uncertainty unresolved when its evaluator is unavailable",
      () => {
        const reasoning =
          createSupportedReasoning();

        const result =
          evaluateReasoningUncertainty(
            reasoning,

            {
              ...assessmentBase(
                "assessment:custom",
                "proposition:temperature-known",
              ),

              value: {
                kind:
                  "custom",

                customKind:
                  "domain-specific-estimate",

                values: {
                  classification:
                    "indeterminate",

                  reviewed:
                    false,
                },
              },

              sourceKind:
                "declared",
            },
          );

        expect(
          result.outcome,
        ).toBe(
          "unresolved",
        );

        expect(
          result.reason,
        ).toBe(
          "custom-uncertainty-evaluator-missing",
        );

        expect(
          result.unknowns,
        ).toContain(
          "Custom evaluator domain-specific-estimate is unavailable.",
        );

        expect(
          result.value,
        ).toEqual({
          kind:
            "custom",

          customKind:
            "domain-specific-estimate",

          values: {
            classification:
              "indeterminate",

            reviewed:
              false,
          },
        });

        expect(
          getExplicitProbability(
            result,
          ),
        ).toBeUndefined();
      },
    );


    it(
      "keeps a contradicted proposition unresolved rather than selecting a side",
      () => {
        const reasoning =
          createContradictedReasoning();

        const result =
          evaluateReasoningUncertainty(
            reasoning,

            {
              ...assessmentBase(
                "assessment:contradicted",
                "proposition:service-healthy",
              ),

              value: {
                kind:
                  "qualitative",

                confidence:
                  "moderate",
              },

              sourceKind:
                "derived",
            },
          );

        expect(
          result.outcome,
        ).toBe(
          "unresolved",
        );

        expect(
          result.reason,
        ).toBe(
          "uncertainty-proposition-contradicted",
        );

        expect(
          result.propositionState,
        ).toBe(
          "contradicted",
        );

        expect(
          result.value,
        ).toBeUndefined();

        expect(
          result.conflicts,
        ).toContain(
          "Available health reports disagree.",
        );

        expect(
          getExplicitProbability(
            result,
          ),
        ).toBeUndefined();
      },
    );


    it(
      "preserves mixed assessed and unresolved results as mixed",
      () => {
        const reasoning =
          createSupportedReasoning();

        const assessments:
          readonly ReasoningUncertaintyAssessment[] = [
          {
            ...assessmentBase(
              "assessment:assessed",
              "proposition:temperature-known",
            ),

            value: {
              kind:
                "interval",

              intervalKind:
                "measurement",

              lower:
                20,

              upper:
                22,

              unit:
                "celsius",
            },

            sourceKind:
              "measured",
          },
          {
            ...assessmentBase(
              "assessment:unresolved",
              "proposition:temperature-known",
            ),

            value: {
              kind:
                "unknown",

              unknowns: [
                "Calibration uncertainty is unavailable.",
              ],
            },

            sourceKind:
              "declared",
          },
        ];

        const analyzer =
          createUncertaintyAnalyzer({
            attribution: {
              observerContextId:
                "observer:unresolved-is-stable",
            },

            runtime:
              createUncertaintyRuntime(),
          });

        const analysis =
          analyzer.analyze(
            reasoning,
            assessments,
          );

        expect(
          analysis.outcome,
        ).toBe(
          "mixed",
        );

        expect(
          analysis.assessedAssessmentIds,
        ).toEqual([
          "assessment:assessed",
        ]);

        expect(
          analysis.unresolvedAssessmentIds,
        ).toEqual([
          "assessment:unresolved",
        ]);

        expect(
          analysis.notApplicableAssessmentIds,
        ).toEqual([]);

        expect(
          hasUnresolvedUncertainty(
            analysis,
          ),
        ).toBe(
          true,
        );

        expect(
          getUncertaintyResult(
            analysis,
            "assessment:unresolved",
          ),
        ).toEqual(
          expect.objectContaining({
            outcome:
              "unresolved",

            reason:
              "uncertainty-value-unknown",
          }),
        );
      },
    );


    it(
      "preserves unresolved semantics across repeated analyses",
      () => {
        const reasoning =
          createSupportedReasoning();

        const assessment:
          ReasoningUncertaintyAssessment = {
          ...assessmentBase(
            "assessment:stable-unresolved",
            "proposition:temperature-known",
          ),

          value: {
            kind:
              "unknown",

            unknowns: [
              "No uncertainty estimate is available.",
            ],
          },

          sourceKind:
            "declared",
        };

        const analyzer =
          createUncertaintyAnalyzer({
            attribution: {
              observerContextId:
                "observer:unresolved-is-stable",
            },

            runtime:
              createUncertaintyRuntime(),
          });

        const first =
          analyzer.analyze(
            reasoning,
            [
              assessment,
            ],
          );

        const second =
          analyzer.analyze(
            reasoning,
            [
              assessment,
            ],
          );

        expect(
          second.id,
        ).not.toBe(
          first.id,
        );

        expect(
          second.outcome,
        ).toBe(
          first.outcome,
        );

        expect(
          second.unresolvedAssessmentIds,
        ).toEqual(
          first.unresolvedAssessmentIds,
        );

        expect(
          second.unknowns,
        ).toEqual(
          first.unknowns,
        );

        expect(
          second.conflicts,
        ).toEqual(
          first.conflicts,
        );

        expect(
          second.results,
        ).toEqual(
          first.results,
        );

        const secondFirstResult = second.results[0];

        if (secondFirstResult === undefined) {
          throw new Error(
            "Expected the first uncertainty result to exist.",
          );
        }

        expect(
          getExplicitProbability(
            secondFirstResult,
          ),
        ).toBeUndefined();

        expect(
          hasUnresolvedUncertainty(
            first,
          ),
        ).toBe(
          true,
        );

        expect(
          hasUnresolvedUncertainty(
            second,
          ),
        ).toBe(
          true,
        );
      },
    );


    it(
      "returns deeply immutable unresolved analyses",
      () => {
        const reasoning =
          createSupportedReasoning();

        const analyzer =
          createUncertaintyAnalyzer({
            attribution: {
              observerContextId:
                "observer:unresolved-is-stable",
            },

            runtime:
              createUncertaintyRuntime(),
          });

        const analysis =
          analyzer.analyze(
            reasoning,

            [
              {
                ...assessmentBase(
                  "assessment:immutable-unresolved",
                  "proposition:temperature-known",
                ),

                value: {
                  kind:
                    "unknown",

                  unknowns: [
                    "The uncertainty remains unresolved.",
                  ],
                },

                sourceKind:
                  "declared",
              },
            ],
          );

        expect(
          Object.isFrozen(
            analysis,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            analysis.results,
          ),
        ).toBe(
          true,
        );

        const firstAnalysisResult = analysis.results[0];

        if (firstAnalysisResult === undefined) {
          throw new Error(
            "Expected the first uncertainty analysis result to exist.",
          );
        }

        expect(
          Object.isFrozen(
            firstAnalysisResult,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            firstAnalysisResult.unknowns,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            analysis.unresolvedAssessmentIds,
          ),
        ).toBe(
          true,
        );

        expect(
          Object.isFrozen(
            analysis.attribution,
          ),
        ).toBe(
          true,
        );

        expect(
          Reflect.set(
            firstAnalysisResult,
            "outcome",
            "assessed",
          ),
        ).toBe(
          false,
        );

        expect(
          Reflect.set(
            firstAnalysisResult.unknowns,
            0,
            "silently resolved",
          ),
        ).toBe(
          false,
        );

        expect(
          firstAnalysisResult.outcome,
        ).toBe(
          "unresolved",
        );

        expect(
          firstAnalysisResult.unknowns,
        ).toContain(
          "The uncertainty remains unresolved.",
        );
      },
    );
  },
);
