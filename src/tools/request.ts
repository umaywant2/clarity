/**
 * NIMMS / Tools
 * Canonical tool-request boundary.
 *
 * A ToolRequest records an explicitly attributed request for a tool
 * capability before registry resolution, authorization, confirmation, or
 * execution.
 *
 * It preserves:
 *
 *   - stable request identity;
 *   - explicit requester identity;
 *   - requested tool identity or discovery criteria;
 *   - portable tool input;
 *   - stated purpose;
 *   - urgency and timing constraints;
 *   - confirmation preferences;
 *   - evidence, assumptions, unknowns, and conflicts;
 *   - attribution and timestamps;
 *   - immutable request artifacts.
 *
 * It does NOT:
 *
 *   - infer user intent;
 *   - choose the best tool;
 *   - authorize a tool;
 *   - confirm a side effect;
 *   - resolve a registry entry;
 *   - validate input against a tool schema;
 *   - execute a tool;
 *   - guarantee that a requested tool exists;
 *   - guarantee that a deadline can be met;
 *   - treat a request as consent for undeclared effects;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   request recorded       != request authorized
 *   tool named             != tool resolved
 *   capability requested   != capability available
 *   input portable         != input schema-valid
 *   purpose stated         != purpose verified
 *   confirmation waived    != side effects authorized
 *   urgent                 != higher authority
 *   deadline recorded      != deadline guaranteed
 *   request accepted       != tool executed
 */

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";

import type {
  ToolCapability,
  ToolId,
  ToolValue,
} from "./tool";

import {
  isToolCapability,
  isToolValue,
} from "./tool";


/**
 * Structural discriminator.
 */
export const TOOL_REQUEST_TYPE =
  "nimms-tool-request" as const;


/**
 * Stable request identity.
 */
export type ToolRequestId =
  string;


/**
 * Request status.
 *
 * This lifecycle describes request handling only. It does not duplicate
 * ToolResult execution status.
 */
export const TOOL_REQUEST_STATUSES =
  Object.freeze([
    "pending",
    "resolved",
    "rejected",
    "cancelled",
    "expired",
  ] as const);


export type ToolRequestStatus =
  typeof TOOL_REQUEST_STATUSES[number];


/**
 * Request urgency.
 *
 * Urgency is requester-supplied metadata and does not increase authority,
 * priority, or permission by itself.
 */
export const TOOL_REQUEST_URGENCIES =
  Object.freeze([
    "low",
    "normal",
    "high",
    "critical",
    "unknown",
  ] as const);


export type ToolRequestUrgency =
  typeof TOOL_REQUEST_URGENCIES[number];


/**
 * Requester kinds.
 */
export const TOOL_REQUESTER_KINDS =
  Object.freeze([
    "user",
    "person",
    "agent",
    "system",
    "service",
    "process",
    "external",
    "custom",
    "unknown",
  ] as const);


export type ToolRequesterKind =
  typeof TOOL_REQUESTER_KINDS[number];


/**
 * Tool resolution modes.
 *
 * Exact requests identify one tool by ID or name. Discovery requests
 * describe structural requirements without selecting a tool.
 */
export const TOOL_REQUEST_RESOLUTION_MODES =
  Object.freeze([
    "exact-id",
    "exact-name",
    "discovery",
  ] as const);


export type ToolRequestResolutionMode =
  typeof TOOL_REQUEST_RESOLUTION_MODES[number];


/**
 * Confirmation preferences.
 *
 * These preferences are signals to a policy or orchestration layer. They
 * are not authorization decisions.
 */
export const TOOL_CONFIRMATION_PREFERENCES =
  Object.freeze([
    "always",
    "when-mutating",
    "when-unknown",
    "not-requested",
  ] as const);


export type ToolConfirmationPreference =
  typeof TOOL_CONFIRMATION_PREFERENCES[number];


/**
 * Explicit attributed requester.
 */
export interface ToolRequester {
  readonly id:
    string;

  readonly kind:
    ToolRequesterKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly label?:
    string;

  readonly role?:
    string;

  readonly unknowns:
    readonly string[];
}


/**
 * Exact or structural tool target.
 *
 * The target declares how another layer should attempt resolution. It
 * does not contain an executable Tool.
 */
export interface ToolRequestTarget {
  readonly mode:
    ToolRequestResolutionMode;

