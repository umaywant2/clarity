/**
 * NIMMS / Auth
 * Canonical authorization-scope boundary.
 *
 * A scope is a structural capability declaration associated with a
 * principal, token, registration, or policy.
 *
 * This module preserves:
 *
 *   - normalized scope names;
 *   - explicit scope requirements;
 *   - exact and hierarchical matching;
 *   - optional wildcard matching;
 *   - any/all requirement semantics;
 *   - deny-scope precedence;
 *   - immutable scope sets;
 *   - structured evaluation results;
 *   - explicit unknowns and conflicts.
 *
 * It does NOT:
 *
 *   - verify tokens;
 *   - authenticate principals;
 *   - verify that a scope was legitimately issued;
 *   - register principals;
 *   - authorize actions by itself;
 *   - infer scopes from roles;
 *   - infer roles from scopes;
 *   - treat a wildcard as universally safe;
 *   - grant confirmation;
 *   - execute an operation;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   scope declared          != scope verified
 *   scope verified          != action authorized
 *   scope matched           != action safe
 *   wildcard matched        != unrestricted authority
 *   role present            != scope present
 *   scope present           != user confirmation
 *   missing required scope  == requirement unsatisfied
 *   matching deny scope     == requirement denied
 */


/**
 * Structural discriminator.
 */
export const AUTH_SCOPE_EVALUATION_TYPE =
  "nimms-auth-scope-evaluation" as const;


/**
 * Canonical scope separator.
 *
 * Examples:
 *
 *   tool
 *   tool:read
 *   tool:execute
 *   observation:read
 *   evidence:*
 */
export const AUTH_SCOPE_SEPARATOR =
  ":" as const;


/**
 * Canonical wildcard segment.
 */
export const AUTH_SCOPE_WILDCARD =
  "*" as const;


/**
 * Scope-name limits.
 */
export const AUTH_SCOPE_MAX_LENGTH =
  256 as const;


export const AUTH_SCOPE_MAX_SEGMENTS =
  16 as const;


/**
 * Stable scope name.
 */
export type AuthScope =
  string;


/**
 * Scope matching modes.
 */
export const AUTH_SCOPE_MATCH_MODES =
  Object.freeze([
    "exact",
    "hierarchical",
    "wildcard",
  ] as const);


export type AuthScopeMatchMode =
  typeof AUTH_SCOPE_MATCH_MODES[number];


/**
 * Requirement combination.
 */
export const AUTH_SCOPE_REQUIREMENT_MODES =
  Object.freeze([
    "all",
    "any",
  ] as const);


export type AuthScopeRequirementMode =
  typeof AUTH_SCOPE_REQUIREMENT_MODES[number];


/**
 * Evaluation outcomes.
 */
export const AUTH_SCOPE_EVALUATION_STATUSES =
  Object.freeze([
    "satisfied",
    "unsatisfied",
    "denied",
    "unknown",
  ] as const);


export type AuthScopeEvaluationStatus =
  typeof AUTH_SCOPE_EVALUATION_STATUSES[number];


/**
 * One explicit scope requirement.
 */
export interface AuthScopeRequirement {
  /**
   * Required positive scopes.
   */
  readonly required:
    readonly AuthScope[];

  /**
   * Explicit deny scopes.
   *
   * A matching deny scope takes precedence over positive matches.
   */
  readonly denied:
    readonly AuthScope[];

  /**
   * Whether every required scope or at least one required scope must
   * match.
   */
  readonly mode:
    AuthScopeRequirementMode;

  /**
   * Matching rule used for both required and denied scopes.
   */
  readonly match:
    AuthScopeMatchMode;
}


/**
 * Evaluation details for one required or denied scope.
 */
export interface AuthScopeMatch {
  readonly requested:
    AuthScope;

  readonly matchedBy?:
    AuthScope;

  readonly matched:
    boolean;
}


/**
 * Canonical immutable evaluation artifact.
 */
export interface AuthScopeEvaluation {
  readonly type:
    typeof AUTH_SCOPE_EVALUATION_TYPE;

  readonly status:
    AuthScopeEvaluationStatus;

  readonly requirement:
    AuthScopeRequirement;

  readonly grantedScopes:
    readonly AuthScope[];

  readonly requiredMatches:
    readonly AuthScopeMatch[];

  readonly deniedMatches:
    readonly AuthScopeMatch[];

  readonly missingScopes:
    readonly AuthScope[];

