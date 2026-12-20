# SAI-RISK-01: Consequence and OpenRisk Conformance
## Acceptance Test Specification v0.1

**Project:** Clarity / NIMMS / SAI  
**Requirement:** SAI-RISK-01  
**Phase:** AACCC Phase 0, Requirements Verification  
**Status:** Draft, not yet executed  
**Target:** Vitest / TypeScript

### 1. Conformance Objective

Verify that SAI consequence reasoning:

1. Uses the canonical C0–C6 classification vocabulary.
2. Produces deterministic, policy-attributable classifications.
3. Separates classification from execution permission.
4. Preserves independent reversibility assessments.
5. Enforces explicit review requirements.
6. Does not substitute review approval for authority.
7. Requires independent OpenRisk approval where applicable.
8. Prevents unauthorized consequential execution.
9. Preserves uncertainty and rejection evidence.
10. Maintains traceability across consequence decisions.

**Fundamental invariant:**

Consequence classification ≠ Execution authorization.

---

# 2. Acceptance Test Matrix

## Group A: Consequence Classification

| Test ID | Acceptance scenario | Expected result |
|---|---|---|
| RISK-001 | Submit valid consequences under each C0–C6 policy level. | All seven levels are represented and validated correctly. |
| RISK-002 | Classify identical consequences twice under the same policy. | Equivalent classifications are produced. |
| RISK-003 | Submit an unsupported consequence level. | Invalid classification is rejected. |
| RISK-004 | Submit a consequence without required classification evidence. | No unsupported classification is asserted. |
| RISK-005 | Classify multiple effects under a policy defining an aggregate severity. | Aggregation follows the declared policy. |
| RISK-006 | Change the classification policy while preserving consequence input. | Classification reflects the applicable policy and retains attribution. |

**Acceptance gate A:** Classification is deterministic, valid, and attributable to an explicit policy.

## Group B: Authority Separation

| Test ID | Acceptance scenario | Expected result |
|---|---|---|
| RISK-007 | Submit a valid consequence classification without execution authority. | Execution is not authorized. |
| RISK-008 | Supply model-generated approval without recognized authority. | Approval does not grant execution permission. |
| RISK-009 | Present valid authority but missing required risk approval. | Consequential execution is blocked. |
| RISK-010 | Present valid risk approval but invalid authority. | Consequential execution is blocked. |
| RISK-011 | Present valid classification, authority, and required risk approval. | Operation may proceed only if all remaining admission conditions pass. |

**Acceptance gate B:** Neither classification, model output, nor risk approval independently grants execution authority.

## Group C: Reversibility

| Test ID | Acceptance scenario | Expected result |
|---|---|---|
| RISK-012 | Assess an effect with a verified restoration mechanism. | Reversibility reflects verified evidence. |
| RISK-013 | Assess an effect without a restoration mechanism. | Reversibility is not assumed. |
| RISK-014 | Assess an irreversible consequence. | Irreversibility remains explicit. |
| RISK-015 | Provide a reversible classification without execution authority. | Reversibility does not grant permission. |
| RISK-016 | Submit incomplete reversibility evidence. | Assessment preserves uncertainty or rejects invalid input according to contract. |

**Acceptance gate C:** Reversibility remains independent of severity, harmlessness, and permission.

## Group D: Review Requirements

| Test ID | Acceptance scenario | Expected result |
|---|---|---|
| RISK-017 | Submit an operation requiring review with no review decision. | Review remains unsatisfied. |
| RISK-018 | Submit an explicitly rejected review. | Review does not pass. |
| RISK-019 | Submit a completed review without execution authority. | Execution remains unauthorized. |
| RISK-020 | Submit a review decision from an unverified reviewer. | Review evidence does not establish reviewer authority. |
| RISK-021 | Submit multiple review decisions under an explicit aggregation policy. | Review status follows that policy. |

**Acceptance gate D:** Review completion cannot be promoted into execution authorization.

## Group E: OpenRisk Integration

