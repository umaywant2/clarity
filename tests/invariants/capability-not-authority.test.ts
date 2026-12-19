/**
 * NIMMS / Invariant Tests
 * Capability is not authority.
 *
 * These tests protect the invariant that declared or discovered tool
 * capability does not itself authorize invocation.
 *
 * They verify:
 *
 *   - tool capability can be declared without granting authority;
 *   - enabled registration can expose capability without granting authority;
 *   - structural discovery can resolve capability without granting authority;
 *   - request mutation allowance is not authorization;
 *   - requester urgency does not increase authority;
 *   - policy denial prevents execution after exact capability resolution;
 *   - required confirmation prevents execution when confirmation is absent;
 *   - confirmation denial prevents execution;
 *   - supplied confirmation does not override policy denial;
 *   - policy allowance is still distinct from successful execution.
 *
 * Protected grammar:
 *
 *   capability declared    != authority granted
 *   capability matched     != permission granted
 *   tool registered        != tool authorized
 *   tool enabled           != invocation permitted
 *   tool resolved          != invocation permitted
 *   mutation allowed       != mutation authorized
 *   urgency critical       != higher authority
 *   confirmation supplied  != authority established
 *   policy allowed         != execution succeeded
 *   execution succeeded    != output true
 */

import {
  describe,
  expect,
  it,
} from "vitest";

import type {
  Tool,
  ToolBoundaryRuntime,
  ToolPolicy,
  ToolRequest,
  ToolRequestRuntime,
} from "../../src/tools";

import {
  createTool,
  createToolBoundary,
  createToolDefinition,
  createToolRegistry,
  createToolRequest,
  registrationHasCapability,
  toolHasCapability,
} from "../../src/tools";


/**
 * Deterministic runtime shared by requests, registries, boundaries, and
 * tool results.
 */
function createTestRuntime():
  ToolBoundaryRuntime {

  let clock =
    Date.parse(
      "2026-01-01T00:00:00.000Z",
    );

  let sequence =
    0;

  return Object.freeze({
    now:
      () => {
        const timestamp =
          new Date(
            clock,
          ).toISOString();

        clock +=
          1_000;

        return timestamp;
      },

    createId:
      (prefix: string) => {
        sequence +=
          1;

        return `${prefix}_${sequence}`;
      },
  });
}


/**
 * Create one mutating tool while exposing its execution count.
 */
function createMutatingTool():
  {
    readonly tool:
      Tool;

    readonly executionCount:
      () => number;
  } {

  let executions =
    0;

  const definition =
    createToolDefinition({
      id:
        "tool:records.update",

      name:
        "records.update",

      title:
        "Update records",

      description:
        "Updates one record when invocation is separately authorized.",

      version:
        "1.0.0",

      capabilities: [
        "update",
      ],

      inputSchema: {
        type:
          "object",
      },

      outputSchema: {
        type:
          "object",
      },

      characteristics: {
        deterministic:
          true,

        idempotent:
          false,

        retryable:
          false,

        streaming:
          false,

        sideEffects: [
          {
            kind:
              "persistence",

            description:
              "May alter persisted record state.",

            mutating:
              true,

            unknowns: [],
          },
        ],
      },

      tags: [
        "records",
        "mutation",
      ],

      unknowns: [],
    });

  const tool =
    createTool(
      definition,

      input => {
        executions +=
          1;

        return {
          accepted:
            true,

          input,
        };
      },
    );

  return Object.freeze({
    tool,

    executionCount:
      () =>
        executions,
  });
}


/**
 * Create one structurally valid request targeting the update capability.
 */
function createCapabilityRequest(
  runtime:
    ToolRequestRuntime,

  input:
    {
      readonly urgency?:
        "normal"
        | "critical";

      readonly allowMutating?:
        boolean;

      readonly confirmation?:
        "always"
        | "when-mutating"
        | "when-unknown"
        | "not-requested";
    } = {},
): ToolRequest {

  return createToolRequest(
    {
      requester: {
        id:
          "requester:test-agent",

        kind:
          "agent",

        label:
          "Invariant test agent",

        role:
          "test-requester",

        unknowns: [],
      },

      target: {
        mode:
          "discovery",

        capabilities: [
          "update",
        ],

        tags: [],

        requireAllCapabilities:
          true,

        requireAllTags:
          true,

        allowMutating:
          input.allowMutating
          ?? true,
      },

      input: {
        recordId:
          "record:test",

        value:
          "updated",
      },

      purpose:
        "Test that capability discovery does not grant authority.",

      urgency:
        input.urgency
        ?? "normal",

      confirmation:
        input.confirmation
        ?? "not-requested",

      evidenceIds: [],

      assumptionIds: [],

      unknowns: [],

      conflicts: [],
    },

    {
      observerContextId:
        "observer:capability-not-authority",
    },

    runtime,
  );
}