  /**
   * Required for exact-id requests.
   */
  readonly toolId?:
    ToolId;

  /**
   * Required for exact-name requests.
   */
  readonly toolName?:
    string;

  /**
   * Structural requirements for discovery requests.
   */
  readonly capabilities:
    readonly ToolCapability[];

  readonly tags:
    readonly string[];

  readonly requireAllCapabilities:
    boolean;

  readonly requireAllTags:
    boolean;

  /**
   * Optional lexical discovery text.
   *
   * This is not a semantic interpretation or ranking instruction.
   */
  readonly text?:
    string;

  /**
   * Whether the requested operation may use a mutating tool.
   *
   * This declaration is not permission to perform mutation.
   */
  readonly allowMutating:
    boolean;
}


/**
 * Timing constraints.
 */
export interface ToolRequestTiming {
  readonly notBefore?:
    string;

  readonly deadline?:
    string;
}


/**
 * Canonical immutable tool request.
 */
export interface ToolRequest {
  readonly id:
    ToolRequestId;

  readonly type:
    typeof TOOL_REQUEST_TYPE;

  readonly status:
    ToolRequestStatus;

  readonly requester:
    ToolRequester;

  readonly target:
    ToolRequestTarget;

  readonly input:
    ToolValue;

  readonly purpose:
    string;

  readonly urgency:
    ToolRequestUrgency;

  readonly timing:
    ToolRequestTiming;

  readonly confirmation:
    ToolConfirmationPreference;

  /**
   * Optional request from which this request was derived.
   *
   * This records explicit lineage only.
   */
  readonly parentRequestId?:
    ToolRequestId;

  readonly evidenceIds:
    readonly string[];

  readonly assumptionIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly attribution:
    ReasoningAttribution;

  readonly requestedAt:
    string;

  readonly updatedAt:
    string;
}


/**
 * Tool-request creation input.
 */
export interface CreateToolRequestInput {
  readonly requester:
    ToolRequester;

  readonly target:
    ToolRequestTarget;

  readonly input:
    ToolValue;

  readonly purpose:
    string;

  readonly urgency?:
    ToolRequestUrgency;

  readonly timing?:
    ToolRequestTiming;

  readonly confirmation?:
    ToolConfirmationPreference;

  readonly parentRequestId?:
    ToolRequestId;

  readonly evidenceIds?:
    readonly string[];

  readonly assumptionIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];
}


/**
 * Request lifecycle transition.
 */
export interface TransitionToolRequestInput {
  readonly status:
    Exclude<
      ToolRequestStatus,
      "pending"
    >;

  readonly reason:
    string;

  readonly evidenceIds?:
    readonly string[];

  readonly unknowns?:
    readonly string[];

  readonly conflicts?:
    readonly string[];
}


/**
 * Runtime.
 */
export interface ToolRequestRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Create a canonical immutable tool request.
 */
export function createToolRequest(
  input:
    CreateToolRequestInput,

  attribution:
    ReasoningAttribution,

  runtimeInput?:
    Partial<
      ToolRequestRuntime
    >,
): ToolRequest {
  validateCreateInput(
    input,
  );

  validateAttribution(
    attribution,
  );

  const runtime =
    createRuntime(
      runtimeInput,
    );

  const requestedAt =
    runtime.now();

  validateTimestamp(
    requestedAt,
    "toolRequest.requestedAt",
  );

  validateTimingAgainstRequestTime(
    input.timing
    ?? {},
    requestedAt,
  );

  const request:
    ToolRequest = {
    id:
      createRuntimeId(
        runtime,
        "tool_request",
      ),

    type:
      TOOL_REQUEST_TYPE,

    status:
      "pending",

    requester:
      freezeRequester(
        input.requester,
      ),

    target:
      freezeTarget(
        input.target,
      ),

    input:
      cloneToolValue(
        input.input,
      ),

    purpose:
      input.purpose,

    urgency:
      input.urgency
      ?? "normal",

    timing:
      deepFreeze({
        ...(input.timing
          ?? {}),
      }),

    confirmation:
      input.confirmation
      ?? "when-mutating",

    ...(input.parentRequestId
      !== undefined
      ? {
          parentRequestId:
            input.parentRequestId,
        }
      : {}),

    evidenceIds:
      frozenStrings(
        input.evidenceIds
        ?? [],
      ),

    assumptionIds:
      frozenStrings(
        input.assumptionIds
        ?? [],
      ),

    unknowns:
      frozenStrings(
        input.unknowns
        ?? [],
      ),

    conflicts:
      frozenStrings(
        input.conflicts
        ?? [],
      ),

    attribution:
      freezeAttribution(
        attribution,
      ),

    requestedAt,

    updatedAt:
      requestedAt,
  };

  assertToolRequest(
    request,
  );

  return deepFreeze(
    request,
  );
}


