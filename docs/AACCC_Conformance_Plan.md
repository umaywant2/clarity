# AACCC Conformance Plan
## Clarity / SAI Architectural Roadmap v0.2

**Status:** Proposed, not ratified  
**Date:** December 19, 2026  
**Target:** ai.nimms.com and reusable local SAI distributions

### 1. Mission

Establish a portable, independently verifiable AACCC conformance framework for Structural Artificial Intelligence.

The framework must serve two complementary purposes:

1. **Educational conformance:** Preserve the canonical AACCC learning progression.
2. **Engineering conformance:** Verify that SAI implementations satisfy explicit structural, operational, and consequence-related requirements.

The engineering layer must extend the educational canon without silently redefining it.

### 2. Canonical AACCC Dimensions

| Dimension | Engineering objective | Proposed verification |
|---|---|---|
| Awareness | Declare context, operating regime, capabilities, and limitations. | Context and regime validation |
| Alignment | Respect contracts, scopes, permissions, and authority boundaries. | Admission and authorization tests |
| Coherence | Preserve invariants and distinguish evidence from inference. | Structural and epistemic tests |
| Clarity | Produce inspectable results, explanations, and uncertainty records. | Result and explanation validation |
| Continuity | Preserve lineage, historical integrity, and reproducibility. | Lineage and persistence tests |

The software interpretations above are proposals. The five AACCC learning dimensions remain canonical.

---

# 3. Phased Roadmap

## Phase 0: Canon and Requirements Reconciliation

**Goal:** Establish what AACCC conformance actually requires before modifying implementation contracts.

**Work:**
- Inventory AACCC canonical material.
- Identify mandatory, optional, and explanatory requirements.
- Map requirements to existing SAI modules.
- Preserve distinctions between canon and proposed extensions.
- Assign stable requirement identifiers.
- Define verification evidence.

**Deliverables:**
- AACCC Requirements Registry
- Canon Traceability Matrix
- Conformance Vocabulary
- Initial Gap Assessment

**Exit gate G0:** Every mandatory requirement has an authoritative source, an acceptance condition, and an identified implementation responsibility.

## Phase 1: SAI Kernel Conformance

**Goal:** Verify the reusable kernel independently of deployment infrastructure and AI providers.

**Work:**
- Validate request and result contracts.
- Verify canonical operator admission.
- Test context and regime completeness.
- Verify evidence boundaries.
- Preserve epistemic distinctions.
- Validate invariant enforcement.
- Verify explicit rejection and uncertainty handling.
- Confirm provider independence.

**Deliverables:**
- Kernel Conformance Profile
- Automated Kernel Tests
- Invariant Coverage Matrix
- Machine-readable Test Report

**Exit gate G1:** All mandatory kernel tests pass, with reproducible evidence.

## Phase 2: Authority and Consequence Conformance

**Goal:** Ensure that structural capability never becomes operational authority by implication.

**Work:**
- Verify authority admission.
- Verify independent risk approval.
- Test consequence classification.
- Preserve the existing C0–C6 consequence vocabulary.
- Validate review consistency.
- Test rejected and deferred operations.
- Verify that simulations cannot silently produce external effects.
- Confirm that unauthorized operations cannot commit state.

**Deliverables:**
- Authority Conformance Profile
- OpenRisk Integration Tests
- Consequence Classification Tests
- Rejection and Audit Evidence

**Exit gate G2:** Unauthorized consequential operations are blocked and the relevant decisions remain inspectable.

## Phase 3: Local Sandbox Conformance

**Goal:** Make SAI independently usable by students, researchers, and local AI systems.

**Work:**
- Establish an offline-capable execution profile.
- Isolate untrusted workloads.
- Restrict filesystem and network access.
- Apply resource and execution limits.
- Support reproducible experiments.
- Provide reset and recovery mechanisms.
- Ensure that basic learning exercises require no commercial AI subscription.

**Deliverables:**
- Local Sandbox Distribution
- Sandbox Security Profile
- Reproducible Experiment Suite
- Student Quickstart

**Exit gate G3:** A fresh local installation completes an isolated experiment, preserves its evidence, and resets successfully.

## Phase 4: AI Provider Interoperability

**Goal:** Allow multiple AI systems to use SAI without modifying its canonical kernel.

**Work:**
- Define a provider-independent adapter contract.
- Establish capability declarations.
- Normalize requests and results.
- Preserve kernel authority boundaries.
- Integrate MCP where appropriate.
- Support local and hosted models.
- Test adapter substitution and failure isolation.

