/**
 * NIMMS / Tools
 * Canonical tool registry.
 *
 * A ToolRegistry maintains an explicit, inspectable collection of
 * concrete Tool implementations.
 *
 * It preserves:
 *
 *   - unique tool identity;
 *   - unique callable names;
 *   - deterministic registration order;
 *   - immutable tool definitions;
 *   - explicit enabled and disabled state;
 *   - structural discovery by capability and tags;
 *   - exact lookup by ID or name;
 *   - immutable registry snapshots;
 *   - registry revision.
 *
 * It does NOT:
 *
 *   - authorize tool use;
 *   - select the best tool semantically;
 *   - infer user intent;
 *   - invoke tools;
 *   - validate invocation input;
 *   - enforce confirmation policy;
 *   - rank tools by quality;
 *   - resolve duplicate identities automatically;
 *   - persist registry state;
 *   - discover external tools automatically;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   registered          != authorized
 *   enabled             != appropriate
 *   discoverable        != selected
 *   name match          != semantic match
 *   capability match    != permission
 *   tag match           != relevance proven
 *   registry revision   != tool version
 *   replacement         != compatibility
 *   removed             != implementation destroyed
 */

import type {
  Tool,
  ToolCapability,
  ToolDefinition,
  ToolId,
} from "./tool";

import {
  assertTool,
  assertToolDefinition,
  isToolCapability,
  toolMayMutate,
} from "./tool";


/**
 * Structural discriminators.
 */
export const TOOL_REGISTRY_TYPE =
  "nimms-tool-registry" as const;


export const TOOL_REGISTRY_SNAPSHOT_TYPE =
  "nimms-tool-registry-snapshot" as const;


/**
 * Stable registry identity.
 */
export type ToolRegistryId =
  string;


/**
 * Monotonic registry revision.
 *
 * Registry revision counts successful structural mutations. It is not a
 * tool version and does not establish compatibility between snapshots.
 */
export type ToolRegistryRevision =
  number;


/**
 * Registration lifecycle.
 *
 * Disabled tools remain registered and inspectable but are excluded from
 * enabled-only discovery and lookup.
 */
export const TOOL_REGISTRATION_STATUSES =
  Object.freeze([
    "enabled",
    "disabled",
  ] as const);


export type ToolRegistrationStatus =
  typeof TOOL_REGISTRATION_STATUSES[number];


/**
 * Immutable public registration descriptor.
 *
 * The executable Tool is retained privately by the registry. Snapshots
 * expose definitions and registration metadata only.
 */
export interface ToolRegistration {
  readonly toolId:
    ToolId;

  readonly toolName:
    string;

  readonly status:
    ToolRegistrationStatus;

  readonly definition:
    ToolDefinition;

  readonly registeredAt:
    string;

  readonly updatedAt:
    string;

  readonly registrationOrder:
    number;

  readonly disabledReason?:
    string;
}


/**
 * Tool registration request.
 */
export interface RegisterToolInput {
  readonly tool:
    Tool;

  readonly status?:
    ToolRegistrationStatus;

  readonly disabledReason?:
    string;
}


/**
 * Tool replacement request.
 *
 * Both the existing ID and existing name must identify the same
 * registration. Replacement may update the implementation and
 * definition, but it does not silently rename or re-identify a tool.
 */
export interface ReplaceRegisteredToolInput {
  readonly tool:
    Tool;

  readonly expectedRegistryRevision:
    ToolRegistryRevision;
}


/**
 * Registration-status transition.
 */
export interface SetToolRegistrationStatusInput {
  readonly toolId:
    ToolId;

  readonly status:
    ToolRegistrationStatus;

  readonly reason?:
    string;

  readonly expectedRegistryRevision?:
    ToolRegistryRevision;
}


/**
 * Removal request.
 */
export interface RemoveRegisteredToolInput {
  readonly toolId:
    ToolId;

  readonly expectedRegistryRevision?:
    ToolRegistryRevision;
}


/**
 * Registry query ordering.
 */
export const TOOL_REGISTRY_QUERY_ORDERS =
  Object.freeze([
    "registration-ascending",
    "registration-descending",
    "name-ascending",
    "name-descending",
    "updated-ascending",
    "updated-descending",
  ] as const);


export type ToolRegistryQueryOrder =
  typeof TOOL_REGISTRY_QUERY_ORDERS[number];


/**
 * Structural registry query.
 *
 * Matching is exact and declared-metadata based. The registry does not
 * perform semantic similarity, natural-language ranking, or policy
 * evaluation.
 */
export interface ToolRegistryQuery {
  readonly ids?:
    readonly ToolId[];

  readonly names?:
    readonly string[];

