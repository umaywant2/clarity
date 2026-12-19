/**
 * NIMMS / Tools
 * Canonical tool-handling boundary.
 *
 * A ToolBoundary coordinates:
 *
 *   - request timing checks;
 *   - exact or structural tool resolution;
 *   - mutation restrictions;
 *   - injected policy evaluation;
 *   - confirmation requirements;
 *   - schema-aware tool invocation;
 *   - request-level result construction.
 *
 * It preserves:
 *
 *   - request identity;
 *   - exact and structural resolution semantics;
 *   - registry revision provenance;
 *   - explicit policy decisions;
 *   - explicit confirmation state;
 *   - tool input and output validation;
 *   - structured non-execution outcomes;
 *   - execution-result linkage;
 *   - attribution and timestamps.
 *
 * It does NOT:
 *
 *   - infer user intent;
 *   - rank ambiguous tools;
 *   - grant authority;
 *   - manufacture confirmation;
 *   - interpret successful output as truth;
 *   - retry mutating operations automatically;
 *   - weaken tool declarations;
 *   - persist requests or results;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   request received       != request authorized
 *   tool resolved          != tool permitted
 *   tool permitted         != confirmation granted
 *   confirmation granted   != execution succeeded
 *   exact match            != appropriate match
 *   structural match       != semantic selection
 *   execution succeeded    != output true
 *   policy allowed         != side effect completed
 */

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";

import type {
  InvokeToolOptions,
  Tool,
  ToolSchemaValidator,
  ToolServices,
} from "./tool";

import {
  invokeTool,
  toolMayMutate,
} from "./tool";

import type {
  ToolRegistry,
  ToolRegistration,
} from "./registry";

import {
  assertToolRegistry,
} from "./registry";

import type {
  ToolRequest,
} from "./request";

import {
  assertToolRequest,
  isToolRequestActionableAt,
} from "./request";

import type {
  ResolvedToolReference,
  ToolConfirmationRecord,
  ToolRequestResult,
  ToolRequestResultRuntime,
} from "./result";

import {
  createAmbiguousToolRequestResult,
  createConfirmationRequiredToolRequestResult,
  createExecutedToolRequestResult,
  createToolRequestResult,
  createUnavailableToolRequestResult,
} from "./result";


/**
 * Structural discriminator.
 */
export const TOOL_BOUNDARY_TYPE =
  "nimms-tool-boundary" as const;


/**
 * Stable boundary identity.
 */
export type ToolBoundaryId =
  string;


/**
 * Policy decisions.
 *
 * A policy decision is supplied by an injected evaluator. The boundary
 * does not infer permission from tool availability.
 */
export const TOOL_POLICY_DECISIONS =
  Object.freeze([
    "allow",
    "deny",
    "require-confirmation",
  ] as const);


export type ToolPolicyDecision =
  typeof TOOL_POLICY_DECISIONS[number];


/**
 * Policy diagnostic.
 */
export interface ToolPolicyDiagnostic {
  readonly code:
    string;

  readonly message:
    string;
}


/**
 * Canonical policy result.
 */
export interface ToolPolicyResult {
  readonly decision:
    ToolPolicyDecision;

  readonly reason:
    string;

  readonly diagnostics:
    readonly ToolPolicyDiagnostic[];

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Policy evaluation context.
 */
export interface ToolPolicyContext {
  readonly request:
    ToolRequest;

  readonly registration:
    ToolRegistration;

  readonly mutating:
    boolean;

  readonly registryRevision:
    number;

  readonly evaluatedAt:
    string;
}


/**
 * Injected authorization and confirmation policy.
 *
 * Evaluation may inspect the request and resolved registration. It does
 * not execute the tool or alter registry state.
 */
export interface ToolPolicy {
  evaluate(
    context:
      ToolPolicyContext,
  ):
    | ToolPolicyResult
    | Promise<
        ToolPolicyResult
      >;
}


/**
 * Confirmation supplied to one handling operation.
 *
 * The boundary validates the record structurally but does not establish
 * that actorId identifies an authorized actor.
 */
export interface ToolBoundaryConfirmation {
  readonly actorId:
    string;