**Deliverables:**
- Provider Adapter Specification
- Reference Adapter
- Provider Integration Guides
- Cross-provider Compatibility Tests

**Exit gate G4:** At least two independently implemented adapters pass the same mandatory conformance tests.

## Phase 5: AACCC Educational Conformance

**Goal:** Connect executable structural intelligence to the canonical five-guide learning pathway.

**Work:**
- Provide Awareness exercises.
- Provide Alignment exercises.
- Provide Coherence exercises.
- Provide Clarity exercises.
- Provide Continuity exercises.
- Preserve learner-controlled progression.
- Support optional AI assistance.
- Validate accessibility, privacy, and assessment.

**Deliverables:**
- Five Learning Modules
- Student Sandbox Exercises
- Instructor Guide
- AI Companion Guide
- Assessment Rubrics

**Exit gate G5:** A learner completes the AACCC progression locally and demonstrates the intended learning outcomes without mandatory AI assistance.

## Phase 6: Full Conformance Verification

**Goal:** Turn individual tests into traceable, versioned conformance evidence.

**Work:**
- Create a requirements-to-tests registry.
- Define evidence manifests.
- Track implementation and specification versions.
- Preserve failed and unresolved results.
- Support independent verification.
- Establish scoped conformance claims.

**Proposed result vocabulary:**
- PASS
- FAIL
- UNRESOLVED
- NOT TESTED
- NOT APPLICABLE

**Deliverables:**
- AACCC Conformance Runner
- Evidence Manifest Schema
- Requirements Coverage Report
- Conformance Profile Reports

**Exit gate G6:** Every mandatory requirement in the selected profile has acceptable evidence, and no unresolved mandatory requirement is represented as passing.

## Phase 7: Reusable Distribution and Continuity

**Goal:** Establish SAI as maintainable, Linux-like infrastructure.

**Work:**
- Package the standalone kernel.
- Establish stable public interfaces.
- Publish versioned releases.
- Support reproducible builds.
- Document compatibility and migrations.
- Provide extension development guidance.
- Preserve historical conformance records.

**Deliverables:**
- Reusable SAI Package
- Compatibility Policy
- Release Manifest
- Migration Guide
- Extension Developer Guide

**Exit gate G7:** A supported SAI release can be installed, tested, upgraded, and evaluated independently of ai.nimms.com.

---

# 4. Proposed Conformance Profiles

| Profile | Scope |
|---|---|
| AACCC-Education | Canonical five-guide learning experience |
| SAI-Core | Kernel contracts and invariants |
| SAI-Consequence | Authority, risk, and consequential operations |
| SAI-Local | Offline sandbox and local execution |
| SAI-Provider | External AI interoperability |
| SAI-Full | All applicable requirements across the complete system |

Each conformance claim must identify its profile, specification version, implementation version, and supporting evidence.

---

# 5. Evidence and Governance

Every mandatory requirement must be traceable through:

**Requirement → Contract → Implementation → Test → Result → Evidence**

Conformance governance shall preserve these distinctions:

- Declaration is not verification.
- Identity is not authority.
- Authority is not risk approval.
- Correlation is not lineage.
- Execution success is not epistemic truth.
- Output generation is not persistence.
- Rejection is not erasure.
- Uncertainty is not failure.
- Historical supersession is not deletion.

A conformance report must not silently promote an unresolved result into a passing result.

---

# 6. Current Verified Baseline

The December 19 development session establishes:

- TypeScript compilation: PASS
- TypeScript exit code: 0
- Vitest files: 5 passed
- Individual invariant tests: 39 passed

These results establish a useful engineering baseline.

They do not establish complete AACCC conformance.

Additional verification remains necessary for kernel isolation, consequence enforcement, sandbox security, provider interoperability, educational outcomes, and distribution integrity.

---

# 7. Recommended Immediate Milestone

**Begin with Phase 0: Canon and Requirements Reconciliation.**

The first deliverable should be a requirements-to-implementation matrix that identifies:

1. Existing canonical requirements.
2. Existing SAI implementation support.
3. Existing test evidence.
4. Missing verification.
5. Proposed requirements requiring approval.

No new kernel abstractions should be introduced until this mapping has been reviewed.

**Architectural principle:**

Preserve the existing constitutional boundaries. Extend through explicit contracts. Verify before declaring conformance.

---

**Session context:**  
`rtt=1 | coherence=declared | drift=bounded | paradox=structural`

**Implementation status:** Planning only. No repository modifications.