  readonly statuses?:
    readonly ToolRegistrationStatus[];

  readonly capabilities?:
    readonly ToolCapability[];

  /**
   * When true, every requested capability must be declared.
   *
   * When false or omitted, at least one requested capability must match.
   */
  readonly requireAllCapabilities?:
    boolean;

  readonly tags?:
    readonly string[];

  /**
   * When true, every requested tag must be present.
   *
   * When false or omitted, at least one requested tag must match.
   */
  readonly requireAllTags?:
    boolean;

  readonly mutating?:
    boolean;

  /**
   * Case-insensitive lexical search over name, title, description, and
   * tags. This is not semantic retrieval.
   */
  readonly text?:
    string;

  readonly order?:
    ToolRegistryQueryOrder;

  readonly limit?:
    number;
}


/**
 * Registry snapshot.
 */
export interface ToolRegistrySnapshot {
  readonly id:
    ToolRegistryId;

  readonly type:
    typeof TOOL_REGISTRY_SNAPSHOT_TYPE;

  readonly revision:
    ToolRegistryRevision;

  readonly registrations:
    readonly ToolRegistration[];

  readonly createdAt:
    string;

  readonly updatedAt:
    string;
}


/**
 * Runtime.
 */
export interface ToolRegistryRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Construction options.
 */
export interface CreateToolRegistryOptions {
  readonly id?:
    ToolRegistryId;

  readonly tools?:
    readonly RegisterToolInput[];

  readonly runtime?:
    Partial<
      ToolRegistryRuntime
    >;
}


/**
 * Canonical registry boundary.
 */
export interface ToolRegistry {
  readonly id:
    ToolRegistryId;

  readonly type:
    typeof TOOL_REGISTRY_TYPE;

  /**
   * Current registry revision.
   */
  getRevision():
    ToolRegistryRevision;

  /**
   * Register a new unique tool.
   */
  register(
    input:
      RegisterToolInput,
  ):
    ToolRegistration;

  /**
   * Replace the implementation and definition of an existing tool while
   * preserving identity and callable name.
   */
  replace(
    input:
      ReplaceRegisteredToolInput,
  ):
    ToolRegistration;

  /**
   * Enable or disable a registered tool.
   */
  setStatus(
    input:
      SetToolRegistrationStatusInput,
  ):
    ToolRegistration;

  /**
   * Remove a tool from this registry.
   */
  remove(
    input:
      RemoveRegisteredToolInput,
  ):
    boolean;

  /**
   * Return a tool by exact stable identity.
   *
   * Disabled tools are returned only when includeDisabled is true.
   */
  getById(
    toolId:
      ToolId,

    includeDisabled?:
      boolean,
  ):
    Tool
    | undefined;

  /**
   * Return a tool by exact callable name.
   *
   * Disabled tools are returned only when includeDisabled is true.
   */
  getByName(
    toolName:
      string,

    includeDisabled?:
      boolean,
  ):
    Tool
    | undefined;

  /**
   * Return one immutable registration descriptor.
   */
  getRegistration(
    toolId:
      ToolId,
  ):
    ToolRegistration
    | undefined;

  /**
   * Structurally discover registered tools.
   */
  query(
    query?:
      ToolRegistryQuery,
  ):
    readonly ToolRegistration[];

  /**
   * Return immutable registry metadata.
   */
  snapshot():
    ToolRegistrySnapshot;
}


/**
 * Internal executable registration.
 */
interface RegisteredTool {
  readonly tool:
    Tool;

  readonly registration:
    ToolRegistration;
}


/**
 * Create the canonical tool registry.
 */
