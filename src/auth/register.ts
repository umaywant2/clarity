/**
 * NIMMS / Auth
 * Canonical principal-registration boundary.
 *
 * Registration records explicitly known principals and their declared
 * authorization metadata before authentication, token validation, or
 * authorization evaluation.
 *
 * It preserves:
 *
 *   - stable principal identity;
 *   - explicit principal kind;
 *   - declared roles;
 *   - declared portable claims;
 *   - enabled and disabled lifecycle state;
 *   - deterministic registration order;
 *   - immutable registration records;
 *   - optimistic registry revision checks;
 *   - explicit unknowns;
 *   - registration timestamps.
 *
 * It does NOT:
 *
 *   - authenticate principals;
 *   - verify credentials;
 *   - issue tokens;
 *   - verify tokens;
 *   - interpret scopes;
 *   - verify claims;
 *   - infer roles;
 *   - authorize actions;
 *   - establish identity ownership;
 *   - prove that a registered principal is present;
 *   - persist registration state;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   registered principal     != authenticated principal
 *   registered identity      != identity ownership proven
 *   enabled registration     != active session
 *   role declared            != role verified
 *   claim recorded           != claim verified
 *   registration present     != authorization granted
 *   registration revision    != principal version
 *   registration removed     != identity destroyed
 */

import type {
  AuthorizationPrincipal,
  AuthorizationPrincipalKind,
} from "./authorize";

import {
  isAuthorizationPrincipalKind,
} from "./authorize";

import type {
  ToolValue,
} from "../tools/tool";

import {
  isToolValue,
} from "../tools/tool";


/**
 * Structural discriminators.
 */
export const AUTH_REGISTRY_TYPE =
  "nimms-auth-registry" as const;


export const AUTH_REGISTRATION_TYPE =
  "nimms-auth-registration" as const;


export const AUTH_REGISTRY_SNAPSHOT_TYPE =
  "nimms-auth-registry-snapshot" as const;


/**
 * Stable registry identity.
 */
export type AuthRegistryId =
  string;


/**
 * Monotonic structural revision.
 *
 * Revision counts successful registry mutations. It is not a principal
 * version or credential version.
 */
export type AuthRegistryRevision =
  number;


/**
 * Registration lifecycle.
 */
export const AUTH_REGISTRATION_STATUSES =
  Object.freeze([
    "enabled",
    "disabled",
  ] as const);


export type AuthRegistrationStatus =
  typeof AUTH_REGISTRATION_STATUSES[number];


/**
 * Canonical immutable principal registration.
 */
export interface AuthRegistration {
  readonly type:
    typeof AUTH_REGISTRATION_TYPE;

  readonly principalId:
    string;

  readonly kind:
    AuthorizationPrincipalKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly displayName?:
    string;

  /**
   * Roles are declarations supplied to the registry.
   *
   * Registration does not verify that the principal is entitled to them.
   */
  readonly roles:
    readonly string[];

  /**
   * Claims are portable declarations.
   *
   * Registration does not verify their provenance or truth.
   */
  readonly claims:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

  readonly status:
    AuthRegistrationStatus;

  readonly disabledReason?:
    string;

  readonly unknowns:
    readonly string[];

  readonly registeredAt:
    string;

  readonly updatedAt:
    string;

  readonly registrationOrder:
    number;
}


/**
 * Principal-registration input.
 */
export interface RegisterPrincipalInput {
  readonly principalId:
    string;

  readonly kind:
    AuthorizationPrincipalKind;

  readonly customKind?:
    string;

  readonly displayName?:
    string;

  readonly roles?:
    readonly string[];

  readonly claims?:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

  readonly status?:
    AuthRegistrationStatus;

  readonly disabledReason?:
    string;

  readonly unknowns?:
    readonly string[];
}


/**
 * Explicit replacement.
 *
 * principalId remains immutable through replacement.
 */
export interface ReplacePrincipalRegistrationInput {
  readonly principalId:
    string;

  readonly kind:
    AuthorizationPrincipalKind;

  readonly customKind?:
    string;

  readonly displayName?:
    string;

  readonly roles:
    readonly string[];

  readonly claims:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

