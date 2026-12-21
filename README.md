<div><iframe width=777 height=777 src="https://www.youtube.com/embed/6Z0AklQbP8U?list=PLOMexe1hkAtw&pp=iAQBsAgC&autoplay=1&mute=1&loop=1" title="TriadicFrameworks Books Playlist" frameborder=0 allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>

- [`module_registry.json`](module_registry.json) — Agentic module schema role assignments

# TriadicFrameworks / Clarity

### Structural reasoning infrastructure for inspectable AI systems

**Clarity** is the implementation repository for a model-independent structural reasoning architecture built around explicit state, provenance, uncertainty, capability boundaries, and inspectable transitions.

It is part of the broader **TriadicFrameworks** research and educational project.

The core idea is simple:

> A system should preserve the difference between what was observed, what was inferred, what was decided, what was authorized, what was executed, and what was actually confirmed.

Clarity builds those distinctions into the software architecture.

---

## 1. Structural Principle

The architecture begins with a small set of rules:

**Observation is not truth.**

**Correlation is not causation.**

**Capability is not authority.**

**A model proposal is not an action.**

**A successful request is not a confirmed external effect.**

**A newer state is not necessarily a more accurate state.**

**Unresolved information should remain unresolved until evidence changes it.**

**History should be extended, not silently rewritten.**

These distinctions are treated as structural invariants rather than documentation conventions.

---

## 2. What This Repository Contains

Clarity currently includes implementation boundaries for:

- application orchestration
- authentication and authorization
- evaluation
- MCP integration
- memory
- model adapters and model routing
- OpenLoop components
- persistence
- queues
- structural reasoning
- SAI
- telemetry
- tools

The repository also contains:

- canonical JSON Schemas
- D1 migrations
- invariant tests
- reusable test fixtures
- schema validation
- registry validation
- lineage checking
- generated TypeScript support
- repository smoke testing
- Cloudflare Worker configuration

---

## 3. Architecture

The system is intentionally layered.

```text
                     external request
                            |
                            v
                    application boundary
                            |
              +-------------+-------------+
              |                           |
              v                           v
       authentication                observation
              |                           |
              v                           v
        authorization                 reasoning
              |                           |
              |                    +------+------+
              |                    |             |
              v                    v             v
            tools               models       evaluation
              |                    |             |
              +---------+----------+-------------+
                        |
                        v
                     decision
                        |
                        v
                     action
                        |
              +---------+---------+
              |                   |
              v                   v
          persistence           queue
              |                   |
              v                   v
            state              processing
              |
              v
            lineage

        telemetry observes these boundaries
        without becoming authority over them
```

The diagram describes architectural separation, not a mandatory execution path for every request.

---

## 4. Canonical Structural Grammar

A recurring grammar is used throughout the repository:

```text
OBSERVED
    != VERIFIED

RECORDED
    != TRUE

SUPPORTED
    != PROVEN

CORRELATED
    != CAUSED

CAPABLE
    != AUTHORIZED

AUTHORIZED
    != EXECUTED

PROPOSED
    != ACCEPTED

MODEL OUTPUT
    != CANONICAL STATE

TOOL PROPOSAL
    != TOOL EXECUTION

SUBMITTED
    != DELIVERED

DELIVERED
    != PROCESSED

PROCESSED
    != EFFECT CONFIRMED

CONFIDENCE
    != PROBABILITY

UNKNOWN
    != FALSE

UNRESOLVED
    != FAILED

NEWER
    != MORE ACCURATE

REPLACEMENT
    != MUTATION

HISTORICAL
    != INVALID
```

This grammar is one of the central design constraints of Clarity.

---

## 5. Observation-First Reasoning

Clarity uses an observation-first architecture.

An observation records what was supplied or detected together with its provenance and uncertainty.

It does not automatically become truth.

```text
source
  |
  v
observation
  |
  +-- subject
  +-- key
  +-- value
  +-- provenance
  +-- evidence
  +-- assumptions
  +-- unknowns
  +-- conflicts
  |
  v
reasoning
```

Interpretation occurs after information has crossed an explicit observation boundary.

This keeps the distinction between:

- available information
- interpretation
- inference
- decision
- action

visible to both humans and software.

---

## 6. Structural Reasoning

