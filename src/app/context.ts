/**
 * NIMMS / SAI
 * Application context.
 *
 * ApplicationContext is the immutable per-operation envelope carried
 * through the application, OpenLoop, and SAI boundaries.
 *
 * It describes:
 *
 *   - who or what is making the request;
 *   - what objective has been declared;
 *   - which regime is active;
 *   - which evidence may be considered;
 *   - which authority has been claimed;
 *   - which consequence boundary has been declared;
 *   - how this operation is correlated with its runtime event;
 *   - when the operation entered the system.
 *
 * It does NOT determine:
 *
 *   - whether the observer identity is valid;
 *   - whether claimed authority is actually granted;
 *   - whether evidence is sufficient;
 *   - whether a consequence classification is correct;
 *   - whether an operation may execute;
 *   - whether an observation is true;
 *   - whether a model output should be trusted.
 *
 * Those decisions belong to OpenIAM, OpenRisk, OpenData, and the
 * appropriate SAI operator.
 *
 * Core distinction:
 *
 *   context describes
 *   OpenLoop verifies
 *   SAI operates
 */


/**
 * Origin of an application operation.
 *
 * Keep this vocabulary transport-oriented. It identifies how an
 * operation entered the application, not what authority it possesses.
 */
export type ContextOrigin =
  | "http"
  | "queue"
  | "scheduled"
  | "mcp"
  | "internal"
  | "test";


/**
 * Observer type.
 *
 * Observers are intentionally broader than human users. Tools,
 * services, and models can all contribute observations, but their
 * presence does not imply authority.
 */
export type ObserverType =
  | "human"
  | "service"
  | "tool"
  | "model"
  | "system"
  | "unknown";


/**
 * Epistemic status assigned to incoming material.
 *
 * These values remain distinct throughout the system.
 */
export type EpistemicStatus =
  | "observed"
  | "declared"
  | "inferred"
  | "generated"
  | "unknown";


/**
 * Consequence levels are descriptive classifications carried by the
 * context.
 *
 * OpenRisk remains responsible for validating or changing the
 * effective classification used for gating.
 */
export type ConsequenceLevel =
  | "C0"
  | "C1"
  | "C2"
  | "C3"
  | "C4"
  | "C5"
  | "C6";


/**
 * Observer identity as declared at the application boundary.
 *
 * OpenIAM will later verify identity, delegation, revocation, scopes,
 * and effective authority.
 */
export interface ObserverContext {
  readonly id: string;
  readonly type: ObserverType;

  /**
   * Human-readable label is optional and informational only.
   */
  readonly label?: string;

  /**
   * Source identifies the immediate origin of this observer claim.
   *
   * Examples:
   *   authenticated-user
   *   oauth-client
   *   mcp-client
   *   scheduled-runtime
   *   model-adapter
   */
  readonly source: string;
}


/**
 * Declared objective for the operation.
 *
 * Objectives should remain stable for the duration of an operation.
 * A request that changes objective should create a new context or an
 * explicitly traceable child context.
 */
export interface ObjectiveContext {
  readonly id: string;

  /**
   * Concise machine- and human-readable description.
   */
  readonly description: string;

  /**
   * Optional explicit scope boundary.
   */
  readonly scope?: readonly string[];

  /**
   * Explicit exclusions prevent downstream components from silently
   * broadening the task.
   */
  readonly outOfScope?: readonly string[];
}


/**
 * Active reasoning and execution regime.
 *
 * The fields intentionally support the session vocabulary already used
 * by the project while allowing future regime dimensions to be added
 * without weakening the canonical fields.
 */
export interface RegimeContext {
  readonly id: string;

  readonly rtt: boolean;

  readonly coherence:
    | "declared"
    | "derived"
    | "unknown";

  readonly drift:
    | "bounded"
    | "unbounded"
    | "unknown";

  readonly paradox:
    | "structural"
    | "operational"
    | "none"
    | "unknown";

  /**
   * Additional declared regime dimensions.
   *
   * These remain data until a regime service interprets them.
   */
  readonly dimensions: Readonly<
    Record<string, string | number | boolean>
  >;
}


/**
 * Evidence boundary for this operation.
 *
 * This is a declaration of what evidence is available or permitted.
 * It does not assert that any referenced evidence is valid.
 */
export interface EvidenceScope {
  /**
   * Explicit evidence record identifiers currently available.
   */
  readonly included: readonly string[];