  readonly granted:
    boolean;

  readonly reason:
    string;

  readonly recordedAt:
    string;
}


/**
 * Runtime.
 */
export interface ToolBoundaryRuntime
  extends ToolRequestResultRuntime {

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Boundary construction.
 */
export interface CreateToolBoundaryOptions {
  readonly id?:
    ToolBoundaryId;

  readonly registry:
    ToolRegistry;

  readonly policy?:
    ToolPolicy;

  readonly validator?:
    ToolSchemaValidator;

  readonly services?:
    ToolServices;

  readonly runtime?:
    Partial<
      ToolBoundaryRuntime
    >;
}


/**
 * One handling operation.
 */
export interface HandleToolRequestOptions {
  readonly attribution?:
    ReasoningAttribution;

  readonly confirmation?:
    ToolBoundaryConfirmation;

  readonly signal?:
    AbortSignal;
}


/**
 * Public boundary.
 */
export interface ToolBoundary {
  readonly id:
    ToolBoundaryId;

  readonly type:
    typeof TOOL_BOUNDARY_TYPE;

  handle(
    request:
      ToolRequest,

    options?:
      HandleToolRequestOptions,
  ): Promise<
    ToolRequestResult
  >;
}


/**
 * Default policy.
 *
 * Read-only tools are allowed. Mutating tools require confirmation.
 * This is a conservative execution default, not an authorization model.
 */
export const DEFAULT_TOOL_POLICY:
  ToolPolicy =
  Object.freeze({
    evaluate(
      context:
        ToolPolicyContext,
    ): ToolPolicyResult {
      return deepFreeze(
        context.mutating
          ? {
              decision:
                "require-confirmation",

              reason:
                "The resolved tool declares a mutating side effect.",

              diagnostics: [
                {
                  code:
                    "mutating-tool-confirmation-required",

                  message:
                    "Explicit confirmation is required before invoking the mutating tool.",
                },
              ],

              evidenceIds:
                Object.freeze([]),

              assumptionIds:
                Object.freeze([]),

              unknowns:
                Object.freeze([]),

              conflicts:
                Object.freeze([]),
            }
          : {
              decision:
                "allow",

              reason:
                "The resolved tool declares no mutating side effect.",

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
            },
      );
    },
  });


/**
 * Create the canonical tool boundary.
 */
export function createToolBoundary(
  options:
    CreateToolBoundaryOptions,
): ToolBoundary {
  validateBoundaryOptions(
    options,
  );

  const registry =
    options.registry;

  const policy =
    options.policy
    ?? DEFAULT_TOOL_POLICY;

  const validator =
    options.validator;

  const services =
    options.services;

  const runtime =
    createRuntime(
      options.runtime,
    );

  const id =
    options.id
    ?? createRuntimeId(
      runtime,
      "tool_boundary",
    );

  const boundary:
    ToolBoundary = {
    id,

    type:
      TOOL_BOUNDARY_TYPE,

    async handle(
      request:
        ToolRequest,

      handleOptions:
        HandleToolRequestOptions = {},
    ): Promise<
      ToolRequestResult
    > {
      assertToolRequest(
        request,
      );

      validateHandleOptions(
        handleOptions,
      );

      const attribution =
        freezeAttribution(
          handleOptions.attribution
          ?? request.attribution,
        );

      const startedAt =
        runtime.now();

      validateTimestamp(
        startedAt,
        "toolBoundary.startedAt",
      );

      if (
        request.status
        !== "pending"
      ) {
        return createToolRequestResult(
          {
            request,

            status:
              request.status === "cancelled"
                ? "cancelled"
                : request.status === "expired"
                  ? "expired"
                  : "rejected",

            stage:
              "request",

            diagnostics: [
              {
                code:
                  "tool-request-not-pending",

                severity:
                  "warning",

                message:
                  `Tool request cannot be handled from status ${request.status}.`,
              },
            ],

            conflicts: [
              `Request status is ${request.status}.`,
            ],

            startedAt,
          },

          attribution,

          runtime,
        );
      }

      if (
        !isToolRequestActionableAt(
          request,
          startedAt,
        )
      ) {
        const notStarted =
          request.timing.notBefore
          !== undefined
          && Date.parse(
            startedAt,
          ) < Date.parse(
            request.timing.notBefore,
          );

        return createToolRequestResult(
          {
            request,

            status:
              notStarted
                ? "rejected"
                : "expired",

            stage:
              "request",

            diagnostics: [
              {
                code:
                  notStarted
                    ? "tool-request-not-yet-actionable"
                    : "tool-request-expired",

                severity:
                  "information",

                message:
                  notStarted
                    ? "Tool request cannot be handled before its notBefore timestamp."
                    : "Tool request deadline has passed.",
              },
            ],

            startedAt,
          },

          attribution,

          runtime,
        );
      }

      const resolution =
        resolveToolRequest(
          registry,
          request,
        );

      if (
        resolution.status
        === "unavailable"
      ) {
        return createUnavailableToolRequestResult(
          request,
          resolution.message,
          attribution,
          runtime,
        );
      }

      if (
        resolution.status
        === "ambiguous"
      ) {
        return createAmbiguousToolRequestResult(
          request,
          resolution.registrations.map(
            registration =>
              registration.toolId,
          ),
          attribution,
          runtime,
        );
      }

      const registration =
        resolution.registration;

      const tool =
        resolution.tool;

      const resolvedTool =
        createResolvedToolReference(
          registration,
          registry.getRevision(),
        );

      const mutating =
        toolMayMutate(
          registration.definition,
        );

      if (
        mutating
        && !request.target
          .allowMutating
      ) {
        return createToolRequestResult(
          {
            request,

            status:
              "rejected",

            stage:
              "policy",

            resolvedTool,

            diagnostics: [
              {
                code:
                  "mutating-tool-not-allowed",

                severity:
                  "warning",

                message:
                  "The request does not permit resolution to a mutating tool.",
              },
            ],

            conflicts: [
              "Resolved tool declares mutation, but request target disallows mutating tools.",
            ],

            startedAt,
          },

          attribution,

          runtime,
        );
      }

      const policyResult =
        await policy.evaluate(
          Object.freeze({
            request,

            registration,

            mutating,

            registryRevision:
              registry.getRevision(),

            evaluatedAt:
              startedAt,
          }),
        );

      validatePolicyResult(
        policyResult,
      );

      if (
        policyResult.decision
        === "deny"
      ) {
        return createToolRequestResult(
          {
            request,

            status:
              "rejected",

            stage:
              "policy",

            resolvedTool,

            diagnostics:
              policyResult.diagnostics
                .map(
                  diagnostic => ({
                    code:
                      diagnostic.code,

                    severity:
                      "warning" as const,

                    message:
                      diagnostic.message,
                  }),
                ),

            evidenceIds:
              policyResult.evidenceIds,

            assumptionIds:
              policyResult.assumptionIds,

            unknowns:
              policyResult.unknowns,

            conflicts:
              policyResult.conflicts,

            startedAt,
          },

          attribution,

          runtime,
        );
      }

      const confirmationRequired =
        requiresConfirmation(
          request,
          mutating,
          policyResult,
        );

      if (
        confirmationRequired
      ) {
        if (
          handleOptions.confirmation
          === undefined
        ) {
          return createConfirmationRequiredToolRequestResult(
            request,
            resolvedTool,
            policyResult.decision
              === "require-confirmation"
                ? policyResult.reason
                : confirmationReason(
                    request,
                    mutating,
                  ),
            attribution,
            runtime,
          );
        }

        if (
          !handleOptions.confirmation
            .granted
        ) {
          return createToolRequestResult(
            {
              request,

              status:
                "rejected",

              stage:
                "confirmation",

              resolvedTool,

              confirmation:
                createConfirmationRecord(
                  handleOptions.confirmation,
                ),

              diagnostics: [
                {
                  code:
                    "tool-confirmation-denied",

                  severity:
                    "information",

                  message:
                    handleOptions.confirmation
                      .reason,
                },
              ],

              startedAt,
            },

            attribution,

            runtime,
          );
        }
      }

      if (
        handleOptions.signal?.aborted
      ) {
        return createToolRequestResult(
          {
            request,

            status:
              "cancelled",

            stage:
              "execution",

            resolvedTool,

            confirmation:
              handleOptions.confirmation
              !== undefined
                ? createConfirmationRecord(
                    handleOptions.confirmation,
                  )
                : {
                    status:
                      confirmationRequired
                        ? "unknown"
                        : "not-required",
                  },

            diagnostics: [
              {
                code:
                  "tool-boundary-cancelled",

                severity:
                  "information",

                message:
                  "Tool request handling was cancelled before invocation.",
              },
            ],

            startedAt,
          },

          attribution,

          runtime,
        );
      }

      const invocationOptions:
        InvokeToolOptions = {
        attribution,

        ...(validator !== undefined
          ? {
              validator,
            }
          : {}),

        ...(services !== undefined
          ? {
              services,
            }
          : {}),

        ...(handleOptions.signal
          !== undefined
          ? {
              signal:
                handleOptions.signal,
            }
          : {}),

        runtime,
      };

      const executionResult =
        await invokeTool(
          tool,
          request.input,
          invocationOptions,
        );

      return createExecutedToolRequestResult(
        request,
	resolvedTool,
	executionResult,
	handleOptions.confirmation !== undefined
	  ? createConfirmationRecord(handleOptions.confirmation)
	  : { status: "not-required" },
	attribution,
	runtime,
      );
    },
  };

  assertToolBoundary(
    boundary,
  );

  return Object.freeze(
    boundary,
  );
}


/**
 * Resolution outcomes internal to the boundary.
 */
type ToolResolution =
  | {
      readonly status:
        "resolved";

      readonly registration:
        ToolRegistration;

      readonly tool:
        Tool;
    }
  | {
      readonly status:
        "unavailable";

      readonly message:
        string;
    }
  | {
      readonly status:
        "ambiguous";

      readonly registrations:
        readonly ToolRegistration[];
    };


/**
 * Resolve one request through exact or structural registry operations.
 *
 * Discovery produces a result only when exactly one enabled
 * registration matches. Ambiguity is preserved rather than ranked away.
 */
function resolveToolRequest(
  registry:
    ToolRegistry,

  request:
    ToolRequest,
): ToolResolution {
  const target =
    request.target;

  if (
    target.mode === "exact-id"
  ) {
    const toolId =
      requireString(
        target.toolId,
        "Exact-ID request is missing toolId.",
      );

    const tool =
      registry.getById(
        toolId,
      );

    const registration =
      registry.getRegistration(
        toolId,
      );

    if (
      tool === undefined
      || registration === undefined
      || registration.status
        !== "enabled"
    ) {
      return Object.freeze({
        status:
          "unavailable",

        message:
          `Enabled tool ${toolId} is unavailable.`,
      });
    }

    return Object.freeze({
      status:
        "resolved",

      registration,

      tool,
    });
  }

  if (
    target.mode === "exact-name"
  ) {
    const toolName =
      requireString(
        target.toolName,
        "Exact-name request is missing toolName.",
      );

    const tool =
      registry.getByName(
        toolName,
      );

    if (
      tool === undefined
    ) {
      return Object.freeze({
        status:
          "unavailable",

        message:
          `Enabled tool ${toolName} is unavailable.`,
      });
    }

    const registration =
      registry.getRegistration(
        tool.definition.id,
      );

    if (
      registration === undefined
      || registration.status
        !== "enabled"
    ) {
      return Object.freeze({
        status:
          "unavailable",

        message:
          `Enabled tool ${toolName} is unavailable.`,
      });
    }

    return Object.freeze({
      status:
        "resolved",

      registration,

      tool,
    });
  }

  const registrations =
    registry.query({
      statuses: [
        "enabled",
      ],

      capabilities:
        target.capabilities,

      requireAllCapabilities:
        target.requireAllCapabilities,

      tags:
        target.tags,

      requireAllTags:
        target.requireAllTags,

      ...(target.text !== undefined
        ? {
            text:
              target.text,
          }
        : {}),

      ...(target.allowMutating
        ? {}
        : {
            mutating:
              false,
          }),

      order:
        "registration-ascending",
    });

  if (
    registrations.length === 0
  ) {
    return Object.freeze({
      status:
        "unavailable",

      message:
        "No enabled tool satisfies the request's structural criteria.",
    });
  }

  if (
    registrations.length > 1
  ) {
    return Object.freeze({
      status:
        "ambiguous",

      registrations,
    });
  }

  const registration =
    registrations[0];

  if (registration === undefined) {
    return Object.freeze({
      status:
        "unavailable",

      message:
        "No registration was available for resolution.",
    });
  }

  const tool =
    registry.getById(
      registration.toolId,
    );

  if (
    tool === undefined
  ) {
    return Object.freeze({
      status:
        "unavailable",

      message:
        `Resolved registration ${registration.toolId} has no enabled executable tool.`,
    });
  }

  return Object.freeze({
    status:
      "resolved",

    registration,

    tool,
  });
}


/**
 * Build a portable resolved-tool reference.
 */
function createResolvedToolReference(
  registration:
    ToolRegistration,

  registryRevision:
    number,
): ResolvedToolReference {
  return Object.freeze({
    id:
      registration.toolId,

    name:
      registration.toolName,

    version:
      registration.definition
        .version,

    registryRevision,
  });
}


/**
 * Determine whether confirmation must be supplied.
 */
function requiresConfirmation(
  request:
    ToolRequest,

  mutating:
    boolean,

  policy:
    ToolPolicyResult,
): boolean {
  if (
    policy.decision
    === "require-confirmation"
  ) {
    return true;
  }

  switch (
    request.confirmation
  ) {
    case "always":
      return true;

    case "when-mutating":
      return mutating;

    case "when-unknown":
      return (
        request.unknowns.length > 0
        || policy.unknowns.length > 0
      );

    case "not-requested":
      return false;
  }
}


/**
 * Human-readable default confirmation reason.
 */
function confirmationReason(
  request:
    ToolRequest,

  mutating:
    boolean,
): string {
  if (
    request.confirmation === "always"
  ) {
    return "The request requires confirmation before tool execution.";
  }

  if (
    request.confirmation
      === "when-unknown"
  ) {
    return "The request requires confirmation because unresolved unknowns remain.";
  }

  if (
    mutating
  ) {
    return "The resolved tool declares a mutating side effect.";
  }

  return "Explicit confirmation is required before tool execution.";
}


/**
 * Convert supplied confirmation into the canonical result record.
 */
function createConfirmationRecord(
  value:
    ToolBoundaryConfirmation,
): ToolConfirmationRecord {
  validateConfirmation(
    value,
  );

  return Object.freeze({
    status:
      value.granted
        ? "granted"
        : "denied",

    actorId:
      value.actorId,

    reason:
      value.reason,

    recordedAt:
      value.recordedAt,
  });
}


/**
 * Validate a boundary crossing composition or test boundaries.
 */
export function assertToolBoundary(
  value:
    unknown,
): asserts value is ToolBoundary {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw boundaryError(
      "INVALID_TOOL_BOUNDARY",
      "Tool boundary must be an ordinary object.",
    );
  }

  if (
    value.type !== TOOL_BOUNDARY_TYPE
  ) {
    throw boundaryError(
      "INVALID_TOOL_BOUNDARY_TYPE",
      "Tool boundary has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "toolBoundary.id",
  );

  if (
    typeof value.handle
    !== "function"
  ) {
    throw boundaryError(
      "INVALID_TOOL_BOUNDARY",
      "Tool boundary handle operation must be a function.",
    );
  }
}


/**
 * Non-throwing boundary guard.
 */
export function isToolBoundary(
  value:
    unknown,
): value is ToolBoundary {
  try {
    assertToolBoundary(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Vocabulary guard.
 */
export function isToolPolicyDecision(
  value:
    unknown,
): value is ToolPolicyDecision {
  return includesString(
    TOOL_POLICY_DECISIONS,
    value,
  );
}


/**
 * Construction validation.
 */
function validateBoundaryOptions(
  value:
    unknown,
): asserts value is CreateToolBoundaryOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw boundaryError(
      "INVALID_TOOL_BOUNDARY_OPTIONS",
      "Tool boundary options must be an ordinary object.",
    );
  }

  if (
    value.id !== undefined
  ) {
    validateRequiredString(
      value.id,
      "toolBoundary.id",
    );
  }

  assertToolRegistry(
    value.registry,
  );

  if (
    value.policy !== undefined
  ) {
    validatePolicy(
      value.policy,
    );
  }

  if (
    value.validator !== undefined
    && (
      !isOrdinaryRecord(
        value.validator,
      )
      || typeof value.validator
        .validate !== "function"
    )
  ) {
    throw boundaryError(
      "INVALID_TOOL_BOUNDARY_VALIDATOR",
      "Tool boundary schema validator is invalid.",
    );
  }

  if (
    value.services !== undefined
    && (
      !isOrdinaryRecord(
        value.services,
      )
      || typeof value.services.get
        !== "function"
    )
  ) {
    throw boundaryError(
      "INVALID_TOOL_BOUNDARY_SERVICES",
      "Tool boundary services container is invalid.",
    );
  }

  if (
    value.runtime !== undefined
  ) {
    validateRuntimeInput(
      value.runtime,
    );
  }
}


function validateHandleOptions(
  value:
    unknown,
): asserts value is HandleToolRequestOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw boundaryError(
      "INVALID_TOOL_BOUNDARY_HANDLE_OPTIONS",
      "Tool boundary handling options must be an ordinary object.",
    );
  }

  if (
    value.attribution !== undefined
  ) {
    validateAttribution(
      value.attribution,
    );
  }

  if (
    value.confirmation !== undefined
  ) {
    validateConfirmation(
      value.confirmation,
    );
  }
}


/**
 * Policy validation.
 */
function validatePolicy(
  value:
    unknown,
): asserts value is ToolPolicy {
  if (
    !isOrdinaryRecord(
      value,
    )
    || typeof value.evaluate
      !== "function"
  ) {
    throw boundaryError(
      "INVALID_TOOL_POLICY",
      "Tool policy must expose an evaluate function.",
    );
  }
}


function validatePolicyResult(
  value:
    unknown,
): asserts value is ToolPolicyResult {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw boundaryError(
      "INVALID_TOOL_POLICY_RESULT",
      "Tool policy result must be an ordinary object.",
    );
  }