/**
 * Create a terminal request artifact.
 *
 * This is an immutable lifecycle transition. It does not execute,
 * authorize, or resolve the requested tool.
 */
export function transitionToolRequest(
  request:
    ToolRequest,

  input:
    TransitionToolRequestInput,

  runtimeInput?:
    Partial<
      ToolRequestRuntime
    >,
): ToolRequest {
  assertToolRequest(
    request,
  );

  validateTransitionInput(
    input,
  );

  if (
    request.status !== "pending"
  ) {
    throw requestError(
      "TOOL_REQUEST_ALREADY_TERMINAL",
      `Tool request ${request.id} is already ${request.status}.`,
    );
  }

  const runtime =
    createRuntime(
      runtimeInput,
    );

  const updatedAt =
    runtime.now();

  validateTimestamp(
    updatedAt,
    "toolRequest.updatedAt",
  );

  if (
    Date.parse(
      updatedAt,
    ) < Date.parse(
      request.updatedAt,
    )
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_TIME",
      "Tool request transition cannot precede its prior update.",
    );
  }

  const transitioned:
    ToolRequest = {
    ...request,

    status:
      input.status,

    evidenceIds:
      uniqueStrings([
        ...request.evidenceIds,
        ...(input.evidenceIds
          ?? []),
      ]),

    unknowns:
      uniqueStrings([
        ...request.unknowns,
        ...(input.unknowns
          ?? []),
      ]),

    conflicts:
      uniqueStrings([
        ...request.conflicts,
        ...(input.conflicts
          ?? []),
      ]),

    updatedAt,
  };

  assertToolRequest(
    transitioned,
  );

  return deepFreeze(
    transitioned,
  );
}


/**
 * Return whether the request is terminal.
 */
export function isToolRequestTerminal(
  request:
    ToolRequest,
): boolean {
  assertToolRequest(
    request,
  );

  return request.status
    !== "pending";
}


/**
 * Return whether the request can be considered for handling at one time.
 *
 * This evaluates only the declared request lifecycle and timing window.
 * It does not establish authorization, availability, or policy approval.
 */
export function isToolRequestActionableAt(
  request:
    ToolRequest,

  timestamp:
    string,
): boolean {
  assertToolRequest(
    request,
  );

  validateTimestamp(
    timestamp,
    "timestamp",
  );

  if (
    request.status
    !== "pending"
  ) {
    return false;
  }

  const instant =
    Date.parse(
      timestamp,
    );

  if (
    request.timing.notBefore
      !== undefined
    && instant < Date.parse(
      request.timing.notBefore,
    )
  ) {
    return false;
  }

  if (
    request.timing.deadline
      !== undefined
    && instant >= Date.parse(
      request.timing.deadline,
    )
  ) {
    return false;
  }

  return true;
}


/**
 * Return whether this request requires structural discovery.
 */
export function toolRequestRequiresDiscovery(
  request:
    ToolRequest,
): boolean {
  assertToolRequest(
    request,
  );

  return request.target.mode
    === "discovery";
}


/**
 * Validate a request crossing module, transport, queue, or persistence
 * boundaries.
 */