  /**
   * Evidence identifiers explicitly excluded from consideration.
   */
  readonly excluded: readonly string[];

  /**
   * Named domains from which evidence may be retrieved.
   *
   * Examples:
   *   repository
   *   local-ledger
   *   session
   *   external-web
   */
  readonly permittedDomains: readonly string[];

  /**
   * When true, downstream components must not expand beyond the
   * declared evidence scope without creating a new attributable
   * transition.
   */
  readonly closed: boolean;
}


/**
 * Authority claim carried into OpenIAM.
 *
 * IMPORTANT:
 *
 * This is a claim, not a grant.
 */
export interface AuthorityClaim {
  readonly subject: string;

  /**
   * Requested scopes.
   */
  readonly scopes: readonly string[];

  /**
   * Optional delegation record supplied by the caller.
   *
   * OpenIAM must verify the referenced delegation before it can become
   * effective authority.
   */
  readonly delegationId?: string;

  /**
   * Human or institutional review reference, when one has been
   * supplied.
   */
  readonly reviewId?: string;
}


/**
 * Consequence declaration carried into OpenRisk.
 *
 * This is descriptive input to risk classification and gating.
 */
export interface ConsequenceContext {
  readonly declared: ConsequenceLevel;

  /**
   * Whether the initiating caller claims the requested operation can
   * be reversed.
   *
   * OpenRisk or the execution boundary may determine otherwise.
   */
  readonly reversible: boolean;

  /**
   * Known surfaces that may be affected.
   *
   * Examples:
   *   structural-memory
   *   filesystem
   *   external-api
   *   user-visible-response
   */
  readonly surfaces: readonly string[];

  /**
   * Whether the caller believes review is required.
   *
   * This cannot lower a requirement imposed by OpenRisk.
   */
  readonly reviewDeclared: boolean;
}


/**
 * Runtime timing.
 *
 * Timestamps describe when the application observed its own runtime
 * events. They are not evidence timestamps for domain observations.
 */
export interface ContextTiming {
  readonly receivedAt: string;

  /**
   * Optional time from the source event itself.
   */
  readonly sourceTime?: string;
}


/**
 * Immutable application context.
 */
export interface ApplicationContext {
  readonly id: string;
  readonly correlationId: string;
  readonly parentContextId?: string;

  readonly origin: ContextOrigin;

  readonly observer: ObserverContext;
  readonly objective: ObjectiveContext;
  readonly regime: RegimeContext;
  readonly evidence: EvidenceScope;
  readonly authority: AuthorityClaim;
  readonly consequence: ConsequenceContext;
  readonly timing: ContextTiming;

  /**
   * Epistemic status of the initiating material.
   */
  readonly epistemicStatus: EpistemicStatus;

  /**
   * Arbitrary labels may help routing, diagnostics, tests, or future
   * policy selection.
   *
   * Labels carry no authority.
   */
  readonly labels: readonly string[];
}


/**
 * Input used to construct an ApplicationContext.
 *
 * Identifiers and timestamps may be supplied by tests or trusted
 * adapters; otherwise they are generated at the application boundary.
 */
export interface CreateApplicationContextInput {
  readonly id?: string;
  readonly correlationId: string;
  readonly parentContextId?: string;

  readonly origin: ContextOrigin;

  readonly observer: ObserverContext;
  readonly objective: ObjectiveContext;

  readonly regime?: PartialRegimeContext;
  readonly evidence?: PartialEvidenceScope;
  readonly authority?: PartialAuthorityClaim;
  readonly consequence?: PartialConsequenceContext;

  readonly epistemicStatus?: EpistemicStatus;
  readonly labels?: readonly string[];

  readonly receivedAt?: string;
  readonly sourceTime?: string;
}


/**
 * Partial inputs use conservative defaults.
 *
 * Missing declarations do not become implicit permissions.
 */
export interface PartialRegimeContext {
  readonly id?: string;
  readonly rtt?: boolean;
  readonly coherence?: RegimeContext["coherence"];
  readonly drift?: RegimeContext["drift"];
  readonly paradox?: RegimeContext["paradox"];
  readonly dimensions?: Readonly<
    Record<string, string | number | boolean>
  >;
}


export interface PartialEvidenceScope {
  readonly included?: readonly string[];
  readonly excluded?: readonly string[];
  readonly permittedDomains?: readonly string[];
  readonly closed?: boolean;
}