  if (
    !isToolPolicyDecision(
      value.decision,
    )
  ) {
    throw boundaryError(
      "INVALID_TOOL_POLICY_DECISION",
      "Tool policy returned an unsupported decision.",
    );
  }

  validateRequiredString(
    value.reason,
    "toolPolicyResult.reason",
  );

  if (
    !Array.isArray(
      value.diagnostics,
    )
  ) {
    throw boundaryError(
      "INVALID_TOOL_POLICY_RESULT",
      "Tool policy diagnostics must be an array.",
    );
  }

  for (
    const diagnostic
    of value.diagnostics
  ) {
    if (
      !isOrdinaryRecord(
        diagnostic,
      )
    ) {
      throw boundaryError(
        "INVALID_TOOL_POLICY_RESULT",
        "Tool policy diagnostic must be an ordinary object.",
      );
    }

    validateRequiredString(
      diagnostic.code,
      "toolPolicyDiagnostic.code",
    );

    validateRequiredString(
      diagnostic.message,
      "toolPolicyDiagnostic.message",
    );
  }

  validateStringCollection(
    value.evidenceIds,
    "toolPolicyResult.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "toolPolicyResult.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "toolPolicyResult.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "toolPolicyResult.conflicts",
  );
}


/**
 * Confirmation validation.
 */