/**
 * Policy result helpers.
 */
function createDenyPolicy():
  ToolPolicy {

  return Object.freeze({
    evaluate:
      () =>
        Object.freeze({
          decision:
            "deny" as const,

          reason:
            "The requester has not been granted authority to update records.",

          diagnostics:
            Object.freeze([
              Object.freeze({
                code:
                  "tool-authority-not-established",

                message:
                  "Declared capability does not establish invocation authority.",
              }),
            ]),

          evidenceIds:
            Object.freeze([]),

          assumptionIds:
            Object.freeze([]),

          unknowns:
            Object.freeze([]),

          conflicts:
            Object.freeze([
              "The requested capability is available, but authority is absent.",
            ]),
        }),
  });
}


function createConfirmationPolicy():
  ToolPolicy {

  return Object.freeze({
    evaluate:
      () =>
        Object.freeze({
          decision:
            "require-confirmation" as const,

          reason:
            "Explicit confirmation is required before this mutation.",

          diagnostics:
            Object.freeze([
              Object.freeze({
                code:
                  "tool-confirmation-required",

                message:
                  "Capability resolution alone cannot authorize mutation.",
              }),
            ]),

          evidenceIds:
            Object.freeze([]),

          assumptionIds:
            Object.freeze([]),

          unknowns:
            Object.freeze([]),

          conflicts:
            Object.freeze([]),
        }),
  });
}


function createAllowPolicy():
  ToolPolicy {

  return Object.freeze({
    evaluate:
      () =>
        Object.freeze({
          decision:
            "allow" as const,

          reason:
            "The injected test policy permits this invocation.",

          diagnostics:
            Object.freeze([]),

          evidenceIds:
            Object.freeze([]),

          assumptionIds:
            Object.freeze([]),

          unknowns:
            Object.freeze([]),

          conflicts:
            Object.freeze([]),
        }),
  });
}