export interface PartialAuthorityClaim {
  readonly subject?: string;
  readonly scopes?: readonly string[];
  readonly delegationId?: string;
  readonly reviewId?: string;
}


export interface PartialConsequenceContext {
  readonly declared?: ConsequenceLevel;
  readonly reversible?: boolean;
  readonly surfaces?: readonly string[];
  readonly reviewDeclared?: boolean;
}


/**
 * Create a canonical immutable ApplicationContext.
 *
 * Defaults intentionally represent minimum authority and minimum
 * consequence:
 *
 *   authority.scopes = []
 *   consequence      = C0
 *   evidence         = closed
 *
 * Context construction does not authorize the resulting operation.
 */
export function createApplicationContext(
  input: CreateApplicationContextInput,
): ApplicationContext {
  validateRequiredString(
    input.correlationId,
    "correlationId",
  );

  validateObserver(input.observer);
  validateObjective(input.objective);

  const context: ApplicationContext = {
    id:
      input.id
      ?? createContextId(),

    correlationId:
      input.correlationId,

    ...(input.parentContextId !== undefined
      ? {
          parentContextId:
            input.parentContextId,
        }
      : {}),

    origin:
      input.origin,

    observer:
      freezeObserver(input.observer),

    objective:
      freezeObjective(input.objective),

    regime:
      createRegimeContext(input.regime),

    evidence:
      createEvidenceScope(input.evidence),

    authority:
      createAuthorityClaim(
        input.authority,
        input.observer.id,
      ),

    consequence:
      createConsequenceContext(
        input.consequence,
      ),

    timing: Object.freeze({
      receivedAt:
        normalizeTimestamp(
          input.receivedAt
          ?? new Date().toISOString(),
          "receivedAt",
        ),

      ...(input.sourceTime !== undefined
        ? {
            sourceTime:
              normalizeTimestamp(
                input.sourceTime,
                "sourceTime",
              ),
          }
        : {}),
    }),

    epistemicStatus:
      input.epistemicStatus
      ?? "declared",

    labels:
      freezeStrings(
        input.labels
        ?? [],
      ),
  };

  validateApplicationContext(context);

  return deepFreeze(context);
}


/**
 * Create a child context for a new attributable operation.
 *
 * Parent context is never mutated.
 *
 * The child inherits descriptive state, but callers must explicitly
 * supply the new objective. This prevents a child operation from
 * silently changing an objective while appearing to be the same
 * operation.
 */
export function createChildContext(
  parent: ApplicationContext,
  input: {
    readonly objective: ObjectiveContext;
    readonly origin?: ContextOrigin;
    readonly observer?: ObserverContext;
    readonly regime?: PartialRegimeContext;
    readonly evidence?: PartialEvidenceScope;
    readonly authority?: PartialAuthorityClaim;
    readonly consequence?: PartialConsequenceContext;
    readonly epistemicStatus?: EpistemicStatus;
    readonly labels?: readonly string[];
    readonly sourceTime?: string;
  },
): ApplicationContext {
  return createApplicationContext({
    correlationId:
      parent.correlationId,

    parentContextId:
      parent.id,

    origin:
      input.origin
      ?? parent.origin,

    observer:
      input.observer
      ?? parent.observer,

    objective:
      input.objective,

    regime: {
      id:
        input.regime?.id
        ?? parent.regime.id,

      rtt:
        input.regime?.rtt
        ?? parent.regime.rtt,

      coherence:
        input.regime?.coherence
        ?? parent.regime.coherence,

      drift:
        input.regime?.drift
        ?? parent.regime.drift,

      paradox:
        input.regime?.paradox
        ?? parent.regime.paradox,

      dimensions: {
        ...parent.regime.dimensions,
        ...(
          input.regime?.dimensions
          ?? {}
        ),
      },
    },

    evidence: {
      included:
        input.evidence?.included
        ?? parent.evidence.included,

      excluded:
        input.evidence?.excluded
        ?? parent.evidence.excluded,

      permittedDomains:
        input.evidence?.permittedDomains
        ?? parent.evidence.permittedDomains,

      closed:
        input.evidence?.closed
        ?? parent.evidence.closed,
    },

authority: {
  subject:
    input.authority?.subject
    ?? parent.authority.subject,

  scopes:
    input.authority?.scopes
    ?? parent.authority.scopes,

  ...((input.authority?.delegationId
    ?? parent.authority.delegationId) !== undefined
    ? {
        delegationId:
          input.authority?.delegationId
          ?? parent.authority.delegationId,
      }
    : {}),

  ...((input.authority?.reviewId
    ?? parent.authority.reviewId) !== undefined
    ? {
        reviewId:
          input.authority?.reviewId
          ?? parent.authority.reviewId,
      }
    : {}),
},

    consequence: {
      declared:
        input.consequence?.declared
        ?? parent.consequence.declared,

      reversible:
        input.consequence?.reversible
        ?? parent.consequence.reversible,

      surfaces:
        input.consequence?.surfaces
        ?? parent.consequence.surfaces,

      reviewDeclared:
        input.consequence?.reviewDeclared
        ?? parent.consequence.reviewDeclared,
    },

    epistemicStatus:
      input.epistemicStatus
      ?? parent.epistemicStatus,

    labels:
      input.labels
      ?? parent.labels,

...(input.sourceTime !== undefined
  ? {
      sourceTime:
        input.sourceTime,
    }
  : {}),
  });
}


