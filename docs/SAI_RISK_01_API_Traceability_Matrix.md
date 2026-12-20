# SAI-RISK-01 API Traceability Matrix

## 1. Consequence Classification

**Source:** `src/sai/consequence/classification.ts`

| Test | Existing TypeScript API | Mapping |
|---|---|---|
| RISK-001 | `classifyConsequence`, `ConsequenceLevel` | C0–C6 classification |
| RISK-002 | `classifyConsequence` | Deterministic classification |
| RISK-003 | `assertConsequenceClassification` | Invalid classification rejection |
| RISK-004 | `classifyConsequence` | Missing classification evidence |
| RISK-005 | `maximumConsequenceLevel`, `maxConsequenceLevel` | Consequence aggregation |
| RISK-006 | `ConsequenceClassificationPolicy`, `classifyConsequence` | Policy-dependent classification |

**Mapping status:** Direct API candidates identified.

The exact fixtures, policy constraints, and expected error behavior require validation against the implementation.

---

## 2. Authority Separation

**Sources:**
- `src/sai/kernel.ts`
- `src/openloop/risk/gate.ts`

| Test | Existing TypeScript API | Mapping |
|---|---|---|
| RISK-007 | `SaiKernelAdmission`, `createKernel` | Classification without authority |
| RISK-008 | `SaiKernelAuthorityAdmission` | Model approval cannot establish verified authority |
| RISK-009 | `SaiKernelRiskAdmission`, `createKernel` | Authority without risk admission |
| RISK-010 | `SaiKernelAdmission`, `createKernel` | Risk approval without authority |
| RISK-011 | `SaiKernelRequest`, `SaiKernel.execute` | Combined admission validation |

**Mapping status:** Kernel admission boundary confirmed.

Relevant kernel error codes include:

- `AUTHORITY_NOT_VERIFIED`
- `AUTHORITY_SUBJECT_MISMATCH`
- `RISK_NOT_ALLOWED`
- `REVIEW_ADMISSION_MISMATCH`

The kernel verifies supplied admission records. Authenticating the original authority decision remains an upstream responsibility.

---

## 3. Reversibility

**Source:** `src/sai/consequence/reversibility.ts`

| Test | Existing TypeScript API | Mapping |
|---|---|---|
| RISK-012 | `assessReversibility` | Verified restoration |
| RISK-013 | `assessReversibility` | Missing restoration mechanism |
| RISK-014 | `deriveReversibilityState` | Irreversible consequences |
| RISK-015 | `ReversibilityAssessment`, `SaiKernelAdmission` | Reversibility versus permission |
| RISK-016 | `assertReversibilityAssessment` | Incomplete assessment evidence |

**Mapping status:** Direct API candidates identified.

Reversibility is evaluated separately from consequence classification and execution authorization.

---

## 4. Review Requirements

**Source:** `src/sai/consequence/review.ts`

| Test | Existing TypeScript API | Mapping |
|---|---|---|
| RISK-017 | `createReviewRequirement` | Missing review decision |
| RISK-018 | `deriveReviewStatus` | Explicit rejection |
| RISK-019 | `ReviewRequirement`, `SaiKernelAdmission` | Review approval without authority |
| RISK-020 | `ReviewerRequirement`, `ReviewDecisionRecord` | Reviewer identity and authority |
| RISK-021 | `ReviewPolicy`, `deriveReviewStatus` | Review aggregation |

**Mapping status:** Review lifecycle APIs identified.

**Important limitation:** The consequence module explicitly does not verify reviewer authority.

RISK-020 therefore requires an upstream authority-verification integration test.

---

## 5. OpenRisk Integration

**Sources:**
- `src/openloop/risk/gate.ts`
- `src/openloop/risk/classification.ts`
- `src/openloop/risk/propagation.ts`
- `src/openloop/risk/escalation.ts`
- `src/sai/kernel.ts`

| Test | Existing TypeScript API | Mapping |
|---|---|---|
| RISK-022 | `createRiskGate`, `SaiKernel.execute` | Missing risk admission |
| RISK-023 | `isRiskGateDenied`, `SaiKernel.execute` | Explicit denial |
| RISK-024 | `isRiskGateDeferred`, `SaiKernel.execute` | Deferred risk decision |
| RISK-025 | `toSaiKernelRiskAdmission`, `SaiKernelAdmission` | Allowed risk without authority |
| RISK-026 | `toSaiKernelRiskAdmission`, `SaiKernel.execute` | Combined admission |
| RISK-027 | `RiskGateDecision`, `SaiKernelRequest` | Mismatched or stale risk evidence |

**Mapping status:** OpenRisk gate and kernel adapter identified.

The repository exports `toSaiKernelRiskAdmission`, providing a specific interface for translating OpenRisk decisions into kernel risk admission.

RISK-027 requires further verification of request binding and freshness rules. A structurally valid admission record does not by itself prove that upstream evidence was authentic.

---

## 6. Evidence and Continuity

**Sources:**
- `src/sai/consequence/classification.ts`
- `src/sai/consequence/consequence.ts`
- `src/sai/kernel.ts`
- OpenRisk decision contracts

| Test | Existing TypeScript API | Mapping |
|---|---|---|
| RISK-028 | `ConsequenceClassificationAttribution` | Policy attribution |
| RISK-029 | `SaiKernelError`, `RiskGateDecision` | Rejection evidence |
| RISK-030 | `ConsequenceClassification`, `ConsequenceLineage` | Historical classification |
| RISK-031 | `hasUnresolvedConsequence`, `hasUnresolvedRiskClassification` | Explicit uncertainty |
| RISK-032 | `classifyConsequence`, `SaiKernelRuntime` | Reproducible evaluation |

**Mapping status:** Relevant contracts identified.

Historical persistence and durable audit evidence require additional integration verification.

The SAI kernel deliberately does not persist records or manufacture lineage.

---

# 7. Architectural Boundaries Confirmed

The current implementation separates:

1. **Consequence:** Describes structural effects.
2. **Classification:** Assigns C0–C6 under policy.
3. **Reversibility:** Assesses restoration possibilities.
4. **Review:** Tracks review requirements.
5. **OpenRisk:** Evaluates operational risk and admission.
6. **SAI Kernel:** Requires verified authority and allowed risk before operator dispatch.

These boundaries should remain independent.

In particular:

**Risk allowed ≠ Authority verified ≠ Execution completed**

No conformance test should collapse those states.

---

# 8. Verification Status

| Test group | Tests | API identification | Execution |
|---|---:|---|---|
| Classification | 6 | Identified | Pending |
| Authority | 5 | Identified | Pending |
| Reversibility | 5 | Identified | Pending |
| Review | 5 | Identified | Pending |
| OpenRisk | 6 | Identified | Pending |
| Evidence | 5 | Identified | Pending |
| **Total** | **32** | **32 preliminary mappings** | **0 executed** |

API identification does not establish that every proposed acceptance condition is already implemented.

---

# 9. Recommended Conformance Approach

Use three verification layers.

**Layer A: Contract verification**
- TypeScript types
- Input validation
- Output validation
- Canonical vocabulary

**Layer B: Behavioral verification**
- Classification outcomes
- Review transitions
- Risk-gate decisions
- Kernel admission rejection

**Layer C: Integration verification**
- Authority provenance
- OpenRisk-to-kernel translation
- Consequential execution boundaries
- Durable evidence and historical integrity

A test may pass at one layer while remaining unverified at another.

**SAI-RISK-01 remains UNVERIFIED until all applicable acceptance conditions have supporting evidence.**