  readonly matchedDeniedScopes:
    readonly AuthScope[];

  readonly reason:
    string;

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}


/**
 * Scope-set construction options.
 */
export interface CreateAuthScopeSetOptions {
  /**
   * Normalize case before deduplication.
   *
   * Canonical scopes are lowercase by default.
   */
  readonly lowercase?:
    boolean;
}


/**
 * Create a normalized immutable scope set.
 */
export function createAuthScopeSet(
  scopes:
    readonly string[],

  options:
    CreateAuthScopeSetOptions = {},
): readonly AuthScope[] {
  validateScopeSetOptions(
    options,
  );

  if (
    !Array.isArray(
      scopes,
    )
  ) {
    throw scopeError(
      "INVALID_AUTH_SCOPE_COLLECTION",
      "Auth scopes must be an array.",
    );
  }

  const normalized =
    scopes.map(
      scope =>
        normalizeAuthScope(
          scope,
          options.lowercase
          ?? true,
        ),
    );

  return Object.freeze([
    ...new Set(
      normalized,
    ),
  ]);
}


/**
 * Normalize one canonical scope.
 *
 * Normalization:
 *
 *   - trims surrounding whitespace;
 *   - lowercases by default;
 *   - preserves colon-separated hierarchy;
 *   - validates wildcard placement;
 *   - rejects empty segments.
 */
export function normalizeAuthScope(
  value:
    string,

  lowercase:
    boolean = true,
): AuthScope {
  if (
    typeof value !== "string"
  ) {
    throw scopeError(
      "INVALID_AUTH_SCOPE",
      "Auth scope must be text.",
    );
  }

  const normalized =
    (
      lowercase
        ? value.trim().toLowerCase()
        : value.trim()
    );

  validateScopeName(
    normalized,
  );

  return normalized;
}


/**
 * Create an immutable scope requirement.
 */
export function createAuthScopeRequirement(
  input:
    {
      readonly required?:
        readonly string[];

      readonly denied?:
        readonly string[];

      readonly mode?:
        AuthScopeRequirementMode;

      readonly match?:
        AuthScopeMatchMode;
    },
): AuthScopeRequirement {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw scopeError(
      "INVALID_AUTH_SCOPE_REQUIREMENT",
      "Auth scope requirement must be an ordinary object.",
    );
  }

  const requirement:
    AuthScopeRequirement = {
    required:
      createAuthScopeSet(
        input.required
        ?? [],
      ),

    denied:
      createAuthScopeSet(
        input.denied
        ?? [],
      ),

    mode:
      input.mode
      ?? "all",

    match:
      input.match
      ?? "exact",
  };

  assertAuthScopeRequirement(
    requirement,
  );

  return deepFreeze(
    requirement,
  );
}


/**
 * Evaluate granted scopes against one requirement.
 *
 * Deny matching is evaluated first. A matching deny scope produces a
 * denied result even when positive requirements are also satisfied.
 */