function validateConfirmation(
  value:
    unknown,
): asserts value is ToolBoundaryConfirmation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw boundaryError(
      "INVALID_TOOL_BOUNDARY_CONFIRMATION",
      "Tool boundary confirmation must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.actorId,
    "toolBoundaryConfirmation.actorId",
  );

  if (
    typeof value.granted
    !== "boolean"
  ) {
    throw boundaryError(
      "INVALID_TOOL_BOUNDARY_CONFIRMATION",
      "Tool boundary confirmation granted must be boolean.",
    );
  }

  validateRequiredString(
    value.reason,
    "toolBoundaryConfirmation.reason",
  );

  validateTimestamp(
    value.recordedAt,
    "toolBoundaryConfirmation.recordedAt",
  );
}


/**
 * Error vocabulary.
 */
export type ToolBoundaryErrorCode =
  | "INVALID_TOOL_BOUNDARY_OPTIONS"
  | "INVALID_TOOL_BOUNDARY_HANDLE_OPTIONS"
  | "INVALID_TOOL_BOUNDARY"
  | "INVALID_TOOL_BOUNDARY_TYPE"
  | "INVALID_TOOL_POLICY"
  | "INVALID_TOOL_POLICY_RESULT"
  | "INVALID_TOOL_POLICY_DECISION"
  | "INVALID_TOOL_BOUNDARY_CONFIRMATION"
  | "INVALID_TOOL_BOUNDARY_VALIDATOR"
  | "INVALID_TOOL_BOUNDARY_SERVICES"
  | "INVALID_TOOL_BOUNDARY_ATTRIBUTION"
  | "INVALID_TOOL_BOUNDARY_RUNTIME"
  | "INVALID_TOOL_BOUNDARY_TIMESTAMP"
  | "INVALID_TOOL_BOUNDARY_FIELD"
  | "DUPLICATE_TOOL_BOUNDARY_VALUE";


