/**
 * NIMMS / Auth
 * Canonical authorization boundary.
 *
 * Authorization evaluates an explicitly identified principal, requested
 * action, resource, and context against an injected policy.
 *
 * It preserves:
 *
 *   - explicit principal identity;
 *   - explicit action identity;
 *   - explicit resource identity;
 *   - explicit policy evaluation;
 *   - deny-by-default behavior;
 *   - immutable authorization decisions;
 *   - evidence, assumptions, unknowns, and conflicts;
 *   - reasoning attribution;
 *   - evaluation timestamps.
 *
 * It does NOT:
 *
 *   - authenticate principals;
 *   - verify credentials;
 *   - establish identity ownership;
 *   - infer permissions;
 *   - grant authority from role names alone;
 *   - execute authorized actions;
 *   - persist authorization decisions;
 *   - treat authorization as proof of safety;
 *   - treat authorization as user confirmation;
 *   - invoke an LLM.
 *
 * Core invariants:
 *
 *   identified principal    != authenticated principal
 *   authenticated principal != authorized principal
 *   role declared           != permission granted
 *   policy matched          != action executed
 *   authorization allowed   != action safe
 *   authorization allowed   != confirmation granted
 *   authorization denied    != principal malicious
 *   evidence referenced     != evidence verified
 *   missing policy          == deny
 */

import type {
  ReasoningAttribution,
} from "../reasoning/reasoner";

import type {
  ToolValue,
} from "../tools/tool";

import {
  isToolValue,
} from "../tools/tool";


/**
 * Structural discriminator.
 */
export const AUTHORIZATION_DECISION_TYPE =
  "nimms-authorization-decision" as const;


/**
 * Stable identifiers.
 */
export type AuthorizationDecisionId =
  string;


export type AuthorizationPolicyId =
  string;


/**
 * Authorization outcomes.
 */
export const AUTHORIZATION_DECISIONS =
  Object.freeze([
    "allow",
    "deny",
  ] as const);


export type AuthorizationDecision =
  typeof AUTHORIZATION_DECISIONS[number];


/**
 * Principal kinds.
 *
 * Authentication belongs outside this module. These values describe the
 * principal presented for authorization only.
 */
export const AUTHORIZATION_PRINCIPAL_KINDS =
  Object.freeze([
    "user",
    "person",
    "agent",
    "system",
    "service",
    "process",
    "external",
    "anonymous",
    "custom",
    "unknown",
  ] as const);


export type AuthorizationPrincipalKind =
  typeof AUTHORIZATION_PRINCIPAL_KINDS[number];


/**
 * Resource kinds.
 */
export const AUTHORIZATION_RESOURCE_KINDS =
  Object.freeze([
    "tool",
    "observation",
    "relation",
    "state",
    "decision",
    "lineage",
    "memory",
    "evidence",
    "model",
    "session",
    "repository",
    "resource",
    "custom",
    "unknown",
  ] as const);


export type AuthorizationResourceKind =
  typeof AUTHORIZATION_RESOURCE_KINDS[number];


/**
 * Diagnostic severity.
 */
export const AUTHORIZATION_DIAGNOSTIC_SEVERITIES =
  Object.freeze([
    "information",
    "warning",
    "error",
  ] as const);


export type AuthorizationDiagnosticSeverity =
  typeof AUTHORIZATION_DIAGNOSTIC_SEVERITIES[number];


/**
 * Explicit principal.
 *
 * The principal may contain roles and claims established by an upstream
 * authentication or identity boundary. This module does not verify them.
 */
export interface AuthorizationPrincipal {
  readonly id:
    string;

  readonly kind:
    AuthorizationPrincipalKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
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
}


/**
 * Explicit resource.
 */
export interface AuthorizationResource {
  readonly id:
    string;

  readonly kind:
    AuthorizationResourceKind;

  /**
   * Required when kind is custom.
   */
  readonly customKind?:
    string;

  readonly ownerId?:
    string;

  readonly attributes:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

  readonly unknowns:
    readonly string[];
}


/**
 * Explicit requested action.
 *
 * Action names are structural identifiers such as:
 *
 *   tool.execute
 *   evidence.read
 *   observation.create
 *   model.generate
 *
 * This module does not prescribe a global action vocabulary.
 */
