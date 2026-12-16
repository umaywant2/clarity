/*
 * IAM -> OpenLoop authority adapter contract tests.
 * Run: npx tsx tests/unit/openloop/authority-adapter.test.ts
 * These tests use deterministic fixtures and no live IAM providers.
 */
import {
  AuthorityAdapterError,
  createIAMOpenLoopAuthorityAdapter,
  type AuthorityAdapterInput,
  type IdentityBindingResult,
} from "../../../src/openloop/iam/authority-adapter";
import {
  IAM_SERVICE_RESULT_TYPE,
  type IAMServiceAllowedResult,
  type IAMServiceStoppedResult,
  type IAMServiceVerifyRequest,
} from "../../../src/openloop/iam/service";

type Input = AuthorityAdapterInput<unknown, unknown, unknown>;
const time = "2026-12-01T00:00:00.000Z";

function equal(actual: unknown, expected: unknown, label: string): void {
  if (actual !== expected) throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
}
function deepEqual(actual: unknown, expected: unknown, label: string): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}
function ok(condition: unknown, label: string): asserts condition {
  if (!condition) throw new Error(label);
}
async function rejectsCode(work: () => Promise<unknown>, code: string): Promise<void> {
  try { await work(); } catch (error) {
    ok(error instanceof AuthorityAdapterError, `expected AuthorityAdapterError for ${code}`);
    equal(error.code, code, "error code");
    return;
  }
  throw new Error(`expected rejection: ${code}`);
}

function fixture(): Input {
  const request: IAMServiceVerifyRequest = {
    id: "req-1", subjectId: "declared-1", action: "align",
    scope: ["alignment:read", "alignment:execute"], requestedAt: time,
  };
  const result: IAMServiceAllowedResult<unknown, unknown, unknown> = {
    id: "req-1:iam", type: IAM_SERVICE_RESULT_TYPE, requestId: "req-1",
    decision: "allowed", identityId: "canonical-1", authorityId: "authority-1",
    identity: {}, authority: {}, evidenceIds: ["iam-evidence"],
    unknowns: [], conflicts: [], evaluatedAt: time,
  };
  return { request, result, observer: { id: "declared-1", type: "human", source: "test" } };
}
function allowed(input: Input): IAMServiceAllowedResult<unknown, unknown, unknown> {
  ok(input.result.decision === "allowed", "fixture must be allowed");
  return input.result;
}
function binding(overrides: Partial<Extract<IdentityBindingResult, { status: "bound" }>> = {}): IdentityBindingResult {
  return { status: "bound", canonicalId: "canonical-1", evidenceIds: ["binding-evidence"], unknowns: [], conflicts: [], ...overrides };
}
function adapter(resolve: () => Promise<IdentityBindingResult> = async () => binding()) {
  const calls: string[][] = [];
  return {
    calls,
    instance: createIAMOpenLoopAuthorityAdapter({
      verifierId: "trusted-iam",
      identityBinding: { async bindIdentity(observer, subject, identity) {
        calls.push([observer, subject, identity]);
        return resolve();
      } },
    }),
  };
}

const tests: { name: string; run: () => Promise<void> }[] = [];
function test(name: string, run: () => Promise<void>): void { tests.push({ name, run }); }

test("verified admission preserves canonical identity, exact scopes, evidence and immutability", async () => {
  const { instance, calls } = adapter();
  const decision = await instance.adapt(fixture());
  equal(decision.status, "verified", "decision");
  ok(decision.status === "verified", "verified narrowing");
  equal(decision.admission.subject, "canonical-1", "canonical subject");
  equal(decision.admission.verifier, "trusted-iam", "verifier");
  equal(decision.admission.verifiedAt, time, "verification time");
  deepEqual(decision.admission.scopes, ["alignment:read", "alignment:execute"], "scope order and content");
  deepEqual(decision.evidenceIds, ["iam-evidence", "binding-evidence"], "merged evidence");
  deepEqual(calls, [["declared-1", "declared-1", "canonical-1"]], "trusted binding inputs");
  ok(Object.isFrozen(decision) && Object.isFrozen(decision.admission) && Object.isFrozen(decision.admission.scopes), "immutable admission");
  ok(Object.isFrozen(decision.evidenceIds), "immutable evidence");
});

test("explicit delegation and independently supplied review ID are preserved", async () => {
  const input = fixture();
  const request = { ...input.request, delegationId: "delegation-1" };
  const result = { ...allowed(input), delegationId: "delegation-1" };
  const decision = await adapter().instance.adapt({ ...input, request, result, reviewId: "review-1" });
  ok(decision.status === "verified", "verified delegation");
  equal(decision.admission.delegationId, "delegation-1", "delegation");
  equal(decision.admission.reviewId, "review-1", "review");
});