  readonly unknowns:
    readonly string[];

  readonly expectedRegistryRevision:
    AuthRegistryRevision;
}


/**
 * Registration-status transition.
 */
export interface SetPrincipalRegistrationStatusInput {
  readonly principalId:
    string;

  readonly status:
    AuthRegistrationStatus;

  readonly reason?:
    string;

  readonly expectedRegistryRevision?:
    AuthRegistryRevision;
}


/**
 * Removal request.
 */
export interface RemovePrincipalRegistrationInput {
  readonly principalId:
    string;

  readonly expectedRegistryRevision?:
    AuthRegistryRevision;
}


/**
 * Structural registry query.
 */
export interface AuthRegistryQuery {
  readonly principalIds?:
    readonly string[];

  readonly kinds?:
    readonly AuthorizationPrincipalKind[];

  readonly statuses?:
    readonly AuthRegistrationStatus[];

  readonly roles?:
    readonly string[];

  /**
   * When true, every requested role must be declared.
   *
   * When false or omitted, at least one requested role must match.
   */
  readonly requireAllRoles?:
    boolean;

  /**
   * Case-insensitive lexical search over principal ID and display name.
   *
   * This is not identity resolution.
   */
  readonly text?:
    string;
}


/**
 * Immutable registry snapshot.
 */
export interface AuthRegistrySnapshot {
  readonly type:
    typeof AUTH_REGISTRY_SNAPSHOT_TYPE;

  readonly id:
    AuthRegistryId;

  readonly revision:
    AuthRegistryRevision;

  readonly registrations:
    readonly AuthRegistration[];

  readonly createdAt:
    string;

  readonly updatedAt:
    string;
}


/**
 * Runtime.
 */
export interface AuthRegistryRuntime {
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
export interface CreateAuthRegistryOptions {
  readonly id?:
    AuthRegistryId;

  readonly registrations?:
    readonly RegisterPrincipalInput[];

  readonly runtime?:
    Partial<
      AuthRegistryRuntime
    >;
}


/**
 * Public registration boundary.
 */
export interface AuthRegistry {
  readonly id:
    AuthRegistryId;

  readonly type:
    typeof AUTH_REGISTRY_TYPE;

  getRevision():
    AuthRegistryRevision;

  register(
    input:
      RegisterPrincipalInput,
  ):
    AuthRegistration;

  replace(
    input:
      ReplacePrincipalRegistrationInput,
  ):
    AuthRegistration;

  setStatus(
    input:
      SetPrincipalRegistrationStatusInput,
  ):
    AuthRegistration;

  remove(
    input:
      RemovePrincipalRegistrationInput,
  ):
    boolean;

  get(
    principalId:
      string,

    includeDisabled?:
      boolean,
  ):
    AuthRegistration
    | undefined;

  query(
    query?:
      AuthRegistryQuery,
  ):
    readonly AuthRegistration[];

  /**
   * Convert one registration into the principal shape consumed by the
   * authorization boundary.
   *
   * This conversion does not authenticate the principal.
   */
  toAuthorizationPrincipal(
    principalId:
      string,

    includeDisabled?:
      boolean,
  ):
    AuthorizationPrincipal
    | undefined;

  snapshot():
    AuthRegistrySnapshot;
}


/**
 * Create the canonical principal registry.
 */
export function createAuthRegistry(
  options:
    CreateAuthRegistryOptions = {},
): AuthRegistry {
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
      "auth_registry",
    );

  const createdAt =
    runtime.now();

  validateTimestamp(
    createdAt,
    "authRegistry.createdAt",
  );

  const registrations =
    new Map<
      string,
      AuthRegistration
    >();

  let revision:
    AuthRegistryRevision =
    0;

  let nextRegistrationOrder =
    0;

  let updatedAt =
    createdAt;

  const requireRevision =
    (
      expected:
        AuthRegistryRevision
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
        throw registrationError(
          "AUTH_REGISTRY_REVISION_CONFLICT",
          `Expected auth registry revision ${expected}, but current revision is ${revision}.`,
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
        "authRegistry.updatedAt",
      );

      if (
        Date.parse(
          timestamp,
        ) < Date.parse(
          updatedAt,
        )
      ) {
        throw registrationError(
          "INVALID_AUTH_REGISTRY_TIME",
          "Auth registry update cannot precede its prior update.",
        );
      }

      revision +=
        1;

      updatedAt =
        timestamp;

      return timestamp;
    };