export function evaluateAuthScopes(
  grantedScopes:
    readonly string[],

  requirement:
    AuthScopeRequirement,
): AuthScopeEvaluation {
  assertAuthScopeRequirement(
    requirement,
  );

  const granted =
    createAuthScopeSet(
      grantedScopes,
    );

  const deniedMatches =
    requirement.denied.map(
      deniedScope =>
        findScopeMatch(
          granted,
          deniedScope,
          requirement.match,
        ),
    );

  const matchedDeniedScopes =
    deniedMatches
      .filter(
        match =>
          match.matched,
      )
      .map(
        match =>
          match.requested,
      );

  const requiredMatches =
    requirement.required.map(
      requiredScope =>
        findScopeMatch(
          granted,
          requiredScope,
          requirement.match,
        ),
    );

  const missingScopes =
    requiredMatches
      .filter(
        match =>
          !match.matched,
      )
      .map(
        match =>
          match.requested,
      );

  let status:
    AuthScopeEvaluationStatus;

  let reason:
    string;

  const unknowns:
    string[] =
    [];

  const conflicts:
    string[] =
    [];

  if (
    matchedDeniedScopes.length > 0
  ) {
    status =
      "denied";

    reason =
      "One or more granted scopes match an explicit deny requirement.";

    conflicts.push(
      ...matchedDeniedScopes.map(
        scope =>
          `Denied scope matched: ${scope}`,
      ),
    );
  } else if (
    requirement.required.length
    === 0
  ) {
    status =
      "satisfied";

    reason =
      "The requirement declares no positive scopes and no deny scope matched.";
  } else {
    const satisfied =
      requirement.mode === "all"
        ? requiredMatches.every(
            match =>
              match.matched,
          )
        : requiredMatches.some(
            match =>
              match.matched,
          );

    if (
      satisfied
    ) {
      status =
        "satisfied";

      reason =
        requirement.mode === "all"
          ? "Every required scope matched."
          : "At least one required scope matched.";
    } else {
      status =
        "unsatisfied";

      reason =
        requirement.mode === "all"
          ? "One or more required scopes are missing."
          : "None of the required scopes matched.";
    }
  }

  if (
    requirement.match === "wildcard"
    && (
      granted.includes(
        AUTH_SCOPE_WILDCARD,
      )
      || granted.some(
        scope =>
          scope.endsWith(
            `${AUTH_SCOPE_SEPARATOR}${AUTH_SCOPE_WILDCARD}`,
          ),
      )
    )
  ) {
    unknowns.push(
      "Wildcard scope matching does not establish that every matched operation is safe or appropriate.",
    );
  }

  const evaluation:
    AuthScopeEvaluation = {
    type:
      AUTH_SCOPE_EVALUATION_TYPE,

    status,

    requirement:
      requirement,

    grantedScopes:
      granted,

    requiredMatches:
      deepFreeze(
        requiredMatches,
      ),

    deniedMatches:
      deepFreeze(
        deniedMatches,
      ),

    missingScopes:
      Object.freeze([
        ...missingScopes,
      ]),

    matchedDeniedScopes:
      Object.freeze([
        ...matchedDeniedScopes,
      ]),

    reason,

    unknowns:
      Object.freeze(
        unknowns,
      ),

    conflicts:
      Object.freeze(
        conflicts,
      ),
  };

  assertAuthScopeEvaluation(
    evaluation,
  );

  return deepFreeze(
    evaluation,
  );
}


/**
 * Return whether one granted scope satisfies one requested scope.
 */
export function authScopeMatches(
  granted:
    string,

  requested:
    string,

  mode:
    AuthScopeMatchMode = "exact",
): boolean {
  const normalizedGranted =
    normalizeAuthScope(
      granted,
    );

  const normalizedRequested =
    normalizeAuthScope(
      requested,
    );

  if (
    !isAuthScopeMatchMode(
      mode,
    )
  ) {
    throw scopeError(
      "INVALID_AUTH_SCOPE_MATCH_MODE",
      "Auth scope match mode is unsupported.",
    );
  }

  switch (
    mode
  ) {
    case "exact":
      return normalizedGranted
        === normalizedRequested;

    case "hierarchical":
      return hierarchicalScopeMatches(
        normalizedGranted,
        normalizedRequested,
      );

    case "wildcard":
      return wildcardScopeMatches(
        normalizedGranted,
        normalizedRequested,
      );
  }
}


/**
 * Return whether an evaluation satisfies its requirement.
 *
 * A denied, unsatisfied, or unknown result is false.
 */
export function isAuthScopeSatisfied(
  evaluation:
    AuthScopeEvaluation,
): boolean {
  assertAuthScopeEvaluation(
    evaluation,
  );

  return evaluation.status
    === "satisfied";
}


/**
 * Require a satisfied scope evaluation.
 *
 * This validates only the scope requirement. It does not authorize or
 * execute an action.
 */
export function requireAuthScopes(
  evaluation:
    AuthScopeEvaluation,
): void {
  assertAuthScopeEvaluation(
    evaluation,
  );

  if (
    evaluation.status !== "satisfied"
  ) {
    throw scopeError(
      "AUTH_SCOPE_REQUIREMENT_NOT_SATISFIED",
      evaluation.reason,
    );
  }
}


/**
 * Validate one requirement.
 */