export function assertToolRequest(
  value:
    unknown,
): asserts value is ToolRequest {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST",
      "Tool request must be an ordinary object.",
    );
  }

  if (
    value.type !== TOOL_REQUEST_TYPE
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_TYPE",
      "Tool request has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "toolRequest.id",
  );

  if (
    !isToolRequestStatus(
      value.status,
    )
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_STATUS",
      "Tool request has an unsupported status.",
    );
  }

  validateRequester(
    value.requester,
  );

  validateTarget(
    value.target,
  );

  if (
    !isToolValue(
      value.input,
    )
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_INPUT",
      "Tool request input must be portable.",
    );
  }

  validateRequiredString(
    value.purpose,
    "toolRequest.purpose",
  );

  if (
    !isToolRequestUrgency(
      value.urgency,
    )
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_URGENCY",
      "Tool request has an unsupported urgency.",
    );
  }

  validateTiming(
    value.timing,
  );

  if (
    !isToolConfirmationPreference(
      value.confirmation,
    )
  ) {
    throw requestError(
      "INVALID_TOOL_CONFIRMATION_PREFERENCE",
      "Tool request has an unsupported confirmation preference.",
    );
  }

  if (
    value.parentRequestId
      !== undefined
  ) {
    validateRequiredString(
      value.parentRequestId,
      "toolRequest.parentRequestId",
    );

    if (
      value.parentRequestId
      === value.id
    ) {
      throw requestError(
        "TOOL_REQUEST_SELF_PARENT",
        "Tool request cannot identify itself as its parent.",
      );
    }
  }

  validateStringCollection(
    value.evidenceIds,
    "toolRequest.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "toolRequest.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "toolRequest.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "toolRequest.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.requestedAt,
    "toolRequest.requestedAt",
  );

  validateTimestamp(
    value.updatedAt,
    "toolRequest.updatedAt",
  );

  if (
    Date.parse(
      value.updatedAt,
    ) < Date.parse(
      value.requestedAt,
    )
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_TIME",
      "Tool request updatedAt cannot precede requestedAt.",
    );
  }

  validateTimingAgainstRequestTime(
    value.timing,
    value.requestedAt,
  );

  if (
    value.urgency === "unknown"
    && value.unknowns.length === 0
  ) {
    throw requestError(
      "UNKNOWN_TOOL_REQUEST_WITHOUT_UNKNOWN",
      "Unknown request urgency requires an explicit unknown.",
    );
  }
}


/**
 * Non-throwing request guard.
 */
export function isToolRequest(
  value:
    unknown,
): value is ToolRequest {
  try {
    assertToolRequest(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Vocabulary guards.
 */
export function isToolRequestStatus(
  value:
    unknown,
): value is ToolRequestStatus {
  return includesString(
    TOOL_REQUEST_STATUSES,
    value,
  );
}


export function isToolRequestUrgency(
  value:
    unknown,
): value is ToolRequestUrgency {
  return includesString(
    TOOL_REQUEST_URGENCIES,
    value,
  );
}


export function isToolRequesterKind(
  value:
    unknown,
): value is ToolRequesterKind {
  return includesString(
    TOOL_REQUESTER_KINDS,
    value,
  );
}


export function isToolRequestResolutionMode(
  value:
    unknown,
): value is ToolRequestResolutionMode {
  return includesString(
    TOOL_REQUEST_RESOLUTION_MODES,
    value,
  );
}


export function isToolConfirmationPreference(
  value:
    unknown,
): value is ToolConfirmationPreference {
  return includesString(
    TOOL_CONFIRMATION_PREFERENCES,
    value,
  );
}


/**
 * Input validation.
 */
function validateCreateInput(
  value:
    unknown,
): asserts value is CreateToolRequestInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_INPUT",
      "Tool request input must be an ordinary object.",
    );
  }

  validateRequester(
    value.requester,
  );

  validateTarget(
    value.target,
  );

  if (
    !isToolValue(
      value.input,
    )
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_INPUT",
      "Tool request input must be portable.",
    );
  }

  validateRequiredString(
    value.purpose,
    "toolRequestInput.purpose",
  );

  if (
    value.urgency !== undefined
    && !isToolRequestUrgency(
      value.urgency,
    )
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_URGENCY",
      "Tool request has an unsupported urgency.",
    );
  }

  validateTiming(
    value.timing
    ?? {},
  );

  if (
    value.confirmation !== undefined
    && !isToolConfirmationPreference(
      value.confirmation,
    )
  ) {
    throw requestError(
      "INVALID_TOOL_CONFIRMATION_PREFERENCE",
      "Tool request has an unsupported confirmation preference.",
    );
  }

  if (
    value.parentRequestId
      !== undefined
  ) {
    validateRequiredString(
      value.parentRequestId,
      "toolRequestInput.parentRequestId",
    );
  }

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "toolRequestInput.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds
    ?? [],
    "toolRequestInput.assumptionIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "toolRequestInput.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "toolRequestInput.conflicts",
  );

  if (
    value.urgency === "unknown"
    && (
      value.unknowns
      ?? []
    ).length === 0
  ) {
    throw requestError(
      "UNKNOWN_TOOL_REQUEST_WITHOUT_UNKNOWN",
      "Unknown request urgency requires an explicit unknown.",
    );
  }
}