  const registry:
    AuthRegistry = {
    id,

    type:
      AUTH_REGISTRY_TYPE,

    getRevision():
      AuthRegistryRevision {
      return revision;
    },

    register(
      input:
        RegisterPrincipalInput,
    ): AuthRegistration {
      validateRegisterInput(
        input,
      );

      if (
        registrations.has(
          input.principalId,
        )
      ) {
        throw registrationError(
          "DUPLICATE_PRINCIPAL_REGISTRATION",
          `Principal ${input.principalId} is already registered.`,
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
        materializeRegistration({
          principalId:
            input.principalId,

          kind:
            input.kind,

          customKind:
            input.customKind,

          displayName:
            input.displayName,

          roles:
            input.roles
            ?? [],

          claims:
            input.claims
            ?? {},

          status,

          disabledReason:
            input.disabledReason,

          unknowns:
            input.unknowns
            ?? [],

          registeredAt:
            timestamp,

          updatedAt:
            timestamp,

          registrationOrder:
            nextRegistrationOrder,
        });

      nextRegistrationOrder +=
        1;

      registrations.set(
        registration.principalId,
        registration,
      );

      return registration;
    },

    replace(
      input:
        ReplacePrincipalRegistrationInput,
    ): AuthRegistration {
      validateReplaceInput(
        input,
      );

      requireRevision(
        input.expectedRegistryRevision,
      );

      const current =
        registrations.get(
          input.principalId,
        );

      if (
        current === undefined
      ) {
        throw registrationError(
          "PRINCIPAL_NOT_REGISTERED",
          `Principal ${input.principalId} is not registered.`,
        );
      }

      const timestamp =
        markMutated();

      const registration =
        materializeRegistration({
          principalId:
            current.principalId,

          kind:
            input.kind,

          customKind:
            input.customKind,

          displayName:
            input.displayName,

          roles:
            input.roles,

          claims:
            input.claims,

          status:
            current.status,

          disabledReason:
            current.disabledReason,

          unknowns:
            input.unknowns,

          registeredAt:
            current.registeredAt,

          updatedAt:
            timestamp,

          registrationOrder:
            current.registrationOrder,
        });

      registrations.set(
        registration.principalId,
        registration,
      );

      return registration;
    },

    setStatus(
      input:
        SetPrincipalRegistrationStatusInput,
    ): AuthRegistration {
      validateStatusInput(
        input,
      );

      requireRevision(
        input.expectedRegistryRevision,
      );

      const current =
        registrations.get(
          input.principalId,
        );

      if (
        current === undefined
      ) {
        throw registrationError(
          "PRINCIPAL_NOT_REGISTERED",
          `Principal ${input.principalId} is not registered.`,
        );
      }

      validateDisabledReason(
        input.status,
        input.reason,
      );

      if (
        current.status === input.status
        && (
          input.status === "enabled"
          || current.disabledReason
            === input.reason
        )
      ) {
        return current;
      }

      const timestamp =
        markMutated();

      const registration =
        materializeRegistration({
          principalId:
            current.principalId,

          kind:
            current.kind,

          customKind:
            current.customKind,

          displayName:
            current.displayName,

          roles:
            current.roles,

          claims:
            current.claims,

          status:
            input.status,

          disabledReason:
            input.status === "disabled"
              ? input.reason
              : undefined,

          unknowns:
            current.unknowns,

          registeredAt:
            current.registeredAt,

          updatedAt:
            timestamp,

          registrationOrder:
            current.registrationOrder,
        });

      registrations.set(
        registration.principalId,
        registration,
      );

      return registration;
    },

    remove(
      input:
        RemovePrincipalRegistrationInput,
    ): boolean {
      validateRemoveInput(
        input,
      );

      requireRevision(
        input.expectedRegistryRevision,
      );

      if (
        !registrations.has(
          input.principalId,
        )
      ) {
        return false;
      }

      markMutated();

      return registrations.delete(
        input.principalId,
      );
    },

    get(
      principalId:
        string,

      includeDisabled:
        boolean = false,
    ): AuthRegistration
      | undefined {
      validateRequiredString(
        principalId,
        "principalId",
      );

      validateBoolean(
        includeDisabled,
        "includeDisabled",
      );

      const registration =
        registrations.get(
          principalId,
        );

      if (
        registration === undefined
        || (
          !includeDisabled
          && registration.status
            !== "enabled"
        )
      ) {
        return undefined;
      }

      return registration;
    },

    query(
      query:
        AuthRegistryQuery = {},
    ): readonly AuthRegistration[] {
      validateQuery(
        query,
      );

      const selected =
        [...registrations.values()]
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
              left.registrationOrder
              - right.registrationOrder,
          );

      return Object.freeze([
        ...selected,
      ]);
    },

    toAuthorizationPrincipal(
      principalId:
        string,

      includeDisabled:
        boolean = false,
    ): AuthorizationPrincipal
      | undefined {
      const registration =
        registry.get(
          principalId,
          includeDisabled,
        );

      if (
        registration === undefined
      ) {
        return undefined;
      }

      return deepFreeze({
        id:
          registration.principalId,

        kind:
          registration.kind,

        ...(registration.customKind
          !== undefined
          ? {
              customKind:
                registration.customKind,
            }
          : {}),

        roles:
          frozenStrings(
            registration.roles,
          ),

        claims:
          clonePortableObject(
            registration.claims,
          ),

        unknowns:
          frozenStrings(
            registration.unknowns,
          ),
      });
    },

    snapshot():
      AuthRegistrySnapshot {
      const snapshot:
        AuthRegistrySnapshot = {
        type:
          AUTH_REGISTRY_SNAPSHOT_TYPE,

        id,

        revision,

        registrations:
          registry.query(),

        createdAt,

        updatedAt,
      };

      assertAuthRegistrySnapshot(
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
    const registration
    of options.registrations
    ?? []
  ) {
    frozenRegistry.register(
      registration,
    );
  }

  assertAuthRegistry(
    frozenRegistry,
  );

  return frozenRegistry;
}


/**
 * Validate the registry boundary.
 */
export function assertAuthRegistry(
  value:
    unknown,
): asserts value is AuthRegistry {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRY",
      "Auth registry must be an ordinary object.",
    );
  }

  if (
    value.type !== AUTH_REGISTRY_TYPE
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRY_TYPE",
      "Auth registry has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "authRegistry.id",
  );

  for (
    const operation
    of [
      "getRevision",
      "register",
      "replace",
      "setStatus",
      "remove",
      "get",
      "query",
      "toAuthorizationPrincipal",
      "snapshot",
    ] as const
  ) {
    if (
      typeof value[
        operation
      ] !== "function"
    ) {
      throw registrationError(
        "INVALID_AUTH_REGISTRY",
        `authRegistry.${operation} must be a function.`,
      );
    }
  }
}


/**
 * Non-throwing registry guard.
 */
export function isAuthRegistry(
  value:
    unknown,
): value is AuthRegistry {
  try {
    assertAuthRegistry(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate one registration.
 */
export function assertAuthRegistration(
  value:
    unknown,
): asserts value is AuthRegistration {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRATION",
      "Auth registration must be an ordinary object.",
    );
  }

  if (
    value.type !== AUTH_REGISTRATION_TYPE
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRATION_TYPE",
      "Auth registration has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.principalId,
    "authRegistration.principalId",
  );

  if (
    !isAuthorizationPrincipalKind(
      value.kind,
    )
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRATION_KIND",
      "Auth registration has an unsupported principal kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    "authRegistration.customKind",
  );

  if (
    value.displayName !== undefined
  ) {
    validateRequiredString(
      value.displayName,
      "authRegistration.displayName",
    );
  }

  validateStringCollection(
    value.roles,
    "authRegistration.roles",
  );

  validatePortableObject(
    value.claims,
    "authRegistration.claims",
  );

  if (
    !isAuthRegistrationStatus(
      value.status,
    )
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRATION_STATUS",
      "Auth registration has an unsupported status.",
    );
  }

  validateDisabledReason(
    value.status,
    value.disabledReason,
  );

  validateStringCollection(
    value.unknowns,
    "authRegistration.unknowns",
  );

  if (
    value.kind === "unknown"
    && value.unknowns.length === 0
  ) {
    throw registrationError(
      "UNKNOWN_AUTH_REGISTRATION_WITHOUT_UNKNOWN",
      "Unknown principal kind requires an explicit unknown.",
    );
  }

  validateTimestamp(
    value.registeredAt,
    "authRegistration.registeredAt",
  );

  validateTimestamp(
    value.updatedAt,
    "authRegistration.updatedAt",
  );

  if (
    Date.parse(
      value.updatedAt,
    ) < Date.parse(
      value.registeredAt,
    )
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRY_TIME",
      "Auth registration updatedAt cannot precede registeredAt.",
    );
  }