export function createToolRegistry(
  options:
    CreateToolRegistryOptions = {},
): ToolRegistry {
  validateOptions(
    options,
  );

  const runtime =
    createRuntime(
      options.runtime,
    );

  const id =
    options.id
    ?? createRuntimeId(
      runtime,
      "tool_registry",
    );

  const createdAt =
    runtime.now();

  validateTimestamp(
    createdAt,
    "toolRegistry.createdAt",
  );

  const registrationsById =
    new Map<
      ToolId,
      RegisteredTool
    >();

  const toolIdByName =
    new Map<
      string,
      ToolId
    >();

  let revision:
    ToolRegistryRevision =
    0;

  let nextRegistrationOrder =
    0;

  let updatedAt =
    createdAt;

  const requireExpectedRevision =
    (
      expected:
        ToolRegistryRevision
        | undefined,
    ):
      void => {
      if (
        expected === undefined
      ) {
        return;
      }

      validateNonNegativeInteger(
        expected,
        "expectedRegistryRevision",
      );

      if (
        expected !== revision
      ) {
        throw registryError(
          "TOOL_REGISTRY_REVISION_CONFLICT",
          `Expected registry revision ${expected}, but current revision is ${revision}.`,
        );
      }
    };

  const markMutated =
    ():
      string => {
      const timestamp =
        runtime.now();

      validateTimestamp(
        timestamp,
        "toolRegistry.updatedAt",
      );

      if (
        Date.parse(
          timestamp,
        ) < Date.parse(
          updatedAt,
        )
      ) {
        throw registryError(
          "INVALID_TOOL_REGISTRY_TIME",
          "Registry runtime returned a timestamp preceding the prior update.",
        );
      }

      revision +=
        1;

      updatedAt =
        timestamp;

      return timestamp;
    };

  const registry:
    ToolRegistry = {
      id,

      type:
        TOOL_REGISTRY_TYPE,

      getRevision():
        ToolRegistryRevision {
        return revision;
      },

      register(
        input:
          RegisterToolInput,
      ): ToolRegistration {
        validateRegisterInput(
          input,
        );

        const definition =
          input.tool.definition;

        if (
          registrationsById.has(
            definition.id,
          )
        ) {
          throw registryError(
            "DUPLICATE_TOOL_ID",
            `Tool ID ${definition.id} is already registered.`,
          );
        }

        if (
          toolIdByName.has(
            definition.name,
          )
        ) {
          throw registryError(
            "DUPLICATE_TOOL_NAME",
            `Tool name ${definition.name} is already registered.`,
          );
        }

        const status =
          input.status
          ?? "enabled";

        validateDisabledReason(
          status,
          input.disabledReason,
        );

        const timestamp =
          markMutated();

        const registration =
          createRegistration({
            tool:
              input.tool,

            status,

            registeredAt:
              timestamp,

            updatedAt:
              timestamp,

            registrationOrder:
              nextRegistrationOrder,

            ...(input.disabledReason !== undefined
              ? { disabledReason: input.disabledReason }
              : {}),
          });

        nextRegistrationOrder +=
          1;

        registrationsById.set(
          definition.id,
          Object.freeze({
            tool:
              input.tool,

            registration,
          }),
        );

        toolIdByName.set(
          definition.name,
          definition.id,
        );

        return registration;
      },

      replace(
        input:
          ReplaceRegisteredToolInput,
      ): ToolRegistration {
        validateReplaceInput(
          input,
        );

        requireExpectedRevision(
          input.expectedRegistryRevision,
        );

        const definition =
          input.tool.definition;

        const current =
          registrationsById.get(
            definition.id,
          );

        if (
          current === undefined
        ) {
          throw registryError(
            "TOOL_NOT_REGISTERED",
            `Tool ID ${definition.id} is not registered.`,
          );
        }

        if (
          current.registration.toolName
          !== definition.name
        ) {
          throw registryError(
            "TOOL_IDENTITY_CHANGE_NOT_ALLOWED",
            "Replacing a registered tool cannot change its callable name.",
          );
        }

        const nameOwner =
          toolIdByName.get(
            definition.name,
          );

        if (
          nameOwner !== undefined
          && nameOwner !== definition.id
        ) {
          throw registryError(
            "DUPLICATE_TOOL_NAME",
            `Tool name ${definition.name} belongs to another registration.`,
          );
        }

        const timestamp =
          markMutated();

        const registration =
          createRegistration({
            tool:
              input.tool,

            status:
              current.registration.status,

            registeredAt:
              current.registration
                .registeredAt,

            updatedAt:
              timestamp,

            registrationOrder:
              current.registration
                .registrationOrder,

            ...(current.registration.disabledReason !== undefined
              ? { disabledReason: current.registration.disabledReason }
              : {}),
          });

        registrationsById.set(
          definition.id,
          Object.freeze({
            tool:
              input.tool,

            registration,
          }),
        );

        return registration;
      },

      setStatus(
        input:
          SetToolRegistrationStatusInput,
      ): ToolRegistration {
        validateSetStatusInput(
          input,
        );

        requireExpectedRevision(
          input.expectedRegistryRevision,
        );

        const current =
          registrationsById.get(
            input.toolId,
          );

        if (
          current === undefined
        ) {
          throw registryError(
            "TOOL_NOT_REGISTERED",
            `Tool ID ${input.toolId} is not registered.`,
          );
        }

        validateDisabledReason(
          input.status,
          input.reason,
        );

        if (
          current.registration.status
            === input.status
          && (
            input.status === "enabled"
            || current.registration
              .disabledReason
              === input.reason
          )
        ) {
          return current.registration;
        }

        const timestamp =
          markMutated();

        const registration =
          createRegistration({
            tool:
              current.tool,

            status:
              input.status,

            registeredAt:
              current.registration
                .registeredAt,

            updatedAt:
              timestamp,

            registrationOrder:
              current.registration
                .registrationOrder,

              ...(input.status === "disabled" && input.reason !== undefined
                ? { disabledReason: input.reason }
                : {}),
          });

        registrationsById.set(
          input.toolId,
          Object.freeze({
            tool:
              current.tool,

            registration,
          }),
        );

        return registration;
      },

      remove(
        input:
          RemoveRegisteredToolInput,
      ): boolean {
        validateRemoveInput(
          input,
        );

        requireExpectedRevision(
          input.expectedRegistryRevision,
        );

        const current =
          registrationsById.get(
            input.toolId,
          );

        if (
          current === undefined
        ) {
          return false;
        }

        markMutated();

        registrationsById.delete(
          input.toolId,
        );

        toolIdByName.delete(
          current.registration
            .toolName,
        );

        return true;
      },

      getById(
        toolId:
          ToolId,

        includeDisabled:
          boolean = false,
      ): Tool
        | undefined {
        validateRequiredString(
          toolId,
          "toolId",
        );

        validateBoolean(
          includeDisabled,
          "includeDisabled",
        );

        const registered =
          registrationsById.get(
            toolId,
          );

        if (
          registered === undefined
          || (
            !includeDisabled
            && registered.registration
              .status !== "enabled"
          )
        ) {
          return undefined;
        }

        return registered.tool;
      },

      getByName(
        toolName:
          string,

        includeDisabled:
          boolean = false,
      ): Tool
        | undefined {
        validateToolName(
          toolName,
        );

        validateBoolean(
          includeDisabled,
          "includeDisabled",
        );

        const toolId =
          toolIdByName.get(
            toolName,
          );

        return toolId === undefined
          ? undefined
          : registry.getById(
              toolId,
              includeDisabled,
            );
      },

      getRegistration(
        toolId:
          ToolId,
      ): ToolRegistration
        | undefined {
        validateRequiredString(
          toolId,
          "toolId",
        );

        return registrationsById
          .get(
            toolId,
          )
          ?.registration;
      },

      query(
        query:
          ToolRegistryQuery = {},
      ): readonly ToolRegistration[] {
        validateQuery(
          query,
        );

        const order =
          query.order
          ?? "registration-ascending";

        const matches =
          [...registrationsById.values()]
            .map(
              registered =>
                registered.registration,
            )
            .filter(
              registration =>
                registrationMatchesQuery(
                  registration,
                  query,
                ),
            )
            .sort(
              (
                left,
                right,
              ) =>
                compareRegistrations(
                  left,
                  right,
                  order,
                ),
            );

        const limited =
          query.limit === undefined
            ? matches
            : matches.slice(
                0,
                query.limit,
              );

        return Object.freeze([
          ...limited,
        ]);
      },

      snapshot():
        ToolRegistrySnapshot {
        const snapshot:
          ToolRegistrySnapshot = {
          id,

          type:
            TOOL_REGISTRY_SNAPSHOT_TYPE,

          revision,

          registrations:
            registry.query({
              order:
                "registration-ascending",
            }),

          createdAt,

          updatedAt,
        };

        assertToolRegistrySnapshot(
          snapshot,
        );

        return deepFreeze(
          snapshot,
        );
      },
    };

  const frozenRegistry =
    Object.freeze(
      registry,
    );

  for (
    const input
    of options.tools
    ?? []
  ) {
    frozenRegistry.register(
      input,
    );
  }

  assertToolRegistry(
    frozenRegistry,
  );

  return frozenRegistry;
}