function validateTransitionInput(
  value:
    unknown,
): asserts value is TransitionToolRequestInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_TRANSITION",
      "Tool request transition must be an ordinary object.",
    );
  }

  if (
    !isToolRequestStatus(
      value.status,
    )
    || value.status === "pending"
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_TRANSITION",
      "Tool request transition requires a terminal status.",
    );
  }

  validateRequiredString(
    value.reason,
    "toolRequestTransition.reason",
  );

  validateStringCollection(
    value.evidenceIds
    ?? [],
    "toolRequestTransition.evidenceIds",
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "toolRequestTransition.unknowns",
  );

  validateStringCollection(
    value.conflicts
    ?? [],
    "toolRequestTransition.conflicts",
  );
}


/**
 * Requester validation.
 */
function validateRequester(
  value:
    unknown,
): asserts value is ToolRequester {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw requestError(
      "INVALID_TOOL_REQUESTER",
      "Tool requester must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "toolRequester.id",
  );

  if (
    !isToolRequesterKind(
      value.kind,
    )
  ) {
    throw requestError(
      "INVALID_TOOL_REQUESTER_KIND",
      "Tool requester has an unsupported kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    "toolRequester.customKind",
  );

  if (
    value.label !== undefined
  ) {
    validateRequiredString(
      value.label,
      "toolRequester.label",
    );
  }

  if (
    value.role !== undefined
  ) {
    validateRequiredString(
      value.role,
      "toolRequester.role",
    );
  }

  validateStringCollection(
    value.unknowns,
    "toolRequester.unknowns",
  );

  if (
    value.kind === "unknown"
    && value.unknowns.length === 0
  ) {
    throw requestError(
      "UNKNOWN_TOOL_REQUESTER_WITHOUT_UNKNOWN",
      "Unknown tool requester requires an explicit unknown.",
    );
  }
}


/**
 * Target validation.
 */
function validateTarget(
  value:
    unknown,
): asserts value is ToolRequestTarget {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_TARGET",
      "Tool request target must be an ordinary object.",
    );
  }

  if (
    !isToolRequestResolutionMode(
      value.mode,
    )
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_RESOLUTION_MODE",
      "Tool request target has an unsupported resolution mode.",
    );
  }

  if (
    value.toolId !== undefined
  ) {
    validateRequiredString(
      value.toolId,
      "toolRequestTarget.toolId",
    );
  }

  if (
    value.toolName !== undefined
  ) {
    validateToolName(
      value.toolName,
    );
  }

  validateCapabilities(
    value.capabilities,
  );

  validateStringCollection(
    value.tags,
    "toolRequestTarget.tags",
  );

  validateBoolean(
    value.requireAllCapabilities,
    "toolRequestTarget.requireAllCapabilities",
  );

  validateBoolean(
    value.requireAllTags,
    "toolRequestTarget.requireAllTags",
  );

  if (
    value.text !== undefined
  ) {
    validateRequiredString(
      value.text,
      "toolRequestTarget.text",
    );
  }

  validateBoolean(
    value.allowMutating,
    "toolRequestTarget.allowMutating",
  );

  if (
    value.mode === "exact-id"
  ) {
    if (
      value.toolId === undefined
      || value.toolName !== undefined
    ) {
      throw requestError(
        "INVALID_TOOL_REQUEST_TARGET",
        "Exact-ID request requires toolId and must not declare toolName.",
      );
    }
  }

  if (
    value.mode === "exact-name"
  ) {
    if (
      value.toolName === undefined
      || value.toolId !== undefined
    ) {
      throw requestError(
        "INVALID_TOOL_REQUEST_TARGET",
        "Exact-name request requires toolName and must not declare toolId.",
      );
    }
  }

  if (
    value.mode === "discovery"
  ) {
    if (
      value.toolId !== undefined
      || value.toolName !== undefined
    ) {
      throw requestError(
        "INVALID_TOOL_REQUEST_TARGET",
        "Discovery request must not identify an exact tool.",
      );
    }

    if (
      value.capabilities.length === 0
      && value.tags.length === 0
      && value.text === undefined
    ) {
      throw requestError(
        "EMPTY_TOOL_DISCOVERY_REQUEST",
        "Discovery request requires capabilities, tags, or lexical text.",
      );
    }
  }
}