/**
 * Default regime.
 *
 * RTT is deliberately disabled unless explicitly declared.
 *
 * Unknown state remains preferable to invented certainty.
 */
function createRegimeContext(
  input: PartialRegimeContext = {},
): RegimeContext {
  return Object.freeze({
    id:
      input.id
      ?? "default",

    rtt:
      input.rtt
      ?? false,

    coherence:
      input.coherence
      ?? "unknown",

    drift:
      input.drift
      ?? "unknown",

    paradox:
      input.paradox
      ?? "unknown",

    dimensions:
      Object.freeze({
        ...(
          input.dimensions
          ?? {}
        ),
      }),
  });
}


/**
 * Evidence defaults to a closed, empty scope.
 *
 * This prevents missing configuration from becoming permission to
 * retrieve arbitrary evidence.
 */
function createEvidenceScope(
  input: PartialEvidenceScope = {},
): EvidenceScope {
  const included = freezeStrings(
    input.included
    ?? [],
  );

  const excluded = freezeStrings(
    input.excluded
    ?? [],
  );

  assertNoOverlap(
    included,
    excluded,
    "Evidence cannot be both included and excluded.",
  );

  return Object.freeze({
    included,
    excluded,

    permittedDomains:
      freezeStrings(
        input.permittedDomains
        ?? [],
      ),

    closed:
      input.closed
      ?? true,
  });
}


/**
 * Authority defaults to no scopes.
 *
 * The default subject is the declared observer identity, but OpenIAM
 * must still verify that identity before any authority becomes
 * effective.
 */
function createAuthorityClaim(
  input: PartialAuthorityClaim = {},
  observerId: string,
): AuthorityClaim {
  const subject =
    input.subject
    ?? observerId;

  validateRequiredString(
    subject,
    "authority.subject",
  );

  return Object.freeze({
    subject,

    scopes:
      freezeStrings(
        input.scopes
        ?? [],
      ),

    ...(input.delegationId !== undefined
      ? {
          delegationId:
            input.delegationId,
        }
      : {}),

    ...(input.reviewId !== undefined
      ? {
          reviewId:
            input.reviewId,
        }
      : {}),
  });
}


/**
 * Consequence defaults to internal observation.
 *
 * No missing declaration can silently become an external action.
 */
function createConsequenceContext(
  input: PartialConsequenceContext = {},
): ConsequenceContext {
  return Object.freeze({
    declared:
      input.declared
      ?? "C0",

    reversible:
      input.reversible
      ?? true,

    surfaces:
      freezeStrings(
        input.surfaces
        ?? [],
      ),

    reviewDeclared:
      input.reviewDeclared
      ?? false,
  });
}


/**
 * Validate cross-field application-context invariants.
 */
function validateApplicationContext(
  context: ApplicationContext,
): void {
  validateRequiredString(
    context.id,
    "id",
  );

  validateRequiredString(
    context.correlationId,
    "correlationId",
  );

  if (
    context.parentContextId !== undefined
    && context.parentContextId === context.id
  ) {
    throw new ContextError(
      "SELF_PARENT_CONTEXT",
      "An application context cannot be its own parent.",
    );
  }

  validateAuthorityIdentifiers(
    context.authority,
  );
}


/**
 * Validate the observer declaration.
 */
function validateObserver(
  observer: ObserverContext,
): void {
  validateRequiredString(
    observer.id,
    "observer.id",
  );

  validateRequiredString(
    observer.source,
    "observer.source",
  );

  if (
    observer.label !== undefined
    && observer.label.trim().length === 0
  ) {
    throw new ContextError(
      "INVALID_OBSERVER_LABEL",
      "observer.label cannot be empty when supplied.",
    );
  }
}