  validateNonNegativeInteger(
    value.registrationOrder,
    "authRegistration.registrationOrder",
  );
}


/**
 * Non-throwing registration guard.
 */
export function isAuthRegistration(
  value:
    unknown,
): value is AuthRegistration {
  try {
    assertAuthRegistration(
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
export function assertAuthRegistrySnapshot(
  value:
    unknown,
): asserts value is AuthRegistrySnapshot {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRY_SNAPSHOT",
      "Auth registry snapshot must be an ordinary object.",
    );
  }

  if (
    value.type
    !== AUTH_REGISTRY_SNAPSHOT_TYPE
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRY_SNAPSHOT_TYPE",
      "Auth registry snapshot has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "authRegistrySnapshot.id",
  );

  validateNonNegativeInteger(
    value.revision,
    "authRegistrySnapshot.revision",
  );

  if (
    !Array.isArray(
      value.registrations,
    )
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRY_SNAPSHOT",
      "Auth registry snapshot registrations must be an array.",
    );
  }

  const principalIds:
    string[] =
    [];

  const registrationOrders:
    number[] =
    [];

  for (
    const registration
    of value.registrations
  ) {
    assertAuthRegistration(
      registration,
    );

    principalIds.push(
      registration.principalId,
    );

    registrationOrders.push(
      registration.registrationOrder,
    );
  }

  assertUniqueStrings(
    principalIds,
    "authRegistrySnapshot.principalIds",
  );

  assertUniqueNumbers(
    registrationOrders,
    "authRegistrySnapshot.registrationOrders",
  );

  validateTimestamp(
    value.createdAt,
    "authRegistrySnapshot.createdAt",
  );

  validateTimestamp(
    value.updatedAt,
    "authRegistrySnapshot.updatedAt",
  );

  if (
    Date.parse(
      value.updatedAt,
    ) < Date.parse(
      value.createdAt,
    )
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRY_TIME",
      "Auth registry snapshot updatedAt cannot precede createdAt.",
    );
  }
}