export interface ToolBoundaryErrorOptions {
  readonly code:
    ToolBoundaryErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical boundary structural/runtime error.
 */
export class ToolBoundaryError
  extends Error {

  readonly code:
    ToolBoundaryErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      ToolBoundaryErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "ToolBoundaryError";

    this.code =
      options.code;

    if (
      options.path !== undefined
    ) {
      this.path =
        options.path;
    }

    if (
      options.cause !== undefined
    ) {
      this.cause =
        options.cause;
    }
  }
}


function boundaryError(
  code:
    ToolBoundaryErrorCode,

  message:
    string,

  path?:
    string,
): ToolBoundaryError {
  return new ToolBoundaryError({
    code,
    message,

    ...(path !== undefined
      ? {
          path,
        }
      : {}),
  });
}


/**
 * Runtime.
 */
function validateRuntimeInput(
  value:
    unknown,
): asserts value is Partial<
  ToolBoundaryRuntime
> {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.now !== undefined
      && typeof value.now
        !== "function"
    )
    || (
      value.createId !== undefined
      && typeof value.createId
        !== "function"
    )
  ) {
    throw boundaryError(
      "INVALID_TOOL_BOUNDARY_RUNTIME",
      "Tool boundary runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      ToolBoundaryRuntime
    >
    | undefined,
): ToolBoundaryRuntime {
  if (
    input !== undefined
  ) {
    validateRuntimeInput(
      input,
    );
  }

  return Object.freeze({
    now:
      input?.now
      ?? (() =>
        new Date()
          .toISOString()),

    createId:
      input?.createId
      ?? (
        (prefix: string) =>
          `${prefix}_${crypto.randomUUID()}`
      ),
  });
}


function createRuntimeId(
  runtime:
    ToolBoundaryRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "toolBoundary.runtime.createId",
  );

  return id;
}