/**
 * Validate a registry crossing module or test boundaries.
 */
export function assertToolRegistry(
  value:
    unknown,
): asserts value is ToolRegistry {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRY",
      "Tool registry must be an ordinary object.",
    );
  }

  if (
    value.type !== TOOL_REGISTRY_TYPE
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRY_TYPE",
      "Tool registry has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "toolRegistry.id",
  );

  for (
    const operation
    of [
      "getRevision",
      "register",
      "replace",
      "setStatus",
      "remove",
      "getById",
      "getByName",
      "getRegistration",
      "query",
      "snapshot",
    ] as const
  ) {
    if (
      typeof value[
        operation
      ] !== "function"
    ) {
      throw registryError(
        "INVALID_TOOL_REGISTRY",
        `toolRegistry.${operation} must be a function.`,
      );
    }
  }
}


/**
 * Non-throwing registry guard.
 */
export function isToolRegistry(
  value:
    unknown,
): value is ToolRegistry {
  try {
    assertToolRegistry(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate a public registration descriptor.
 */
export function assertToolRegistration(
  value:
    unknown,
): asserts value is ToolRegistration {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRATION",
      "Tool registration must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.toolId,
    "toolRegistration.toolId",
  );

  validateToolName(
    value.toolName,
  );

  if (
    !isToolRegistrationStatus(
      value.status,
    )
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRATION_STATUS",
      "Tool registration has an unsupported status.",
    );
  }

  assertToolDefinition(
    value.definition,
  );

  if (
    value.definition.id
      !== value.toolId
    || value.definition.name
      !== value.toolName
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRATION_IDENTITY",
      "Tool registration identity does not match its definition.",
    );
  }

  validateTimestamp(
    value.registeredAt,
    "toolRegistration.registeredAt",
  );

  validateTimestamp(
    value.updatedAt,
    "toolRegistration.updatedAt",
  );

  if (
    Date.parse(
      value.updatedAt,
    ) < Date.parse(
      value.registeredAt,
    )
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRY_TIME",
      "Tool registration updatedAt cannot precede registeredAt.",
    );
  }

  validateNonNegativeInteger(
    value.registrationOrder,
    "toolRegistration.registrationOrder",
  );

  validateDisabledReason(
    value.status,
    value.disabledReason,
  );
}