export function assertAuthScopeRequirement(
  value:
    unknown,
): asserts value is AuthScopeRequirement {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw scopeError(
      "INVALID_AUTH_SCOPE_REQUIREMENT",
      "Auth scope requirement must be an ordinary object.",
    );
  }

  validateScopeCollection(
    value.required,
    "authScopeRequirement.required",
  );

  validateScopeCollection(
    value.denied,
    "authScopeRequirement.denied",
  );

  if (
    !isAuthScopeRequirementMode(
      value.mode,
    )
  ) {
    throw scopeError(
      "INVALID_AUTH_SCOPE_REQUIREMENT_MODE",
      "Auth scope requirement has an unsupported mode.",
    );
  }

  if (
    !isAuthScopeMatchMode(
      value.match,
    )
  ) {
    throw scopeError(
      "INVALID_AUTH_SCOPE_MATCH_MODE",
      "Auth scope requirement has an unsupported match mode.",
    );
  }

  const overlap =
    value.required.filter(
      scope =>
        value.denied.includes(
          scope,
        ),
    );

  if (
    overlap.length > 0
  ) {
    throw scopeError(
      "CONFLICTING_AUTH_SCOPE_REQUIREMENT",
      `Scopes cannot be both required and denied: ${overlap.join(", ")}.`,
    );
  }
}


/**
 * Non-throwing requirement guard.
 */
