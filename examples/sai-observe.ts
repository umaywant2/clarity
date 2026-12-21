import { createKernel } from "../src/sai/kernel";
import {
  createObserveOperator,
  toKernelOperator,
} from "../src/sai/operators";

const observe = createObserveOperator();

const kernel = createKernel({
  operators: [toKernelOperator(observe)],
});

console.log("SAI Christmas Prototype");
console.log("OBSERVE installed:", kernel.hasOperator("OBSERVE"));
console.log("Available operators:", kernel.operators());

// Educational fixture only.
// These admissions are synthetic and must never be used
// to authorize production or external operations.

const request = {
  id: "christmas-observe-001",
  operator: "OBSERVE" as const,

  context: {
    id: "christmas-context-001",
    correlationId: "christmas-correlation-001",

    observer: {
      id: "student-001",
      type: "human" as const,
      source: "local-educational-sandbox",
    },

    objective: {
      id: "learn-observation",
      description: "Record a declaration without asserting its truth.",
      scope: ["educational-observation"],
      outOfScope: ["external-actions", "persistence"],
    },

    regime: {
      id: "christmas-prototype",
      rtt: true,
      coherence: "declared" as const,
      drift: "bounded" as const,
      paradox: "structural" as const,
      dimensions: {},
    },

    evidence: {
      included: [],
      excluded: [],
      permittedDomains: [],
      closed: true,
    },

    epistemicStatus: "declared" as const,
    labels: ["educational", "prototype"],
    receivedAt: "2026-12-20T19:00:00.000Z",
  },

  admission: {
    authority: {
      status: "verified" as const,
      subject: "student-001",
      verifier: "SYNTHETIC-EDUCATIONAL-FIXTURE",
      scopes: ["educational-observation"],
      verifiedAt: "2026-12-20T19:00:00.000Z",
    },

    risk: {
      status: "allowed" as const,
      declared: "C0" as const,
      effective: "C0" as const,
      reversible: true,
      surfaces: ["local-memory"],
      classifier: "SYNTHETIC-EDUCATIONAL-FIXTURE",
      classifiedAt: "2026-12-20T19:00:00.000Z",
    },
  },

  input: {
    content: "The sky is blue.",
    source: {
      kind: "human" as const,
      id: "student-001",
    },
    epistemicStatus: "declared" as const,
  },

  inputRecords: [],
  requestedAt: "2026-12-20T19:00:00.000Z",
};

async function main() {
  const result = await kernel.execute(request);

  console.log("\nFirst OBSERVE execution:");
  console.log("Status:", result.status);
  console.log("Outcome:", result.outcome);
  console.log("Context:", result.contextId);
  console.log("Output:", JSON.stringify(result.output, null, 2));
}

main().catch((error: unknown) => {
  console.error("OBSERVE execution failed:", error);
  process.exitCode = 1;
});