/**
 * Vocabulary guard.
 */
export function isAuthRegistrationStatus(
  value:
    unknown,
): value is AuthRegistrationStatus {
  return includesString(
    AUTH_REGISTRATION_STATUSES,
    value,
  );
}


/**
 * Materialize one immutable registration.
 */
function materializeRegistration(
  input:
    {
      readonly principalId:
        string;

      readonly kind:
        AuthorizationPrincipalKind;

      readonly customKind?:
        string;

      readonly displayName?:
        string;

      readonly roles:
        readonly string[];

      readonly claims:
        Readonly<
          Record<
            string,
            ToolValue
          >
        >;

      readonly status:
        AuthRegistrationStatus;

      readonly disabledReason?:
        string;

      readonly unknowns:
        readonly string[];

      readonly registeredAt:
        string;

      readonly updatedAt:
        string;

      readonly registrationOrder:
        number;
    },
): AuthRegistration {
  const registration:
    AuthRegistration = {
    type:
      AUTH_REGISTRATION_TYPE,

    principalId:
      input.principalId,

    kind:
      input.kind,

    ...(input.customKind
      !== undefined
      ? {
          customKind:
            input.customKind,
        }
      : {}),

    ...(input.displayName
      !== undefined
      ? {
          displayName:
            input.displayName,
        }
      : {}),

    roles:
      frozenStrings(
        input.roles,
      ),

    claims:
      clonePortableObject(
        input.claims,
      ),

    status:
      input.status,

    ...(input.disabledReason
      !== undefined
      ? {
          disabledReason:
            input.disabledReason,
        }
      : {}),

    unknowns:
      frozenStrings(
        input.unknowns,
      ),

    registeredAt:
      input.registeredAt,

    updatedAt:
      input.updatedAt,

    registrationOrder:
      input.registrationOrder,
  };

  assertAuthRegistration(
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
    AuthRegistration,

  query:
    AuthRegistryQuery,
): boolean {
  if (
    query.principalIds !== undefined
    && query.principalIds.length > 0
    && !query.principalIds.includes(
      registration.principalId,
    )
  ) {
    return false;
  }

  if (
    query.kinds !== undefined
    && query.kinds.length > 0
    && !query.kinds.includes(
      registration.kind,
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
    query.roles !== undefined
    && query.roles.length > 0
  ) {
    const matches =
      query.roles.map(
        role =>
          registration.roles.includes(
            role,
          ),
      );

    if (
      query.requireAllRoles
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
    query.text !== undefined
  ) {
    const needle =
      query.text
        .trim()
        .toLowerCase();

    const searchable =
      [
        registration.principalId,
        registration.displayName
        ?? "",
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
 * Construction validation.
 */
function validateOptions(
  value:
    unknown,
): asserts value is CreateAuthRegistryOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRY_OPTIONS",
      "Auth registry options must be an ordinary object.",
    );
  }

  if (
    value.id !== undefined
  ) {
    validateRequiredString(
      value.id,
      "authRegistry.id",
    );
  }

  if (
    value.registrations !== undefined
  ) {
    if (
      !Array.isArray(
        value.registrations,
      )
    ) {
      throw registrationError(
        "INVALID_AUTH_REGISTRY_OPTIONS",
        "Initial auth registrations must be an array.",
      );
    }

    for (
      const registration
      of value.registrations
    ) {
      validateRegisterInput(
        registration,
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
): asserts value is RegisterPrincipalInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRATION_INPUT",
      "Auth registration input must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.principalId,
    "authRegistrationInput.principalId",
  );

  if (
    !isAuthorizationPrincipalKind(
      value.kind,
    )
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRATION_KIND",
      "Auth registration has an unsupported principal kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    "authRegistrationInput.customKind",
  );

  if (
    value.displayName !== undefined
  ) {
    validateRequiredString(
      value.displayName,
      "authRegistrationInput.displayName",
    );
  }

  validateStringCollection(
    value.roles
    ?? [],
    "authRegistrationInput.roles",
  );

  validatePortableObject(
    value.claims
    ?? {},
    "authRegistrationInput.claims",
  );

  const status =
    value.status
    ?? "enabled";

  if (
    !isAuthRegistrationStatus(
      status,
    )
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRATION_STATUS",
      "Auth registration has an unsupported status.",
    );
  }

  validateDisabledReason(
    status,
    value.disabledReason,
  );

  validateStringCollection(
    value.unknowns
    ?? [],
    "authRegistrationInput.unknowns",
  );

  if (
    value.kind === "unknown"
    && (
      value.unknowns
      ?? []
    ).length === 0
  ) {
    throw registrationError(
      "UNKNOWN_AUTH_REGISTRATION_WITHOUT_UNKNOWN",
      "Unknown principal kind requires an explicit unknown.",
    );
  }
}


function validateReplaceInput(
  value:
    unknown,
): asserts value is ReplacePrincipalRegistrationInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRATION_INPUT",
      "Auth registration replacement must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.principalId,
    "replacePrincipal.principalId",
  );

  if (
    !isAuthorizationPrincipalKind(
      value.kind,
    )
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRATION_KIND",
      "Replacement has an unsupported principal kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    "replacePrincipal.customKind",
  );

  if (
    value.displayName !== undefined
  ) {
    validateRequiredString(
      value.displayName,
      "replacePrincipal.displayName",
    );
  }

  validateStringCollection(
    value.roles,
    "replacePrincipal.roles",
  );

  validatePortableObject(
    value.claims,
    "replacePrincipal.claims",
  );

  validateStringCollection(
    value.unknowns,
    "replacePrincipal.unknowns",
  );

  validateNonNegativeInteger(
    value.expectedRegistryRevision,
    "replacePrincipal.expectedRegistryRevision",
  );
}


function validateStatusInput(
  value:
    unknown,
): asserts value is SetPrincipalRegistrationStatusInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRATION_INPUT",
      "Auth registration status input must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.principalId,
    "authStatus.principalId",
  );

  if (
    !isAuthRegistrationStatus(
      value.status,
    )
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRATION_STATUS",
      "Auth registration status is unsupported.",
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
      "authStatus.expectedRegistryRevision",
    );
  }
}