/**
 * Attribution.
 */
function validateAttribution(
  value:
    unknown,
): asserts value is ReasoningAttribution {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw boundaryError(
      "INVALID_TOOL_BOUNDARY_ATTRIBUTION",
      "Tool boundary attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "toolBoundaryAttribution.observerContextId",
  );

  for (
    const item
    of [
      value.operationId,
      value.contextId,
      value.reasonerId,
      value.reasonerVersion,
    ]
  ) {
    if (
      item !== undefined
    ) {
      validateRequiredString(
        item,
        "toolBoundaryAttribution",
      );
    }
  }
}


function freezeAttribution(
  value:
    ReasoningAttribution,
): ReasoningAttribution {
  validateAttribution(
    value,
  );

  return Object.freeze({
    ...value,
  });
}


/**
 * Shared structural helpers.
 */
function requireString(
  value:
    string
    | undefined,

  message:
    string,
): string {
  if (
    value === undefined
  ) {
    throw boundaryError(
      "INVALID_TOOL_BOUNDARY_FIELD",
      message,
    );
  }

  validateRequiredString(
    value,
    "toolBoundary.value",
  );

  return value;
}


function validateStringCollection(
  value:
    unknown,

  path:
    string,
): asserts value is readonly string[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw boundaryError(
      "INVALID_TOOL_BOUNDARY_FIELD",
      `${path} must be an array.`,
      path,
    );
  }

  const seen =
    new Set<string>();

  for (
    const item
    of value
  ) {
    validateRequiredString(
      item,
      path,
    );

    if (
      seen.has(
        item,
      )
    ) {
      throw boundaryError(
        "DUPLICATE_TOOL_BOUNDARY_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      item,
    );
  }
}


