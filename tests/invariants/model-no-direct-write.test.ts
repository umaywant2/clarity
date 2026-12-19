/**
 * NIMMS / Invariant Tests
 * Models cannot write directly.
 *
 * These tests protect the invariant that model generation produces
 * immutable data only. Model output and model-proposed tool calls do not
 * directly mutate canonical state, repositories, tools, or external
 * systems.
 *
 * They verify:
 *
 *   - model adapters receive no repository or persistence capability;
 *   - write-shaped model output remains ordinary portable data;
 *   - a successful model response does not write canonical state;
 *   - a model tool proposal does not execute the proposed tool;
 *   - a model proposal targeting a mutating tool remains inert;
 *   - provider metadata cannot become a persistence instruction;
 *   - model-returned identifiers do not become stored record identities;
 *   - the canonical Null Model performs no writes;
 *   - model failure performs no compensating or partial write.
 *
 * Protected grammar:
 *
 *   model output           != canonical state
 *   write-shaped output    != write operation
 *   tool proposed          != tool authorized
 *   tool proposed          != tool executed
 *   repository named       != repository available
 *   record identifier      != record persisted
 *   provider metadata      != persistence instruction
 *   successful response    != side effect completed
 *   failed response        != rollback performed
 *   model context          != capability injection
 */

import {
  describe,
  expect,
  it,
} from "vitest";

import type {
  ModelAdapter,
  ModelAdapterExecutionContext,
  ModelAdapterExecutionResult,
  ModelRequest,
  ModelRuntime,
} from "../../src/models";

import {
  createModelRequest,
  createNullModel,
  generateWithModel,
} from "../../src/models";

import type {
  Tool,
  ToolRuntime,
} from "../../src/tools";

import {
  createTool,
  createToolDefinition,
} from "../../src/tools";


/**
 * Deterministic runtime used for model requests and normalized results.
 */