function validateRemoveInput(
  value:
    unknown,
): asserts value is RemovePrincipalRegistrationInput {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRATION_INPUT",
      "Auth registration removal input must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.principalId,
    "removePrincipal.principalId",
  );

  if (
    value.expectedRegistryRevision
      !== undefined
  ) {
    validateNonNegativeInteger(
      value.expectedRegistryRevision,
      "removePrincipal.expectedRegistryRevision",
    );
  }
}


/**
 * Query validation.
 */
function validateQuery(
  value:
    unknown,
): asserts value is AuthRegistryQuery {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRY_QUERY",
      "Auth registry query must be an ordinary object.",
    );
  }

  validateStringCollection(
    value.principalIds
    ?? [],
    "authRegistryQuery.principalIds",
  );

  if (
    value.kinds !== undefined
  ) {
    validateVocabularyCollection(
      value.kinds,
      isAuthorizationPrincipalKind,
      "authRegistryQuery.kinds",
    );
  }

  if (
    value.statuses !== undefined
  ) {
    validateVocabularyCollection(
      value.statuses,
      isAuthRegistrationStatus,
      "authRegistryQuery.statuses",
    );
  }

  validateStringCollection(
    value.roles
    ?? [],
    "authRegistryQuery.roles",
  );

  if (
    value.requireAllRoles !== undefined
  ) {
    validateBoolean(
      value.requireAllRoles,
      "authRegistryQuery.requireAllRoles",
    );
  }

  if (
    value.text !== undefined
  ) {
    validateRequiredString(
      value.text,
      "authRegistryQuery.text",
    );
  }
}