/**
 * Non-throwing registration guard.
 */
export function isToolRegistration(
  value:
    unknown,
): value is ToolRegistration {
  try {
    assertToolRegistration(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate an immutable registry snapshot.
 */
export function assertToolRegistrySnapshot(
  value:
    unknown,
): asserts value is ToolRegistrySnapshot {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRY_SNAPSHOT",
      "Tool registry snapshot must be an ordinary object.",
    );
  }

  if (
    value.type
    !== TOOL_REGISTRY_SNAPSHOT_TYPE
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRY_SNAPSHOT_TYPE",
      "Tool registry snapshot has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "toolRegistrySnapshot.id",
  );

  validateNonNegativeInteger(
    value.revision,
    "toolRegistrySnapshot.revision",
  );

  if (
    !Array.isArray(
      value.registrations,
    )
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRY_SNAPSHOT",
      "Tool registry snapshot registrations must be an array.",
    );
  }

  const ids:
    string[] =
    [];

  const names:
    string[] =
    [];

  const orders:
    number[] =
    [];

  for (
    const registration
    of value.registrations
  ) {
    assertToolRegistration(
      registration,
    );

    ids.push(
      registration.toolId,
    );

    names.push(
      registration.toolName,
    );

    orders.push(
      registration.registrationOrder,
    );
  }

  assertUniqueStrings(
    ids,
    "toolRegistrySnapshot.toolIds",
  );

  assertUniqueStrings(
    names,
    "toolRegistrySnapshot.toolNames",
  );

  assertUniqueNumbers(
    orders,
    "toolRegistrySnapshot.registrationOrders",
  );

  validateTimestamp(
    value.createdAt,
    "toolRegistrySnapshot.createdAt",
  );

  validateTimestamp(
    value.updatedAt,
    "toolRegistrySnapshot.updatedAt",
  );

  if (
    Date.parse(
      value.updatedAt,
    ) < Date.parse(
      value.createdAt,
    )
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRY_TIME",
      "Tool registry snapshot updatedAt cannot precede createdAt.",
    );
  }
}


/**
 * Non-throwing snapshot guard.
 */