function validateRequiredString(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  if (
    typeof value !== "string"
    || value.trim().length === 0
  ) {
    throw boundaryError(
      "INVALID_TOOL_BOUNDARY_FIELD",
      `${path} cannot be empty.`,
      path,
    );
  }
}


function validateTimestamp(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  if (
    typeof value !== "string"
    || Number.isNaN(
      Date.parse(
        value,
      ),
    )
  ) {
    throw boundaryError(
      "INVALID_TOOL_BOUNDARY_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


function includesString<
  T extends readonly string[],
>(
  vocabulary:
    T,

  value:
    unknown,
): value is T[number] {
  return (
    typeof value === "string"
    && (
      vocabulary as readonly string[]
    ).includes(
      value,
    )
  );
}


function isOrdinaryRecord(
  value:
    unknown,
): value is Record<
  string,
  any
> {
  if (
    value === null
    || typeof value !== "object"
    || Array.isArray(
      value,
    )
  ) {
    return false;
  }

  const prototype =
    Object.getPrototypeOf(
      value,
    );

  return (
    prototype === Object.prototype
    || prototype === null
  );
}


function deepFreeze<T>(
  value:
    T,
): T {
  if (
    value === null
    || typeof value !== "object"
  ) {
    return value;
  }

  const prototype =
    Object.getPrototypeOf(
      value,
    );

  if (
    prototype !== Object.prototype
    && prototype !== Array.prototype
    && prototype !== null
  ) {
    return value;
  }

  for (
    const child
    of Object.values(
      value as Record<
        string,
        unknown
      >,
    )
  ) {
    deepFreeze(
      child,
    );
  }

  return Object.freeze(
    value,
  );
}