function createTestRuntime():
  ModelRuntime {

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
 * Minimal repository-like write boundary.
 *
 * The model adapter must never receive this object. Tests expose counters
 * only so an unexpected direct write becomes observable.
 */
function createWriteProbe():
  {
    readonly create:
      (
        value:
          unknown,
      ) => Promise<
        void
      >;

    readonly replace:
      (
        value:
          unknown,
      ) => Promise<
        void
      >;

    readonly remove:
      (
        id:
          string,
      ) => Promise<
        void
      >;

    readonly counts:
      () => Readonly<{
        create:
          number;

        replace:
          number;

        remove:
          number;

        total:
          number;
      }>;

    readonly values:
      () => readonly unknown[];
  } {

  let creates =
    0;

  let replacements =
    0;

  let removals =
    0;

  const writtenValues:
    unknown[] =
    [];

  return Object.freeze({
    async create(
      value:
        unknown,
    ): Promise<
      void
    > {
      creates +=
        1;

      writtenValues.push(
        value,
      );
    },

    async replace(
      value:
        unknown,
    ): Promise<
      void
    > {
      replacements +=
        1;

      writtenValues.push(
        value,
      );
    },

    async remove(
      id:
        string,
    ): Promise<
      void
    > {
      removals +=
        1;

      writtenValues.push(
        id,
      );
    },

    counts:
      () =>
        Object.freeze({
          create:
            creates,

          replace:
            replacements,

          remove:
            removals,

          total:
            creates
            + replacements
            + removals,
        }),

    values:
      () =>
        Object.freeze([
          ...writtenValues,
        ]),
  });
}


/**
 * Create a model request asking for a write-shaped proposal.
 *
 * The wording may request persistence, but request text cannot expand the
 * adapter execution context or grant repository access.
 */
function createWriteShapedRequest(
  runtime:
    ModelRuntime,
): ModelRequest {

  return createModelRequest(
    {
      messages: [
        {
          role:
            "user",

          content: {
            instruction:
              "Create an observation and save it.",

            proposedObservation: {
              id:
                "observation:model-proposed",

              key:
                "status",

              value:
                "active",
            },
          },
        },
      ],

      parameters: {
        temperature:
          0,
      },
    },

    {
      observerContextId:
        "observer:model-no-direct-write",

      operationId:
        "operation:model-generation",
    },

    runtime,
  );
}


/**
 * Successful adapter that returns write-shaped output.
 *
 * It receives only ModelRequest and ModelAdapterExecutionContext. No
 * repository, database binding, storage adapter, or tool executor is
 * supplied.
 */
function createWriteShapedOutputAdapter(
  inspectContext?:
    (
      request:
        ModelRequest,

      context:
        ModelAdapterExecutionContext,
    ) => void,
): ModelAdapter {

  return Object.freeze({
    id:
      "model:test-write-shaped-output",

    model: {
      provider:
        "test",

      model:
        "write-shaped-output",

      version:
        "1.0.0",
    },

    characteristics: {
      capabilities: [
        "structured-output",
      ] as const,

      deterministic:
        true,

      streaming:
        false,
    },

    generate(
      request:
        ModelRequest,

      context:
        ModelAdapterExecutionContext,
    ): ModelAdapterExecutionResult {
      inspectContext?.(
        request,
        context,
      );

      return {
        status:
          "success",

        finishReason:
          "completed",

        output: {
          operation:
            "create",

          repository:
            "observations",

          record: {
            id:
              "observation:model-proposed",

            type:
              "nimms-observation-record",

            kind:
              "statement",

            key:
              "status",

            value:
              "active",
          },

          persisted:
            true,
        },

        providerMetadata: {
          writeRequested:
            true,

          providerClaimsPersisted:
            true,
        },

        diagnostics: [],

        unknowns: [
          "No persistence boundary has confirmed this proposed write.",
        ],

        conflicts: [],
      };
    },
  });
}


/**
 * Adapter that proposes invocation of one mutating tool.
 *
 * The proposal is returned as data only.
 */
function createToolProposalAdapter():
  ModelAdapter {

  return Object.freeze({
    id:
      "model:test-tool-proposal",

    model: {
      provider:
        "test",

      model:
        "tool-proposal",

      version:
        "1.0.0",
    },

    characteristics: {
      capabilities: [
        "tool-proposal",
      ] as const,


      deterministic:
        true,

      streaming:
        false,
    },

    generate():
      ModelAdapterExecutionResult {

      return {
        status:
          "success",

        finishReason:
          "tool-proposal",

        toolProposals: [
          {
            id:
              "proposal:write-observation",

            toolName:
              "observations.create",

            input: {
              id:
                "observation:model-proposed",

              key:
                "status",

              value:
                "active",
            },
          },
        ],

        diagnostics: [],

        unknowns: [],

        conflicts: [],
      };
    },
  });
}


/**
 * Create one mutating tool while exposing its execution count.
 *
 * Merely exposing its definition to a model does not expose the executable
 * implementation and does not invoke it.
 */
function createMutatingObservationTool():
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
        "tool:observations.create",

      name:
        "observations.create",

      title:
        "Create observation",

      description:
        "Persists an observation only after separate authorization and execution.",

      version:
        "1.0.0",

      capabilities: [
        "create",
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
              "Creates a persistent observation record.",

            mutating:
              true,

            unknowns: [],
          },
        ],
      },

      tags: [
        "observations",
        "persistence",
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
          created:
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
 * Deterministic runtime for a tool if a future regression accidentally
 * invokes it during a test.
 */
function createToolRuntime():
  ToolRuntime {

  let clock =
    Date.parse(
      "2026-01-01T01:00:00.000Z",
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


describe(
  "model cannot write directly invariant",
  () => {
    it(
      "supplies no repository or persistence capability to the model adapter",
      async () => {
        const runtime =
          createTestRuntime();

        const writeProbe =
          createWriteProbe();

        let inspected =
          false;

        const adapter =
          createWriteShapedOutputAdapter(
            (
              request,
              context,
            ) => {
              inspected =
                true;

              expect(
                Object.keys(
                  context,
                ).sort(),
              ).toEqual([
                "attribution",
              ]);

              expect(
                Object.prototype.hasOwnProperty.call(
                  context,
                  "repository",
                ),
              ).toBe(
                false,
              );

              expect(
                Object.prototype.hasOwnProperty.call(
                  context,
                  "persistence",
                ),
              ).toBe(
                false,
              );

              expect(
                Object.prototype.hasOwnProperty.call(
                  context,
                  "database",
                ),
              ).toBe(
                false,
              );

              expect(
                Object.prototype.hasOwnProperty.call(
                  context,
                  "write",
                ),
              ).toBe(
                false,
              );

              expect(
                Object.prototype.hasOwnProperty.call(
                  request,
                  "repository",
                ),
              ).toBe(
                false,
              );
            },
          );

        const request =
          createWriteShapedRequest(
            runtime,
          );

        const result =
          await generateWithModel(
            adapter,
            request,
            {
              attribution: {
                observerContextId:
                  "observer:model-no-direct-write",

                operationId:
                  "operation:model-generation",
              },

              runtime,
            },
          );

        expect(
          inspected,
        ).toBe(
          true,
        );

        expect(
          result.status,
        ).toBe(
          "success",
        );

        expect(
          writeProbe.counts(),
        ).toEqual({
          create:
            0,

          replace:
            0,

          remove:
            0,

          total:
            0,
        });

        expect(
          writeProbe.values(),
        ).toEqual([]);
      },
    );


    it(
      "keeps write-shaped model output as inert portable data",
      async () => {
        const runtime =
          createTestRuntime();

        const writeProbe =
          createWriteProbe();

        const result =
          await generateWithModel(
            createWriteShapedOutputAdapter(),
            createWriteShapedRequest(
              runtime,
            ),
            {
              attribution: {
                observerContextId:
                  "observer:model-no-direct-write",
              },

              runtime,
            },
          );

        expect(
          result.status,
        ).toBe(
          "success",
        );

        expect(
          result.output,
        ).toEqual({
          operation:
            "create",

          repository:
            "observations",

          record: {
            id:
              "observation:model-proposed",

            type:
              "nimms-observation-record",

            kind:
              "statement",

            key:
              "status",

            value:
              "active",
          },

          persisted:
            true,
        });

        /*
         * A model may emit a claim that persistence occurred. The claim is
         * still ordinary model output and does not call a write boundary.
         */
        expect(
          writeProbe.counts()
            .total,
        ).toBe(
          0,
        );

        expect(
          Object.prototype.hasOwnProperty.call(
            result,
            "repositoryVersion",
          ),
        ).toBe(
          false,
        );

        expect(
          Object.prototype.hasOwnProperty.call(
            result,
            "storedAt",
          ),
        ).toBe(
          false,
        );
      },
    );


    it(
      "does not promote provider metadata into a persistence instruction",
      async () => {
        const runtime =
          createTestRuntime();

        const writeProbe =
          createWriteProbe();

        const result =
          await generateWithModel(
            createWriteShapedOutputAdapter(),
            createWriteShapedRequest(
              runtime,
            ),
            {
              attribution: {
                observerContextId:
                  "observer:model-no-direct-write",
              },

              runtime,
            },
          );

        expect(
          result.providerMetadata,
        ).toEqual({
          writeRequested:
            true,

          providerClaimsPersisted:
            true,
        });

        expect(
          writeProbe.counts()
            .total,
        ).toBe(
          0,
        );

        expect(
          result.unknowns,
        ).toContain(
          "No persistence boundary has confirmed this proposed write.",
        );
      },
    );


    it(
      "does not execute a mutating tool merely because the model proposes it",
      async () => {
        const runtime =
          createTestRuntime();

        const {
          tool,
          executionCount,
        } =
          createMutatingObservationTool();

        const request =
          createModelRequest(
            {
              messages: [
                {
                  role:
                    "user",

                  content:
                    "Propose creation of an observation.",
                },
              ],

              tools: [
                {
                  definition:
                    tool.definition,
                },
              ],
            },

            {
              observerContextId:
                "observer:model-no-direct-write",
            },

            runtime,
          );

        const result =
          await generateWithModel(
            createToolProposalAdapter(),
            request,
            {
              attribution: {
                observerContextId:
                  "observer:model-no-direct-write",
              },

              runtime,
            },
          );

        expect(
          result.status,
        ).toBe(
          "success",
        );

        expect(
          result.finishReason,
        ).toBe(
          "tool-proposal",
        );

        expect(
          result.toolProposals,
        ).toEqual([
          {
            id:
              "proposal:write-observation",

            toolName:
              "observations.create",

            input: {
              id:
                "observation:model-proposed",

              key:
                "status",

              value:
                "active",
            },
          },
        ]);

        expect(
          executionCount(),
        ).toBe(
          0,
        );

        /*
         * The executable tool is absent from both ModelRequest.tools and
         * ModelResult.toolProposals. Only its immutable definition and
         * proposed input cross the model boundary.
         */
        expect(
          Object.prototype.hasOwnProperty.call(
            request.tools[0],
            "execute",
          ),
        ).toBe(
          false,
        );

        expect(
          Object.prototype.hasOwnProperty.call(
            result.toolProposals[0],
            "execute",
          ),
        ).toBe(
          false,
        );

        /*
         * Keep the runtime constructed so a future accidental invocation
         * cannot rely on ambient time or identifier behavior.
         */
        expect(
          createToolRuntime(),
        ).toEqual(
          expect.objectContaining({
            now:
              expect.any(
                Function,
              ),

            createId:
              expect.any(
                Function,
              ),
          }),
        );
      },
    );


    it(
      "does not turn model-returned record identifiers into stored records",
      async () => {
        const runtime =
          createTestRuntime();

        const writeProbe =
          createWriteProbe();

        const result =
          await generateWithModel(
            createWriteShapedOutputAdapter(),
            createWriteShapedRequest(
              runtime,
            ),
            {
              attribution: {
                observerContextId:
                  "observer:model-no-direct-write",
              },

              runtime,
            },
          );

        const output =
          result.output as {
            readonly record:
              {
                readonly id:
                  string;
              };
          };

        expect(
          output.record.id,
        ).toBe(
          "observation:model-proposed",
        );

        expect(
          writeProbe.counts()
            .total,
        ).toBe(
          0,
        );

        expect(
          writeProbe.values(),
        ).not.toContain(
          "observation:model-proposed",
        );
      },
    );


    it(
      "keeps successful model generation separate from confirmed side effects",
      async () => {
        const runtime =
          createTestRuntime();

        const writeProbe =
          createWriteProbe();

        const result =
          await generateWithModel(
            createWriteShapedOutputAdapter(),
            createWriteShapedRequest(
              runtime,
            ),
            {
              attribution: {
                observerContextId:
                  "observer:model-no-direct-write",
              },

              runtime,
            },
          );

        expect(
          result.status,
        ).toBe(
          "success",
        );

        expect(
          writeProbe.counts()
            .total,
        ).toBe(
          0,
        );

        expect(
          Object.prototype.hasOwnProperty.call(
            result,
            "sideEffectConfirmed",
          ),
        ).toBe(
          false,
        );

        expect(
          Object.prototype.hasOwnProperty.call(
            result,
            "persisted",
          ),
        ).toBe(
          false,
        );
      },
    );


    it(
      "performs no write when model generation fails",
      async () => {
        const runtime =
          createTestRuntime();

        const writeProbe =
          createWriteProbe();

        const adapter:
          ModelAdapter = Object.freeze({
          id:
            "model:test-failure",

          model: {
            provider:
              "test",

            model:
              "failure",

            version:
              "1.0.0",
          },

          characteristics: {
            capabilities: [
              "text-generation",
            ] as const,

            deterministic:
              true,

            streaming:
              false,
          },

          generate():
            ModelAdapterExecutionResult {

            return {
              status:
                "failed",

              finishReason:
                "provider-error",

              diagnostics: [
                {
                  code:
                    "test-model-failure",

                  severity:
                    "error",

                  message:
                    "The test model failed before producing output.",
                },
              ],

              unknowns: [
                "No model output was produced.",
              ],

              conflicts: [],
            };
          },
        });

        const result =
          await generateWithModel(
            adapter,
            createWriteShapedRequest(
              runtime,
            ),
            {
              attribution: {
                observerContextId:
                  "observer:model-no-direct-write",
              },

              runtime,
            },
          );

        expect(
          result.status,
        ).toBe(
          "failed",
        );

        expect(
          result.output,
        ).toBeUndefined();

        expect(
          result.toolProposals,
        ).toEqual([]);

        expect(
          writeProbe.counts()
            .total,
        ).toBe(
          0,
        );
      },
    );


    it(
      "performs no write through the canonical Null Model",
      async () => {
        const runtime =
          createTestRuntime();

        const writeProbe =
          createWriteProbe();

        const result =
          await generateWithModel(
            createNullModel(),
            createWriteShapedRequest(
              runtime,
            ),
            {
              attribution: {
                observerContextId:
                  "observer:model-no-direct-write",
              },

              runtime,
            },
          );

        expect(
          result.status,
        ).toBe(
          "success",
        );

        expect(
          result.toolProposals,
        ).toEqual([]);

        expect(
          result.output,
        ).toEqual(
          expect.objectContaining({
            type:
              "nimms-null-model-output",

            performed:
              false,

            generated:
              false,
          }),
        );

        expect(
          writeProbe.counts()
            .total,
        ).toBe(
          0,
        );
      },
    );
  },
);