export function isToolRegistrySnapshot(
  value:
    unknown,
): value is ToolRegistrySnapshot {
  try {
    assertToolRegistrySnapshot(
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
export function isToolRegistrationStatus(
  value:
    unknown,
): value is ToolRegistrationStatus {
  return includesString(
    TOOL_REGISTRATION_STATUSES,
    value,
  );
}


export function isToolRegistryQueryOrder(
  value:
    unknown,
): value is ToolRegistryQueryOrder {
  return includesString(
    TOOL_REGISTRY_QUERY_ORDERS,
    value,
  );
}


/**
 * Return whether a registration is currently enabled.
 */
export function isToolRegistrationEnabled(
  value:
    ToolRegistration,
): boolean {
  assertToolRegistration(
    value,
  );

  return value.status === "enabled";
}


/**
 * Return whether a registration declares one capability.
 */
export function registrationHasCapability(
  value:
    ToolRegistration,

  capability:
    ToolCapability,
): boolean {
  assertToolRegistration(
    value,
  );

  if (
    !isToolCapability(
      capability,
    )
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRY_CAPABILITY",
      "Tool registry capability is unsupported.",
    );
  }

  return value.definition
    .capabilities
    .includes(
      capability,
    );
}


/**
 * Materialize an immutable registration descriptor.
 */
function createRegistration(
  input:
    {
      readonly tool:
        Tool;

      readonly status:
        ToolRegistrationStatus;

      readonly registeredAt:
        string;

      readonly updatedAt:
        string;

      readonly registrationOrder:
        number;

      readonly disabledReason?:
        string;
    },
): ToolRegistration {
  const definition =
    input.tool.definition;

  const registration:
    ToolRegistration = {
    toolId:
      definition.id,

    toolName:
      definition.name,

    status:
      input.status,

    definition,

    registeredAt:
      input.registeredAt,

    updatedAt:
      input.updatedAt,

    registrationOrder:
      input.registrationOrder,

    ...(input.disabledReason
      !== undefined
      ? {
          disabledReason:
            input.disabledReason,
        }
      : {}),
  };

  assertToolRegistration(
    registration,
  );

  return deepFreeze(
    registration,
  );
}


/**
 * Structural query matching.
 */
function registrationMatchesQuery(
  registration:
    ToolRegistration,

  query:
    ToolRegistryQuery,
): boolean {
  if (
    query.ids !== undefined
    && query.ids.length > 0
    && !query.ids.includes(
      registration.toolId,
    )
  ) {
    return false;
  }

  if (
    query.names !== undefined
    && query.names.length > 0
    && !query.names.includes(
      registration.toolName,
    )
  ) {
    return false;
  }

  if (
    query.statuses !== undefined
    && query.statuses.length > 0
    && !query.statuses.includes(
      registration.status,
    )
  ) {
    return false;
  }

  if (
    query.capabilities !== undefined
    && query.capabilities.length > 0
  ) {
    const matches =
      query.capabilities.map(
        capability =>
          registration.definition
            .capabilities
            .includes(
              capability,
            ),
      );

    if (
      query.requireAllCapabilities
        ? !matches.every(
            Boolean,
          )
        : !matches.some(
            Boolean,
          )
    ) {
      return false;
    }
  }

  if (
    query.tags !== undefined
    && query.tags.length > 0
  ) {
    const matches =
      query.tags.map(
        tag =>
          registration.definition
            .tags
            .includes(
              tag,
            ),
      );

    if (
      query.requireAllTags
        ? !matches.every(
            Boolean,
          )
        : !matches.some(
            Boolean,
          )
    ) {
      return false;
    }
  }

  if (
    query.mutating !== undefined
    && toolMayMutate(
      registration.definition,
    ) !== query.mutating
  ) {
    return false;
  }

  if (
    query.text !== undefined
  ) {
    const needle =
      query.text
        .trim()
        .toLowerCase();

    const searchable =
      [
        registration.toolName,
        registration.definition.title,
        registration.definition.description,
        ...registration.definition.tags,
      ]
        .join(
          "\n",
        )
        .toLowerCase();

    if (
      !searchable.includes(
        needle,
      )
    ) {
      return false;
    }
  }

  return true;
}


/**
 * Deterministic registry ordering.
 */
function compareRegistrations(
  left:
    ToolRegistration,

  right:
    ToolRegistration,

  order:
    ToolRegistryQueryOrder,
): number {
  const descending =
    order.endsWith(
      "-descending",
    );

  let comparison:
    number;

  if (
    order.startsWith(
      "registration-",
    )
  ) {
    comparison =
      left.registrationOrder
      - right.registrationOrder;
  } else if (
    order.startsWith(
      "name-",
    )
  ) {
    comparison =
      left.toolName.localeCompare(
        right.toolName,
      );
  } else {
    comparison =
      Date.parse(
        left.updatedAt,
      )
      - Date.parse(
          right.updatedAt,
        );
  }

  if (
    comparison === 0
  ) {
    comparison =
      left.registrationOrder
      - right.registrationOrder;
  }

  return descending
    ? -comparison
    : comparison;
}


/**
 * Construction validation.
 */
function validateOptions(
  value:
    unknown,
): asserts value is CreateToolRegistryOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRY_OPTIONS",
      "Tool registry options must be an ordinary object.",
    );
  }

  if (
    value.id !== undefined
  ) {
    validateRequiredString(
      value.id,
      "toolRegistry.id",
    );
  }

  if (
    value.tools !== undefined
  ) {
    if (
      !Array.isArray(
        value.tools,
      )
    ) {
      throw registryError(
        "INVALID_TOOL_REGISTRY_OPTIONS",
        "Initial tool registrations must be an array.",
      );
    }

    for (
      const input
      of value.tools
    ) {
      validateRegisterInput(
        input,
      );
    }
  }

  if (
    value.runtime !== undefined
  ) {
    validateRuntimeInput(
      value.runtime,
    );
  }
}


