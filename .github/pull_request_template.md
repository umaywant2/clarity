# Pull Request

## Summary

Describe the change clearly and briefly.

What is being added, changed, corrected, or removed?

---

## Objective

What objective does this pull request satisfy?

- Objective:
- Scope:
- Out of scope:

---

## Change Classification

Select all that apply.

- [ ] Documentation / canon
- [ ] SAI core
- [ ] SAI operator
- [ ] OpenLoop
- [ ] OpenIAM
- [ ] OpenRisk
- [ ] OpenData
- [ ] OpenGeo
- [ ] OpenGPU
- [ ] OpenLLM
- [ ] API
- [ ] MCP
- [ ] Authentication / authorization
- [ ] Persistence
- [ ] Schema
- [ ] Migration
- [ ] Tool adapter
- [ ] Model adapter
- [ ] Cloudflare Worker
- [ ] CI / deployment
- [ ] Test
- [ ] Other

---

## SAI Operation

Which structural operation best describes this change?

- [ ] OBSERVE
- [ ] RELATE
- [ ] ALIGN
- [ ] DIFFERENTIATE
- [ ] RESOLVE
- [ ] STABILIZE
- [ ] RECALL
- [ ] Not applicable

Explain if useful:

---

## OpenLoop Lifecycle

For runtime or structural changes, confirm the applicable lifecycle.

- [ ] READ SIGNATURE
- [ ] SCAN SIBLING METADATA
- [ ] CLASSIFY DRIFT
- [ ] APPLY OPERATOR
- [ ] WRITE LINEAGE
- [ ] Not applicable

---

## Regime

Declare the operating regime affected by this change.

- Current regime:
- Proposed regime:
- Regime transition required: Yes / No

If the regime changes, explain the transition:

---

## Drift

Does this pull request introduce or resolve structural drift?

- [ ] No known drift
- [ ] Drift detected and bounded
- [ ] Drift intentionally introduced
- [ ] Drift resolved
- [ ] Drift requires further review

Details:

---

## Evidence and Provenance

What supports this change?

List relevant:

- source files;
- specifications;
- schemas;
- tests;
- issues;
- discussions;
- external standards or documentation.

Evidence:

---

## Lineage

Identify the structures this change derives from, modifies, supersedes, or branches.

- Parent:
- Derived from:
- Supersedes:
- Branches:
- Related:

Historical lineage must not be rewritten to make the new state appear canonical.

- [ ] Existing lineage is preserved.
- [ ] New lineage is recorded where required.
- [ ] No historical record is silently mutated.
- [ ] Not applicable.

---

## Authority and Consequence

What can this change affect?

- [ ] C0 - internal observation
- [ ] C1 - structural inference
- [ ] C2 - user-facing information
- [ ] C3 - recommendation
- [ ] C4 - reversible mutation
- [ ] C5 - external consequential action
- [ ] C6 - high-consequence or irreversible action
- [ ] Classification not applicable

Does this change add or expand any capability?

- [ ] No
- [ ] Yes

If yes, describe the capability:

Does that capability receive new authority?

- [ ] No
- [ ] Yes
- [ ] Not applicable

If authority changes, describe the boundary:

> Capability does not imply authority.

---

## Model Independence

Does this change require a language, predictive, embedding, vision, or other probabilistic model?

- [ ] No
- [ ] Yes

If yes:

- Model capability:
- Adapter:
- Why the capability is required:
- Model-free fallback:
- Output epistemic status:

Model output must enter SAI as attributable generated material and must not directly mutate canonical structural state.

- [ ] Model output cannot write directly to structural memory.
- [ ] Model output carries provenance.
- [ ] Model output receives no authority merely from model capability.
- [ ] Not applicable.

Core invariant:

- [ ] The SAI core remains operational with `NullModelAdapter`.

---

## Data and Persistence

Does this change alter stored structures?

- [ ] No
- [ ] Observation records
- [ ] Relations
- [ ] States
- [ ] Decisions
- [ ] Lineage
- [ ] Evidence objects
- [ ] Session state
- [ ] Other

If persistence changes:

- [ ] Schema updated.
- [ ] Migration provided where required.
- [ ] Existing records remain interpretable.
- [ ] Rollback or recovery behavior is documented.
- [ ] Append-only requirements are preserved.

---

## API / Contract Changes

Does this change alter an external or internal contract?

- [ ] No
- [ ] REST API
- [ ] MCP
- [ ] Schema
- [ ] Operator contract
- [ ] Tool contract
- [ ] Model adapter
- [ ] Persistence contract
- [ ] Cloudflare binding
- [ ] Other

Compatibility notes:

---

## Cloudflare Runtime

Does this change affect the Cloudflare deployment surface?

- [ ] No
- [ ] Worker
- [ ] Route
- [ ] KV
- [ ] D1
- [ ] R2
- [ ] Durable Object
- [ ] Queue
- [ ] AI binding
- [ ] Environment configuration
- [ ] Secret / credential requirement
- [ ] Other

Environment impact:

- [ ] Local only
- [ ] Staging
- [ ] Production
- [ ] Multiple environments
- [ ] Not applicable

No secrets, credentials, tokens, or production identifiers are committed in this pull request.

- [ ] Confirmed

---

## Security and Privacy

- [ ] No secret or credential material is committed.
- [ ] Input boundaries are validated.
- [ ] Authorization remains explicit.
- [ ] Sensitive data exposure has been considered.
- [ ] Logging does not introduce unnecessary sensitive data.
- [ ] External effects remain bounded.
- [ ] Not applicable.

Privacy notes:

---

## Tests

Select the validation performed.

- [ ] TypeScript type check
- [ ] Unit tests
- [ ] Integration tests
- [ ] Worker integration tests
- [ ] Schema validation
- [ ] Registry validation
- [ ] Lineage validation
- [ ] Model-free core test
- [ ] Wrangler dry-run build
- [ ] Manual test
- [ ] Not applicable

Commands or test details:

---

## SAI Invariants

Confirm the invariants relevant to this change.

- [ ] Observed, inferred, generated, and unknown states remain distinguishable.
- [ ] Uncertainty can remain unresolved without forcing a conclusion.
- [ ] Historical lineage remains immutable.
- [ ] Future lineage remains branchable.
- [ ] Capability does not grant authority.
- [ ] Consequential actions require an explicit boundary.
- [ ] Rejected candidates cannot execute.
- [ ] Model providers remain replaceable and optional.
- [ ] Every accepted structural transition is attributable.
- [ ] Not applicable.

---

## Failure and Rollback

What happens if this change fails?

- Failure mode:
- Detection:
- Rollback:
- Persisted effects:
- Manual intervention required: Yes / No

---

## Reviewer Focus

What should reviewers examine most carefully?

1.
2.
3.

---

## Final Declaration

- [ ] The change matches its declared objective.
- [ ] The scope is bounded.
- [ ] Known uncertainty is stated rather than concealed.
- [ ] Evidence and provenance are sufficient for the claimed change.
- [ ] Relevant tests pass.
- [ ] Required lineage is preserved.
- [ ] Consequence and authority boundaries are explicit.
- [ ] This pull request is ready for review.