export interface AuthorizationAction {
  readonly name:
    string;

  readonly mutating:
    boolean;

  readonly attributes:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;
}


/**
 * Additional evaluation context.
 */
export interface AuthorizationContext {
  readonly attributes:
    Readonly<
      Record<
        string,
        ToolValue
      >
    >;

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
 * Canonical authorization request.
 */
export interface AuthorizationRequest {
  readonly principal:
    AuthorizationPrincipal;

  readonly action:
    AuthorizationAction;

  readonly resource:
    AuthorizationResource;

  readonly context:
    AuthorizationContext;

  readonly attribution:
    ReasoningAttribution;
}


/**
 * Policy-evaluation diagnostic.
 */
export interface AuthorizationDiagnostic {
  readonly code:
    string;

  readonly severity:
    AuthorizationDiagnosticSeverity;

  readonly message:
    string;

  readonly path?:
    string;
}


/**
 * Result returned by one policy.
 */
export interface AuthorizationPolicyResult {
  readonly decision:
    AuthorizationDecision;

  readonly reason:
    string;

  readonly diagnostics:
    readonly AuthorizationDiagnostic[];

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
 * Policy evaluation boundary.
 */
export interface AuthorizationPolicy {
  readonly id:
    AuthorizationPolicyId;

  evaluate(
    request:
      AuthorizationRequest,
  ):
    | AuthorizationPolicyResult
    | Promise<
        AuthorizationPolicyResult
      >;
}


/**
 * Canonical immutable decision artifact.
 */
export interface AuthorizationResult {
  readonly id:
    AuthorizationDecisionId;

  readonly type:
    typeof AUTHORIZATION_DECISION_TYPE;

  readonly policyId:
    AuthorizationPolicyId;

  readonly principal:
    AuthorizationPrincipal;

  readonly action:
    AuthorizationAction;

  readonly resource:
    AuthorizationResource;

  readonly decision:
    AuthorizationDecision;

  readonly reason:
    string;

  readonly diagnostics:
    readonly AuthorizationDiagnostic[];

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

  readonly evaluatedAt:
    string;
}


/**
 * Runtime.
 */
export interface AuthorizationRuntime {
  readonly now:
    () => string;

  readonly createId:
    (
      prefix:
        string,
    ) => string;
}


/**
 * Authorization options.
 */
export interface AuthorizeOptions {
  /**
   * An omitted policy means deny.
   */
  readonly policy?:
    AuthorizationPolicy;