function validateRegisterInput(
  value:
    unknown,
): asserts value is RegisterToolInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRATION_INPUT",
      "Tool registration input must be an ordinary object.",
    );
  }

  assertTool(
    value.tool,
  );

  const status =
    value.status
    ?? "enabled";

  if (
    !isToolRegistrationStatus(
      status,
    )
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRATION_STATUS",
      "Tool registration has an unsupported status.",
    );
  }

  validateDisabledReason(
    status,
    value.disabledReason,
  );
}


function validateReplaceInput(
  value:
    unknown,
): asserts value is ReplaceRegisteredToolInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRATION_INPUT",
      "Tool replacement input must be an ordinary object.",
    );
  }

  assertTool(
    value.tool,
  );

  validateNonNegativeInteger(
    value.expectedRegistryRevision,
    "replaceTool.expectedRegistryRevision",
  );
}


function validateSetStatusInput(
  value:
    unknown,
): asserts value is SetToolRegistrationStatusInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRATION_INPUT",
      "Tool status input must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.toolId,
    "toolStatus.toolId",
  );

  if (
    !isToolRegistrationStatus(
      value.status,
    )
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRATION_STATUS",
      "Tool status is unsupported.",
    );
  }

  validateDisabledReason(
    value.status,
    value.reason,
  );

  if (
    value.expectedRegistryRevision
    !== undefined
  ) {
    validateNonNegativeInteger(
      value.expectedRegistryRevision,
      "toolStatus.expectedRegistryRevision",
    );
  }
}


function validateRemoveInput(
  value:
    unknown,
): asserts value is RemoveRegisteredToolInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRATION_INPUT",
      "Tool removal input must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.toolId,
    "removeTool.toolId",
  );

  if (
    value.expectedRegistryRevision
    !== undefined
  ) {
    validateNonNegativeInteger(
      value.expectedRegistryRevision,
      "removeTool.expectedRegistryRevision",
    );
  }
}


/**
 * Query validation.
 */
function validateQuery(
  value:
    unknown,
): asserts value is ToolRegistryQuery {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRY_QUERY",
      "Tool registry query must be an ordinary object.",
    );
  }

  validateStringCollection(
    value.ids
    ?? [],
    "toolRegistryQuery.ids",
  );

  if (
    value.names !== undefined
  ) {
    if (
      !Array.isArray(
        value.names,
      )
    ) {
      throw registryError(
        "INVALID_TOOL_REGISTRY_QUERY",
        "Tool registry names must be an array.",
      );
    }

    for (
      const name
      of value.names
    ) {
      validateToolName(
        name,
      );
    }

    assertUniqueStrings(
      value.names,
      "toolRegistryQuery.names",
    );
  }

  if (
    value.statuses !== undefined
  ) {
    validateVocabularyCollection(
      value.statuses,
      isToolRegistrationStatus,
      "toolRegistryQuery.statuses",
    );
  }

  if (
    value.capabilities !== undefined
  ) {
    validateVocabularyCollection(
      value.capabilities,
      isToolCapability,
      "toolRegistryQuery.capabilities",
    );
  }

  if (
    value.requireAllCapabilities
    !== undefined
  ) {
    validateBoolean(
      value.requireAllCapabilities,
      "toolRegistryQuery.requireAllCapabilities",
    );
  }

  validateStringCollection(
    value.tags
    ?? [],
    "toolRegistryQuery.tags",
  );

  if (
    value.requireAllTags !== undefined
  ) {
    validateBoolean(
      value.requireAllTags,
      "toolRegistryQuery.requireAllTags",
    );
  }

  if (
    value.mutating !== undefined
  ) {
    validateBoolean(
      value.mutating,
      "toolRegistryQuery.mutating",
    );
  }

  if (
    value.text !== undefined
  ) {
    validateRequiredString(
      value.text,
      "toolRegistryQuery.text",
    );
  }

  if (
    value.order !== undefined
    && !isToolRegistryQueryOrder(
      value.order,
    )
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRY_QUERY_ORDER",
      "Tool registry query has an unsupported order.",
    );
  }

  if (
    value.limit !== undefined
  ) {
    validatePositiveInteger(
      value.limit,
      "toolRegistryQuery.limit",
    );
  }
}


/**
 * Registration-state validation.
 */
function validateDisabledReason(
  status:
    ToolRegistrationStatus,

  reason:
    unknown,
): void {
  if (
    reason !== undefined
  ) {
    validateRequiredString(
      reason,
      "toolRegistration.disabledReason",
    );
  }

  if (
    status === "disabled"
    && reason === undefined
  ) {
    throw registryError(
      "DISABLED_TOOL_WITHOUT_REASON",
      "Disabled tool registration requires a reason.",
    );
  }

  if (
    status === "enabled"
    && reason !== undefined
  ) {
    throw registryError(
      "ENABLED_TOOL_WITH_DISABLED_REASON",
      "Enabled tool registration cannot declare a disabled reason.",
    );
  }
}