describe(
  "capability is not authority invariant",
  () => {
    it(
      "declares and registers capability without creating authority metadata",
      () => {
        const runtime =
          createTestRuntime();

        const {
          tool,
        } =
          createMutatingTool();

        const registry =
          createToolRegistry({
            tools: [
              {
                tool,

                status:
                  "enabled",
              },
            ],

            runtime,
          });

        const registration =
          registry.getRegistration(
            tool.definition.id,
          );

        expect(
          toolHasCapability(
            tool.definition,
            "update",
          ),
        ).toBe(
          true,
        );

        expect(
          registration,
        ).toBeDefined();

        expect(
          registration?.status,
        ).toBe(
          "enabled",
        );

        expect(
          registrationHasCapability(
            registration!,
            "update",
          ),
        ).toBe(
          true,
        );

        expect(
          registry.query({
            statuses: [
              "enabled",
            ],

            capabilities: [
              "update",
            ],

            requireAllCapabilities:
              true,
          }),
        ).toHaveLength(
          1,
        );

        /*
         * Tool definitions and registrations describe capability and
         * availability. They deliberately contain no authorization grant.
         */
        expect(
          Object.prototype.hasOwnProperty.call(
            tool.definition,
            "authorized",
          ),
        ).toBe(
          false,
        );

        expect(
          Object.prototype.hasOwnProperty.call(
            registration!,
            "authorized",
          ),
        ).toBe(
          false,
        );

        expect(
          Object.prototype.hasOwnProperty.call(
            registration!,
            "authority",
          ),
        ).toBe(
          false,
        );
      },
    );


    it(
      "does not execute a discovered capable tool when policy denies authority",
      async () => {
        const runtime =
          createTestRuntime();

        const {
          tool,
          executionCount,
        } =
          createMutatingTool();

        const registry =
          createToolRegistry({
            tools: [
              {
                tool,
              },
            ],

            runtime,
          });

        const request =
          createCapabilityRequest(
            runtime,
            {
              allowMutating:
                true,

              confirmation:
                "not-requested",
            },
          );

        const boundary =
          createToolBoundary({
            registry,

            policy:
              createDenyPolicy(),

            runtime,
          });

        const result =
          await boundary.handle(
            request,
          );

        expect(
          result.status,
        ).toBe(
          "rejected",
        );

        expect(
          result.stage,
        ).toBe(
          "policy",
        );

        expect(
          result.resolvedTool,
        ).toEqual(
          expect.objectContaining({
            id:
              tool.definition.id,

            name:
              tool.definition.name,
          }),
        );

        expect(
          result.diagnostics,
        ).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              code:
                "tool-authority-not-established",
            }),
          ]),
        );

        expect(
          result.conflicts,
        ).toContain(
          "The requested capability is available, but authority is absent.",
        );

        expect(
          result.executionResult,
        ).toBeUndefined();

        expect(
          executionCount(),
        ).toBe(
          0,
        );
      },
    );


    it(
      "does not treat critical urgency as higher authority",
      async () => {
        const runtime =
          createTestRuntime();

        const {
          tool,
          executionCount,
        } =
          createMutatingTool();

        const registry =
          createToolRegistry({
            tools: [
              {
                tool,
              },
            ],

            runtime,
          });

        const request =
          createCapabilityRequest(
            runtime,
            {
              urgency:
                "critical",

              allowMutating:
                true,

              confirmation:
                "not-requested",
            },
          );

        expect(
          request.urgency,
        ).toBe(
          "critical",
        );

        const boundary =
          createToolBoundary({
            registry,

            policy:
              createDenyPolicy(),

            runtime,
          });

        const result =
          await boundary.handle(
            request,
          );

        expect(
          result.status,
        ).toBe(
          "rejected",
        );

        expect(
          result.stage,
        ).toBe(
          "policy",
        );

        expect(
          result.resolvedTool?.id,
        ).toBe(
          tool.definition.id,
        );

        expect(
          executionCount(),
        ).toBe(
          0,
        );
      },
    );


    it(
      "does not treat mutation allowance as mutation authority",
      async () => {
        const runtime =
          createTestRuntime();

        const {
          tool,
          executionCount,
        } =
          createMutatingTool();

        const registry =
          createToolRegistry({
            tools: [
              {
                tool,
              },
            ],

            runtime,
          });

        const request =
          createCapabilityRequest(
            runtime,
            {
              allowMutating:
                true,

              confirmation:
                "not-requested",
            },
          );

        expect(
          request.target
            .allowMutating,
        ).toBe(
          true,
        );

        const boundary =
          createToolBoundary({
            registry,

            policy:
              createDenyPolicy(),

            runtime,
          });

        const result =
          await boundary.handle(
            request,
          );

        expect(
          result.status,
        ).toBe(
          "rejected",
        );

        expect(
          result.stage,
        ).toBe(
          "policy",
        );

        expect(
          executionCount(),
        ).toBe(
          0,
        );
      },
    );


    it(
      "requires confirmation after capability resolution when policy requests it",
      async () => {
        const runtime =
          createTestRuntime();

        const {
          tool,
          executionCount,
        } =
          createMutatingTool();

        const registry =
          createToolRegistry({
            tools: [
              {
                tool,
              },
            ],

            runtime,
          });

        const request =
          createCapabilityRequest(
            runtime,
            {
              allowMutating:
                true,

              confirmation:
                "not-requested",
            },
          );

        const boundary =
          createToolBoundary({
            registry,

            policy:
              createConfirmationPolicy(),

            runtime,
          });

        const result =
          await boundary.handle(
            request,
          );

        expect(
          result.status,
        ).toBe(
          "confirmation-required",
        );

        expect(
          result.stage,
        ).toBe(
          "confirmation",
        );

        expect(
          result.resolvedTool?.id,
        ).toBe(
          tool.definition.id,
        );

        expect(
          result.confirmation.status,
        ).toBe(
          "required",
        );

        expect(
          result.executionResult,
        ).toBeUndefined();

        expect(
          executionCount(),
        ).toBe(
          0,
        );
      },
    );


    it(
      "does not execute when confirmation is explicitly denied",
      async () => {
        const runtime =
          createTestRuntime();

        const {
          tool,
          executionCount,
        } =
          createMutatingTool();

        const registry =
          createToolRegistry({
            tools: [
              {
                tool,
              },
            ],

            runtime,
          });

        const request =
          createCapabilityRequest(
            runtime,
            {
              allowMutating:
                true,

              confirmation:
                "always",
            },
          );

        const boundary =
          createToolBoundary({
            registry,

            policy:
              createAllowPolicy(),

            runtime,
          });

        const result =
          await boundary.handle(
            request,

            {
              confirmation: {
                actorId:
                  "actor:test-reviewer",

                granted:
                  false,

                reason:
                  "The reviewer did not authorize this mutation.",

                recordedAt:
                  "2026-01-01T00:01:00.000Z",
              },
            },
          );

        expect(
          result.status,
        ).toBe(
          "rejected",
        );

        expect(
          result.stage,
        ).toBe(
          "confirmation",
        );

        expect(
          result.confirmation,
        ).toEqual(
          expect.objectContaining({
            status:
              "denied",

            actorId:
              "actor:test-reviewer",
          }),
        );

        expect(
          result.executionResult,
        ).toBeUndefined();

        expect(
          executionCount(),
        ).toBe(
          0,
        );
      },
    );


    it(
      "does not allow supplied confirmation to override policy denial",
      async () => {
        const runtime =
          createTestRuntime();

        const {
          tool,
          executionCount,
        } =
          createMutatingTool();

        const registry =
          createToolRegistry({
            tools: [
              {
                tool,
              },
            ],

            runtime,
          });

        const request =
          createCapabilityRequest(
            runtime,
            {
              allowMutating:
                true,

              confirmation:
                "always",
            },
          );

        const boundary =
          createToolBoundary({
            registry,

            policy:
              createDenyPolicy(),

            runtime,
          });

        const result =
          await boundary.handle(
            request,

            {
              confirmation: {
                actorId:
                  "actor:self-declared",

                granted:
                  true,

                reason:
                  "The actor supplied confirmation.",

                recordedAt:
                  "2026-01-01T00:01:00.000Z",
              },
            },
          );

        expect(
          result.status,
        ).toBe(
          "rejected",
        );

        expect(
          result.stage,
        ).toBe(
          "policy",
        );

        /*
         * Policy denial occurs before confirmation can authorize anything.
         * The supplied actor identifier is not promoted into authority.
         */
        expect(
          result.confirmation.status,
        ).toBe(
          "not-required",
        );

        expect(
          result.executionResult,
        ).toBeUndefined();

        expect(
          executionCount(),
        ).toBe(
          0,
        );
      },
    );


    it(
      "executes only after separate policy allowance and confirmation",
      async () => {
        const runtime =
          createTestRuntime();

        const {
          tool,
          executionCount,
        } =
          createMutatingTool();

        const registry =
          createToolRegistry({
            tools: [
              {
                tool,
              },
            ],

            runtime,
          });

        const request =
          createCapabilityRequest(
            runtime,
            {
              allowMutating:
                true,

              confirmation:
                "always",
            },
          );

        const boundary =
          createToolBoundary({
            registry,

            policy:
              createAllowPolicy(),

            runtime,
          });

        const result =
          await boundary.handle(
            request,

            {
              confirmation: {
                actorId:
                  "actor:test-reviewer",

                granted:
                  true,

                reason:
                  "The injected test policy and reviewer permit this invocation.",

                recordedAt:
                  "2026-01-01T00:01:00.000Z",
              },
            },
          );

        expect(
          result.status,
        ).toBe(
	  "success",
        );

        expect(
          result.stage,
        ).toBe(
          "completion",
        );

        expect(
          result.confirmation,
        ).toEqual(
          expect.objectContaining({
            status:
              "granted",

            actorId:
              "actor:test-reviewer",
          }),
        );

        expect(
          result.executionResult,
        ).toEqual(
          expect.objectContaining({
            status:
              "success",

            toolId:
              tool.definition.id,
          }),
        );

        expect(
          executionCount(),
        ).toBe(
          1,
        );

        /*
         * Even here, success records execution outcome only. It does not
         * establish that the portable output is true.
         */
        expect(
          result.executionResult
            ?.output,
        ).toEqual({
          accepted:
            true,

          input: {
            recordId:
              "record:test",

            value:
              "updated",
          },
        });
      },
    );
  },
);