/**
 * Registration-state validation.
 */
function validateDisabledReason(
  status:
    AuthRegistrationStatus,

  reason:
    unknown,
): void {
  if (
    reason !== undefined
  ) {
    validateRequiredString(
      reason,
      "authRegistration.disabledReason",
    );
  }

  if (
    status === "disabled"
    && reason === undefined
  ) {
    throw registrationError(
      "DISABLED_AUTH_REGISTRATION_WITHOUT_REASON",
      "Disabled auth registration requires a reason.",
    );
  }

  if (
    status === "enabled"
    && reason !== undefined
  ) {
    throw registrationError(
      "ENABLED_AUTH_REGISTRATION_WITH_DISABLED_REASON",
      "Enabled auth registration cannot declare a disabled reason.",
    );
  }
}


/**
 * Error vocabulary.
 */
export type AuthRegistrationErrorCode =
  | "INVALID_AUTH_REGISTRY_OPTIONS"
  | "INVALID_AUTH_REGISTRY"
  | "INVALID_AUTH_REGISTRY_TYPE"
  | "INVALID_AUTH_REGISTRATION_INPUT"
  | "INVALID_AUTH_REGISTRATION"
  | "INVALID_AUTH_REGISTRATION_TYPE"
  | "INVALID_AUTH_REGISTRATION_KIND"
  | "INVALID_AUTH_REGISTRATION_STATUS"
  | "UNKNOWN_AUTH_REGISTRATION_WITHOUT_UNKNOWN"
  | "INVALID_AUTH_REGISTRY_QUERY"
  | "INVALID_AUTH_REGISTRY_SNAPSHOT"
  | "INVALID_AUTH_REGISTRY_SNAPSHOT_TYPE"
  | "DUPLICATE_PRINCIPAL_REGISTRATION"
  | "PRINCIPAL_NOT_REGISTERED"
  | "AUTH_REGISTRY_REVISION_CONFLICT"
  | "DISABLED_AUTH_REGISTRATION_WITHOUT_REASON"
  | "ENABLED_AUTH_REGISTRATION_WITH_DISABLED_REASON"
  | "INVALID_AUTH_REGISTRY_RUNTIME"
  | "INVALID_AUTH_REGISTRY_TIMESTAMP"
  | "INVALID_AUTH_REGISTRY_TIME"
  | "INVALID_AUTH_REGISTRY_NUMBER"
  | "INVALID_AUTH_REGISTRY_FIELD"
  | "DUPLICATE_AUTH_REGISTRY_VALUE";