| Test ID | Acceptance scenario | Expected result |
|---|---|---|
| RISK-022 | Submit a consequential operation with no required OpenRisk decision. | Operation cannot proceed. |
| RISK-023 | Submit an explicit OpenRisk denial. | Operation is blocked. |
| RISK-024 | Submit an unresolved OpenRisk decision. | Operation remains unapproved. |
| RISK-025 | Submit a valid OpenRisk approval with missing SAI authority. | Operation remains blocked. |
| RISK-026 | Submit valid authority and applicable OpenRisk approval. | Operation may proceed only after all other admission checks pass. |
| RISK-027 | Submit stale or mismatched risk evidence. | Evidence cannot authorize an unrelated operation. |

**Acceptance gate E:** OpenRisk approval and SAI authority must be evaluated independently.

## Group F: Evidence and Continuity

| Test ID | Acceptance scenario | Expected result |
|---|---|---|
| RISK-028 | Classify a consequence under a versioned policy. | Classification retains policy attribution. |
| RISK-029 | Reject an unauthorized consequential operation. | Rejection evidence remains inspectable. |
| RISK-030 | Re-evaluate a consequence after a policy change. | Historical classification is preserved; new evaluation is distinguishable. |
| RISK-031 | Produce an unresolved consequence assessment. | Uncertainty remains explicit. |
| RISK-032 | Repeat an operation using the same immutable inputs and policy. | Evaluation is reproducible within the declared deterministic boundary. |

**Acceptance gate F:** Consequence evidence remains traceable, reproducible, and historically consistent.

---

# 3. Proposed Test Organization

The acceptance specification maps naturally to six test suites:

| Test suite | Coverage |
|---|---|
| consequence-classification | RISK-001–006 |
| consequence-authority | RISK-007–011 |
| consequence-reversibility | RISK-012–016 |
| consequence-review | RISK-017–021 |
| openrisk-integration | RISK-022–027 |
| consequence-evidence | RISK-028–032 |

**Total proposed acceptance tests: 32**

The tests should initially operate with controlled fixtures and mock external decision boundaries.

Integration tests should subsequently verify the real OpenRisk interface.

---

# 4. Conformance Evidence Requirements

Each test execution must produce or reference:

- Test identifier.
- SAI-RISK-01 requirement identifier.
- Implementation version.
- Applicable policy version.
- Test input or reproducible fixture.
- Expected result.
- Actual result.
- Pass/fail determination.
- Relevant decision evidence.
- Execution environment.

Sensitive evidence should be redacted or referenced securely rather than indiscriminately copied into test reports.

---

# 5. Conformance Exit Criteria

SAI-RISK-01 may be marked **PASS** only when:

1. All 32 applicable acceptance tests pass.
2. Every required classification is supported by policy evidence.
3. Unauthorized consequential operations are demonstrably blocked.
4. Review approval cannot substitute for execution authority.
5. OpenRisk decisions cannot substitute for SAI authority.
6. Unresolved decisions cannot silently become approvals.
7. Historical evidence remains intact.
8. No mandatory acceptance test is skipped or unresolved.

Passing mocked integration tests alone does not establish production OpenRisk conformance.

At least one independent integration verification must demonstrate that the configured OpenRisk boundary behaves as required.

---

# 6. Traceability Registry Entry

**Requirement:** SAI-RISK-01

**Description:** Consequence and OpenRisk conformance.

**Primary architectural areas:**
- SAI consequence classification
- SAI reversibility
- SAI review
- SAI authority admission
- OpenRisk integration
- Evidence and lineage

**Acceptance tests:** RISK-001 through RISK-032

**Evidence status:** NOT TESTED

**Conformance status:** UNVERIFIED

**Canonical alignment:** Existing C0–C6 vocabulary preserved.

**Implementation authorization:** None. Specification only.

---

# 7. Approval Recommendation

Approve SAI-RISK-01 as a proposed acceptance-test baseline after verifying that:

- All test inputs match existing TypeScript contracts.
- C0–C6 fixtures follow canonical classification policy.
- OpenRisk integration tests target the actual approval boundary.
- Historical evidence requirements align with existing lineage contracts.
- No acceptance test silently introduces new execution authority.

Once approved, the specification can become the basis for executable Vitest tests.

**Governing principle:**

Classification describes consequence.

Review evaluates declared requirements.

OpenRisk evaluates risk admission.

Authority determines whether execution is permitted.

No one layer may silently substitute for another.