export function isAuthScopeRequirement(
  value:
    unknown,
): value is AuthScopeRequirement {
  try {
    assertAuthScopeRequirement(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate one canonical evaluation.
 */
export function assertAuthScopeEvaluation(
  value:
    unknown,
): asserts value is AuthScopeEvaluation {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw scopeError(
      "INVALID_AUTH_SCOPE_EVALUATION",
      "Auth scope evaluation must be an ordinary object.",
    );
  }

  if (
    value.type
    !== AUTH_SCOPE_EVALUATION_TYPE
  ) {
    throw scopeError(
      "INVALID_AUTH_SCOPE_EVALUATION_TYPE",
      "Auth scope evaluation has an invalid type discriminator.",
    );
  }

  if (
    !isAuthScopeEvaluationStatus(
      value.status,
    )
  ) {
    throw scopeError(
      "INVALID_AUTH_SCOPE_EVALUATION_STATUS",
      "Auth scope evaluation has an unsupported status.",
    );
  }

  assertAuthScopeRequirement(
    value.requirement,
  );

  validateScopeCollection(
    value.grantedScopes,
    "authScopeEvaluation.grantedScopes",
  );

  validateScopeMatches(
    value.requiredMatches,
    "authScopeEvaluation.requiredMatches",
  );

  validateScopeMatches(
    value.deniedMatches,
    "authScopeEvaluation.deniedMatches",
  );

  validateScopeCollection(
    value.missingScopes,
    "authScopeEvaluation.missingScopes",
  );

  validateScopeCollection(
    value.matchedDeniedScopes,
    "authScopeEvaluation.matchedDeniedScopes",
  );

  validateRequiredString(
    value.reason,
    "authScopeEvaluation.reason",
  );

  validateStringCollection(
    value.unknowns,
    "authScopeEvaluation.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "authScopeEvaluation.conflicts",
  );

  if (
    value.status === "satisfied"
    && value.matchedDeniedScopes.length
      > 0
  ) {
    throw scopeError(
      "INVALID_AUTH_SCOPE_EVALUATION",
      "Satisfied scope evaluation cannot contain matched deny scopes.",
    );
  }

  if (
    value.status === "denied"
    && value.matchedDeniedScopes.length
      === 0
  ) {
    throw scopeError(
      "INVALID_AUTH_SCOPE_EVALUATION",
      "Denied scope evaluation requires at least one matched deny scope.",
    );
  }

  if (
    value.status === "satisfied"
    && value.requirement.mode === "all"
    && value.missingScopes.length > 0
  ) {
    throw scopeError(
      "INVALID_AUTH_SCOPE_EVALUATION",
      "All-mode satisfied evaluation cannot contain missing scopes.",
    );
  }
}


/**
 * Non-throwing evaluation guard.
 */
export function isAuthScopeEvaluation(
  value:
    unknown,
): value is AuthScopeEvaluation {
  try {
    assertAuthScopeEvaluation(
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
export function isAuthScopeMatchMode(
  value:
    unknown,
): value is AuthScopeMatchMode {
  return includesString(
    AUTH_SCOPE_MATCH_MODES,
    value,
  );
}


export function isAuthScopeRequirementMode(
  value:
    unknown,
): value is AuthScopeRequirementMode {
  return includesString(
    AUTH_SCOPE_REQUIREMENT_MODES,
    value,
  );
}


export function isAuthScopeEvaluationStatus(
  value:
    unknown,
): value is AuthScopeEvaluationStatus {
  return includesString(
    AUTH_SCOPE_EVALUATION_STATUSES,
    value,
  );
}


/**
 * Find the first granted scope matching one requested scope.
 */
function findScopeMatch(
  granted:
    readonly AuthScope[],

  requested:
    AuthScope,

  mode:
    AuthScopeMatchMode,
): AuthScopeMatch {
  const matchedBy =
    granted.find(
      grantedScope =>
        authScopeMatches(
          grantedScope,
          requested,
          mode,
        ),
    );

  return deepFreeze({
    requested,

    ...(matchedBy !== undefined
      ? {
          matchedBy,
        }
      : {}),

    matched:
      matchedBy !== undefined,
  });
}


/**
 * Hierarchical scope matching.
 *
 * A parent scope satisfies its descendants:
 *
 *   tool       matches tool:read
 *   tool:read  matches tool:read:item
 *
 * A child scope does not satisfy its parent:
 *
 *   tool:read  does not match tool
 */
function hierarchicalScopeMatches(
  granted:
    AuthScope,

  requested:
    AuthScope,
): boolean {
  return (
    granted === requested
    || requested.startsWith(
      `${granted}${AUTH_SCOPE_SEPARATOR}`,
    )
  );
}


/**
 * Wildcard matching.
 *
 * Wildcard segments may occur only as the final segment:
 *
 *   *                 matches every syntactically valid scope
 *   tool:*            matches tool and descendants of tool
 *   observation:read  matches only itself unless hierarchical matching
 *                     is selected separately
 */
function wildcardScopeMatches(
  granted:
    AuthScope,

  requested:
    AuthScope,
): boolean {
  if (
    granted === AUTH_SCOPE_WILDCARD
  ) {
    return true;
  }

  if (
    granted.endsWith(
      `${AUTH_SCOPE_SEPARATOR}${AUTH_SCOPE_WILDCARD}`,
    )
  ) {
    const prefix =
      granted.slice(
        0,
        -(
          AUTH_SCOPE_WILDCARD.length
          + AUTH_SCOPE_SEPARATOR.length
        ),
      );

    return (
      requested === prefix
      || requested.startsWith(
        `${prefix}${AUTH_SCOPE_SEPARATOR}`,
      )
    );
  }

  return granted === requested;
}


/**
 * Scope validation.
 */
function validateScopeName(
  value:
    unknown,
): asserts value is AuthScope {
  validateRequiredString(
    value,
    "authScope",
  );

  if (
    value.length > AUTH_SCOPE_MAX_LENGTH
  ) {
    throw scopeError(
      "AUTH_SCOPE_TOO_LONG",
      `Auth scope cannot exceed ${AUTH_SCOPE_MAX_LENGTH} characters.`,
    );
  }

  if (
    /\s/.test(
      value,
    )
  ) {
    throw scopeError(
      "INVALID_AUTH_SCOPE",
      "Auth scope cannot contain whitespace.",
    );
  }

  const segments =
    value.split(
      AUTH_SCOPE_SEPARATOR,
    );

  if (
    segments.length
    > AUTH_SCOPE_MAX_SEGMENTS
  ) {
    throw scopeError(
      "AUTH_SCOPE_TOO_MANY_SEGMENTS",
      `Auth scope cannot exceed ${AUTH_SCOPE_MAX_SEGMENTS} segments.`,
    );
  }

  if (
    segments.some(
      segment =>
        segment.length === 0,
    )
  ) {
    throw scopeError(
      "INVALID_AUTH_SCOPE",
      "Auth scope cannot contain empty segments.",
    );
  }

  for (
    const [
      index,
      segment,
    ]
    of segments.entries()
  ) {
    if (
      segment === AUTH_SCOPE_WILDCARD
    ) {
      if (
        index !== segments.length - 1
      ) {
        throw scopeError(
          "INVALID_AUTH_SCOPE_WILDCARD",
          "Auth scope wildcard is permitted only as the final segment.",
        );
      }

      continue;
    }

    if (
      !/^[a-z0-9][a-z0-9._-]*$/i.test(
        segment,
      )
    ) {
      throw scopeError(
        "INVALID_AUTH_SCOPE",
        "Auth scope segments contain unsupported characters.",
      );
    }
  }
}


function validateScopeCollection(
  value:
    unknown,

  path:
    string,
): asserts value is readonly AuthScope[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw scopeError(
      "INVALID_AUTH_SCOPE_COLLECTION",
      `${path} must be an array.`,
      path,
    );
  }

  for (
    const scope
    of value
  ) {
    validateScopeName(
      scope,
    );

    if (
      scope !== normalizeAuthScope(
        scope,
      )
    ) {
      throw scopeError(
        "NONCANONICAL_AUTH_SCOPE",
        `${path} contains a noncanonical scope.`,
        path,
      );
    }
  }

  assertUniqueStrings(
    value as readonly string[],
    path,
  );
}


/**
 * Match validation.
 */
function validateScopeMatches(
  value:
    unknown,

  path:
    string,
): asserts value is readonly AuthScopeMatch[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw scopeError(
      "INVALID_AUTH_SCOPE_MATCH",
      `${path} must be an array.`,
      path,
    );
  }

  for (
    const match
    of value
  ) {
    if (
      !isOrdinaryRecord(
        match,
      )
    ) {
      throw scopeError(
        "INVALID_AUTH_SCOPE_MATCH",
        `${path} contains an invalid match.`,
        path,
      );
    }

    validateScopeName(
      match.requested,
    );

    if (
      match.matchedBy !== undefined
    ) {
      validateScopeName(
        match.matchedBy,
      );
    }

    if (
      typeof match.matched
      !== "boolean"
    ) {
      throw scopeError(
        "INVALID_AUTH_SCOPE_MATCH",
        `${path}.matched must be boolean.`,
        path,
      );
    }

    if (
      match.matched
      !== (
        match.matchedBy
        !== undefined
      )
    ) {
      throw scopeError(
        "INVALID_AUTH_SCOPE_MATCH",
        "Scope match state does not agree with matchedBy.",
        path,
      );
    }
  }
}


/**
 * Scope-set option validation.
 */
function validateScopeSetOptions(
  value:
    unknown,
): asserts value is CreateAuthScopeSetOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw scopeError(
      "INVALID_AUTH_SCOPE_OPTIONS",
      "Auth scope-set options must be an ordinary object.",
    );
  }

  if (
    value.lowercase !== undefined
    && typeof value.lowercase
      !== "boolean"
  ) {
    throw scopeError(
      "INVALID_AUTH_SCOPE_OPTIONS",
      "Auth scope lowercase option must be boolean.",
    );
  }
}


/**
 * Error vocabulary.
 */
export type AuthScopeErrorCode =
  | "INVALID_AUTH_SCOPE_OPTIONS"
  | "INVALID_AUTH_SCOPE"
  | "NONCANONICAL_AUTH_SCOPE"
  | "AUTH_SCOPE_TOO_LONG"
  | "AUTH_SCOPE_TOO_MANY_SEGMENTS"
  | "INVALID_AUTH_SCOPE_WILDCARD"
  | "INVALID_AUTH_SCOPE_COLLECTION"
  | "INVALID_AUTH_SCOPE_REQUIREMENT"
  | "INVALID_AUTH_SCOPE_REQUIREMENT_MODE"
  | "INVALID_AUTH_SCOPE_MATCH_MODE"
  | "CONFLICTING_AUTH_SCOPE_REQUIREMENT"
  | "INVALID_AUTH_SCOPE_MATCH"
  | "INVALID_AUTH_SCOPE_EVALUATION"
  | "INVALID_AUTH_SCOPE_EVALUATION_TYPE"
  | "INVALID_AUTH_SCOPE_EVALUATION_STATUS"
  | "AUTH_SCOPE_REQUIREMENT_NOT_SATISFIED"
  | "INVALID_AUTH_SCOPE_FIELD"
  | "DUPLICATE_AUTH_SCOPE_VALUE";


export interface AuthScopeErrorOptions {
  readonly code:
    AuthScopeErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical scope structural/evaluation failure.
 */
export class AuthScopeError
  extends Error {

  readonly code:
    AuthScopeErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      AuthScopeErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "AuthScopeError";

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


function scopeError(
  code:
    AuthScopeErrorCode,

  message:
    string,

  path?:
    string,
): AuthScopeError {
  return new AuthScopeError({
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
 * Shared structural helpers.
 */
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
    throw scopeError(
      "INVALID_AUTH_SCOPE_FIELD",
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
    throw scopeError(
      "INVALID_AUTH_SCOPE_FIELD",
      `${path} cannot be empty.`,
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
      throw scopeError(
        "DUPLICATE_AUTH_SCOPE_VALUE",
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