  readonly runtime?:
    Partial<
      AuthorizationRuntime
    >;
}


/**
 * Canonical deny-by-default authorization operation.
 */
export async function authorize(
  request:
    AuthorizationRequest,

  options:
    AuthorizeOptions = {},
): Promise<
  AuthorizationResult
> {
  assertAuthorizationRequest(
    request,
  );

  validateOptions(
    options,
  );

  const runtime =
    createRuntime(
      options.runtime,
    );

  const evaluatedAt =
    runtime.now();

  validateTimestamp(
    evaluatedAt,
    "authorization.evaluatedAt",
  );

  if (
    options.policy === undefined
  ) {
    return createAuthorizationResult({
      request,

      policyId:
        "nimms.authorization.default-deny",

      decision:
        "deny",

      reason:
        "No authorization policy was supplied.",

      diagnostics: [
        {
          code:
            "authorization-policy-missing",

          severity:
            "warning",

          message:
            "Authorization was denied because no policy was supplied.",
        },
      ],

      evidenceIds:
        Object.freeze([]),

      assumptionIds:
        Object.freeze([]),

      unknowns: [
        "No policy evaluation was available for this authorization request.",
      ],

      conflicts:
        Object.freeze([]),

      evaluatedAt,

      runtime,
    });
  }

  const policy =
    options.policy;

  validatePolicy(
    policy,
  );

  let policyResult:
    AuthorizationPolicyResult;

  try {
    policyResult =
      await policy.evaluate(
        freezeAuthorizationRequest(
          request,
        ),
      );
  } catch (
    error:
      unknown
  ) {
    return createAuthorizationResult({
      request,

      policyId:
        policy.id,

      decision:
        "deny",

      reason:
        "Authorization policy evaluation failed.",

      diagnostics: [
        diagnosticFromError(
          error,
        ),
      ],

      evidenceIds:
        Object.freeze([]),

      assumptionIds:
        Object.freeze([]),

      unknowns: [
        "Authorization was denied because policy evaluation did not complete successfully.",
      ],

      conflicts:
        Object.freeze([]),

      evaluatedAt,

      runtime,
    });
  }

  validatePolicyResult(
    policyResult,
  );

  return createAuthorizationResult({
    request,

    policyId:
      policy.id,

    decision:
      policyResult.decision,

    reason:
      policyResult.reason,

    diagnostics:
      policyResult.diagnostics,

    evidenceIds:
      uniqueStrings([
        ...request.context.evidenceIds,
        ...policyResult.evidenceIds,
      ]),

    assumptionIds:
      uniqueStrings([
        ...request.context.assumptionIds,
        ...policyResult.assumptionIds,
      ]),

    unknowns:
      uniqueStrings([
        ...request.context.unknowns,
        ...policyResult.unknowns,
      ]),

    conflicts:
      uniqueStrings([
        ...request.context.conflicts,
        ...policyResult.conflicts,
      ]),

    evaluatedAt,

    runtime,
  });
}


/**
 * Explicit deny policy.
 *
 * Useful as a stable default and in tests.
 */
export const DENY_ALL_AUTHORIZATION_POLICY:
  AuthorizationPolicy =
  Object.freeze({
    id:
      "nimms.authorization.deny-all",

    evaluate(
      _request:
        AuthorizationRequest,
    ): AuthorizationPolicyResult {
      return deepFreeze({
        decision:
          "deny",

        reason:
          "The deny-all authorization policy rejects every request.",

        diagnostics: [
          {
            code:
              "deny-all-policy",

            severity:
              "information",

            message:
              "The configured authorization policy denies all actions.",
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
      });
    },
  });


/**
 * Explicit allow policy.
 *
 * This policy should be selected deliberately. Its existence must not be
 * treated as the system default.
 */
export const ALLOW_ALL_AUTHORIZATION_POLICY:
  AuthorizationPolicy =
  Object.freeze({
    id:
      "nimms.authorization.allow-all",

    evaluate(
      _request:
        AuthorizationRequest,
    ): AuthorizationPolicyResult {
      return deepFreeze({
        decision:
          "allow",

        reason:
          "The explicitly configured allow-all policy permits the request.",

        diagnostics: [
          {
            code:
              "allow-all-policy",

            severity:
              "warning",

            message:
              "Authorization was granted by an explicitly configured allow-all policy.",
          },
        ],

        evidenceIds:
          Object.freeze([]),

        assumptionIds: [
          "The caller intentionally selected the allow-all authorization policy.",
        ],

        unknowns:
          Object.freeze([]),

        conflicts:
          Object.freeze([]),
      });
    },
  });


/**
 * Return whether a canonical result permits the requested action.
 */
export function isAuthorized(
  result:
    AuthorizationResult,
): boolean {
  assertAuthorizationResult(
    result,
  );

  return result.decision
    === "allow";
}


/**
 * Require an allowed result.
 *
 * This helper checks a previously materialized decision only. It does not
 * execute the underlying action.
 */
export function requireAuthorization(
  result:
    AuthorizationResult,
): void {
  assertAuthorizationResult(
    result,
  );

  if (
    result.decision !== "allow"
  ) {
    throw authorizationError(
      "AUTHORIZATION_DENIED",
      result.reason,
    );
  }
}


/**
 * Validate a canonical authorization request.
 */
export function assertAuthorizationRequest(
  value:
    unknown,
): asserts value is AuthorizationRequest {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw authorizationError(
      "INVALID_AUTHORIZATION_REQUEST",
      "Authorization request must be an ordinary object.",
    );
  }

  validatePrincipal(
    value.principal,
  );

  validateAction(
    value.action,
  );

  validateResource(
    value.resource,
  );

  validateContext(
    value.context,
  );

  validateAttribution(
    value.attribution,
  );
}


/**
 * Non-throwing request guard.
 */
export function isAuthorizationRequest(
  value:
    unknown,
): value is AuthorizationRequest {
  try {
    assertAuthorizationRequest(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Validate one canonical decision artifact.
 */
export function assertAuthorizationResult(
  value:
    unknown,
): asserts value is AuthorizationResult {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw authorizationError(
      "INVALID_AUTHORIZATION_RESULT",
      "Authorization result must be an ordinary object.",
    );
  }

  if (
    value.type
    !== AUTHORIZATION_DECISION_TYPE
  ) {
    throw authorizationError(
      "INVALID_AUTHORIZATION_RESULT_TYPE",
      "Authorization result has an invalid type discriminator.",
    );
  }

  validateRequiredString(
    value.id,
    "authorizationResult.id",
  );

  validateRequiredString(
    value.policyId,
    "authorizationResult.policyId",
  );

  validatePrincipal(
    value.principal,
  );

  validateAction(
    value.action,
  );

  validateResource(
    value.resource,
  );

  if (
    !isAuthorizationDecision(
      value.decision,
    )
  ) {
    throw authorizationError(
      "INVALID_AUTHORIZATION_DECISION",
      "Authorization result has an unsupported decision.",
    );
  }

  validateRequiredString(
    value.reason,
    "authorizationResult.reason",
  );

  validateDiagnostics(
    value.diagnostics,
  );

  validateStringCollection(
    value.evidenceIds,
    "authorizationResult.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "authorizationResult.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "authorizationResult.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "authorizationResult.conflicts",
  );

  validateAttribution(
    value.attribution,
  );

  validateTimestamp(
    value.evaluatedAt,
    "authorizationResult.evaluatedAt",
  );
}


/**
 * Non-throwing result guard.
 */
export function isAuthorizationResult(
  value:
    unknown,
): value is AuthorizationResult {
  try {
    assertAuthorizationResult(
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
export function isAuthorizationDecision(
  value:
    unknown,
): value is AuthorizationDecision {
  return includesString(
    AUTHORIZATION_DECISIONS,
    value,
  );
}


export function isAuthorizationPrincipalKind(
  value:
    unknown,
): value is AuthorizationPrincipalKind {
  return includesString(
    AUTHORIZATION_PRINCIPAL_KINDS,
    value,
  );
}


export function isAuthorizationResourceKind(
  value:
    unknown,
): value is AuthorizationResourceKind {
  return includesString(
    AUTHORIZATION_RESOURCE_KINDS,
    value,
  );
}


export function isAuthorizationDiagnosticSeverity(
  value:
    unknown,
): value is AuthorizationDiagnosticSeverity {
  return includesString(
    AUTHORIZATION_DIAGNOSTIC_SEVERITIES,
    value,
  );
}


/**
 * Materialize one immutable decision artifact.
 */
function createAuthorizationResult(
  input:
    {
      readonly request:
        AuthorizationRequest;

      readonly policyId:
        AuthorizationPolicyId;

      readonly decision:
        AuthorizationDecision;

      readonly reason:
        string;

      readonly diagnostics:
        readonly AuthorizationDiagnostic[];

      readonly evidenceIds:
        readonly string[];

      readonly assumptionIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];

      readonly evaluatedAt:
        string;

      readonly runtime:
        AuthorizationRuntime;
    },
): AuthorizationResult {
  const result:
    AuthorizationResult = {
    id:
      createRuntimeId(
        input.runtime,
        "authorization_decision",
      ),

    type:
      AUTHORIZATION_DECISION_TYPE,

    policyId:
      input.policyId,

    principal:
      freezePrincipal(
        input.request.principal,
      ),

    action:
      freezeAction(
        input.request.action,
      ),

    resource:
      freezeResource(
        input.request.resource,
      ),

    decision:
      input.decision,

    reason:
      input.reason,

    diagnostics:
      deepFreeze([
        ...input.diagnostics,
      ]),

    evidenceIds:
      uniqueStrings(
        input.evidenceIds,
      ),

    assumptionIds:
      uniqueStrings(
        input.assumptionIds,
      ),

    unknowns:
      uniqueStrings(
        input.unknowns,
      ),

    conflicts:
      uniqueStrings(
        input.conflicts,
      ),

    attribution:
      freezeAttribution(
        input.request.attribution,
      ),

    evaluatedAt:
      input.evaluatedAt,
  };

  assertAuthorizationResult(
    result,
  );

  return deepFreeze(
    result,
  );
}


/**
 * Principal validation.
 */
function validatePrincipal(
  value:
    unknown,
): asserts value is AuthorizationPrincipal {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw authorizationError(
      "INVALID_AUTHORIZATION_PRINCIPAL",
      "Authorization principal must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "authorizationPrincipal.id",
  );

  if (
    !isAuthorizationPrincipalKind(
      value.kind,
    )
  ) {
    throw authorizationError(
      "INVALID_AUTHORIZATION_PRINCIPAL_KIND",
      "Authorization principal has an unsupported kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    "authorizationPrincipal.customKind",
  );

  validateStringCollection(
    value.roles,
    "authorizationPrincipal.roles",
  );

  validatePortableObject(
    value.claims,
    "authorizationPrincipal.claims",
  );

  validateStringCollection(
    value.unknowns,
    "authorizationPrincipal.unknowns",
  );

  if (
    value.kind === "unknown"
    && value.unknowns.length === 0
  ) {
    throw authorizationError(
      "UNKNOWN_AUTHORIZATION_PRINCIPAL_WITHOUT_UNKNOWN",
      "Unknown principal requires an explicit unknown.",
    );
  }
}


/**
 * Action validation.
 */
function validateAction(
  value:
    unknown,
): asserts value is AuthorizationAction {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw authorizationError(
      "INVALID_AUTHORIZATION_ACTION",
      "Authorization action must be an ordinary object.",
    );
  }

  validateStructuralName(
    value.name,
    "authorizationAction.name",
  );

  if (
    typeof value.mutating
    !== "boolean"
  ) {
    throw authorizationError(
      "INVALID_AUTHORIZATION_ACTION",
      "Authorization action mutating declaration must be boolean.",
    );
  }

  validatePortableObject(
    value.attributes,
    "authorizationAction.attributes",
  );
}


/**
 * Resource validation.
 */
function validateResource(
  value:
    unknown,
): asserts value is AuthorizationResource {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw authorizationError(
      "INVALID_AUTHORIZATION_RESOURCE",
      "Authorization resource must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "authorizationResource.id",
  );

  if (
    !isAuthorizationResourceKind(
      value.kind,
    )
  ) {
    throw authorizationError(
      "INVALID_AUTHORIZATION_RESOURCE_KIND",
      "Authorization resource has an unsupported kind.",
    );
  }

  validateCustomVocabulary(
    value.kind,
    value.customKind,
    "authorizationResource.customKind",
  );

  if (
    value.ownerId !== undefined
  ) {
    validateRequiredString(
      value.ownerId,
      "authorizationResource.ownerId",
    );
  }

  validatePortableObject(
    value.attributes,
    "authorizationResource.attributes",
  );

  validateStringCollection(
    value.unknowns,
    "authorizationResource.unknowns",
  );

  if (
    value.kind === "unknown"
    && value.unknowns.length === 0
  ) {
    throw authorizationError(
      "UNKNOWN_AUTHORIZATION_RESOURCE_WITHOUT_UNKNOWN",
      "Unknown resource requires an explicit unknown.",
    );
  }
}


/**
 * Context validation.
 */
function validateContext(
  value:
    unknown,
): asserts value is AuthorizationContext {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw authorizationError(
      "INVALID_AUTHORIZATION_CONTEXT",
      "Authorization context must be an ordinary object.",
    );
  }

  validatePortableObject(
    value.attributes,
    "authorizationContext.attributes",
  );

  validateStringCollection(
    value.evidenceIds,
    "authorizationContext.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "authorizationContext.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "authorizationContext.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "authorizationContext.conflicts",
  );
}


/**
 * Policy validation.
 */
function validatePolicy(
  value:
    unknown,
): asserts value is AuthorizationPolicy {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw authorizationError(
      "INVALID_AUTHORIZATION_POLICY",
      "Authorization policy must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "authorizationPolicy.id",
  );

  if (
    typeof value.evaluate
    !== "function"
  ) {
    throw authorizationError(
      "INVALID_AUTHORIZATION_POLICY",
      "Authorization policy must expose an evaluate function.",
    );
  }
}


function validatePolicyResult(
  value:
    unknown,
): asserts value is AuthorizationPolicyResult {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw authorizationError(
      "INVALID_AUTHORIZATION_POLICY_RESULT",
      "Authorization policy result must be an ordinary object.",
    );
  }

  if (
    !isAuthorizationDecision(
      value.decision,
    )
  ) {
    throw authorizationError(
      "INVALID_AUTHORIZATION_DECISION",
      "Authorization policy returned an unsupported decision.",
    );
  }

  validateRequiredString(
    value.reason,
    "authorizationPolicyResult.reason",
  );

  validateDiagnostics(
    value.diagnostics,
  );

  validateStringCollection(
    value.evidenceIds,
    "authorizationPolicyResult.evidenceIds",
  );

  validateStringCollection(
    value.assumptionIds,
    "authorizationPolicyResult.assumptionIds",
  );

  validateStringCollection(
    value.unknowns,
    "authorizationPolicyResult.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "authorizationPolicyResult.conflicts",
  );
}


/**
 * Diagnostics validation.
 */
function validateDiagnostics(
  value:
    unknown,
): asserts value is readonly AuthorizationDiagnostic[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw authorizationError(
      "INVALID_AUTHORIZATION_DIAGNOSTICS",
      "Authorization diagnostics must be an array.",
    );
  }

  for (
    const diagnostic
    of value
  ) {
    if (
      !isOrdinaryRecord(
        diagnostic,
      )
    ) {
      throw authorizationError(
        "INVALID_AUTHORIZATION_DIAGNOSTIC",
        "Authorization diagnostic must be an ordinary object.",
      );
    }

    validateRequiredString(
      diagnostic.code,
      "authorizationDiagnostic.code",
    );

    if (
      !isAuthorizationDiagnosticSeverity(
        diagnostic.severity,
      )
    ) {
      throw authorizationError(
        "INVALID_AUTHORIZATION_DIAGNOSTIC",
        "Authorization diagnostic has an unsupported severity.",
      );
    }

    validateRequiredString(
      diagnostic.message,
      "authorizationDiagnostic.message",
    );

    if (
      diagnostic.path !== undefined
    ) {
      validateRequiredString(
        diagnostic.path,
        "authorizationDiagnostic.path",
      );
    }
  }
}


/**
 * Options validation.
 */
function validateOptions(
  value:
    unknown,
): asserts value is AuthorizeOptions {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw authorizationError(
      "INVALID_AUTHORIZATION_OPTIONS",
      "Authorization options must be an ordinary object.",
    );
  }

  if (
    value.policy !== undefined
  ) {
    validatePolicy(
      value.policy,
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


/**
 * Error vocabulary.
 */
export type AuthorizationErrorCode =
  | "INVALID_AUTHORIZATION_OPTIONS"
  | "INVALID_AUTHORIZATION_REQUEST"
  | "INVALID_AUTHORIZATION_RESULT"
  | "INVALID_AUTHORIZATION_RESULT_TYPE"
  | "INVALID_AUTHORIZATION_DECISION"
  | "INVALID_AUTHORIZATION_PRINCIPAL"
  | "INVALID_AUTHORIZATION_PRINCIPAL_KIND"
  | "UNKNOWN_AUTHORIZATION_PRINCIPAL_WITHOUT_UNKNOWN"
  | "INVALID_AUTHORIZATION_ACTION"
  | "INVALID_AUTHORIZATION_RESOURCE"
  | "INVALID_AUTHORIZATION_RESOURCE_KIND"
  | "UNKNOWN_AUTHORIZATION_RESOURCE_WITHOUT_UNKNOWN"
  | "INVALID_AUTHORIZATION_CONTEXT"
  | "INVALID_AUTHORIZATION_POLICY"
  | "INVALID_AUTHORIZATION_POLICY_RESULT"
  | "INVALID_AUTHORIZATION_DIAGNOSTICS"
  | "INVALID_AUTHORIZATION_DIAGNOSTIC"
  | "INVALID_AUTHORIZATION_ATTRIBUTION"
  | "INVALID_AUTHORIZATION_RUNTIME"
  | "INVALID_AUTHORIZATION_TIMESTAMP"
  | "INVALID_AUTHORIZATION_FIELD"
  | "DUPLICATE_AUTHORIZATION_VALUE"
  | "AUTHORIZATION_DENIED";


export interface AuthorizationErrorOptions {
  readonly code:
    AuthorizationErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Canonical authorization structural/runtime failure.
 */
export class AuthorizationError
  extends Error {

  readonly code:
    AuthorizationErrorCode;

  readonly path?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      AuthorizationErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "AuthorizationError";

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


function authorizationError(
  code:
    AuthorizationErrorCode,

  message:
    string,

  path?:
    string,
): AuthorizationError {
  return new AuthorizationError({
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
  AuthorizationRuntime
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
    throw authorizationError(
      "INVALID_AUTHORIZATION_RUNTIME",
      "Authorization runtime is invalid.",
    );
  }
}


function createRuntime(
  input:
    Partial<
      AuthorizationRuntime
    >
    | undefined,
): AuthorizationRuntime {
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
    AuthorizationRuntime,

  prefix:
    string,
): string {
  const id =
    runtime.createId(
      prefix,
    );

  validateRequiredString(
    id,
    "authorization.runtime.createId",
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
    throw authorizationError(
      "INVALID_AUTHORIZATION_ATTRIBUTION",
      "Authorization attribution must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.observerContextId,
    "authorizationAttribution.observerContextId",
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
        "authorizationAttribution",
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
 * Immutable construction.
 */
function freezeAuthorizationRequest(
  request:
    AuthorizationRequest,
): AuthorizationRequest {
  return deepFreeze({
    principal:
      freezePrincipal(
        request.principal,
      ),

    action:
      freezeAction(
        request.action,
      ),

    resource:
      freezeResource(
        request.resource,
      ),

    context:
      deepFreeze({
        attributes:
          clonePortableObject(
            request.context.attributes,
          ),

        evidenceIds:
          frozenStrings(
            request.context.evidenceIds,
          ),

        assumptionIds:
          frozenStrings(
            request.context.assumptionIds,
          ),

        unknowns:
          frozenStrings(
            request.context.unknowns,
          ),

        conflicts:
          frozenStrings(
            request.context.conflicts,
          ),
      }),

    attribution:
      freezeAttribution(
        request.attribution,
      ),
  });
}


function freezePrincipal(
  principal:
    AuthorizationPrincipal,
): AuthorizationPrincipal {
  return deepFreeze({
    ...principal,

    roles:
      frozenStrings(
        principal.roles,
      ),

    claims:
      clonePortableObject(
        principal.claims,
      ),

    unknowns:
      frozenStrings(
        principal.unknowns,
      ),
  });
}


function freezeAction(
  action:
    AuthorizationAction,
): AuthorizationAction {
  return deepFreeze({
    ...action,

    attributes:
      clonePortableObject(
        action.attributes,
      ),
  });
}


function freezeResource(
  resource:
    AuthorizationResource,
): AuthorizationResource {
  return deepFreeze({
    ...resource,

    attributes:
      clonePortableObject(
        resource.attributes,
      ),

    unknowns:
      frozenStrings(
        resource.unknowns,
      ),
  });
}


/**
 * Portable values.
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
    throw authorizationError(
      "INVALID_AUTHORIZATION_FIELD",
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
    throw authorizationError(
      "INVALID_AUTHORIZATION_FIELD",
      `${path} is required for custom vocabulary.`,
      path,
    );
  }

  if (
    value !== "custom"
    && customValue !== undefined
  ) {
    throw authorizationError(
      "INVALID_AUTHORIZATION_FIELD",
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
    throw authorizationError(
      "INVALID_AUTHORIZATION_FIELD",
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
    throw authorizationError(
      "INVALID_AUTHORIZATION_FIELD",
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
    throw authorizationError(
      "INVALID_AUTHORIZATION_FIELD",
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
    throw authorizationError(
      "INVALID_AUTHORIZATION_TIMESTAMP",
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
      throw authorizationError(
        "DUPLICATE_AUTHORIZATION_VALUE",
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


function diagnosticFromError(
  error:
    unknown,
): AuthorizationDiagnostic {
  if (
    error instanceof Error
  ) {
    return Object.freeze({
      code:
        "authorization-policy-failed",

      severity:
        "error",

      message:
        error.message.trim().length > 0
          ? error.message
          : "Authorization policy evaluation failed.",
    });
  }

  return Object.freeze({
    code:
      "authorization-policy-failed",

    severity:
      "error",

    message:
      typeof error === "string"
      && error.trim().length > 0
        ? error
        : "Authorization policy failed with a non-Error value.",
  });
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