test("IAM denial and deferral preserve reasons and evidence without invoking binding", async () => {
  for (const status of ["denied", "deferred"] as const) {
    const input = fixture();
    const result: IAMServiceStoppedResult = {
      id: "req-1:iam", type: IAM_SERVICE_RESULT_TYPE, requestId: "req-1",
      decision: status, reason: "IAM stopped", evidenceIds: ["e-1"],
      unknowns: ["u-1"], conflicts: ["c-1"], evaluatedAt: time,
    };
    const { instance, calls } = adapter();
    const decision = await instance.adapt({ ...input, result });
    equal(decision.status, status, "stopped status");
    ok(decision.status !== "verified", "no admission");
    equal(decision.reason, "IAM stopped", "reason");
    deepEqual(decision.evidenceIds, ["e-1"], "evidence");
    deepEqual(decision.unknowns, ["u-1"], "unknowns");
    deepEqual(decision.conflicts, ["c-1"], "conflicts");
    deepEqual(calls, [], "binding not called");
  }
});

test("request/result mismatch throws before identity binding", async () => {
  const input = fixture();
  const { instance, calls } = adapter();
  await rejectsCode(() => instance.adapt({ ...input, result: { ...allowed(input), requestId: "other" } }), "REQUEST_RESULT_MISMATCH");
  deepEqual(calls, [], "binding not called");
});

test("empty scopes defer, duplicate scopes fail, and scopes never expand", async () => {
  const input = fixture();
  const empty = await adapter().instance.adapt({ ...input, request: { ...input.request, scope: [] } });
  equal(empty.status, "deferred", "empty scopes");
  await rejectsCode(() => adapter().instance.adapt({ ...input, request: { ...input.request, scope: ["x", "x"] } }), "DUPLICATE_VALUE");
});

test("delegation mismatch denies without identity binding", async () => {
  const input = fixture();
  const { instance, calls } = adapter();
  const decision = await instance.adapt({ ...input, request: { ...input.request, delegationId: "delegation-1" } });
  equal(decision.status, "denied", "delegation mismatch");
  deepEqual(calls, [], "binding not called");
});

test("identity binding denial and deferral preserve merged evidence and uncertainty", async () => {
  for (const status of ["denied", "deferred"] as const) {
    const { instance } = adapter(async () => ({ status, reason: "binding stopped", evidenceIds: ["bind-e"], unknowns: ["bind-u"], conflicts: ["bind-c"] }));
    const decision = await instance.adapt(fixture());
    equal(decision.status, status, "binding status");
    ok(decision.status !== "verified", "no admission");
    deepEqual(decision.evidenceIds, ["iam-evidence", "bind-e"], "evidence");
    deepEqual(decision.unknowns, ["bind-u"], "unknowns");
    deepEqual(decision.conflicts, ["bind-c"], "conflicts");
  }
});

test("contradictory canonical identity denies", async () => {
  const decision = await adapter(async () => binding({ canonicalId: "other" })).instance.adapt(fixture());
  equal(decision.status, "denied", "canonical mismatch");
});

test("unresolved unknowns and conflicts defer rather than verify", async () => {
  for (const field of ["unknowns", "conflicts"] as const) {
    const decision = await adapter(async () => binding({ [field]: ["unresolved"] })).instance.adapt(fixture());
    equal(decision.status, "deferred", field);
    ok(decision.status !== "verified", "no admission");
  }
});

test("invalid timestamp and malformed evidence collections throw", async () => {
  const input = fixture();
  await rejectsCode(() => adapter().instance.adapt({ ...input, result: { ...allowed(input), evaluatedAt: "invalid" } }), "INVALID_VERIFICATION_TIME");
  await rejectsCode(() => adapter().instance.adapt({ ...input, result: { ...allowed(input), evidenceIds: ["x", "x"] } }), "DUPLICATE_VALUE");
  await rejectsCode(() => adapter(async () => binding({ evidenceIds: ["x", "x"] })).instance.adapt(input), "DUPLICATE_VALUE");
});

test("missing verifier or binding provider is rejected", async () => {
  try {
    createIAMOpenLoopAuthorityAdapter({ verifierId: " ", identityBinding: { bindIdentity: async () => binding() } });
    throw new Error("expected invalid verifier");
  } catch (error) {
    ok(error instanceof AuthorityAdapterError && error.code === "INVALID_VALUE", "invalid verifier");
  }
  try {
    createIAMOpenLoopAuthorityAdapter({ verifierId: "trusted", identityBinding: {} as never });
    throw new Error("expected invalid provider");
  } catch (error) {
    ok(error instanceof AuthorityAdapterError && error.code === "INVALID_IDENTITY_BINDING", "invalid provider");
  }
});

test("binding provider failure propagates rather than becoming an approval", async () => {
  const failure = new Error("provider unavailable");
  const { instance } = adapter(async () => { throw failure; });
  try { await instance.adapt(fixture()); } catch (error) {
    equal(error, failure, "original failure");
    return;
  }
  throw new Error("provider failure should reject");
});

let failed = 0;
for (const entry of tests) {
  try { await entry.run(); console.log(`PASS ${entry.name}`); }
  catch (error) { failed++; console.error(`FAIL ${entry.name}`, error); }
}
console.log(`${tests.length - failed}/${tests.length} adapter contract tests passed`);
if (failed) throw new Error(`${failed} adapter contract test(s) failed`);
