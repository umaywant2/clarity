```text
clarity/
├── .github/
│   ├── workflows/
│   │   ├── validate.yml
│   │   ├── test-worker.yml
│   │   ├── deploy-staging.yml
│   │   └── deploy-production.yml
│   └── pull_request_template.md
│
├── .well-known/
│   └── existing discovery resources
│
├── assets/
├── book/
├── clarity/
├── coherence/
├── docs/
├── drift/
├── ecosystem/
├── integration_map/
├── metadata/
├── models/
├── module/
├── openapi/
├── operators/
├── platform/
├── public/
├── regime/
├── session/
├── sitemap/
├── store/
│
├── src/
│   ├── index.ts
│   │
│   ├── app/
│   │   ├── application.ts
│   │   ├── bootstrap.ts
│   │   ├── context.ts
│   │   ├── environment.ts
│   │   └── errors.ts
│   │
│   ├── api/
│   │   ├── router.ts
│   │   ├── response.ts
│   │   ├── middleware/
│   │   │   ├── authenticate.ts
│   │   │   ├── authorize.ts
│   │   │   ├── correlation.ts
│   │   │   ├── regime.ts
│   │   │   └── validate.ts
│   │   │
│   │   ├── routes/
│   │   │   ├── health.ts
│   │   │   ├── observe.ts
│   │   │   ├── relate.ts
│   │   │   ├── align.ts
│   │   │   ├── differentiate.ts
│   │   │   ├── resolve.ts
│   │   │   ├── stabilize.ts
│   │   │   ├── recall.ts
│   │   │   ├── state.ts
│   │   │   ├── lineage.ts
│   │   │   ├── evaluate.ts
│   │   │   └── propose.ts
│   │   │
│   │   └── schemas/
│   │       ├── common.schema.ts
│   │       ├── observation.schema.ts
│   │       ├── relation.schema.ts
│   │       ├── state.schema.ts
│   │       ├── decision.schema.ts
│   │       └── operation.schema.ts
│   │
│   ├── sai/
│   │   ├── index.ts
│   │   ├── kernel.ts
│   │   ├── invariants.ts
│   │   ├── vocabulary.ts
│   │   │
│   │   ├── records/
│   │   │   ├── observation.ts
│   │   │   ├── relation.ts
│   │   │   ├── state.ts
│   │   │   ├── decision.ts
│   │   │   ├── operation.ts
│   │   │   ├── branch.ts
│   │   │   └── index.ts
│   │   │
│   │   ├── observer/
│   │   │   ├── observer-context.ts
│   │   │   ├── evidence-scope.ts
│   │   │   ├── counterstate.ts
│   │   │   └── index.ts
│   │   │
│   │   ├── operators/
│   │   │   ├── operator.ts
│   │   │   ├── observe.ts
│   │   │   ├── relate.ts
│   │   │   ├── align.ts
│   │   │   ├── differentiate.ts
│   │   │   ├── resolve.ts
│   │   │   ├── stabilize.ts
│   │   │   ├── recall.ts
│   │   │   └── index.ts
│   │   │
│   │   ├── regime/
│   │   │   ├── regime.ts
│   │   │   ├── transition.ts
│   │   │   ├── boundary.ts
│   │   │   ├── drift.ts
│   │   │   └── index.ts
│   │   │
│   │   ├── consequence/
│   │   │   ├── consequence.ts
│   │   │   ├── classification.ts
│   │   │   ├── reversibility.ts
│   │   │   ├── review.ts
│   │   │   └── index.ts
│   │   │
│   │   ├── lineage/
│   │   │   ├── lineage.ts
│   │   │   ├── transition-record.ts
│   │   │   ├── branch-record.ts
│   │   │   ├── supersession.ts
│   │   │   └── index.ts
│   │   │
│   │   └── contracts/
│   │       ├── operator-request.ts
│   │       ├── operator-result.ts
│   │       ├── evaluation-contract.ts
│   │       ├── candidate.ts
│   │       └── index.ts
│   │
│   ├── openloop/
│   │   ├── index.ts
│   │   ├── cycle.ts
│   │   ├── signature.ts
│   │   ├── sibling-metadata.ts
│   │   │
│   │   ├── iam/
│   │   │   ├── service.ts
│   │   │   ├── identity.ts
│   │   │   ├── authority.ts
│   │   │   ├── delegation.ts
│   │   │   ├── revocation.ts
│   │   │   ├── verify.ts
│   │   │   └── index.ts
│   │   │
│   │   ├── risk/
│   │   │   ├── service.ts
│   │   │   ├── classification.ts
│   │   │   ├── gate.ts
│   │   │   ├── escalation.ts
│   │   │   ├── propagation.ts
│   │   │   └── index.ts
│   │   │
│   │   ├── data/
│   │   │   ├── service.ts
│   │   │   ├── ingest.ts
│   │   │   ├── validate.ts
│   │   │   ├── annotate.ts
│   │   │   ├── index-record.ts
│   │   │   └── index.ts
│   │   │
│   │   ├── geo/
│   │   │   ├── anchor.ts
│   │   │   ├── temporal-anchor.ts
│   │   │   ├── contextual-anchor.ts
│   │   │   └── index.ts
│   │   │
│   │   ├── gpu/
│   │   │   ├── adapter.ts
│   │   │   ├── null-gpu.ts
│   │   │   └── index.ts
│   │   │
│   │   └── llm/
│   │       ├── adapter.ts
│   │       ├── model-manifest.ts
│   │       ├── model-observation.ts
│   │       ├── null-model.ts
│   │       └── index.ts
│   │
│   ├── reasoning/
│   │   ├── reasoner.ts
│   │   ├── constraints.ts
│   │   ├── contradictions.ts
│   │   ├── comparison.ts
│   │   ├── dependencies.ts
│   │   ├── temporal.ts
│   │   ├── uncertainty.ts
│   │   ├── planner.ts
│   │   └── index.ts
│   │
│   ├── evaluation/
│   │   ├── evaluator.ts
│   │   ├── sandbox.ts
│   │   ├── baseline.ts
│   │   ├── acceptance.ts
│   │   ├── disqualifier.ts
│   │   └── index.ts
│   │
│   ├── memory/
│   │   ├── ledger.ts
│   │   ├── graph.ts
│   │   ├── snapshots.ts
│   │   ├── branches.ts
│   │   ├── repository.ts
│   │   └── index.ts
│   │
│   ├── persistence/
│   │   ├── observation-repository.ts
│   │   ├── relation-repository.ts
│   │   ├── state-repository.ts
│   │   ├── decision-repository.ts
│   │   ├── lineage-repository.ts
│   │   │
│   │   ├── memory/
│   │   │   ├── memory-store.ts
│   │   │   └── index.ts
│   │   │
│   │   ├── durable/
│   │   │   ├── session-object.ts
│   │   │   ├── ledger-object.ts
│   │   │   └── index.ts
│   │   │
│   │   ├── d1/
│   │   │   ├── d1-store.ts
│   │   │   ├── migrations.ts
│   │   │   └── index.ts
│   │   │
│   │   └── r2/
│   │       ├── evidence-store.ts
│   │       └── index.ts
│   │
│   ├── tools/
│   │   ├── tool.ts
│   │   ├── registry.ts
│   │   ├── request.ts
│   │   ├── result.ts
│   │   ├── boundary.ts
│   │   ├── null-tool.ts
│   │   └── index.ts
│   │
│   ├── models/
│   │   ├── adapter.ts
│   │   ├── null-model.ts
│   │   ├── router.ts
│   │   ├── quarantine.ts
│   │   ├── workers-ai.ts
│   │   └── index.ts
│   │
│   ├── mcp/
│   │   ├── server.ts
│   │   ├── bridge.ts
│   │   ├── tool-mapper.ts
│   │   ├── observation-mapper.ts
│   │   └── index.ts
│   │
│   ├── auth/
│   │   ├── authorize.ts
│   │   ├── register.ts
│   │   ├── token.ts
│   │   ├── scopes.ts
│   │   ├── claims.ts
│   │   └── index.ts
│   │
│   ├── queue/
│   │   ├── messages.ts
│   │   ├── producer.ts
│   │   ├── consumer.ts
│   │   └── index.ts
│   │
│   └── telemetry/
│       ├── events.ts
│       ├── audit.ts
│       ├── metrics.ts
│       ├── tracing.ts
│       └── index.ts
│
├── migrations/
│   ├── 0001_observations.sql
│   ├── 0002_relations.sql
│   ├── 0003_states.sql
│   ├── 0004_decisions.sql
│   └── 0005_lineage.sql
│
├── schemas/
│   ├── observation.schema.json
│   ├── relation.schema.json
│   ├── state.schema.json
│   ├── decision.schema.json
│   ├── operation.schema.json
│   ├── regime.schema.json
│   └── model-observation.schema.json
│
├── tests/
│   ├── unit/
│   │   ├── sai/
│   │   ├── openloop/
│   │   ├── reasoning/
│   │   └── memory/
│   │
│   ├── integration/
│   │   ├── api/
│   │   ├── mcp/
│   │   ├── persistence/
│   │   └── worker/
│   │
│   ├── invariants/
│   │   ├── immutable-lineage.test.ts
│   │   ├── capability-not-authority.test.ts
│   │   ├── model-no-direct-write.test.ts
│   │   ├── unresolved-is-stable.test.ts
│   │   └── historical-state-not-mutated.test.ts
│   │
│   └── fixtures/
│       ├── observations.ts
│       ├── relations.ts
│       ├── states.ts
│       └── regimes.ts
│
├── scripts/
│   ├── validate-schemas.ts
│   ├── validate-registries.ts
│   ├── check-lineage.ts
│   ├── generate-types.ts
│   └── smoke-test.ts
│
├── worker-configuration.d.ts
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── wrangler.toml
├── wrangler.staging.toml
└── README.md
```