/**
 * Timing validation.
 */
function validateTiming(
  value:
    unknown,
): asserts value is ToolRequestTiming {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_TIMING",
      "Tool request timing must be an ordinary object.",
    );
  }

  if (
    value.notBefore !== undefined
  ) {
    validateTimestamp(
      value.notBefore,
      "toolRequestTiming.notBefore",
    );
  }

  if (
    value.deadline !== undefined
  ) {
    validateTimestamp(
      value.deadline,
      "toolRequestTiming.deadline",
    );
  }

  if (
    value.notBefore !== undefined
    && value.deadline !== undefined
    && Date.parse(
      value.deadline,
    ) <= Date.parse(
      value.notBefore,
    )
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_TIME_RANGE",
      "Tool request deadline must follow notBefore.",
    );
  }
}


function validateTimingAgainstRequestTime(
  timing:
    ToolRequestTiming,

  requestedAt:
    string,
): void {
  if (
    timing.deadline !== undefined
    && Date.parse(
      timing.deadline,
    ) <= Date.parse(
      requestedAt,
    )
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_DEADLINE",
      "Tool request deadline must follow requestedAt.",
    );
  }
}


/**
 * Error vocabulary.
 */
export type ToolRequestErrorCode =
  | "INVALID_TOOL_REQUEST"
  | "INVALID_TOOL_REQUEST_TYPE"
  | "INVALID_TOOL_REQUEST_INPUT"
  | "INVALID_TOOL_REQUEST_STATUS"
  | "INVALID_TOOL_REQUEST_URGENCY"
  | "INVALID_TOOL_REQUESTER"
  | "INVALID_TOOL_REQUESTER_KIND"
  | "UNKNOWN_TOOL_REQUESTER_WITHOUT_UNKNOWN"
  | "INVALID_TOOL_REQUEST_TARGET"
  | "INVALID_TOOL_REQUEST_RESOLUTION_MODE"
  | "EMPTY_TOOL_DISCOVERY_REQUEST"
  | "INVALID_TOOL_REQUEST_TIMING"
  | "INVALID_TOOL_REQUEST_TIME_RANGE"
  | "INVALID_TOOL_REQUEST_DEADLINE"
  | "INVALID_TOOL_CONFIRMATION_PREFERENCE"
  | "UNKNOWN_TOOL_REQUEST_WITHOUT_UNKNOWN"
  | "TOOL_REQUEST_SELF_PARENT"
  | "INVALID_TOOL_REQUEST_TRANSITION"
  | "TOOL_REQUEST_ALREADY_TERMINAL"
  | "INVALID_TOOL_REQUEST_ATTRIBUTION"
  | "INVALID_TOOL_REQUEST_RUNTIME"
  | "INVALID_TOOL_REQUEST_TIMESTAMP"
  | "INVALID_TOOL_REQUEST_TIME"
  | "INVALID_TOOL_REQUEST_FIELD"
  | "DUPLICATE_TOOL_REQUEST_VALUE";