/**
 * Validate the objective declaration.
 */
function validateObjective(
  objective: ObjectiveContext,
): void {
  validateRequiredString(
    objective.id,
    "objective.id",
  );

  validateRequiredString(
    objective.description,
    "objective.description",
  );

  const scope = objective.scope ?? [];
  const outOfScope =
    objective.outOfScope
    ?? [];

  assertNoOverlap(
    scope,
    outOfScope,
    "Objective scope and out-of-scope declarations overlap.",
  );
}


function validateAuthorityIdentifiers(
  authority: AuthorityClaim,
): void {
  if (authority.delegationId !== undefined) {
    validateRequiredString(
      authority.delegationId,
      "authority.delegationId",
    );
  }

  if (authority.reviewId !== undefined) {
    validateRequiredString(
      authority.reviewId,
      "authority.reviewId",
    );
  }
}


/**
 * Timestamp validation is intentionally syntactic.
 *
 * It confirms that JavaScript recognizes the supplied timestamp. It
 * does not infer chronology, trust source clocks, or assign evidentiary
 * meaning.
 */
function normalizeTimestamp(
  value: string,
  field: string,
): string {
  const parsed = Date.parse(value);

  if (Number.isNaN(parsed)) {
    throw new ContextError(
      "INVALID_TIMESTAMP",
      `${field} is not a valid timestamp.`,
    );
  }

  return new Date(parsed).toISOString();
}


function validateRequiredString(
  value: string,
  field: string,
): void {
  if (value.trim().length === 0) {
    throw new ContextError(
      "MISSING_CONTEXT_VALUE",
      `${field} cannot be empty.`,
    );
  }
}


/**
 * Freeze and de-duplicate a string collection.
 *
 * Empty entries are rejected rather than silently discarded.
 */
function freezeStrings(
  values: readonly string[],
): readonly string[] {
  const normalized: string[] = [];

  for (const value of values) {
    validateRequiredString(
      value,
      "context collection value",
    );

    if (!normalized.includes(value)) {
      normalized.push(value);
    }
  }

  return Object.freeze(normalized);
}


function freezeObserver(
  observer: ObserverContext,
): ObserverContext {
  return Object.freeze({
    id:
      observer.id,

    type:
      observer.type,

    source:
      observer.source,

    ...(observer.label !== undefined
      ? {
          label:
            observer.label,
        }
      : {}),
  });
}


function freezeObjective(
  objective: ObjectiveContext,
): ObjectiveContext {
  return Object.freeze({
    id:
      objective.id,

    description:
      objective.description,

    ...(objective.scope !== undefined
      ? {
          scope:
            freezeStrings(
              objective.scope,
            ),
        }
      : {}),

    ...(objective.outOfScope !== undefined
      ? {
          outOfScope:
            freezeStrings(
              objective.outOfScope,
            ),
        }
      : {}),
  });
}


function assertNoOverlap(
  first: readonly string[],
  second: readonly string[],
  message: string,
): void {
  const secondSet =
    new Set(second);

  const overlap =
    first.filter(
      value =>
        secondSet.has(value),
    );

  if (overlap.length > 0) {
    throw new ContextError(
      "CONTEXT_SCOPE_CONFLICT",
      `${message} Conflicting value: ${overlap[0]}`,
    );
  }
}


function createContextId(): string {
  return `ctx_${crypto.randomUUID()}`;
}


/**
 * ContextError represents malformed or internally contradictory
 * application context.
 *
 * It does not represent an OpenIAM denial, OpenRisk gate, evidentiary
 * conflict, or SAI resolution result.
 */
export class ContextError extends Error {
  readonly code: string;

  constructor(
    code: string,
    message: string,
  ) {
    super(message);

    this.name = "ContextError";
    this.code = code;
  }
}


/**
 * Recursively freeze context state.
 *
 * The operation context must not mutate while crossing structural
 * boundaries. Changes create child contexts or explicit transitions.
 */
function deepFreeze<T>(
  value: T,
): T {
  if (
    value === null
    || typeof value !== "object"
  ) {
    return value;
  }

  for (
    const child
    of Object.values(
      value as Record<string, unknown>,
    )
  ) {
    deepFreeze(child);
  }

  return Object.freeze(value);
}
