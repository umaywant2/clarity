/**
 * Clarity / SAI Educational Prototype 0.1
 *
 * Browser demonstration of the canonical OBSERVE operator.
 *
 * EDUCATIONAL FIXTURE ONLY
 *
 * Authority and risk admissions below are synthetic.
 * They are NOT genuine OpenIAM or OpenRisk decisions.
 *
 * This example:
 * - Executes only OBSERVE.
 * - Uses predefined educational input.
 * - Performs no network requests.
 * - Performs no persistence.
 * - Provides no external execution capabilities.
 *
 * Never reuse these admissions in production.
 */

import {
  createKernel,
} from "../src/sai/kernel";

import type {
  SaiKernelRequest,
} from "../src/sai/kernel";

import {
  createObserveOperator,
  toKernelOperator,
} from "../src/sai/operators";

import type {
  ObserveInput,
  ObserveOutput,
} from "../src/sai/operators";

// --------------------------------------------------
// 1. Educational runtime
// --------------------------------------------------

let sequence = 0;

const now = (): string =>
  new Date().toISOString();

const createId = (prefix: string): string => {
  sequence += 1;
  return `${prefix}-educational-${sequence}`;
};

// --------------------------------------------------
// 2. Canonical OBSERVE registration
// --------------------------------------------------

const observe = createObserveOperator<string>();

const kernel = createKernel({
  operators: [
    toKernelOperator(observe),
  ],
  now,
  createId,
});

// --------------------------------------------------
// 3. Controlled educational request
// --------------------------------------------------

function createEducationalRequest():
  SaiKernelRequest<ObserveInput<string>> {

  const timestamp = now();

  return {
    id: createId("request"),

    operator: "OBSERVE",

    context: {
      id: createId("context"),

      correlationId: createId("correlation"),

      observer: {
        id: "student-001",
        type: "human",
        source: "browser-educational-sandbox",
      },

      objective: {
        id: "learn-observation",

        description:
          "Record a declaration without asserting its truth.",

        scope: [
          "educational-observation",
        ],

        outOfScope: [
          "external-actions",
          "persistence",
        ],
      },

      regime: {
        id: "christmas-prototype",

        rtt: true,

        coherence: "declared",

        drift: "bounded",

        paradox: "structural",

        dimensions: {},
      },

      evidence: {
        included: [],
        excluded: [],
        permittedDomains: [],
        closed: true,
      },

      epistemicStatus: "declared",

      labels: [
        "educational",
        "prototype",
      ],

      receivedAt: timestamp,
    },

    // SYNTHETIC ADMISSION FIXTURE.
    // Never use for real authorization.
    admission: {
      authority: {
        status: "verified",

        subject: "student-001",

        verifier:
          "SYNTHETIC-EDUCATIONAL-FIXTURE",

        scopes: [
          "educational-observation",
        ],

        verifiedAt: timestamp,
      },

      risk: {
        status: "allowed",

        declared: "C0",

        effective: "C0",

        reversible: true,

        surfaces: [
          "local-memory",
        ],

        classifier:
          "SYNTHETIC-EDUCATIONAL-FIXTURE",

        classifiedAt: timestamp,
      },
    },

    input: {
      content: "The sky is blue.",

      source: {
        kind: "human",
        id: "student-001",
      },

      epistemicStatus: "declared",
    },

    inputRecords: [],

    requestedAt: timestamp,
  };
}

// --------------------------------------------------
// 4. Execute the genuine SAI operator
// --------------------------------------------------

async function runEducationalObserve(): Promise<void> {
  const resultElement =
    document.getElementById("sai-result");

  const statusElement =
    document.getElementById("sai-status");

  if (!resultElement || !statusElement) {
    console.error(
      "SAI educational interface elements are missing."
    );
    return;
  }

  statusElement.textContent = "Running OBSERVE...";
  resultElement.textContent = "";

  try {
    const request = createEducationalRequest();

    const result = await kernel.execute<
      ObserveInput<string>,
      ObserveOutput<string>
    >(request);

    statusElement.textContent =
      `Status: ${result.status} | Outcome: ${result.outcome}`;

    resultElement.textContent =
      JSON.stringify(
        {
          operator: result.operator,

          status: result.status,

          outcome: result.outcome,

          observation:
            result.output.observation,

          persisted:
            result.output.persisted,

          unknowns:
            result.unknowns,

          conflicts:
            result.conflicts,
        },
        null,
        2
      );

  } catch (error: unknown) {
    statusElement.textContent =
      "OBSERVE execution failed.";

    resultElement.textContent =
      error instanceof Error
        ? error.message
        : "An unknown execution error occurred.";

    console.error(
      "Educational OBSERVE error:",
      error
    );
  }
}

// --------------------------------------------------
// 5. Browser event binding
// --------------------------------------------------

const runButton =
  document.getElementById("run-observe");

if (runButton instanceof HTMLButtonElement) {
  runButton.addEventListener(
    "click",
    () => {
      void runEducationalObserve();
    }
  );
} else {
  console.error(
    "SAI educational Run button is missing."
  );
}

console.info(
  "SAI Educational Prototype 0.1 initialized."
);

console.info(
  "Installed operators:",
  kernel.operators()
);

console.info(
  "Synthetic admission fixture: educational use only."
);