export interface ToolRequestErrorOptions {
  readonly code:
    ToolRequestErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical tool-request structural/runtime error.
 */
export class ToolRequestError
  extends Error {

  readonly code:
    ToolRequestErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      ToolRequestErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "ToolRequestError";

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


function requestError(
  code:
    ToolRequestErrorCode,

  message:
    string,

  path?:
    string,
): ToolRequestError {
  return new ToolRequestError({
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
  ToolRequestRuntime
> {
  if (
    !isOrdinaryRecord(
      value,
    )
    || (
      value.now !== undefined
      && typeof value.now !== "function"
    )
    || (
      value.createId !== undefined
      && typeof value.createId !== "function"
    )
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_RUNTIME",
      "Tool request runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      ToolRequestRuntime
    >
    | undefined,
): ToolRequestRuntime {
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
    ToolRequestRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "toolRequest.runtime.createId",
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
    throw requestError(
      "INVALID_TOOL_REQUEST_ATTRIBUTION",
      "Tool request attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "toolRequestAttribution.observerContextId",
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
        "toolRequestAttribution",
      );
    }
  }
}


function freezeAttribution(
  value:
    ReasoningAttribution,
): ReasoningAttribution {
  return Object.freeze({
    ...value,
  });
}


/**
 * Immutable materialization helpers.
 */
function freezeRequester(
  value:
    ToolRequester,
): ToolRequester {
  return deepFreeze({
    ...value,

    unknowns:
      frozenStrings(
        value.unknowns,
      ),
  });
}


function freezeTarget(
  value:
    ToolRequestTarget,
): ToolRequestTarget {
  return deepFreeze({
    ...value,

    capabilities:
      Object.freeze([
        ...value.capabilities,
      ]),

    tags:
      frozenStrings(
        value.tags,
      ),
  });
}


function cloneToolValue(
  value:
    ToolValue,
): ToolValue {
  if (
    value === null
    || typeof value !== "object"
  ) {
    return value;
  }

  if (
    Array.isArray(
      value,
    )
  ) {
    return Object.freeze(
      value.map(
        cloneToolValue,
      ),
    );
  }

  return Object.freeze(
    Object.fromEntries(
      Object.entries(
        value,
      ).map(
        (
          [
            key,
            item,
          ],
        ) => [
          key,
          cloneToolValue(
            item,
          ),
        ],
      ),
    ),
  );
}


/**
 * Shared structural helpers.
 */
function validateCapabilities(
  value:
    unknown,
): asserts value is readonly ToolCapability[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_FIELD",
      "Tool request capabilities must be an array.",
    );
  }

  for (
    const capability
    of value
  ) {
    if (
      !isToolCapability(
        capability,
      )
    ) {
      throw requestError(
        "INVALID_TOOL_REQUEST_FIELD",
        "Tool request contains an unsupported capability.",
      );
    }
  }

  assertUniqueStrings(
    value as readonly string[],
    "toolRequestTarget.capabilities",
  );
}


function validateCustomVocabulary(
  value:
    string,

  customValue:
    unknown,

  path:
    string,
): void {
  if (
    customValue !== undefined
  ) {
    validateStructuralName(
      customValue,
      path,
    );
  }

  if (
    value === "custom"
    && customValue === undefined
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_FIELD",
      `${path} is required for custom vocabulary.`,
      path,
    );
  }

  if (
    value !== "custom"
    && customValue !== undefined
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_FIELD",
      `${path} is permitted only for custom vocabulary.`,
      path,
    );
  }
}


function validateToolName(
  value:
    unknown,
): asserts value is string {
  validateRequiredString(
    value,
    "toolRequestTarget.toolName",
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_FIELD",
      "Requested tool name contains unsupported characters.",
    );
  }
}


function validateStructuralName(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  validateRequiredString(
    value,
    path,
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_FIELD",
      `${path} contains unsupported characters.`,
      path,
    );
  }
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
    throw requestError(
      "INVALID_TOOL_REQUEST_FIELD",
      `${path} must be an array.`,
      path,
    );
  }

  for (
    const item
    of value
  ) {
    validateRequiredString(
      item,
      path,
    );
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
  );
}


function validateBoolean(
  value:
    unknown,

  path:
    string,
): asserts value is boolean {
  if (
    typeof value !== "boolean"
  ) {
    throw requestError(
      "INVALID_TOOL_REQUEST_FIELD",
      `${path} must be boolean.`,
      path,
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
    throw requestError(
      "INVALID_TOOL_REQUEST_FIELD",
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
    throw requestError(
      "INVALID_TOOL_REQUEST_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


function assertUniqueStrings(
  values:
    readonly string[],

  path:
    string,
): void {
  const seen =
    new Set<string>();

  for (
    const value
    of values
  ) {
    if (
      seen.has(
        value,
      )
    ) {
      throw requestError(
        "DUPLICATE_TOOL_REQUEST_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
    );
  }
}


function uniqueStrings<
  T extends string,
>(
  values:
    readonly T[],
): readonly T[] {
  return Object.freeze([
    ...new Set(
      values,
    ),
  ]);
}


function frozenStrings<
  T extends string,
>(
  values:
    readonly T[],
): readonly T[] {
  return Object.freeze([
    ...values,
  ]);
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