The reasoning layer is designed to preserve bounded conclusions.

A proposition may remain:

- supported
- unsupported
- contradicted
- unknown
- unresolved

The system does not need to force every reasoning process into a binary answer.

```text
insufficient evidence
        |
        v
     unknown
        |
        v
    unresolved
        |
        X
   not silently false
```

Re-running the same analysis does not itself manufacture certainty.

New information is required to change the evidentiary state.

---

## 7. Models

Models are optional reasoning participants.

They are not the authority boundary of the system.

A model may produce:

- text
- structured output
- classifications
- estimates
- interpretations
- predictions
- tool proposals

But:

```text
MODEL OUTPUT
    != FACT

MODEL OBSERVATION
    != CANONICAL OBSERVATION

MODEL CONFIDENCE
    != TRUTH PROBABILITY

MODEL TOOL PROPOSAL
    != TOOL AUTHORIZATION
    != TOOL EXECUTION
```

Model adapters therefore return portable artifacts rather than receiving unrestricted persistence or mutation capability.

This keeps the structural kernel independent from any particular language model or model provider.

---

## 8. Tools and Authority

Tool capability and tool authority are deliberately separate.

```text
ToolDefinition
     |
     v
ToolRegistry
     |
     v
capability discovery
     |
     v
policy evaluation
     |
     v
confirmation when required
     |
     v
tool execution
```

A registered or discoverable tool is not automatically authorized.

Likewise:

```text
mutation allowed
    != mutation authorized

critical urgency
    != higher authority

confirmation supplied
    != policy bypassed
```

This makes capability inspection safe without turning discovery into permission.

---

## 9. Persistence

The persistence layer currently contains canonical repository boundaries for:

- observations
- relations
- states
- decisions
- lineage

Persistence records carry explicit provenance, versioning, uncertainty, and timestamps.

### Observations

Observations preserve supplied information without promoting it to truth.

### Relations

Relations preserve explicit directed structural relationships.

Symmetry, transitivity, inverse relationships, association, and causal claims remain distinguishable.

### States

States preserve bounded declarations about subjects.

Overlapping or conflicting states may coexist.

The repository does not automatically select one as globally authoritative.

### Decisions

Decisions preserve:

- considered options
- selected options
- authority attribution
- rationale
- constraints
- predecessor relationships
- supersession relationships
- supporting observations and states

A recorded decision is still distinct from execution.

### Lineage

Lineage records preserve declared derivation and transformation history.

Lineage does not infer provenance from similarity.

Missing lineage does not prove independent origin.

---

## 10. Immutable History

Historical artifacts are snapshots.

Replacement creates a new repository version rather than mutating an artifact already returned to a caller.

```text
snapshot v1
    |
    | replacement
    v
snapshot v2

v1 remains unchanged
```

This principle is particularly important for:

- state
- lineage
- decisions
- observations
- auditability

Optimistic concurrency is used to make stale updates explicit rather than silently overwriting newer repository state.

---

## 11. Queue Boundary

The queue subsystem separates message lifecycle stages.

```text
message created
      |
      v
message submitted
      |
      v
message delivered
      |
      v
message processed
      |
      v
provider disposition
```

These are not equivalent states.

In particular:

```text
SUBMITTED
    != DELIVERED

DELIVERED
    != PROCESSED

ACKNOWLEDGE REQUESTED
    != ACKNOWLEDGED

RETRY REQUESTED
    != RETRY SCHEDULED

DEAD-LETTER REQUESTED
    != DEAD-LETTERED
```

Provider-specific queue behavior remains outside the canonical message and consumer artifacts.

---

## 12. Telemetry

Telemetry is observational infrastructure.

The subsystem contains separate boundaries for:

- events
- audit
- metrics
- tracing

These are related but distinct.

```text
EVENT
    != AUDIT RECORD
    != METRIC
    != TRACE
```

Telemetry does not automatically become authority.

```text
EVENT OBSERVED
    != EVENT VERIFIED

AUDIT RECORDED
    != ACTION PROVEN

METRIC RECORDED
    != MEASUREMENT VERIFIED

TRACE CORRELATION
    != CAUSAL PROOF

SPAN COMPLETED
    != EXTERNAL EFFECT CONFIRMED
```