/**
 * Error vocabulary.
 */
export type ToolRegistryErrorCode =
  | "INVALID_TOOL_REGISTRY_OPTIONS"
  | "INVALID_TOOL_REGISTRY"
  | "INVALID_TOOL_REGISTRY_TYPE"
  | "INVALID_TOOL_REGISTRATION_INPUT"
  | "INVALID_TOOL_REGISTRATION"
  | "INVALID_TOOL_REGISTRATION_STATUS"
  | "INVALID_TOOL_REGISTRATION_IDENTITY"
  | "INVALID_TOOL_REGISTRY_SNAPSHOT"
  | "INVALID_TOOL_REGISTRY_SNAPSHOT_TYPE"
  | "INVALID_TOOL_REGISTRY_QUERY"
  | "INVALID_TOOL_REGISTRY_QUERY_ORDER"
  | "INVALID_TOOL_REGISTRY_CAPABILITY"
  | "INVALID_TOOL_REGISTRY_TIME"
  | "DUPLICATE_TOOL_ID"
  | "DUPLICATE_TOOL_NAME"
  | "TOOL_NOT_REGISTERED"
  | "TOOL_IDENTITY_CHANGE_NOT_ALLOWED"
  | "TOOL_REGISTRY_REVISION_CONFLICT"
  | "DISABLED_TOOL_WITHOUT_REASON"
  | "ENABLED_TOOL_WITH_DISABLED_REASON"
  | "INVALID_TOOL_REGISTRY_RUNTIME"
  | "INVALID_TOOL_REGISTRY_TIMESTAMP"
  | "INVALID_TOOL_REGISTRY_NUMBER"
  | "INVALID_TOOL_REGISTRY_FIELD"
  | "DUPLICATE_TOOL_REGISTRY_VALUE";


export interface ToolRegistryErrorOptions {
  readonly code:
    ToolRegistryErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical registry structural/runtime failure.
 */
export class ToolRegistryError
  extends Error {

  readonly code:
    ToolRegistryErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      ToolRegistryErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "ToolRegistryError";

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


function registryError(
  code:
    ToolRegistryErrorCode,

  message:
    string,

  path?:
    string,
): ToolRegistryError {
  return new ToolRegistryError({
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
  ToolRegistryRuntime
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
    throw registryError(
      "INVALID_TOOL_REGISTRY_RUNTIME",
      "Tool registry runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      ToolRegistryRuntime
    >
    | undefined,
): ToolRegistryRuntime {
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
    ToolRegistryRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "toolRegistry.runtime.createId",
  );

  return id;
}


/**
 * Shared structural helpers.
 */
function validateVocabularyCollection<
  T extends string,
>(
  value:
    unknown,

  guard:
    (
      item:
        unknown,
    ) => item is T,

  path:
    string,
): void {
  if (
    !Array.isArray(
      value,
    )
    || value.some(
      item =>
        !guard(
          item,
        ),
    )
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRY_QUERY",
      `${path} contains unsupported values.`,
    );
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
  );
}


function validateToolName(
  value:
    unknown,
): asserts value is string {
  validateRequiredString(
    value,
    "toolName",
  );

  if (
    !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(
      value,
    )
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRY_FIELD",
      "Tool name contains unsupported characters.",
      "toolName",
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
    throw registryError(
      "INVALID_TOOL_REGISTRY_FIELD",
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
    throw registryError(
      "INVALID_TOOL_REGISTRY_FIELD",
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
    throw registryError(
      "INVALID_TOOL_REGISTRY_FIELD",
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
    throw registryError(
      "INVALID_TOOL_REGISTRY_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


function validatePositiveInteger(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isSafeInteger(
      value,
    )
    || value < 1
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRY_NUMBER",
      `${path} must be a positive safe integer.`,
      path,
    );
  }
}


function validateNonNegativeInteger(
  value:
    unknown,

  path:
    string,
): asserts value is number {
  if (
    typeof value !== "number"
    || !Number.isSafeInteger(
      value,
    )
    || value < 0
  ) {
    throw registryError(
      "INVALID_TOOL_REGISTRY_NUMBER",
      `${path} must be a non-negative safe integer.`,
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
      throw registryError(
        "DUPLICATE_TOOL_REGISTRY_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
    );
  }
}


function assertUniqueNumbers(
  values:
    readonly number[],

  path:
    string,
): void {
  const seen =
    new Set<number>();

  for (
    const value
    of values
  ) {
    if (
      seen.has(
        value,
      )
    ) {
      throw registryError(
        "DUPLICATE_TOOL_REGISTRY_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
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