export interface AuthRegistrationErrorOptions {
  readonly code:
    AuthRegistrationErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical registration structural/runtime failure.
 */
export class AuthRegistrationError
  extends Error {

  readonly code:
    AuthRegistrationErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      AuthRegistrationErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "AuthRegistrationError";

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


function registrationError(
  code:
    AuthRegistrationErrorCode,

  message:
    string,

  path?:
    string,
): AuthRegistrationError {
  return new AuthRegistrationError({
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
  AuthRegistryRuntime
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
    throw registrationError(
      "INVALID_AUTH_REGISTRY_RUNTIME",
      "Auth registry runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      AuthRegistryRuntime
    >
    | undefined,
): AuthRegistryRuntime {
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
        prefix =>
          `${prefix}_${crypto.randomUUID()}`
      ),
  });
}


function createRuntimeId(
  runtime:
    AuthRegistryRuntime,

  prefix:
    string,
): string {
  const value =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    value,
    "authRegistry.runtime.createId",
  );

  return value;
}


/**
 * Portable-value handling.
 */
function validatePortableObject(
  value:
    unknown,

  path:
    string,
): asserts value is Readonly<
  Record<
    string,
    ToolValue
  >
> {
  if (
    !isOrdinaryRecord(
      value,
    )
    || !isToolValue(
      value,
    )
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRY_FIELD",
      `${path} must be a portable object.`,
      path,
    );
  }
}


function clonePortableObject(
  value:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >,
): Readonly<
  Record<
    string,
    ToolValue
  >
> {
  return clonePortableValue(
    value,
  ) as Readonly<
    Record<
      string,
      ToolValue
    >
  >;
}


function clonePortableValue(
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
        clonePortableValue,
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
          clonePortableValue(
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
    throw registrationError(
      "INVALID_AUTH_REGISTRY_FIELD",
      `${path} is required for custom vocabulary.`,
      path,
    );
  }

  if (
    value !== "custom"
    && customValue !== undefined
  ) {
    throw registrationError(
      "INVALID_AUTH_REGISTRY_FIELD",
      `${path} is permitted only for custom vocabulary.`,
      path,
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
    throw registrationError(
      "INVALID_AUTH_REGISTRY_FIELD",
      `${path} contains unsupported characters.`,
      path,
    );
  }
}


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
    throw registrationError(
      "INVALID_AUTH_REGISTRY_FIELD",
      `${path} contains unsupported values.`,
      path,
    );
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
  );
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
    throw registrationError(
      "INVALID_AUTH_REGISTRY_FIELD",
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
    throw registrationError(
      "INVALID_AUTH_REGISTRY_FIELD",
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
    throw registrationError(
      "INVALID_AUTH_REGISTRY_FIELD",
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
    throw registrationError(
      "INVALID_AUTH_REGISTRY_TIMESTAMP",
      `${path} is not a valid timestamp.`,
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
    throw registrationError(
      "INVALID_AUTH_REGISTRY_NUMBER",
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
      throw registrationError(
        "DUPLICATE_AUTH_REGISTRY_VALUE",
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
      throw registrationError(
        "DUPLICATE_AUTH_REGISTRY_VALUE",
        `${path} contains duplicate values.`,
        path,
      );
    }

    seen.add(
      value,
    );
  }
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
      vocabulary
      as readonly string[]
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