Telemetry availability also does not imply permission to collect arbitrary personal information.

Privacy and data minimization remain separate policy concerns.

---

## 13. JSON Schemas

Canonical schemas live under:

`/schemas`

Current schema surfaces include:

- `observation.schema.json`
- `relation.schema.json`
- `state.schema.json`
- `decision.schema.json`
- `operation.schema.json`
- `regime.schema.json`
- `model-observation.schema.json`

Schemas establish structural conformance.

They do not establish semantic truth.

```text
SCHEMA VALID
    != SEMANTICALLY TRUE
```

Some cross-field invariants remain intentionally enforced by canonical runtime validators when ordinary JSON Schema cannot express them precisely.

---

## 14. Database Migrations

D1 migrations live under:

`/migrations`

The migration sequence begins with:

1. `0001_observations.sql`
2. `0002_relations.sql`
3. `0003_states.sql`
4. `0004_decisions.sql`
5. `0005_lineage.sql`

The database is a persistence boundary, not an epistemic authority.

```text
DATABASE ROW
    != DOMAIN TRUTH

STORED
    != VERIFIED

INDEXED
    != SEMANTICALLY RANKED

DELETED
    != SECURELY DESTROYED
```

---

## 15. Invariant Tests

Important architectural distinctions are encoded as invariant tests rather than being left only in prose.

Current invariant tests include:

- `immutable-lineage.test.ts`
- `capability-not-authority.test.ts`
- `model-no-direct-write.test.ts`
- `unresolved-is-stable.test.ts`
- `historical-state-not-mutated.test.ts`

Examples:

```text
CAPABILITY
    != AUTHORITY

MODEL
    != DIRECT WRITER

UNRESOLVED
    != FALSE

REPLACEMENT
    != HISTORICAL MUTATION

LINEAGE SNAPSHOT
    != MUTABLE HISTORY
```

The purpose of these tests is to make architectural drift observable.

---

## 16. Test Fixtures

Reusable fixtures live under:

`/tests/fixtures`

They include structural examples for:

- observations
- relations
- states
- regimes

Fixtures deliberately include more than happy paths.

They exercise:

- conflicting observations
- overlapping states
- unknown provenance
- custom vocabulary
- nested portable values
- declared symmetry
- declared transitivity
- causal claims
- historical records
- unresolved classifications
- overlapping regimes

A fixture is test material, not evidence that its contents are true.

---

## 17. Validation and Development Scripts

Repository scripts live under:

`/scripts`

### Validate schemas

`npm run validate:schemas`

Checks structural coherence of the canonical JSON Schema files without pretending to replace a full JSON Schema meta-schema validator.

### Validate registries

`npm run validate:registries`

Checks structural and cross-registry consistency.

### Check lineage

`npm run check:lineage`

Exercises the canonical lineage repository and its immutability, direct-source, query, replacement, and concurrency boundaries.

### Generate types

`npm run generate:types`

Generates TypeScript representations from the canonical schemas.

Generation is deliberately separate from validation because generation modifies the working tree.

### Smoke test

`npm run smoke`

Performs a fast structural repository check.

### Type check

`npm run typecheck`

Runs TypeScript without emitting JavaScript.

### Invariant tests

`npm test`

Runs the invariant and other Vitest test surfaces.

### Full local check

`npm run check`

The intended verification chain is:

```text
schemas
   |
registries
   |
lineage
   |
smoke
   |
TypeScript
   |
invariant tests
   |
   v
structural confidence
```

Passing the chain does not prove semantic correctness or deployment health.

---

## 18. Cloudflare Worker

The runtime entry point is:

`src/index.ts`

The Worker boundary is intended to remain thin.

Infrastructure configuration lives primarily in:

- `wrangler.toml`
- `wrangler.staging.toml`
- `worker-configuration.d.ts`

Production and staging use separate infrastructure configuration while preserving compatible application-facing contracts.

```text
same source
    != same environment

same binding name
    != same resource

binding declared
    != resource configured

route matched
    != request authorized
```

Secrets should remain outside committed configuration.

---

## 19. Development

Install dependencies:

`npm install`

Generate Cloudflare types when required:

`npm run types`

Run the Worker locally:

`npm run dev`

Run the verification chain:

`npm run check`

Generate schema-derived TypeScript:

`npm run generate:types`

Deploy production:

`npm run deploy`

When staging scripts are enabled in `package.json`:

`npm run dev:staging`

`npm run deploy:staging`

---

## 20. Registries

The repository includes machine-readable registries for module and operator discovery.

- [`module_registry.json`](https://raw.githubusercontent.com/umaywant2/clarity/refs/heads/main/module_registry.json)
- `operator_registry.json`

Registry membership describes structural availability.

It does not grant execution authority.

```text
REGISTERED
    != IMPLEMENTED

LISTED
    != EXECUTABLE

DISCOVERABLE
    != AUTHORIZED
```

---

## 21. TriadicFrameworks

Clarity belongs to the broader TriadicFrameworks project.

TriadicFrameworks explores structural frameworks for reasoning, systems, cognition, resonance-time analysis, provenance, and human/AI collaboration.

A recurring triadic vocabulary is:

### Structure

What exists, what its boundaries are, and how its identity is preserved.

### Resonance

How structures relate, correspond, align, conflict, or cohere.

### Activation

What changes, acts, transitions, or produces effects.

These ideas provide an analytical lens for the project.

They do not replace empirical evidence or external validation.

---

## 22. SAI

Structural Assisted Intelligence, or **SAI**, treats structural reasoning as a first-class layer rather than something that must exist only inside a predictive model.

The architectural direction is:

```text
observations
      |
      v
structural state
      |
      v
reasoning
      |
      +------------------+
      |                  |
      v                  v
deterministic        optional model
processing            assistance
      |                  |
      +--------+---------+
               |
               v
         explicit result
```

This allows models to participate without requiring the system to surrender its structural state, provenance, uncertainty, authority, or history to the model.

---

## 23. Provenance

Provenance is a first-class concern.

The architecture attempts to preserve distinctions among:

- source
- observation
- evidence
- assumption
- inference
- transformation
- contributor
- decision
- resulting artifact

A useful rule is:

```text
NO RECORDED LINEAGE
    != INDEPENDENT ORIGIN
```

The absence of provenance information is preserved as missing information rather than converted into a positive historical claim.

---

## 24. Design Philosophy

Clarity favors systems that are:

- inspectable
- bounded
- explicit
- testable
- provenance-aware
- uncertainty-preserving
- model-independent where practical
- provider-neutral at canonical boundaries
- privacy-conscious
- resistant to silent state promotion

The architecture prefers:

```text
explicit unknown
```

over:

```text
invented certainty
```

and:

```text
recorded boundary transition
```

over:

```text
implicit mutation
```

---

## 25. For Students, Developers, and AI Systems

This repository is intended to be inspectable.

The code, schemas, fixtures, invariant tests, migrations, and structural grammar are meant to make it possible to ask:

- What does this artifact actually claim?
- What does it explicitly not claim?
- Where did this information come from?
- What changed?
- What did not change?
- Which uncertainty remains?
- Which authority permitted an action?
- Which component actually performed the action?
- Which evidence supports the result?
- What would falsify or revise the current interpretation?

That inspectability is part of the design, not an afterthought.

---

## 26. Status

Clarity is an evolving research and implementation project.

Some boundaries are canonical runtime implementations.

Others are schemas, fixtures, or proposed structural contracts awaiting corresponding runtime implementation.

Those distinctions should remain visible.

```text
PROPOSED
    != IMPLEMENTED

IMPLEMENTED
    != VALIDATED

VALIDATED
    != PROVEN

USEFUL
    != FINAL
```

---

## 27. Closing Principle

> **Preserve the structure of what is known, what is inferred, what is unknown, what is authorized, what happened, and where it came from.**

That is the working purpose of Clarity.

Not to force every system into certainty.

Not to make models the authority.

Not to erase history when understanding changes.

But to leave enough structure behind that a person, student, developer, or AI system can inspect the reasoning and continue from there.

---

**TriadicFrameworks / Clarity**  
**Structural • Inspectable • Provenance-Aware • Model-Independent**

<img width="777" height="777" alt="TriadicFrameworks logo" src="https://github.com/user-attachments/assets/fd5f8b37-d166-48fd-aa7f-4c2fad1d9c5f" />
